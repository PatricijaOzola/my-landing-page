import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Doorstep } from '@/components/doorstep'
import { db } from '@/lib/supabase/server'
type P = { params: Promise<{ code: string }> }
const find = async (c: string) => (await (await db()).rpc('postbox_page', { p_code: c })).data?.[0]
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await find((await params).code); return { title: p ? `${p.first_name}’s postbox` : 'Postbox', description: 'Send a letter or a card.', robots: { index: false } } }
export default async function Page({ params }: P) { const { code } = await params, person = await find(code); if (!person) notFound(); return <Doorstep person={person} code={code} path={`/i/${code}`} /> }
