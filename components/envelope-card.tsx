import Link from 'next/link'
import { occasionLabel } from '@/lib/choices'
import { postmark, showInstant } from '@/lib/dates'
import type { Database } from '@/lib/supabase/types'
import { EnvelopeFront } from './art/post'
import { Icon } from './ui'

export type LetterRow = Database['public']['Tables']['letters']['Row']

/** One envelope in a pile. The label says what can be done with it. */
export function EnvelopeCard({ letter: l, zone, name, sent = false }: { letter: LetterRow; zone: string; name: string; sent?: boolean }) {
  const locked = new Date(l.deliver_at) > new Date()
  const state = sent
    ? !l.sent_at ? 'Waiting for payment' : l.withdrawn_at ? 'Taken back' : l.opened_at ? `Opened ${showInstant(l.opened_at, zone, { day: 'numeric', month: 'long' })}` : !l.recipient_id && l.claim_token ? 'Link not used yet' : locked ? `Opens ${showInstant(l.deliver_at, zone, { day: 'numeric', month: 'long' })}` : 'Delivered'
    : locked ? `Opens ${showInstant(l.deliver_at, zone, { day: 'numeric', month: 'long' })}` : l.opened_at ? showInstant(l.deliver_at, zone) : 'Ready to open'
  const fresh = !sent && !l.opened_at && !locked
  return (
    <Link href={sent ? `/sent/${l.id}` : `/postbox/${l.id}`} className="group block">
      <div className={`shadow-paper transition duration-200 group-hover:-translate-y-1 group-hover:shadow-lift ${l.withdrawn_at ? 'opacity-50' : ''}`}><EnvelopeFront design={l.envelope} to={sent ? l.recipient_name : name} from={sent ? undefined : l.sender_name} occasion={l.occasion} mark={l.sent_at ? postmark(l.sent_at, zone) : undefined} /></div>
      <div className="mt-2.5 flex items-start justify-between gap-3"><p className="min-w-0 font-semibold leading-snug group-hover:underline">{sent ? `To ${l.recipient_name}` : l.sender_name}<span className="block font-normal text-cocoa">{occasionLabel(l.occasion)}</span></p>
        <p className={`flex flex-none items-center gap-1 text-[.92rem] ${fresh ? 'rounded bg-burgundy px-2 py-0.5 font-semibold text-ivory' : 'text-cocoa'}`}>{locked && !l.withdrawn_at && l.sent_at && <Icon name="lock" size={16} />}{state}</p></div>
    </Link>)
}
