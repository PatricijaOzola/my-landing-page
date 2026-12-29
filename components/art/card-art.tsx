import { useId, type ReactNode } from 'react'
import { STICKERS } from '@/lib/choices'
import { PALETTES, type Palette } from './palettes'

// Every card front is drawn in code: sharp at any size, small to load, and the lettering stays
// real text so a name can be set into it. The sheet is 300 x 420. Light falls from the top left.

const n = (v: number) => Math.round(v * 10) / 10
const rad = (d: number) => (d * Math.PI) / 180
function dice(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff }
}

function Leaf({ x, y, len, a, p, w = 0.36 }: { x: number; y: number; len: number; a: number; p: Palette; w?: number }) {
  const h = len * w
  return (
    <g transform={`translate(${n(x)} ${n(y)}) rotate(${n(a)})`}>
      <path d={`M0 0C${n(len * 0.25)} ${n(-h)} ${n(len * 0.7)} ${n(-h)} ${len} 0C${n(len * 0.7)} ${n(h)} ${n(len * 0.25)} ${n(h)} 0 0Z`} fill={p.leaf} />
      <path d={`M0 0L${len} 0C${n(len * 0.7)} ${n(h)} ${n(len * 0.25)} ${n(h)} 0 0Z`} fill={p.leaf2} />
    </g>
  )
}

function Peony({ x, y, r, a, b, c, t = 0 }: { x: number; y: number; r: number; a: string; b: string; c: string; t?: number }) {
  const ring = (count: number, dist: number, rx: number, ry: number, fill: string, off: number) =>
    Array.from({ length: count }, (_, i) => {
      const ang = (360 / count) * i + off
      return <ellipse key={`${dist}${i}`} cx={n(r * dist)} cy={0} rx={n(r * rx)} ry={n(r * ry)} fill={fill} transform={`rotate(${n(ang)})`} />
    })
  return (
    <g transform={`translate(${x} ${y}) rotate(${t})`}>
      {ring(7, 0.58, 0.44, 0.4, b, 0)}
      {ring(7, 0.5, 0.42, 0.36, a, 26)}
      {ring(5, 0.27, 0.32, 0.27, b, 10)}
      {ring(5, 0.2, 0.28, 0.22, a, 44)}
      <circle r={n(r * 0.17)} fill={c} />
      {Array.from({ length: 6 }, (_, i) => <circle key={i} r={n(r * 0.035)} cx={n(Math.cos(rad(i * 60)) * r * 0.25)} cy={n(Math.sin(rad(i * 60)) * r * 0.25)} fill={c} />)}
    </g>
  )
}

