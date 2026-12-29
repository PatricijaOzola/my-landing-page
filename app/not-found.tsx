import Link from 'next/link'
import { Logo } from '@/components/ui'
export default function NotFound() { return <main className="mx-auto max-w-lg px-5 py-16 text-center"><Logo /><h1 className="mt-10 text-burgundy">Return to sender</h1><p className="mt-4 text-lg text-cocoa">There’s nothing at this address. The link may be old, or the letter may not be addressed to you.</p><Link href="/home" className="btn mt-7">Go to my postbox</Link></main> }
