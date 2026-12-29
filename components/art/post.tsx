import type { ReactNode } from 'react'

// Everything postal: the postbox, envelopes, stamps and seals.

export const ENVELOPES = {
  blush:    { label: 'Blush', face: '#f3d3ca', fold: '#e9bdb2', line: '#d49a92', ink: '#6b1f32', lining: '#a83e52', seal: '#6b1f32', seal2: '#4a1424' },
  ivory:    { label: 'Ivory', face: '#fff6e6', fold: '#f3e4cb', line: '#d9c09a', ink: '#5b4034', lining: '#c99c4f', seal: '#a83e52', seal2: '#7f2a40' },
  burgundy: { label: 'Burgundy', face: '#7a2539', fold: '#651b2e', line: '#4a1424', ink: '#fbe6d3', lining: '#e3a49a', seal: '#c99c4f', seal2: '#a87d35' },
  kraft:    { label: 'Brown paper', face: '#d3b188', fold: '#c29c6f', line: '#a27d52', ink: '#4a2f22', lining: '#fff6e6', seal: '#6b1f32', seal2: '#4a1424' },
  airmail:  { label: 'Airmail', face: '#f6f3ea', fold: '#e8e4d6', line: '#c9c3b0', ink: '#2f4350', lining: '#bccdd2', seal: '#a83e52', seal2: '#7f2a40' },
  night:    { label: 'Midnight', face: '#34324f', fold: '#28263f', line: '#1b1a2e', ink: '#f8e3c0', lining: '#c99c4f', seal: '#d98d8b', seal2: '#b4656c' },
} as const
export type EnvelopeKey = keyof typeof ENVELOPES
export const envelope = (key: string) => ENVELOPES[key as EnvelopeKey] ?? ENVELOPES.blush

const HEART = 'M0 -9C-7 -24 -30 -20 -28 -2C-27 12 -10 20 0 31C10 20 27 12 28 -2C30 -20 7 -24 0 -9Z'

function AirmailEdge({ w, h }: { w: number; h: number }) {
  const bits: ReactNode[] = []
  const s = 15
  for (let i = 0, x = 0; x < w; x += s, i++) { const c = i % 4 === 0 ? '#a83e52' : i % 4 === 2 ? '#5d7f8d' : null; if (c) bits.push(<path key={`h${x}`} d={`M${x} 0h${s}l-5 8h-${s}ZM${x} ${h - 8}h${s}l-5 8h-${s}Z`} fill={c} />) }
  for (let i = 0, y = 0; y < h; y += s, i++) { const c = i % 4 === 0 ? '#5d7f8d' : i % 4 === 2 ? '#a83e52' : null; if (c) bits.push(<path key={`v${y}`} d={`M0 ${y}v${s}l8 -5v-${s}ZM${w - 8} ${y}v${s}l8 -5v-${s}Z`} fill={c} />) }
  return <>{bits}</>
}

const STAMP_ART: Record<string, (c: { a: string; b: string }) => ReactNode> = {
  birthday: (c) => <><rect x="-9" y="1" width="18" height="11" fill={c.a} /><path d="M-9 1H9V5C6 8 3 5 0 7C-3 9 -6 5 -9 6Z" fill={c.b} /><path d="M0 1V-7" stroke={c.b} strokeWidth="2.4" /><path d="M0 -14C3 -10 3 -7 0 -7C-3 -7 -3 -10 0 -14Z" fill={c.b} /></>,
  christmas: (c) => <><path d="M0 -14L10 4H5L12 13H-12L-5 4H-10Z" fill={c.a} /><circle cy="-13" r="2.6" fill={c.b} /></>,
  'new-year': (c) => <path d="M0 -14Q2 -2 13 0Q2 2 0 14Q-2 2 -13 0Q-2 -2 0 -14Z" fill={c.a} />,
  graduation: (c) => <><path d="M-14 -2L0 -9L14 -2L0 5Z" fill={c.a} /><path d="M-7 3V8C-7 12 7 12 7 8V3L0 6.5Z" fill={c.b} /></>,
  'get-well': (c) => <><path d="M-10 -5H8C8 6 4 11 -1 11C-7 11 -10 6 -10 -5Z" fill={c.a} /><path d="M8 -2C15 -3 14 6 6 5" stroke={c.a} strokeWidth="2.6" fill="none" /></>,
  flower: (c) => <>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-7.4" rx="4.8" ry="6.4" fill={c.a} transform={`rotate(${a})`} />)}<circle r="3.8" fill={c.b} /></>,
  heart: (c) => <path d={HEART} transform="scale(.46)" fill={c.a} />,
}
const STAMP_FOR: Record<string, string> = { valentines: 'heart', anniversary: 'heart', wedding: 'heart', friendship: 'heart' }