function Daisy({ x, y, r, petal, core, t = 0 }: { x: number; y: number; r: number; petal: string; core: string; t?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${t})`}>
      {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={n(r * 0.62)} rx={n(r * 0.4)} ry={n(r * 0.17)} fill={petal} transform={`rotate(${i * 40})`} />)}
      <circle r={n(r * 0.28)} fill={core} />
    </g>
  )
}

function Star({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const k = r * 0.16
  return <path transform={`translate(${n(x)} ${n(y)})`} fill={fill} d={`M0 ${-r}Q${k} ${-k} ${r} 0Q${k} ${k} 0 ${r}Q${-k} ${k} ${-r} 0Q${-k} ${-k} 0 ${-r}Z`} />
}

function Sky({ p, seed, to = 260, count = 34 }: { p: Palette; seed: number; to?: number; count?: number }) {
  const d = dice(seed)
  return <>{Array.from({ length: count }, (_, i) => {
    const x = d() * 300, y = d() * to, big = i % 9 === 0
    if (y < 128 && x > 26 && x < 274) return null // keep the lettering clear
    return big ? <Star key={i} x={x} y={y} r={5 + d() * 3} fill={p.light} /> : <circle key={i} cx={n(x)} cy={n(y)} r={n(0.7 + d() * 0.9)} fill={p.light} opacity={0.8} />
  })}</>
}

const HEART = 'M0 -9C-7 -24 -30 -20 -28 -2C-27 12 -10 20 0 31C10 20 27 12 28 -2C30 -20 7 -24 0 -9Z'

type Motif = (p: Palette, id: string) => ReactNode

const bouquet: Motif = (p) => (
  <>
    <path d="M0 356C70 344 220 348 300 340V420H0Z" fill={p.bg2} />
    {[['M150 330C140 270 96 250 84 206', 0], ['M150 330C150 260 146 220 150 176', 1], ['M152 330C160 270 206 256 222 208', 2], ['M150 330C130 290 80 290 56 262', 3], ['M152 330C170 292 224 296 246 268', 4]].map(([d, i]) => <path key={i} d={d as string} stroke={p.leaf2} strokeWidth="3.4" fill="none" />)}
    <Leaf x={112} y={262} len={58} a={-158} p={p} /><Leaf x={188} y={264} len={58} a={-24} p={p} />
    <Leaf x={148} y={236} len={52} a={-128} p={p} /><Leaf x={152} y={240} len={54} a={-52} p={p} />
    <Leaf x={120} y={300} len={64} a={172} p={p} /><Leaf x={180} y={302} len={66} a={8} p={p} />
    <Leaf x={86} y={210} len={44} a={-110} p={p} /><Leaf x={222} y={212} len={44} a={-66} p={p} />
    <Daisy x={52} y={258} r={27} petal={p.light} core={p.acc2} t={12} />
    <Daisy x={250} y={262} r={29} petal={p.light} core={p.acc2} t={30} />
    <Peony x={92} y={212} r={45} a={p.acc2} b={p.main} c={p.light} t={15} />
    <Peony x={216} y={214} r={43} a={p.acc} b={p.acc2} c={p.main2} t={48} />
    <Peony x={152} y={196} r={52} a={p.main} b={p.main2} c={p.acc} />
    <Daisy x={128} y={262} r={24} petal={p.light} core={p.acc2} />
    <Peony x={180} y={266} r={31} a={p.acc2} b={p.main2} c={p.acc} t={70} />
    <ellipse cx="176" cy="392" rx="76" ry="9" fill={p.ink} opacity=".16" />
    <path d="M112 288H188C184 306 206 324 206 352C206 378 186 392 150 392C114 392 94 378 94 352C94 324 116 306 112 288Z" fill={p.light} />
    <path d="M164 288H188C184 306 206 324 206 352C206 378 186 392 150 392C176 384 184 366 180 344C176 322 160 310 164 288Z" fill={p.acc2} opacity=".42" />
    <path d="M99 338C124 348 176 348 201 338M95 356C124 366 176 366 205 356" stroke={p.main} strokeWidth="2.6" fill="none" />
    <path d="M202 326C234 314 236 364 203 366" stroke={p.light} strokeWidth="8" fill="none" strokeLinecap="round" />
  </>
)

const cake: Motif = (p) => (
  <>
    <path d="M0 330H300V420H0Z" fill={p.bg2} />
    {[...Array(9)].map((_, i) => <path key={i} d={`M${i * 40 - 20} 420L${i * 36 + 6} 330`} stroke={p.bg} strokeWidth="2" />)}
    <ellipse cx="166" cy="388" rx="100" ry="10" fill={p.ink} opacity=".15" />
    <path d="M140 352H160L168 388H132Z" fill={p.acc2} /><path d="M44 340H256C256 356 214 362 150 362C86 362 44 356 44 340Z" fill={p.acc2} /><ellipse cx="150" cy="340" rx="106" ry="13" fill={p.acc} />
    <path d="M66 266H234V332C234 344 66 344 66 332Z" fill={p.main} /><path d="M196 266H234V332C234 338 216 341 196 342Z" fill={p.main2} />
    <path d="M66 262C66 250 234 250 234 262V284C230 296 220 296 216 284C212 276 204 276 200 288C196 304 184 304 180 288C176 278 168 278 164 286C160 296 150 296 146 286C142 278 134 278 130 292C126 308 114 308 110 292C107 280 100 278 96 286C90 298 70 298 66 284Z" fill={p.light} />
    <path d="M100 200H200V256C200 264 100 264 100 256Z" fill={p.acc2} /><path d="M176 200H200V256C200 260 190 261 176 262Z" fill={p.main2} opacity=".45" />
    <path d="M100 196C100 187 200 187 200 196V212C197 222 188 222 185 212C182 206 175 206 172 216C168 229 158 229 154 216C151 207 144 207 141 213C137 222 128 222 125 213C121 207 103 224 100 210Z" fill={p.light} />
    {[116, 139, 162, 184].map((x, i) => (
      <g key={x}>
        <circle cx={x} cy={i % 2 ? 134 : 128} r="17" fill={p.acc} opacity=".55" />
        <rect x={x - 3.5} y={i % 2 ? 148 : 142} width="7" height="48" fill={i % 2 ? p.main : p.leaf} /><rect x={x + 0.6} y={i % 2 ? 148 : 142} width="2.9" height="48" fill={i % 2 ? p.main2 : p.leaf2} />
        <path transform={`translate(${x} ${i % 2 ? 136 : 130})`} d="M0 -14C7 -5 7 9 0 9C-7 9 -7 -5 0 -14Z" fill={p.acc2} /><path transform={`translate(${x} ${i % 2 ? 139 : 133})`} d="M0 -6C3 -2 3 5 0 5C-3 5 -3 -2 0 -6Z" fill={p.light} />
      </g>
    ))}
    {[84, 108, 132, 156, 180, 204, 222].map((x, i) => <circle key={x} cx={x} cy={326 - (i % 2) * 3} r="6.5" fill={i % 2 ? p.acc : p.light} />)}
  </>
)

const balloons: Motif = (p, id) => {
  const set = [[92, 226, 40, p.acc2, p.main2], [214, 214, 42, p.acc, p.acc2], [60, 296, 32, p.leaf, p.leaf2], [150, 256, 50, p.main, p.main2], [238, 296, 31, p.light, p.bg2], [118, 322, 27, p.acc, p.acc2], [186, 330, 28, p.acc2, p.main]] as const
  return (
    <>
      <g fill={p.light} opacity=".55"><path d="M-20 340C0 316 36 316 48 336C70 326 92 340 92 356H-20Z" /><path d="M206 380C220 356 252 356 264 374C284 364 310 374 316 390H206Z" /></g>
      {set.map(([x, y, r], i) => <path key={i} d={`M${x} ${y + r * 1.2}C${x} ${y + r + 50} ${150 + (x - 150) * 0.2} 392 152 440`} stroke={p.ink} strokeWidth="1.1" fill="none" opacity=".7" />)}
      {set.map(([x, y, r, a, b], i) => {
        const body = `M${x} ${y - r}C${n(x + r * 0.95)} ${y - r} ${n(x + r)} ${n(y + r * 0.35)} ${x} ${n(y + r * 1.15)}C${x - r} ${n(y + r * 0.35)} ${n(x - r * 0.95)} ${y - r} ${x} ${y - r}Z`
        return (
          <g key={i}>
            <clipPath id={`${id}b${i}`}><path d={body} /></clipPath>
            <path d={`M${x - 5} ${y + r * 1.24}L${x} ${y + r * 1.08}L${x + 5} ${y + r * 1.24}Z`} fill={b} />
            <path d={body} fill={b} />
            <ellipse cx={n(x - r * 0.24)} cy={n(y - r * 0.12)} rx={n(r * 0.98)} ry={n(r * 1.14)} fill={a} clipPath={`url(#${id}b${i})`} />
            <ellipse cx={n(x - r * 0.42)} cy={n(y - r * 0.4)} rx={n(r * 0.13)} ry={n(r * 0.26)} fill="#fff" opacity=".6" transform={`rotate(28 ${n(x - r * 0.42)} ${n(y - r * 0.4)})`} />
          </g>
        )
      })}
    </>
  )
}

