import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { EnvelopeFront } from '@/components/art/post'
import { ContentsView } from '@/components/contents-view'
import { ShareLinks } from '@/components/form'
import { postmark, showInstant } from '@/lib/dates'
import { readContents } from '@/lib/letters'
import { requireMe } from '@/lib/session'
import { SITE } from '@/lib/site'
import { db } from '@/lib/supabase/server'
import { AwaitPayment, Withdraw } from './controls'
export const metadata: Metadata = { title: 'Your letter' }

export default async function SentLetter({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; cancelled?: string }> }) {
  const me = await requireMe(), { id } = await params, q = await searchParams, s = await db(), zone = me.settings.timezone
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const [{ data: l }, { data: order }] = await Promise.all([s.from('letters').select('*').eq('id', id).maybeSingle(), s.from('orders').select('*').eq('letter_id', id).maybeSingle()])
  if (!l) notFound()
  if (l.sender_id !== me.id) redirect(`/postbox/${id}`)
  const contents = l.withdrawn_at ? null : await readContents(id), first = l.recipient_name.split(' ')[0], later = new Date(l.deliver_at) > new Date()
  const day = showInstant(l.deliver_at, zone, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  const [title, line] = !l.sent_at ? [q.cancelled ? 'Not sent yet' : 'Nearly there', q.cancelled ? 'You stopped before paying, so nothing was charged and nothing was sent.' : 'We’re waiting for your payment to be confirmed. This usually takes a few seconds.']
    : l.withdrawn_at ? ['You took this letter back', `What was inside has been erased. ${first} never opened it.`]
    : l.opened_at ? [`${first} has opened it`, `Opened ${showInstant(l.opened_at, zone, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.`]
    : l.claim_token ? ['Now pass on the link', `This is ${first}’s letter. Anyone with the link can collect it, so send it only to ${first}.`]
    : later ? [q.new ? 'It’s in the post' : `Waiting for its day`, l.delivery_mode === 'sealed' ? `${first} can see the envelope now. It opens on ${day}, your time.` : `${first} knows something is on its way, but not that it’s from you. It appears on ${day}, your time.`]
    : [q.new ? 'It’s in the post' : 'Delivered', `It’s in ${first}’s postbox now, ready to open.`]
  return (
    <>
      <div className="grid items-center gap-8 bg-blush px-6 py-10 max-md:-mx-5 max-md:-mt-6 md:grid-cols-2 md:rounded-md md:px-12"><div className={`mx-auto w-full max-w-[430px] -rotate-2 shadow-lift ${q.new ? 'drop' : ''}`}><EnvelopeFront design={l.envelope} to={l.recipient_name} from={me.first_name} occasion={l.occasion} mark={l.sent_at ? postmark(l.sent_at, zone) : undefined} /></div>
        <div className="text-burgundy"><h1>{title}</h1><p className="mt-3 text-lg leading-relaxed">{line}</p>{order?.status === 'not_charged' && <p className="mt-3">Sent free of charge: payments aren’t switched on yet.</p>}{order?.status === 'refunded' && <p className="mt-3">This card was refunded.</p>}
          {!l.sent_at ? <AwaitPayment id={id} cancelled={Boolean(q.cancelled)} /> : <div className="mt-6 flex flex-wrap gap-3"><Link className="btn" href="/shop">Send another</Link><Link className="btn btn-quiet hover:bg-[#f6ddd5]" href="/postbox/sent">All sent letters</Link></div>}</div></div>
      {l.sent_at && l.claim_token && !l.withdrawn_at && <section className="mx-auto mt-10 max-w-2xl"><h2>{first}’s link</h2><p className="mb-4 mt-2 text-cocoa">{first} will see the envelope, make a postbox to put it in, and you’ll be friends here from then on.{later && ' If it’s sealed, it stays sealed until its day.'}</p><ShareLinks url={`${SITE.url}/claim/${l.claim_token}`} text={`I’ve written you a letter. It’s waiting for you here:`} subject="A letter for you" /></section>}
      {contents && <section className="mt-14"><h2 className="mb-6 text-center">What you wrote</h2><ContentsView contents={contents} /></section>}
      {l.sent_at && !l.opened_at && !l.withdrawn_at && <div className="mt-10 text-center"><Withdraw id={id} name={first} paid={order?.status === 'paid'} /></div>}
    </>)
}
