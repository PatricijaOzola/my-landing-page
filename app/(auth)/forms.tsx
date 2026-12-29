'use client'
import { useEffect, useState } from 'react'
import { ActionForm, Field, Submit } from '@/components/form'
import { forgot, setPassword, signIn, signUp } from '@/app/actions/auth'

export function SignInForm({ next }: { next: string }) {
  return <ActionForm action={signIn}>{() => <>
    <input type="hidden" name="next" value={next} />
    <Field label="Email" name="email" type="email" autoComplete="email" required /><Field label="Password" name="password" type="password" autoComplete="current-password" required />
    <Submit busy="Opening the door…">Log in</Submit></>}</ActionForm>
}
export function SignUpForm({ next, host }: { next: string; host: string }) {
  const [zone, setZone] = useState('UTC'), [country, setCountry] = useState(''), [name, setName] = useState('')
  useEffect(() => { setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'); setCountry(/-([A-Z]{2})$/.exec(navigator.language)?.[1] ?? '') }, [])
  return <ActionForm action={signUp}>{(e) => <>
    <input type="hidden" name="next" value={next} /><input type="hidden" name="timezone" value={zone} /><input type="hidden" name="country" value={country} />
    <div className="grid gap-5 sm:grid-cols-2"><Field label="First name" name="first_name" autoComplete="given-name" error={e.first_name} required /><Field label="Last name" name="last_name" autoComplete="family-name" error={e.last_name} /></div>
    <Field label="Postbox address" name="username" prefix={`${host}/p/`} value={name} onChange={(x) => setName(x.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} autoCapitalize="none" autoComplete="username" spellCheck={false} maxLength={24} error={e.username} hint="Letters, numbers and underscores. You can change it later." required />
    <Field label="Email" name="email" type="email" autoComplete="email" error={e.email} required /><Field label="Password" name="password" type="password" autoComplete="new-password" error={e.password} hint="At least 8 characters." required />
    <Submit busy="Putting your name on the door…">Get my postbox</Submit></>}</ActionForm>
}
export const ForgotForm = () => <ActionForm action={forgot}>{() => <><Field label="Email" name="email" type="email" autoComplete="email" required /><Submit>Send me a link</Submit></>}</ActionForm>
export const PasswordForm = () => <ActionForm action={setPassword} reset>{() => <><Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." required /><Submit>Save new password</Submit></>}</ActionForm>