const cat: Motif = (p, id) => {
  const body = 'M150 214C196 214 214 240 214 268C214 290 232 320 238 360C242 392 240 420 240 440H60C60 420 58 392 62 360C68 320 86 290 86 268C86 240 104 214 150 214Z'
  return (
    <>
      <circle cx="150" cy="318" r="128" fill={p.bg2} />
      <clipPath id={`${id}c`}><path d={body} /></clipPath>
      <path d="M232 400C286 396 292 330 262 316C244 308 238 330 252 336C266 344 256 370 226 368Z" fill={p.main2} />
      <path d={body} fill={p.main} />
      <path d="M176 200C240 220 260 300 262 440H196C206 380 204 300 176 200Z" fill={p.main2} clipPath={`url(#${id}c)`} />
      <path d="M118 330C118 306 182 306 182 330C188 372 176 440 150 440C124 440 112 372 118 330Z" fill={p.light} />
      <path d="M92 232L84 176C84 170 90 168 95 172L132 200ZM208 232L216 176C216 170 210 168 205 172L168 200Z" fill={p.main} /><path d="M99 214L94 188L118 206ZM201 214L206 188L182 206Z" fill={p.acc2} />
      <path d="M150 190C196 190 220 218 218 250C216 284 188 302 150 302C112 302 84 284 82 250C80 218 104 190 150 190Z" fill={p.main} />
      <path d="M178 194C206 202 219 224 218 250C216 284 188 302 150 302C186 290 200 240 178 194Z" fill={p.main2} opacity=".6" />
      <path d="M150 256C172 250 186 264 180 280C174 294 160 296 150 290C140 296 126 294 120 280C114 264 128 250 150 256Z" fill={p.light} />
      <path d="M104 246C110 236 126 236 132 246M168 246C174 236 190 236 196 246" stroke={p.light} strokeWidth="4.4" fill="none" strokeLinecap="round" />
      <path d="M143 260H157L150 268Z" fill={p.acc2} /><path d="M150 268V275M150 275C146 281 139 281 136 277M150 275C154 281 161 281 164 277" stroke={p.main2} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M112 270L70 262M112 278L72 284M188 270L230 262M188 278L228 284" stroke={p.light} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M122 196L156 112L184 192C166 202 140 204 122 196Z" fill={p.acc} /><path d="M156 112L184 192C178 196 170 198 162 199Z" fill={p.acc2} />
      <path d="M131 174L182 184M140 152L171 158" stroke={p.leaf} strokeWidth="6" /><circle cx="156" cy="112" r="11" fill={p.light} />
      <path d="M98 296C128 316 172 316 202 296L206 308C174 330 126 330 94 308Z" fill={p.acc} /><path d="M150 316L128 304V332ZM150 316L172 304V332Z" fill={p.leaf} /><circle cx="150" cy="317" r="6" fill={p.leaf2} />
    </>
  )
}

const tree: Motif = (p) => {
  const tier = (y: number, w: number, h: number, i: number) => (
    <g key={i}>
      <path d={`M150 ${y}C${150 - w * 0.2} ${y + h * 0.55} ${150 - w * 0.6} ${y + h * 0.85} ${150 - w} ${y + h}C${150 - w * 0.5} ${y + h * 1.14} ${150 + w * 0.5} ${y + h * 1.14} ${150 + w} ${y + h}C${150 + w * 0.6} ${y + h * 0.85} ${150 + w * 0.2} ${y + h * 0.55} 150 ${y}Z`} fill="#57705a" />
      <path d={`M150 ${y}C${150 + w * 0.02} ${y + h * 0.7} ${150 + w * 0.2} ${y + h} ${150 + w * 0.3} ${y + h * 1.09}C${150 + w * 0.6} ${y + h * 1.07} ${150 + w * 0.8} ${y + h * 1.05} ${150 + w} ${y + h}C${150 + w * 0.6} ${y + h * 0.85} ${150 + w * 0.2} ${y + h * 0.55} 150 ${y}Z`} fill="#3e5546" />
      <path d={`M150 ${y}C${150 - w * 0.2} ${y + h * 0.55} ${150 - w * 0.6} ${y + h * 0.85} ${150 - w} ${y + h}C${150 - w * 0.72} ${y + h * 0.97} ${150 - w * 0.3} ${y + h * 0.74} 150 ${y}Z`} fill={p.light} />
    </g>
  )
  return (
    <>
      <Sky p={p} seed={77} to={330} count={60} />
      <path d="M0 320C60 290 120 300 170 312C220 322 260 300 300 296V420H0Z" fill="#8f8ca6" /><path d="M0 356C70 326 180 336 300 352V420H0Z" fill="#dcd5dd" />
      <path d="M0 382C90 360 210 366 300 384V420H0Z" fill={p.light} />
      <ellipse cx="180" cy="374" rx="84" ry="8" fill="#a9a3b8" opacity=".7" /><rect x="139" y="346" width="22" height="30" fill="#6b4334" /><rect x="152" y="346" width="9" height="30" fill="#4d2c24" />
      {tier(268, 88, 78, 0)}{tier(216, 70, 74, 1)}{tier(166, 50, 68, 2)}
      <Star x={150} y={162} r={20} fill={p.main} />
      {[[120, 246], [172, 238], [104, 304], [150, 296], [196, 306], [84, 350], [134, 352], [182, 350], [216, 344], [146, 220]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="8.5" fill={p.main} opacity=".28" /><circle cx={x} cy={y} r="3.8" fill={i % 3 ? p.main : p.acc} /></g>)}
    </>
  )
}

