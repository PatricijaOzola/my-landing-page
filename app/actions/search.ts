'use server'
import { db } from '@/lib/supabase/server'
export async function findPeople(q: string) {
  const { data, error } = await (await db()).rpc('search_people', { q: String(q).slice(0, 60) })
  if (error) throw error
  return data as { id: string; username: string; first_name: string; last_name: string; avatar_path: string | null; is_demo: boolean; relation: string }[]
}
