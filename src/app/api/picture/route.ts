import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { askedWidth, resized } from '@/server/images'

/**
 * The site's built-in pictures (public/images) at the size a page needs: /api/picture?src=/images/…&w=640.
 * If one cannot be resized the browser is sent to the original file, so a picture is never broken.
 */
const ROOT = path.join(process.cwd(), 'public', 'images')

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  const src = q.get('src') ?? ''
  const width = askedWidth(q.get('w'))
  if (!width || !/^\/images\/[^\\\0?#]+\.(jpe?g|png|webp|avif)$/i.test(src)) return new Response('Not found', { status: 404 })
  const file = path.join(ROOT, src.slice('/images/'.length))
  // Nothing outside public/images, whatever "../" the address holds.
  if (!file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 })

  const data = await readFile(file).catch(() => null)
  const small = data && (await resized(data, width, q.get('f') === 'jpg' ? 'jpeg' : 'webp'))
  if (!small) {
    const original = src.split('/').map(encodeURIComponent).join('/')
    return new Response(null, { status: 307, headers: { Location: original, 'Cache-Control': 'public, max-age=60' } })
  }
  return new Response(new Uint8Array(small.data), {
    headers: {
      'Content-Type': small.mime,
      'Content-Length': String(small.data.length),
      // As for /images/ itself: file names are not hashed, so a month and not for ever.
      'Cache-Control': 'public, max-age=2592000, stale-while-revalidate=86400',
    },
  })
}