const wreath: Motif = (p) => {
  const d = dice(41), R = 104, C = [150, 210]
  return (
    <>
      <circle cx="150" cy="210" r={R} fill="none" stroke={p.leaf2} strokeWidth="2" />
      {Array.from({ length: 34 }, (_, i) => {
        const a = (360 / 34) * i, x = C[0] + Math.cos(rad(a)) * R, y = C[1] + Math.sin(rad(a)) * R
        return <g key={i}><Leaf x={x} y={y} len={30 + d() * 9} a={a + 52 + d() * 14} p={p} w={0.3} /><Leaf x={x} y={y} len={26 + d() * 8} a={a + 128 + d() * 14} p={p} w={0.3} /></g>
      })}
      {Array.from({ length: 16 }, (_, i) => {
        const a = 22.5 * i + d() * 10, r = R + (d() - 0.5) * 34, x = n(C[0] + Math.cos(rad(a)) * r), y = n(C[1] + Math.sin(rad(a)) * r)
        return <g key={i}><circle cx={x} cy={y} r="6" fill={p.acc2} /><circle cx={x - 1} cy={y - 1} r="4.6" fill={p.acc} /></g>
      })}
      <Peony x={82} y={292} r={27} a={p.main} b={p.main2} c={p.acc} /><Peony x={122} y={314} r={20} a={p.light} b={p.main} c={p.acc2} t={30} /><Peony x={222} y={134} r={22} a={p.main} b={p.main2} c={p.acc} t={12} />
    </>
  )
}

const heart: Motif = (p) => (
  <>
    <circle cx="150" cy="262" r="142" fill={p.bg2} />
    <g transform="rotate(-7 150 270)">
      <path d="M48 200H268V348H48Z" fill={p.ink} opacity=".16" />
      <path d="M40 190H260V338H40Z" fill={p.light} /><path d="M40 190L140 272L40 338ZM260 190L160 272L260 338Z" fill={p.acc} /><path d="M40 338L136 262C144 256 156 256 164 262L260 338Z" fill={p.light} /><path d="M40 338L136 262C144 256 156 256 164 262L260 338" fill="none" stroke={p.acc2} strokeWidth="1.4" opacity=".6" />
      <path d="M40 190H260L164 274C156 281 144 281 136 274Z" fill={p.acc} /><path d="M40 190L136 274C144 281 156 281 164 274L260 190" fill="none" stroke={p.acc2} strokeWidth="1.4" />
    </g>
    <g transform="translate(152 268)">
      <path d="M-2 -44C22 -50 48 -30 47 -4C48 24 30 46 2 45C-26 48 -47 28 -46 2C-48 -24 -28 -46 -2 -44Z" fill={p.main2} /><circle r="34" fill={p.main} />
      <path d={HEART} transform="scale(.74) translate(1.5 2)" fill={p.main2} /><path d={HEART} transform="scale(.72)" fill={p.acc2} /><path d="M-32 -12C-28 -26 -14 -34 -2 -34" stroke={p.acc2} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
    </g>
    <Leaf x={224} y={356} len={52} a={-160} p={p} /><Leaf x={232} y={350} len={46} a={-100} p={p} /><Peony x={238} y={352} r={33} a={p.acc2} b={p.main} c={p.light} />
    <Leaf x={64} y={196} len={44} a={-60} p={p} /><Leaf x={60} y={200} len={46} a={-150} p={p} /><Peony x={62} y={200} r={25} a={p.light} b={p.acc2} c={p.main} />
  </>
)

