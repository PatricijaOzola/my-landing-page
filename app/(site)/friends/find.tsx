'use client'
import { useEffect, useState } from 'react'
import { requestFriend, removeFriend } from '@/app/actions/people'
import { findPeople } from '@/app/actions/search'
import { ConfirmButton } from '@/components/confirm'
import { Avatar, Demo } from '@/components/ui'

type Person = Awaited<ReturnType<typeof findPeople>>[number]
export const RemoveFriend = ({ id, name }: { id: string; name: string }) => <ConfirmButton className="link min-h-11 px-1 text-[.94rem]" label="Remove" title={`Remove ${name}?`} body="You won’t be able to write to each other. Letters you’ve already received stay in your postbox." confirm="Remove" run={() => removeFriend(id)} />

export function AskButton({ person, code }: { person: { first_name: string; username: string; relation: string }; code?: string }) {
  const [rel, setRel] = useState(person.relation), [busy, setBusy] = useState(false), [error, setError] = useState('')
  if (rel === 'friend') return <span className="font-medium text-cocoa">You’re friends</span>
  if (rel === 'requested') return <span className="font-medium text-cocoa" role="status">Asked. Waiting for {person.first_name}.</span>
  return <span><button className="btn btn-small" disabled={busy} onClick={async () => { setBusy(true); const r = await requestFriend(code ? { code } : { username: person.username }).catch(() => ({ error: 'We lost the connection. Please try again.', relation: undefined })); setBusy(false); if (r.relation) setRel(r.relation); else setError(r.error ?? '') }}>{rel === 'asked_you' ? 'Accept' : 'Add as a friend'}</button>{error && <span className="mt-1 block text-[#a3261c]">{error}</span>}</span>
}
export function FindPeople() {
  const [q, setQ] = useState(''), [found, setFound] = useState<Person[] | null>(null), [failed, setFailed] = useState(false)
  useEffect(() => {
    if (q.trim().length < 2) { setFound(null); return }
    let live = true
    const t = setTimeout(() => findPeople(q).then((r) => { if (live) { setFound(r); setFailed(false) } }).catch(() => { if (live) setFailed(true) }), 300)
    return () => { live = false; clearTimeout(t) }
  }, [q])
  return (
    <div className="mt-3"><div className="field"><label htmlFor="find">Name or postbox address</label><input id="find" type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></div>
      <div aria-live="polite">{failed ? <p className="notice notice-bad mt-3">We couldn’t search just now. Please try again.</p> : found && (found.length ? <ul className="mt-3 divide-y divide-sand">{found.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-3 py-3"><Avatar name={p.first_name} path={p.avatar_path} /><span className="min-w-0 flex-1"><strong className="block truncate">{p.first_name} {p.last_name} <Demo on={p.is_demo} /></strong><span className="hint">@{p.username}</span></span><AskButton person={p} /></li>)}</ul> : <p className="mt-3 text-cocoa">Nobody by that name. They may have kept their postbox private, so ask them for their link.</p>)}</div>
      <p className="hint mt-3">Only people who chose to be found appear here.</p></div>)
}
