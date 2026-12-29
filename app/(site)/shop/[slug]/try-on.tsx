'use client'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { CardFront } from '@/components/art/card-art'

export function CardTryOn({ card, name: first, query, children }: { card: { slug: string; title: string; art: string; palette: string; front_text: string }; name: string; query: { to?: string; reply?: string }; children: ReactNode }) {
  const [name, setName] = useState(first), named = card.front_text.includes('{name}')
  const p = new URLSearchParams({ card: card.slug }); if (query.to) p.set('to', query.to); if (query.reply) p.set('reply', query.reply); if (named && name) p.set('name', name)
  return (
    <div className="mt-2 grid items-center gap-8 md:grid-cols-2 md:gap-14">
      <div className="grid place-items-center bg-cream px-8 py-10"><div className="w-full max-w-[340px] shadow-lift"><CardFront art={card.art} palette={card.palette} text={card.front_text} name={name} /></div></div>
      <div><h1 className="text-burgundy">{card.title}</h1><div className="mt-3">{children}</div>
        {named && <div className="field mt-7 max-w-xs"><label htmlFor="try-name">Name on the front</label><input id="try-name" className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></div>}
        <Link href={`/write?${p}`} className="btn mt-6 min-h-[52px] px-7 text-lg">Personalise this card</Link>
        <p className="hint mt-4 max-w-[46ch]">Add your message, photos and pressed flowers, then choose the day it opens.</p></div>
    </div>)
}
