// Tests the promises the database makes, as real signed-in users would meet them.
// Needs a local Supabase (npx supabase start). Everything runs in one transaction and is rolled back.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'

const db = new pg.Client(process.env.DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres')
const id = {}
const tag = Math.random().toString(36).slice(2, 7)

async function as(user, sql, args = []) {
  await db.query('savepoint s')
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(user ? { sub: user, role: 'authenticated' } : { role: 'anon' })])
    await db.query(`set local role ${user ? 'authenticated' : 'anon'}`)
    const r = await db.query(sql, args)
    await db.query('reset role')
    return r.rows
  } catch (e) { await db.query('rollback to savepoint s'); await db.query('reset role'); throw e }
}
const root = async (sql, args) => (await db.query(sql, args)).rows
const letter = (over) => ({ kind: 'letter', occasion: 'birthday', recipient_id: id.sarah, delivery_mode: 'now', message: 'secret words', ...over })
const send = async (from, over) => (await as(from, 'select create_letter($1) r', [letter(over)]))[0].r
const counts = async (u) => (await as(u, 'select * from mailbox_counts()'))[0]
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 16)

before(async () => {
  await db.connect(); await db.query('begin')
  for (const n of ['sarah', 'anna', 'eve', 'grandma']) {
    const [u] = await root(`insert into auth.users (id, email, raw_user_meta_data, aud, role) values (gen_random_uuid(), $1, $2, 'authenticated', 'authenticated') returning id`,
      [`${n}.${tag}@example.test`, { username: `${n}_${tag}`, first_name: n[0].toUpperCase() + n.slice(1), timezone: 'Europe/Riga', country: 'lv' }])
    id[n] = u.id
  }
  await as(id.sarah, `update profile_private set birthday = '1994-02-29', birthday_visibility = 'friends' where user_id = $1`, [id.sarah]).catch(() => {})
  await root(`update profile_private set birthday = '1992-02-29', birthday_visibility = 'friends' where user_id = $1`, [id.sarah])
})
after(async () => { await db.query('rollback'); await db.end() })

test('people are private until they choose to be found', async () => {
  assert.equal((await as(id.anna, 'select * from search_people($1)', [`sarah_${tag}`])).length, 0)
  assert.equal((await as(id.anna, 'select * from profiles where id = $1', [id.sarah])).length, 0)
  await as(id.sarah, 'update profiles set discoverable = true where id = $1', [id.sarah])
  assert.equal((await as(id.anna, 'select * from search_people($1)', [`sarah_${tag}`])).length, 1)
  assert.equal((await as(id.anna, 'select * from search_people($1)', ['%%'])).length, 0, 'wildcards are literal')
  await assert.rejects(as(id.anna, 'update profiles set is_demo = true where id = $1', [id.anna]), /permission denied/)
})

test('strangers cannot write; friends can', async () => {
  await assert.rejects(send(id.anna), /not_friends/)
  assert.equal((await as(id.anna, 'select request_friend($1) r', [`sarah_${tag}`]))[0].r, 'requested')
  await assert.rejects(send(id.anna), /not_friends/)
  const [req] = await as(id.sarah, 'select * from my_friends()')
  assert.equal(req.incoming, true)
  await assert.rejects(as(id.anna, 'select respond_to_friend($1, true)', [req.friendship_id]), /request_not_found/, 'you cannot accept your own request')
  await as(id.sarah, 'select respond_to_friend($1, true)', [req.friendship_id])
  assert.ok((await send(id.anna)).letter_id)
})

test('friends see a shared birthday without the year', async () => {
  const [f] = await as(id.anna, 'select * from my_friends()')
  assert.deepEqual([f.birthday_month, f.birthday_day, f.birthday_year], [2, 29, null])
  assert.equal((await as(id.anna, 'select * from profile_private where user_id = $1', [id.sarah])).length, 0)
})

test('a declined request looks unanswered to the person who asked', async () => {
  await as(id.eve, 'select request_friend($1)', [`sarah_${tag}`])
  const req = (await as(id.sarah, 'select * from my_friends()')).find((f) => f.id === id.eve)
  await as(id.sarah, 'select respond_to_friend($1, false)', [req.friendship_id])
  assert.equal((await as(id.eve, 'select * from my_friends()'))[0].status, 'pending')
  assert.equal((await as(id.sarah, 'select * from my_friends()')).some((f) => f.id === id.eve), false)
  await assert.rejects(as(id.eve, 'select * from friendships'), /permission denied/)
})

