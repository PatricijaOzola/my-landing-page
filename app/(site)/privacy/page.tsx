import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'How we keep letters private' }
const PARTS: [string, string[]][] = [
  ['Who can read a letter', ['Only the person who wrote it and the person it was sent to. That rule is built into the database itself, not just into the pages you see.', 'While a letter is sealed, even the person it is addressed to cannot get at the words or photos. They can see the envelope, who sent it and when it opens. A surprise shows nothing except that something is on its way.', 'Letters are encrypted while they travel and while they are stored. They are not end-to-end encrypted, which means the people who run this site could technically reach them. We never read them, and we don’t use them for advertising or for training software.']],
  ['Who can find you', ['Nobody, until you say so. New postboxes do not appear in search. You decide whether people can look you up, and whether friends see your birthday, the year you were born and your country.', 'Anyone you give your personal link to can see your first name, your photo and a button to ask to be friends.']],
  ['Your photos', ['Photos in letters are stored privately and shown through links that stop working after an hour. We remove hidden details, such as where a photo was taken. Your profile photo is different: anyone who has its exact web address can see it.']],
  ['Payments', ['Card details go straight to Stripe, a payment company. We never see or store them.']],
  ['Taking your things with you, or leaving', ['You can download everything we hold about you from your profile at any time.', 'You can delete your account there too. Letters you received are erased. Letters you sent stay with the people who opened them, because they belong to them now, unless you ask us to erase those as well.', 'You can take back any letter until the moment it is opened.']],
  ['Cookies', ['One kind only: the one that keeps you logged in. There is no tracking and no advertising here.']],
]
export default function Privacy() {
  return <article className="mx-auto max-w-[68ch]"><h1 className="text-burgundy">How we keep letters private</h1>{PARTS.map(([h, ps]) => <section key={h} className="mt-9"><h2>{h}</h2>{ps.map((p) => <p key={p} className="mt-3 text-[1.08rem] leading-relaxed">{p}</p>)}</section>)}</article>
}
