'use client'

import Image from 'next/image'
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useCartStore } from '@/stores/cart-store'
import { useMoney, useSettings, useCurrency } from '@/components/providers/SettingsProvider'
import { FreeShippingMeter } from '@/components/chrome/CartDrawer'
import { XIcon } from '@/components/kit/icons'
import { cn } from '@/lib/format'
import type { Quote } from '@/types/commerce'

export function CouponForm({ quote, loading }: { quote: Quote | null; loading: boolean }) {
  const money = useMoney(quote?.currency)
  const couponCode = useCartStore((s) => s.couponCode)
  const setCouponCode = useCartStore((s) => s.setCouponCode)
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(!!couponCode)
  const apply = () => {
    if (value.trim()) setCouponCode(value)
  }

  if (couponCode && quote?.coupon) {
    return (
      <div className="flex items-center justify-between border border-dashed border-ink/30 bg-bone px-4 py-3 text-sm">
        <span>
          <span className="font-mono tracking-[0.1em]">{quote.coupon.code}</span>
          <span className="ml-2 text-stone">{quote.coupon.description}</span>
        </span>
        <button type="button" onClick={() => setCouponCode(null)} className="p-1.5 hover:bg-ink/10" aria-label="Remove code">
          <XIcon size={12} />
        </button>
      </div>
    )
  }

  return (
    <div>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="link-wipe text-sm">
          Have a code?
        </button>
      ) : (
        // Not a <form>: at checkout this sits inside the order form, and browsers drop the submit event
        // of a nested form, so applying a code would only reload the page.
        <div className="flex gap-2">
          <label htmlFor="coupon" className="sr-only">
            Discount code
          </label>
          <input
            id="coupon"
            value={value}
            onChange={(e) => setValue(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              // Enter applies the code; it must never place the order.
              e.preventDefault()
              apply()
            }}
            placeholder="Discount code"
            autoComplete="off"
            className="min-w-0 flex-1 border border-ink/15 bg-transparent px-4 py-2.5 font-mono text-sm uppercase tracking-[0.08em] outline-none focus:border-ink/60"
          />
          <button type="button" onClick={apply} className="shrink-0 bg-ink px-5 text-[0.72rem] font-medium uppercase tracking-[0.12em] text-ivory hover:bg-smoke">
            Apply
          </button>
        </div>
      )}
      <AnimatePresence>
        {couponCode && quote?.couponError && !loading ? (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mt-2 flex items-center justify-between gap-2 text-xs text-error">
            <span>
              <span className="font-mono">{couponCode}</span>: {quote.couponError}
            </span>
            <button type="button" onClick={() => setCouponCode(null)} className="underline">
              Clear
            </button>
          </motion.p>
        ) : null}
      </AnimatePresence>
      {quote?.offers?.length ? (
        <div className="mt-5">
          <h3 className="text-xs text-stone">Available codes</h3>
          <ul className="mt-2 space-y-2">
            {quote.offers.map((o) => {
              const locked = o.spendMore > 0
              return (
                <li key={o.code} className="flex items-center justify-between gap-3 border border-dashed border-ink/20 px-4 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="break-all font-mono tracking-[0.1em]">{o.code}</p>
                    <p className="text-stone">{o.description || `${o.type === 'percentage' ? `${o.value}%` : money(o.value)} off`}</p>
                    <p className={cn('text-xs', locked ? 'text-stone' : 'text-success')}>{locked ? `Spend ${money(o.spendMore)} more to use it` : `You save ${money(o.saving)}`}</p>
                  </div>
                  {locked ? null : (
                    <button
                      type="button"
                      onClick={() => setCouponCode(o.code)}
                      disabled={loading}
                      aria-label={`Apply ${o.code}`}
                      className="shrink-0 border border-ink px-4 py-2 text-[0.72rem] font-medium uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-ivory disabled:opacity-50"
                    >
                      Apply
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export default function OrderSummary({ quote, loading, compact = false, children }: { quote: Quote | null; loading: boolean; compact?: boolean; children?: React.ReactNode }) {
  const money = useMoney(quote?.currency)
  const { currency: cur } = useCurrency()
  const { commerce } = useSettings()
  const lines = quote?.lines ?? []
  return (
    <div className="bg-bone/70 p-6 md:p-8">
      <h2 className="text-[1.25rem] font-medium">Summary</h2>
      {!compact && lines.length ? (
        <ul className="mt-6 space-y-4 border-b border-ink/10 pb-6">
          {lines.map((l) => (
            <li key={l.id} className="flex items-center gap-4">
              <span className="relative h-20 w-16 shrink-0 overflow-hidden bg-parchment">
                {l.image ? <Image src={l.image} alt="" fill sizes="64px" className="object-cover" /> : null}
                <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-bl-lg bg-ink px-1 font-mono text-[10px] text-ivory">{l.quantity}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{l.title}</span>
                <span className="text-xs text-stone">{[l.size, l.color].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="font-mono text-sm tabular-nums">{money(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-6">
        <CouponForm quote={quote} loading={loading} />
      </div>
      <dl className={cn('mt-6 space-y-3 text-sm transition-opacity', loading && 'opacity-50')}>
        <div className="flex justify-between">
          <dt className="text-stone">Subtotal</dt>
          <dd className="font-mono tabular-nums">{money(quote?.subtotal ?? 0)}</dd>
        </div>
        {quote?.discount ? (
          <div className="flex justify-between text-burgundy">
            <dt>Discount</dt>
            <dd className="font-mono tabular-nums">−{money(quote.discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-stone">Shipping</dt>
          <dd className="font-mono tabular-nums">{quote ? (quote.shipping ? money(quote.shipping) : 'Free') : '—'}</dd>
        </div>
        {commerce.taxRate > 0 ? (
          <div className="flex justify-between">
            <dt className="text-stone">Tax ({commerce.taxRate}%)</dt>
            <dd className="font-mono tabular-nums">{money(quote?.tax ?? 0)}</dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between border-t border-ink/10 pt-4">
          <dt className="text-base">Total</dt>
          <dd className="font-mono text-2xl tabular-nums">{money(quote?.total ?? 0)}</dd>
        </div>
        {quote?.gst ? <GstLine gst={quote.gst} money={money} /> : null}
      </dl>
      {quote ? (
        <div className="mt-6">
          <FreeShippingMeter remaining={quote.freeShippingRemaining} threshold={cur.freeShippingThreshold} />
        </div>
      ) : null}
      {children ? <div className="mt-8">{children}</div> : null}
    </div>
  )
}

/** The GST inside the total ("Includes GST 5%"), or that none is charged on an export. */
function GstLine({ gst, money }: { gst: NonNullable<Quote['gst']>; money: (n: number) => string }) {
  if (gst.mode === 'export-lut') {
    return (
      <div className="space-y-1 text-xs text-stone">
        <div className="flex justify-between">
          <dt>Indian GST</dt>
          <dd>Not charged on exports</dd>
        </div>
        <p>Your country may charge import duty or tax, collected on delivery.</p>
      </div>
    )
  }
  const rates = gst.rates.map((r) => `${r.rate}%`).join(' + ')
  return (
    <div className="space-y-1 text-xs text-stone">
      <div className="flex justify-between">
        <dt>Includes GST{rates ? ` (${rates})` : ''}</dt>
        <dd className="font-mono tabular-nums">{money(gst.tax)}</dd>
      </div>
      {gst.mode === 'export-igst' ? <p>Your country may charge import duty or tax, collected on delivery.</p> : null}
    </div>
  )
}
