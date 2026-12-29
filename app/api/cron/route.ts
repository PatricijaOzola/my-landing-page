import { timingSafeEqual } from 'node:crypto'
import { runJobs } from '@/lib/notify'

// Reminder and letter emails. Called every hour by netlify/functions/hourly.mts.
export async function GET(request: Request) {
  const want = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ''}`), got = Buffer.from(request.headers.get('authorization') ?? '')
  if (!process.env.CRON_SECRET || want.length !== got.length || !timingSafeEqual(want, got)) return new Response('Not allowed', { status: 401 })
  return Response.json(await runJobs())
}
