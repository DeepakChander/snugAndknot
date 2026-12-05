'use client'

import { useEffect, useRef, useState } from 'react'
import InstagramFrame from '@/components/kit/InstagramFrame'
import { Arrow, ButtonLink } from '@/components/kit/Button'
import { InstagramIcon } from '@/components/kit/icons'
import Reveal from '@/components/motion/Reveal'
import { cn } from '@/lib/format'
import { instagramEmbed } from '@/lib/video'

/** The shop's own Instagram account: both reels are collabs posted with it. */
const ACCOUNT = { handle: 'snugandknot_india', href: 'https://www.instagram.com/snugandknot_india/' }

interface Reel {
  code: string
  creator: string
  title: string
}

/** Two customers' reels, filmed at home in their Snug & Knot pieces. */
const REELS: Reel[] = [
  { code: 'DgkLrxTAbpr', creator: 'themadhavfits', title: 'The black half-zip' },
  { code: 'DgNkG8EIAnT', creator: '_suraj.kashyap_', title: 'Get ready with me, in knitwear' },
]

const reelHref = (code: string) => `https://www.instagram.com/reel/${code}/`

/** A ring of text that turns slowly (still for reduced motion), with the Instagram mark in the middle. */
function SpinBadge({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('pointer-events-none grid place-items-center rounded-full bg-signal text-bone shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)]', className)}>
      <svg viewBox="0 0 100 100" className="sk-spin absolute inset-0 h-full w-full">
        <defs>
          <path id="reels-ring" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
        </defs>
        {/* Stretched to the ring's length (2π × 37), so the words meet end to end. */}
        <text className="fill-current text-[8.6px] font-medium uppercase">
          <textPath href="#reels-ring" textLength="230" lengthAdjust="spacing">
            Worn in real life · Snug &amp; Knot ·
          </textPath>
        </text>
      </svg>
      <InstagramIcon size={26} />
    </span>
  )
}

/**
 * Seen on Instagram: two reels by customers wearing Snug & Knot, on a dark band between the
 * collections and the reviews. On a computer the words sit on the left and the two reels stand on
 * the right, the second set lower, with a turning badge between them; pointing at a reel's line
 * lifts that reel and dims the other. On a phone the reels slide sideways, one at a time.
 *
 * Each reel shows Instagram's own cover (its embed, cropped to the video by InstagramFrame) and opens
 * the reel on Instagram when tapped: both carry licensed music, so Instagram will not play them on
 * another site. Nothing is fetched from Instagram until the band is close to the screen.
 */
export default function InstagramReels() {
  const section = useRef<HTMLElement>(null)
  const [load, setLoad] = useState(false)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const el = section.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setLoad(true)
        io.disconnect()
      },
      { rootMargin: '600px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section ref={section} aria-labelledby="reels-title" className="relative overflow-hidden bg-noir py-[clamp(4rem,9vw,8rem)] text-bone">
      {/* A large faint word behind everything. */}
      <span aria-hidden className="pointer-events-none absolute -bottom-[0.18em] left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-serif text-[clamp(9rem,26vw,24rem)] italic leading-none text-transparent [-webkit-text-stroke:1px_rgba(246,245,242,0.07)]">
        in real life
      </span>

      <div className="container-wide relative grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <Reveal>
          <p className="text-eyebrow flex items-center gap-2 text-taupe">
            <InstagramIcon size={15} /> Seen on Instagram
          </p>
          <h2 id="reels-title" className="mt-4 font-serif text-[clamp(2.6rem,5vw,4.6rem)] leading-[0.98]">
            Worn in <em className="text-clay">real life.</em>
          </h2>
          <p className="mt-6 max-w-md text-[1.02rem] leading-relaxed text-oat/80">
            No studio and no stylist: people who bought Snug &amp; Knot, filming in their own rooms. Tap a reel to watch it on Instagram.
          </p>

          <ol className="mt-10 max-w-md border-t border-bone/12">
            {REELS.map((r, i) => (
              <li key={r.code} className="border-b border-bone/12">
                <a
                  href={reelHref(r.code)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="group flex items-baseline gap-5 py-4 outline-none"
                >
                  <span className="font-mono text-[0.72rem] text-taupe">0{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[1rem] transition-colors group-hover:text-clay group-focus-visible:text-clay">{r.title}</span>
                    <span className="mt-0.5 block text-[0.8rem] text-taupe">@{r.creator}</span>
                  </span>
                  <Arrow className="h-3.5 w-3.5 shrink-0 self-center text-taupe transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-clay" />
                  <span className="sr-only">(watch on Instagram, opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink href={ACCOUNT.href} external variant="light" icon={<InstagramIcon size={16} />}>
              Follow @{ACCOUNT.handle}
            </ButtonLink>
            <p className="text-[0.82rem] text-taupe">Tag us to be featured next.</p>
          </div>
        </Reveal>

        <div className="relative sm:mx-auto sm:w-full sm:max-w-[600px] lg:mr-0">
          <ul className="-mx-[var(--gutter)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter)] pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:gap-8 [&::-webkit-scrollbar]:hidden">
            {REELS.map((r, i) => (
              <li
                key={r.code}
                className={cn(
                  'w-[74vw] max-w-[340px] shrink-0 snap-center transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)] sm:w-auto sm:max-w-none',
                  i === 1 && 'sm:translate-y-16',
                  active !== null && active !== i && 'sm:opacity-45',
                  active === i && (i === 1 ? 'sm:translate-y-12' : 'sm:-translate-y-4')
                )}
              >
                <Reveal delay={0.1 + i * 0.12} y={36} amount={0.05}>
                  <a
                    href={reelHref(r.code)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onPointerEnter={() => setActive(i)}
                    onPointerLeave={() => setActive(null)}
                    className="group relative block aspect-[9/16] overflow-hidden rounded-[1.4rem] bg-umber ring-1 ring-bone/10 outline-none transition-shadow duration-500 [container-type:inline-size] hover:shadow-[0_30px_70px_-25px_rgba(231,164,135,0.45)] focus-visible:ring-2 focus-visible:ring-clay"
                  >
                    {/* While the cover loads: the Instagram mark, softly pulsing. */}
                    <span aria-hidden className="absolute inset-0 grid animate-pulse place-items-center text-bone/25">
                      <InstagramIcon size={34} />
                    </span>
                    <InstagramFrame src={instagramEmbed(r.code)} title={`${r.title}, a reel by @${r.creator}`} load={load} />
                    {/* Over the cover: a soft shade at the foot, and on hover a pill saying where the reel opens. */}
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-noir/70 to-transparent" />
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
                      <span className="inline-flex translate-y-2 items-center gap-2 rounded-full bg-bone px-4 py-2 text-[0.7rem] font-medium uppercase tracking-[0.12em] text-ink opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                        <InstagramIcon size={14} /> Watch on Instagram <Arrow className="h-3 w-3" />
                      </span>
                    </span>
                    <span className="sr-only">
                      Watch {r.title}, a reel by @{r.creator}, on Instagram (opens in a new tab)
                    </span>
                  </a>
                  <p className="mt-4 flex items-baseline gap-2 truncate text-[0.8rem] text-oat/80">
                    <span className="font-mono text-taupe">0{i + 1}</span>
                    <span className="text-taupe">/</span>@{r.creator}
                  </p>
                </Reveal>
              </li>
            ))}
          </ul>
          <SpinBadge className="absolute left-1/2 top-[44%] z-10 hidden h-28 w-28 -translate-x-1/2 -translate-y-1/2 sm:grid lg:h-32 lg:w-32" />
        </div>
      </div>
    </section>
  )
}
