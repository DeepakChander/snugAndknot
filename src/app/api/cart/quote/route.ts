import { couponOffers } from '@/server/repo/coupons'
import { quoteCart } from '@/server/repo/orders'
import { getSettings } from '@/server/repo/settings'
import { clientIp, ok, parseBody, route } from '@/server/http'
import { rateLimit } from '@/server/rate-limit'
import { quoteSchema } from '@/server/validation'
import { baseCurrency, findCurrency } from '@/lib/currency'

export const POST = route(async (req) => {
  const input = await parseBody(req, quoteSchema)
  await rateLimit('quote', clientIp(req))
  const settings = await getSettings()
  const quote = await quoteCart(input.lines, {
    couponCode: input.couponCode,
    shippingMethod: input.shippingMethod,
    commerce: settings.commerce,
    currency: input.currency,
    invoice: settings.invoice,
    country: input.country,
  })
  // One code per order, so there is nothing to suggest once one applies.
  const offers = quote.coupon ? [] : await couponOffers(quote.subtotal, findCurrency(settings.commerce, quote.currency) ?? baseCurrency(settings.commerce))
  return ok({ quote: { ...quote, offers } })
})
