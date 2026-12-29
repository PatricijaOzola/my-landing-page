import { SITE } from './site'

/** Only ever redirect inside this site. */
export function safeNext(next: unknown, fallback = '/home') {
  if (typeof next !== 'string' || !next) return fallback
  try {
    const u = new URL(next, SITE.url)
    if (u.origin !== new URL(SITE.url).origin) return fallback
    const path = u.pathname + u.search
    return path === '/' || path.startsWith('//') ? fallback : path
  } catch { return fallback }
}
export const money = (cents: number, currency = 'EUR') => new Intl.NumberFormat('en-IE', { style: 'currency', currency }).format(cents / 100)
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const avatarUrl = (path: string | null | undefined) => (path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${path}` : null)
export const fullName = (p: { first_name: string; last_name: string }) => `${p.first_name} ${p.last_name}`.trim()

// Database errors, in words. Anything not listed is a fault of ours, not something to show.
const WORDS: Record<string, string> = {
  not_friends: 'You can only write to people who have accepted you as a friend. You can also send them a link instead.',
  recipient_missing: 'Add the name of the person this is for.',
  letter_empty: 'Write something, add a photo or draw before you send it.',
  delivery_date_missing: 'Choose the day it should open.',
  delivery_in_past: 'That time has already passed there. Choose a later one, or send it straight away.',
  delivery_too_far: 'Letters can wait up to ten years. Choose an earlier date.',
  too_many_letters: 'That is a lot of letters for one day. Please carry on tomorrow.',
  too_many_requests: 'You have sent many friend requests today. Please carry on tomorrow.',
  too_many_photos: 'A letter can hold up to four photos.',
  person_not_found: 'We could not find that person. They may have made their postbox private.',
  that_is_you: 'That is your own postbox.',
  request_not_found: 'That request is no longer there.',
  letter_locked: 'This letter is still sealed.',
  already_opened: 'This letter has already been opened, so it cannot be taken back.',
  claim_not_found: 'This letter has already been collected, or was taken back.',
  birthday_in_future: 'That birthday is in the future.',
  unknown_timezone: 'Choose a time zone from the list.',
  card_not_found: 'That card is no longer in the shop.',
}
export function explain(error: { message?: string; code?: string } | null | undefined, fallback = 'Something went wrong on our side. Please try again.') {
  const hit = Object.keys(WORDS).find((k) => error?.message?.includes(k))
  if (!hit) console.error('[unexpected]', error)
  return hit ? WORDS[hit] : fallback
}
export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | null
