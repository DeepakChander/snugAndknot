'use client'

import Image from 'next/image'
import { useState } from 'react'
import Overlay, { CloseButton } from '@/components/kit/Overlay'
import { cn } from '@/lib/format'

/**
 * A review's customer photos: a row of thumbnails that open a larger view (with previous / next when
 * there are several). `size` sets the thumbnails: 'md' under a review on a product page, 'sm' on a
 * home page review card. `hidden` is for the second, looping copy of a drifting row: out of the tab
 * order and away from assistive tech.
 */
export default function ReviewPhotos({ photos, author, size = 'md', hidden = false, className }: { photos: string[]; author: string; size?: 'sm' | 'md'; hidden?: boolean; className?: string }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!photos.length) return null
  const at = open ?? 0
  const step = (by: number) => setOpen((i) => ((i ?? 0) + by + photos.length) % photos.length)
  return (
    <>
      <ul className={cn('flex flex-wrap gap-2', className)} aria-label={hidden ? undefined : `Photos from ${author}`}>
        {photos.map((src, i) => (
          <li key={src}>
            <button
              type="button"
              tabIndex={hidden ? -1 : undefined}
              onClick={() => setOpen(i)}
              aria-label={`Open photo ${i + 1} of ${photos.length} from ${author}`}
              className={cn('relative block overflow-hidden rounded-lg bg-parchment ring-1 ring-ink/10 transition hover:ring-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink', size === 'sm' ? 'h-14 w-12' : 'h-28 w-24')}
            >
              <Image src={src} alt="" fill sizes={size === 'sm' ? '48px' : '96px'} className="object-cover" unoptimized={src.startsWith('/api/media/')} />
            </button>
          </li>
        ))}
      </ul>
      <Overlay open={open !== null} onClose={() => setOpen(null)} label={`Photos from ${author}`} side="center" className="bg-ivory text-ink">
        <div className="flex items-center justify-between gap-4 border-b border-ink/10 px-5 py-3">
          <p className="text-sm text-stone">
            {photos.length > 1 ? `Photo ${at + 1} of ${photos.length} · ` : ''}Shared by {author}
          </p>
          <CloseButton onClick={() => setOpen(null)} />
        </div>
        {/* The centre panel is min(92vw, 960px) wide: the photo fills it, letterboxed. */}
        <div className="relative h-[min(72dvh,780px)] w-full bg-parchment">
          <Image key={photos[at]} src={photos[at]} alt={`Photo ${at + 1} from ${author}`} fill sizes="(max-width: 1040px) 92vw, 960px" className="object-contain" unoptimized={photos[at].startsWith('/api/media/')} />
          {photos.length > 1 ? (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-ivory/90 text-lg shadow hover:bg-ivory">
                ‹
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-ivory/90 text-lg shadow hover:bg-ivory">
                ›
              </button>
            </>
          ) : null}
        </div>
      </Overlay>
    </>
  )
}
