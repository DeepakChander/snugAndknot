import { timingSafeEqual } from 'node:crypto'
import { getSettings } from '@/server/repo/settings'
import { HttpError, ok, route } from '@/server/http'
import { getProducts } from '@/server/catalog'
import { sampleReviews } from '@/server/showcase'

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
  const { reviews, average, count } = sampleReviews(showcase, await getProducts({}))
  if (!reviews.length) throw new HttpError(404, 'Not found.')
  return ok({ reviews, average, count }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
})
