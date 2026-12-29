// What people can pick from when they write. Shared by the editor, the reader and validation.
export const FONTS = [
  { key: 'caveat', label: 'Quick hand' }, { key: 'marck', label: 'Fountain pen' }, { key: 'dancing', label: 'Flourish' },
  { key: 'kalam', label: 'Neat hand' }, { key: 'courier', label: 'Typewriter' }, { key: 'rosarivo', label: 'Book' },
] as const
export const INKS = [
  { key: 'brown', label: 'Brown', value: '#4a2f22' }, { key: 'blue', label: 'Blue-black', value: '#25405f' }, { key: 'burgundy', label: 'Burgundy', value: '#7a2036' },
  { key: 'green', label: 'Green', value: '#41512c' }, { key: 'black', label: 'Black', value: '#231c1a' },
] as const
export const PAPERS = [
  { key: 'ivory', label: 'Ivory', css: 'paper' }, { key: 'lined', label: 'Lined', css: 'paper' }, { key: 'blush', label: 'Blush', css: 'paper-blush' },
  { key: 'kraft', label: 'Brown', css: 'paper-kraft' }, { key: 'grid', label: 'Squared', css: 'paper-grid' }, { key: 'gilt', label: 'Gold edge', css: 'paper-gilt' },
] as const
export const STICKERS = [
  { key: 'rose', label: 'Rose' }, { key: 'peony', label: 'Peony' }, { key: 'daisy', label: 'Daisy' }, { key: 'sprig', label: 'Sprig' },
  { key: 'heart', label: 'Heart' }, { key: 'star', label: 'Star' }, { key: 'sun', label: 'Sun' }, { key: 'kiss', label: 'Kiss' },
] as const
export const STYLES = [
  ['funny', 'Funny'], ['romantic', 'Romantic'], ['minimalist', 'Minimalist'], ['luxury', 'Luxury'], ['cute', 'Cute'], ['vintage', 'Vintage'],
  ['floral', 'Floral'], ['typography', 'Modern type'], ['illustrated', 'Illustrated'], ['artistic', 'Artistic'], ['modern', 'Modern'],
] as const
export const OCCASIONS = [
  ['birthday', 'Birthday'], ['christmas', 'Christmas'], ['valentines', 'Valentine’s Day'], ['new-year', 'New Year'], ['mothers-day', 'Mother’s Day'],
  ['fathers-day', 'Father’s Day'], ['anniversary', 'Anniversary'], ['wedding', 'Wedding'], ['graduation', 'Graduation'], ['congratulations', 'Congratulations'],
  ['friendship', 'Friendship'], ['get-well', 'Get well soon'], ['thank-you', 'Thank you'], ['just-because', 'Just because'], ['other', 'Other occasions'],
] as const
export const occasionLabel = (slug: string) => OCCASIONS.find(([s]) => s === slug)?.[1] ?? 'Letter'

/** A sticker's place on the sheet, measured in hundredths of the sheet's width. */
export type Placed = { k: string; x: number; y: number; r: number; s: number }
export type Stroke = [number, number][]
export const MAX_PHOTOS = 4
