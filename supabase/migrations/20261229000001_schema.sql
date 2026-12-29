-- Fondly: core schema.
--
-- Three rules this file enforces, whatever the app code does:
--   1. A recipient cannot read a letter's contents before deliver_at. The envelope (letters)
--      and the contents (letter_contents, letter_media) are separate tables with separate policies.
--   2. "Delivered" is computed from the database clock, never flipped by a scheduled job,
--      so a job that fails can delay an email but never a letter.
--   3. Mailbox counts are counted from letters, not kept in a counter column, so they cannot drift.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Nothing is reachable through the API unless it is granted. This covers objects added by later
-- migrations; the function default has to be set without a schema, or it has no effect.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

------------------------------------------------------------------------------------------------
-- Reference data
------------------------------------------------------------------------------------------------
create table public.occasions (
  slug  text primary key,
  label text not null,
  sort  int  not null
);

create table public.card_designs (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  title       text not null,
  description text not null,
  occasion    text not null references public.occasions,
  styles      text[] not null default '{}',
  tier        text not null check (tier in ('basic', 'premium', 'luxury')),
  price_cents int  not null check (price_cents >= 0),
  currency    char(3) not null default 'EUR',
  art         text not null,               -- which drawing in components/art
  palette     text not null,
  front_text  text not null,               -- \n separates lines, {name} is replaced
  sort        int  not null default 0,
  is_active   boolean not null default true
);
create index on public.card_designs (occasion, sort) where is_active;

------------------------------------------------------------------------------------------------
-- People
------------------------------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  first_name   text not null check (char_length(first_name) between 1 and 60),
  last_name    text not null default '' check (char_length(last_name) <= 60),
  avatar_path  text,
  discoverable boolean not null default false,  -- opt-in (GDPR art. 25: private by default)
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Only ever readable by its owner. Friends see parts of it through functions that check consent.
create table public.profile_private (
  user_id             uuid primary key references public.profiles on delete cascade,
  birthday            date check (birthday > '1900-01-01'),
  birthday_visibility text not null default 'private' check (birthday_visibility in ('private', 'friends')),
  share_birth_year    boolean not null default false,
  country             char(2) check (country ~ '^[A-Z]{2}$'),
  share_country       boolean not null default false,
  timezone            text not null default 'UTC',
  language            text not null default 'en',
  email_letters       boolean not null default true,
  email_reminders     boolean not null default true,
  invite_code         text not null unique default translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', 'xy'),
  calendar_token      uuid not null unique default gen_random_uuid(),
  onboarded_at        timestamptz
);

create table public.friendships (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles on delete cascade,
  addressee_id uuid not null references public.profiles on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);
create unique index friendships_pair on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index on public.friendships (addressee_id, status);
create index on public.friendships (requester_id, status);

------------------------------------------------------------------------------------------------
-- Letters
------------------------------------------------------------------------------------------------
create table public.letters (
  id             uuid primary key default gen_random_uuid(),
  sender_id      uuid references public.profiles on delete set null,
  sender_name    text not null,                    -- kept so an archive still says who wrote
  recipient_id   uuid references public.profiles on delete set null,
  recipient_name text not null check (char_length(recipient_name) between 1 and 80),
  kind           text not null check (kind in ('card', 'letter')),
  occasion       text not null references public.occasions,
  envelope       text not null default 'blush',
  -- now:      opens straight away
  -- sealed:   the recipient sees the envelope at once but cannot open it until deliver_at
  -- surprise: the recipient only sees that "one letter is on its way" until deliver_at
  delivery_mode  text not null check (delivery_mode in ('now', 'sealed', 'surprise')),
  delivery_local timestamp,                        -- the wall-clock time the sender chose...
  delivery_zone  text not null default 'recipient' check (delivery_zone in ('recipient', 'sender')),
  deliver_at     timestamptz not null default now(), -- ...and the instant it means
  claim_token    text unique,                      -- set while addressed to someone not yet registered
  reply_to       uuid references public.letters on delete set null,
  created_at     timestamptz not null default now(),
  sent_at        timestamptz,                      -- null = waiting for payment
  opened_at      timestamptz,
  withdrawn_at   timestamptz,                      -- taken back by the sender, never opened
  removed_at     timestamptz,                      -- put away for good by the recipient
  check (delivery_mode = 'now' or delivery_local is not null)
);
create index on public.letters (recipient_id, deliver_at desc) where sent_at is not null;
create index on public.letters (sender_id, created_at desc);

