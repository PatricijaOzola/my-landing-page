import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CardFront } from '@/components/art/card-art'
import { occasionLabel, STYLES } from '@/lib/choices'
import { paymentMode } from '@/lib/payments'
import { getFriends, getMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'
import { money } from '@/lib/util'
import { CardTryOn } from './try-on'

const find = async (slug: string) => (await (await db()).from('card_designs').select('*').eq('slug', slug).maybeSingle()).data
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ to?: string; reply?: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const c = await find((await params).slug); return { title: c?.title ?? 'Card', description: c?.description } }

export default async function Card({ params, searchParams }: Props) {
  const [{ slug }, q] = [await params, await searchParams]
  const card = await find(slug); if (!card) notFound()
  const me = await getMe(), friend = me && q.to ? (await getFriends()).find((f) => f.username === q.to) : undefined
  const { data: more } = await (await db()).from('card_designs').select('*').eq('occasion', card.occasion).neq('slug', slug).order('sort').limit(4)
  return (
    <>
      <Link href={`/shop?occasion=${card.occasion}`} className="link inline-flex min-h-11 items-center">All {occasionLabel(card.occasion)} cards</Link>
      <CardTryOn card={card} name={friend?.first_name ?? ''} query={{ to: q.to, reply: q.reply }}>
        <p className="text-xl font-semibold">{money(card.price_cents, card.currency)}{paymentMode() === 'preview' && <span className="ml-3 text-base font-normal text-cocoa">Free to send for now</span>}</p>
        <p className="mt-3 max-w-[46ch] text-lg leading-relaxed">{card.description}</p>
        <p className="mt-4 flex flex-wrap gap-2">{card.styles.map((s) => <span key={s} className="tag">{STYLES.find(([k]) => k === s)?.[1] ?? s}</span>)}</p>
      </CardTryOn>
      {more && more.length > 0 && <section className="mt-16"><h2 className="text-burgundy">More for the same day</h2><ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">{more.map((c) => <li key={c.slug}><Link href={`/shop/${c.slug}`} className="block shadow-paper transition-transform hover:-translate-y-1"><CardFront art={c.art} palette={c.palette} text={c.front_text} /></Link></li>)}</ul></section>}
    </>)
}
