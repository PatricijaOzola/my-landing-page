import 'server-only'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { admin } from './supabase/server'

/**
 * Re-encodes an uploaded image. That proves it really is an image, turns it the right way up, and
 * drops everything hidden in the file, including where the photo was taken.
 */
async function clean(file: File, size: number, square = false) {
  const input = Buffer.from(await file.arrayBuffer())
  const image = sharp(input, { limitInputPixels: 60_000_000 }).rotate()
  const sized = square ? image.resize(size, size, { fit: 'cover' }) : image.resize(size, size, { fit: 'inside', withoutEnlargement: true })
  return sized.webp({ quality: 82 }).toBuffer()
}
export async function storeLetterImage(owner: string, file: File) {
  const path = `${owner}/${randomUUID()}.webp`
  const { error } = await admin().storage.from('letter-media').upload(path, await clean(file, 1800), { contentType: 'image/webp', cacheControl: '3600' })
  if (error) throw error
  return path
}
export async function storeAvatar(file: File) {
  const path = `${randomUUID()}.webp`
  const { error } = await admin().storage.from('avatars').upload(path, await clean(file, 400, true), { contentType: 'image/webp', cacheControl: '31536000' })
  if (error) throw error
  return path
}
export async function erase(bucket: 'letter-media' | 'avatars', paths: string[]) {
  if (!paths.length) return
  const { error } = await admin().storage.from(bucket).remove(paths)
  if (error) console.error('[storage] could not erase', paths.length, 'files:', error.message)
}
