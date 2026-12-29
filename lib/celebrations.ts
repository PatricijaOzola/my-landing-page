import 'server-only'
import { cache } from 'react'
import { FEAST_KEYS, daysBetween, nextFeast, nextOccurrence, day, today, type Day } from './dates'
import { occasionLabel } from './choices'
import { getFriends, requireMe } from './session'
import { db } from './supabase/server'

export type Upcoming = { key: string; title: string; date: Day; days: number; kind: 'friend' | 'own' | 'feast'; href: string; cta: string; id?: string; note?: string }

/** Everything ahead in the next twelve months: friends' birthdays, your own dates, and the big days of the year. */
export const getUpcoming = cache(async (): Promise<Upcoming[]> => {
  const me = await requireMe(), now = today(me.settings.timezone)
  const [friends, { data: own, error }] = await Promise.all([getFriends(), (await db()).from('celebrations').select('*')])
  if (error) throw error
  const age = (year: number | null, date: Day, what: string) => (year && year < +date.slice(0, 4) ? `${what} ${+date.slice(0, 4) - year}` : undefined)
  const list: Omit<Upcoming, 'days'>[] = [
    ...friends.filter((f) => f.next_birthday).map((f) => ({ key: `f${f.id}`, title: `${f.first_name}’s birthday`, date: nextOccurrence(f.birthday_month!, f.birthday_day!, now), kind: 'friend' as const, href: `/shop?occasion=birthday&to=${f.username}`, cta: 'Send a card', note: age(f.birthday_year, f.next_birthday!, 'Turning') })),
    ...own.map((c) => { const date = c.repeats ? nextOccurrence(c.month, c.day, now) : day(c.year!, c.month, c.day); return { key: `c${c.id}`, id: c.id, title: c.title, date, kind: 'own' as const, href: c.kind === 'custom' ? '/shop' : `/shop?occasion=${c.kind}`, cta: 'Choose a card', note: c.repeats ? age(c.year, date, c.kind === 'birthday' ? 'Turning' : 'Year') : undefined } }),
    ...FEAST_KEYS.map((k) => ({ key: k, title: k === 'christmas' ? 'Christmas Eve' : k === 'new-year' ? 'New Year’s Day' : occasionLabel(k), date: nextFeast(k, me.settings.country, now)!, kind: 'feast' as const, href: `/shop?occasion=${k}`, cta: 'See cards' })),
  ]
  return list.map((u) => ({ ...u, days: daysBetween(now, u.date) })).filter((u) => u.days >= 0).sort((a, b) => a.days - b.days || a.title.localeCompare(b.title))
})
