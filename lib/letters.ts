import 'server-only'
import { db } from './supabase/server'
import type { Placed, Stroke } from './choices'

export type Contents = {
  message: string; signature: string; font: string; ink: string; paper: string; drawing: Stroke[]; stickers: Placed[]
  photos: string[]; scans: string[]; card: { slug: string; art: string; palette: string; front_text: string; title: string } | null; front_name: string
}

/** Asks as the signed-in person, so the database decides. Null when sealed, erased or not theirs. */
export async function readContents(id: string): Promise<Contents | null> {
  const s = await db()
  const [{ data: c }, { data: media }] = await Promise.all([
    s.from('letter_contents').select('*').eq('letter_id', id).maybeSingle(),
    s.from('letter_media').select('*').eq('letter_id', id).order('position'),
  ])
  if (!c) return null
  const [card, signed] = await Promise.all([
    c.card_slug ? s.from('card_designs').select('slug, art, palette, front_text, title').eq('slug', c.card_slug).maybeSingle() : null,
    media?.length ? s.storage.from('letter-media').createSignedUrls(media.map((m) => m.path), 3600) : null, // links stop working after an hour
  ])
  const url = (kind: string) => (media ?? []).filter((m) => m.kind === kind).map((m) => signed?.data?.find((x) => x.path === m.path)?.signedUrl).filter((u): u is string => Boolean(u))
  return {
    message: c.message, signature: c.signature, font: c.font, ink: c.ink, paper: c.paper, front_name: c.front_name,
    drawing: c.drawing as unknown as Stroke[], stickers: c.stickers as unknown as Placed[], photos: url('photo'), scans: url('scan'), card: card?.data ?? null,
  }
}
