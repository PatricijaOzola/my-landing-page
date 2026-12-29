import type { Metadata } from 'next'
import Link from 'next/link'
import { PostboxArt } from '@/components/art/post'
import { EnvelopeCard } from '@/components/envelope-card'
import { Avatar, Demo } from '@/components/ui'
import { getUpcoming } from '@/lib/celebrations'
import { inDays, showDay } from '@/lib/dates'
import { getFriends, requireMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'
import { plural } from '@/lib/util'
import { respondToFriend } from '@/app/actions/people'
export const metadata: Metadata = { title: 'Home' }

export default async function Home() {
  const me = await requireMe(), c = me.counts
  const [friends, upcoming, { data: letters }] = await Promise.all([getFriends(), getUpcoming(), (await db()).from('letters').select('*').eq('recipient_id', me.id).is('opened_at', null).order('deliver_at').limit(6)])
  const asking = friends.filter((f) => f.incoming && f.status === 'pending'), accepted = friends.filter((f) => f.status === 'accepted')
  const soon = upcoming.filter((u) => u.days <= 60).slice(0, 4)
  const waiting = [[c.ready, 'ready to open'], [c.sealed, 'sealed until their day'], [c.on_the_way, c.on_the_way === 1 ? 'surprise on its way' : 'surprises on their way']].filter(([n]) => Number(n) > 0)
  const todo = [[!me.settings.birthday, '/welcome', 'Tell friends when your birthday is', 'You choose who sees it.'], [!accepted.length, '/friends', 'Invite a friend', 'Share your postbox link, so they can write to you.'], [!c.sent, '/write', 'Write your first letter', 'It’s free, and they don’t need an account.']].filter(([on]) => on) as [boolean, string, string, string][]
  return (
    <>
      <section className="grid items-end gap-x-10 bg-blush px-6 pt-8 max-md:-mx-5 max-md:-mt-6 md:grid-cols-[minmax(0,6fr)_minmax(0,4fr)] md:rounded-md md:px-12">
        <div className="self-center pb-7 text-burgundy md:py-12"><h1>Welcome back, {me.first_name}</h1>
          <p className="mt-4 font-display text-2xl leading-snug md:text-[1.75rem]">{c.total === 0 ? 'Your postbox is up. Nothing in it yet.' : `You have ${plural(c.total, 'letter')} in your postbox.`}</p>
          {c.total > 0 && <p className="mt-2 text-lg"><strong>{c.opened}</strong> opened · <strong>{c.unopened}</strong> waiting for you</p>}
          {waiting.length > 0 && <ul className="mt-1 text-lg">{waiting.map(([n, t]) => <li key={t}>{n} {t}</li>)}</ul>}
          <div className="mt-6 flex flex-wrap gap-3"><Link href="/postbox" className="btn">{c.ready ? 'Open my letters' : 'Look inside'}</Link><Link href="/shop" className="btn btn-quiet hover:bg-[#f6ddd5]">Send a card</Link></div></div>
        <Link href="/postbox" aria-label="My postbox" className="mx-auto block w-full max-w-[210px] md:max-w-[300px]"><PostboxArt name={me.first_name} count={c.unopened} /></Link>
      </section>

      {asking.length > 0 && <section className="mt-10"><h2>{asking.length === 1 ? 'Someone would like to write to you' : 'People who would like to write to you'}</h2><ul className="mt-4 grid gap-3">{asking.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-3 rounded bg-cream p-3"><Avatar name={f.first_name} path={f.avatar_path} /><span className="min-w-[60%] flex-1 font-semibold sm:min-w-0">{f.first_name} {f.last_name} <Demo on={f.is_demo} /></span><form action={respondToFriend} className="flex gap-2"><input type="hidden" name="id" value={f.friendship_id} /><button name="accept" value="yes" className="btn btn-small">Accept</button><button name="accept" value="no" className="btn btn-quiet btn-small">Not now</button></form></li>)}</ul></section>}

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section><h2>Waiting for you</h2>{letters?.length ? <ul className="mt-5 grid gap-6 sm:grid-cols-2">{letters.slice(0, 4).map((l) => <li key={l.id}><EnvelopeCard letter={l} zone={me.settings.timezone} name={me.first_name} /></li>)}</ul> : <p className="mt-3 max-w-[48ch] text-cocoa">Nothing unopened right now. The surest way to get a letter is to send one.</p>}</section>
        <section><h2>Coming up</h2>
          {soon.length ? <ul className="mt-4 divide-y divide-sand">{soon.map((u) => <li key={u.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4"><div className="min-w-0 flex-1"><p className="font-display text-xl leading-snug">{u.title} is {inDays(u.days)}</p><p className="hint">{showDay(u.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><Link href={u.href} className="btn btn-quiet btn-small">{u.cta}</Link></li>)}</ul> : <p className="mt-3 text-cocoa">No dates in the next two months.</p>}
          <Link href="/calendar" className="link mt-3 inline-flex min-h-11 items-center">Open the calendar</Link></section>
      </div>

      {todo.length > 0 && <section className="mt-12"><h2>Settling in</h2><ul className="mt-4 grid gap-3 md:grid-cols-3">{todo.map(([, href, t, d]) => <li key={href}><Link href={href} className="block h-full rounded bg-cream p-5 hover:bg-sand"><span className="font-display text-xl text-burgundy">{t}</span><span className="hint mt-1.5 block">{d}</span></Link></li>)}</ul></section>}
    </>)
}
