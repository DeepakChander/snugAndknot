import { WIDTHS } from '@/lib/image-loader'

/** Resizing for the shop's own pictures. Every function gives null when it cannot help: send the original. */

type Picture = { data: Buffer; mime: string }

/** Photos larger than this on either side gain nothing on any screen the shop is shown on. */
const UPLOAD_MAX_SIDE = 2560
/** Refuse to decode anything bigger: a small file can unpack to a huge picture and exhaust memory. */
const MAX_PIXELS = 80_000_000

/** Loaded on first use, so a missing native library costs the resizing and not the whole route. */
const load = async () => (await import('sharp')).default

/** A width the site actually asks for, or null: anything else would let anyone fill the cache. */
export function askedWidth(raw: string | null): number | null {
  const w = Number(raw)
  return raw && WIDTHS.includes(w) ? w : null
}

/** The picture at most `width` wide. WebP, which every current browser shows; JPEG for link previews. */
export async function resized(data: Buffer, width: number, as: 'webp' | 'jpeg' = 'webp'): Promise<Picture | null> {
  try {
    const sharp = await load()
    const img = sharp(data, { limitInputPixels: MAX_PIXELS })
    // Resizing an animation would keep only its first frame.
    if (((await img.metadata()).pages ?? 1) > 1) return null
    const small = img.rotate().resize({ width, withoutEnlargement: true })
    return as === 'jpeg'
      ? { data: await small.flatten({ background: '#ffffff' }).jpeg({ quality: 80, mozjpeg: true }).toBuffer(), mime: 'image/jpeg' }
      : { data: await small.webp({ quality: 78 }).toBuffer(), mime: 'image/webp' }
  } catch (err) {
    console.error('[images] could not resize, sending the original', err)
    return null
  }
}

/**
 * A new upload made smaller before it is stored: at most 2560px a side, and a PNG photograph becomes
 * a JPEG (a tenth of the size). A PNG with see-through parts stays a PNG. This also drops the
 * camera's hidden details, such as where the photo was taken. Null when the file is best left alone.
 */
export async function shrunkUpload(data: Buffer): Promise<Picture | null> {
  try {
    const sharp = await load()
    const img = sharp(data, { limitInputPixels: MAX_PIXELS })
    const meta = await img.metadata()
    if ((meta.pages ?? 1) > 1 || meta.format === 'gif') return null
    const clear = meta.hasAlpha && !(await sharp(data, { limitInputPixels: MAX_PIXELS }).stats()).isOpaque
    const fitted = img.rotate().resize({ width: UPLOAD_MAX_SIDE, height: UPLOAD_MAX_SIDE, fit: 'inside', withoutEnlargement: true })
    const out: Picture =
      meta.format === 'png' && clear
        ? { data: await fitted.png({ compressionLevel: 9 }).toBuffer(), mime: 'image/png' }
        : meta.format === 'webp' || clear
          ? { data: await fitted.webp({ quality: 88 }).toBuffer(), mime: 'image/webp' }
          : { data: await fitted.flatten({ background: '#ffffff' }).jpeg({ quality: 88, mozjpeg: true }).toBuffer(), mime: 'image/jpeg' }
    return out.data.length < data.length ? out : null
  } catch (err) {
    console.error('[images] could not shrink an upload, keeping the original', err)
    return null
  }
}
