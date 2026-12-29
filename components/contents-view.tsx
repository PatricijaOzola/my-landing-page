'use client'
import { useState } from 'react'
import type { Contents } from '@/lib/letters'
import { CardFront } from './art/card-art'
import { LetterSheet } from './sheet'

/** A letter, or a card that is first seen closed. Plain text is one tap away for anyone who finds handwriting hard to read. */
export function ContentsView({ contents: c, startClosed = false }: { contents: Contents; startClosed?: boolean }) {
  const [closed, setClosed] = useState(startClosed && Boolean(c.card)), [plain, setPlain] = useState(false)
  const front = c.card && <CardFront art={c.card.art} palette={c.card.palette} text={c.card.front_text} name={c.front_name} />
  if (closed) return <div className="text-center"><button onClick={() => setClosed(false)} aria-label="Open the card" className="mx-auto block w-full max-w-[380px] shadow-lift transition-transform duration-300 [transform:perspective(1400px)] hover:[transform:perspective(1400px)_rotateY(-14deg)] origin-left">{front}</button><button className="btn mt-7" onClick={() => setClosed(false)}>Open the card</button></div>
  return (
    <div>
      <div className={`mx-auto grid items-start gap-5 ${front ? 'max-w-[920px] md:grid-cols-2 md:gap-0' : 'max-w-[560px]'}`}>
        {front && <div className="mx-auto w-full shadow-paper max-md:order-2 max-md:max-w-[240px]">{front}</div>}
        <div className={front ? 'unfold' : ''}><LetterSheet {...c} /></div>
      </div>
      {c.message && <div className="mt-6 text-center"><button className="link min-h-11" aria-expanded={plain} onClick={() => setPlain(!plain)}>{plain ? 'Hide plain text' : 'Read it as plain text'}</button>{plain && <div className="mx-auto mt-2 max-w-[60ch] whitespace-pre-wrap rounded bg-cream p-5 text-left text-lg">{c.message}{c.signature && `\n\n${c.signature}`}</div>}</div>}
    </div>)
}
