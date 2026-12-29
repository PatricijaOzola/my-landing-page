import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Doorstep } from '@/components/doorstep'
import { db } from '@/lib/supabase/server'
type P = { params: Promise<{ username: string }> }
const find = async (u: string) => (await (await db()).rpc('postbox_page', { p_username: u })).data?.[0]
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await find((await params).username); return { title: p ? `${p.first_name}’s postbox` : 'Postbox', description: 'Send a letter or a card.' } }
export default async function Page({ params }: P) { const { username } = await params, person = await find(username); if (!person) notFound(); return <Doorstep person={person} path={`/p/${username}`} /> }
