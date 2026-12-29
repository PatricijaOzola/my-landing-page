'use client'
import { useRef, useState } from 'react'
import { deleteAccount, removeAvatar, saveAvatar, saveEmails, saveProfile } from '@/app/actions/people'
import { ActionForm, Field, Submit, shrink } from './form'
import { Avatar } from './ui'

type Values = { first_name: string; last_name: string; username: string; discoverable: boolean; avatar_path: string | null; birthday: string | null; share_birthday: boolean; share_birth_year: boolean; country: string | null; share_country: boolean; timezone: string; language: string }
export function PhotoPicker({ name, path }: { name: string; path: string | null }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), input = useRef<HTMLInputElement>(null)
  async function pick(file?: File) {
    if (!file) return; setBusy(true); setError('')
    try { const f = new FormData(); f.set('photo', await shrink(file, 800)); const r = await saveAvatar(f); setError(r.error ?? '') } catch { setError('We could not read that file. Try a JPG or PNG photo.') }
    setBusy(false)
  }
  return <div className="flex flex-wrap items-center gap-4"><Avatar name={name} path={path} size={84} /><div><div className="flex flex-wrap gap-2"><label className="btn btn-quiet btn-small cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold"><input ref={input} type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />{busy ? 'Adding…' : path ? 'Change photo' : 'Add a photo'}</label>{path && <button type="button" className="link min-h-11 px-2" onClick={() => removeAvatar()}>Remove</button>}</div>{error && <p className="mt-2 text-[#a3261c]" role="alert">{error}</p>}</div></div>
}
export function ProfileForm({ v, countries, zones, languages, host, welcome = false }: { v: Values; countries: readonly (readonly [string, string])[]; zones: string[]; languages: readonly (readonly [string, string])[]; host: string; welcome?: boolean }) {
  const [birthday, setBirthday] = useState(v.birthday ?? '')
  return <ActionForm action={saveProfile} className="grid gap-6">{(e) => <>
    {welcome && <input type="hidden" name="then" value="home" />}
    <div className="grid gap-5 sm:grid-cols-2"><Field label="First name" name="first_name" defaultValue={v.first_name} error={e.first_name} required /><Field label="Last name" name="last_name" defaultValue={v.last_name} /></div>
    <Field label="Postbox address" name="username" prefix={`${host}/p/`} defaultValue={v.username} error={e.username} autoCapitalize="none" spellCheck={false} required />
    <div className="grid gap-3"><Field label="Birthday (optional)" name="birthday" type="date" min="1900-01-01" value={birthday} onChange={(x) => setBirthday(x.target.value)} error={e.birthday} />
      {birthday && <><Check name="share_birthday" on={v.birthday ? v.share_birthday : true} label="Let friends see the day and month" hint="So they can send something in time." /><Check name="share_birth_year" on={v.share_birth_year} label="Let friends see the year too" /></>}</div>
    <div className="grid gap-5 sm:grid-cols-2"><div className="field"><label htmlFor="country">Country</label><select id="country" name="country" className="input" defaultValue={v.country ?? ''}><option value="">Rather not say</option>{countries.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></div>
      <div className="field"><label htmlFor="timezone">Time zone</label><select id="timezone" name="timezone" className="input" defaultValue={v.timezone}>{(zones.includes(v.timezone) ? zones : [v.timezone, ...zones]).map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</select></div></div>
    <Check name="share_country" on={v.share_country} label="Let friends see my country" />
    <div className="field max-w-sm"><label htmlFor="language">Preferred language</label><select id="language" name="language" className="input" defaultValue={v.language}>{languages.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select><p className="hint">The site is only in English for now. We’ll use this when more languages arrive.</p></div>
    <Check name="discoverable" on={v.discoverable} label="Let people find me by name" hint="Off means only people with your personal link can reach your postbox." />
    <div className="flex flex-wrap items-center gap-4"><Submit busy="Saving…">{welcome ? 'Open my postbox' : 'Save changes'}</Submit></div></>}</ActionForm>
}
export const Check = ({ name, on, label, hint }: { name: string; on: boolean; label: string; hint?: string }) => <label className="check cursor-pointer"><input type="checkbox" name={name} defaultChecked={on} /><span><span className="font-medium">{label}</span>{hint && <span className="hint block">{hint}</span>}</span></label>
export const EmailForm = ({ letters, reminders }: { letters: boolean; reminders: boolean }) => <ActionForm action={saveEmails} className="grid gap-4">{() => <><Check name="email_letters" on={letters} label="When a letter arrives or can be opened" /><Check name="email_reminders" on={reminders} label="When a birthday or celebration is coming up" /><div><Submit className="btn btn-quiet" busy="Saving…">Save emails</Submit></div></>}</ActionForm>
export const DeleteForm = ({ username }: { username: string }) => <ActionForm action={deleteAccount} className="mt-4 grid gap-4">{() => <><p>Your profile, photos, calendar and every letter you received will be erased. Letters still waiting for their day won’t be delivered. Letters your friends have already received stay with them.</p><Check name="erase_sent" on={false} label="Erase the letters I sent as well" hint="Your friends will lose what you wrote to them." /><Field label={`Type ${username} to confirm`} name="confirm" autoComplete="off" autoCapitalize="none" /><div><Submit busy="Erasing…">Delete my account for good</Submit></div></>}</ActionForm>
