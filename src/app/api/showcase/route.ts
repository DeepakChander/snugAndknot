import { timingSafeEqual } from 'node:crypto'
import { getSettings } from '@/server/repo/settings'
import { HttpError, ok, route } from '@/server/http'
import { getProducts } from '@/server/catalog'

export const dynamic = 'force-dynamic'

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/**
 * The private client showcase: with the secret from Admin → Settings → Home page → Client showcase
 * (and the showcase switched on), the sample reviews for the home page preview. Anything else is a
 * plain 404, so the link cannot be told apart from a page that does not exist.
 */
export const GET = route(async (req) => {
  const token = new URL(req.url).searchParams.get('token')?.trim() ?? ''
  const { showcase } = await getSettings()
  if (!showcase.enabled || !showcase.token || !token || !same(token, showcase.token)) throw new HttpError(404, 'Not found.')
  const day = 86_400_000
  // The admin's sample set (Admin → Settings → Home page → Client showcase), newest first. A piece
  // that no longer exists leaves the card without a piece line rather than with a broken link.
  const titles = new Map((await getProducts({})).map((p) => [p.handle, p.title]))
  const reviews = [...showcase.reviews]
    .sort((a, b) => a.daysAgo - b.daysAgo)
    .map(({ productHandle, daysAgo, ...r }) => {
      const productTitle = titles.get(productHandle) ?? ''
      return { ...r, productHandle: productTitle ? productHandle : '', productTitle, verified: false, source: 'site' as const, createdAt: new Date(Date.now() - daysAgo * day).toISOString() }
    })
  if (!reviews.length) throw new HttpError(404, 'Not found.')
  const average = Math.round((reviews.reduce((n, r) => n + r.rating, 0) / reviews.length) * 10) / 10
  return ok({ reviews, average, count: reviews.length }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
})
