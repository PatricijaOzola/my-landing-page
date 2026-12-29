import Link from 'next/link'
import { AskButton } from '@/app/(site)/friends/find'
import { getMe } from '@/lib/session'
import { PostboxArt } from './art/post'
import { Shell } from './shell'
import { Demo } from './ui'

/** The page behind someone's postbox link. */
export async function Doorstep({ person, code, path }: { person: { username: string; first_name: string; is_demo: boolean; relation: string }; code?: string; path: string }) {
  const me = await getMe(), next = encodeURIComponent(path)
  return <Shell><div className="grid items-center gap-8 bg-blush px-6 pt-10 max-md:-mx-5 max-md:-mt-6 md:grid-cols-2 md:rounded-md md:px-14"><div className="pb-8 text-burgundy md:py-14"><h1>{person.relation === 'self' ? 'This is your postbox' : `This is ${person.first_name}’s postbox`} <Demo on={person.is_demo} /></h1>
    <p className="mb-6 mt-4 max-w-[42ch] text-xl leading-relaxed">{person.relation === 'self' ? 'It’s what people see when they follow your link.' : person.relation === 'friend' ? `You can write to ${person.first_name} whenever you like.` : `Become friends, and you can send ${person.first_name} letters and cards that wait for just the right day.`}</p>
    {person.relation === 'self' ? <Link className="btn" href="/postbox">Look inside</Link> : person.relation === 'friend' ? <Link className="btn" href={`/shop?to=${person.username}`}>Send a card</Link> : me ? <AskButton person={person} code={code} /> : <div className="flex flex-wrap gap-3"><Link className="btn" href={`/signup?next=${next}`}>Get a postbox to write back</Link><Link className="btn btn-quiet hover:bg-[#f6ddd5]" href={`/login?next=${next}`}>I already have one</Link></div>}</div>
    <div className="mx-auto w-full max-w-[230px] md:max-w-[330px]"><PostboxArt name={person.first_name} count={0} /></div></div></Shell>
}
