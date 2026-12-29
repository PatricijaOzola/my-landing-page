import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const MEMBERS = /^\/(home|postbox|friends|calendar|profile|welcome|write|sent|reset)(\/|$)/

// Keeps the sign-in fresh and sends visitors to the login page. The database, not this file, is
// what protects letters.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  const { data } = await supabase.auth.getClaims()
  const { pathname, search } = request.nextUrl
  if (!data?.claims && MEMBERS.test(pathname)) {
    const to = request.nextUrl.clone()
    to.pathname = '/login'; to.search = `?next=${encodeURIComponent(pathname + search)}`
    return NextResponse.redirect(to)
  }
  return response
}
export const config = { matcher: ['/((?!_next/|api/|icon|favicon|.*\\.(?:svg|png|ico|webp|txt)$).*)'] }
