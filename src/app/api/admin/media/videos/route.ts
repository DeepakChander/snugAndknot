import { z } from 'zod'
import { startVideo, VIDEO_MAX_BYTES, VIDEO_TYPES } from '@/server/repo/misc'
import { ok, parseBody, requireAdmin, route } from '@/server/http'
import { rateLimit } from '@/server/rate-limit'
import { cloudinaryConfig, signedVideoUpload } from '@/server/cloudinary'

export const dynamic = 'force-dynamic'

const MB = VIDEO_MAX_BYTES / 1024 / 1024

const startSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  type: z.enum(VIDEO_TYPES, { message: 'Upload an MP4, WebM or MOV video.' }),
  size: z.number().int().positive().max(VIDEO_MAX_BYTES, `Videos must be ${MB} MB or smaller.`),
})

/**
 * Starts a video upload (home page reels, product videos). The browser then sends the file in
 * parts to /api/admin/media/videos/[id]?part=n and finishes with a POST there. Stored in Postgres,
 * like images, so it needs no extra storage service; parts keep each request under Vercel's 4.5 MB.
 */
export const POST = route(async (req) => {
  const body = await parseBody(req, startSchema)
  const admin = await requireAdmin()
  await rateLimit('upload', admin.id)
  // With Cloudinary set up, the browser sends the whole file straight there, signed for one new name.
  const cloudinary = cloudinaryConfig()
  if (cloudinary) return ok({ cloudinary: signedVideoUpload(cloudinary) }, { status: 201 })
  return ok(await startVideo(body.filename, body.type, body.size), { status: 201 })
})
