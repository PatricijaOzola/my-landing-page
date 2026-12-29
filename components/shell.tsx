import Link from 'next/link'
import type { ReactNode } from 'react'
import { getFriends, getMe } from '@/lib/session'
import { Avatar, Logo } from './ui'
import { Nav } from './nav'

/** Header and navigation. Members get the full set; visitors get the shop and a way in. */
export async function Shell({ children }: { children: ReactNode }) {
  const me = await getMe()
  if (!me) return (
    <>
      <header className="border-b border-sand"><div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-2.5"><Logo />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3"><Link href="/shop" className="hidden min-h-11 items-center px-3 font-medium sm:flex">Shop cards</Link><Link href="/login" className="flex min-h-11 items-center px-3 font-medium whitespace-nowrap">Log in</Link><Link href="/signup" className="btn btn-small whitespace-nowrap"><span className="sm:hidden">Join</span><span className="max-sm:hidden">Get your postbox</span></Link></nav></div></header>
      <main className="page">{children}</main><Footer />
    </>)
  const asking = (await getFriends()).filter((f) => f.incoming && f.status === 'pending').length
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ivory focus:p-3">Skip to the page</a>
      <header className="sticky top-0 z-30 border-b border-sand bg-ivory"><div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-2"><Logo href="/home" />
        <Nav waiting={me.counts.ready} asking={asking} />
        <Link href="/profile" className="flex min-h-11 items-center gap-2.5 rounded px-1.5 font-medium hover:bg-cream" aria-label="My profile"><Avatar name={me.first_name} path={me.avatar_path} size={38} /><span className="hidden lg:inline">My profile</span></Link></div></header>
      <main id="main" className="page max-md:pb-28">{children}</main>
      <Nav waiting={me.counts.ready} asking={asking} bottom />
    </>)
}
export function Footer() {
  return <footer className="border-t border-sand"><div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-8 text-cocoa"><Logo /><nav aria-label="Footer" className="flex flex-wrap gap-x-6"><Link className="flex min-h-11 items-center hover:text-burgundy" href="/shop">Shop cards</Link><Link className="flex min-h-11 items-center hover:text-burgundy" href="/privacy">How we keep letters private</Link></nav></div></footer>
}
