import { db } from '@/lib/supabase/server'
import { getFriends, getMe } from '@/lib/session'
import { today } from '@/lib/dates'

// Everything we hold about someone, as one file. Sealed letters are listed without their contents.
export async function GET() {
  const me = await getMe()
  if (!me) return new Response('Sign in first', { status: 401 })
  const s = await db()
  const [letters, contents, media, orders, dates, friends] = await Promise.all([
    s.from('letters').select('*').order('created_at'), s.from('letter_contents').select('*'), s.from('letter_media').select('*'),
    s.from('orders').select('*'), s.from('celebrations').select('*'), getFriends()])
  const signed = media.data?.length ? (await s.storage.from('letter-media').createSignedUrls(media.data.map((m) => m.path), 7 * 86400)).data : []
  const { settings, counts, ...profile } = me
  const body = {
    exported_at: new Date().toISOString(), note: 'Links to photos work for seven days.', profile, settings, counts,
    letters: letters.data?.map((l) => ({ ...l, direction: l.sender_id === me.id ? 'sent' : 'received', contents: contents.data?.find((c) => c.letter_id === l.id) ?? null, files: media.data?.filter((m) => m.letter_id === l.id).map((m) => signed?.find((x) => x.path === m.path)?.signedUrl) })),
    friends, celebrations: dates.data, orders: orders.data,
  }
  return new Response(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="my-postbox-${today(settings.timezone)}.json"`, 'Cache-Control': 'no-store' } })
}
