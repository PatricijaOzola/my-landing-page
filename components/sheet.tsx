import type { ReactNode } from 'react'
import { INKS, PAPERS, type Placed, type Stroke } from '@/lib/choices'
import { Sticker } from './art/card-art'

export type SheetProps = { message: string; signature: string; font: string; ink: string; paper: string; drawing: Stroke[]; stickers: Placed[]; photos: string[]; scans: string[]; placeholder?: string; overlay?: ReactNode }

export const strokePath = (s: Stroke) => (s.length === 1 ? `M${s[0][0]} ${s[0][1]}l.01 0` : 'M' + s.map(([x, y]) => `${x} ${y}`).join('L'))

/**
 * A written page. All sizes are in cqw (hundredths of the sheet's own width), so the lines break in the
 * same places and pressed flowers stay where they were put, on a phone and on a desktop alike.
 */
export function LetterSheet({ message, signature, font, ink, paper, drawing, stickers, photos, scans, placeholder, overlay }: SheetProps) {
  const color = INKS.find((i) => i.key === ink)?.value ?? INKS[0].value
  const lined = paper === 'lined'
  return (
    <div style={{ containerType: 'inline-size' }} className="w-full">
      <article className={`relative overflow-hidden rounded-[3px] shadow-paper ${PAPERS.find((p) => p.key === paper)?.css ?? 'paper'}`} style={{ padding: '10.5cqw 9.5cqw 11cqw', minHeight: '132cqw', color, fontSize: '3.75cqw' }}>
        {scans.map((src, i) => <img key={i} src={src} alt="A handwritten letter" className="mb-[5cqw] block w-full rounded-[2px] shadow-paper" />)}
        {photos.length > 0 && (
          <div className="mb-[6cqw] grid gap-[4cqw]" style={{ gridTemplateColumns: photos.length > 1 ? '1fr 1fr' : '1fr', width: photos.length > 1 ? '100%' : '76%', marginInline: 'auto' }}>
            {photos.map((src, i) => <div key={i} className="bg-white shadow-paper" style={{ padding: '2.2cqw 2.2cqw 6cqw', transform: `rotate(${[-1.8, 1.6, 1.2, -1.4][i % 4]}deg)` }}><img src={src} alt={`Photo ${i + 1}`} className="block w-full object-cover" style={{ aspectRatio: photos.length > 1 ? '1' : '4 / 3' }} /></div>)}
          </div>)}
        {(message || placeholder) && <div className={`font-${font} whitespace-pre-wrap break-words ${message ? '' : 'opacity-75'}`} style={lined ? { backgroundImage: 'repeating-linear-gradient(transparent 0 calc(1lh - 1px), #bccdd2 calc(1lh - 1px) 1lh)' } : undefined}>{message || placeholder}</div>}
        {signature && <p className={`font-${font} mt-[5cqw]`}>{signature}</p>}
        {drawing.length > 0 && <svg viewBox="0 0 100 45" className="mt-[3cqw] block w-full" role="img" aria-label="A drawing" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">{drawing.map((s, i) => <path key={i} d={strokePath(s)} />)}</svg>}
        {overlay ?? stickers.map((s, i) => <span key={i} className="pointer-events-none absolute" style={{ left: `${s.x}cqw`, top: `${s.y}cqw`, width: `${s.s}cqw`, transform: `translate(-50%, -50%) rotate(${s.r}deg)` }}><Sticker k={s.k} /></span>)}
      </article>
    </div>)
}
