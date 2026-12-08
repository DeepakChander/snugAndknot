import type { ProductImage } from '@/types/commerce'

/**
 * The photos to show for the chosen colour: that colour's own photos first, then the photos meant for
 * every colour (no colour, or a colour the piece is not sold in). With no colour chosen, or nothing to
 * show for it, every photo.
 */
export function photosForColor(images: ProductImage[], color: string | null, colors: string[]): ProductImage[] {
  if (!color) return images
  const known = new Set(colors)
  const list = [...images.filter((i) => i.color === color), ...images.filter((i) => !i.color || !known.has(i.color))]
  return list.length ? list : images
}
