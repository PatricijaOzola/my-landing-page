'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ConfirmButton } from '@/components/confirm'
import { pay, withdrawLetter } from '@/app/actions/letters'

export function Withdraw({ id, name, paid }: { id: string; name: string; paid: boolean }) {
  const router = useRouter()
  return <ConfirmButton label="Take this letter back" title="Take it back?" body={`Everything inside will be erased, and it will disappear from ${name}’s postbox. This can’t be undone.${paid ? ' The price of the card is not refunded automatically.' : ''}`} confirm="Take it back" run={() => withdrawLetter(id)} done={() => router.refresh()} />
}
export function AwaitPayment({ id, cancelled }: { id: string; cancelled: boolean }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [error, setError] = useState('')
  useEffect(() => { if (cancelled) return; let n = 0; const t = setInterval(() => { router.refresh(); if (++n > 20) clearInterval(t) }, 3000); return () => clearInterval(t) }, [cancelled, router])
  return <div className="mt-6"><button className="btn" disabled={busy} onClick={async () => { setBusy(true); const r = await pay(id).catch(() => ({ error: 'We lost the connection. Please try again.', checkoutUrl: undefined })); if (r.checkoutUrl) window.location.assign(r.checkoutUrl); else { setError(r.error ?? ''); setBusy(false); router.refresh() } }}>{busy ? 'One moment…' : 'Go to payment'}</button>{error && <p className="notice mt-4">{error}</p>}</div>
}
