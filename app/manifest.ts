import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'
export default function manifest(): MetadataRoute.Manifest { return { name: SITE.name, short_name: SITE.name, description: SITE.tagline, start_url: '/home', display: 'standalone', background_color: '#fffaf1', theme_color: '#6b1f32', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] } }