const moon: Motif = (p, id) => (
  <>
    <Sky p={p} seed={19} to={330} count={58} />
    <clipPath id={`${id}m`}><circle cx="150" cy="222" r="82" /></clipPath>
    <circle cx="150" cy="222" r="104" fill={p.main} opacity=".13" /><circle cx="150" cy="222" r="82" fill={p.main2} />
    <g clipPath={`url(#${id}m)`}><circle cx="136" cy="210" r="82" fill={p.main} /><g fill={p.main2} opacity=".55"><circle cx="112" cy="196" r="13" /><circle cx="154" cy="168" r="8" /><circle cx="168" cy="232" r="18" /><circle cx="118" cy="252" r="9" /><circle cx="196" cy="196" r="7" /></g></g>
    <path d="M20 268C40 246 78 250 86 268C108 256 136 266 138 284H8C8 274 12 270 20 268Z" fill={p.light} opacity=".92" /><path d="M188 296C202 278 232 280 240 296C258 288 282 296 284 310H176C176 302 180 298 188 296Z" fill={p.acc} />
    <path d="M0 356C60 322 120 324 166 344C214 364 256 340 300 332V420H0Z" fill={p.leaf} /><path d="M0 388C80 362 190 368 300 392V420H0Z" fill={p.leaf2} />
    <path d="M196 348L222 326L248 348V374H196Z" fill={p.light} /><path d="M222 326L248 348V374H232V336Z" fill={p.acc2} opacity=".5" /><path d="M190 350L222 322L254 350L248 354L222 331L196 354Z" fill={p.acc2} /><rect x="207" y="352" width="14" height="13" fill={p.main} /><path d="M236 334V320H243V340Z" fill={p.acc2} />
    <path d="M86 376L104 320L122 376Z" fill={p.bg2} /><path d="M56 384L70 340L84 384Z" fill={p.bg2} /><path d="M264 374L276 338L288 374Z" fill={p.bg2} />
  </>
)

const glasses: Motif = (p, id) => {
  const coupe = (flip: boolean) => (
    <g transform={flip ? 'translate(300 0) scale(-1 1)' : undefined}>
      <g transform="rotate(14 90 300)">
        <path d="M86 268H94L96 366H84Z" fill={p.light} opacity=".85" /><path d="M56 372C56 362 124 362 124 372C124 380 56 380 56 372Z" fill={p.light} />
        <path d="M34 186H146C148 236 124 270 90 272C56 270 32 236 34 186Z" fill={p.light} opacity=".34" /><path d="M36 208H144C140 242 120 264 90 266C60 264 40 242 36 208Z" fill={flip ? p.acc : p.main} /><path d="M100 208H144C140 242 120 264 90 266C108 254 110 230 100 208Z" fill={flip ? p.acc2 : p.main2} opacity=".7" />
        <ellipse cx="90" cy="208" rx="54" ry="6" fill={p.light} opacity=".75" /><path d="M34 186H146" stroke={p.light} strokeWidth="3" /><path d="M46 196C48 220 56 238 66 248" stroke={p.light} strokeWidth="4" fill="none" strokeLinecap="round" opacity=".8" />
      </g>
    </g>
  )
  const d = dice(9)
  return (
    <>
      <clipPath id={`${id}g`}><rect width="300" height="420" /></clipPath>
      <g clipPath={`url(#${id}g)`}>{Array.from({ length: 24 }, (_, i) => <path key={i} d="M150 214L-14 -330H14Z" transform={`rotate(${i * 15} 150 214)`} fill={p.bg2} style={{ transformBox: 'view-box' }} opacity={i % 2 ? 0 : 0.75} />)}</g>
      {coupe(false)}{coupe(true)}
      {Array.from({ length: 26 }, (_, i) => { const x = 150 + (d() - 0.5) * 210, y = 196 - d() * 62; return i % 5 ? <circle key={i} cx={n(x)} cy={n(y)} r={n(1.6 + d() * 4.4)} fill={i % 2 ? p.main : p.light} opacity=".9" /> : <Star key={i} x={x} y={y} r={8 + d() * 5} fill={p.light} /> })}
    </>
  )
}

const bird: Motif = (p) => (
  <>
    <g fill={p.light} opacity=".6"><path d="M-10 352C14 324 60 326 74 350C96 338 130 348 134 370H-10Z" /><path d="M196 196C206 178 236 178 244 194C262 186 286 194 290 210H186C186 202 190 198 196 196Z" /></g>
    <g transform="rotate(-8 150 260)">
      <path d="M58 300L6 336L52 324L30 362L92 316Z" fill={p.main2} />
      <path d="M50 304C78 262 128 244 176 250C204 236 232 246 236 266C232 300 190 326 140 326C100 326 70 320 50 304Z" fill={p.main} /><path d="M80 316C130 318 190 306 232 280C222 308 184 326 140 326C116 326 96 322 80 316Z" fill={p.light} />
      <path d="M176 262C150 226 104 178 44 162C60 216 92 268 142 292Z" fill={p.main2} /><path d="M176 262C156 232 122 196 80 178C94 218 116 254 150 282Z" fill={p.main} />
      <path d="M190 254C186 214 196 172 226 140C246 184 240 232 220 262Z" fill={p.main2} />
      <path d="M234 262L254 266L235 274Z" fill={p.acc2} /><circle cx="216" cy="262" r="4" fill={p.light} /><circle cx="216.6" cy="262" r="2.2" fill={p.ink} /><path d="M196 276C212 292 230 284 235 272Z" fill={p.acc2} />
    </g>
    <path d="M240 262C246 270 244 282 238 292" stroke={p.ink} strokeWidth="1.6" fill="none" />
    <g transform="translate(236 316) rotate(9)"><path d="M-37 -23H43V33H-37Z" fill={p.ink} opacity=".16" /><path d="M-42 -28H38V28H-42Z" fill={p.light} /><path d="M-42 -28L-2 6L38 -28" fill={p.acc} stroke={p.acc2} strokeWidth="1.4" /><path d={HEART} transform="translate(-2 2) scale(.32)" fill={p.main} /></g>
  </>
)