create table public.letter_contents (
  letter_id  uuid primary key references public.letters on delete cascade,
  card_slug  text references public.card_designs,
  front_name text not null default '' check (char_length(front_name) <= 40),
  message    text not null default '' check (char_length(message) <= 6000),
  signature  text not null default '' check (char_length(signature) <= 80),
  font       text not null default 'caveat',
  ink        text not null default 'brown',
  paper      text not null default 'ivory',
  drawing    jsonb not null default '[]',   -- freehand strokes, as arrays of points
  stickers   jsonb not null default '[]',
  check (pg_column_size(drawing) < 200000 and pg_column_size(stickers) < 20000)
);

create table public.letter_media (
  path      text primary key,               -- object name in the private letter-media bucket
  letter_id uuid not null references public.letters on delete cascade,
  kind      text not null check (kind in ('photo', 'scan')),
  position  int  not null default 0
);
create index on public.letter_media (letter_id);

------------------------------------------------------------------------------------------------
-- Payments. Card numbers never reach us: Stripe Checkout holds them.
------------------------------------------------------------------------------------------------
create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles on delete set null,
  letter_id         uuid references public.letters on delete set null,
  description       text not null,
  amount_cents      int not null check (amount_cents >= 0),
  currency          char(3) not null default 'EUR',
  -- not_charged = sent while the site runs in preview mode, no money moved
  status            text not null default 'pending'
                    check (status in ('pending', 'paid', 'expired', 'refunded', 'not_charged')),
  stripe_session_id text unique,
  stripe_payment_id text unique,
  created_at        timestamptz not null default now(),
  settled_at        timestamptz
);
create index on public.orders (user_id, created_at desc);
create index on public.orders (letter_id);

------------------------------------------------------------------------------------------------
-- Calendar
------------------------------------------------------------------------------------------------
create table public.celebrations (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.profiles on delete cascade,
  title        text not null check (char_length(title) between 1 and 80),
  kind         text not null check (kind in ('birthday', 'anniversary', 'custom')),
  month        int  not null check (month between 1 and 12),
  day          int  not null check (day between 1 and 31),
  year         int  check (year between 1900 and 2100),
  repeats      boolean not null default true,
  remind_days  int[] not null default '{7,1}' check (cardinality(remind_days) <= 6),
  created_at   timestamptz not null default now(),
  check (repeats or year is not null),
  -- 2000 is a leap year, so 29 February is allowed
  check (day <= extract(day from (make_date(2000, month, 1) + interval '1 month - 1 day')))
);
create index on public.celebrations (user_id);

-- One row per email sent, so a job that runs twice never writes twice.
create table public.sent_notifications (
  key     text primary key,
  user_id uuid references public.profiles on delete cascade,
  sent_at timestamptz not null default now()
);

------------------------------------------------------------------------------------------------
-- Gifts: structure only. No provider is connected and nothing in the app sells these yet.
------------------------------------------------------------------------------------------------
create table public.gift_products (
  id           uuid primary key default gen_random_uuid(),
  provider     text not null,               -- the integration that fulfils it
  provider_ref text not null,
  category     text not null check (category in
               ('coffee','restaurant','beauty','shopping','flowers','experience','gift_card','money')),
  name         text not null,
  country      char(2) not null,            -- where it can be redeemed
  currency     char(3) not null,
  min_cents    int not null check (min_cents > 0),
  max_cents    int not null check (max_cents >= min_cents),
  is_active    boolean not null default false,
  unique (provider, provider_ref, country)
);

create table public.letter_gifts (
  id           uuid primary key default gen_random_uuid(),
  letter_id    uuid not null references public.letters on delete cascade,
  product_id   uuid not null references public.gift_products,
  amount_cents int not null check (amount_cents > 0),
  fee_cents    int not null default 0 check (fee_cents >= 0),
  status       text not null default 'pending'
               check (status in ('pending', 'issued', 'redeemed', 'failed', 'refunded')),
  provider_ref text,                        -- voucher id at the provider, never the code itself
  created_at   timestamptz not null default now()
);

create function private.check_gift_country() returns trigger
language plpgsql security definer set search_path = '' as $$
declare g public.gift_products; home text;
begin
  select * into g from public.gift_products where id = new.product_id;
  select p.country into home from public.letters l
    join public.profile_private p on p.user_id = l.recipient_id where l.id = new.letter_id;
  if home is null then raise exception 'gift_country_unknown'; end if;
  if home <> g.country then raise exception 'gift_not_redeemable_in_country'; end if;
  if new.amount_cents not between g.min_cents and g.max_cents then raise exception 'gift_amount_out_of_range'; end if;
  return new;
end $$;
create trigger check_gift_country before insert or update of product_id, amount_cents on public.letter_gifts
  for each row execute function private.check_gift_country();
