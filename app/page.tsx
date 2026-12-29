import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CardFront } from '@/components/art/card-art'
import { EnvelopeFront, PostboxArt, Seal } from '@/components/art/post'
import { LetterSheet } from '@/components/sheet'
import { Footer } from '@/components/shell'
import { Logo } from '@/components/ui'
import { getMe } from '@/lib/session'
import { db } from '@/lib/supabase/server'

const PICK = ['peony-wishes', 'moon-and-back', 'told-there-was-cake', 'first-snow', 'good-company', 'noel-post']

export default async function Landing({ searchParams }: { searchParams: Promise<{ goodbye?: string }> }) {
  if (await getMe()) redirect('/home')
  const { data } = await (await db()).from('card_designs').select('*').in('slug', PICK)
  const cards = PICK.map((s) => data?.find((c) => c.slug === s)).filter((c) => c !== undefined)
  const bye = (await searchParams).goodbye
  return (
    <>
      <div className="bg-blush">
        <header className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-5 py-3"><Logo /><nav aria-label="Main" className="flex items-center gap-1 sm:gap-4"><Link href="/shop" className="hidden min-h-11 items-center px-2 font-medium text-burgundy sm:flex">Shop cards</Link><Link href="/login" className="flex min-h-11 items-center px-2 font-medium text-burgundy">Log in</Link><Link href="/signup" className="btn btn-small max-sm:hidden">Get your postbox</Link></nav></header>
        {bye && <p className="notice notice-good mx-auto max-w-xl">Your postbox and everything in it has been deleted. Take care.</p>}
        <main>
          <section className="mx-auto grid max-w-[1180px] items-end gap-x-10 px-5 pt-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:pt-10">
            <div className="self-center pb-6 text-burgundy md:pb-20">
              <h1 className="!text-[clamp(2.7rem,1.6rem+5vw,5rem)] !leading-[1]">A little love, delivered.</h1>
              <p className="mt-5 max-w-[34ch] text-xl leading-relaxed">Your own postbox for real letters and cards. They arrive sealed, wait for the right day, and stay with you for good.</p>
              <div className="mt-7 flex flex-wrap gap-3"><Link href="/signup" className="btn min-h-[52px] px-7 text-lg">Get your postbox</Link><Link href="/shop" className="btn btn-quiet min-h-[52px] text-lg hover:bg-[#f6ddd5]">Look at the cards</Link></div>
            </div>
            <div className="mx-auto w-full max-w-[250px] md:max-w-[400px]"><PostboxArt name="Sarah" count={4} /></div>
          </section>
        </main>
      </div>

      <section className="bg-burgundy text-ivory"><div className="mx-auto grid max-w-[1180px] items-center gap-10 px-5 py-14 md:grid-cols-2 md:py-24">
        <div className="relative mx-auto w-full max-w-[470px] pb-5 pr-4"><div className="-rotate-2 shadow-lift"><EnvelopeFront design="ivory" to="Sarah" from="Anna" occasion="birthday" mark={['10 DEC', '2026']} /></div><div className="absolute -bottom-1 right-0 flex rotate-2 items-center gap-2.5 bg-gold px-4 py-2.5 font-semibold text-wine shadow-lift"><Seal design="ivory" className="w-9" />Opens 20 December</div></div>
        <div><h2>It’s here. You can’t open it yet.</h2><p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[#f6dccf]">A birthday letter posted on the tenth arrives on the tenth, sealed until the twentieth. You see the envelope and who it’s from. The words stay locked until the day, even from anyone looking closely.</p><p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[#f6dccf]">Prefer to keep it a secret? Send a surprise, and they’ll only know that something is on its way.</p></div>
      </div></section>

      <section className="mx-auto max-w-[1180px] px-5 py-14 md:py-24"><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="max-w-[18ch] text-burgundy">Cards worth keeping on the shelf</h2><Link href="/shop" className="link flex min-h-11 items-center text-lg">See all the cards</Link></div>
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{cards.map((c) => <li key={c.slug}><Link href={`/shop/${c.slug}`} className="block shadow-paper transition-transform duration-200 hover:-translate-y-1.5"><CardFront art={c.art} palette={c.palette} text={c.front_text} /></Link></li>)}</ul></section>

      <section className="bg-cream"><div className="mx-auto grid max-w-[1180px] items-center gap-10 px-5 py-14 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:py-24">
        <div><h2 className="text-burgundy">Your handwriting is welcome</h2><p className="mt-4 max-w-[54ch] text-lg leading-relaxed">Take a photo of a letter you wrote at the kitchen table, and it arrives just as you wrote it. Or type, pick a pen and a paper, sign it with your finger and press in a flower or two. Plain letters are always free to send.</p><h2 className="mt-10 text-burgundy">Never be a day late again</h2><p className="mt-4 max-w-[54ch] text-lg leading-relaxed">Friends can share their birthday with you, and we’ll nudge you a week before. Write tonight, choose the day, and it opens in their morning, wherever they live.</p></div>
        <div className="mx-auto w-full max-w-[370px] rotate-[1.5deg]"><LetterSheet font="caveat" ink="blue" paper="lined" message={'Dear Granny,\n\nThe apples are ready and I made your cake. It sank in the middle, just like yours never did.\n\nI’m coming in spring. Keep the good chair free.'} signature="All my love, Marta" drawing={[]} stickers={[{ k: 'daisy', x: 83, y: 112, r: 14, s: 24 }, { k: 'sprig', x: 14, y: 118, r: -10, s: 20 }]} photos={[]} scans={[]} /></div>
      </div></section>

      <section className="bg-burgundy px-5 py-16 text-center text-ivory md:py-24"><h2 className="mx-auto max-w-[20ch] !text-[clamp(2rem,1.4rem+2.6vw,3.2rem)]">Somebody would love to hear from you</h2><p className="mx-auto mt-4 max-w-[44ch] text-lg text-[#f6dccf]">They don’t need an account for you to write to them. We’ll give you a link to pass on.</p><Link href="/signup" className="btn btn-light mt-8 min-h-[52px] px-7 text-lg">Get your postbox</Link></section>
      <Footer />
    </>)
}