test('a sealed letter is counted and visible, but unreadable until its date', async () => {
  const start = await counts(id.sarah)
  const path = `${id.anna}/photo-${tag}.webp`
  const { letter_id } = await send(id.anna, { delivery_mode: 'sealed', delivery_local: inDays(10), media: [{ path, kind: 'photo' }] })
  await root(`insert into storage.objects (bucket_id, name) values ('letter-media', $1)`, [path])
  const sees = async (u) => ({
    envelope: (await as(u, 'select * from letters where id = $1', [letter_id])).length,
    words: (await as(u, 'select * from letter_contents where letter_id = $1', [letter_id])).length,
    media: (await as(u, 'select * from letter_media where letter_id = $1', [letter_id])).length,
    file: (await as(u, 'select * from storage.objects where name = $1', [path])).length,
  })
  assert.deepEqual(await sees(id.sarah), { envelope: 1, words: 0, media: 0, file: 0 })
  assert.deepEqual(await sees(id.anna), { envelope: 1, words: 1, media: 1, file: 1 })
  assert.deepEqual(await sees(id.eve), { envelope: 0, words: 0, media: 0, file: 0 })
  await assert.rejects(as(id.sarah, 'select open_letter($1)', [letter_id]), /letter_locked/)
  const locked = await counts(id.sarah)
  assert.deepEqual([locked.total - start.total, locked.sealed - start.sealed, locked.received - start.received], [1, 1, 0])

  await root(`update letters set deliver_at = now() - interval '1 second' where id = $1`, [letter_id]) // the birthday comes
  assert.deepEqual(await sees(id.sarah), { envelope: 1, words: 1, media: 1, file: 1 })
  assert.deepEqual(await sees(id.eve), { envelope: 0, words: 0, media: 0, file: 0 })
  await as(id.sarah, 'select open_letter($1)', [letter_id])
  const done = await counts(id.sarah)
  assert.deepEqual([done.total - locked.total, done.opened - locked.opened, done.received - locked.received], [0, 1, 1])

  await as(id.sarah, 'select remove_letter($1)', [letter_id])
  assert.equal((await counts(id.sarah)).total, done.total, 'removing a letter never lowers the count')
  assert.equal((await sees(id.sarah)).words, 0)
})

test('a surprise only shows as a number until it arrives', async () => {
  const start = await counts(id.sarah)
  const { letter_id } = await send(id.anna, { delivery_mode: 'surprise', delivery_local: inDays(3) })
  const c = await counts(id.sarah)
  assert.deepEqual([c.total - start.total, c.on_the_way - start.on_the_way], [1, 1])
  assert.equal((await as(id.sarah, 'select * from letters where id = $1', [letter_id])).length, 0)
})

test('dates follow the reader’s time zone', async () => {
  const { letter_id } = await send(id.anna, { delivery_mode: 'sealed', delivery_local: '2031-12-20T00:00', delivery_zone: 'recipient' })
  const [l] = await root('select deliver_at from letters where id = $1', [letter_id])
  assert.equal(l.deliver_at.toISOString(), '2031-12-19T22:00:00.000Z')
  await assert.rejects(send(id.anna, { delivery_mode: 'sealed', delivery_local: '2020-01-01T00:00' }), /delivery_in_past/)
})

test('a paid card waits for payment, at the catalogue price', async () => {
  const start = await counts(id.sarah)
  const r = await send(id.anna, { kind: 'card', card_slug: 'good-star', amount_cents: 1, price_cents: 1 })
  assert.equal(r.amount_cents, 499)
  assert.equal((await counts(id.sarah)).total, start.total)
  await assert.rejects(as(id.anna, 'select post_letter($1)', [r.letter_id]), /permission denied/)
  await assert.rejects(as(id.anna, `update orders set status = 'paid' where id = $1`, [r.order_id]), /permission denied/)
  assert.equal((await root('select post_letter($1) ok', [r.letter_id]))[0].ok, false, 'even the server cannot post it unpaid')
  await root(`update orders set status = 'paid' where id = $1`, [r.order_id])
  assert.equal((await root('select post_letter($1) ok', [r.letter_id]))[0].ok, true)
  assert.equal((await root('select post_letter($1) ok', [r.letter_id]))[0].ok, false, 'a repeated webhook does nothing')
  assert.equal((await counts(id.sarah)).total, start.total + 1)
})

