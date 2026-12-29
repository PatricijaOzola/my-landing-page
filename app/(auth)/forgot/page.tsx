import type { Metadata } from 'next'
import { ForgotForm } from '../forms'
export const metadata: Metadata = { title: 'Choose a new password' }
export default function Forgot() { return <><h1>Forgot your password?</h1><p className="mb-7 mt-2 text-cocoa">Tell us your email and we’ll send a link to choose a new one.</p><ForgotForm /></> }
