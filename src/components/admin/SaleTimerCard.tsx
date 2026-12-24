'use client'

import { useHydrated } from '@/hooks/use-hydrated'
import { useNow } from '@/hooks/use-now'
import { timeLeft, two } from '@/lib/countdown'
import { Btn, Card, Input, Toggle } from './ui'

const QUICK = [
  { label: '24 hours', hours: 24 },
  { label: '48 hours', hours: 48 },
  { label: '3 days', hours: 72 },
  { label: '7 days', hours: 168 },
]

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString()

/** An ISO time as the owner's own clock shows it, for a date and time field. */
function toLocalInput(iso: string): string {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  return new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

/** Product → Sale countdown: a switch and an end time. The storefront counts down to it, then removes it. */
export default function SaleTimerCard({ value, onChange, error, onSale }: { value: { on: boolean; endsAt: string }; onChange: (v: { on: boolean; endsAt: string }) => void; error?: string; onSale: boolean }) {
  // Times are shown on the owner's clock, which the server does not know.
  const hydrated = useHydrated()
  const now = useNow(value.on)
  const left = now === null ? null : timeLeft(value.endsAt, now)
  return (
    <Card title="Sale countdown">
      <div className="space-y-4">
        <Toggle checked={value.on} onChange={(on) => onChange({ ...value, on })} label="Show “Sale ends in” on this product" description="A live countdown on the product page and on its card everywhere in the shop, Bestsellers included." />
        {value.on ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-stone">Ends in</span>
              {QUICK.map((q) => (
                <Btn key={q.label} size="sm" variant="outline" onClick={() => onChange({ on: true, endsAt: hoursFromNow(q.hours) })}>
                  {q.label}
                </Btn>
              ))}
            </div>
            <Input
              label="Sale ends on"
              type="datetime-local"
              value={hydrated ? toLocalInput(value.endsAt) : ''}
              error={error}
              onChange={(e) => {
                const t = Date.parse(e.target.value)
                onChange({ ...value, endsAt: Number.isNaN(t) ? '' : new Date(t).toISOString() })
              }}
              wrapClassName="max-w-xs"
            />
            <p role="status" className="text-sm">
              {left ? (
                <>
                  Shoppers see: <strong className="font-medium">Sale ends in {left.days ? `${left.days}d ` : ''}{two(left.hours)}:{two(left.minutes)}:{two(left.seconds)}</strong>
                </>
              ) : value.endsAt && now !== null ? (
                <span className="text-error">This time has passed, so the countdown is not shown. Choose a new time.</span>
              ) : (
                <span className="text-stone">Choose when the sale ends.</span>
              )}
            </p>
            {onSale ? null : <p className="text-xs text-stone">Tip: set a compare-at price above so shoppers also see the old price crossed out.</p>}
          </>
        ) : null}
        <p className="text-xs text-stone">When the time is up the countdown goes away by itself. The price does not change on its own: set the normal price again under Pricing.</p>
      </div>
    </Card>
  )
}
