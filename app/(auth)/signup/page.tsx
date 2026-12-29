import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getMe } from '@/lib/session'
import { SITE } from '@/lib/site'
import { safeNext } from '@/lib/util'
import { SignUpForm } from '../forms'
export const metadata: Metadata = { title: 'Get your postbox' }

export default async function SignUp({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, '/welcome')
  if (await getMe()) redirect(safeNext(next))
  return <><h1>Get your postbox</h1><p className="mb-7 mt-2 text-cocoa">It’s free, and it’s yours for good.</p><SignUpForm next={next} host={new URL(SITE.url).host} />
    <p className="hint mt-5">Your postbox is private until you choose otherwise. <Link className="link" href="/privacy">How we keep letters private</Link></p><p className="mt-3">Already have one? <Link className="link" href={`/login?next=${encodeURIComponent(next === '/welcome' ? '' : next)}`}>Log in</Link></p></>
}
