'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from '@/components/kit/icons'
import { cn } from '@/lib/format'
import { useHydrated } from '@/hooks/use-hydrated'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

export interface HeroSlideView {
  image: string
  /** Portrait photograph for phones; empty: the wide one, cropped. */
  mobileImage: string
  /** Where the wide photograph is anchored when it is cropped (object-position classes). */
  position: string
  /** The copy over the photograph (eyebrow, title, subtitle, buttons), rendered by the server. None: the hero's shared copy. */
  copy?: ReactNode
  /**
   * A short silent film instead of (over) the photograph: a wide cut for computers and a tall one for
   * phones. `image` / `mobileImage` are then its first frames, shown until it plays and to anyone who
   * asks for reduced motion.
   */
  video?: { wide: string; tall: string }
  /** How long this banner stays, when it is not the usual time (a film stays for its length). */
  holdMs?: number
}

/** How long each banner stays (under two seconds, the fade included), and the fade between two. */
const HOLD_MS = 1800
const FADE_MS = 500

/**
 * The hero's photographs, with their copy over the lower left. One banner sits still. Two or more
 * fade from one to the next just under every two seconds, each waiting for the next photograph to
 * arrive so a slow connection never shows an empty banner; the change pauses while the pointer or keyboard
 * focus is on the hero, while the tab is hidden, and for people who ask for reduced motion (they
 * move on with the arrows). A pause button stops it for good, and a phone can swipe.
 */
