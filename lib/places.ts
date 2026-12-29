const CODES = 'AD AE AL AM AR AT AU AZ BA BD BE BG BR BY CA CH CL CN CO CR CY CZ DE DK DO DZ EC EE EG ES FI FR GB GE GH GR GT HK HR HU ID IE IL IN IS IT JM JO JP KE KR KW KZ LB LI LK LT LU LV MA MC MD ME MK MT MX MY NG NL NO NP NZ OM PA PE PH PK PL PT PY QA RO RS SA SE SG SI SK SM TH TN TR TT TW TZ UA UG US UY UZ VE VN ZA'.split(' ')
const names = new Intl.DisplayNames(['en'], { type: 'region' })
export const COUNTRIES = CODES.map((c) => [c, names.of(c) ?? c] as const).sort((a, b) => a[1].localeCompare(b[1]))
export const LANGUAGES = [['en', 'English'], ['de', 'Deutsch'], ['es', 'Español'], ['et', 'Eesti'], ['fr', 'Français'], ['it', 'Italiano'], ['lt', 'Lietuvių'], ['lv', 'Latviešu'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['pt', 'Português'], ['ru', 'Русский'], ['sv', 'Svenska'], ['uk', 'Українська']] as const
export const ZONES = ['UTC', ...Intl.supportedValuesOf('timeZone')]
