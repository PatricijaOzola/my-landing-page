import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getMe } from '@/lib/session'
import { safeNext } from '@/lib/util'
import { SignInForm } from '../forms'
export const metadata: Metadata = { title: 'Log in' }

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; problem?: string }> }) {
  const q = await searchParams, next = safeNext(q.next)
  if (await getMe()) redirect(next)
  return <><h1>Welcome back</h1><p className="mb-7 mt-2 text-cocoa">Let’s see if the post has been.</p>
    {q.problem && <p className="notice notice-bad mb-6">That link has expired or was already used. If you have confirmed your email, just log in. Otherwise ask for a new link below.</p>}
    <SignInForm next={next} />
    <p className="mt-6"><Link className="link" href="/forgot">I forgot my password</Link></p><p className="mt-3">New here? <Link className="link" href={`/signup?next=${encodeURIComponent(q.next ?? '')}`}>Get your postbox</Link></p></>
}
