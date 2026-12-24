import { z } from 'zod'
import { getStoreSettings } from '@/server/catalog'
import { HttpError, ok, parseBody, route } from '@/server/http'
import { findPin } from '@/server/pincodes'
import { cleanPin, deliveryDates, ruleFor } from '@/lib/delivery'
import type { DeliveryEstimate } from '@/types/commerce'

export const dynamic = 'force-dynamic'

/**
 * When a parcel would reach a PIN code. A POST, so shoppers' PIN codes are not left in web addresses
 * and logs; nothing is stored. It reads only the cached settings and the built-in PIN code list.
 */
export const POST = route(async (req) => {
  const { pin: typed } = await parseBody(req, z.object({ pin: z.string().max(20) }))
  const pin = cleanPin(typed)
  if (!pin) throw new HttpError(422, 'Enter a 6-digit PIN code.', { pin: 'Enter a 6-digit PIN code.' })
  const { delivery } = await getStoreSettings()
  if (!delivery.enabled) throw new HttpError(404, 'Delivery dates are not available right now.')
  const place = findPin(pin)
  if (!place) throw new HttpError(404, 'We could not find this PIN code. Please check it.', { pin: 'We could not find this PIN code. Please check it.' })
  const rule = ruleFor(pin, place.state, delivery)
  const where = [place.district, place.stateName].filter((v, i, all) => v && all.indexOf(v) === i).join(', ')
  const estimate: DeliveryEstimate = rule.deliver
    ? { pin, place: where, deliver: true, ...deliveryDates(rule, delivery, new Date()), minDays: delivery.packingDays + rule.minDays, maxDays: delivery.packingDays + rule.maxDays }
    : { pin, place: where, deliver: false, from: '', to: '', minDays: 0, maxDays: 0 }
  return ok({ estimate })
})
