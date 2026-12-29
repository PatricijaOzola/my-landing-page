import type { Metadata } from 'next'
import Link from 'next/link'
import { removeCelebration } from '@/app/actions/people'
import { CopyButton } from '@/components/form'
import { getUpcoming } from '@/lib/celebrations'
import { inDays, showDay } from '@/lib/dates'
import { requireMe } from '@/lib/session'
import { SITE } from '@/lib/site'
import { AddDate, ImportBirthdays } from './forms'
export const metadata: Metadata = { title: 'Calendar' }

export default async function Calendar() {
  const me = await requireMe(), list = await getUpcoming()
  const months = [...new Set(list.map((u) => u.date.slice(0, 7)))].map((m) => ({ m, items: list.filter((u) => u.date.startsWith(m)) }))
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-burgundy">Celebrations</h1><a href="#add" className="btn btn-small lg:hidden">Add a date</a></div><p className="mt-2 text-lg text-cocoa">Friends’ birthdays appear here when they choose to share them.</p>
      <div className="mt-8 grid items-start gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <div className="grid gap-10">{months.map(({ m, items }) => <section key={m}><h2 className="border-b border-sand pb-2">{showDay(`${m}-01`, { month: 'long', year: 'numeric' })}</h2>
          <ul>{items.map((u) => <li key={u.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-sand py-3.5"><span aria-hidden="true" className={`grid h-14 w-14 flex-none content-center rounded text-center ${u.kind === 'feast' ? 'bg-cream text-cocoa' : 'bg-burgundy text-ivory'}`}><span className="font-display text-2xl leading-none">{+u.date.slice(8)}</span><span className="mt-0.5 text-[.78rem]">{showDay(u.date, { weekday: 'short' })}</span></span>
            <div className="min-w-[9rem] flex-1"><p className="font-semibold">{u.title}</p><p className="hint">{u.days === 0 ? 'Today' : u.days === 1 ? 'Tomorrow' : inDays(u.days)[0].toUpperCase() + inDays(u.days).slice(1)}{u.note && ` · ${u.note}`}<span className="sr-only">, {showDay(u.date)}</span></p></div>
            <Link href={u.href} className={`btn btn-small ${u.kind === 'friend' ? '' : 'btn-quiet'}`}>{u.cta}</Link>{u.id && <form action={removeCelebration}><input type="hidden" name="id" value={u.id} /><button className="link min-h-11 px-1 text-[.94rem]" aria-label={`Remove ${u.title}`}>Remove</button></form>}</li>)}</ul></section>)}</div>
        <div className="grid gap-9"><section id="add" className="rounded-md bg-cream p-5 md:p-6"><h2 className="mb-4">Add a date</h2><AddDate /></section>
          <section><h2>Bring in birthdays</h2><p className="mb-3 mt-2 text-cocoa">Export your contacts from your phone or Google as a .vcf file. It’s read on this device, and only the birthdays you tick are saved.</p><ImportBirthdays /></section>
          <section><h2>See them in your own calendar</h2><p className="mb-3 mt-2 text-cocoa">Add this link to Google, Apple or Outlook Calendar with “subscribe” or “add from URL”. Keep it to yourself: anyone who has it can see these dates.</p><CopyButton text={`${SITE.url}/api/calendar/${me.settings.calendar_token}.ics`} className="btn btn-quiet btn-small">Copy calendar link</CopyButton></section></div>
      </div>
    </>)
}
