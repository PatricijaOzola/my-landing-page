import type { Metadata } from 'next'
import { nextFeast, today } from '@/lib/dates'
import { OCCASIONS } from '@/lib/choices'
import { paymentMode } from '@/lib/payments'
import { getFriends, requireMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'
import { Composer } from './composer'
export const metadata: Metadata = { title: 'Write' }

export default async function Write({ searchParams }: { searchParams: Promise<{ card?: string; to?: string; name?: string; reply?: string; occasion?: string }> }) {
  const [me, q, s] = [await requireMe(), await searchParams, await db()]
  const [friends, card, reply] = await Promise.all([
    getFriends(), q.card ? s.from('card_designs').select('*').eq('slug', q.card).maybeSingle() : null,
    q.reply && /^[0-9a-f-]{36}$/.test(q.reply) ? s.from('letters').select('id, sender_id').eq('id', q.reply).eq('recipient_id', me.id).maybeSingle() : null])
  const now = today(me.settings.timezone), list = friends.filter((f) => f.status === 'accepted')
  const to = list.find((f) => f.username === q.to || (reply?.data?.sender_id && f.id === reply.data.sender_id))
  const occasion = card?.data?.occasion ?? (OCCASIONS.some(([k]) => k === q.occasion) ? q.occasion! : 'just-because')
  return <Composer key={`${q.card}-${to?.id}`} me={{ first: me.first_name, zone: me.settings.timezone }} friends={list} today={now} toId={to?.id ?? null} occasion={occasion} name={q.name ?? ''} replyTo={reply?.data?.id ?? null} card={card?.data ?? null} payment={paymentMode()}
    feasts={Object.fromEntries(OCCASIONS.map(([k]) => [k, nextFeast(k, me.settings.country, now)]))} />
}
