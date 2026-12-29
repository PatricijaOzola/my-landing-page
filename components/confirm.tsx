'use client'
import { useRef, useState } from 'react'

/** Asks once, in plain words, before something that cannot be undone. */
export function ConfirmButton({ label, title, body, confirm, run, done, className = 'btn btn-quiet' }: { label: string; title: string; body: string; confirm: string; run: () => Promise<{ error?: string }>; done?: () => void; className?: string }) {
  const box = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(false), [error, setError] = useState('')
  return <><button type="button" className={className} onClick={() => box.current?.showModal()}>{label}</button>
    <dialog ref={box} className="m-auto w-[min(92vw,440px)] rounded-md bg-ivory p-7 text-left text-ink shadow-lift backdrop:bg-wine/60" aria-label={title}><h2 className="text-burgundy">{title}</h2><p className="mt-3">{body}</p>{error && <p className="notice notice-bad mt-4">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn" disabled={busy} onClick={async () => { setBusy(true); const r = await run().catch(() => ({ error: 'We lost the connection. Please try again.' })); setBusy(false); if (r.error) setError(r.error); else { box.current?.close(); done?.() } }}>{busy ? 'One moment…' : confirm}</button><button type="button" className="btn btn-quiet" onClick={() => box.current?.close()}>Keep it</button></div></dialog></>
}
