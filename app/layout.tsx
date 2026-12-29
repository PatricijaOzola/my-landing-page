import type { Metadata, Viewport } from 'next'
import { SITE } from '@/lib/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: a little love, delivered`, template: `%s · ${SITE.name}` },
  description: 'Your own digital postbox. Send and receive personal cards and letters that wait, sealed, for the right day.',
  openGraph: { siteName: SITE.name, type: 'website' },
}
export const viewport: Viewport = { themeColor: '#6b1f32', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
