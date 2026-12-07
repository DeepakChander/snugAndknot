'use client'

import { useEffect, useRef, useState } from 'react'
import InstagramFrame from '@/components/kit/InstagramFrame'
import { detectVideo, youtubeEmbed, type VideoSource } from '@/lib/video'
import { accent } from '@/lib/accent'
import type { ReelsSettings } from '@/types/commerce'

/**
 * The home page's reels (Admin → Settings → Home page → Instagram reels): a short heading, then the
 * links two to a row, with no captions on the reels themselves. Each plays where it sits:
 *
 *  - a video file (.mp4, .webm, .mov) plays on its own, muted and looping;
 *  - a YouTube link plays on its own, muted and looping;
 *  - an Instagram reel plays in place when it is tapped. Instagram never lets its embed start on its
 *    own, and a reel with licensed music only offers "Watch on Instagram": for those, upload the
 *    video file and use that link instead.
 *
 * Nothing loads until the section is close to the screen. A link that is not a video is skipped.
 */
export default function InstagramReels({ reels, instagram }: { reels: ReelsSettings; instagram?: string }) {
  const ref = useRef<HTMLElement>(null)
  const [load, setLoad] = useState(false)
  const { eyebrow, title, text } = reels
  const sources = reels.links.map((l) => detectVideo(l)).filter((s): s is VideoSource => s !== null)

  useEffect(() => {
    const el = ref.current
    if (!el || load) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLoad(true), { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [load])

  if (!sources.length) return null
  return (
    <section ref={ref} aria-labelledby="reels-title" className="bg-ivory py-[clamp(3rem,6vw,5rem)]">
      <div className="mx-auto mb-8 max-w-xl px-4 text-center md:mb-10">
        {eyebrow ? <p className="text-eyebrow text-stone">{eyebrow}</p> : null}
        <h2 id="reels-title" className={title ? 'mt-3 font-serif text-[clamp(2.2rem,4.2vw,3.4rem)] leading-[1.02] [&_em]:text-burgundy' : 'sr-only'}>
          {title ? accent(title) : 'Reels from Instagram'}
        </h2>
        {text ? <p className="mx-auto mt-4 max-w-md text-[0.95rem] leading-relaxed text-ink/70">{text}</p> : null}
      </div>
      <ul className="mx-auto grid w-full max-w-[min(32rem,calc(100%-2rem))] grid-cols-2 gap-3 sm:gap-4 md:gap-5">
        {sources.map((s, i) => (
          <li key={`${i}-${s.kind === 'youtube' ? s.id : s.kind === 'instagram' ? s.code : s.src}`} className="relative aspect-[9/16] overflow-hidden rounded-[1rem] bg-parchment [container-type:inline-size] sm:rounded-[1.4rem]">
            {load ? <Reel source={s} n={i + 1} /> : null}
          </li>
        ))}
      </ul>
      {instagram ? (
        <p className="mt-8 text-center">
          <a href={instagram} target="_blank" rel="noopener noreferrer" className="text-[0.78rem] font-medium uppercase tracking-[0.18em] text-ink underline-offset-4 hover:underline">
            Follow on Instagram ↗
          </a>
        </p>
      ) : null}
    </section>
  )
}

function Reel({ source: s, n }: { source: VideoSource; n: number }) {
  if (s.kind === 'file') return <video src={s.src} autoPlay muted loop playsInline preload="metadata" aria-label={`Reel ${n}`} className="absolute inset-0 h-full w-full object-cover" />
  if (s.kind === 'youtube')
    return <iframe src={youtubeEmbed(s.id)} title={`Reel ${n}`} allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" className="absolute inset-0 h-full w-full border-0" />
  return <InstagramFrame src={s.embed} reel={!s.href.includes('/p/')} title={`Reel ${n}`} interactive load />
}
