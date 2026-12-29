// The working title lives here and nowhere else, so renaming the product is a one-line change.
export const SITE = {
  name: 'Fondly',
  tagline: 'A little love, delivered.',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
}
