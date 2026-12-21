/**
 * Where next/image gets each size of a picture (next.config.ts → images.loaderFile). The shop resizes
 * its own pictures (src/server/images.ts) rather than use Vercel's image optimiser: that has a monthly
 * allowance, and once it is used up every picture not already resized comes back as a 402 and shows
 * as broken.
 */

/** The widths on offer. Few on purpose: each is a separate resize and a separate cache entry. */
export const DEVICE_WIDTHS = [640, 828, 1200, 1920, 2560]
export const IMAGE_WIDTHS = [96, 160, 256, 384]
export const WIDTHS = [...IMAGE_WIDTHS, ...DEVICE_WIDTHS]

/**
 * A Cloudinary image address as an upload returns it (…/image/upload/v<version>/<name>), split where a
 * resize goes: before the version. Addresses that already carry their own resizing are left alone.
 */
export const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/image\/upload\/)(v\d+\/[^?#\s]+)$/

/** A Cloudinary upload as a share card (WhatsApp and others skip WebP and very large files): a JPEG about 1200 wide. */
export function cloudinaryShareCard(src: string): string | null {
  const cloud = CLOUDINARY_UPLOAD.exec(src)
  return cloud ? `${cloud[1]}c_limit,w_1200,f_jpg,q_auto/${cloud[2]}` : null
}

/** The smallest width on offer that is at least `width`. */
export const snapWidth = (width: number) => WIDTHS.find((w) => w >= width) ?? WIDTHS[WIDTHS.length - 1]

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  const w = snapWidth(width)
  if (/^\/api\/media\/img_[a-f0-9]{20}$/.test(src)) return `${src}?w=${w}`
  if (/^\/images\/[^?#]+\.(jpe?g|png|webp|avif)$/i.test(src)) return `/api/picture?src=${encodeURIComponent(src)}&w=${w}`
  // Uploads on Cloudinary: resized there, never wider than the original, in the best format the browser takes.
  const cloud = CLOUDINARY_UPLOAD.exec(src)
  if (cloud) return `${cloud[1]}c_limit,w_${w},f_auto,q_auto/${cloud[2]}`
  // The two outside photo hosts resize their own pictures.
  if (src.startsWith('https://images.unsplash.com/')) return withParams(src, { w, q: 75, auto: 'format', fit: 'max' })
  if (src.startsWith('https://images.pexels.com/')) return withParams(src, { w, auto: 'compress', cs: 'tinysrgb' })
  return src
}

function withParams(src: string, params: Record<string, string | number>): string {
  const url = new URL(src)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))
  // A fixed height would crop or stretch the picture at another width.
  url.searchParams.delete('h')
  return url.toString()
}
