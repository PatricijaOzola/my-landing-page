import type { Metadata } from 'next'
import Link from 'next/link'
import { PasswordForm } from '../forms'
export const metadata: Metadata = { title: 'Choose a new password' }
export default function Reset() { return <><h1>Choose a new password</h1><div className="mt-7"><PasswordForm /></div><p className="mt-6"><Link className="link" href="/home">Go to my postbox</Link></p></> }
