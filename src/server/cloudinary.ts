import 'server-only'
import { createHash, randomBytes } from 'node:crypto'

/**
 * Uploaded photos and videos on Cloudinary (2026-12-21), so showing them never reads the shop
 * database: on 2026-12-19 serving uploads from Postgres used up the free database's monthly
 * allowance and the whole shop went down.
 *
 * Switched on by CLOUDINARY_URL (Cloudinary dashboard → "API environment variable"):
 *   cloudinary://<API key>:<API secret>@<cloud name>
 * Unset, uploads stay in the shop database exactly as before. Files uploaded earlier keep working
 * either way: their /api/media/… addresses are unchanged.
 *
 * Every file the shop uploads is named snk_img_<20 hex> or snk_vid_<20 hex>, so the media library
 * lists only the shop's own files and the delete button can only ever remove one of them.
 */

export type CloudinaryConfig = { cloud: string; key: string; secret: string }

export function cloudinaryConfig(env: NodeJS.ProcessEnv = process.env): CloudinaryConfig | null {
  // Pasted with its name in front ("CLOUDINARY_URL=cloudinary://…") works too.
  const raw = (env.CLOUDINARY_URL ?? '').trim().replace(/^CLOUDINARY_URL=/, '')
  if (!raw) return null
  try {
    const u = new URL(raw)
    if (u.protocol !== 'cloudinary:') return null
    const key = decodeURIComponent(u.username)
    const secret = decodeURIComponent(u.password)
    const cloud = u.hostname
    if (!key || !secret || !/^[A-Za-z0-9_-]{1,100}$/.test(cloud)) return null
    return { cloud, key, secret }
  } catch {
    return null
  }
}

export const PUBLIC_ID = /^snk_(img|vid)_[a-f0-9]{20}$/
export const newPublicId = (kind: 'img' | 'vid') => `snk_${kind}_${randomBytes(10).toString('hex')}`

/** Cloudinary's request signature: the parameters sorted by name, joined with &, plus the secret, SHA-1. */
export function sign(params: Record<string, string | number>, secret: string): string {
  const joined = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')
  return createHash('sha1').update(joined + secret).digest('hex')
}

const API = 'https://api.cloudinary.com/v1_1'
const now = () => Math.floor(Date.now() / 1000)

type UploadResult = { secure_url?: unknown; bytes?: unknown; error?: { message?: unknown } }

/** Uploads an image the shop has already checked and resized; returns its public id and address. */
export async function uploadImage(cfg: CloudinaryConfig, data: Buffer, mime: string): Promise<{ id: string; url: string; bytes: number }> {
  const publicId = newPublicId('img')
  const params = { public_id: publicId, timestamp: now() }
  const form = new FormData()
  form.set('file', new Blob([new Uint8Array(data)], { type: mime }), 'upload')
  form.set('api_key', cfg.key)
  form.set('public_id', params.public_id)
  form.set('timestamp', String(params.timestamp))
  form.set('signature', sign(params, cfg.secret))
  const res = await fetch(`${API}/${cfg.cloud}/image/upload`, { method: 'POST', body: form, signal: AbortSignal.timeout(30_000) })
  const body = (await res.json().catch(() => ({}))) as UploadResult
  if (!res.ok || typeof body.secure_url !== 'string') {
    throw new Error(`Cloudinary image upload failed (${res.status}): ${String(body.error?.message ?? 'no details')}`)
  }
  return { id: publicId, url: body.secure_url, bytes: typeof body.bytes === 'number' ? body.bytes : data.length }
}

/**
 * What the admin's browser needs to send one video straight to Cloudinary (videos are too large to
 * pass through the shop: a request on Vercel carries at most 4.5 MB). Signed for one new public id;
 * the API secret never leaves the server.
 */
export function signedVideoUpload(cfg: CloudinaryConfig): { uploadUrl: string; fields: Record<string, string> } {
  const params = { public_id: newPublicId('vid'), timestamp: now() }
  return {
    uploadUrl: `${API}/${cfg.cloud}/video/upload`,
    fields: { api_key: cfg.key, public_id: params.public_id, timestamp: String(params.timestamp), signature: sign(params, cfg.secret) },
  }
}

export type LibraryItem = { id: string; url: string; filename: string; mime: string; size: number; createdAt: string }

const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' }

type Resource = { public_id?: unknown; format?: unknown; bytes?: unknown; created_at?: unknown; secure_url?: unknown }

/** The shop's own uploads on Cloudinary, newest first (up to 100 images and 100 videos). */
export async function listUploads(cfg: CloudinaryConfig): Promise<LibraryItem[]> {
  const auth = `Basic ${Buffer.from(`${cfg.key}:${cfg.secret}`).toString('base64')}`
  const lists = await Promise.all(
    (['image', 'video'] as const).map(async (type) => {
      const prefix = type === 'image' ? 'snk_img_' : 'snk_vid_'
      const res = await fetch(`${API}/${cfg.cloud}/resources/${type}/upload?prefix=${prefix}&max_results=100`, { headers: { Authorization: auth }, signal: AbortSignal.timeout(15_000) })
      if (!res.ok) throw new Error(`Cloudinary list failed (${res.status})`)
      const body = (await res.json()) as { resources?: Resource[] }
      return body.resources ?? []
    })
  )
  return lists
    .flat()
    .filter((r): r is Resource & { public_id: string; secure_url: string } => typeof r.public_id === 'string' && PUBLIC_ID.test(r.public_id) && typeof r.secure_url === 'string')
    .map((r) => {
      const format = String(r.format ?? '').toLowerCase()
      return {
        id: r.public_id,
        url: r.secure_url,
        filename: format ? `${r.public_id}.${format}` : r.public_id,
        mime: MIME[format] ?? (r.public_id.startsWith('snk_vid_') ? 'video/mp4' : 'image/jpeg'),
        size: typeof r.bytes === 'number' ? r.bytes : 0,
        createdAt: typeof r.created_at === 'string' ? r.created_at : new Date(0).toISOString(),
      }
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Deletes one of the shop's uploads; false when Cloudinary has no such file. */
export async function destroyUpload(cfg: CloudinaryConfig, publicId: string): Promise<boolean> {
  if (!PUBLIC_ID.test(publicId)) return false
  const type = publicId.startsWith('snk_vid_') ? 'video' : 'image'
  // invalidate: copies already on Cloudinary's delivery network are cleared too.
  const params = { invalidate: 'true', public_id: publicId, timestamp: now() }
  const form = new FormData()
  form.set('api_key', cfg.key)
  form.set('invalidate', params.invalidate)
  form.set('public_id', params.public_id)
  form.set('timestamp', String(params.timestamp))
  form.set('signature', sign(params, cfg.secret))
  const res = await fetch(`${API}/${cfg.cloud}/${type}/destroy`, { method: 'POST', body: form, signal: AbortSignal.timeout(15_000) })
  const body = (await res.json().catch(() => ({}))) as { result?: unknown; error?: { message?: unknown } }
  if (!res.ok) throw new Error(`Cloudinary delete failed (${res.status}): ${String(body.error?.message ?? 'no details')}`)
  return body.result === 'ok'
}
