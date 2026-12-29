// Sends letter and reminder emails once an hour. Letters themselves never wait for this.
export default async () => {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.URL
  const r = await fetch(`${site}/api/cron`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } })
  if (!r.ok) throw new Error(`Hourly job failed: ${r.status}`)
  console.log(await r.text())
}
export const config = { schedule: '@hourly' }
