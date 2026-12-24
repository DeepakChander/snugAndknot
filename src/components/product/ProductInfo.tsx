'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useCartStore } from '@/stores/cart-store'
import { useUIStore } from '@/stores/ui-store'
import { useRecentlyViewedStore } from '@/stores/recently-viewed-store'
import { useMoney, useSettings, useCurrency, useProductPrice, useVariantPrice } from '@/components/providers/SettingsProvider'
import { Button } from '@/components/kit/Button'
import { Field } from '@/components/kit/Field'
import { Stars } from '@/components/kit/Stars'
import Price from '@/components/kit/Price'
import { AccordionItem } from '@/components/kit/Accordion'
import Overlay, { CloseButton } from '@/components/kit/Overlay'
import { WishlistButton } from '@/components/store/ProductCard'
import { QtyStepper } from '@/components/chrome/CartDrawer'
import { PackageIcon, ReturnIcon, RulerIcon, ShieldIcon, TruckIcon } from '@/components/kit/icons'
import SizeGuideTable from './SizeGuideTable'
import DeliveryCheck from './DeliveryCheck'
import SaleCountdown from './SaleCountdown'
import { useProductColor } from './ProductColor'
import { photosForColor } from '@/lib/product-photos'
import { api, ApiError } from '@/lib/api'
import { cn, discountPercent } from '@/lib/format'
import type { ColorSibling, Product, RatingSummary } from '@/types/commerce'
import { returnWindowLabel, returnWindowSpan } from '@/lib/policy'

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'One Size']

