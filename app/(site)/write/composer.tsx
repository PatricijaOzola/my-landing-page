'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { CardFront, Sticker } from '@/components/art/card-art'
import { ENVELOPES, EnvelopeFront, postalMark } from '@/components/art/post'
import { shrink } from '@/components/form'
import { LetterSheet, strokePath } from '@/components/sheet'
import { Avatar, Demo, Icon } from '@/components/ui'
import { sendLetter, uploadLetterImage } from '@/app/actions/letters'
import { FONTS, INKS, MAX_PHOTOS, OCCASIONS, PAPERS, STICKERS, type Placed, type Stroke } from '@/lib/choices'
import { showDay } from '@/lib/dates'
import type { Friend } from '@/lib/session'
import { money } from '@/lib/util'

type Card = { slug: string; title: string; art: string; palette: string; front_text: string; price_cents: number; currency: string }
type Shot = { file: File; url: string; kind: 'photo' | 'scan' }
type Props = { me: { first: string; zone: string }; friends: Friend[]; today: string; toId: string | null; occasion: string; name: string; replyTo: string | null; card: Card | null; payment: 'card' | 'preview' | 'closed'; feasts: Record<string, string | null> }
const STEPS = ['Who', 'Write', 'Decorate', 'Deliver'] as const

export function Composer({ me, friends, today, toId, occasion: startOccasion, name, replyTo, card, payment, feasts }: Props) {
  const router = useRouter(), top = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(toId ? 1 : 0)
  const [to, setTo] = useState<string | null>(toId ?? (friends.length ? null : 'link'))
  const [linkName, setLinkName] = useState('')
  const [occasion, setOccasion] = useState(startOccasion)
  const friend = friends.find((f) => f.id === to)
  const [frontName, setFrontName] = useState(name || friend?.first_name || ''), touchedName = useRef(Boolean(name))
  const [message, setMessage] = useState(''), [signature, setSignature] = useState('')
  const [font, setFont] = useState('caveat'), [ink, setInk] = useState('brown'), [paper, setPaper] = useState('ivory')
  const [shots, setShots] = useState<Shot[]>([]), [drawing, setDrawing] = useState<Stroke[]>([]), [stickers, setStickers] = useState<Placed[]>([]), [picked, setPicked] = useState<number | null>(null)
  const [env, setEnv] = useState<string>(card ? 'ivory' : 'blush')
  const [mode, setMode] = useState<'now' | 'sealed' | 'surprise'>('now'), [date, setDate] = useState(''), [time, setTime] = useState('08:00'), [zone, setZone] = useState<'recipient' | 'sender'>('recipient')
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [side, setSide] = useState<'front' | 'inside'>('front')

  // Keep the words through a refresh. Session only, so nothing is left behind on a shared computer.
  const key = `draft:${card?.slug ?? 'letter'}`, ready = useRef(false)
  useEffect(() => { try { const d = JSON.parse(sessionStorage.getItem(key) ?? 'null'); if (d) { setMessage(d.message); setSignature(d.signature); setFont(d.font); setInk(d.ink); setPaper(d.paper); setStickers(d.stickers); setDrawing(d.drawing) } } catch { /* start fresh */ } ready.current = true }, [key])
  useEffect(() => { if (ready.current) try { sessionStorage.setItem(key, JSON.stringify({ message, signature, font, ink, paper, stickers, drawing })) } catch { /* full or blocked */ } }, [key, message, signature, font, ink, paper, stickers, drawing])

  const reader = to === 'link' ? linkName.trim() : friend ? `${friend.first_name} ${friend.last_name}`.trim() : ''
  const readerFirst = to === 'link' ? linkName.trim().split(' ')[0] : friend?.first_name ?? ''
  const suggested = useMemo(() => {
    if (occasion === 'birthday') return friend?.next_birthday ? { day: friend.next_birthday, label: `${friend.first_name}’s birthday` } : null
    const f = feasts[occasion]; return f ? { day: f, label: occasion === 'christmas' ? 'Christmas Eve' : OCCASIONS.find(([k]) => k === occasion)![1] } : null
  }, [occasion, friend, feasts])
  const choose = (id: string) => { setTo(id); const f = friends.find((x) => x.id === id); if (f && !touchedName.current) setFrontName(f.first_name) }
  const chooseMode = (m: typeof mode) => { setMode(m); if (m !== 'now' && !date && suggested) setDate(suggested.day) }

  const problems = [
    !to ? 'Choose who this is for.' : to === 'link' && !linkName.trim() ? 'Add their name.' : '',
    !message.trim() && !shots.length && !drawing.length ? 'Write a few words, or add a photo.' : '', '',
    mode !== 'now' && !date ? 'Choose the day it should open.' : '']
  const go = (n: number) => {
    if (n > step) for (let i = step; i < n; i++) if (problems[i]) { setError(problems[i]); setStep(i); return }
    setError(''); setPicked(null); setStep(n); if (n > 0) setSide(n === 3 ? 'front' : 'inside'); top.current?.scrollIntoView({ block: 'start' })
  }

  async function addShots(list: FileList | null, kind: Shot['kind']) {
    if (!list) return; setError('')
    const room = kind === 'photo' ? MAX_PHOTOS - shots.filter((s) => s.kind === 'photo').length : 2 - shots.filter((s) => s.kind === 'scan').length
    if (list.length > room) setError(kind === 'photo' ? `A letter holds up to ${MAX_PHOTOS} photos.` : 'You can add up to two pages.')
    for (const f of Array.from(list).slice(0, Math.max(0, room))) {
      try { const file = await shrink(f); setShots((s) => [...s, { file, url: URL.createObjectURL(file), kind }]) }
      catch { setError(`We could not read ${f.name}. Try saving it as a JPG first.`) }
    }
  }
  async function send() {
    const bad = problems.findIndex(Boolean); if (bad >= 0) { setError(problems[bad]); setStep(bad); return }
    setError('')
    try {
      const media: { path: string; kind: Shot['kind'] }[] = []
      for (const [i, s] of shots.entries()) {
        setBusy(`Adding photo ${i + 1} of ${shots.length}…`)
        const f = new FormData(); f.set('file', s.file); const r = await uploadLetterImage(f)
        if (!r.path) { setError(r.error ?? 'A photo could not be added.'); setBusy(''); return }
        media.push({ path: r.path, kind: s.kind })
      }
      setBusy('Posting…')
      const r = await sendLetter({ kind: card ? 'card' : 'letter', card_slug: card?.slug ?? null, recipient_id: friend?.id ?? null, recipient_name: friend ? '' : linkName, occasion, envelope: env, front_name: card?.front_text.includes('{name}') ? frontName : '', message, signature, font, ink, paper, drawing, stickers,
        delivery_mode: mode, delivery_local: mode === 'now' ? null : `${date}T${time || '08:00'}`, delivery_zone: to === 'link' && zone === 'recipient' ? 'recipient' : zone, reply_to: replyTo, media })
      if (r.letterId) sessionStorage.removeItem(key)
      if (r.checkoutUrl) { window.location.assign(r.checkoutUrl); return }
      if (r.letterId) { router.push(`/sent/${r.letterId}?new=1`); return }
      setError(r.error ?? 'It could not be sent.'); setBusy('')
    } catch { setError('We lost the connection. Your letter is still here. Check your internet and try again.'); setBusy('') }
  }

  const sheet = (edit: boolean) => (
    <LetterSheet message={message} signature={signature} font={font} ink={ink} paper={paper} drawing={drawing} stickers={stickers} photos={shots.filter((s) => s.kind === 'photo').map((s) => s.url)} scans={shots.filter((s) => s.kind === 'scan').map((s) => s.url)}
      placeholder={shots.length || drawing.length ? undefined : 'Your words will appear here.'} overlay={edit ? <Movable items={stickers} set={setStickers} picked={picked} pick={setPicked} /> : undefined} />)
  const chosen = picked !== null ? stickers[picked] : undefined
  const tweak = (o: Partial<Placed>) => setStickers((l) => l.map((s, i) => (i === picked ? { ...s, ...o } : s)))
  const price = card?.price_cents ?? 0
  const whenText = mode === 'now' ? 'It will arrive as soon as you send it.' : date ? `${mode === 'sealed' ? 'The envelope arrives now and opens' : 'It appears'} on ${showDay(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} at ${time}, ${zone === 'recipient' ? `${readerFirst || 'their'}${readerFirst ? '’s' : ''} time` : 'your time'}.` : ''

  return (
    <div ref={top} className="scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-3"><h1 className="text-burgundy">{replyTo ? 'Write back' : card ? card.title : 'Write a letter'}</h1>{card && <Link className="link flex min-h-11 items-center" href="/shop">Choose another card</Link>}</div>
      <ol className="mt-5 grid grid-cols-4 gap-1.5">{STEPS.map((s, i) => <li key={s}><button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined} className={`min-h-11 w-full border-t-[3px] pt-2 text-left font-medium ${i === step ? 'border-burgundy text-burgundy' : i < step ? 'border-rose' : 'border-sand text-cocoa'}`}>{s}</button></li>)}</ol>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-12">
        <section aria-label={STEPS[step]} className="grid gap-7">
          {step === 0 && <>
            <fieldset><legend className="mb-3 font-display text-2xl">Who is it for?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {friends.map((f) => <label key={f.id} className={`flex min-h-[60px] cursor-pointer items-center gap-3 rounded border-[1.5px] bg-white px-3 py-2 ${to === f.id ? 'border-burgundy ring-1 ring-burgundy' : 'border-[#d9c3ad]'}`}><input type="radio" name="to" className="sr-only" checked={to === f.id} onChange={() => choose(f.id)} /><Avatar name={f.first_name} path={f.avatar_path} size={40} /><span className="min-w-0"><span className="block truncate font-semibold">{f.first_name} {f.last_name} <Demo on={f.is_demo} /></span>{f.next_birthday && <span className="hint">Birthday {showDay(f.next_birthday)}</span>}</span></label>)}
                <label className={`flex min-h-[60px] cursor-pointer items-center gap-3 rounded border-[1.5px] bg-white px-3 py-2 ${to === 'link' ? 'border-burgundy ring-1 ring-burgundy' : 'border-[#d9c3ad]'}`}><input type="radio" name="to" className="sr-only" checked={to === 'link'} onChange={() => choose('link')} /><span className="grid size-10 flex-none place-items-center rounded-full bg-blush text-burgundy"><Icon name="plus" /></span><span><span className="block font-semibold">Someone who isn’t here yet</span><span className="hint">You’ll get a link to pass on</span></span></label>
              </div></fieldset>
            {to === 'link' && <div className="field max-w-sm"><label htmlFor="linkname">Their name</label><input id="linkname" className="input" value={linkName} maxLength={80} onChange={(e) => { setLinkName(e.target.value); if (!touchedName.current) setFrontName(e.target.value.split(' ')[0]) }} placeholder="Granny" /></div>}
            <div className="field max-w-sm"><label htmlFor="occasion">What’s the occasion?</label><select id="occasion" className="input" value={occasion} onChange={(e) => { setOccasion(e.target.value); setDate('') }}>{OCCASIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          </>}

          {step === 1 && <>
            {card?.front_text.includes('{name}') && <div className="field max-w-sm"><label htmlFor="front">Name on the front</label><input id="front" className="input" value={frontName} maxLength={40} onFocus={() => setSide('front')} onBlur={() => setSide('inside')} onChange={(e) => { touchedName.current = true; setFrontName(e.target.value) }} /></div>}
            <div className="field"><label htmlFor="message">Your message</label><textarea id="message" className="input" rows={9} onFocus={() => setSide('inside')} maxLength={6000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={`Dear ${readerFirst || 'you'},`} /></div>
            <div className="field max-w-sm"><label htmlFor="sign">Sign off</label><input id="sign" className="input" value={signature} maxLength={80} onChange={(e) => setSignature(e.target.value)} placeholder={`Love, ${me.first}`} /></div>
            <Choice label="Handwriting">{FONTS.map((f) => <button key={f.key} type="button" className="chip !min-h-[52px]" aria-pressed={font === f.key} onClick={() => setFont(f.key)}><span className={`font-${f.key} !leading-none`}>{f.label}</span></button>)}</Choice>
            <Choice label="Ink">{INKS.map((i) => <button key={i.key} type="button" className="chip" aria-pressed={ink === i.key} onClick={() => setInk(i.key)}><span className="mr-2 size-4 rounded-full ring-2 ring-white" style={{ background: i.value }} />{i.label}</button>)}</Choice>
            <Choice label="Paper">{PAPERS.map((p) => <button key={p.key} type="button" className="chip" aria-pressed={paper === p.key} onClick={() => setPaper(p.key)}><span className={`mr-2 size-6 rounded-[2px] ring-1 ring-black/15 ${p.key === 'gilt' ? 'bg-ivory !ring-2 !ring-gold' : p.css}`} />{p.label}</button>)}</Choice>
          </>}

          {step === 2 && <>
            <Uploader label="Photos" hint={`Up to ${MAX_PHOTOS}. They appear as prints at the top.`} button="Add photos" shots={shots} kind="photo" add={addShots} drop={(s) => setShots((l) => l.filter((x) => x !== s))} multiple />
            <Uploader label="A letter you wrote by hand" hint="Lay it flat near a window and take a photo from above. Up to two pages." button="Add a page" shots={shots} kind="scan" add={addShots} drop={(s) => setShots((l) => l.filter((x) => x !== s))} />
            <Choice label="Pressed flowers and cut-outs" hint="Tap one to add it, then drag it into place on the letter.">{STICKERS.map((s) => <button key={s.key} type="button" aria-label={`Add ${s.label}`} className="size-[62px] rounded border-[1.5px] border-[#d9c3ad] bg-white p-1.5 hover:border-burgundy" onClick={() => { if (stickers.length >= 24) return; const n = stickers.length; setStickers([...stickers, { k: s.key, x: 80 - (n % 3) * 26, y: 16 + (n % 5) * 22, r: [12, -14, 6, -8][n % 4], s: 22 }]); setPicked(n); setSide('inside') }}><Sticker k={s.key} /></button>)}</Choice>
            {chosen && picked !== null && <div className="notice flex flex-wrap items-center gap-x-5 gap-y-3"><label className="flex items-center gap-2 font-medium">Size<input type="range" min={8} max={50} value={chosen.s} onChange={(e) => tweak({ s: +e.target.value })} className="h-11 accent-burgundy" /></label><label className="flex items-center gap-2 font-medium">Turn<input type="range" min={-180} max={180} value={chosen.r} onChange={(e) => tweak({ r: +e.target.value })} className="h-11 accent-burgundy" /></label><button type="button" className="btn btn-quiet btn-small" onClick={() => { setStickers((l) => l.filter((_, i) => i !== picked)); setPicked(null) }}>Remove</button></div>}
            <Pad strokes={drawing} set={setDrawing} />
          </>}

          {step === 3 && <>
            <fieldset><legend className="mb-3 font-display text-2xl">When should it open?</legend><div className="grid gap-2">
              {([['now', 'Straight away', 'They can open it as soon as you send it.'], ['sealed', 'Sealed until the day', `The envelope arrives now, so ${readerFirst || 'they'} can see it waiting. It opens on the day you choose.`], ['surprise', 'As a surprise', 'They only see that something is on its way. Your name stays hidden until the day.']] as const).map(([k, l, h]) => (
                <label key={k} className={`flex cursor-pointer gap-3 rounded border-[1.5px] bg-white px-4 py-3 ${mode === k ? 'border-burgundy ring-1 ring-burgundy' : 'border-[#d9c3ad]'}`}><input type="radio" name="mode" className="mt-1 size-5 flex-none accent-burgundy" checked={mode === k} onChange={() => chooseMode(k)} /><span><span className="block font-semibold">{l}</span><span className="hint">{h}</span></span></label>))}</div></fieldset>
            {mode !== 'now' && <div className="grid gap-5">
              {suggested && <div><button type="button" className="chip" aria-pressed={date === suggested.day} onClick={() => setDate(suggested.day)}>{suggested.label}, {showDay(suggested.day)}</button></div>}
              <div className="grid max-w-lg grid-cols-2 gap-3"><div className="field"><label htmlFor="date">Day</label><input id="date" type="date" className="input" min={today} value={date} onChange={(e) => setDate(e.target.value)} /></div><div className="field"><label htmlFor="time">Time</label><input id="time" type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} /></div></div>
              <Choice label="In whose time?">{([['recipient', readerFirst ? `${readerFirst}’s time` : 'Their time'], ['sender', 'My time']] as const).map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={zone === k} onClick={() => setZone(k)}>{l}</button>)}</Choice>
              {to === 'link' && zone === 'recipient' && <p className="hint">We’ll use your time until {readerFirst || 'they'} collects it, then switch to theirs.</p>}
            </div>}
            <Choice label="Envelope">{Object.entries(ENVELOPES).map(([k, e]) => <button key={k} type="button" className="chip" aria-pressed={env === k} onClick={() => setEnv(k)}><span className="mr-2 h-4 w-6 rounded-[2px] ring-1 ring-black/20" style={{ background: e.face }} />{e.label}</button>)}</Choice>
            <div className="border-t border-sand pt-5"><p className="text-lg"><strong>To {reader || 'nobody yet'}.</strong> {whenText}</p>
              {card && <p className="mt-2">{payment === 'preview' ? <>This card will cost {money(price, card.currency)}. Payments aren’t switched on yet, so <strong>you pay nothing today</strong>.</> : payment === 'closed' ? 'Payments are not open yet, so cards can’t be sent today. Letters are free.' : <>{money(price, card.currency)}. You’ll pay on Stripe’s secure page, then it’s posted.</>}</p>}
              {!card && <p className="mt-2">Letters are free to send.</p>}</div>
          </>}

          <div aria-live="polite">{error && <p className="notice notice-bad">{error}</p>}</div>
          <div className="flex flex-wrap gap-3">{step > 0 && <button type="button" className="btn btn-quiet" onClick={() => go(step - 1)} disabled={!!busy}>Back</button>}
            {step < 3 ? <button type="button" className="btn min-w-40" onClick={() => go(step + 1)}>{['Start writing', 'Decorate it', 'Choose the day'][step]}</button>
              : <button type="button" className="btn min-w-48" onClick={send} disabled={!!busy || (!!card && payment === 'closed')}>{busy || (card ? (payment === 'card' ? `Pay ${money(price, card.currency)} and send` : 'Send this card') : 'Send this letter')}</button>}</div>
        </section>

        <aside aria-label="Preview" className={`lg:sticky lg:top-24 ${step === 2 ? 'max-lg:order-first' : ''}`}>
          {step === 3 ? <div className="grid gap-5"><EnvelopeFront design={env} to={reader || 'Your friend'} from={me.first} occasion={occasion} mark={postalMark(today)} className="shadow-paper" />
            <div className="mx-auto flex w-full max-w-[340px] items-start gap-3">{card && <div className="flex-1 shadow-paper"><CardFront art={card.art} palette={card.palette} text={card.front_text} name={frontName} /></div>}<div className="flex-1">{sheet(false)}</div></div></div>
            : <>{card && <div className="mb-3 flex justify-center gap-2"><button type="button" className="chip" aria-pressed={side === 'front'} onClick={() => setSide('front')}>Front</button><button type="button" className="chip" aria-pressed={side === 'inside'} onClick={() => setSide('inside')}>Inside</button></div>}
              {card && side === 'front' ? <div className="mx-auto max-w-[380px] shadow-lift"><CardFront art={card.art} palette={card.palette} text={card.front_text} name={frontName} /></div> : <div className="mx-auto max-w-[440px]">{sheet(step === 2)}</div>}</>}
        </aside>
      </div>
    </div>)
}

