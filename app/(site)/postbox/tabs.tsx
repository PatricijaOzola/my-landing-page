import Link from 'next/link'
export const PostTabs = ({ on }: { on: 'in' | 'out' }) => <nav aria-label="Letters" className="flex gap-2"><Link className="chip" aria-current={on === 'in' || undefined} href="/postbox">Received</Link><Link className="chip" aria-current={on === 'out' || undefined} href="/postbox/sent">Sent</Link></nav>
