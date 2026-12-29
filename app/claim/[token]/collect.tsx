'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { claimLetter } from '@/app/actions/letters'
export function Collect({ token }: { token: string }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [error, setError] = useState('')
  return <><button className="btn" disabled={busy} onClick={async () => { setBusy(true); const r = await claimLetter(token).catch(() => ({ error: 'We lost the connection. Please try again.', letterId: undefined })); if (r.letterId) router.push(`/postbox/${r.letterId}`); else { setError(r.error ?? ''); setBusy(false) } }}>{busy ? 'One moment…' : 'Put it in my postbox'}</button>{error && <p className="notice mt-4 text-ink">{error}</p>}</>
}
