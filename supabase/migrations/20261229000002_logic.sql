-- Access rules and the functions the app calls.

------------------------------------------------------------------------------------------------
-- Helpers
------------------------------------------------------------------------------------------------
create function private.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships f where f.status = 'accepted'
    and least(f.requester_id, f.addressee_id) = least(a, b)
    and greatest(f.requester_id, f.addressee_id) = greatest(a, b));
$$;

-- May this user see this person's name and photograph?
create function private.knows(viewer uuid, person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select viewer = person
    or exists (select 1 from public.friendships f where f.status in ('accepted', 'pending')
      and least(f.requester_id, f.addressee_id) = least(viewer, person)
      and greatest(f.requester_id, f.addressee_id) = greatest(viewer, person))
    or exists (select 1 from public.letters l where l.sent_at is not null
      and ((l.sender_id = viewer and l.recipient_id = person)
        or (l.sender_id = person and l.recipient_id = viewer
            and (l.delivery_mode <> 'surprise' or l.deliver_at <= now()))));
$$;

-- The one definition of "may read what is inside".
create function private.can_read_contents(p_letter uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.letters l where l.id = p_letter and l.withdrawn_at is null and (
    l.sender_id = (select auth.uid())
    or (l.recipient_id = (select auth.uid()) and l.sent_at is not null
        and l.deliver_at <= now() and l.removed_at is null)));
$$;

create function private.valid_zone(z text) returns text
language sql stable set search_path = '' as $$
  select coalesce((select name from pg_catalog.pg_timezone_names where name = z limit 1), 'UTC');
$$;

-- Next time a month/day comes round, on or after p_from. 29 Feb is kept on 28 Feb in ordinary years.
create function private.next_occurrence(p_month int, p_day int, p_from date) returns date
language plpgsql immutable set search_path = '' as $$
declare y int := extract(year from p_from); d date; last_day int;
begin
  for i in 0..1 loop
    last_day := extract(day from (make_date(y + i, p_month, 1) + interval '1 month - 1 day'));
    d := make_date(y + i, p_month, least(p_day, last_day));
    if d >= p_from then return d; end if;
  end loop;
  return d;
end $$;

------------------------------------------------------------------------------------------------
-- Registration: every account gets a profile, a postbox address and private settings
------------------------------------------------------------------------------------------------
create function private.on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}');
  uname text := lower(coalesce(m->>'username', ''));
begin
  if uname !~ '^[a-z0-9_]{3,24}$' then uname := 'friend_' || substr(replace(new.id::text, '-', ''), 1, 10); end if;
  if exists (select 1 from public.profiles where username = uname) then
    uname := left(uname, 17) || '_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  insert into public.profiles (id, username, first_name, last_name)
  values (new.id, uname,
    coalesce(nullif(left(trim(m->>'first_name'), 60), ''), 'Friend'),
    coalesce(left(trim(m->>'last_name'), 60), ''));
  insert into public.profile_private (user_id, timezone, country)
  values (new.id, private.valid_zone(m->>'timezone'),
    case when upper(m->>'country') ~ '^[A-Z]{2}$' then upper(m->>'country') end);
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function private.on_signup();

create function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select lower(p_username) ~ '^[a-z0-9_]{3,24}$'
    and not exists (select 1 from public.profiles where username = lower(p_username) and id is distinct from auth.uid());
$$;

create function private.check_private_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if private.valid_zone(new.timezone) <> new.timezone then raise exception 'unknown_timezone'; end if;
  if new.birthday > current_date then raise exception 'birthday_in_future'; end if;
  return new;
end $$;
create trigger check_private_profile before update on public.profile_private
  for each row execute function private.check_private_profile();

