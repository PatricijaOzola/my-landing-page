import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { db } from '@/lib/supabase/server'
import { SITE } from '@/lib/site'
import { safeNext } from '@/lib/util'

// Where links in confirmation and password emails land. Handles both kinds Supabase can send.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams, s = await db()
  const type = q.get('type') as EmailOtpType | null, hash = q.get('token_hash'), code = q.get('code')
  const { error } = hash && type ? await s.auth.verifyOtp({ token_hash: hash, type }) : code ? await s.auth.exchangeCodeForSession(code) : { error: new Error('no token') }
  const to = type === 'recovery' ? '/reset' : safeNext(q.get('next'), '/welcome')
  return NextResponse.redirect(`${SITE.url}${error ? '/login?problem=link' : to}`)
}
