import Link from 'next/link'
import { Stars } from '@/components/kit/Stars'
import Reveal from '@/components/motion/Reveal'
import { cn, formatDate } from '@/lib/format'
import { SOURCE_LABEL } from '@/lib/review-source'
import type { ReviewSource } from '@/types/commerce'

export interface HomeReview {
  id: string
  author: string
  rating: number
  title: string
  body: string
  verified: boolean
  source?: ReviewSource
  createdAt: string
  productTitle: string
  productHandle: string
}

/** The most cards the section holds. */
const MAX = 12
/** From this many cards the section drifts in two rows; fewer sit still in a grid. */
const WALL_MIN = 4
/** Cards in each half of a drifting row: 6 × 380px covers a 2,000px-wide screen. */
const LOOP_MIN = 6

/** Soft brand colours for the initials, picked from the name so a person keeps theirs. */
const AVATAR = ['bg-clay/70', 'bg-sage/80', 'bg-butter', 'bg-oat', 'bg-burgundy-light/50', 'bg-gold/60']
const avatarOf = (name: string) => AVATAR[[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATAR.length]
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

/** One review card. `copy` marks the second, looping copy of a row: hidden from assistive tech and the keyboard. */
function Card({ r, sample, copy = false, className }: { r: HomeReview; sample: boolean; copy?: boolean; className?: string }) {
  const meta = r.verified ? 'Verified buyer' : r.source && r.source !== 'site' ? `Shared ${SOURCE_LABEL[r.source]}` : ''
  return (
    <article className={cn('flex h-full flex-col rounded-[1.25rem] bg-ivory p-6 shadow-[0_1px_0_rgba(22,21,19,0.04),0_18px_40px_-28px_rgba(22,21,19,0.35)] ring-1 ring-ink/[0.07]', className)}>
      <div className="flex items-start justify-between gap-3">
        <span aria-hidden className="-mt-1 font-serif text-[3.2rem] leading-[0.7] text-clay">
          &ldquo;
        </span>
        <span className="flex items-center gap-2">
          {sample ? <span className="rounded-full bg-ink/[0.06] px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-stone">Sample</span> : null}
          <Stars value={r.rating} size={12} className="text-ink" />
        </span>
      </div>
      {r.title ? <h3 className="mt-3 text-[1.02rem] font-medium leading-snug">{r.title}</h3> : null}
      <p className="mt-2 line-clamp-5 flex-1 text-[0.9rem] leading-relaxed text-ink/70">{r.body}</p>
      <div className="mt-6 flex items-center gap-3 border-t border-ink/[0.07] pt-4">
        <span aria-hidden className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full text-[0.74rem] font-semibold tracking-wide text-ink', avatarOf(r.author))}>
          {initialsOf(r.author)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.86rem] font-medium">{r.author}</span>
          <span className="block truncate text-[0.74rem] text-stone">
            {meta ? `${meta} · ` : ''}
            {formatDate(r.createdAt)}
          </span>
        </span>
      </div>
      {r.productHandle ? (
        <Link
          href={`/product/${r.productHandle}`}
          tabIndex={copy ? -1 : undefined}
          className="mt-3 inline-flex max-w-full self-start truncate rounded-full bg-bone px-3 py-1 text-[0.72rem] text-stone transition-colors hover:bg-parchment hover:text-ink"
        >
          <span className="truncate">{r.productTitle}</span>
        </Link>
      ) : null}
    </article>
  )
}

/** A row that drifts sideways on a loop (drawn twice, so -50% is seamless) and pauses under the pointer. */
function DriftRow({ items, sample, reverse, duration }: { items: HomeReview[]; sample: boolean; reverse?: boolean; duration: number }) {
  // Each half holds at least LOOP_MIN cards (the row repeated), so a short row still spans a wide screen.
  const loop = Array.from({ length: Math.ceil(LOOP_MIN / items.length) }, () => items).flat()
  return (
    <div className="sk-marquee-wrap overflow-x-auto [scrollbar-width:none] motion-safe:overflow-hidden [&::-webkit-scrollbar]:hidden">
      <ul className={cn('sk-marquee flex w-max py-3', reverse && '[animation-direction:reverse]')} style={{ ['--marquee-duration' as string]: `${duration}s` }}>
        {[false, true].map((copy) =>
          loop.map((r, k) => (
            <li key={`${copy ? 'b' : 'a'}-${k}-${r.id}`} aria-hidden={copy || k >= items.length || undefined} className={cn('w-[min(82vw,340px)] shrink-0 pr-5 sm:w-[360px]', (copy || k >= items.length) && 'motion-reduce:hidden')}>
              <Card r={r} sample={sample} copy={copy || k >= items.length} />
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

/**
 * Customer reviews: a large heading with the average and count, then the reviews as cards (quote
 * mark, stars, title, words, initials, where it came from, the piece). From four reviews they drift
 * in two rows going opposite ways, faded at the edges and paused under the pointer (still and
 * scrollable for reduced motion); fewer sit in a grid. Real, approved reviews; with `sample` the
 * admin's sample reviews instead, every card tagged Sample and no average shown, while the shop
 * has none (see the home page).
 */
export default function ClientReviews({ reviews, average, count, sample = false }: { reviews: HomeReview[]; average: number; count: number; sample?: boolean }) {
  if (!reviews.length) return null
  const list = reviews.slice(0, MAX)
  const wall = list.length >= WALL_MIN
  const rows = [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)]
  return (
    <section aria-labelledby="reviews-title" className="overflow-hidden bg-bone py-[clamp(4rem,8vw,7rem)] text-ink">
      <div className="container-wide">
        <Reveal className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <p className="text-eyebrow text-stone">Reviews</p>
            <h2 id="reviews-title" className="mt-3 font-serif text-[clamp(2.6rem,5vw,4.6rem)] leading-[0.98]">
              In their <em className="text-burgundy">own words.</em>
            </h2>
          </div>
          {sample ? (
            <p className="max-w-xs text-[0.86rem] leading-relaxed text-stone">Sample reviews for now. Real ones from our customers will appear here.</p>
          ) : (
            <div className="flex items-end gap-4">
              <span className="font-serif text-[clamp(3.6rem,6vw,5.2rem)] leading-[0.8]">{average.toFixed(1)}</span>
              <span className="pb-1">
                <Stars value={average} size={15} className="text-ink" />
                <span className="mt-1.5 block text-[0.8rem] text-stone">
                  from {count} review{count === 1 ? '' : 's'}
                </span>
              </span>
            </div>
          )}
        </Reveal>
      </div>

      {wall ? (
        <Reveal delay={0.1} className="mt-10 space-y-2 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] md:mt-14" aria-label="Customer reviews" role="region">
          <DriftRow items={rows[0]} sample={sample} duration={Math.ceil(LOOP_MIN / rows[0].length) * rows[0].length * 9} />
          <DriftRow items={rows[1]} sample={sample} duration={Math.ceil(LOOP_MIN / rows[1].length) * rows[1].length * 10} reverse />
        </Reveal>
      ) : (
        <div className="container-wide">
          <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 md:mt-14">
            {list.map((r, i) => (
              <li key={r.id}>
                <Reveal delay={i * 0.06} className="h-full">
                  <Card r={r} sample={sample} />
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
