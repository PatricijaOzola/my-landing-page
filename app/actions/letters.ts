'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/supabase/server'
import { erase, storeLetterImage } from '@/lib/media'
import { checkout, paymentMode, settle } from '@/lib/payments'
import { sendLetterEmails } from '@/lib/notify'
import { requireMe } from '@/lib/session'
import { readContents, type Contents } from '@/lib/letters'
import { FONTS, INKS, MAX_PHOTOS, OCCASIONS, PAPERS, STICKERS } from '@/lib/choices'
import { ENVELOPES } from '@/components/art/post'
import { explain } from '@/lib/util'

const keys = <T extends readonly { key: string }[]>(list: T) => z.enum(list.map((l) => l.key) as [string, ...string[]])
const num = (min: number, max: number) => z.number().finite().min(min).max(max)

const Letter = z.object({
  kind: z.enum(['card', 'letter']), card_slug: z.string().max(60).nullable(), recipient_id: z.uuid().nullable(), recipient_name: z.string().trim().max(80),
  occasion: z.enum(OCCASIONS.map(([s]) => s) as [string, ...string[]]), envelope: z.enum(Object.keys(ENVELOPES) as [string, ...string[]]),
  front_name: z.string().trim().max(40), message: z.string().max(6000, 'That is a long letter. Please keep it under 6,000 characters.'), signature: z.string().trim().max(80),
  font: keys(FONTS), ink: keys(INKS), paper: keys(PAPERS),
  drawing: z.array(z.array(z.tuple([num(0, 100), num(0, 100)])).max(3000)).max(400),
  stickers: z.array(z.object({ k: keys(STICKERS), x: num(-10, 110), y: num(-10, 2000), r: num(-360, 360), s: num(4, 60) })).max(24),
  delivery_mode: z.enum(['now', 'sealed', 'surprise']), delivery_local: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/).nullable(), delivery_zone: z.enum(['recipient', 'sender']),
  reply_to: z.uuid().nullable(), media: z.array(z.object({ path: z.string().max(200), kind: z.enum(['photo', 'scan']) })).max(MAX_PHOTOS + 2),
})
export type LetterInput = z.input<typeof Letter>

export async function uploadLetterImage(f: FormData): Promise<{ path?: string; error?: string }> {
  const me = await requireMe(); const file = f.get('file')
  if (!(file instanceof File) || !file.size) return { error: 'That file is empty.' }
  try { return { path: await storeLetterImage(me.id, file) } }
  catch (e) { console.error('[upload]', (e as Error).message); return { error: 'We could not read one of your photos. Try saving it as a JPG first.' } }
}

export async function sendLetter(input: LetterInput): Promise<{ error?: string; letterId?: string; checkoutUrl?: string }> {
  const me = await requireMe()
  const p = Letter.safeParse(input)
  if (!p.success) return { error: p.error.issues[0].message.startsWith('That is') ? p.error.issues[0].message : 'Something in this letter could not be read. Please check it and try again.' }
  const files = p.data.media.map((m) => m.path)
  if (p.data.kind === 'card' && paymentMode() === 'closed') { await erase('letter-media', files.filter((x) => x.startsWith(`${me.id}/`))); return { error: 'Payments are not open yet, so cards cannot be sent today. Letters are free and work now.' } }

  const { data, error } = await (await db()).rpc('create_letter', { p: p.data })
  if (error) { await erase('letter-media', files.filter((x) => x.startsWith(`${me.id}/`))); return { error: explain(error) } }
  const made = data as { letter_id: string; order_id: string | null; amount_cents: number; currency: string | null; title: string | null }
  revalidatePath('/', 'layout')
  if (!made.order_id) { await sendLetterEmails(made.letter_id).catch((e) => console.error('[mail]', e)); return { letterId: made.letter_id } }
  if (paymentMode() === 'preview') { await settle(made.order_id, 'not_charged'); return { letterId: made.letter_id } }
  return pay(made.letter_id)
}

/** Starts (or restarts) payment for a letter that is waiting for it. */
export async function pay(letterId: string): Promise<{ error?: string; letterId?: string; checkoutUrl?: string }> {
  const me = await requireMe()
  const { data: o } = await (await db()).from('orders').select('*').eq('letter_id', letterId).in('status', ['pending', 'expired']).maybeSingle()
  if (!o || paymentMode() !== 'card') return { letterId, error: 'There is nothing to pay for here.' }
  try { return { letterId, checkoutUrl: await checkout({ id: o.id, letterId, title: o.description, cents: o.amount_cents, currency: o.currency, email: me.email }) } }
  catch (e) { console.error('[stripe]', e); return { letterId, error: 'We could not reach the payment page. Nothing was charged. Please try again.' } }
}

/** Marks a letter opened, then hands over its contents. They are never in the page before this. */
export async function openLetter(id: string): Promise<{ error?: string; contents?: Contents | null }> {
  await requireMe()
  const { error } = await (await db()).rpc('open_letter', { p_letter: id })
  if (error) return { error: explain(error) }
  const contents = await readContents(id)
  revalidatePath('/', 'layout')
  return { contents }
}
export async function withdrawLetter(id: string): Promise<{ error?: string }> {
  const { data, error } = await (await db()).rpc('withdraw_letter', { p_letter: id })
  if (error) return { error: explain(error) }
  await erase('letter-media', data); revalidatePath('/', 'layout'); return {}
}
export async function removeLetter(id: string): Promise<{ error?: string }> {
  const { error } = await (await db()).rpc('remove_letter', { p_letter: id })
  if (error) return { error: explain(error) }
  revalidatePath('/', 'layout'); return {}
}
export async function claimLetter(token: string): Promise<{ error?: string; letterId?: string }> {
  const { data, error } = await (await db()).rpc('claim_letter', { p_token: token })
  if (error) return { error: explain(error) }
  revalidatePath('/', 'layout'); return { letterId: data }
}
