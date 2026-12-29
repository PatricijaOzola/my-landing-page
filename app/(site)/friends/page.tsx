import type { Metadata } from 'next'
import Link from 'next/link'
import { respondToFriend } from '@/app/actions/people'
import { ShareLinks } from '@/components/form'
import { Avatar, Demo } from '@/components/ui'
import { showDay } from '@/lib/dates'
import { postboxLink } from '@/lib/links'
import { getFriends, requireMe } from '@/lib/session'
import { FindPeople, RemoveFriend } from './find'
export const metadata: Metadata = { title: 'Friends' }

export default async function Friends() {
  const me = await requireMe(), all = await getFriends(), url = postboxLink(me)
  const asking = all.filter((f) => f.incoming && f.status === 'pending'), asked = all.filter((f) => !f.incoming && f.status === 'pending'), friends = all.filter((f) => f.status === 'accepted')
  return (
    <>
      <h1 className="text-burgundy">Friends</h1>
      {asking.length > 0 && <section className="mt-8 rounded-md bg-blush p-5 md:p-7"><h2 className="text-burgundy">Would like to write to you</h2><ul className="mt-4 grid gap-4">{asking.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-3"><Avatar name={f.first_name} path={f.avatar_path} size={52} /><span className="min-w-[60%] flex-1 sm:min-w-0"><strong>{f.first_name} {f.last_name}</strong> <Demo on={f.is_demo} /><span className="block text-cocoa">@{f.username}</span></span><form action={respondToFriend} className="flex gap-2"><input type="hidden" name="id" value={f.friendship_id} /><button name="accept" value="yes" className="btn btn-small">Accept</button><button name="accept" value="no" className="btn btn-quiet btn-small">Not now</button></form></li>)}</ul></section>}
      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section><h2>{friends.length ? 'Your friends' : 'No friends here yet'}</h2>
          {friends.length ? <ul className="mt-3 divide-y divide-sand">{friends.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4"><Avatar name={f.first_name} path={f.avatar_path} size={52} /><div className="min-w-[60%] flex-1 sm:min-w-0"><p className="font-semibold">{f.first_name} {f.last_name} <Demo on={f.is_demo} /></p><p className="hint">{f.next_birthday ? `Birthday ${showDay(f.next_birthday)}` : `@${f.username}`}</p></div><Link href={`/shop?to=${f.username}`} className="btn btn-small">Send a card</Link><RemoveFriend id={f.friendship_id} name={f.first_name} /></li>)}</ul> : <p className="mt-3 max-w-[46ch] text-cocoa">Send your link to someone you miss. Once they join and you’ve both said yes, you can write to each other.</p>}
          {asked.length > 0 && <><h3 className="mt-8">Waiting for an answer</h3><ul className="mt-2 grid gap-3">{asked.map((f) => <li key={f.id} className="flex items-center gap-3 text-cocoa"><Avatar name={f.first_name} path={f.avatar_path} size={36} />{f.first_name} {f.last_name}</li>)}</ul></>}</section>
        <div className="grid content-start gap-10">
          <section><h2>Invite someone</h2><p className="mb-4 mt-2 text-cocoa">This link leads to your postbox. Whoever opens it can ask to be your friend.</p><ShareLinks url={url} text="I have a postbox now, a real one for letters. Come and write to me:" subject="Write to me" /></section>
          <section><h2>Find someone</h2><FindPeople /></section>
        </div>
      </div>
    </>)
}
