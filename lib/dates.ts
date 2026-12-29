// Calendar arithmetic on plain dates ('2027-02-14'), so no time zone can shift a birthday.
export type Day = string
const pad = (n: number) => String(n).padStart(2, '0')
export const day = (y: number, m: number, d: number): Day => `${y}-${pad(m)}-${pad(d)}`
const utc = (d: Day) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd) }
export const addDays = (d: Day, n: number): Day => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10)
export const daysBetween = (a: Day, b: Day) => Math.round((utc(b) - utc(a)) / 864e5)

export function today(zone: string): Day {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()) }
  catch { return new Date().toISOString().slice(0, 10) }
}
/** Next time a month and day come round. 29 February is kept on the 28th in ordinary years. */
export function nextOccurrence(month: number, d: number, from: Day): Day {
  for (const y of [+from.slice(0, 4), +from.slice(0, 4) + 1]) {
    const last = new Date(Date.UTC(y, month, 0)).getUTCDate()
    const hit = day(y, month, Math.min(d, last))
    if (hit >= from) return hit
  }
  return from
}
export const showDay = (d: Day, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(utc(d))
export const showInstant = (iso: string, zone: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: zone }).format(new Date(iso))
export const inDays = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`)
export function postmark(iso: string, zone: string): [string, string] {
  const [d, m, y] = showInstant(iso, zone, { day: 'numeric', month: 'short', year: 'numeric' }).split(' ')
  return [`${d} ${m.slice(0, 3).toUpperCase()}`, y]
}

const weekday = (d: Day) => new Date(utc(d)).getUTCDay()
/** nth Sunday of a month; n = -1 is the last one. */
function sunday(y: number, m: number, n: number): Day {
  if (n > 0) { const first = day(y, m, 1); return addDays(first, ((7 - weekday(first)) % 7) + (n - 1) * 7) }
  const last = day(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()); return addDays(last, -weekday(last))
}
export function easter(y: number): Day {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), t = h + l - 7 * m + 114
  return day(y, Math.floor(t / 31), (t % 31) + 1)
}
// Mother's and Father's Day fall on different dates from country to country.
function mothersDay(y: number, c: string): Day {
  if (c === 'GB' || c === 'IE') return addDays(easter(y), -21)
  if (['ES', 'PT', 'HU', 'LT', 'RO'].includes(c)) return sunday(y, 5, 1)
  if (c === 'FR') { const d = sunday(y, 5, -1); return d === addDays(easter(y), 49) ? sunday(y, 6, 1) : d }
  if (c === 'SE') return sunday(y, 5, -1)
  if (c === 'NO') return sunday(y, 2, 2)
  if (c === 'PL') return day(y, 5, 26)
  return sunday(y, 5, 2)
}
function fathersDay(y: number, c: string): Day {
  if (['ES', 'PT', 'IT'].includes(c)) return day(y, 3, 19)
  if (c === 'DE') return addDays(easter(y), 39)
  if (['SE', 'NO', 'FI', 'EE', 'IS'].includes(c)) return sunday(y, 11, 2)
  if (c === 'LV') return sunday(y, 9, 2)
  if (c === 'LT') return sunday(y, 6, 1)
  if (c === 'PL') return day(y, 6, 23)
  if (c === 'DK') return day(y, 6, 5)
  if (c === 'AT') return sunday(y, 6, 2)
  if (c === 'AU' || c === 'NZ') return sunday(y, 9, 1)
  return sunday(y, 6, 3)
}
const FEASTS: Record<string, (y: number, c: string) => Day> = {
  'new-year': (y) => day(y, 1, 1), valentines: (y) => day(y, 2, 14), 'mothers-day': mothersDay, 'fathers-day': fathersDay, christmas: (y) => day(y, 12, 24),
}
export function nextFeast(occasion: string, country: string | null, from: Day): Day | null {
  const f = FEASTS[occasion]; if (!f) return null
  const y = +from.slice(0, 4); const hit = f(y, country ?? '')
  return hit >= from ? hit : f(y + 1, country ?? '')
}
export const FEAST_KEYS = Object.keys(FEASTS)
