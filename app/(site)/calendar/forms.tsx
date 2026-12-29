'use client'
import { useState } from 'react'
import { addCelebration, importBirthdays } from '@/app/actions/people'
import { ActionForm, Field, Submit } from '@/components/form'
import { showDay, day } from '@/lib/dates'
import { readBirthdays, type Found } from '@/lib/vcard'

export function AddDate() {
  return <ActionForm action={addCelebration} reset className="grid gap-4">{() => <>
    <Field label="What is it?" name="title" placeholder="Mum’s birthday" maxLength={80} required />
    <div className="field"><label htmlFor="kind">Kind</label><select id="kind" name="kind" className="input"><option value="birthday">Birthday</option><option value="anniversary">Anniversary</option><option value="custom">Something else</option></select></div>
    <Field label="Date" name="date" type="date" min="1900-01-01" max="2100-12-31" hint="Add the year if you know it. Any year will do if you don’t." required />
    <label className="check"><input type="checkbox" name="repeats" defaultChecked /><span>Every year</span></label>
    <fieldset><legend className="label mb-2">Remind me by email</legend><div className="flex flex-wrap gap-2">{[[14, '2 weeks before'], [7, '1 week before'], [1, 'The day before'], [0, 'On the day']].map(([v, l]) => <label key={v} className="chip cursor-pointer"><input type="checkbox" name="remind" value={v} defaultChecked={v === 7 || v === 1} className="sr-only" />{l}</label>)}</div></fieldset>
    <Submit>Add to my calendar</Submit></>}</ActionForm>
}
export function ImportBirthdays() {
  const [list, setList] = useState<(Found & { on: boolean })[] | null>(null), [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  return (
    <div><label className="btn btn-quiet btn-small cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold"><input type="file" accept=".vcf,text/vcard" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const found = readBirthdays(await f.text()); setNote(found.length ? '' : 'There are no birthdays in that file.'); setList(found.map((x) => ({ ...x, on: true }))) }} />Choose a .vcf file</label>
      {list && list.length > 0 && <div className="mt-4"><ul className="max-h-72 overflow-y-auto rounded border border-sand">{list.map((b, i) => <li key={i}><label className="flex min-h-11 cursor-pointer items-center gap-3 px-3"><input type="checkbox" className="size-5 accent-burgundy" checked={b.on} onChange={() => setList((l) => l!.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))} /><span className="min-w-0 flex-1 truncate">{b.name}</span><span className="hint">{showDay(day(2024, b.month, b.day))}</span></label></li>)}</ul>
        <button className="btn mt-3" disabled={busy || !list.some((b) => b.on)} onClick={async () => { setBusy(true); const r = await importBirthdays(list.filter((b) => b.on).map((b) => ({ title: `${b.name}’s birthday`.slice(0, 80), month: b.month, day: b.day, year: b.year }))).catch(() => ({ error: 'We lost the connection. Please try again.', added: 0 })); setBusy(false); if (r.error) setNote(r.error); else { setNote(r.added ? `Added ${r.added}.` : 'Those were already in your calendar.'); setList(null) } }}>{busy ? 'Adding…' : `Add ${list.filter((b) => b.on).length}`}</button></div>}
      <p aria-live="polite" className="mt-3 empty:hidden">{note}</p></div>)
}
