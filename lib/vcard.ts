export type Found = { name: string; month: number; day: number; year: number | null }
/** Birthdays from a contacts file (vCard 2.1, 3.0 and 4.0). Runs in the browser. */
export function readBirthdays(text: string): Found[] {
  const out: Found[] = []
  for (const card of text.replace(/\r?\n[ \t]/g, '').split(/BEGIN:VCARD/i).slice(1)) {
    const get = (k: string) => new RegExp(`^(?:item\\d+\\.)?${k}((?:;[^:\\r\\n]*)?):(.*)$`, 'im').exec(card)
    const raw = get('FN') ?? get('N'), b = get('BDAY')
    if (!raw || !b) continue
    const m = /^(\d{4}|--)-?(\d{2})-?(\d{2})/.exec(b[2].trim()); if (!m) continue
    let name = raw[2].trim()
    if (/QUOTED-PRINTABLE/i.test(raw[1])) try { name = decodeURIComponent(name.replace(/%/g, '%25').replace(/=([0-9A-F]{2})/gi, '%$1')) } catch { /* leave as it is */ }
    name = name.replace(/\\([,;\\])/g, '$1').replace(/;+/g, ' ').trim()
    const month = +m[2], day = +m[3], y = m[1] === '--' ? null : +m[1]
    if (!name || month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(2000, month, 0)).getUTCDate()) continue
    // Apple writes 1604 when the year is not known
    out.push({ name, month, day, year: y && y >= 1900 && y <= 2100 && !/X-APPLE-OMIT-YEAR/i.test(b[1]) ? y : null })
  }
  return out
}
