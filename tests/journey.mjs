// The most important user journey (brief, section 19), clicked through in a real browser.
// Needs local Supabase and the site running on NEXT_PUBLIC_SITE_URL. Emails are read from Mailpit.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import pg from 'pg'
import sharp from 'sharp'
const { chromium } = createRequire(import.meta.url)('playwright')

const SITE = process.env.SITE ?? 'http://localhost:3000', MAIL = 'http://127.0.0.1:54324', SHOTS = process.env.SHOTS
const run = Date.now().toString(36).slice(-5), db = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
await db.connect(); if (SHOTS) mkdirSync(SHOTS, { recursive: true })
const browser = await chromium.launch(), problems = []
let n = 0; const step = (t) => console.log(`${String(++n).padStart(2)}. ${t}`)

async function person(mobile = false) {
  const ctx = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 860 }, locale: 'en-LV', timezoneId: 'Europe/Riga', reducedMotion: 'no-preference' })
  const p = await ctx.newPage(); p.setDefaultTimeout(8000)
  p.on('pageerror', (e) => problems.push(`${p.url()}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) problems.push(`${p.url()}: ${m.text()}`) })
  return p
}
const shot = async (p, name, full = false) => { if (SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full }) } }
async function mail(to, subject) {
  for (let i = 0; i < 40; i++) {
    const r = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${to}" subject:"${subject}"`)}`)).json()
    if (r.messages?.length) return (await fetch(`${MAIL}/api/v1/message/${r.messages[0].ID}`)).json()
    await new Promise((x) => setTimeout(x, 250))
  }
  throw new Error(`No email to ${to} about ${subject}`)
}
async function register(p, name, from) {
  const email = `${name}.${run}@example.test`.toLowerCase()
  await p.goto(from); if (!from.endsWith('/signup')) await p.getByRole('link', { name: /Get a postbox to write back|Collect my letter/ }).click()
  await p.getByLabel('First name').fill(name); await p.getByLabel('Postbox address').fill(`${name}_${run}`); await p.getByLabel('Email').fill(email); await p.getByLabel('Password').fill('a-long-password-9')
  await p.getByRole('button', { name: 'Get my postbox' }).click(); await p.getByRole('heading', { name: 'You’ve got mail' }).waitFor()
  const m = await mail(email, 'Confirm your address'), link = /href="([^"]+auth\/callback[^"]+)"/.exec(m.HTML)[1].replaceAll('&amp;', '&')
  await p.goto(link); return email
}
const total = async (p) => { await p.goto(`${SITE}/postbox`); return Number(/^(\d+)/.exec(await p.getByRole('heading', { level: 1 }).innerText())[1]) }

try {
  const sarah = await person(true), anna = await person()
  step('Sarah registers and confirms her email')
  const sarahMail = await register(sarah, 'Sarah', `${SITE}/signup`); await sarah.waitForURL('**/welcome')

  step('She completes her profile, with a birthday five days from now, and gets her postbox')
  const soon = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Riga' }).format(Date.now() + 5 * 864e5).slice(5) // days are counted where she lives
  await sarah.getByLabel('Birthday (optional)').fill(`1996-${soon}`); await sarah.getByLabel('Let friends see the day and month').check(); await shot(sarah, '01-welcome', true)
  await sarah.getByRole('button', { name: 'Open my postbox' }).click(); await sarah.waitForURL('**/home'); await sarah.getByText('Nothing in it yet').waitFor(); assert.equal(await total(sarah), 0)

  step('She shares her private invite link')
  await sarah.goto(`${SITE}/friends`); const invite = await sarah.getByLabel('Link', { exact: true }).inputValue(); assert.match(invite, /\/i\//); await shot(sarah, '02-invite', true)

  step('A friend follows the link, registers, and asks to connect')
  await register(anna, 'Anna', invite); await anna.waitForURL('**/i/**'); await anna.getByRole('button', { name: 'Add as a friend' }).click(); await anna.getByText('Waiting for Sarah').waitFor()
  await sarah.goto(`${SITE}/home`); await sarah.getByRole('button', { name: 'Accept' }).click(); await sarah.getByText('would like to write to you').waitFor({ state: 'detached' })

  step('The friend sees Sarah’s birthday coming up')
  await anna.goto(`${SITE}/home`); await anna.getByText('Sarah’s birthday is in 5 days').waitFor(); await shot(anna, '03-friend-home', true)

  step('She opens the card shop from there and picks a birthday card')
  await anna.getByRole('link', { name: 'Send a card' }).last().click(); await anna.waitForURL('**/shop?occasion=birthday**'); await shot(anna, '04-shop')
  await anna.getByRole('link', { name: /Peony wishes/ }).click(); await anna.getByRole('heading', { name: 'Peony wishes' }).waitFor(); assert.equal(await anna.getByLabel('Name on the front').inputValue(), 'Sarah'); await shot(anna, '05-card')
  await anna.getByRole('link', { name: 'Personalise this card' }).click()

  step('She writes a message, adds a photo and a pressed flower')
  await anna.getByLabel('Your message').fill('Dear Sarah,\n\nHappy birthday! Do you remember the lake house, and the boat that would not start?\n\nI still have the photo. Come back soon.'); await anna.getByLabel('Sign off').fill('All my love, Anna'); await shot(anna, '06-write')
  await anna.getByRole('button', { name: 'Decorate it' }).click()
  const photo = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: '#7fa3a0' } }).composite([{ input: Buffer.from('<svg width="2400" height="1800"><circle cx="1700" cy="500" r="220" fill="#fff0cf"/><path d="M0 1100Q700 850 1300 1050T2400 980V1800H0Z" fill="#3f5a58"/><path d="M900 1350H1500L1400 1480H1000Z" fill="#a83e52"/></svg>') }]).withExif({ IFD0: { Copyright: 'secret-location' } }).jpeg().toBuffer()
  await anna.locator('input[type=file][data-kind=photo]').setInputFiles({ name: 'lake.jpg', mimeType: 'image/jpeg', buffer: photo }); await anna.getByRole('img', { name: 'Photos 1' }).waitFor()
  await anna.getByRole('button', { name: 'Add Rose' }).click()
  const area = anna.getByRole('img', { name: 'Drawing area' }); await area.scrollIntoViewIfNeeded(); const pad = await area.boundingBox(); await anna.mouse.move(pad.x + 60, pad.y + 60); await anna.mouse.down(); await anna.mouse.move(pad.x + 120, pad.y + 30, { steps: 5 }); await anna.mouse.move(pad.x + 180, pad.y + 70, { steps: 5 }); await anna.mouse.up(); await shot(anna, '07-decorate', true)

  step('She seals it until the birthday')
  await anna.getByRole('button', { name: 'Choose the day' }).click(); await anna.getByLabel('Sealed until the day').check(); await anna.getByRole('button', { name: /Sarah’s birthday/ }).click(); await shot(anna, '08-deliver', true)
  await anna.getByRole('button', { name: 'Send this card' }).click(); await anna.waitForURL('**/sent/**'); await anna.getByRole('heading', { name: 'It’s in the post' }).waitFor(); await shot(anna, '09-sent')
  const id = /sent\/([0-9a-f-]+)/.exec(anna.url())[1]

  step('Sarah gets an email and sees the sealed envelope, counted, but cannot read it')
  await mail(sarahMail, 'sent you something sealed'); assert.equal(await total(sarah), 1); await shot(sarah, '10-postbox', true)
  const seen = []; sarah.on('response', async (r) => { if (r.url().startsWith(SITE)) seen.push(await r.text().catch(() => '')) })
  await sarah.goto(`${SITE}/postbox/${id}`); await sarah.getByRole('heading', { name: /more sleeps/ }).waitFor(); await shot(sarah, '11-sealed')
  await sarah.waitForTimeout(500); assert.ok(seen.length > 0 && !seen.some((t) => t.includes('lake house') || t.includes('peony-wishes')), 'nothing about the contents may reach the browser')

  step('The birthday comes (the delivery time is moved to now), and the hourly job tells her')
  await db.query(`update letters set deliver_at = now() - interval '1 minute' where id = $1`, [id])
  const cron = await (await fetch(`${SITE}/api/cron`, { headers: { authorization: 'Bearer local-cron-secret' } })).json(); assert.ok(cron.letters >= 1); await mail(sarahMail, 'is ready to open')
  assert.equal((await fetch(`${SITE}/api/cron`)).status, 401)

  step('Sarah turns the envelope over, breaks the seal and reads the message')
  await sarah.goto(`${SITE}/postbox/${id}`); await shot(sarah, '12-envelope'); await sarah.getByRole('button', { name: 'Turn it over' }).click(); await shot(sarah, '13-back')
  await sarah.getByRole('button', { name: 'Break the seal', exact: true }).click(); await sarah.waitForTimeout(1300); if (SHOTS) await sarah.screenshot({ path: `${SHOTS}/14-opening.png` })
  await sarah.getByRole('button', { name: 'Open the card' }).last().click(); await sarah.getByText('lake house').first().waitFor(); await sarah.getByRole('img', { name: 'A drawing' }).waitFor(); await shot(sarah, '15-letter', true)
  const src = await sarah.getByRole('img', { name: 'Photo 1' }).getAttribute('src'), file = Buffer.from(await (await fetch(src)).arrayBuffer()), meta = await sharp(file).metadata(); assert.equal(meta.format, 'webp'); assert.equal(meta.exif, undefined, 'hidden photo data is gone')
  assert.notEqual((await fetch(src.split('?')[0].replace('/sign/', '/public/'))).status, 200, 'the photo has no public address')

  step('Her counts go up and the letter is kept in her birthday archive')
  await sarah.goto(`${SITE}/home`); await sarah.getByText('You have 1 letter in your postbox.').waitFor(); await sarah.goto(`${SITE}/postbox?occasion=birthday&show=opened`); assert.equal(await sarah.locator(`a[href="/postbox/${id}"]`).count(), 1)
  await sarah.goto(`${SITE}/postbox?q=lake+house`); assert.equal(await sarah.locator(`a[href="/postbox/${id}"]`).count(), 1, 'opened letters can be searched')

  step('She writes back')
  await sarah.goto(`${SITE}/postbox/${id}`); await sarah.getByRole('link', { name: 'Write back' }).click(); await sarah.getByLabel('Your message').fill('Anna! I cried on the bus. Thank you.'); await sarah.getByRole('button', { name: 'Decorate it' }).click(); await sarah.getByRole('button', { name: 'Choose the day' }).click()
  await sarah.getByRole('button', { name: 'Send this letter' }).click(); await sarah.getByRole('heading', { name: 'It’s in the post' }).waitFor(); assert.equal(await total(anna), 1); await anna.goto(`${SITE}/postbox/sent`); await anna.getByText(/Opened \d+/).waitFor()

  step('She writes to Granny, who has no account; Granny collects the letter by link')
  await sarah.goto(`${SITE}/write`); await sarah.getByText('Someone who isn’t here yet').click(); await sarah.getByLabel('Their name').fill('Granny'); await sarah.getByRole('button', { name: 'Start writing' }).click(); await sarah.getByLabel('Your message').fill('Dear Granny, this is how we do letters now.'); await sarah.getByRole('button', { name: 'Decorate it' }).click(); await sarah.getByRole('button', { name: 'Choose the day' }).click(); await sarah.getByRole('button', { name: 'Send this letter' }).click()
  await sarah.getByRole('heading', { name: 'Now pass on the link' }).waitFor(); const claim = await sarah.getByLabel('Link', { exact: true }).inputValue(), granny = await person()
  await granny.goto(claim); await shot(granny, '16-claim'); await register(granny, 'Granny', claim); await granny.getByRole('button', { name: 'Put it in my postbox' }).click(); await granny.waitForURL('**/postbox/**'); await granny.getByRole('button', { name: 'Turn it over' }).click(); await granny.getByRole('button', { name: 'Break the seal', exact: true }).click(); await granny.getByText('this is how we do letters now').waitFor()

  step('A stranger cannot open any of it')
  const eve = await person(); await register(eve, 'Eve', `${SITE}/signup`); await eve.waitForURL('**/welcome'); const got404 = []; eve.on('response', async (r) => { if (r.url().startsWith(SITE)) got404.push(await r.text().catch(() => '')) })
  for (const path of ['postbox', 'sent']) { await eve.goto(`${SITE}/${path}/${id}`); await eve.getByRole('heading', { name: 'Return to sender' }).waitFor() }
  await eve.waitForTimeout(300); assert.ok(!got404.some((t) => /lake house|Anna/.test(t)), 'neither the words nor the sender reach a stranger')

  step('Calendar, profile, export, forgotten password and account deletion')
  await sarah.goto(`${SITE}/calendar`); await sarah.getByLabel('What is it?').fill('Granny’s name day'); await sarah.getByLabel('Date').fill('2026-03-14'); await sarah.getByRole('button', { name: 'Add to my calendar' }).click(); await sarah.getByText('is in your calendar').waitFor()
  await sarah.locator('input[accept*=vcf]').setInputFiles({ name: 'c.vcf', mimeType: 'text/vcard', buffer: Buffer.from('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Jānis Ozols\r\nBDAY:1990-05-04\r\nEND:VCARD\r\nBEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ilze\r\nBDAY;X-APPLE-OMIT-YEAR=1604:1604-02-29\r\nEND:VCARD\r\nBEGIN:VCARD\r\nFN:No Date\r\nEND:VCARD') }); await sarah.getByRole('button', { name: 'Add 2' }).click(); await sarah.getByText('Added 2.').waitFor(); await shot(sarah, '17-calendar', true)
  const [{ calendar_token }] = (await db.query(`select calendar_token from profile_private x join profiles p on p.id = x.user_id where username = $1`, [`sarah_${run}`])).rows, ics = await (await fetch(`${SITE}/api/calendar/${calendar_token}.ics`)).text(); assert.match(ics, /SUMMARY:Jānis Ozols’s birthday/)
  const got = await sarah.evaluate(async () => (await fetch('/api/export')).json()); assert.equal(got.letters.length, 3); await sarah.goto(`${SITE}/profile`); await shot(sarah, '18-profile', true)
  await granny.goto(`${SITE}/profile`); await granny.getByRole('button', { name: 'Log out' }).click(); await granny.waitForURL(`${SITE}/`); await granny.goto(`${SITE}/home`); await granny.waitForURL('**/login**'); await granny.getByRole('link', { name: 'I forgot my password' }).click(); await granny.waitForURL('**/forgot'); await granny.getByRole('heading', { name: 'Forgot your password?' }).waitFor(); await granny.getByLabel('Email').fill(`granny.${run}@example.test`); await granny.getByRole('button', { name: 'Send me a link' }).click(); await granny.getByText('a link is on its way').waitFor()
  await granny.goto(/href="([^"]+auth\/callback[^"]+)"/.exec((await mail(`granny.${run}@example.test`, 'new password')).HTML)[1].replaceAll('&amp;', '&')); await granny.waitForURL('**/reset'); await granny.getByLabel('New password').fill('another-password-7'); await granny.getByRole('button', { name: 'Save new password' }).click(); await granny.getByText('Your password is changed').waitFor()
  await eve.goto(`${SITE}/profile`); await eve.getByText('Delete my account', { exact: true }).click(); await eve.getByLabel(/Type eve_/).fill(`eve_${run}`); await eve.getByRole('button', { name: 'Delete my account for good' }).click(); await eve.waitForURL('**/?goodbye=1'); assert.equal((await db.query('select 1 from profiles where username = $1', [`eve_${run}`])).rowCount, 0)

  assert.deepEqual(problems, [], 'no errors in the browser'); console.log('\nThe whole journey works.')
} catch (e) { console.error('\nFAILED at step', n, '\n', e.message); for (const c of browser.contexts()) for (const p of c.pages()) { console.error('  open page:', p.url()); await p.screenshot({ path: `${SHOTS ?? '/tmp'}/fail-${c.pages().indexOf(p)}-${browser.contexts().indexOf(c)}.png` }).catch(() => {}) } if (problems.length) console.error(problems.slice(0, 5)); process.exitCode = 1 }
finally { await browser.close(); await db.end() }
