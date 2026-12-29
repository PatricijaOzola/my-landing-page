# Fondly: a little love, delivered

A digital postbox. People send each other cards and letters that arrive sealed, open on the right day and are kept for good.

"Fondly" is a working title. It lives in `lib/site.ts`, so changing it is one edit. Check the name and web address are free to use before launch.

## What works, and what does not yet

| | Status |
|---|---|
| Sign up, log in, email confirmation, forgotten password | Works |
| Profiles, photos, privacy choices, data download, account deletion | Works |
| Postbox: counts, 15 occasion pigeonholes, filters, search, archive | Works |
| Letters: typed, handwriting fonts, photographed handwriting, photos, stickers, drawing | Works |
| Delivery: straight away, sealed until a day, or as a surprise, in the reader's time zone | Works |
| Envelope opening, write back, send a card back | Works |
| Shop: 34 cards, 14 occasions, 11 styles, personalisation | Works |
| Friends, requests, search, invite links, letters to people without an account | Works |
| Calendar, birthday import from a contacts file, feed for Google/Apple/Outlook | Works |
| Emails for new letters and reminders | Works once an email provider is connected |
| Payments and refund records | Built and tested against Stripe's test server. Needs a Stripe account. Until then cards go out free, and the site says so |
| Gifts and vouchers | Database structure only, including the rule that a gift must be usable in the reader's country. Nothing is shown or sold |
| Video and voice messages, group cards, push notifications, phone contact matching, other languages, subscriptions, business accounts, phone apps | Not built |

Instagram and Facebook do not give websites access to someone's friends, so friends join by link. Instagram also has no "share to message" link for websites: on phones the share menu opens, elsewhere the text is copied.

## Putting it online for €0

You need four free accounts. **None of these steps should ask for a card. If one does, stop.**

1. **GitHub** holds the code. It is already in this repository.
2. **Supabase** (supabase.com) holds accounts and letters.
   1. Create a project on the free plan, in an EU region.
   2. Open *SQL Editor*. Paste in the three files from `supabase/migrations`, one at a time, in order, and press *Run* after each.
   3. Under *Project Settings > API Keys*, copy the project address, the publishable key and the secret key. The secret key opens every letter: never share it.
3. **Brevo** (brevo.com) sends the emails, up to 300 a day.
   1. Verify the address you want to send from, and copy the SMTP details.
   2. In Supabase, under *Authentication > Emails*, turn on custom SMTP with those details, and paste in the two templates from `supabase/templates`. Supabase's own mail service only writes to your team, so this step is required.
4. **Netlify** (netlify.com) puts it on the internet. Its free plan allows business use, and pauses the site rather than charging if you pass its limits.
   1. *Add new project > Import from GitHub*, and choose this repository.
   2. Add the settings listed in `.env.example`. Set `PREVIEW_WITHOUT_PAYMENT` to `true`, and `NEXT_PUBLIC_SITE_URL` to your free `https://something.netlify.app` address.
   3. Deploy.
5. Back in Supabase, under *Authentication > URL Configuration*, set the site address to the same one, and add `https://something.netlify.app/**` to the redirect list.

Free plan limits worth knowing: Netlify gives 300 credits a month and each release uses 15, so save up changes. Supabase allows 500 MB of data and pauses projects nobody uses for a week; the hourly job normally prevents that. There are no automatic backups on the free plan, so download one regularly once real letters are in it.

### Before charging money

Connect Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, webhook address `/api/stripe/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `charge.refunded`). You will also need a registered business, a decision on EU VAT for digital goods, terms of sale, and a privacy policy checked by a lawyer. The page at `/privacy` describes accurately what the site does, but it is not a legal document.

## How it is built

Next.js and TypeScript for the site; Supabase (PostgreSQL) for accounts, data and files; Stripe for payments. The choices that matter:

- **Sealed letters are locked in the database.** The envelope (`letters`) and what is inside (`letter_contents`, `letter_media`) are separate tables with separate rules. Until the day comes, the database refuses to hand over the contents, whatever the website asks.
- **Delivery needs no timer.** A letter is "delivered" when its time has passed by the database clock. If the hourly job fails, an email is late, but never a letter.
- **Counts are counted.** There is no counter to drift or reset. Removing a letter does not lower the count. It only goes down if a sender takes back a letter nobody opened.
- **The browser is never trusted.** Letters can only be created through database functions that check friendship, price and ownership.
- **Photos are re-made on arrival**, which strips hidden data such as location. They are stored privately and shown through links that expire.

| Folder | What is in it |
|---|---|
| `app` | The pages, and `app/actions` for what buttons do |
| `components/art` | Every card, envelope and sticker, drawn in code |
| `lib` | Shared logic: dates, email, payments, photos |
| `supabase` | Database structure, access rules, card catalogue, email templates |
| `tests` | See below |

## Running it on a computer

Needs Node 22 and Docker.

```bash
npm install
npx supabase start          # prints the keys for .env.local (copy .env.example first)
npm run seed:demo           # optional made-up people, labelled "Demo"
npm run dev                 # http://localhost:3000, emails at http://localhost:54324
```

```bash
npm run test:db             # privacy rules, delivery, counts, payments
npm run test:journey        # the main journey in a real browser (needs Playwright)
npm run test:payments       # Stripe path against stripe-mock
```
