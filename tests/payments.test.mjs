// Runs the payment path against stripe-mock, Stripe's own test server, which checks every request
// against the real API's rules. No Stripe account is involved and no money can move.
//   docker run -d -p 12111:12111 stripe/stripe-mock
//   STRIPE_SECRET_KEY=sk_test_123 STRIPE_MOCK_PORT=12111 npx next start -p 3001
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import pg from 'pg'
import Stripe from 'stripe'
const { chromium } = createRequire(import.meta.url)('playwright')
const SITE = 'http://localhost:3001', SECRET = 'whsec_local_test', stripe = new Stripe('sk_test_123')
const db = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres'); await db.connect()
const browser = await chromium.launch(); after(async () => { await browser.close(); await db.end() })
const one = async (sql, a) => (await db.query(sql, a)).rows[0]
async function hook(type, object, secret = SECRET) {
  const payload = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object } })
  return (await fetch(`${SITE}/api/stripe/webhook`, { method: 'POST', body: payload, headers: { 'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload, secret }) } })).status
}

test('a card is only delivered once Stripe says it was paid', async () => {
  const p = await browser.newPage(); p.setDefaultTimeout(8000)
  await p.goto(`${SITE}/login`); await p.getByLabel('Email').fill('sarah@demo.test'); await p.getByLabel('Password').fill('demo-postbox-1'); await p.getByRole('button', { name: 'Log in' }).click(); await p.waitForURL('**/home')
  await p.goto(`${SITE}/write?card=moon-and-back&to=anna`); await p.getByLabel('Your message').fill('Paid for with a test.'); await p.getByRole('button', { name: 'Decorate it' }).click(); await p.getByRole('button', { name: 'Choose the day' }).click()
  await p.route('https://checkout.stripe.com/**', (r) => r.fulfill({ body: 'stripe page' }))
  await p.getByRole('button', { name: 'Pay €4.99 and send' }).click()
  let o; for (let i = 0; i < 30 && !o?.stripe_session_id; i++) { await p.waitForTimeout(150); o = await one(`select o.*, l.sent_at from orders o join letters l on l.id = o.letter_id order by o.created_at desc limit 1`) }
  assert.ok(o.stripe_session_id, 'Stripe accepted the checkout request'); assert.equal(o.status, 'pending'); assert.equal(o.amount_cents, 499); assert.equal(o.sent_at, null)

  const session = { id: o.stripe_session_id, metadata: { order_id: o.id }, payment_status: 'paid', payment_intent: `pi_${o.id}` }
  assert.equal(await hook('checkout.session.completed', session, 'whsec_forged'), 400, 'a forged message is refused')
  assert.equal(await hook('checkout.session.completed', { ...session, payment_status: 'unpaid' }), 200)
  assert.equal((await one('select sent_at from letters where id = $1', [o.letter_id])).sent_at, null)

  assert.equal(await hook('checkout.session.completed', session), 200)
  const sent = (await one('select sent_at from letters where id = $1', [o.letter_id])).sent_at; assert.ok(sent)
  assert.equal((await one('select status from orders where id = $1', [o.id])).status, 'paid')
  assert.equal(await hook('checkout.session.completed', session), 200, 'the same message twice is harmless')
  assert.deepEqual((await one('select sent_at from letters where id = $1', [o.letter_id])).sent_at, sent)

  assert.equal(await hook('charge.refunded', { id: 'ch_1', refunded: true, payment_intent: `pi_${o.id}` }), 200)
  assert.equal((await one('select status from orders where id = $1', [o.id])).status, 'refunded')
  await db.query('delete from letters where id = $1', [o.letter_id])
})
