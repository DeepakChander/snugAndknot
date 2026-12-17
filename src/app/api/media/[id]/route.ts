import { askedWidth, resized } from '@/server/images'
import { getMedia, getVideoMeta, getVideoPart, partLength, type VideoMeta } from '@/server/repo/misc'

type Ctx = { params: Promise<{ id: string }> }

const SAFE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  // Even if a file were mis-typed, the browser may not run anything from it.
  'Content-Security-Policy': "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
  'Cross-Origin-Resource-Policy': 'same-origin',
}

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params
  if (/^vid_[a-f0-9]{20}$/.test(id)) return video(req, id)
  if (!/^img_[a-f0-9]{20}$/.test(id)) return new Response('Not found', { status: 404 })
  const media = await getMedia(id)
  if (!media) return new Response('Not found', { status: 404 })
  // ?w=640 asks for a smaller copy (src/lib/image-loader.ts). If it cannot be made, the original is
  // sent, kept for a day only so that a passing fault does not stick.
  const width = askedWidth(new URL(req.url).searchParams.get('w'))
  const small = width ? await resized(media.data, width) : null
  const { data, mime } = small ?? media
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': mime,
      'Content-Length': String(data.length),
      // Media ids are immutable: a replaced image gets a new id.
      'Cache-Control': width && !small ? 'public, max-age=86400' : 'public, max-age=31536000, immutable',
      ...SAFE_HEADERS,
    },
  })
}

/**
 * An uploaded video, stored in parts. Browsers fetch video by byte range ("Range: bytes=0-"; Safari
 * will not play it otherwise); each answer is at most the one part the range starts in, which keeps
 * it under Vercel's 4.5 MB response limit, and the browser asks for the next range as it plays. A
 * request with no range gets the whole file, streamed part by part.
 */
async function video(req: Request, id: string) {
  const v = await getVideoMeta(id)
  if (!v || !v.ready) return new Response('Not found', { status: 404 })
  const headers: Record<string, string> = {
    'Content-Type': v.mime,
    'Accept-Ranges': 'bytes',
    // Kept by the browser, not a shared cache: a shared cache could hand one range's bytes to another request.
    'Cache-Control': 'private, max-age=31536000, immutable',
    ...SAFE_HEADERS,
  }
  const range = req.headers.get('range')
  if (!range) return new Response(whole(v), { headers: { ...headers, 'Content-Length': String(v.size) } })

  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
  let start: number
  let end: number
  if (!m || (m[1] === '' && m[2] === '')) return unsatisfiable(v, headers)
  if (m[1] === '') {
    // "bytes=-500": the last 500 bytes.
    start = Math.max(0, v.size - Number(m[2]))
    end = v.size - 1
  } else {
    start = Number(m[1])
    end = m[2] === '' ? v.size - 1 : Math.min(Number(m[2]), v.size - 1)
  }
  if (start >= v.size || end < start) return unsatisfiable(v, headers)

  const seq = Math.floor(start / v.partBytes)
  const partStart = seq * v.partBytes
  end = Math.min(end, partStart + partLength(v, seq) - 1)
  const part = await getVideoPart(v.id, seq)
  if (!part) return new Response('Not found', { status: 404 })
  const body = part.subarray(start - partStart, end - partStart + 1)
  return new Response(new Uint8Array(body), {
    status: 206,
    headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${v.size}`, 'Content-Length': String(body.length) },
  })
}

function unsatisfiable(v: VideoMeta, headers: Record<string, string>) {
  return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${v.size}` } })
}

function whole(v: VideoMeta): ReadableStream<Uint8Array> {
  let seq = 0
  return new ReadableStream({
    async pull(controller) {
      if (seq >= v.parts) return controller.close()
      const part = await getVideoPart(v.id, seq++)
      if (!part) return controller.error(new Error('missing video part'))
      controller.enqueue(new Uint8Array(part))
    },
  })
}
