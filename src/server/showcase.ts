import type { Product, ShowcaseSettings } from '@/types/commerce'

const DAY = 86_400_000

/**
 * The admin's sample reviews (Admin → Settings → Home page → Client showcase) as the home page's
 * review cards, newest first, with their average. A piece that no longer exists leaves the card
 * without a piece line rather than with a broken link. Never stored as reviews.
 */
export function sampleReviews(showcase: ShowcaseSettings, products: Pick<Product, 'handle' | 'title'>[]) {
  const titles = new Map(products.map((p) => [p.handle, p.title]))
  const reviews = [...showcase.reviews]
    .sort((a, b) => a.daysAgo - b.daysAgo)
    .map(({ productHandle, daysAgo, ...r }) => {
      const productTitle = titles.get(productHandle) ?? ''
      return { ...r, productHandle: productTitle ? productHandle : '', productTitle, verified: false, source: 'site' as const, createdAt: new Date(Date.now() - daysAgo * DAY).toISOString() }
    })
  const average = reviews.length ? Math.round((reviews.reduce((n, r) => n + r.rating, 0) / reviews.length) * 10) / 10 : 0
  return { reviews, average, count: reviews.length }
}
