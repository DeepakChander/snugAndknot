'use client'

import { useState } from 'react'
import { useCartStore } from '@/stores/cart-store'
import { Button } from '@/components/kit/Button'
import { cn } from '@/lib/format'
import type { Variant } from '@/types/commerce'

export interface SpotlightPiece {
  id: string
  handle: string
  title: string
  image: string
  variants: Pick<Variant, 'id' | 'size' | 'color' | 'price' | 'available'>[]
}

/**
 * The sizes of the In focus piece and its Add to bag button (the product card's own add-to-bag
 * rule). With sizes, the button waits for one to be chosen; sold-out sizes are struck through.
 */
export default function SpotlightBuy({ piece }: { piece: SpotlightPiece }) {
  const addItem = useCartStore((s) => s.addItem)
  const openCart = useCartStore((s) => s.openCart)
  const sized = piece.variants.filter((v) => v.size)
  // A piece without sizes has one variant: the first one that can be bought.
  const [chosen, setChosen] = useState<string | null>(sized.length ? null : (piece.variants.find((v) => v.available)?.id ?? null))
  const variant = piece.variants.find((v) => v.id === chosen)

  function add() {
    if (!variant || !variant.available) return
    addItem({
      productId: piece.id,
      variantId: variant.id,
      handle: piece.handle,
      title: piece.title,
      image: piece.image,
      price: variant.price,
      size: variant.size,
      color: variant.color,
      quantity: 1,
    })
    openCart()
  }

  return (
    <div className="mt-7">
      {sized.length ? (
        <fieldset>
          <legend className="text-[0.66rem] font-medium uppercase tracking-[0.16em] text-stone">Size</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sized.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={!v.available}
                aria-pressed={chosen === v.id}
                aria-label={`Size ${v.size}${v.available ? '' : ' (sold out)'}`}
                onClick={() => setChosen(v.id)}
                className={cn(
                  'h-10 min-w-11 border px-3 text-[0.8rem] font-medium transition-colors disabled:cursor-not-allowed disabled:border-ink/10 disabled:text-ink/30 disabled:line-through',
                  chosen === v.id ? 'border-ink bg-ink text-ivory' : 'border-ink/20 bg-ivory hover:border-ink'
                )}
              >
                {v.size}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <Button onClick={add} disabled={!variant?.available} className="mt-5 w-full sm:w-auto">
        {sized.length && !variant ? 'Choose a size' : 'Add to bag'}
      </Button>
    </div>
  )
}
