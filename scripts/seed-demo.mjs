// Fills a LOCAL database with made-up people and letters, all marked "Demo" in the interface.
// Log in afterwards as sarah@demo.test with the password printed at the end.
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const env = { ...Object.fromEntries(readFileSync('.env.local', 'utf8').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')])), ...process.env }
const url = env.NEXT_PUBLIC_SUPABASE_URL
if (!/127\.0\.0\.1|localhost/.test(url)) { console.error('This only runs against a local database, so made-up people never reach your real one.'); process.exit(1) }
const PASSWORD = 'demo-postbox-1', admin = createClient(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const ok = ({ data, error }) => { if (error) throw error; return data }
const ago = (d) => new Date(Date.now() - d * 864e5).toISOString()
const local = (d, t = '08:00') => `${new Date(Date.now() + d * 864e5).toISOString().slice(0, 10)}T${t}`

const PEOPLE = { sarah: ['Sarah', 'Bērziņa', 'LV', 'Europe/Riga', 9], anna: ['Anna', 'Kalniņa', 'LV', 'Europe/Riga', 34], tom: ['Tom', 'Okafor', 'GB', 'Europe/London', 5], lucia: ['Lucía', 'Marín', 'ES', 'Europe/Madrid', 121], mei: ['Mei', 'Tanaka', 'JP', 'Asia/Tokyo', 63], david: ['David', 'Klein', 'DE', 'Europe/Berlin', 200] }
const who = {}
for (const [k, [first, last, country, tz, days]] of Object.entries(PEOPLE)) {
  const email = `${k}@demo.test`, old = ok(await admin.auth.admin.listUsers({ perPage: 1000 })).users.find((u) => u.email === email)
  if (old) await admin.auth.admin.deleteUser(old.id)
  const { user } = ok(await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { username: k, first_name: first, last_name: last, timezone: tz, country } }))
  const b = new Date(Date.now() + days * 864e5).toISOString().slice(5, 10)
  ok(await admin.from('profiles').update({ is_demo: true, discoverable: true }).eq('id', user.id))
  ok(await admin.from('profile_private').update({ birthday: `199${days % 9}-${b === '02-29' ? '02-28' : b}`, birthday_visibility: 'friends', share_country: true, email_letters: false, email_reminders: false, onboarded_at: ago(1) }).eq('user_id', user.id))
  const c = createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } }); ok(await c.auth.signInWithPassword({ email, password: PASSWORD }))
  who[k] = { id: user.id, c }
}
for (const k of ['anna', 'tom', 'lucia', 'mei']) { ok(await who[k].c.rpc('request_friend', { p_username: 'sarah' })); ok(await who.sarah.c.rpc('request_friend', { p_username: k })) }
ok(await who.david.c.rpc('request_friend', { p_username: 'sarah' }))