------------------------------------------------------------------------------------------------
-- Friends
------------------------------------------------------------------------------------------------
-- Only people who chose to be found. Never returns more than a name and photograph.
create function public.search_people(q text)
returns table (id uuid, username text, first_name text, last_name text, avatar_path text, is_demo boolean, relation text)
language sql stable security definer set search_path = '' as $$
  with needle as (select replace(replace(replace(lower(trim(q)), '\', '\\'), '%', '\%'), '_', '\_') as s)
  select p.id, p.username, p.first_name, p.last_name, p.avatar_path, p.is_demo,
    case when f.status = 'accepted' then 'friend'
         when f.requester_id = auth.uid() then 'requested'
         when f.status = 'pending' then 'asked_you'
         else 'none' end
  from public.profiles p cross join needle
  left join public.friendships f
    on least(f.requester_id, f.addressee_id) = least(p.id, auth.uid())
   and greatest(f.requester_id, f.addressee_id) = greatest(p.id, auth.uid())
  where p.discoverable and p.id <> auth.uid() and char_length(trim(q)) >= 2
    and (p.username like needle.s || '%'
      or lower(p.first_name || ' ' || p.last_name) like needle.s || '%'
      or lower(p.last_name) like needle.s || '%')
  order by p.username limit 20;
$$;

-- The page behind a shared postbox link. A username only resolves if the person chose to be
-- found; the invite code always does, because they handed it out themselves.
create function public.postbox_page(p_username text default null, p_code text default null)
returns table (id uuid, username text, first_name text, avatar_path text, is_demo boolean, relation text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.first_name, p.avatar_path, p.is_demo,
    case when p.id = auth.uid() then 'self'
         when f.status = 'accepted' then 'friend'
         when f.requester_id = auth.uid() then 'requested'
         when f.status = 'pending' then 'asked_you'
         else 'none' end
  from public.profiles p join public.profile_private x on x.user_id = p.id
  left join public.friendships f
    on least(f.requester_id, f.addressee_id) = least(p.id, auth.uid())
   and greatest(f.requester_id, f.addressee_id) = greatest(p.id, auth.uid())
  where (p_code is not null and x.invite_code = p_code)
     or (p_username is not null and p.username = lower(p_username) and (p.discoverable or p.id = auth.uid()));
$$;

-- Ask by username (only if discoverable) or by the code in someone's own link.
create function public.request_friend(p_username text default null, p_code text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them uuid; f public.friendships;
begin
  select pg.id into them from public.postbox_page(p_username, p_code) pg;
  if them is null then raise exception 'person_not_found'; end if;
  if them = me then raise exception 'that_is_you'; end if;
  if (select count(*) from public.friendships where requester_id = me and created_at > now() - interval '1 day') >= 60
    then raise exception 'too_many_requests'; end if;

  select * into f from public.friendships
    where least(requester_id, addressee_id) = least(me, them)
      and greatest(requester_id, addressee_id) = greatest(me, them) for update;
  if not found then
    insert into public.friendships (requester_id, addressee_id) values (me, them) on conflict do nothing;
    return 'requested';
  elsif f.status = 'accepted' then return 'friend';
  elsif f.requester_id = me then return 'requested';   -- also after a decline, which stays private
  else                                                 -- they had asked first: this is a yes
    update public.friendships set status = 'accepted', responded_at = now() where id = f.id;
    return 'friend';
  end if;
end $$;

create function public.respond_to_friend(p_friendship uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.friendships set status = case when p_accept then 'accepted' else 'declined' end, responded_at = now()
    where id = p_friendship and addressee_id = auth.uid() and status = 'pending';
  if not found then raise exception 'request_not_found'; end if;
end $$;

-- Ends a friendship. Letters already received stay where they are.
create function public.remove_friend(p_friendship uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.friendships where id = p_friendship and status = 'accepted' and auth.uid() in (requester_id, addressee_id)
$$;

create function public.my_friends()
returns table (friendship_id uuid, id uuid, username text, first_name text, last_name text, avatar_path text,
  is_demo boolean, status text, incoming boolean, country text,
  birthday_month int, birthday_day int, birthday_year int, next_birthday date)
language sql stable security definer set search_path = '' as $$
  select f.id, p.id, p.username, p.first_name, p.last_name, p.avatar_path, p.is_demo,
    case when f.status = 'declined' then 'pending' else f.status end,  -- a decline is never announced
    f.addressee_id = auth.uid(),
    case when f.status = 'accepted' and x.share_country then x.country::text end,
    case when shown then extract(month from x.birthday)::int end,
    case when shown then extract(day from x.birthday)::int end,
    case when shown and x.share_birth_year then extract(year from x.birthday)::int end,
    case when shown then private.next_occurrence(extract(month from x.birthday)::int, extract(day from x.birthday)::int,
      (now() at time zone me.timezone)::date) end
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  join public.profile_private x on x.user_id = p.id
  join public.profile_private me on me.user_id = auth.uid()
  cross join lateral (select f.status = 'accepted' and x.birthday_visibility = 'friends' and x.birthday is not null as shown) s
  where auth.uid() in (f.requester_id, f.addressee_id)
    -- someone who was declined still sees "asked"; the person who declined sees nothing
    and (f.status in ('accepted', 'pending') or f.requester_id = auth.uid())
  order by p.first_name, p.last_name;
$$;

------------------------------------------------------------------------------------------------
-- Sending
------------------------------------------------------------------------------------------------
create function private.instant_for(p_local timestamp, p_basis text, p_sender uuid, p_recipient uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select p_local at time zone coalesce(
    (select timezone from public.profile_private
      where user_id = case when p_basis = 'recipient' then coalesce(p_recipient, p_sender) else p_sender end), 'UTC');
$$;

-- Puts a finished letter in the post. Only the server may call this, after payment.
create function public.post_letter(p_letter uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.letters set sent_at = now(),
    deliver_at = case when delivery_mode = 'now' then now() else greatest(deliver_at, now()) end
  where id = p_letter and sent_at is null and withdrawn_at is null
    and not exists (select 1 from public.orders o where o.letter_id = p_letter and o.status not in ('paid', 'not_charged'));
  return found;
end $$;

-- Checks everything, stores the letter, and works out the price from the catalogue (never from
-- the browser). Free letters go out at once; paid ones wait for post_letter.
create function public.create_letter(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  sender public.profiles;
  them uuid := nullif(p->>'recipient_id', '')::uuid;
  them_name text := trim(coalesce(p->>'recipient_name', ''));
  card public.card_designs;
  mode text := p->>'delivery_mode';
  local_time timestamp := nullif(p->>'delivery_local', '')::timestamp;
  basis text := coalesce(p->>'delivery_zone', 'recipient');
  at_time timestamptz := now();
  new_id uuid; order_id uuid; token text; item jsonb; n int := 0;
begin
  select * into sender from public.profiles where id = me;
  if not found then raise exception 'not_signed_in'; end if;
  if (select count(*) from public.letters where sender_id = me and created_at > now() - interval '1 day') >= 200
    then raise exception 'too_many_letters'; end if;

  if them is not null then
    if not private.are_friends(me, them) then raise exception 'not_friends'; end if;
    select trim(first_name || ' ' || last_name) into them_name from public.profiles where id = them;
  else
    if them_name = '' then raise exception 'recipient_missing'; end if;
    token := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', 'xy');
  end if;

  if p->>'kind' = 'card' then
    select * into card from public.card_designs where slug = p->>'card_slug' and is_active;
    if not found then raise exception 'card_not_found'; end if;
  end if;

  if mode <> 'now' then
    if local_time is null then raise exception 'delivery_date_missing'; end if;
    at_time := private.instant_for(local_time, basis, me, them);
    if at_time <= now() then raise exception 'delivery_in_past'; end if;
    if at_time > now() + interval '10 years' then raise exception 'delivery_too_far'; end if;
  end if;

  if trim(coalesce(p->>'message', '')) = '' and jsonb_array_length(coalesce(p->'media', '[]')) = 0
     and jsonb_array_length(coalesce(p->'drawing', '[]')) = 0 then raise exception 'letter_empty'; end if;

  insert into public.letters (sender_id, sender_name, recipient_id, recipient_name, kind, occasion, envelope,
    delivery_mode, delivery_local, delivery_zone, deliver_at, claim_token, reply_to)
  values (me, trim(sender.first_name || ' ' || sender.last_name), them, them_name, p->>'kind', p->>'occasion',
    coalesce(p->>'envelope', 'blush'), mode, case when mode <> 'now' then local_time end, basis, at_time, token,
    (select l.id from public.letters l where l.id = nullif(p->>'reply_to', '')::uuid and l.recipient_id = me))
  returning id into new_id;

  insert into public.letter_contents (letter_id, card_slug, front_name, message, signature, font, ink, paper, drawing, stickers)
  values (new_id, card.slug, trim(coalesce(p->>'front_name', '')), coalesce(p->>'message', ''), trim(coalesce(p->>'signature', '')),
    coalesce(p->>'font', 'caveat'), coalesce(p->>'ink', 'brown'), coalesce(p->>'paper', 'ivory'),
    coalesce(p->'drawing', '[]'), coalesce(p->'stickers', '[]'));

  for item in select * from jsonb_array_elements(coalesce(p->'media', '[]')) loop
    n := n + 1;
    if n > 6 then raise exception 'too_many_photos'; end if;
    -- a sender can only attach files the server stored under their own id
    if split_part(item->>'path', '/', 1) <> me::text then raise exception 'media_not_yours'; end if;
    insert into public.letter_media (path, letter_id, kind, position) values (item->>'path', new_id, item->>'kind', n);
  end loop;

  if coalesce(card.price_cents, 0) > 0 then
    insert into public.orders (user_id, letter_id, description, amount_cents, currency)
    values (me, new_id, card.title, card.price_cents, card.currency) returning id into order_id;
  else
    perform public.post_letter(new_id);
  end if;

  return jsonb_build_object('letter_id', new_id, 'order_id', order_id, 'claim_token', token,
    'amount_cents', coalesce(card.price_cents, 0), 'currency', card.currency, 'title', card.title);
end $$;

------------------------------------------------------------------------------------------------
-- Receiving
------------------------------------------------------------------------------------------------
create function public.open_letter(p_letter uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.letters where id = p_letter and recipient_id = auth.uid() and sent_at is not null
      and withdrawn_at is null and removed_at is null and deliver_at <= now())
    then raise exception 'letter_locked'; end if;
  update public.letters set opened_at = now() where id = p_letter and opened_at is null;
end $$;

-- Every number the interface shows. The total counts sealed letters and surprises on their way.
create function public.mailbox_counts()
returns table (total int, opened int, unopened int, ready int, sealed int, on_the_way int, received int,
  sent int, sent_waiting int)
language sql stable security definer set search_path = '' as $$
  select
    count(*) filter (where mine)::int,
    count(*) filter (where mine and seen)::int,
    count(*) filter (where mine and not seen)::int,
    count(*) filter (where mine and not seen and l.deliver_at <= now())::int,
    count(*) filter (where mine and not seen and l.deliver_at > now() and l.delivery_mode = 'sealed')::int,
    count(*) filter (where mine and not seen and l.deliver_at > now() and l.delivery_mode = 'surprise')::int,
    count(*) filter (where mine and l.deliver_at <= now())::int,
    count(*) filter (where l.sender_id = auth.uid())::int,
    count(*) filter (where l.sender_id = auth.uid() and l.deliver_at > now())::int
  from public.letters l
  cross join lateral (select coalesce(l.recipient_id = auth.uid(), false) as mine,
    (l.opened_at is not null or l.removed_at is not null) as seen) s
  where l.sent_at is not null and l.withdrawn_at is null
    and (l.recipient_id = auth.uid() or l.sender_id = auth.uid());
$$;

-- A sender can take a letter back until it has been opened. Returns the files to erase.
create function public.withdraw_letter(p_letter uuid) returns setof text
language plpgsql security definer set search_path = '' as $$
begin
  update public.letters set withdrawn_at = now()
    where id = p_letter and sender_id = auth.uid() and opened_at is null and withdrawn_at is null;
  if not found then raise exception 'already_opened'; end if;
  delete from public.letter_contents where letter_id = p_letter;
  return query delete from public.letter_media where letter_id = p_letter returning path;
end $$;

-- A recipient can remove a letter for good. The count still remembers it arrived.
create function public.remove_letter(p_letter uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.letters set removed_at = now()
    where id = p_letter and recipient_id = auth.uid() and sent_at is not null and deliver_at <= now() and removed_at is null;
  if not found then raise exception 'letter_locked'; end if;
end $$;

-- What a claim link shows before anyone signs in: an envelope, never its contents.
create function public.claimable_letter(p_token text)
returns table (sender_name text, sender_avatar text, recipient_name text, occasion text, envelope text, deliver_at timestamptz, is_open boolean)
language sql stable security definer set search_path = '' as $$
  select l.sender_name, p.avatar_path, l.recipient_name, l.occasion, l.envelope, l.deliver_at, l.deliver_at <= now()
  from public.letters l left join public.profiles p on p.id = l.sender_id
  where l.claim_token = p_token and l.recipient_id is null and l.sent_at is not null and l.withdrawn_at is null;
$$;

-- Moves the letter into the caller's postbox and makes the two people friends.
create function public.claim_letter(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); l public.letters;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into l from public.letters where claim_token = p_token and recipient_id is null
    and sent_at is not null and withdrawn_at is null for update;
  if not found then raise exception 'claim_not_found'; end if;
  if l.sender_id = me then raise exception 'that_is_you'; end if;
  update public.letters set recipient_id = me, claim_token = null,
    deliver_at = case when deliver_at > now() and delivery_zone = 'recipient'
      then greatest(now(), private.instant_for(delivery_local, 'recipient', l.sender_id, me)) else deliver_at end
    where id = l.id;
  if l.sender_id is not null then
    insert into public.friendships (requester_id, addressee_id, status, responded_at)
    values (l.sender_id, me, 'accepted', now())
    on conflict (least(requester_id, addressee_id), greatest(requester_id, addressee_id))
      do update set status = 'accepted', responded_at = now();
  end if;
  return l.id;
end $$;

------------------------------------------------------------------------------------------------
-- Server-only jobs
------------------------------------------------------------------------------------------------
-- Reminder emails due now: people's own dates, and birthdays friends chose to share.
create function public.due_reminders()
returns table (key text, user_id uuid, title text, kind text, friend_username text, on_date date, days_left int)
language sql stable security definer set search_path = '' as $$
  with people as (
    select x.user_id, (now() at time zone x.timezone)::date as today
    from public.profile_private x where x.email_reminders),
  dates as (
    select 'c:' || c.id as ref, pe.user_id, pe.today, c.title, c.kind, null::text as friend_username, c.remind_days,
      case when c.repeats then private.next_occurrence(c.month, c.day, pe.today) else make_date(c.year, c.month, c.day) end as on_date
    from public.celebrations c join people pe on pe.user_id = c.user_id
    union all
    select 'b:' || p.id, pe.user_id, pe.today, p.first_name || '’s birthday', 'birthday', p.username, '{7,1}'::int[],
      private.next_occurrence(extract(month from x.birthday)::int, extract(day from x.birthday)::int, pe.today)
    from public.friendships f
    join people pe on pe.user_id in (f.requester_id, f.addressee_id)
    join public.profiles p on p.id = case when f.requester_id = pe.user_id then f.addressee_id else f.requester_id end
    join public.profile_private x on x.user_id = p.id
    where f.status = 'accepted' and x.birthday_visibility = 'friends' and x.birthday is not null),
  due as (
    -- the tightest reminder that has come round; a missed run catches up on the next one
    select d.*, d.on_date - d.today as days_left,
      (select min(r) from unnest(d.remind_days) r where r >= d.on_date - d.today) as step
    from dates d where d.on_date >= d.today)
  select concat_ws(':', 'remind', due.user_id, due.ref, due.on_date, due.step), due.user_id, due.title, due.kind,
    due.friend_username, due.on_date, due.days_left
  from due where due.step is not null
    and not exists (select 1 from public.sent_notifications s
      where s.key = concat_ws(':', 'remind', due.user_id, due.ref, due.on_date, due.step));
$$;

-- "There is a letter in your postbox" emails: once when an envelope arrives, once when it can be opened.
create function public.due_letter_emails()
returns table (key text, user_id uuid, letter_id uuid, sender_name text, occasion text, can_open boolean, deliver_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select k.key, l.recipient_id, l.id, l.sender_name, l.occasion, l.deliver_at <= now(), l.deliver_at
  from public.letters l
  join public.profile_private x on x.user_id = l.recipient_id and x.email_letters
  cross join lateral (select 'letter:' || l.id || ':' || case when l.deliver_at <= now() then 'open' else 'sealed' end as key) k
  where l.sent_at is not null and l.withdrawn_at is null and l.removed_at is null and l.opened_at is null
    and (l.deliver_at between now() - interval '7 days' and now() or (l.delivery_mode = 'sealed' and l.deliver_at > now()))
    and not exists (select 1 from public.sent_notifications s where s.key = k.key);
$$;

-- Friends' shared birthdays for someone's calendar feed.
create function public.calendar_birthdays(p_user uuid) returns table (id uuid, first_name text, month int, day int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.first_name, extract(month from x.birthday)::int, extract(day from x.birthday)::int
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = p_user then f.addressee_id else f.requester_id end
  join public.profile_private x on x.user_id = p.id
  where f.status = 'accepted' and p_user in (f.requester_id, f.addressee_id)
    and x.birthday_visibility = 'friends' and x.birthday is not null;
$$;

-- Letters abandoned at checkout. Returns the files to erase.
create function public.sweep_unsent() returns setof text
language plpgsql security definer set search_path = '' as $$
begin
  return query select m.path from public.letter_media m join public.letters l on l.id = m.letter_id
    where l.sent_at is null and l.created_at < now() - interval '3 days';
  delete from public.letters where sent_at is null and created_at < now() - interval '3 days';
  -- photos uploaded for a letter that was never finished
  return query select o.name from storage.objects o where o.bucket_id = 'letter-media' and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.letter_media m where m.path = o.name) limit 500;
end $$;

-- Runs before an account is deleted. Letters that reached someone belong to them and stay,
-- unless the leaving person asks for those to be erased too. Returns the files to erase.
create function public.prepare_account_deletion(p_user uuid, p_erase_sent boolean) returns setof text
language plpgsql security definer set search_path = '' as $$
declare gone uuid[];
begin
  select coalesce(array_agg(l.id), '{}') into gone from public.letters l where
    (l.sender_id = p_user and (p_erase_sent or l.sent_at is null or l.opened_at is null and l.deliver_at > now()
        or l.withdrawn_at is not null or l.recipient_id is null or l.removed_at is not null))
    or (l.recipient_id = p_user and l.sender_id is null);
  update public.letters set withdrawn_at = now() where id = any(gone) and opened_at is null and withdrawn_at is null;
  if p_erase_sent then update public.letters set sender_name = 'Someone who has left' where sender_id = p_user; end if;
  update public.letters set recipient_name = 'Someone who has left', removed_at = coalesce(removed_at, now()) where recipient_id = p_user;
  delete from public.letter_contents where letter_id = any(gone);
  return query delete from public.letter_media where letter_id = any(gone) returning path;
end $$;

------------------------------------------------------------------------------------------------
-- Row-level security
------------------------------------------------------------------------------------------------
alter table public.occasions          enable row level security;
alter table public.card_designs       enable row level security;
alter table public.profiles           enable row level security;
alter table public.profile_private    enable row level security;
alter table public.friendships        enable row level security;  -- no policy: only through the functions above
alter table public.letters            enable row level security;
alter table public.letter_contents    enable row level security;
alter table public.letter_media       enable row level security;
alter table public.orders             enable row level security;
alter table public.celebrations       enable row level security;
alter table public.sent_notifications enable row level security;  -- no policy: server only
alter table public.gift_products      enable row level security;  -- no policy yet: server only
alter table public.letter_gifts       enable row level security;

create policy "anyone browses the shop"      on public.occasions    for select using (true);
create policy "anyone browses active cards"  on public.card_designs for select using (is_active);
create policy "people you know"              on public.profiles     for select to authenticated using (private.knows((select auth.uid()), id));
create policy "edit your own profile"        on public.profiles     for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "your own settings"            on public.profile_private for select to authenticated using (user_id = (select auth.uid()));
create policy "change your own settings"     on public.profile_private for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "letters you wrote"            on public.letters      for select to authenticated using (sender_id = (select auth.uid()));
create policy "envelopes you received"       on public.letters      for select to authenticated using (
  recipient_id = (select auth.uid()) and sent_at is not null and removed_at is null and withdrawn_at is null
  and (delivery_mode <> 'surprise' or deliver_at <= now()));
create policy "contents once unsealed"       on public.letter_contents for select to authenticated using (private.can_read_contents(letter_id));
create policy "media once unsealed"          on public.letter_media for select to authenticated using (private.can_read_contents(letter_id));
create policy "your own orders"              on public.orders       for select to authenticated using (user_id = (select auth.uid()));
create policy "your own dates"               on public.celebrations for all    to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "gifts once unsealed"          on public.letter_gifts for select to authenticated using (private.can_read_contents(letter_id));

-- Postgres lets everyone run a new function unless told otherwise. Start from nothing, then grant.
revoke all on all tables in schema public from public, anon, authenticated;
revoke execute on all functions in schema public, private from public, anon, authenticated;

grant select on public.occasions, public.card_designs to anon, authenticated;
grant select on public.profiles, public.profile_private, public.letters,
  public.letter_contents, public.letter_media, public.orders, public.letter_gifts to authenticated;
grant update (username, first_name, last_name, discoverable) on public.profiles to authenticated;
grant update (birthday, birthday_visibility, share_birth_year, country, share_country, timezone, language,
  email_letters, email_reminders, onboarded_at) on public.profile_private to authenticated;
grant select, insert, update, delete on public.celebrations to authenticated;
grant all on all tables in schema public to service_role;

grant execute on function private.are_friends(uuid, uuid), private.knows(uuid, uuid), private.can_read_contents(uuid),
  private.valid_zone(text) to authenticated, service_role;
grant execute on function public.username_available(text), public.postbox_page(text, text), public.claimable_letter(text)
  to anon, authenticated, service_role;
grant execute on function public.search_people(text), public.request_friend(text, text), public.respond_to_friend(uuid, boolean),
  public.remove_friend(uuid), public.my_friends(), public.create_letter(jsonb), public.open_letter(uuid), public.mailbox_counts(),
  public.withdraw_letter(uuid), public.remove_letter(uuid), public.claim_letter(text) to authenticated;
grant execute on function public.post_letter(uuid), public.due_reminders(), public.due_letter_emails(), public.sweep_unsent(), public.calendar_birthdays(uuid),
  public.prepare_account_deletion(uuid, boolean) to service_role;

------------------------------------------------------------------------------------------------
-- Files. Nobody uploads directly: the server re-encodes every image first (which strips GPS data).
------------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('letter-media', 'letter-media', false, 6291456, '{image/webp}'),
  ('avatars',      'avatars',      true,  1048576, '{image/webp}');

create policy "letter media once unsealed" on storage.objects for select to authenticated using (
  bucket_id = 'letter-media' and exists (select 1 from public.letter_media m where m.path = name));
