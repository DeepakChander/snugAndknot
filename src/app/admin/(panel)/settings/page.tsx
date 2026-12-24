import { SettingsAdmin } from '@/components/admin/SettingsAdmin'
import { getSettings } from '@/server/repo/settings'
import type { SettingsKey } from '@/types/commerce'
import { requireAdminPage } from '@/server/guards'
import { razorpayStatus } from '@/server/razorpay'
import { absoluteUrl } from '@/lib/site'
import { listProducts } from '@/server/repo/products'
import { listCollections } from '@/server/repo/collections'
import { currencies, productPriceIn } from '@/lib/currency'

export const metadata = { title: 'Settings' }

const KEYS: SettingsKey[] = ['store', 'commerce', 'announcement', 'reviews', 'homepage', 'images', 'seo', 'invoice', 'sizeGuide', 'delivery']

export default async function AdminSettings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdminPage()
  const [{ tab }, settings] = await Promise.all([searchParams, getSettings()])
  const active = KEYS.includes(tab as SettingsKey) ? (tab as SettingsKey) : 'store'
  const [activeProducts, allCollections] = await Promise.all([listProducts({ status: 'active' }), listCollections()])
  const collections = allCollections.map((c) => ({ handle: c.handle, title: c.title }))
  const missingPrices = Object.fromEntries(
    currencies(settings.commerce)
      .slice(1)
      .map((c) => [c.code, activeProducts.filter((p) => !productPriceIn(p, c)).length])
  )
  const payments = { ...razorpayStatus(), webhookUrl: absoluteUrl('/api/webhooks/razorpay'), missingPrices }
  const products = activeProducts.map((p) => ({ handle: p.handle, title: p.title }))
  return <SettingsAdmin key={active} settings={settings} tab={active} payments={payments} collections={collections} products={products} />
}
