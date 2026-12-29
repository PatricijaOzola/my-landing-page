import type { NextConfig } from 'next'

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const dev = process.env.NODE_ENV !== 'production'

// Photos come from Supabase; everything else is served from here. No third-party scripts.
const csp = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob: ${supabase}`,
  `font-src 'self'`,
  `connect-src 'self' ${supabase}${dev ? ' ws:' : ''}`,
  `form-action 'self' https://checkout.stripe.com`,
  `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`,
].join('; ')

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { serverActions: { bodySizeLimit: '4mb' }, agentUpgrade: false },
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, // claim links hold a secret; never send the path on
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ],
  }],
}
export default config