function Choice({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) { return <fieldset><legend className="label mb-2">{label}</legend>{hint && <p className="hint -mt-1 mb-2.5">{hint}</p>}<div className="flex flex-wrap gap-2">{children}</div></fieldset> }

function Uploader({ label, hint, button, shots, kind, add, drop, multiple }: { label: string; hint: string; button: string; shots: Shot[]; kind: Shot['kind']; add: (f: FileList | null, k: Shot['kind']) => void; drop: (s: Shot) => void; multiple?: boolean }) {
  const mine = shots.filter((s) => s.kind === kind)
  return (
    <div><p className="label">{label}</p><p className="hint mb-2.5 mt-0.5">{hint}</p><div className="flex flex-wrap items-center gap-3">
      {mine.map((s, i) => <div key={s.url} className="relative"><img src={s.url} alt={`${label} ${i + 1}`} className="size-[76px] rounded object-cover" /><button type="button" aria-label={`Remove ${label.toLowerCase()} ${i + 1}`} onClick={() => drop(s)} className="absolute -right-3 -top-3 grid size-11 place-items-center"><span className="grid size-7 place-items-center rounded-full bg-burgundy text-ivory"><Icon name="close" size={16} /></span></button></div>)}
      <label className="btn btn-quiet btn-small cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold"><input type="file" accept="image/*" multiple={multiple} data-kind={kind} className="sr-only" onChange={(e) => { add(e.target.files, kind); e.target.value = '' }} />{button}</label></div></div>)
}

/** Stickers that can be dragged, or moved with the arrow keys. */
function Movable({ items, set, picked, pick }: { items: Placed[]; set: (f: (l: Placed[]) => Placed[]) => void; picked: number | null; pick: (i: number | null) => void }) {
  const box = useRef<HTMLDivElement>(null), grab = useRef<{ dx: number; dy: number } | null>(null)
  const at = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.width) * 100, max: (r.height / r.width) * 100 } }
  const move = (i: number, x: number, y: number, max = 2000) => set((l) => l.map((s, j) => (j === i ? { ...s, x: Math.round(Math.min(98, Math.max(2, x)) * 10) / 10, y: Math.round(Math.min(max - 2, Math.max(2, y)) * 10) / 10 } : s)))
  return <div ref={box} className="absolute inset-0" onPointerDown={(e) => { if (e.target === e.currentTarget) pick(null) }}>{items.map((s, i) => (
    <button key={i} type="button" aria-label={`${s.k}. Drag, or use the arrow keys to move it.`} className={`absolute cursor-grab touch-none active:cursor-grabbing ${picked === i ? 'rounded outline-2 outline-dashed outline-offset-2 outline-burgundy/60' : ''}`} style={{ left: `${s.x}cqw`, top: `${s.y}cqw`, width: `${s.s}cqw`, transform: `translate(-50%, -50%) rotate(${s.r}deg)` }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); grab.current = { dx: s.x - p.x, dy: s.y - p.y }; pick(i) }} onPointerMove={(e) => { if (!grab.current) return; const p = at(e); move(i, p.x + grab.current.dx, p.y + grab.current.dy, p.max) }} onPointerUp={() => { grab.current = null }} onPointerCancel={() => { grab.current = null }}
      onKeyDown={(e) => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (d) { e.preventDefault(); pick(i); move(i, s.x + d[0], s.y + d[1]) } if (e.key === 'Delete' || e.key === 'Backspace') { set((l) => l.filter((_, j) => j !== i)); pick(null) } }}><Sticker k={s.k} /></button>))}</div>
}