const scene = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="675"><rect width="900" height="675" fill="#f2c9a0"/><circle cx="640" cy="250" r="90" fill="#fff3d6"/><path d="M0 420Q220 330 450 400T900 370V675H0Z" fill="#7d8f8a"/><path d="M0 500Q300 420 560 500T900 470V675H0Z" fill="#4d6360"/><path d="M0 600Q400 530 900 600V675H0Z" fill="#33413f"/></svg>')
async function post(from, to, l, sent, opened) {
  const media = []
  if (l.photo) { const path = `${who[from].id}/${crypto.randomUUID()}.webp`; ok(await admin.storage.from('letter-media').upload(path, await sharp(scene).webp().toBuffer(), { contentType: 'image/webp' })); media.push({ path, kind: 'photo' }) }
  const r = ok(await who[from].c.rpc('create_letter', { p: { kind: l.card ? 'card' : 'letter', card_slug: l.card ?? null, recipient_id: who[to].id, occasion: l.occasion, envelope: l.env ?? 'blush', front_name: l.name ?? '', message: l.message, signature: l.sign, font: l.font ?? 'caveat', ink: l.ink ?? 'brown', paper: l.paper ?? 'ivory', stickers: l.stickers ?? [], drawing: [], delivery_mode: l.mode ?? 'now', delivery_local: l.at ?? null, media } }))
  if (r.order_id) { ok(await admin.from('orders').update({ status: 'not_charged' }).eq('id', r.order_id)); ok(await admin.rpc('post_letter', { p_letter: r.letter_id })) }
  if (sent) ok(await admin.from('letters').update({ sent_at: ago(sent), created_at: ago(sent), ...(l.mode ? {} : { deliver_at: ago(sent) }), opened_at: opened ? ago(sent - 0.2) : null }).eq('id', r.letter_id))
}
await post('anna', 'sarah', { card: 'good-star', occasion: 'birthday', name: 'Sarah', env: 'night', message: 'Dear Sarah,\n\nThirty-something suits you.', sign: 'Anna', mode: 'sealed', at: local(9) }, 2)
await post('tom', 'sarah', { occasion: 'birthday', env: 'airmail', message: 'Happy birthday from a wet Tuesday in Leeds.', sign: 'Tom', mode: 'surprise', at: local(9) }, 1)
await post('mei', 'sarah', { card: 'swallow-post', occasion: 'friendship', name: 'Sarah', env: 'airmail', message: 'Dear Sarah,\n\nThe ginkgo on your old street has turned completely gold. I stood under it for a while and thought of you.\n\nThe bakery still asks where you went.', sign: 'Love, Mei', font: 'marck', ink: 'blue', photo: true, stickers: [{ k: 'sprig', x: 82, y: 128, r: 12, s: 22 }] }, 1)
await post('lucia', 'sarah', { occasion: 'just-because', env: 'kraft', message: 'Sarah!\n\nI found the scarf. It was in my suitcase the whole time. I’m keeping it until you come and get it.', sign: 'Lucía', font: 'kalam', ink: 'burgundy', paper: 'kraft' }, 3)
await post('anna', 'sarah', { card: 'first-snow', occasion: 'christmas', name: 'Sarah', env: 'burgundy', message: 'Merry Christmas! We saved you a seat and most of the cake.', sign: 'Anna', font: 'dancing', ink: 'green' }, 6, true)
await post('tom', 'sarah', { card: 'it-fell-by-itself', occasion: 'christmas', env: 'ivory', message: 'He is not sorry.', sign: 'Tom and the cat' }, 7, true)
await post('lucia', 'sarah', { card: 'thank-you-flowers', occasion: 'thank-you', name: 'Sarah', env: 'blush', message: 'Thank you for the sofa, the soup and the company.', sign: 'Lucía' }, 60, true)
await post('mei', 'sarah', { occasion: 'birthday', env: 'night', message: 'Happy birthday! I am writing this at midnight so that I am first.', sign: 'Mei', font: 'rosarivo' }, 356, true)
await post('anna', 'sarah', { card: 'peony-wishes', occasion: 'birthday', name: 'Sarah', env: 'ivory', message: 'Happy birthday, my dear.', sign: 'Anna' }, 356, true)
await post('sarah', 'tom', { card: 'told-there-was-cake', occasion: 'birthday', env: 'kraft', message: 'There will be cake.', sign: 'Sarah', mode: 'sealed', at: local(5) }, 1)
await post('sarah', 'anna', { occasion: 'friendship', message: 'Write soon!', sign: 'S.' }, 40, true)
ok(await who.sarah.c.from('celebrations').insert([{ title: 'Mum and Dad’s anniversary', kind: 'anniversary', month: 2, day: 21, year: 1988 }, { title: 'Granny’s birthday', kind: 'birthday', month: 1, day: 18, year: 1941 }]))
console.log(`Ready. Log in as sarah@demo.test (or anna, tom, lucia, mei, david) with the password ${PASSWORD}`)
