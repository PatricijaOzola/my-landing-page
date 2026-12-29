import type { Metadata } from 'next'
import Link from 'next/link'
import { PostboxArt } from '@/components/art/post'
import { PhotoPicker, ProfileForm } from '@/components/profile-form'
import { COUNTRIES, LANGUAGES, ZONES } from '@/lib/places'
import { profileValues } from '@/lib/profile-values'
import { requireMe } from '@/lib/session'
import { SITE } from '@/lib/site'
export const metadata: Metadata = { title: 'Welcome' }
export default async function Welcome() {
  const me = await requireMe()
  return <div className="grid gap-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-16"><div className="grid content-start"><div className="bg-blush px-10 pt-8 md:sticky md:top-24"><div className="mx-auto max-w-[260px]"><PostboxArt name={me.first_name} count={0} /></div></div></div>
    <div><h1 className="text-burgundy">Your postbox is up, {me.first_name}</h1><p className="mb-8 mt-3 text-lg text-cocoa">A few details help friends find the right door. Everything here is optional, and you can change it later.</p><div className="mb-8"><PhotoPicker name={me.first_name} path={me.avatar_path} /></div><ProfileForm welcome v={profileValues(me)} countries={COUNTRIES} zones={ZONES} languages={LANGUAGES} host={new URL(SITE.url).host} /><p className="mt-5"><Link href="/home" className="link">Skip this for now</Link></p></div></div>
}
