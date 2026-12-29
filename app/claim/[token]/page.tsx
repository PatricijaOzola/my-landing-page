import type { Metadata } from 'next'
import Link from 'next/link'
import { EnvelopeFront } from '@/components/art/post'
import { Shell } from '@/components/shell'
import { Empty } from '@/components/ui'
import { getMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'
import { Collect } from './collect'
export const metadata: Metadata = { title: 'A letter for you', description: 'Someone has written to you.', robots: { index: false }, referrer: 'no-referrer' }

export default async function Claim({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, me = await getMe()
  const l = (await (await db()).rpc('claimable_letter', { p_token: token })).data?.[0]
  if (!l) return <Shell><Empty title="This letter isn’t here any more" action={<Link className="btn" href="/postbox">Look in my postbox</Link>}>It may already be in your postbox, or the person who sent it may have taken it back.</Empty></Shell>
  const next = encodeURIComponent(`/claim/${token}`)
  return <Shell><div className="grid items-center gap-9 bg-blush px-6 py-10 max-md:-mx-5 max-md:-mt-6 md:grid-cols-2 md:rounded-md md:px-14 md:py-16"><div className="drop mx-auto w-full max-w-[450px] shadow-lift"><EnvelopeFront design={l.envelope} to={l.recipient_name} from={l.sender_name} occasion={l.occasion} /></div>
    <div className="text-burgundy"><h1>{l.sender_name} wrote to you</h1><p className="mb-6 mt-4 text-xl leading-relaxed">{l.is_open ? 'It’s ready to open.' : 'It’s sealed until its day.'} {me ? 'Put it in your postbox to keep it.' : 'Make a postbox to keep it in. It’s free and takes a minute.'}</p>
      {me ? <Collect token={token} /> : <div className="flex flex-wrap gap-3"><Link className="btn" href={`/signup?next=${next}`}>Collect my letter</Link><Link className="btn btn-quiet hover:bg-[#f6ddd5]" href={`/login?next=${next}`}>I already have a postbox</Link></div>}</div></div></Shell>
}
