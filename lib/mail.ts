import 'server-only'
import nodemailer, { type Transporter } from 'nodemailer'
import { SITE } from './site'

let transport: Transporter | null = null
export const mailReady = () => Boolean(process.env.SMTP_URL && process.env.EMAIL_FROM)

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export async function sendMail({ to, subject, heading, body, cta, href }: { to: string; subject: string; heading: string; body: string; cta: string; href: string }) {
  transport ??= nodemailer.createTransport(process.env.SMTP_URL)
  const link = `${SITE.url}${href}`, settings = `${SITE.url}/profile#emails`
  await transport.sendMail({
    from: process.env.EMAIL_FROM, to, subject: subject.replace(/[\r\n]+/g, ' '),
    text: `${heading}\n\n${body}\n\n${cta}: ${link}\n\nChoose which emails you get: ${settings}`,
    html: `<div style="background:#f3e6da;padding:32px 16px;font-family:Georgia,serif;color:#35201b"><div style="max-width:480px;margin:auto;background:#fffaf1;padding:36px 32px">
<h1 style="font-weight:normal;font-size:26px;line-height:1.2;margin:0 0 16px;color:#6b1f32">${esc(heading)}</h1><p style="font-size:16px;line-height:1.6;margin:0 0 24px">${esc(body)}</p>
<a href="${esc(link)}" style="display:inline-block;background:#6b1f32;color:#fffaf1;padding:13px 22px;text-decoration:none;border-radius:4px;font-family:Arial,sans-serif;font-size:15px">${esc(cta)}</a>
<p style="font-size:13px;line-height:1.6;margin:28px 0 0;color:#6d5148"><a href="${esc(settings)}" style="color:#6d5148">Choose which emails you get</a></p></div></div>`,
  })
}