function Pad({ strokes, set }: { strokes: Stroke[]; set: (f: (l: Stroke[]) => Stroke[]) => void }) {
  const down = useRef(false)
  const at = (e: PointerEvent): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)) * 10) / 10, Math.round(Math.min(45, Math.max(0, ((e.clientY - r.top) / r.width) * 100)) * 10) / 10] }
  return (
    <div><p className="label">Sign or draw by hand</p><p className="hint mb-2.5 mt-0.5">Use your finger or mouse. It goes at the bottom of the letter.</p>
      <svg viewBox="0 0 100 45" role="img" aria-label="Drawing area" className="block w-full max-w-xl cursor-crosshair touch-none rounded border-[1.5px] border-dashed border-[#c9ab8d] bg-white" fill="none" stroke="#35201b" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); down.current = true; const p = at(e); set((l) => (l.length < 400 ? [...l, [p]] : l)) }}
        onPointerMove={(e) => { if (!down.current) return; const p = at(e); set((l) => { const last = l[l.length - 1], q = last[last.length - 1]; if (last.length > 2900 || Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.4) return l; return [...l.slice(0, -1), [...last, p]] }) }} onPointerUp={() => { down.current = false }} onPointerCancel={() => { down.current = false }}>{strokes.map((s, i) => <path key={i} d={strokePath(s)} />)}</svg>
      {strokes.length > 0 && <div className="mt-2 flex gap-2"><button type="button" className="btn btn-quiet btn-small" onClick={() => set((l) => l.slice(0, -1))}>Undo</button><button type="button" className="btn btn-quiet btn-small" onClick={() => set(() => [])}>Clear</button></div>}</div>)
}