const teacup: Motif = (p) => (
  <>
    <path d="M0 338H300V420H0Z" fill={p.bg2} />
    {[...Array(5)].map((_, i) => <path key={i} d={`M0 ${350 + i * 16}H300`} stroke={p.bg} strokeWidth="2.4" opacity=".7" />)}
    {[[118, 0], [150, -14], [182, 4]].map(([x, o]) => <path key={x} d={`M${x} ${214 + o}C${x - 20} ${196 + o} ${x + 18} ${182 + o} ${x} ${160 + o}`} stroke={p.light} strokeWidth="6" fill="none" strokeLinecap="round" opacity=".85" />)}
    <ellipse cx="164" cy="378" rx="122" ry="13" fill={p.ink} opacity=".16" /><path d="M34 354H266C262 374 216 380 150 380C84 380 38 374 34 354Z" fill={p.acc2} /><ellipse cx="150" cy="354" rx="116" ry="15" fill={p.light} /><ellipse cx="150" cy="354" rx="76" ry="9" fill={p.acc2} opacity=".5" />
    <path d="M222 252C274 238 280 316 206 318" stroke={p.main2} strokeWidth="13" fill="none" /><path d="M222 250C270 238 276 312 206 314" stroke={p.main} strokeWidth="8" fill="none" />
    <path d="M68 234H232C234 296 204 352 150 354C96 352 66 296 68 234Z" fill={p.main} /><path d="M190 234H232C234 296 204 352 150 354C186 340 198 286 190 234Z" fill={p.main2} />
    <ellipse cx="150" cy="234" rx="82" ry="15" fill={p.light} /><ellipse cx="150" cy="236" rx="73" ry="10.5" fill="#a4552f" /><path d="M96 238C110 243 150 246 180 243" stroke="#d08b52" strokeWidth="3" fill="none" strokeLinecap="round" />
    <Leaf x={122} y={312} len={34} a={-150} p={p} /><Leaf x={140} y={316} len={34} a={-20} p={p} /><Peony x={132} y={296} r={27} a={p.acc} b={p.acc2} c={p.acc2} />
    <Leaf x={236} y={364} len={50} a={-22} p={p} /><Daisy x={238} y={362} r={21} petal={p.light} core={p.acc2} t={9} /><Daisy x={52} y={366} r={17} petal={p.light} core={p.acc2} />
  </>
)

const stamp: Motif = (p, id) => {
  const holes: ReactNode[] = []
  for (let x = 60; x <= 240; x += 15) holes.push(<circle key={`t${x}`} cx={x} cy={128} r="4.6" fill={p.bg} />, <circle key={`b${x}`} cx={x} cy={368} r="4.6" fill={p.bg} />)
  for (let y = 143; y < 366; y += 15) holes.push(<circle key={`l${y}`} cx={52} cy={y} r="4.6" fill={p.bg} />, <circle key={`r${y}`} cx={248} cy={y} r="4.6" fill={p.bg} />)
  return (
    <>
      <path d="M0 0H300V16H0ZM0 404H300V420H0Z" fill={p.bg2} />
      {Array.from({ length: 16 }, (_, i) => <g key={i}><path d={`M${i * 22 - 8} 0H${i * 22 + 4}L${i * 22 - 4} 16H${i * 22 - 16}Z`} fill={i % 2 ? p.acc : p.main} /><path d={`M${i * 22 - 8} 404H${i * 22 + 4}L${i * 22 - 4} 420H${i * 22 - 16}Z`} fill={i % 2 ? p.acc : p.main} /></g>)}
      <g transform="rotate(-3 150 248)">
        <path d="M58 136H254V376H58Z" fill={p.ink} opacity=".18" /><path d="M52 128H248V368H52Z" fill={p.light} />{holes}
        <clipPath id={`${id}s`}><path d="M68 144H232V352H68Z" /></clipPath><path d="M68 144H232V352H68Z" fill={p.main} />
        <g clipPath={`url(#${id}s)`}>
          <circle cx="150" cy="262" r="86" fill={p.main2} />
          <path d="M150 360C146 316 118 300 104 262M150 360C152 306 150 280 150 232M150 360C156 316 184 304 198 268" stroke={p.leaf2} strokeWidth="3.4" fill="none" />
          <Leaf x={140} y={326} len={52} a={-150} p={p} /><Leaf x={156} y={326} len={52} a={-30} p={p} /><Leaf x={118} y={286} len={36} a={-170} p={p} /><Leaf x={184} y={288} len={36} a={-10} p={p} />
          <Peony x={104} y={256} r={27} a={p.acc} b={p.acc2} c={p.light} /><Peony x={198} y={260} r={27} a={p.acc} b={p.acc2} c={p.light} t={20} /><Peony x={150} y={222} r={37} a={p.light} b={p.acc} c={p.acc2} />
        </g>
        <text x="80" y="341" fontFamily="var(--font-display)" fontSize="20" fill={p.light}>15 c</text>
      </g>
      <g stroke={p.ink} fill="none" strokeWidth="2" opacity=".62"><circle cx="228" cy="146" r="37" /><circle cx="228" cy="146" r="25" /><path d="M264 128C274 122 282 134 300 128M266 142C276 136 284 148 300 142M264 156C274 150 282 162 300 156" /></g>
    </>
  )
}

