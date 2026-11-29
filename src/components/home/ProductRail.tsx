'use client'

import Link from 'next/link'
import { useState } from 'react'
import ProductCard, { type CardProduct } from '@/components/store/ProductCard'
import { cn } from '@/lib/format'
import Rail from './Rail'

export interface ProductList {
  key: string
  label: string
  href: string
  products: CardProduct[]
}

/**
 * "New in" (and "Bestsellers", when the shop has its own list of them): the pieces in one row
 * that scrolls sideways, instead of a tall grid. The lists come in ready to show: pieces that can
 * be bought first, sold-out ones only to fill a short row. A tab per list; one list has no tabs.
 */
export default function ProductRail({ lists }: { lists: ProductList[] }) {
  const shown = lists.filter((l) => l.products.length)
  const [key, setKey] = useState(shown[0]?.key)
  if (!shown.length) return null
  const active = shown.find((l) => l.key === key) ?? shown[0]

  return (
    <section aria-labelledby="new-in-title" className="bg-ivory pb-[clamp(3rem,6vw,5rem)] pt-[clamp(1.5rem,3vw,2.5rem)] text-ink">
      <div className="container-wide">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <p className="text-eyebrow text-stone">Just landed</p>
            {shown.length > 1 ? (
              <>
              <h2 id="new-in-title" className="sr-only">
                {shown.map((l) => l.label).join(' and ')}
              </h2>
              <div role="tablist" aria-label="Pieces" className="mt-2 flex gap-6">
                {shown.map((l) => (
                  <button
                    key={l.key}
                    type="button"
                    role="tab"
                    id={`rail-tab-${l.key}`}
                    aria-selected={active.key === l.key}
                    aria-controls="product-rail-panel"
                    onClick={() => setKey(l.key)}
                    className={cn(
                      'font-serif text-[clamp(1.75rem,2.6vw,2.4rem)] leading-[1.05] transition-colors',
                      active.key === l.key ? 'text-ink' : 'text-ink/30 hover:text-ink/60'
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              </>
            ) : (
              <h2 id="new-in-title" className="mt-2 font-serif text-[clamp(1.75rem,2.6vw,2.4rem)] leading-[1.05]">
                {active.label}
              </h2>
            )}
          </div>
          <Link href={active.href} className="shrink-0 border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            View all
          </Link>
        </div>

        <div id="product-rail-panel" role={shown.length > 1 ? 'tabpanel' : undefined} aria-labelledby={shown.length > 1 ? `rail-tab-${active.key}` : undefined}>
          <Rail key={active.key} label={active.label} className="mt-6">
            {active.products.map((p, i) => (
              <li key={p.id} className="w-[62vw] max-w-[22rem] shrink-0 snap-start sm:w-[40vw] md:w-[29vw] lg:w-[22vw] xl:w-[20vw]">
                <ProductCard product={p} priority={i < 2} sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 22vw, (min-width: 768px) 29vw, 62vw" />
              </li>
            ))}
          </Rail>
        </div>
      </div>
    </section>
  )
}
