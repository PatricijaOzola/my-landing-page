import type { Metadata } from 'next'
import Link from 'next/link'
import { signOut } from '@/app/actions/auth'
import { ShareLinks } from '@/components/form'
import { DeleteForm, EmailForm, PhotoPicker, ProfileForm } from '@/components/profile-form'
import { PasswordForm } from '@/app/(auth)/forms'
import { postboxLink } from '@/lib/links'
import { COUNTRIES, LANGUAGES, ZONES } from '@/lib/places'
import { profileValues } from '@/lib/profile-values'
import { getFriends, requireMe } from '@/lib/session'
import { SITE } from '@/lib/site'
import { fullName, plural } from '@/lib/util'
export const metadata: Metadata = { title: 'My profile' }

export default async function Profile() {
  const me = await requireMe(), c = me.counts, friends = (await getFriends()).filter((f) => f.status === 'accepted').length
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-burgundy">{fullName(me)}</h1><p className="mt-1.5 text-lg text-cocoa">@{me.username}</p></div><form action={signOut}><button className="btn btn-quiet btn-small">Log out</button></form></div>
      <ul className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-md bg-[#8a3a4d] text-ivory sm:grid-cols-4">{([[c.received, 'Letters received', '/postbox'], [c.unopened, 'Unopened', '/postbox'], [c.sent, 'Letters sent', '/postbox/sent'], [friends, friends === 1 ? 'Friend' : 'Friends', '/friends']] as const).map(([n, l, href]) => <li key={l}><Link href={href} className="block h-full bg-burgundy p-5 hover:bg-wine"><span className="block font-display text-4xl">{n}</span> {l}</Link></li>)}</ul>
      <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section><h2 className="mb-6">Your details</h2><div className="mb-7"><PhotoPicker name={me.first_name} path={me.avatar_path} /></div><ProfileForm v={profileValues(me)} countries={COUNTRIES} zones={ZONES} languages={LANGUAGES} host={new URL(SITE.url).host} /></section>
        <div className="grid content-start gap-11">
          <section><h2>Your postbox link</h2><p className="mb-4 mt-2 text-cocoa">Give it to anyone you’d like to hear from.</p><ShareLinks url={postboxLink(me)} text="I have a postbox now, a real one for letters. Come and write to me:" subject="Write to me" /></section>
          <section id="emails"><h2 className="mb-4">Emails</h2><EmailForm letters={me.settings.email_letters} reminders={me.settings.email_reminders} /></section>
          <section><h2 className="mb-4">Password</h2><PasswordForm /></section>
          <section><h2>Your data</h2><p className="mb-4 mt-2 text-cocoa">Download {plural(c.total + c.sent, 'letter')}, your friends, dates and settings in one file.</p><a className="btn btn-quiet" href="/api/export">Download everything</a><p className="mt-4"><Link className="link" href="/privacy">How we keep letters private</Link></p></section>
          <details className="rounded-md border border-sand p-5"><summary className="font-semibold">Delete my account</summary><DeleteForm username={me.username} /></details>
        </div>
      </div>
    </>)
}
