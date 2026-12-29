import type Stripe from 'stripe'
import { settle, stripe } from '@/lib/payments'
import { admin } from '@/lib/supabase/server'

// Stripe tells us what happened to a payment. Only a signed message counts.
export async function POST(request: Request) {
  const s = stripe(), secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!s || !secret) return new Response('Payments are not set up', { status: 503 })
  let event: Stripe.Event
  try { event = s.webhooks.constructEvent(await request.text(), request.headers.get('stripe-signature') ?? '', secret) }
  catch { return new Response('Bad signature', { status: 400 }) }

  const db = admin()
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const c = event.data.object
    if (c.payment_status === 'paid' && c.metadata?.order_id) await settle(c.metadata.order_id, 'paid', typeof c.payment_intent === 'string' ? c.payment_intent : c.payment_intent?.id)
  } else if (event.type === 'checkout.session.expired') {
    const { error } = await db.from('orders').update({ status: 'expired' }).eq('stripe_session_id', event.data.object.id).eq('status', 'pending')
    if (error) throw error
  } else if (event.type === 'charge.refunded' && event.data.object.refunded) {
    const { error } = await db.from('orders').update({ status: 'refunded' }).eq('stripe_payment_id', String(event.data.object.payment_intent)).eq('status', 'paid')
    if (error) throw error
  }
  return Response.json({ received: true }) // an error above returns 500, and Stripe tries again
}
