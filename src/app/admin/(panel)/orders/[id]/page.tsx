import { notFound } from 'next/navigation'
import { OrderDetailAdmin } from '@/components/admin/OrdersAdmin'
import { getOrderAdmin, invoiceProblem } from '@/server/repo/orders'
import { getSettings } from '@/server/repo/settings'
import { requireAdminPage } from '@/server/guards'

export const metadata = { title: 'Order' }

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage()
  const [order, settings] = await Promise.all([getOrderAdmin((await params).id), getSettings()])
  if (!order) notFound()
  return <OrderDetailAdmin key={order.status + order.paymentStatus + (order.trackingNumber ?? '') + (order.invoiceNumber ?? '')} order={order} invoiceNote={invoiceProblem(order, settings.invoice)} />
}