export function Stamp({ occasion, x, y, r = 4 }: { occasion: string; x: number; y: number; r?: number }) {
  const art = STAMP_ART[occasion] ?? STAMP_ART[STAMP_FOR[occasion] ?? 'flower']
  const bumps: ReactNode[] = []
  for (let i = -20; i <= 20; i += 6.7) bumps.push(<circle key={`a${i}`} cx={i} cy="-26" r="2" />, <circle key={`b${i}`} cx={i} cy="26" r="2" />)
  for (let i = -20; i <= 20; i += 6.7) bumps.push(<circle key={`c${i}`} cx="-22" cy={i} r="2" />, <circle key={`d${i}`} cx="22" cy={i} r="2" />)
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M-20 -24H24V28H-20Z" fill="#35201b" opacity=".14" /><g fill="#fffaf1"><path d="M-22 -26H22V26H-22Z" />{bumps}</g>
      <path d="M-17 -21H17V21H-17Z" fill="#6b1f32" />{art({ a: '#f7dcd0', b: '#d9ab5f' })}
    </g>
  )
}

export function Postmark({ x, y, top, bottom, ink = '#35201b' }: { x: number; y: number; top: string; bottom: string; ink?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-9)`} opacity=".72" fill="none" stroke={ink}>
      <circle r="27" strokeWidth="1.8" /><circle r="22.5" strokeWidth=".8" />
      <path d="M29 -11C38 -17 45 -5 55 -11M30 0C39 -6 46 6 56 0M29 11C38 5 45 17 55 11" strokeWidth="1.7" />
      <g fill={ink} stroke="none" textAnchor="middle" fontFamily="var(--font-sans)" fontWeight="700"><text y="-2" fontSize="11">{top}</text><text y="11" fontSize="11">{bottom}</text></g>
    </g>
  )
}

/** The address side: who it is for, a stamp for the occasion, and a postmark with the date. */
export function EnvelopeFront({ design, to, from, occasion, mark, className }: { design: string; to: string; from?: string; occasion: string; mark?: [string, string]; className?: string }) {
  const e = envelope(design)
  const size = Math.min(25, 190 / Math.max(to.length * 0.42, 1))
  return (
    <svg viewBox="0 0 300 200" className={className} role="img" aria-label={`Envelope addressed to ${to}${from ? `, from ${from}` : ''}`} style={{ display: 'block', width: '100%', height: 'auto' }}>
      <rect width="300" height="200" rx="4" fill={e.face} /><path d="M0 150L300 118V196Q300 200 296 200H4Q0 200 0 196Z" fill={e.fold} opacity=".38" />
      {design === 'airmail' && <AirmailEdge w={300} h={200} />}
      <text x="96" y="122" fontFamily="'Marck Script', cursive" fontSize={size} fill={e.ink}>{to}</text>
      <path d="M96 131H250M96 151H222M96 171H186" stroke={e.ink} strokeWidth="1" opacity=".35" />
      {from && <text x="22" y="32" fontFamily="'Marck Script', cursive" fontSize="13.5" fill={e.ink} opacity=".85">{from.length > 22 ? `${from.slice(0, 21)}…` : from}</text>}
      <Stamp occasion={occasion} x={258} y={44} />
      {mark && <Postmark x={196} y={46} top={mark[0]} bottom={mark[1]} ink={e.ink} />}
    </svg>
  )
}

export function Seal({ design, className, style }: { design: string; className?: string; style?: React.CSSProperties }) {
  const e = envelope(design)
  return (
    <svg viewBox="-50 -50 100 100" className={className} style={style} aria-hidden="true">
      <path d="M-2 -44C22 -50 48 -30 47 -4C48 24 30 46 2 45C-26 48 -47 28 -46 2C-48 -24 -28 -46 -2 -44Z" fill={e.seal2} /><circle r="34" fill={e.seal} />
      <path d={HEART} transform="scale(.76) translate(1.6 2.4)" fill={e.seal2} /><path d={HEART} transform="scale(.72)" fill="#fff" opacity=".28" />
      <path d="M-31 -13C-27 -26 -14 -33 -2 -33" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity=".45" />
    </svg>
  )
}

/** The back, in the layers the opening animation needs. viewBox 300 x 200. */
export function EnvelopeInside({ design }: { design: string }) {
  const e = envelope(design)
  return <svg viewBox="0 0 300 200" aria-hidden="true" className="absolute inset-0 h-full w-full"><rect width="300" height="200" rx="4" fill={e.lining} />{Array.from({ length: 60 }, (_, i) => <circle key={i} cx={(i % 12) * 26 + (Math.floor(i / 12) % 2 ? 14 : 2)} cy={Math.floor(i / 12) * 22 + 10} r="2.6" fill={e.face} opacity=".45" />)}</svg>
}
export function EnvelopePocket({ design }: { design: string }) {
  const e = envelope(design)
  return (
    <svg viewBox="0 0 300 200" aria-hidden="true" className="absolute inset-0 h-full w-full">
      <path d="M0 4L146 112L0 200ZM300 4L154 112L300 200Z" fill={e.fold} /><path d="M0 196L134 94C144 87 156 87 166 94L300 196Q300 200 296 200H4Q0 200 0 196Z" fill={e.face} /><path d="M0 197L134 94C144 87 156 87 166 94L300 197" fill="none" stroke={e.line} strokeWidth="1.2" />
    </svg>
  )
}
export function EnvelopeFlap({ design }: { design: string }) {
  const e = envelope(design)
  return <svg viewBox="0 0 300 126" aria-hidden="true" style={{ display: 'block', width: '100%' }}><path d="M0 4Q0 0 4 0H296Q300 0 300 4L168 114C157 123 143 123 132 114Z" fill={e.face} /><path d="M0 4L132 114C143 123 157 123 168 114L300 4" fill="none" stroke={e.line} strokeWidth="1.4" /></svg>
}

/**
 * The postbox. Letters stand in the slot, up to five, so the picture is a true count at a glance.
 * The name plate carries the owner's name.
 */
export function PostboxArt({ name, count, className }: { name: string; count: number; className?: string }) {
  const letters = Math.min(count, 5)
  const looks = ['ivory', 'blush', 'airmail', 'night', 'kraft']
  const plate = Math.min(23, 122 / Math.max(name.length * 0.5, 1))
  return (
    <svg viewBox="0 0 320 430" className={className} role="img" aria-label={`${name}’s postbox, ${count} ${count === 1 ? 'letter' : 'letters'} waiting`} style={{ display: 'block', width: '100%', height: 'auto' }}>
      <ellipse cx="176" cy="416" rx="122" ry="11" fill="#35201b" opacity=".2" />
      <path d="M132 330H188V414H132Z" fill="#6b4a3d" /><path d="M164 330H188V414H164Z" fill="#4f3429" /><path d="M116 404H204V416H116Z" fill="#4f3429" />
      <path d="M284 186V92" stroke="#a87d35" strokeWidth="7" strokeLinecap="round" />{letters > 0 && <g><path d="M283 86H318L309 100L318 114H283Z" fill="#c99c4f" /><path d="M283 100H309L318 114H283Z" fill="#a87d35" /></g>}<path d="M262 178H288V192H262Z" fill="#a87d35" />
      <path d="M40 142C40 74 92 36 156 36C220 36 272 74 272 142V336H40Z" fill="#4a1424" /><path d="M40 142C40 74 86 36 142 36C200 36 246 74 246 142V336H40Z" fill="#6b1f32" />
      <path d="M58 142C58 88 96 54 142 54C190 54 228 88 228 142V318H58Z" fill="#7d2a3e" /><path d="M66 142C66 94 100 62 142 62C186 62 220 94 220 142V310H66Z" fill="#6b1f32" />
      <path d="M66 142C66 110 80 86 102 73" stroke="#d98d8b" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".55" />
      {Array.from({ length: letters }, (_, i) => {
        const e = envelope(looks[i]), x = 82 + i * (letters > 1 ? 62 / (letters - 1) : 0) + (letters === 1 ? 30 : 0), r = [-9, 5, -4, 8, -3][i], up = [6, 22, 0, 16, 8][i]
        return <g key={i} transform={`translate(${x} ${92 - up}) rotate(${r} 29 60)`}><g className="drop" style={{ animationDelay: `${i * 0.12}s` }}><path d="M0 0H58V84H0Z" fill={e.face} /><path d="M40 0H58V84H40Z" fill={e.fold} opacity=".7" /><path d="M42 6H53V20H42Z" fill="#6b1f32" /><path d="M43.5 7.5H51.5V18.5H43.5Z" fill="#f7dcd0" /><path d="M8 30H34M8 37H28" stroke={e.ink} strokeWidth="1.6" opacity=".6" /></g></g>
      })}
      <path d="M66 164H220V310H66Z" fill="#6b1f32" /><path d="M74 156H212C216 156 219 159 219 163V172H67V163C67 159 70 156 74 156Z" fill="#c99c4f" /><path d="M67 170H219V179H67Z" fill="#a87d35" /><path d="M76 160H206" stroke="#f0d6a4" strokeWidth="2" opacity=".8" />
      <path d="M74 200H212V246H74Z" fill="#a87d35" /><path d="M71 197H209V243H71Z" fill="#fff6e6" /><path d="M75 201H205V239H75Z" fill="none" stroke="#c99c4f" strokeWidth="1.3" />
      <text x="140" y={220 + plate * 0.34} textAnchor="middle" fontFamily="var(--font-display)" fontSize={plate} fill="#6b1f32">{name}</text>
      <g transform="translate(142 282)"><circle r="15" fill="#a87d35" /><circle cx="-1.5" cy="-1.5" r="13" fill="#c99c4f" /><path d={HEART} transform="translate(-1.5 -3) scale(.3)" fill="#6b1f32" /></g>
      <path d="M246 142V336H272V142C272 118 266 98 254 80C249 98 246 118 246 142Z" fill="#35201b" opacity=".18" />
    </svg>
  )
}

/** A postmark for a plain date such as 2026-12-20. */
export function postalMark(day: string): [string, string] {
  const [y, m, d] = day.split('-')
  return [`${Number(d)} ${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][Number(m) - 1]}`, y]
}
