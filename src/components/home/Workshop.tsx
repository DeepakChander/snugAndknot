'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/format'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

export interface Step {
  title: string
  body: string
  /** A short silent loop (portrait, 720 × 1280) with its first frame as the poster, or a still photograph. */
  video?: string
  image: string
  /** object-position for the photograph when it is cropped to the card. */
  position?: string
}

/** The workshop in the order a piece goes through it: knitted, patterned, linked, sewn, finished. */
const STEPS: Step[] = [
  {
    title: 'Knitted',
    body: 'Yarn becomes fabric on our computerised flat-knitting machines, in 7, 12 and 14 gauge.',
    video: '/videos/workshop/knitting.mp4',
    image: '/images/workshop/knitting-poster.jpg',
  },
  {
    title: 'Patterned',
    body: 'Jacquards and textures are programmed into the machine and knitted in, row by row.',
    video: '/videos/about/pattern.mp4',
    image: '/images/about/pattern-poster.jpg',
  },
  {
    title: 'Linked',
    body: 'Knitted panels are joined stitch by stitch, with care and precision.',
    image: '/images/about/linking.jpg',
    position: '55% 50%',
  },
  {
    title: 'Sewn',
    body: 'Zips, collars and labels are sewn on, one piece at a time.',
    video: '/videos/workshop/sewing.mp4',
    image: '/images/workshop/sewing-poster.jpg',
  },
  {
    title: 'Finished by hand',
    body: 'Pieces are trimmed, pressed and checked by hand before they are folded.',
    image: '/images/workshop/finishing.jpg',
    position: '72% 50%',
  },
]

/**
 * One silent loop: it plays only while it is on screen (and never for people who ask for reduced
 * motion, who see its first frame), loads nothing until it is near, and has its own pause button.
 */
export function Loop({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [stopped, setStopped] = useState(false)
  const [visible, setVisible] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio >= 0.35), { threshold: [0, 0.35] })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (visible && !stopped && !reduced) {
      el.play().catch(() => {})
    } else {
      el.pause()
    }
  }, [visible, stopped, reduced])

  return (
    <>
      <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
      {reduced ? null : (
        <button
          type="button"
          onClick={() => setStopped((s) => !s)}
          aria-label={stopped ? `Play the video: ${label}` : `Pause the video: ${label}`}
          aria-pressed={stopped}
          className="absolute bottom-3 right-3 z-[1] grid h-9 w-9 place-items-center rounded-full bg-ivory/85 text-ink backdrop-blur transition-colors hover:bg-ivory"
        >
          {stopped ? (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M7 4.5v15l13-7.5z" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
            </svg>
          )}
        </button>
      )}
    </>
  )
}

/**
 * "Made by us": the workshop the pieces come from, step by step in the order a piece goes through
 * it, each a real clip or photograph from it. On the About page. Five cards side by side on a wide
 * screen, three on a tablet, a row you swipe on a phone.
 */
export default function Workshop({ link = false }: { link?: boolean }) {
  return (
    <section aria-labelledby="workshop-title" className="bg-bone py-[clamp(3.5rem,7vw,6rem)] text-ink">
      <div className="container-wide">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end md:gap-12">
          <div className="max-w-2xl">
            <p className="text-eyebrow text-stone">Our workshop</p>
            <h2 id="workshop-title" className="mt-3 font-serif text-[clamp(2.1rem,3.8vw,3.4rem)] leading-[1.02]">
              Designed by us. <em>Made by us.</em>
            </h2>
            <p className="mt-4 max-w-xl text-[1rem] leading-relaxed text-stone">Our knitwear is knitted, linked, sewn and finished in our own workshop, so we know exactly how each piece is made.</p>
          </div>
          {link ? (
            <Link href="/about" className="justify-self-start border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em] md:justify-self-end">
              Our story
            </Link>
          ) : null}
        </div>

        <ol className="no-scrollbar -mx-[var(--gutter)] mt-9 flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto px-gutter md:mx-0 md:scroll-px-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 xl:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="w-[74vw] max-w-[22rem] shrink-0 snap-start md:w-auto md:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden bg-parchment">
                {s.video ? (
                  <Loop src={s.video} poster={s.image} label={s.title} />
                ) : (
                  <Image src={s.image} alt="" fill sizes="(min-width: 1280px) 20vw, (min-width: 768px) 33vw, 74vw" className="object-cover" style={{ objectPosition: s.position }} />
                )}
              </div>
              <div className="mt-4 flex gap-4">
                <span className={cn('font-serif text-[1.6rem] leading-none text-ink/30')} aria-hidden>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="text-[1.02rem] font-medium">{s.title}</h3>
                  <p className="mt-1 text-[0.88rem] leading-relaxed text-stone">{s.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
