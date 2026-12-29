import type { Metadata } from 'next'
import Link from 'next/link'
import { envelope } from '@/components/art/post'
import { EnvelopeCard } from '@/components/envelope-card'
import { Empty, Icon } from '@/components/ui'
import { OCCASIONS, occasionLabel } from '@/lib/choices'
import { requireMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'
import { plural } from '@/lib/util'
import { PostTabs } from './tabs'
export const metadata: Metadata = { title: 'My postbox' }

const PAGE = 24
const SHOW = [['', 'All'], ['ready', 'Ready to open'], ['sealed', 'Sealed'], ['opened', 'Opened']] as const

export default async function Postbox({ searchParams }: { searchParams: Promise<{ occasion?: string; show?: string; q?: string; n?: string }> }) {
  const me = await requireMe(), q = await searchParams, s = await db(), c = me.counts, now = new Date().toISOString()
  const n = Math.min(480, Math.max(PAGE, Number(q.n) || PAGE)), term = (q.q ?? '').trim().slice(0, 60)
  const like = `%${term.replace(/[\\%_]/g, '\\$&').replace(/[,()"]/g, ' ')}%`

  // Words inside letters can be searched too, but only in letters already opened.
  const hits = term ? (await s.from('letter_contents').select('letter_id').ilike('message', like).limit(200)).data?.map((h) => h.letter_id) ?? [] : []
  let list = s.from('letters').select('*', { count: 'exact' }).eq('recipient_id', me.id)
  if (q.occasion) list = list.eq('occasion', q.occasion)
  if (q.show === 'ready') list = list.is('opened_at', null).lte('deliver_at', now)
  if (q.show === 'sealed') list = list.is('opened_at', null).gt('deliver_at', now)
  if (q.show === 'opened') list = list.not('opened_at', 'is', null)
  if (term) list = list.or(`sender_name.ilike."${like}"${hits.length ? `,and(id.in.(${hits.join(',')}),opened_at.not.is.null)` : ''}`)
  const [{ data: letters, error, count }, { data: all }] = await Promise.all([list.order('opened_at', { ascending: false, nullsFirst: true }).order('deliver_at', { ascending: false }).limit(n), s.from('letters').select('occasion, envelope, opened_at').eq('recipient_id', me.id).order('sent_at', { ascending: false }).limit(1000)])
  if (error) throw error
  const link = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries({ occasion: q.occasion, show: q.show, q: term, ...o })) if (v) p.set(k, v); return `/postbox${p.size ? `?${p}` : ''}` }
  const holes = OCCASIONS.map(([k, label]) => ({ k, label, items: (all ?? []).filter((l) => l.occasion === k) })).sort((a, b) => Number(b.items.length > 0) - Number(a.items.length > 0))
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><div><h1 className="text-burgundy">{plural(c.total, 'letter')} in your postbox</h1><p className="mt-2 text-lg"><strong>{c.opened}</strong> opened · <strong>{c.unopened}</strong> waiting for you{c.on_the_way > 0 && <>, including <strong>{plural(c.on_the_way, 'surprise')}</strong> still on the way</>}</p></div><PostTabs on="in" /></div>

      <nav aria-label="Letters by occasion" className="mt-7 rounded-md bg-wine p-2.5 shadow-lift max-md:-mx-3 md:p-4"><ul className="grid gap-2 max-sm:auto-cols-[31%] max-sm:grid-flow-col max-sm:grid-rows-2 max-sm:overflow-x-auto max-sm:p-1 sm:grid-cols-5 md:gap-3">
        {holes.map(({ k, label, items }) => { const on = q.occasion === k, fresh = items.filter((i) => !i.opened_at).length; return (
          <li key={k}><Link href={link({ occasion: on ? undefined : k, n: undefined })} aria-current={on || undefined} className={`group block rounded-t-[40px] rounded-b-sm bg-[#35101c] outline-offset-0 ${on ? 'ring-[3px] ring-gold' : 'hover:bg-[#2a0b15]'}`}>
            <span className="relative block h-[74px] overflow-hidden rounded-t-[40px] md:h-[92px]" aria-hidden="true">{items.slice(0, 7).reverse().map((l, i, a) => { const e = envelope(l.envelope); return <span key={i} className="absolute inset-x-[13%] h-10 rounded-[2px] transition-transform duration-200 group-hover:-translate-y-1" style={{ bottom: -12 + (a.length - 1 - i) * 9, background: e.face, borderTop: `1.5px solid ${e.line}`, transform: `rotate(${[-1.5, 1, 0, 2, -1, 1.5, -2][i]}deg)`, zIndex: i }} /> })}</span>
            <span className="relative z-10 rounded-b-sm bg-gold grid min-h-11 content-center px-1 py-1 text-center text-[.82rem] font-semibold leading-tight text-wine md:text-[.92rem]">{label} <span className="whitespace-nowrap">({items.length})</span>{fresh > 0 && <span className="sr-only">, {fresh} unopened</span>}</span></Link></li>) })}
      </ul></nav>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><nav aria-label="Show" className="row-scroll !mx-0 !px-0">{SHOW.map(([k, l]) => <Link key={k} className="chip" aria-current={(q.show ?? '') === k || undefined} href={link({ show: k || undefined, n: undefined })}>{l}</Link>)}</nav>
        <form action="/postbox" role="search" className="flex w-full gap-2 sm:w-auto">{q.occasion && <input type="hidden" name="occasion" value={q.occasion} />}{q.show && <input type="hidden" name="show" value={q.show} />}<input className="input" type="search" name="q" defaultValue={term} placeholder="A name, or words in a letter" aria-label="Search your letters" /><button className="btn btn-quiet !px-3" aria-label="Search"><Icon name="search" /></button></form></div>
      {(q.occasion || term) && <p className="mt-4">{count === 0 ? 'Nothing' : plural(count ?? 0, 'letter')} {q.occasion && <>under {occasionLabel(q.occasion)} </>}{term && <>matching “{term}” </>}<Link className="link ml-2" href="/postbox">Show everything</Link></p>}

      {letters.length ? <><ul className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">{letters.map((l) => <li key={l.id}><EnvelopeCard letter={l} zone={me.settings.timezone} name={me.first_name} /></li>)}</ul>{(count ?? 0) > n && <p className="mt-10 text-center"><Link className="btn btn-quiet" scroll={false} href={link({ n: String(n + PAGE) })}>Show older letters</Link></p>}</>
        : q.occasion || term || q.show ? <Empty title="Nothing here yet">No letters match. Try another pigeonhole.</Empty>
        : <Empty title="Your postbox is waiting for its first letter" action={<><Link className="btn" href="/friends">Invite someone to write</Link><Link className="btn btn-quiet" href="/write">Write one yourself</Link></>}>{c.on_the_way ? 'Something is already on its way to you. That’s all we can say.' : 'Share your postbox link with people you’d like to hear from.'}</Empty>}
    </>)
}
