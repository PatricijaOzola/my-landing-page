'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db } from '@/lib/supabase/server'
import { SITE } from '@/lib/site'
import { safeNext, type FormState } from '@/lib/util'

const email = z.email('Enter an email address, like name@example.com.').max(200)
const password = z.string().min(8, 'Use at least 8 characters.').max(72, 'Use 72 characters or fewer.')
const text = async (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const fieldErrors = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]))

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  const parsed = z.object({
    first_name: z.string().trim().min(1, 'Add your first name.').max(60), last_name: z.string().trim().max(60),
    username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, 'Use 3 to 24 letters, numbers or underscores.'),
    email, password, timezone: z.string().max(60), country: z.string().max(2),
  }).safeParse(Object.fromEntries(['first_name', 'last_name', 'username', 'email', 'password', 'timezone', 'country'].map((k) => [k, String(f.get(k) ?? '')])))
  if (!parsed.success) return { error: 'Please check the marked fields.', fields: fieldErrors(parsed.error) }
  const { email: to, password: pass, ...data } = parsed.data
  const s = await db()
  const free = await s.rpc('username_available', { p_username: data.username })
  if (free.data === false) return { error: 'Please check the marked fields.', fields: { username: 'Someone already has this address. Try another.' } }
  const next = safeNext(f.get('next'), '/welcome')
  const { data: made, error } = await s.auth.signUp({ email: to, password: pass, options: { data, emailRedirectTo: `${SITE.url}/auth/callback?next=${encodeURIComponent(next)}` } })
  if (error) {
    if (error.code === 'weak_password') return { error: 'Please check the marked fields.', fields: { password: 'That password is too easy to guess. Try a longer one.' } }
    if (error.code === 'email_address_invalid') return { error: 'Please check the marked fields.', fields: { email: 'We can’t send to this address. Check it for typing mistakes.' } }
    if (error.code === 'email_address_not_authorized') return { error: 'We can’t send emails to new people yet. Please come back soon.' }
    if (error.status === 429) return { error: 'Too many attempts. Please wait a few minutes and try again.' }
    console.error('[signup]', error); return { error: 'We could not create your postbox. Please try again.' }
  }
  if (made.session) redirect(next)
  redirect(`/check-email?to=${encodeURIComponent(to)}`)
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const { error } = await (await db()).auth.signInWithPassword({ email: await text(f, 'email'), password: String(f.get('password') ?? '') })
  if (error?.code === 'email_not_confirmed') return { error: 'Please confirm your email first. We sent you a link when you signed up.' }
  if (error?.status === 429) return { error: 'Too many attempts. Please wait a few minutes and try again.' }
  if (error) return { error: 'That email and password do not match. Check them, or choose a new password.' }
  redirect(safeNext(f.get('next')))
}
export async function signOut() { await (await db()).auth.signOut({ scope: 'local' }); redirect('/') }

export async function forgot(_: FormState, f: FormData): Promise<FormState> {
  const parsed = email.safeParse(await text(f, 'email'))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  await (await db()).auth.resetPasswordForEmail(parsed.data, { redirectTo: `${SITE.url}/auth/callback?next=/reset` })
  return { ok: 'If there is a postbox with that address, a link is on its way.' } // the same answer either way
}
export async function setPassword(_: FormState, f: FormData): Promise<FormState> {
  const parsed = password.safeParse(String(f.get('password') ?? ''))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { error } = await (await db()).auth.updateUser({ password: parsed.data })
  if (error) return { error: error.code === 'same_password' ? 'That is already your password.' : error.code === 'weak_password' ? 'That password is too easy to guess. Try a longer one.' : 'We could not change it. Ask for a new link and try again.' }
  return { ok: 'Your password is changed.' }
}
