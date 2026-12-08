import { z } from 'zod'
import { CheckoutError, getOrderAdmin, issueInvoiceNow } from '@/server/repo/orders'
import { HttpError, ok, parseBody, requireAdmin, route } from '@/server/http'
import { invoiceToCustomer } from '@/server/notify-events'

type Ctx = { params: Promise<{ id: string }> }

export const dynamic = 'force-dynamic'

const body = z.object({ action: z.enum(['issue', 'resend']) })

/**
 * issue: gives a confirmed order that has no invoice its invoice (an order confirmed before invoices
 * were switched on) and emails it to the customer. resend: emails the invoice to the customer again.
 */
export const POST = route<Ctx>(async (req, { params }) => {
  await requireAdmin()
  const { action } = await parseBody(req, body)
  const { id } = await params
  const before = await getOrderAdmin(id)
  if (!before) throw new HttpError(404, 'Order not found.')
  if (action === 'resend') {
    if (!before.invoiceNumber) throw new HttpError(409, 'This order has no invoice yet.')
    await invoiceToCustomer(before)
    return ok({ order: before })
  }
  try {
    await issueInvoiceNow(id)
  } catch (err) {
    if (err instanceof CheckoutError) throw new HttpError(err.status, err.message)
    throw err
  }
  const after = await getOrderAdmin(id)
  if (after && !before.invoiceNumber && after.invoiceNumber) await invoiceToCustomer(after)
  return ok({ order: after })
})
