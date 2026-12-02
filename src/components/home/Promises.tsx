'use client'

import { useMoney, useSettings, useCurrency } from '@/components/providers/SettingsProvider'
import { PackageIcon, ReturnIcon, ShieldIcon, TruckIcon } from '@/components/kit/icons'
import { returnWindowLabel } from '@/lib/policy'

/**
 * Service promises in one thin line right under the hero, so shipping, returns and payment are
 * known before the first piece is seen (a row that scrolls sideways on a phone). Every figure
 * comes from the store settings, so they stay true; the details are on Shipping & returns.
 */
export default function Promises() {
  const { commerce } = useSettings()
  const money = useMoney()
  const { currency: cur } = useCurrency()
  const items = [
    { Icon: TruckIcon, title: cur.freeShippingThreshold > 0 ? `Free shipping over ${money(cur.freeShippingThreshold)}` : 'Shipping at cost', money: true },
    { Icon: ReturnIcon, title: `${returnWindowLabel(commerce.returnWindowDays)} returns` },
    { Icon: PackageIcon, title: commerce.deliveryEstimate?.trim() ? `Delivery in ${commerce.deliveryEstimate.trim()}` : 'Tracked delivery' },
    {
      Icon: ShieldIcon,
      title: commerce.onlinePaymentsEnabled ? (commerce.codEnabled ? 'Pay online or cash on delivery' : 'Secure online payment') : commerce.codEnabled ? 'Cash on delivery' : 'Track every order',
    },
  ]
  return (
    <section className="border-b border-ink/10 bg-bone text-ink" aria-label="Our promises">
      <ul className="no-scrollbar container-wide flex gap-8 overflow-x-auto py-3.5 md:justify-between md:gap-6">
        {items.map(({ Icon, title, money: hasMoney }) => (
          <li key={title} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[0.8rem] font-medium" data-money={hasMoney ? '' : undefined}>
            <Icon size={18} className="shrink-0" />
            {title}
          </li>
        ))}
      </ul>
    </section>
  )
}
