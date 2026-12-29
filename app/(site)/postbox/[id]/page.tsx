import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { EnvelopeFront } from '@/components/art/post'
import { occasionLabel } from '@/lib/choices'
import { daysBetween, inDays, postmark, showInstant, today } from '@/lib/dates'
import { readContents } from '@/lib/letters'
import { getFriends, requireMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'
import { Reader } from './reader'
export const metadata: Metadata = { title: 'A letter for you' }

export default async function Letter({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMe(), { id } = await params, zone = me.settings.timezone
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { data: l } = await (await db()).from('letters').select('*').eq('id', id).maybeSingle()
  if (!l) notFound()
  if (l.recipient_id !== me.id) redirect(`/sent/${id}`)
  const when = showInstant(l.deliver_at, zone, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  if (new Date(l.deliver_at) > new Date()) {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date(l.deliver_at)), left = daysBetween(today(zone), day)
    return <div className="mx-auto max-w-xl text-center"><div className="mx-auto max-w-[460px] shadow-lift"><EnvelopeFront design={l.envelope} to={me.first_name} from={l.sender_name} occasion={l.occasion} mark={postmark(l.sent_at!, zone)} /></div>
      <h1 className="mt-10 text-burgundy">{left === 0 ? 'It opens today' : left === 1 ? 'It opens tomorrow' : `${left} more sleeps`}</h1><p className="mt-4 text-lg">{l.sender_name} sealed this until <strong>{when}</strong>, {showInstant(l.deliver_at, zone, { hour: '2-digit', minute: '2-digit' })}. {occasionLabel(l.occasion)}, by the look of the stamp.</p><p className="mt-2 text-cocoa">{left > 1 ? `No peeking. It opens ${inDays(left)}.` : 'Not long now.'}</p><Link href="/postbox" className="btn btn-quiet mt-8">Back to my postbox</Link></div>
  }
  const friend = (await getFriends()).find((f) => f.id === l.sender_id && f.status === 'accepted')
  return <Reader letter={{ id, envelope: l.envelope, occasion: l.occasion, sender: l.sender_name, when }} me={me.first_name} mark={postmark(l.sent_at!, zone)} opened={Boolean(l.opened_at)} contents={l.opened_at ? await readContents(id) : null} replyTo={friend?.username ?? null} />
}
