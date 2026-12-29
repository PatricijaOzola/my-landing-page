import type { Metadata } from 'next'
import Link from 'next/link'
export const metadata: Metadata = { title: 'Check your email' }
export default async function Check({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  return <><h1>You’ve got mail</h1><p className="mt-4 text-lg">We sent a link to <strong className="break-words">{(await searchParams).to ?? 'your email'}</strong>. Open it to unlock your postbox.</p><p className="mt-4 text-cocoa">Nothing there after a few minutes? Look in spam. If you already have a postbox with this email, <Link className="link" href="/login">log in</Link> instead.</p></>
}
