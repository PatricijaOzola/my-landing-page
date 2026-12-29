'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { EnvelopeFlap, EnvelopeFront, EnvelopeInside, EnvelopePocket, Seal } from '@/components/art/post'
import { ContentsView } from '@/components/contents-view'
import { ConfirmButton } from '@/components/confirm'
import { openLetter, removeLetter } from '@/app/actions/letters'
import { occasionLabel } from '@/lib/choices'
import type { Contents } from '@/lib/letters'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function Reader({ letter, me, mark, opened, contents: first, replyTo }: { letter: { id: string; envelope: string; occasion: string; sender: string; when: string }; me: string; mark: [string, string]; opened: boolean; contents: Contents | null; replyTo: string | null }) {
  const router = useRouter()
  const [stage, setStage] = useState<'front' | 'back' | 'opening' | 'gone' | 'open'>(opened ? 'open' : 'front')
  const [wasOpened] = useState(opened) // the page refreshes mid-animation; remember how it began
  const [contents, setContents] = useState(first), [error, setError] = useState(''), [busy, setBusy] = useState(false)

  async function open() {
    if (busy) return; setBusy(true); setError('')
    const r = await openLetter(letter.id).catch(() => ({ error: 'We lost the connection. Please try again.', contents: null }))
    if (r.error) { setError(r.error); setBusy(false); return }
    setContents(r.contents ?? null)
    const quick = matchMedia('(prefers-reduced-motion: reduce)').matches
    setStage('opening'); await wait(quick ? 50 : 1750); setStage('gone'); await wait(quick ? 50 : 420); setStage('open'); window.scrollTo({ top: 0 })
  }

  if (stage === 'open') return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-burgundy">From {letter.sender}</h1><p className="mt-1.5 text-cocoa">{occasionLabel(letter.occasion)}, {letter.when}</p></div><Link className="btn btn-quiet btn-small" href="/postbox">Back to my postbox</Link></div>
      {contents ? <div className="unfold"><ContentsView contents={contents} startClosed={!wasOpened} /></div> : <p className="notice mx-auto max-w-lg">{letter.sender} has erased what was inside this letter.</p>}
      <div className="mt-12 flex flex-wrap items-center justify-center gap-3">{replyTo && <><Link className="btn" href={`/write?reply=${letter.id}&to=${replyTo}`}>Write back</Link><Link className="btn btn-quiet" href={`/shop?reply=${letter.id}&to=${replyTo}`}>Send a card back</Link></>}
        <ConfirmButton label="Remove this letter" title="Remove it for good?" body="You won’t be able to read it again. Your letter count stays the same." confirm="Remove it" run={() => removeLetter(letter.id)} done={() => router.push('/postbox')} /></div>
    </div>)
  return (
    <div className="text-center"><h1 className="text-burgundy">{stage === 'front' ? 'There’s something here for you' : stage === 'back' ? 'Go on, open it' : ' '}</h1>
      <div className="stage mt-10 pb-10 pt-24 md:pt-36">
        {stage === 'front' ? <button onClick={() => setStage('back')} aria-label="Turn the envelope over" className="breathe mx-auto block w-[min(88vw,460px)] shadow-lift"><EnvelopeFront design={letter.envelope} to={me} from={letter.sender} occasion={letter.occasion} mark={mark} /></button>
          : <div className="env3d unfold" data-open={stage !== 'back'} data-gone={stage === 'gone'}><EnvelopeInside design={letter.envelope} /><div className="sheet paper shadow-paper" /><div className="front"><EnvelopePocket design={letter.envelope} /></div><div className="flap"><EnvelopeFlap design={letter.envelope} /></div><button className="seal" onClick={open} aria-label="Break the seal and open the letter" disabled={busy}><Seal design={letter.envelope} /></button></div>}
      </div>
      <div aria-live="polite">{error && <p className="notice notice-bad mx-auto max-w-md">{error}</p>}</div>
      {stage === 'front' && <button className="btn mt-2" onClick={() => setStage('back')}>Turn it over</button>}{stage === 'back' && <button className="btn mt-2" onClick={open} disabled={busy}>Break the seal</button>}
    </div>)
}
