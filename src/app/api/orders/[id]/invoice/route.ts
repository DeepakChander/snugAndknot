import { getInvoice } from '@/server/repo/orders'
import { currentUser } from '@/server/auth'
import { HttpError, route } from '@/server/http'
import { renderInvoicePdf } from '@/server/invoice-pdf'
import { invoiceFileName } from '@/lib/invoice'

type Ctx = { params: Promise<{ id: string }> }

export const dynamic = 'force-dynamic'

/** The order's GST invoice as a PDF, for the customer who placed it or the admin. */
export const GET = route<Ctx>(async (req, { params }) => {
  const { id } = await params
  const user = await currentUser()
  if (!user) throw new HttpError(401, 'Please sign in to download this invoice.')
  const found = await getInvoice(id)
  if (!found || (found.userId !== user.id && user.role !== 'admin')) throw new HttpError(404, 'No invoice for this order yet.')
  const pdf = await renderInvoicePdf(found.invoice, { cancelled: found.cancelled })
  // ?view opens it in the browser; otherwise it downloads.
  const inline = new URL(req.url).searchParams.has('view')
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${invoiceFileName(found.invoice.number)}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
})
