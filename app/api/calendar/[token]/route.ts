import { admin } from '@/lib/supabase/server'
import { SITE } from '@/lib/site'
import { day } from '@/lib/dates'

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n')

// A feed Google, Apple and Outlook calendars can subscribe to. The address itself is the key.
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/, '')
  if (!/^[0-9a-f-]{36}$/.test(token)) return new Response('Not found', { status: 404 })
  const s = admin()
  const { data: owner } = await s.from('profile_private').select('user_id').eq('calendar_token', token).maybeSingle()
  if (!owner) return new Response('Not found', { status: 404 })
  const [{ data: own }, { data: friends }] = await Promise.all([
    s.from('celebrations').select('*').eq('user_id', owner.user_id), s.rpc('calendar_birthdays', { p_user: owner.user_id })])
  const event = (id: string, title: string, m: number, d: number, y: number | null, repeats: boolean) => {
    const leap = m === 2 && d === 29
    return ['BEGIN:VEVENT', `UID:${id}@fondly`, 'DTSTAMP:20260101T000000Z', `DTSTART;VALUE=DATE:${day(repeats ? 2024 : y ?? 2024, m, d).replaceAll('-', '')}`,
      ...(repeats ? [leap ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY'] : []), `SUMMARY:${esc(title)}`, `URL:${SITE.url}/calendar`, 'TRANSP:TRANSPARENT', 'END:VEVENT']
  }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${SITE.name}//Celebrations//EN`, `X-WR-CALNAME:${SITE.name} celebrations`,
    ...(own ?? []).flatMap((c) => event(c.id, c.title, c.month, c.day, c.year, c.repeats)),
    ...(friends ?? []).flatMap((f) => event(f.id, `${f.first_name}’s birthday`, f.month, f.day, null, true)), 'END:VCALENDAR']
  return new Response(lines.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, max-age=3600' } })
}
