import 'server-only'
import Stripe from 'stripe'
import { admin } from './supabase/server'
import { sendLetterEmails } from './notify'
import { SITE } from './site'

let client: Stripe | null = null
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null
  // STRIPE_MOCK_PORT points at stripe-mock in tests
  const mock = process.env.STRIPE_MOCK_PORT
  return (client ??= new Stripe(process.env.STRIPE_SECRET_KEY, mock ? { host: 'localhost', port: +mock, protocol: 'http' } : {}))
}
/** card: real checkout. preview: cards go out free and are labelled so. closed: paid cards cannot be sent. */
export type PaymentMode = 'card' | 'preview' | 'closed'
export const paymentMode = (): PaymentMode =>
  process.env.STRIPE_SECRET_KEY ? 'card' : process.env.PREVIEW_WITHOUT_PAYMENT === 'true' ? 'preview' : 'closed'

/** Marks an order settled and puts its letter in the post. Safe to call twice. */
export async function settle(orderId: string, status: 'paid' | 'not_charged', payment?: string) {
  const s = admin()
  const { data: order, error } = await s.from('orders').update({ status, settled_at: new Date().toISOString(), ...(payment ? { stripe_payment_id: payment } : {}) })
    .eq('id', orderId).in('status', ['pending', 'expired']).select('letter_id').maybeSingle()
  if (error) throw error
  const letter = order?.letter_id ?? (await s.from('orders').select('letter_id').eq('id', orderId).eq('status', status).maybeSingle()).data?.letter_id
  if (!letter) return
  const posted = await s.rpc('post_letter', { p_letter: letter })
  if (posted.error) throw posted.error
  if (posted.data) await sendLetterEmails(letter).catch((e) => console.error('[mail]', e))
}

/** Starts Stripe Checkout and returns the page to send the buyer to. */
export async function checkout(order: { id: string; letterId: string; title: string; cents: number; currency: string; email: string }) {
  const session = await stripe()!.checkout.sessions.create({
    mode: 'payment', customer_email: order.email, client_reference_id: order.id,
    line_items: [{ quantity: 1, price_data: { currency: order.currency.toLowerCase(), unit_amount: order.cents, product_data: { name: `${order.title} (digital card)` } } }],
    metadata: { order_id: order.id }, payment_intent_data: { metadata: { order_id: order.id } },
    success_url: `${SITE.url}/sent/${order.letterId}`, cancel_url: `${SITE.url}/sent/${order.letterId}?cancelled=1`,
  }, { idempotencyKey: `order-${order.id}-${Math.floor(Date.now() / 6e5)}` })
  await admin().from('orders').update({ stripe_session_id: session.id, status: 'pending' }).eq('id', order.id).in('status', ['pending', 'expired'])
  if (!session.url) throw new Error('Stripe returned no checkout page')
  return session.url
}
