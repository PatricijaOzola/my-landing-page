import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { db } from './supabase/server'

/** The signed-in person with their settings, or null. Asked once per request. */
export const getMe = cache(async () => {
  const s = await db()
  const { data } = await s.auth.getClaims()
  const id = data?.claims?.sub
  if (!id) return null
  const [profile, settings, counts] = await Promise.all([
    s.from('profiles').select('*').eq('id', id).maybeSingle(),
    s.from('profile_private').select('*').eq('user_id', id).maybeSingle(),
    s.rpc('mailbox_counts').single(),
  ])
  if (!profile.data || !settings.data || !counts.data) return null
  return { ...profile.data, email: (data.claims.email as string) ?? '', settings: settings.data, counts: counts.data }
})
export type Me = NonNullable<Awaited<ReturnType<typeof getMe>>>

export async function requireMe() {
  const me = await getMe()
  if (!me) redirect('/login')
  return me
}
export const getFriends = cache(async () => {
  const { data, error } = await (await db()).rpc('my_friends')
  if (error) throw error
  return data as Friend[]
})
export type Friend = {
  friendship_id: string; id: string; username: string; first_name: string; last_name: string; avatar_path: string | null; is_demo: boolean
  status: 'accepted' | 'pending'; incoming: boolean; country: string | null
  birthday_month: number | null; birthday_day: number | null; birthday_year: number | null; next_birthday: string | null
}