const pears: Motif = (p, id) => {
  const pear = 'M0 -92C22 -92 28 -66 30 -44C34 -14 62 2 62 42C62 80 34 98 0 98C-34 98 -62 80 -62 42C-62 2 -34 -14 -30 -44C-28 -66 -22 -92 0 -92Z'
  const one = (k: string, a: string, b: string) => (
    <>
      <clipPath id={id + k}><path d={pear} /></clipPath>
      <path d="M0 -88C-2 -104 4 -114 12 -120" stroke="#6b4334" strokeWidth="6" fill="none" strokeLinecap="round" /><path d={pear} fill={b} />
      <g clipPath={`url(#${id}${k})`}><path d={pear} fill={a} transform="translate(-17 -7)" /><path d="M-42 26C-44 6 -26 -6 -20 -28" stroke={p.light} strokeWidth="7" fill="none" strokeLinecap="round" opacity=".65" /></g>
      {[[-6, 40], [10, 58], [-18, 66], [18, 30], [2, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.7" fill={b} />)}
    </>
  )
  return (
    <>
      <path d="M0 346H300V420H0Z" fill={p.bg2} /><circle cx="150" cy="238" r="108" fill={p.bg2} opacity=".7" />
      <ellipse cx="124" cy="374" rx="78" ry="9" fill={p.ink} opacity=".2" /><ellipse cx="226" cy="372" rx="70" ry="8" fill={p.ink} opacity=".2" />
      <g transform="translate(196 278) rotate(-11) scale(.94)">{one('p2', p.main, p.main2)}<Leaf x={10} y={-112} len={42} a={18} p={p} w={0.42} /></g>
      <g transform="translate(106 274) rotate(7)">{one('p1', p.acc, p.acc2)}<Leaf x={10} y={-112} len={46} a={-152} p={p} w={0.42} /></g>
    </>
  )
}

const cap: Motif = (p) => {
  const d = dice(23)
  return (
    <>
      <path d="M0 420V356C60 320 240 320 300 356V420Z" fill={p.bg2} />
      {Array.from({ length: 34 }, (_, i) => <rect key={i} x={n(d() * 292)} y={n(134 + d() * 240)} width="5" height="11" rx="1" fill={[p.acc, p.main, p.light, p.leaf][i % 4]} transform={`rotate(${i * 47})`} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} opacity=".95" />)}
      <g transform="translate(150 258) rotate(-13)">
        <path d="M-58 14V62C-58 84 58 84 58 62V14Z" fill={p.main2} /><path d="M20 24V77C44 74 58 69 58 62V14Z" fill={p.ink} opacity=".22" />
        <path d="M-122 0L0 -52L122 0L0 52Z" fill={p.main} /><path d="M-122 0L0 52L122 0V8L0 60L-122 8Z" fill={p.main2} />
        <path d="M0 -2C40 2 82 10 96 24C100 44 94 62 96 84" stroke={p.acc} strokeWidth="4" fill="none" /><circle r="7" cy="-1" fill={p.acc2} /><path d="M88 82H104L110 122C102 128 90 128 82 122Z" fill={p.acc} /><path d="M98 82H104L110 122C106 125 101 126 98 126Z" fill={p.acc2} /><rect x="87" y="80" width="18" height="9" fill={p.acc2} />
      </g>
      {[-1, 1].map((s) => <g key={s} transform={`translate(150 392) scale(${s} 1)`}><path d="M6 0C50 0 90 -22 112 -62" stroke={p.leaf2} strokeWidth="3" fill="none" />{[[28, -2, -48], [28, -2, 20], [54, -9, -60], [54, -9, 6], [78, -22, -76], [78, -22, -10], [98, -40, -92], [98, -40, -26], [112, -62, -58]].map(([x, y, a], i) => <Leaf key={i} x={x} y={y} len={28} a={a} p={p} />)}</g>)}
    </>
  )
}

const hills: Motif = (p) => (
  <>
    <circle cx="198" cy="222" r="74" fill={p.light} opacity=".35" /><circle cx="198" cy="222" r="50" fill={p.light} />
    <path d="M0 262L62 206L104 244L150 190L214 256L254 226L300 260V420H0Z" fill={p.acc2} opacity=".75" /><path d="M62 206L104 244L90 262L70 236ZM150 190L214 256L178 262L160 224Z" fill={p.main2} opacity=".28" />
    <path d="M0 290C56 254 118 262 168 286C216 308 262 282 300 276V420H0Z" fill={p.leaf} /><path d="M0 330C70 290 150 312 206 332C246 346 276 336 300 326V420H0Z" fill={p.leaf2} />
    <path d="M166 288C132 300 200 314 164 330C116 350 196 368 128 420H214C236 372 160 356 190 334C212 314 156 304 174 289Z" fill={p.light} />
    <path d="M0 384C60 352 100 372 132 420H0Z" fill={p.main2} /><path d="M300 372C256 360 224 384 206 420H300Z" fill={p.main} />
    <path d="M62 306L80 290L98 306V324H62Z" fill={p.light} /><path d="M56 308L80 286L104 308L98 311L80 295L62 311Z" fill={p.main} /><rect x="74" y="309" width="10" height="15" fill={p.main2} />
    {[[236, 330, 1], [254, 336, 1.25], [36, 330, 1.1], [24, 338, 0.9]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 -40C9 -24 9 -6 0 0C-9 -6 -9 -24 0 -40Z" fill={p.bg2} /><path d="M0 -40C9 -24 9 -6 0 0Z" fill={p.ink} opacity=".35" /></g>)}
    <path d="M70 166C76 158 82 160 84 166C88 158 94 160 98 164M106 184C111 178 115 179 117 184C120 178 125 179 128 182" stroke={p.ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  </>
)

const type: Motif = (p) => (
  <>
    {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={i * 30} cy="0" r="15" fill={p.main} />)}
    {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={i * 30} cy="420" r="15" fill={p.main} />)}
    <circle cx="268" cy="388" r="62" fill={p.acc} /><circle cx="268" cy="388" r="37" fill={p.acc2} />
    <Star x={246} y={64} r={20} fill={p.acc} /><Star x={40} y={372} r={13} fill={p.main} />
  </>
)

export const MOTIFS = { bouquet, cake, balloons, cat, tree, wreath, heart, moon, glasses, bird, teacup, stamp, pears, cap, hills, type } as const
export type ArtKey = keyof typeof MOTIFS

export function frontLines(text: string, name: string) {
  const clean = name.trim()
  return (clean ? text.replaceAll('{name}', clean) : text.replace(/,?\s*\{name\}/g, '')).split('\n').filter(Boolean)
}

export function CardFront({ art, palette, text, name = '', className }: { art: string; palette: string; text: string; name?: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const p = PALETTES[palette] ?? PALETTES.blush
  const draw = MOTIFS[art as ArtKey] ?? MOTIFS.bouquet
  const lines = frontLines(text, name)
  const longest = Math.max(...lines.map((l) => l.length), 1)
  const fit = (max: number, width: number) => Math.min(max, width / (longest * 0.5))

  const tall = art === 'cat' || art === 'cake' || art === 'moon' // the drawing reaches high up the sheet
  let size = fit(tall ? 31 : 36, 252), y = 0, x = 150, lead = 1.1
  let anchor: 'middle' | 'start' = 'middle'
  if (art === 'type') { size = Math.min(92, 258 / (longest * 0.57)); anchor = 'start'; x = 22; lead = 0.98; y = 210 - (lines.length * size * lead) / 2 + size * 0.76 }
  else if (art === 'wreath') { size = fit(30, 136); y = 210 - ((lines.length - 1) * size * lead) / 2 + size * 0.32 }
  else y = Math.max(24 + size * 0.7, (tall ? 58 : 74) - ((lines.length - 1) * size * lead) / 2 + size * 0.3)

  return (
    <svg viewBox="0 0 300 420" className={className} role="img" aria-label={`Card front: ${lines.join(' ')}`} style={{ display: 'block', width: '100%', height: 'auto' }}>
      <rect width="300" height="420" fill={p.bg} />
      {draw(p, id)}
      <text fontFamily="var(--font-display)" fontSize={n(size)} fill={p.ink} textAnchor={anchor}>
        {lines.map((l, i) => <tspan key={i} x={x} y={n(y + i * size * lead)}>{l}</tspan>)}
      </text>
    </svg>
  )
}

/** Pressed flowers and small cut-outs people place on their letters. */
export function Sticker({ k }: { k: string }) {
  const p = PALETTES.ivory
  const art: Record<(typeof STICKERS)[number]['key'], ReactNode> = {
    rose: <><Leaf x={-4} y={8} len={36} a={140} p={p} /><Leaf x={4} y={8} len={36} a={40} p={p} /><Peony x={0} y={-6} r={30} a={p.main} b={p.main2} c={p.acc} /></>,
    peony: <><Leaf x={0} y={10} len={38} a={160} p={p} /><Peony x={2} y={-2} r={31} a="#efc9c0" b="#d98d8b" c={p.acc} /></>,
    daisy: <><path d="M0 0C4 18 2 30 -4 44" stroke={p.leaf2} strokeWidth="3" fill="none" /><Leaf x={0} y={26} len={24} a={-20} p={p} /><Daisy x={0} y={-12} r={29} petal="#fff" core={p.acc} /></>,
    sprig: <><path d="M-30 34C-10 20 14 -8 28 -38" stroke={p.leaf2} strokeWidth="2.6" fill="none" />{[[-18, 26, -80], [-18, 26, 10], [0, 9, -95], [0, 9, -8], [15, -13, -110], [15, -13, -20], [27, -36, -58]].map(([x, y, a], i) => <Leaf key={i} x={x} y={y} len={25} a={a} p={p} />)}</>,
    heart: <><path d={HEART} transform="translate(2 -4) scale(1.3)" fill={p.main2} /><path d={HEART} transform="translate(0 -6) scale(1.3)" fill={p.main} /><path d="M-26 -14C-24 -23 -16 -25 -11 -23" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".5" /></>,
    star: <><Star x={2} y={2} r={42} fill={p.acc2} /><Star x={0} y={0} r={42} fill={p.acc} /></>,
    sun: <>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M-3 -29H3L0 -44Z" fill={p.acc2} transform={`rotate(${i * 30})`} />)}<circle r="24" fill={p.acc} /></>,
    kiss: <g transform="rotate(-12)"><path d="M-38 -3C-24 -20 -10 -21 0 -13C10 -21 24 -20 38 -3C20 -6 -20 -6 -38 -3Z" fill={p.main} /><path d="M-38 1C-22 25 22 25 38 1C20 5 -20 5 -38 1Z" fill={p.main} /><path d="M-18 14C-8 18 8 18 18 14" stroke={p.main2} strokeWidth="2.4" fill="none" /></g>,
  }
  return <svg viewBox="-50 -50 100 100" aria-hidden="true" style={{ display: 'block', width: '100%' }}>{art[k as keyof typeof art] ?? art.heart}</svg>
}
