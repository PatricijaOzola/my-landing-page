import 'server-only'
import { admin } from './supabase/server'
import { erase } from './media'
import { mailReady, sendMail } from './mail'
import { inDays, showInstant } from './dates'
import { occasionLabel } from './choices'

type Admin = ReturnType<typeof admin>

/** Records the email before sending it, so two runs at once cannot both send. Undone if sending fails. */
async function once(s: Admin, key: string, user_id: string, send: () => Promise<void>) {
  const { error } = await s.from('sent_notifications').insert({ key, user_id })
  if (error) return false
  try { await send(); return true }
  catch (e) { console.error('[mail]', (e as Error).message); await s.from('sent_notifications').delete().eq('key', key); return false }
}
async function emailOf(s: Admin, id: string) {
  const { data } = await s.auth.admin.getUserById(id)
  return data.user?.email_confirmed_at ? data.user.email : undefined
}

/** "There is a letter for you." Called after every letter is posted, and by the hourly job. */
export async function sendLetterEmails(only?: string) {
  if (!mailReady()) return 0
  const s = admin()
  const { data, error } = await s.rpc('due_letter_emails')
  if (error) throw error
  let sent = 0
  for (const l of data.filter((d) => !only || d.letter_id === only)) {
    const to = await emailOf(s, l.user_id); if (!to) continue
    const when = showInstant(l.deliver_at, 'UTC', { day: 'numeric', month: 'long' })
    if (await once(s, l.key, l.user_id, () => sendMail(l.can_open
      ? { to, subject: `A letter from ${l.sender_name} is ready to open`, heading: 'You have a letter', body: `${l.sender_name} wrote to you. It is in your postbox, ready to open.`, cta: 'Open my letter', href: `/postbox/${l.letter_id}` }
      : { to, subject: `${l.sender_name} has sent you something sealed`, heading: 'A sealed letter has arrived', body: `${l.sender_name} wrote to you (${occasionLabel(l.occasion).toLowerCase()}). It is waiting in your postbox and opens around ${when}.`, cta: 'See the envelope', href: `/postbox/${l.letter_id}` }))) sent++
  }
  return sent
}

/** The hourly job. Letters do not depend on it: if it fails, only emails are late. */
export async function runJobs() {
  const s = admin()
  const letters = await sendLetterEmails()
  let reminders = 0
  if (mailReady()) {
    const { data, error } = await s.rpc('due_reminders')
    if (error) throw error
    for (const r of data) {
      const to = await emailOf(s, r.user_id); if (!to) continue
      const shop = r.kind === 'custom' ? '/shop' : `/shop?occasion=${r.kind}`
      const href = r.friend_username ? `${shop}&to=${r.friend_username}` : shop
      if (await once(s, r.key, r.user_id, () => sendMail({ to, subject: `${r.title} is ${inDays(r.days_left)}`, heading: `${r.title} is ${inDays(r.days_left)}`, body: 'There is still time to write something they will want to keep.', cta: 'Choose a card', href }))) reminders++
    }
  }
  const { data: stale } = await s.rpc('sweep_unsent')
  await erase('letter-media', stale ?? [])
  return { letters, reminders, swept: stale?.length ?? 0, email: mailReady() }
}
