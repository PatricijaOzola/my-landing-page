import Link from 'next/link'
import type { ReactNode } from 'react'
import { SITE } from '@/lib/site'
import { avatarUrl } from '@/lib/util'

export function Logo({ light = false, href = '/' }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className={`inline-flex min-h-11 items-center gap-2 font-display text-[1.6rem] leading-none ${light ? 'text-ivory' : 'text-burgundy'}`}>
      <svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true"><path d="M1 1H31V23H1Z" fill={light ? '#fffaf1' : '#6b1f32'} /><path d="M1 1L16 13L31 1" fill="none" stroke={light ? '#6b1f32' : '#efc9c0'} strokeWidth="1.8" /><circle cx="16" cy="13" r="4.4" fill="#c99c4f" /></svg>
      {SITE.name}
    </Link>
  )
}
const TINTS = [['#a83e52', '#fff6ea'], ['#c99c4f', '#35201b'], ['#6f7a52', '#fff6ea'], ['#5d7f8d', '#fff'], ['#6b4a3d', '#fff6ea']]
export function Avatar({ name, path, size = 44 }: { name: string; path?: string | null; size?: number }) {
  const url = avatarUrl(path)
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" width={size} height={size} className="flex-none rounded-full object-cover" style={{ width: size, height: size }} />
  const [bg, ink] = TINTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length]
  return <span aria-hidden="true" className="inline-grid flex-none place-items-center rounded-full font-display" style={{ width: size, height: size, background: bg, color: ink, fontSize: size * 0.44 }}>{name.slice(0, 1).toUpperCase()}</span>
}
export const Demo = ({ on }: { on?: boolean | null }) => (on ? <span className="tag" title="A made-up person, for trying the site out">Demo</span> : null)
export const Empty = ({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) => (
  <div className="mx-auto max-w-md py-12 text-center"><h2 className="text-burgundy">{title}</h2><p className="mt-3 text-cocoa">{children}</p>{action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}</div>
)
const PATHS = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', post: 'M4 20V10a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v10zM8 11h8M8 15h5', shop: 'M6 3h12v18H6zM12 8.5c-1-2-3.6-1.4-3.4.5.1 1.500 2 2.600 3.400 3.800 1.400-1.200 3.300-2.300 3.400-3.800.2-1.900-2.400-2.500-3.400-.5z',
  friends: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.300M18 14.500c2.200.8 3.500 2.700 3.500 5.500', calendar: 'M4 6h16v14H4zM4 10.500h16M8.500 3v5M15.500 3v5',
  pen: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', close: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 20 20',
}
export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none"><path d={PATHS[name]} /></svg>
}
