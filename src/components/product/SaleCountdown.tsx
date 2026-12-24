'use client'

import { useNow } from '@/hooks/use-now'
import { timeLeft, two } from '@/lib/countdown'
import { cn } from '@/lib/format'
import type { ProductDetails } from '@/types/commerce'

type Timer = ProductDetails['saleTimer']

function useTimeLeft(timer: Timer) {
  const now = useNow(!!timer?.on)
  return timer?.on && now !== null ? timeLeft(timer.endsAt, now) : null
}

/** On a product card: "Sale ends in 23:59:12". Gone by itself when the time is up. */
export function SaleCountdownBadge({ timer }: { timer: Timer }) {
  const t = useTimeLeft(timer)
  if (!t) return null
  return (
    <p role="timer" className="mt-1.5 inline-flex flex-wrap items-baseline gap-x-1.5 bg-burgundy px-2 py-1 text-[0.66rem] font-medium leading-tight text-ivory">
      <span>Sale ends in</span>
      <span className="font-mono tabular-nums">
        {t.days ? `${t.days}d ` : ''}
        {two(t.hours)}:{two(t.minutes)}:{two(t.seconds)}
      </span>
    </p>
  )
}

/** On the product page, under the price: the days, hours, minutes and seconds left. */
export default function SaleCountdown({ timer, className }: { timer: Timer; className?: string }) {
  const t = useTimeLeft(timer)
  if (!t) return null
  const parts = [
    ...(t.days ? [[String(t.days), t.days === 1 ? 'day' : 'days']] : []),
    [two(t.hours), 'hours'],
    [two(t.minutes), 'mins'],
    [two(t.seconds), 'secs'],
  ]
  return (
    <div role="timer" aria-label="Time left in the sale" className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-burgundy px-5 py-4 text-ivory', className)}>
      <p className="font-serif text-[1.35rem] leading-none">Sale ends in</p>
      <div className="flex gap-4">
        {parts.map(([n, unit]) => (
          <p key={unit} className="min-w-9 text-center">
            <span className="block font-mono text-[1.35rem] leading-none tabular-nums">{n}</span>
            <span className="mt-1.5 block text-[0.6rem] uppercase tracking-[0.12em] text-ivory/75">{unit}</span>
          </p>
        ))}
      </div>
    </div>
  )
}
