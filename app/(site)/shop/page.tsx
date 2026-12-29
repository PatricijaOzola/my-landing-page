import type { Metadata } from 'next'
import Link from 'next/link'
import { CardFront } from '@/components/art/card-art'
import { Empty } from '@/components/ui'
import { OCCASIONS, STYLES, occasionLabel } from '@/lib/choices'
import { paymentMode } from '@/lib/payments'
import { db } from '@/lib/supabase/server'
import { money } from '@/lib/util'
export const metadata: Metadata = { title: 'Shop cards' }

export default async function Shop({ searchParams }: { searchParams: Promise<{ occasion?: string; style?: string; to?: string; name?: string; reply?: string }> }) {
  const q = await searchParams
  const { data: all, error } = await (await db()).from('card_designs').select('*').eq('is_active', true).order('sort')
  if (error) throw error
  const order = OCCASIONS.map(([s]) => s as string)
  const cards = all.filter((c) => (!q.occasion || c.occasion === q.occasion) && (!q.style || c.styles.includes(q.style))).sort((a, b) => a.sort - b.sort || order.indexOf(a.occasion) - order.indexOf(b.occasion))
  const keep = Object.fromEntries(Object.entries({ to: q.to, reply: q.reply }).filter(([, v]) => v)) as Record<string, string>
  const link = (over: Record<string, string | undefined>) => { const p = new URLSearchParams(keep); for (const [k, v] of Object.entries({ occasion: q.occasion, style: q.style, ...over })) if (v) p.set(k, v); return `/shop${p.size ? `?${p}` : ''}` }
  const pass = new URLSearchParams(keep).toString()
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="text-burgundy">{q.occasion ? `${occasionLabel(q.occasion)} cards` : 'Choose a card'}</h1><Link href={`/write${pass ? `?${pass}` : ''}`} className="btn btn-quiet">Write a letter instead</Link></div>
      {paymentMode() === 'preview' && <p className="notice mt-5">Payments aren’t switched on yet, so every card is free to send for now. The prices show what they will cost.</p>}
      <nav aria-label="Occasion" className="row-scroll mt-6"><Link className="chip" aria-current={!q.occasion || undefined} href={link({ occasion: undefined })}>All occasions</Link>{OCCASIONS.filter(([s]) => s !== 'other').map(([s, l]) => <Link key={s} className="chip" aria-current={q.occasion === s || undefined} href={link({ occasion: s })}>{l}</Link>)}</nav>
      <nav aria-label="Style" className="row-scroll mt-1"><Link className="flex min-h-11 items-center px-2 font-medium aria-[current]:underline aria-[current]:underline-offset-8" aria-current={!q.style || undefined} href={link({ style: undefined })}>Any style</Link>{STYLES.map(([s, l]) => <Link key={s} className="flex min-h-11 items-center px-2 text-cocoa hover:text-burgundy aria-[current]:font-semibold aria-[current]:text-burgundy aria-[current]:underline aria-[current]:underline-offset-8" aria-current={q.style === s || undefined} href={link({ style: s })}>{l}</Link>)}</nav>
      {cards.length ? <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">{cards.map((c) => (
        <li key={c.slug}><Link href={`/shop/${c.slug}${pass ? `?${pass}` : ''}`} className="group block"><div className="shadow-paper transition duration-200 group-hover:-translate-y-1.5 group-hover:shadow-lift"><CardFront art={c.art} palette={c.palette} text={c.front_text} /></div>
          <div className="mt-3 flex items-baseline justify-between gap-2"><h2 className="font-sans !text-base font-semibold !leading-snug group-hover:underline">{c.title}</h2><span className="text-cocoa">{money(c.price_cents, c.currency)}</span></div></Link></li>))}</ul>
        : <Empty title="No cards like that yet" action={<Link className="btn" href={link({ style: undefined })}>Show every style</Link>}>Try another style, or write a letter on your own paper.</Empty>}
    </>)
}
