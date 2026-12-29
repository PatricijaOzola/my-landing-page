'use client'
import { startTransition, useActionState, useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import type { FormState } from '@/lib/util'

export function Submit({ children, busy = 'One moment…', className = 'btn' }: { children: ReactNode; busy?: string; className?: string }) {
  const { pending } = useFormStatus()
  return <button className={className} disabled={pending}>{pending ? busy : children}</button>
}
export function ActionForm({ action, children, className = 'grid gap-5', reset = false }: { action: (s: FormState, f: FormData) => Promise<FormState>; children: (fields: Record<string, string>) => ReactNode; className?: string; reset?: boolean }) {
  const [state, run] = useActionState(action, null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state?.fields) form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
    if (state?.ok && reset) form.current?.reset()
  }, [state, reset])
  // onSubmit rather than action, so React does not clear what people typed when there is a mistake
  return (
    <form ref={form} className={className} noValidate onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => run(f)) }}>
      {children(state?.fields ?? {})}
      <div aria-live="polite">{state?.error && <p className="notice notice-bad">{state.error}</p>}{state?.ok && <p className="notice notice-good">{state.ok}</p>}</div>
    </form>)
}
export function Field({ label, hint, error, id, prefix, ...input }: { label: string; hint?: ReactNode; error?: string; prefix?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const key = id ?? input.name!
  return (
    <div className="field"><label htmlFor={key}>{label}</label>
      <div className="flex">{prefix && <span className="flex items-center rounded-l border-[1.5px] border-r-0 border-[#d9c3ad] bg-cream px-3 whitespace-nowrap text-cocoa max-sm:px-2 max-sm:text-[13px]">{prefix}</span>}
        <input id={key} className={`input ${prefix ? 'rounded-l-none' : ''}`} aria-invalid={error ? true : undefined} aria-describedby={hint || error ? `${key}-note` : undefined} {...input} /></div>
      {(hint || error) && <p id={`${key}-note`} className={error ? 'text-[.92rem] font-medium text-[#a3261c]' : 'hint'}>{error ?? hint}</p>}
    </div>)
}
export function CopyButton({ text, children = 'Copy link', className = 'btn btn-small' }: { text: string; children?: ReactNode; className?: string }) {
  const [done, setDone] = useState(false)
  return <button type="button" className={className} onClick={async () => { try { await navigator.clipboard.writeText(text) } catch { window.prompt('Copy this link', text) } setDone(true); setTimeout(() => setDone(false), 2500) }}><span aria-live="polite">{done ? 'Copied' : children}</span></button>
}
/** Ways to pass a link on. Instagram has no way for websites to open a message, so it uses copy or the phone's own share sheet. */
export function ShareLinks({ url, text, subject }: { url: string; text: string; subject: string }) {
  const [native, setNative] = useState(false)
  useEffect(() => setNative(typeof navigator.share === 'function'), [])
  const e = encodeURIComponent, full = `${text} ${url}`
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <input readOnly value={url} aria-label="Link" className="input min-w-0 flex-[1_1_220px]" onFocus={(ev) => ev.currentTarget.select()} /><CopyButton text={url} className="btn" />
      </div>
      <div className="flex flex-wrap gap-2">
        <a className="chip" href={`https://wa.me/?text=${e(full)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a className="chip" href={`mailto:?subject=${e(subject)}&body=${e(full)}`}>Email</a>
        <a className="chip" href={`https://www.facebook.com/sharer/sharer.php?u=${e(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
        {native ? <button type="button" className="chip" onClick={() => navigator.share({ title: subject, text, url }).catch(() => {})}>Instagram and more</button> : <CopyButton text={full} className="chip">Copy for Instagram</CopyButton>}
      </div>
    </div>)
}
/** Shrinks a photo in the browser, so sending works on a slow connection. */
export async function shrink(file: File, max = 1800): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height)), c = document.createElement('canvas')
  c.width = Math.round(bitmap.width * k); c.height = Math.round(bitmap.height * k)
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bitmap, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.86))
  if (!blob) throw new Error('unreadable'); return new File([blob], 'photo.jpg', { type: 'image/jpeg' })
}
