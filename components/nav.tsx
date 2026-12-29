'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from './ui'

const ITEMS = [['/home', 'Home', 'home'], ['/postbox', 'My postbox', 'post'], ['/shop', 'Shop cards', 'shop'], ['/friends', 'Friends', 'friends'], ['/calendar', 'Calendar', 'calendar']] as const

export function Nav({ waiting, asking, bottom = false }: { waiting: number; asking: number; bottom?: boolean }) {
  const path = usePathname()
  const badge = (href: string) => (href === '/postbox' ? waiting : href === '/friends' ? asking : 0)
  if (bottom) return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-ivory pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {ITEMS.map(([href, label, icon]) => { const on = path.startsWith(href), n = badge(href); return (
          <li key={href}><Link href={href} aria-current={on ? 'page' : undefined} className={`relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[.8rem] font-medium ${on ? 'text-burgundy' : 'text-cocoa'}`}>
            <Icon name={icon} />{label.replace('My postbox', 'Postbox').replace('Shop cards', 'Shop')}
            {on && <span className="absolute inset-x-4 top-0 h-[3px] rounded-b bg-burgundy" />}
            {n > 0 && <span className="absolute left-1/2 top-1.5 ml-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-burgundy px-1 text-[.7rem] font-bold text-ivory">{n}<span className="sr-only"> new</span></span>}
          </Link></li>) })}
      </ul>
    </nav>)
  return (
    <nav aria-label="Main" className="hidden md:block"><ul className="flex items-center gap-1">
      {ITEMS.map(([href, label]) => { const on = path.startsWith(href), n = badge(href); return (
        <li key={href}><Link href={href} aria-current={on ? 'page' : undefined} className={`flex min-h-11 items-center gap-1.5 rounded px-3 font-medium ${on ? 'bg-burgundy text-ivory' : 'hover:bg-cream'}`}>
          {label}{n > 0 && <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold ${on ? 'bg-ivory text-burgundy' : 'bg-burgundy text-ivory'}`}>{n}<span className="sr-only"> new</span></span>}
        </Link></li>) })}
    </ul></nav>)
}
