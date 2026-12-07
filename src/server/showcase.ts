import type { Product, ShowcaseSettings } from '@/types/commerce'

const DAY = 86_400_000

/**
 * The admin's reviews (Admin → Settings → Home page → Customer reviews) as the home page's review
 * cards, newest first, with their average. With `onlyReal` (the live site) only the ones marked as a
 * real customer's words; the private preview link shows them all. A piece that no longer exists
 * leaves the card without a piece line rather than with a broken link. Never stored as reviews.
 */
export function sampleReviews(showcase: ShowcaseSettings, products: Pick<Product, 'handle' | 'title'>[], { onlyReal = false }: { onlyReal?: boolean } = {}) {
  const titles = new Map(products.map((p) => [p.handle, p.title]))
  const reviews = showcase.reviews
    .filter((r) => !onlyReal || r.real === true)
    .sort((a, b) => a.daysAgo - b.daysAgo)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    .map(({ productHandle, daysAgo, real, ...r }) => {
      const productTitle = titles.get(productHandle) ?? ''
      return { ...r, productHandle: productTitle ? productHandle : '', productTitle, verified: false, source: 'site' as const, createdAt: new Date(Date.now() - daysAgo * DAY).toISOString() }
    })
  const average = reviews.length ? Math.round((reviews.reduce((n, r) => n + r.rating, 0) / reviews.length) * 10) / 10 : 0
  return { reviews, average, count: reviews.length }
}