export default function HeroCarousel({ slides, label, sharedCopy }: { slides: HeroSlideView[]; label: string; sharedCopy?: ReactNode }) {
  const n = slides.length
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [hidden, setHidden] = useState(false)
  const reduced = useReducedMotion()
  // The other banners' photographs load once the page has hydrated, so they never slow the first one down.
  const mounted = useHydrated()
  const touchX = useRef<number | null>(null)
  // Banners whose photograph has arrived (or failed, so a broken one never stops the rest). The first is there from the start.
  const arrived = useRef<Set<number>>(new Set([0]))
  const arrive = (i: number) => void arrived.current.add(i)

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === 'hidden')
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const go = useCallback((to: number) => setIndex(((to % n) + n) % n), [n])
  const running = n > 1 && !paused && !hovering && !hidden && !reduced

  const hold = slides[index]?.holdMs ?? HOLD_MS
  useEffect(() => {
    if (!running) return
    const next = (index + 1) % n
    // Its time is up: move on, or look again shortly while the next photograph is still on its way.
    const move = () => {
      if (arrived.current.has(next)) go(next)
      else t = window.setTimeout(move, 100)
    }
    let t = window.setTimeout(move, hold)
    return () => window.clearTimeout(t)
  }, [running, index, n, go, hold])

  if (!n) return null
  const many = n > 1
  const ownCopy = !!slides[index]?.copy

  return (
    <div
      role={many ? 'region' : undefined}
      aria-roledescription={many ? 'carousel' : undefined}
      aria-label={many ? label : undefined}
      className="relative h-full"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onFocusCapture={() => setHovering(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHovering(false)
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current
        touchX.current = null
        const end = e.changedTouches[0]?.clientX
        if (!many || start === null || end === undefined || Math.abs(end - start) < 40) return
        go(index + (end < start ? 1 : -1))
      }}
    >
      <div aria-live={many && !running ? 'polite' : 'off'} className="h-full">
        {slides.map((s, i) => {
          const active = i === index
          const load = i === 0 || mounted
          return (
            <div
              key={i}
              role={many ? 'group' : undefined}
              aria-roledescription={many ? 'slide' : undefined}
              aria-label={many ? `${i + 1} of ${n}` : undefined}
              aria-hidden={!active || undefined}
              inert={!active}
              className={cn('absolute inset-0 transition-opacity ease-out', active ? 'z-[1] opacity-100' : 'z-0 opacity-0')}
              style={{ transitionDuration: `${FADE_MS}ms` }}
            >
              {load ? (
                <>
                  <Image
                    src={s.image}
                    alt=""
                    fill
                    priority={i === 0}
                    onLoad={() => arrive(i)}
                    onError={() => arrive(i)}
                    sizes="100vw"
                    className={cn('object-cover', s.position, s.mobileImage && 'hidden md:block')}
                    unoptimized={s.image.startsWith('/api/media/')}
                  />
                  {s.mobileImage ? (
                    <Image src={s.mobileImage} alt="" fill priority={i === 0} onLoad={() => arrive(i)} onError={() => arrive(i)} sizes="100vw" className="object-cover md:hidden" unoptimized={s.mobileImage.startsWith('/api/media/')} />
                  ) : null}
                  {s.video && !reduced ? <SlideFilm video={s.video} playing={active && !paused && !hidden} /> : null}
                </>
              ) : null}
              {/* Darker towards the lower left, where the words sit, so white text reads on pale knitwear photographs too. */}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent md:bg-gradient-to-tr md:from-black/60 md:via-black/15 md:to-transparent" />
              {/* The words leave quickly and arrive after the photograph has mostly faded in, so two titles never overlap. */}
              {s.copy ? (
                <div className={cn('container-wide absolute inset-x-0 bottom-0 pb-20 transition-opacity md:pb-14', active ? 'opacity-100 delay-200 duration-300' : 'opacity-0 duration-200')}>
                  {s.copy}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* The shared copy stays still while the photographs without copy of their own fade under it. */}
      {sharedCopy ? (
        <div
          aria-hidden={ownCopy || undefined}
          inert={ownCopy}
          className={cn('container-wide absolute inset-x-0 bottom-0 z-[2] pb-20 transition-opacity md:pb-14', ownCopy ? 'opacity-0 duration-200' : 'opacity-100 delay-200 duration-300')}
        >
          {sharedCopy}
        </div>
      ) : null}

      {many ? (
        // Lower left on a phone (the WhatsApp button sits lower right), lower right on a computer, kept
        // clear of that button; a soft dark backing keeps them readable on a light photograph.
        <div className="container-wide pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex pb-5 md:justify-end md:pb-14 md:pr-[calc(var(--gutter)+4.5rem)]">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-black/30 px-3 backdrop-blur-sm">
            <div className="flex items-center gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show banner ${i + 1} of ${n}`}
                  aria-current={i === index ? 'true' : undefined}
                  className="group/dot flex h-8 items-center"
                >
                  <span className="relative block h-[2px] w-7 overflow-hidden bg-white/35 md:w-10">
                    {i === index ? (
                      // While it runs the line fills over the banner's time; stopped, the current one is simply full.
                      <span
                        key={`${index}-${running}`}
                        className={cn('absolute inset-y-0 left-0 bg-white', running ? 'sk-hero-progress' : 'w-full')}
                        style={running ? { animationDuration: `${hold}ms` } : undefined}
                      />
                    ) : (
                      <span className="absolute inset-0 bg-white/0 transition-colors group-hover/dot:bg-white/60" />
                    )}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex items-center text-white">
              <button type="button" onClick={() => go(index - 1)} aria-label="Previous banner" className="hidden h-9 w-9 place-items-center rounded-full hover:bg-white/15 md:grid">
                <ArrowLeft size={16} />
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Next banner" className="hidden h-9 w-9 place-items-center rounded-full hover:bg-white/15 md:grid">
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play the banners' : 'Pause the banners'}
                aria-pressed={paused}
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15"
              >
                {paused ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M7 4.5v15l13-7.5z" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

const WIDE = '(min-width: 768px)'
const subscribeWide = (onChange: () => void) => {
  const mq = window.matchMedia(WIDE)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

/**
 * The film of a banner: the cut that suits the screen (it changes if the window crosses the line),
 * silent and looping, playing only while its banner is the one shown. Nothing is fetched on the
 * server render; the first frame (the banner's photograph) stays underneath until it can play.
 */
function SlideFilm({ video, playing }: { video: { wide: string; tall: string }; playing: boolean }) {
  const wide = useSyncExternalStore<boolean | null>(subscribeWide, () => window.matchMedia(WIDE).matches, () => null)
  if (wide === null) return null
  return <Film key={wide ? 'wide' : 'tall'} src={wide ? video.wide : video.tall} playing={playing} />
}

/** One cut of the film, fading in over its first frame once it can play, so there is never a black flash. */
function Film({ src, playing }: { src: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (playing) el.play().catch(() => {})
    else el.pause()
  }, [playing])
  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      autoPlay={playing}
      preload="auto"
      aria-hidden
      onCanPlay={() => setReady(true)}
      className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}
    />
  )
}