export default function ProductInfo({ product, summary, siblings = [] }: { product: Product; summary: RatingSummary; siblings?: ColorSibling[] }) {
  const money = useMoney()
  const { currency: cur } = useCurrency()
  const productPriceOf = useProductPrice()
  const variantPriceOf = useVariantPrice()
  const { commerce, gstRegistered } = useSettings()
  const addItem = useCartStore((s) => s.addItem)
  const openCart = useCartStore((s) => s.openCart)
  const addToast = useUIStore((s) => s.addToast)
  const remember = useRecentlyViewedStore((s) => s.addHandle)

  const colors = useMemo(() => Array.from(new Set(product.variants.map((v) => v.color).filter(Boolean))) as string[], [product.variants])
  // Shared with the photos when the page provides it, so choosing a colour shows that colour's photos.
  const shared = useProductColor()
  const [ownColor, setOwnColor] = useState<string | null>(colors[0] ?? null)
  const color = shared ? shared.color : ownColor
  const setColor = shared ? shared.setColor : setOwnColor
  const sizes = useMemo(
    () =>
      product.variants
        .filter((v) => !color || v.color === color)
        .sort((a, b) => SIZE_ORDER.indexOf(a.size ?? '') - SIZE_ORDER.indexOf(b.size ?? '') || a.position - b.position),
    [product.variants, color]
  )
  const [variantId, setVariantId] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [guide, setGuide] = useState(false)
  const [sizeError, setSizeError] = useState(false)

  // Single-variant products are always "selected".
  useEffect(() => {
    if (sizes.length === 1) setVariantId(sizes[0].id)
  }, [sizes])
  useEffect(() => remember(product.handle), [product.handle, remember])

  const variant = product.variants.find((v) => v.id === variantId) ?? null
  // In the shopper's currency. Null: this piece has no price in it yet and cannot be bought in it.
  const priced = variant ? variantPriceOf(product, variant) : productPriceOf(product)
  const price = priced?.price ?? 0
  const compareAt = priced?.compareAtPrice ?? null
  const allSoldOut = product.variants.every((v) => !v.available)
  const low = variant && variant.available && variant.inventory <= 5
  const swatch = (name: string) => product.colors.find((c) => c.name === name)?.hex ?? '#bfa88e'

  function add() {
    if (!variant) {
      setSizeError(true)
      return
    }
    if (!variant.available || !priced) return
    addItem({
      productId: product.id,
      variantId: variant.id,
      handle: product.handle,
      title: product.title,
      image: photosForColor(product.images, variant.color, colors)[0]?.src ?? '',
      price: priced.price,
      size: variant.size,
      color: variant.color,
      quantity: Math.min(qty, variant.inventory),
    })
    openCart()
  }

  return (
    <div className="flex flex-col">
      <nav aria-label="Breadcrumb" className="text-eyebrow text-stone">
        <Link href="/shop" className="link-wipe">
          Shop
        </Link>{' '}
        /{' '}
        <Link href={product.gender === 'unisex' ? '/shop' : `/shop/${product.gender}`} className="link-wipe capitalize">
          {product.gender}
        </Link>{' '}
        / <span className="text-ink">{product.productType}</span>
      </nav>

      <h1 className="mt-4 text-[clamp(1.5rem,2.2vw,2.05rem)] font-normal leading-tight tracking-[-0.01em]">{product.title}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {priced ? (
          <Price price={price} compareAt={compareAt} showSaving className="text-[1.05rem] font-medium" />
        ) : (
          <span data-money className="font-mono text-sm text-stone">
            Not available in {cur.code} yet
          </span>
        )}
        {summary.count > 0 ? (
          <a href="#reviews" className="flex items-center gap-2 text-sm text-stone hover:text-ink">
            <Stars value={summary.average} size={14} />
            <span>
              {summary.average.toFixed(1)} · {summary.count} review{summary.count === 1 ? '' : 's'}
            </span>
          </a>
        ) : (
          <a href="#reviews" className="link-wipe text-sm text-stone">
            Be the first to review
          </a>
        )}
      </div>
      {priced && discountPercent(price, compareAt) > 0 ? (
        <p data-money className="mt-2 text-xs text-burgundy">
          You save {money((compareAt ?? price) - price)}
        </p>
      ) : null}
      {priced && gstRegistered ? (
        <p data-money className="mt-1 text-xs text-stone">
          {cur.code === 'INR' ? 'Inclusive of all taxes (GST)' : 'Import duty or taxes of your country, if any, are paid on delivery'}
        </p>
      ) : null}

      {allSoldOut ? null : <SaleCountdown timer={product.details.saleTimer} className="mt-5" />}

      <p className="mt-6 max-w-prose text-[0.95rem] leading-relaxed text-stone">{product.description.split('. ').slice(0, 2).join('. ')}.</p>

      {/* Colour: this piece's colours (one per variant colour, or its own colour), then the same style
          in other colours (pieces in its colour group), each a link to that piece. */}
      {colors.length || siblings.length || product.colors[0] ? (
        <fieldset className="mt-8">
          <legend className="text-eyebrow text-stone">
            Colour — <span className="text-ink capitalize">{color ?? product.colors[0]?.name}</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {colors.length ? (
              colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={c === color}
                  aria-label={c}
                  title={c}
                  onClick={() => {
                    setColor(c)
                    setVariantId(null)
                  }}
                  className={cn('h-9 w-9 rounded-full ring-1 ring-ink/15 ring-offset-2 ring-offset-ivory transition-all', c === color && 'ring-2 ring-ink')}
                  style={{ background: swatch(c) }}
                />
              ))
            ) : product.colors[0] ? (
              <span aria-current="true" title={product.colors[0].name} className="h-9 w-9 rounded-full ring-2 ring-ink ring-offset-2 ring-offset-ivory" style={{ background: product.colors[0].hex }} />
            ) : null}
            {siblings.map((sib) => (
              <Link
                key={sib.handle}
                href={`/product/${sib.handle}`}
                aria-label={`${sib.color.name}${sib.available ? '' : ' (sold out)'}: ${sib.title}`}
                title={sib.color.name}
                className={cn('relative h-9 w-9 rounded-full ring-1 ring-ink/15 ring-offset-2 ring-offset-ivory transition-all hover:ring-ink/50', !sib.available && 'opacity-50')}
                style={{ background: sib.color.hex }}
              >
                {!sib.available ? <span aria-hidden className="absolute left-1/2 top-1/2 h-px w-[130%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-ink/60" /> : null}
              </Link>
            ))}
          </div>
        </fieldset>
      ) : null}

      {/* Size */}
      <fieldset className="mt-7">
        <div className="flex items-center justify-between">
          <legend className="text-eyebrow text-stone">
            Size{variant?.size ? <> — <span className="text-ink">{variant.size}</span></> : null}
          </legend>
          <button type="button" onClick={() => setGuide(true)} className="flex items-center gap-1.5 text-xs text-stone hover:text-ink">
            <RulerIcon size={16} /> <span className="link-wipe">Size guide</span>
          </button>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {sizes.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={v.id === variantId}
              onClick={() => {
                setVariantId(v.id)
                setSizeError(false)
                setQty(1)
              }}
              className={cn(
                'relative h-11 border text-sm transition-colors duration-200',
                v.id === variantId ? 'border-ink bg-ink text-ivory' : 'border-ink/15 hover:border-ink/50',
                !v.available && 'text-stone/60'
              )}
              aria-label={`Size ${v.size}${v.available ? '' : ' — sold out'}`}
            >
              {v.size}
              {!v.available ? <span className="absolute inset-x-2 top-1/2 h-px -rotate-12 bg-current" aria-hidden /> : null}
            </button>
          ))}
        </div>
        <AnimatePresence>
          {sizeError ? (
            <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mt-2 text-sm text-error">
              Choose a size to continue.
            </motion.p>
          ) : null}
        </AnimatePresence>
        {low ? <p className="mt-3 text-sm text-burgundy">Only {variant.inventory} left in {variant.size}.</p> : null}
      </fieldset>

      {/* Buy */}
      {variant && !variant.available ? (
        <StockAlertForm productId={product.id} variantId={variant.id} label={`${product.title} — ${variant.size}`} onDone={() => addToast(`We will let you know when ${product.title} is back.`)} />
      ) : allSoldOut ? (
        <StockAlertForm productId={product.id} variantId={null} label={product.title} onDone={() => addToast(`We will let you know when ${product.title} is back.`)} />
      ) : (
        <div className="mt-8 flex items-center gap-3">
          {variant ? <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(n, variant.inventory, 10)))} max={Math.min(variant.inventory, 10)} label={product.title} /> : null}
          <Button size="lg" block onClick={add} className="flex-1" disabled={!priced}>
            {!priced ? `Not sold in ${cur.code} yet` : variant ? <span data-money>{`Add to bag — ${money(price * qty)}`}</span> : 'Add to bag'}
          </Button>
          <WishlistButton handle={product.handle} title={product.title} className="h-[3.25rem] w-[3.25rem] shrink-0 border border-ink/15" />
        </div>
      )}

      {allSoldOut ? null : <DeliveryCheck className="mt-6" />}

      {/* Promises */}
      <ul className="mt-8 grid gap-3 border-y border-ink/10 py-5 text-sm">
        <li className="flex items-center gap-3">
          <TruckIcon size={18} className="text-ink" />
          <span data-money>
          {cur.freeShippingThreshold > 0 ? <>Free shipping over {money(cur.freeShippingThreshold)}; otherwise {money(cur.standardShippingRate)}.</> : <>Standard shipping {money(cur.standardShippingRate)}.</>}
          </span>
        </li>
        <li className="flex items-center gap-3">
          <ReturnIcon size={18} className="text-ink" /> {returnWindowLabel(commerce.returnWindowDays)} returns from your account.
        </li>
        {commerce.deliveryEstimate?.trim() ? (
          <li className="flex items-center gap-3">
            <PackageIcon size={18} className="text-ink" /> Delivery in {commerce.deliveryEstimate.trim()}.
          </li>
        ) : null}
        {commerce.onlinePaymentsEnabled ? (
          <li className="flex items-center gap-3">
            <ShieldIcon size={18} className="text-ink" /> Secure payment with Razorpay: UPI, cards, net banking.
          </li>
        ) : null}
      </ul>

      <div className="mt-8">
        <AccordionItem title="Description" defaultOpen>
          <p>{product.description}</p>
        </AccordionItem>
        {product.details.fabric || product.details.fit || product.details.features?.length ? (
          <AccordionItem title="Fabric & fit">
            <dl className="space-y-2">
              {product.details.fabric ? (
                <div>
                  <dt className="inline font-medium">Fabric: </dt>
                  <dd className="inline">{product.details.fabric}</dd>
                </div>
              ) : null}
              {product.details.fit ? (
                <div>
                  <dt className="inline font-medium">Fit: </dt>
                  <dd className="inline">{product.details.fit}</dd>
                </div>
              ) : null}
              {product.details.sustainability ? (
                <div>
                  <dt className="inline font-medium">Sourcing: </dt>
                  <dd className="inline">{product.details.sustainability}</dd>
                </div>
              ) : null}
            </dl>
            {product.details.features?.length ? (
              <ul className="mt-4 list-disc space-y-1 pl-5">
                {product.details.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            ) : null}
          </AccordionItem>
        ) : null}
        <AccordionItem title="Care">
          <p>{product.details.care || 'Hand wash cold and dry flat, away from direct heat. Fold, never hang, to keep the shape.'}</p>
          <Link href="/care-instructions" className="link-wipe mt-3 inline-block">
            Our full care guide
          </Link>
        </AccordionItem>
        <AccordionItem title="Shipping & returns">
          <p data-money>
            Standard delivery {money(cur.standardShippingRate)}
            {cur.freeShippingThreshold > 0 ? <>, free over {money(cur.freeShippingThreshold)}</> : null}; express {money(cur.expressShippingRate)}. Returns are accepted within {returnWindowSpan(commerce.returnWindowDays)} of delivery — start one from your account.
          </p>
          <Link href="/shipping-returns" className="link-wipe mt-3 inline-block">
            Shipping & returns policy
          </Link>
        </AccordionItem>
      </div>

      <Overlay open={guide} onClose={() => setGuide(false)} label="Size guide" side="right" className="bg-ivory text-ink">
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <h2 className="text-[1.15rem] font-medium">Size guide</h2>
          <CloseButton onClick={() => setGuide(false)} />
        </div>
        <div className="p-6">
          {summary.count > 0 ? <FitMeter fit={summary.fit} /> : null}
          <SizeGuideTable chartId={product.details.sizeChart} highlight={variant?.size ?? null} />
        </div>
      </Overlay>
    </div>
  )
}

