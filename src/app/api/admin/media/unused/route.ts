import { z } from 'zod'
import { guardWrite, ok, parseBody, requireAdmin, route } from '@/server/http'
import { catalogChanged } from '@/server/notify-events'
import { deleteUnusedMedia, listUnusedMedia } from '@/server/repo/unused-media'

export const dynamic = 'force-dynamic'

const body = z.object({ ids: z.array(z.string().regex(/^(img|vid)_[a-f0-9]{20}$/)).min(1).max(1000) })

/** Uploaded files that nothing in the shop uses any more. */
export const GET = route(async () => {
  await requireAdmin()
  return ok({ media: await listUnusedMedia() })
})

/** Deletes the chosen ones for good. A file that came back into use in the meantime is kept. */
export const DELETE = route(async (req) => {
  guardWrite(req)
  const admin = await requireAdmin()
  const { ids } = await parseBody(req, body)
  const { count, bytes } = await deleteUnusedMedia(ids)
  if (count) await catalogChanged('Image', 'deleted', `${count} unused file${count === 1 ? '' : 's'}`, admin.email, [['Space freed', `${(bytes / 1024 / 1024).toFixed(1)} MB`]])
  return ok({ count, bytes, kept: ids.length - count })
})
