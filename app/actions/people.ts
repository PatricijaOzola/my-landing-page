'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { admin, db } from '@/lib/supabase/server'
import { erase, storeAvatar } from '@/lib/media'
import { requireMe } from '@/lib/session'
import { explain, type FormState } from '@/lib/util'

const refresh = () => revalidatePath('/', 'layout')

export async function requestFriend(input: { username?: string; code?: string }): Promise<{ error?: string; relation?: string }> {
  const { data, error } = await (await db()).rpc('request_friend', input.code ? { p_code: input.code } : { p_username: input.username })
  if (error) return { error: explain(error) }
  refresh(); return { relation: data }
}
export async function respondToFriend(f: FormData) {
  await (await db()).rpc('respond_to_friend', { p_friendship: String(f.get('id')), p_accept: f.get('accept') === 'yes' }); refresh()
}
export async function removeFriend(id: string): Promise<{ error?: string }> {
  const { error } = await (await db()).rpc('remove_friend', { p_friendship: id })
  if (error) return { error: explain(error) }
  refresh(); return {}
}

export async function saveAvatar(f: FormData): Promise<{ error?: string }> {
  const me = await requireMe(); const file = f.get('photo')
  if (!(file instanceof File) || !file.size) return { error: 'Choose a photo first.' }
  let path: string
  try { path = await storeAvatar(file) } catch { return { error: 'We could not read that file. Try a JPG or PNG photo.' } }
  const { error } = await admin().from('profiles').update({ avatar_path: path }).eq('id', me.id)
  if (error) return { error: explain(error) }
  if (me.avatar_path) await erase('avatars', [me.avatar_path])
  refresh(); return {}
}
export async function removeAvatar() {
  const me = await requireMe(); if (!me.avatar_path) return
  await admin().from('profiles').update({ avatar_path: null }).eq('id', me.id); await erase('avatars', [me.avatar_path]); refresh()
}

const on = (f: FormData, k: string) => f.get(k) === 'on'
export async function saveProfile(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireMe()
  const p = z.object({
    first_name: z.string().trim().min(1, 'Add your first name.').max(60), last_name: z.string().trim().max(60),
    username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, 'Use 3 to 24 letters, numbers or underscores.'),
    birthday: z.union([z.literal(''), z.iso.date('Enter a full date.')]), country: z.union([z.literal(''), z.string().regex(/^[A-Z]{2}$/)]),
    timezone: z.string().min(1).max(60), language: z.string().regex(/^[a-z]{2}$/),
  }).safeParse(Object.fromEntries(['first_name', 'last_name', 'username', 'birthday', 'country', 'timezone', 'language'].map((k) => [k, String(f.get(k) ?? '')])))
  if (!p.success) return { error: 'Please check the marked fields.', fields: Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])) }
  const v = p.data, s = await db()
  const one = await s.from('profiles').update({ first_name: v.first_name, last_name: v.last_name, username: v.username, discoverable: on(f, 'discoverable') }).eq('id', me.id)
  if (one.error) return one.error.code === '23505' ? { error: 'Please check the marked fields.', fields: { username: 'Someone already has this address. Try another.' } } : { error: explain(one.error) }
  const two = await s.from('profile_private').update({
    birthday: v.birthday || null, birthday_visibility: on(f, 'share_birthday') ? 'friends' : 'private', share_birth_year: on(f, 'share_birth_year'),
    country: v.country || null, share_country: on(f, 'share_country'), timezone: v.timezone, language: v.language,
    onboarded_at: me.settings.onboarded_at ?? new Date().toISOString(),
  }).eq('user_id', me.id)
  if (two.error) return { error: explain(two.error) }
  refresh()
  if (f.get('then') === 'home') redirect('/home')
  return { ok: 'Saved.' }
}
export async function saveEmails(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireMe()
  const { error } = await (await db()).from('profile_private').update({ email_letters: on(f, 'email_letters'), email_reminders: on(f, 'email_reminders') }).eq('user_id', me.id)
  if (error) return { error: explain(error) }
  refresh(); return { ok: 'Saved.' }
}

export async function deleteAccount(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireMe()
  if (String(f.get('confirm') ?? '').trim().toLowerCase() !== me.username) return { error: `Type ${me.username} to confirm.` }
  const s = admin()
  const files = await s.rpc('prepare_account_deletion', { p_user: me.id, p_erase_sent: on(f, 'erase_sent') })
  if (files.error) return { error: explain(files.error) }
  await erase('letter-media', files.data); if (me.avatar_path) await erase('avatars', [me.avatar_path])
  const { error } = await s.auth.admin.deleteUser(me.id)
  if (error) return { error: explain(error) }
  await (await db()).auth.signOut({ scope: 'local' }).catch(() => {})
  redirect('/?goodbye=1')
}

// Calendar -----------------------------------------------------------------------------------
const celebration = z.object({
  title: z.string().trim().min(1, 'Give this date a name.').max(80), kind: z.enum(['birthday', 'anniversary', 'custom']),
  month: z.number().int().min(1).max(12), day: z.number().int().min(1).max(31), year: z.number().int().min(1900).max(2100).nullable(),
  repeats: z.boolean(), remind_days: z.array(z.number().int().min(0).max(60)).max(6),
})
export async function addCelebration(_: FormState, f: FormData): Promise<FormState> {
  const date = String(f.get('date') ?? ''); const [y, m, d] = date.split('-').map(Number)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'Choose a date.' }
  const p = celebration.safeParse({ title: f.get('title'), kind: f.get('kind'), month: m, day: d, year: y, repeats: on(f, 'repeats'), remind_days: f.getAll('remind').map(Number) })
  if (!p.success) return { error: p.error.issues[0].message }
  const { error } = await (await db()).from('celebrations').insert(p.data)
  if (error) return { error: explain(error, 'That date does not exist. Please check it.') }
  refresh(); return { ok: `${p.data.title} is in your calendar.` }
}
export async function importBirthdays(list: { title: string; month: number; day: number; year: number | null }[]): Promise<{ error?: string; added?: number }> {
  const p = z.array(celebration).max(500).safeParse(list.map((b) => ({ ...b, kind: 'birthday', repeats: true, remind_days: [7, 1] })))
  if (!p.success) return { error: 'Some of those dates could not be read.' }
  const s = await db()
  const { data: have } = await s.from('celebrations').select('title, month, day')
  const fresh = p.data.filter((b) => !have?.some((h) => h.title === b.title && h.month === b.month && h.day === b.day))
  if (fresh.length) { const { error } = await s.from('celebrations').insert(fresh); if (error) return { error: explain(error) } }
  refresh(); return { added: fresh.length }
}
export async function removeCelebration(f: FormData) { await (await db()).from('celebrations').delete().eq('id', String(f.get('id'))); refresh() }
