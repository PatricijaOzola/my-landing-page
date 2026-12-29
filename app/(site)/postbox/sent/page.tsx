import type { Metadata } from 'next'
import Link from 'next/link'
import { EnvelopeCard } from '@/components/envelope-card'
import { Empty } from '@/components/ui'
import { requireMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'
import { plural } from '@/lib/util'
import { PostTabs } from '../tabs'
export const metadata: Metadata = { title: 'Letters you sent' }
export default async function Sent({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const me = await requireMe(), n = Math.min(480, Number((await searchParams).n) || 24)
  const { data, error, count } = await (await db()).from('letters').select('*', { count: 'exact' }).eq('sender_id', me.id).order('created_at', { ascending: false }).limit(n)
  if (error) throw error
  return <><div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><div><h1 className="text-burgundy">{plural(me.counts.sent, 'letter')} sent</h1>{me.counts.sent_waiting > 0 && <p className="mt-2 text-lg"><strong>{me.counts.sent_waiting}</strong> waiting for their day</p>}</div><PostTabs on="out" /></div>
    {data.length ? <><ul className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">{data.map((l) => <li key={l.id}><EnvelopeCard letter={l} zone={me.settings.timezone} name="" sent /></li>)}</ul>{(count ?? 0) > n && <p className="mt-10 text-center"><Link scroll={false} className="btn btn-quiet" href={`/postbox/sent?n=${n + 24}`}>Show older letters</Link></p>}</> : <Empty title="You haven’t sent anything yet" action={<><Link className="btn" href="/shop">Choose a card</Link><Link className="btn btn-quiet" href="/write">Write a letter</Link></>}>Somebody would love to hear from you.</Empty>}</>
}
