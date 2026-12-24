'use client'

import { useEffect, useState } from 'react'
import { useCurrency, useSettings } from '@/components/providers/SettingsProvider'
import { Button } from '@/components/kit/Button'
import Overlay, { CloseButton } from '@/components/kit/Overlay'
import { TruckIcon } from '@/components/kit/icons'
import { useHydrated } from '@/hooks/use-hydrated'
import { useDeliveryStore } from '@/stores/delivery-store'
import { dayLabel, rangeLabel } from '@/lib/delivery'
import { cn } from '@/lib/format'
import type { DeliveryEstimate } from '@/types/commerce'

/** Shown while the admin has it on, to shoppers buying in rupees (PIN codes are India's). */
function useDeliveryShown() {
  const { delivery } = useSettings()
  const { currency } = useCurrency()
  return !!delivery?.enabled && currency.code === 'INR'
}

/** The remembered PIN code's dates (null until known), asked for once however many places show them. */
function useEstimate(shown: boolean): DeliveryEstimate | null {
  const hydrated = useHydrated()
  const estimate = useDeliveryStore((s) => s.estimate)
  const refresh = useDeliveryStore((s) => s.refresh)
  useEffect(() => {
    if (shown) refresh()
  }, [shown, refresh])
  return hydrated ? estimate : null
}

const working = (e: DeliveryEstimate) => `${e.minDays === e.maxDays ? e.minDays : `${e.minDays}–${e.maxDays}`} working day${e.maxDays === 1 ? '' : 's'}`

function PinForm({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const { busy, error, pin, check } = useDeliveryStore()
  const [typed, setTyped] = useState(pin)
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        if (await check(typed)) onDone?.()
      }}
    >
      <div className="flex">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value.replace(/[^\d ]/g, '').slice(0, 7))}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="Enter PIN code"
          aria-label="PIN code"
          aria-invalid={!!error || undefined}
          data-autofocus={autoFocus || undefined}
          className={cn('h-11 min-w-0 flex-1 border border-r-0 bg-transparent px-4 text-[0.95rem] outline-none placeholder:text-stone focus:border-ink/60', error ? 'border-error/70' : 'border-ink/20')}
        />
        <Button type="submit" loading={busy} className="h-11! shrink-0 px-6!">
          Check
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-error">
          {error}
        </p>
      ) : null}
    </form>
  )
}

function Result({ estimate: e, shipsFrom }: { estimate: DeliveryEstimate; shipsFrom?: string }) {
  return (
    <div role="status">
      {e.deliver ? (
        <>
          <p className="text-[0.95rem] font-medium">Get it by {rangeLabel(e.from, e.to)}</p>
          <p className="mt-1 text-xs text-stone">
            {working(e)} to {e.pin}
            {e.place ? `, ${e.place}` : ''}
            {shipsFrom ? `. Ships from ${shipsFrom}` : ''}. This is an estimate.
          </p>
        </>
      ) : (
        <p className="text-sm">
          Sorry, we do not deliver to {e.pin}
          {e.place ? `, ${e.place}` : ''} yet.
        </p>
      )}
    </div>
  )
}

/** On the product page, under Add to bag: a PIN code in, the delivery dates out. */
export default function DeliveryCheck({ className }: { className?: string }) {
  const shown = useDeliveryShown()
  const shipsFrom = useSettings().delivery?.shipsFrom
  const estimate = useEstimate(shown)
  const [changing, setChanging] = useState(false)
  if (!shown) return null
  return (
    <section data-money aria-labelledby="delivery-check-title" className={cn('border border-ink/12 p-4', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="delivery-check-title" className="flex items-center gap-2.5 text-sm font-medium">
          <TruckIcon size={18} /> Estimated delivery date
        </h2>
        {estimate && !changing ? (
          <button type="button" onClick={() => setChanging(true)} className="link-wipe text-xs text-stone hover:text-ink">
            Change PIN code
          </button>
        ) : null}
      </div>
      <div className="mt-3">{estimate && !changing ? <Result estimate={estimate} shipsFrom={shipsFrom} /> : <PinForm key={estimate?.pin ?? ''} onDone={() => setChanging(false)} />}</div>
    </section>
  )
}

/** On a product card: opens the PIN code box, then says when the piece would arrive. */
export function DeliveryCardButton({ title }: { title: string }) {
  const shown = useDeliveryShown()
  const estimate = useEstimate(shown)
  const setDialog = useDeliveryStore((s) => s.setDialog)
  if (!shown) return null
  const label = !estimate ? 'Estimated delivery date' : estimate.deliver ? `Delivery by ${dayLabel(estimate.to)}` : `No delivery to ${estimate.pin}`
  return (
    <button
      type="button"
      data-money
      onClick={() => setDialog(true)}
      aria-label={estimate ? `${label} for ${title}. Change PIN code` : `${label} of ${title}`}
      className="mt-1.5 flex items-center gap-1.5 text-left text-[0.72rem] leading-snug text-stone underline-offset-4 hover:text-ink hover:underline"
    >
      <TruckIcon size={14} className="shrink-0" />
      <span>{label}</span>
    </button>
  )
}

/** The PIN code box the cards open: one for the whole shop, as the dates are the same for every piece. */
export function DeliveryDialog() {
  const shown = useDeliveryShown()
  const shipsFrom = useSettings().delivery?.shipsFrom
  const { dialog, setDialog, estimate } = useDeliveryStore()
  if (!shown) return null
  return (
    <Overlay open={dialog} onClose={() => setDialog(false)} label="Estimated delivery date" side="center" wrapClassName="w-[min(92vw,28rem)]!" className="bg-ivory text-ink">
      <div className="p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[1.15rem] font-medium">Estimated delivery date</h2>
            <p className="mt-1 text-sm text-stone">Enter your PIN code to see when it reaches your home.</p>
          </div>
          <CloseButton onClick={() => setDialog(false)} className="shrink-0" />
        </div>
        <div className="mt-6">
          <PinForm autoFocus />
        </div>
        {estimate ? (
          <div className="mt-5 border-t border-ink/10 pt-5">
            <Result estimate={estimate} shipsFrom={shipsFrom} />
          </div>
        ) : null}
      </div>
    </Overlay>
  )
}
