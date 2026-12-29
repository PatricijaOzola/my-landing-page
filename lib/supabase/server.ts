import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import type { Database } from './types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!

/** Acts as the signed-in person. Row-level security applies, so this is the default choice. */
export async function db() {
  const jar = await cookies()
  return createServerClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => jar.set(name, value, options)) } catch { /* rendering: proxy.ts refreshes instead */ } },
    },
  })
}

/** Bypasses every access rule. Only for jobs, webhooks and storing files the server has checked. */
export const admin = () => createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } })
