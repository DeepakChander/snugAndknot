import { finishVideo, getVideoMeta, getVideoPart, partLength, saveVideoPart } from '@/server/repo/misc'
import { guardWrite, HttpError, ok, requireAdmin, route } from '@/server/http'
import { catalogChanged, uploadRejected } from '@/server/notify-events'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

const ID = /^vid_[a-f0-9]{20}$/

/** The first bytes of the file must agree with the video type it claims to be. */
function looksLike(mime: string, b: Buffer): boolean {
  if (mime === 'video/webm') return b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3
  // MP4 and QuickTime both start with a size, then "ftyp" (some older .mov files with "moov", "mdat", "wide" or "free").
  const box = b.subarray(4, 8).toString('latin1')
  return mime === 'video/mp4' ? box === 'ftyp' : ['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(box)
}

async function unfinished(id: string) {
  if (!ID.test(id)) throw new HttpError(404, 'Upload not found.')
  const v = await getVideoMeta(id)
  if (!v) throw new HttpError(404, 'Upload not found.')
  if (v.ready) throw new HttpError(409, 'This video is already uploaded.')
  return v
}

/** One part of the file, as the raw request body: ?part=0, 1, 2, … */
export const PUT = route<Ctx>(async (req, { params }) => {
  guardWrite(req)
  const admin = await requireAdmin()
  const v = await unfinished((await params).id)
  const seq = Number(new URL(req.url).searchParams.get('part'))
  if (!Number.isInteger(seq) || seq < 0 || seq >= v.parts) throw new HttpError(400, 'Unknown part of the upload.')
  const expected = partLength(v, seq)
  if (Number(req.headers.get('content-length') ?? 0) > expected) throw new HttpError(413, 'That part of the upload is too large.')
  const data = Buffer.from(await req.arrayBuffer())
  if (data.length !== expected) throw new HttpError(400, 'That part of the upload arrived incomplete. Please try again.')
  if (seq === 0 && !looksLike(v.mime, data)) {
    await uploadRejected(v.filename, v.mime, 'its contents do not match the video type it claims to be.', admin.email)
    throw new HttpError(415, 'That file is not a valid video of the type it claims to be.')
  }
  await saveVideoPart(v.id, seq, data)
  return ok({ ok: true })
})

/** Finishes the upload once every part has arrived; the video can then be used anywhere. */
export const POST = route<Ctx>(async (req, { params }) => {
  guardWrite(req)
  const admin = await requireAdmin()
  const v = await unfinished((await params).id)
  const first = await getVideoPart(v.id, 0)
  if (first && !looksLike(v.mime, first)) throw new HttpError(415, 'That file is not a valid video of the type it claims to be.')
  if (!(await finishVideo(v.id))) throw new HttpError(409, 'Some of the video has not arrived yet. Please upload it again.')
  const url = `/api/media/${v.id}`
  await catalogChanged('Video', 'created', v.filename, admin.email, [['Type', v.mime], ['Size', `${(v.size / 1024 / 1024).toFixed(1)} MB`], ['URL', url]], '/admin/media')
  return ok({ id: v.id, url }, { status: 201 })
})