function StockAlertForm({ productId, variantId, label, onDone }: { productId: string; variantId: string | null; label: string; onDone: () => void }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  return state === 'done' ? (
    <p className="mt-8 bg-success/10 p-4 text-sm text-success" role="status">
      You are on the list — we will let you know when {label} is back in stock.
    </p>
  ) : (
    <form
      className="mt-8 space-y-3 border border-ink/10 p-5"
      onSubmit={async (e) => {
        e.preventDefault()
        setState('busy')
        setError(null)
        try {
          await api('/api/stock-alerts', { body: { productId, variantId, email } })
          setState('done')
          onDone()
        } catch (err) {
          setState('idle')
          setError(err instanceof ApiError ? err.message : 'Please try again.')
        }
      }}
    >
      <p className="text-[1.05rem] font-medium">Sold out in this size</p>
      <p className="text-sm text-stone">Leave your email and we will let you know when it is back.</p>
      <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error ?? undefined} />
      <Button type="submit" block loading={state === 'busy'}>
        Notify me
      </Button>
    </form>
  )
}

export function FitMeter({ fit }: { fit: RatingSummary['fit'] }) {
  const total = fit.small + fit.true + fit.large
  if (!total) return null
  const score = (fit.large - fit.small) / total // -1 small … +1 large
  return (
    <div className="mb-8">
      <p className="text-eyebrow text-stone">How it fits — from {total} review{total === 1 ? '' : 's'}</p>
      <div className="relative mt-4 h-1 rounded-full bg-ink/10">
        <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-ivory" style={{ left: `${50 + score * 50}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs text-stone">
        <span>Runs small</span>
        <span>True to size</span>
        <span>Runs large</span>
      </div>
    </div>
  )
}