test('nobody can write around the functions', async () => {
  await assert.rejects(as(id.anna, `insert into letters (sender_name, recipient_name, kind, occasion, delivery_mode) values ('x','x','letter','birthday','now')`), /permission denied/)
  await assert.rejects(as(id.sarah, 'update letters set deliver_at = now()'), /permission denied/)
  await assert.rejects(send(id.anna, { media: [{ path: `${id.sarah}/x.webp`, kind: 'photo' }] }), /media_not_yours/)
  await assert.rejects(as(null, 'select * from letters'), /permission denied/)
  await assert.rejects(as(null, 'select create_letter($1)', [letter()]), /permission denied/)
  assert.equal((await as(null, 'select * from card_designs')).length > 30, true)
})

test('only the intended functions and tables can be reached from a browser', async () => {
  const fns = async (role) => (await root(`select p.proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege($1, p.oid, 'execute') order by 1`, [role])).map((r) => r.f)
  assert.deepEqual(await fns('anon'), ['claimable_letter', 'postbox_page', 'username_available'])
  assert.deepEqual(await fns('authenticated'), ['claim_letter', 'claimable_letter', 'create_letter', 'mailbox_counts', 'my_friends',
    'open_letter', 'postbox_page', 'remove_friend', 'remove_letter', 'request_friend', 'respond_to_friend', 'search_people',
    'username_available', 'withdraw_letter'])
  const open = await root(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)
  assert.deepEqual(open, [], 'every table has row-level security')
  const anon = (await root(`select distinct table_name t from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon' order by 1`)).map((r) => r.t)
  assert.deepEqual(anon, ['card_designs', 'occasions'])
})

test('someone without an account can claim a letter, once, and becomes a friend', async () => {
  const r = await send(id.anna, { recipient_id: null, recipient_name: 'Granny' })
  const [env] = await as(null, 'select * from claimable_letter($1)', [r.claim_token])
  assert.equal(env.sender_name, 'Anna'); assert.equal('message' in env, false)
  await as(id.grandma, 'select claim_letter($1)', [r.claim_token])
  assert.equal((await counts(id.grandma)).total, 1)
  assert.equal((await as(id.grandma, 'select * from my_friends()'))[0].id, id.anna)
  await assert.rejects(as(id.eve, 'select claim_letter($1)', [r.claim_token]), /claim_not_found/)
})

test('a letter can be taken back until it is opened', async () => {
  const a = await send(id.anna); const start = await counts(id.sarah)
  await assert.rejects(as(id.sarah, 'select * from withdraw_letter($1)', [a.letter_id]), /already_opened/, 'only the sender')
  await as(id.anna, 'select * from withdraw_letter($1)', [a.letter_id])
  assert.equal((await root('select * from letter_contents where letter_id = $1', [a.letter_id])).length, 0)
  assert.equal((await counts(id.sarah)).total, start.total - 1)
  const b = await send(id.anna); await as(id.sarah, 'select open_letter($1)', [b.letter_id])
  await assert.rejects(as(id.anna, 'select * from withdraw_letter($1)', [b.letter_id]), /already_opened/)
})

test('reminders come due once', async () => {
  const mine = async () => (await root('select * from due_reminders()')).filter((r) => r.user_id === id.eve)
  const [{ d }] = await root(`select ((now() at time zone 'Europe/Riga')::date + 5) d`)
  await as(id.eve, `insert into celebrations (title, kind, month, day) values ('Mum', 'birthday', $1, $2)`, [d.getMonth() + 1, d.getDate()])
  const [r, ...rest] = await mine()
  assert.equal(rest.length, 0); assert.equal(r.days_left, 5)
  await root('insert into sent_notifications (key, user_id) values ($1, $2)', [r.key, r.user_id])
  assert.equal((await mine()).length, 0)
  assert.equal((await root(`select private.next_occurrence(2, 29, '2027-01-01')::text d`))[0].d, '2027-02-28')
  assert.equal((await as(id.anna, 'select * from celebrations')).length, 0)
})

test('leaving: delivered letters stay with their reader unless asked otherwise', async () => {
  const kept = await send(id.anna); await as(id.sarah, 'select open_letter($1)', [kept.letter_id])
  const pending = await send(id.anna, { delivery_mode: 'sealed', delivery_local: inDays(9) })
  await root('select * from prepare_account_deletion($1, false)', [id.anna])
  await root('delete from auth.users where id = $1', [id.anna])
  const words = async (l) => (await as(id.sarah, 'select * from letter_contents where letter_id = $1', [l.letter_id])).length
  assert.equal(await words(kept), 1); assert.equal(await words(pending), 0)
  assert.equal((await root('select sender_name from letters where id = $1', [kept.letter_id]))[0].sender_name, 'Anna')
})
