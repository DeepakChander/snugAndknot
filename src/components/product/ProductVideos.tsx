'use client'

import { useEffect, useRef, useState } from 'react'
import InstagramFrame from '@/components/kit/InstagramFrame'
import { accent } from '@/lib/accent'
import { cn } from '@/lib/format'
import { detectVideo, youtubeEmbed, type VideoSource } from '@/lib/video'

/**
 * The piece's videos (Admin → product → Videos), in their own section under the photos and the buy
 * panel, centred on the page. One video sits alone in the middle; more sit side by side, centred,
 * two to a row on a phone and as many as fit on a computer, so any number looks even.
 *
 * An uploaded video or video file plays on its own, muted and looping, while it is on screen; a
 * YouTube video plays muted in its player; an Instagram reel plays when tapped. Links that are not a
 * video are skipped, and nothing shows when there is none.
 */
export default function ProductVideos({ videos, title }: { videos: string[]; title: string }) {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  const sources = videos.map((v) => detectVideo(v)).filter((s): s is VideoSource => s !== null)

  // Nothing loads until the section is close to the screen.
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [near])

  if (!sources.length) return null
  return (
    <section ref={ref} aria-labelledby="product-videos-title" className="bg-ivory pb-[clamp(3rem,6vw,5rem)] text-ink">
      <div className="mx-auto mb-8 max-w-xl px-4 text-center md:mb-10">
        <p className="text-eyebrow text-stone">{sources.length === 1 ? 'Video' : `${sources.length} videos`}</p>
        <h2 id="product-videos-title" className="mt-3 font-serif text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] [&_em]:text-burgundy">
          {accent('See it in *motion*')}
        </h2>
      </div>
      <ul className="mx-auto flex max-w-6xl flex-wrap justify-center gap-3 px-4 sm:gap-5">
        {sources.map((s, i) => {
          const wide = s.kind === 'youtube' && !s.shorts
          return (
            <li
              key={`${i}-${s.kind === 'youtube' ? s.id : s.kind === 'instagram' ? s.code : s.src}`}
              className={cn(
                'relative overflow-hidden rounded-[1rem] bg-parchment [container-type:inline-size] sm:rounded-[1.4rem]',
                wide
                  ? 'aspect-video w-full sm:w-[34rem]'
                  : sources.length === 1
                    ? 'aspect-[9/16] w-[min(18rem,100%)] lg:w-[20rem]'
                    : 'aspect-[9/16] w-[calc(50%-0.375rem)] max-w-[16rem] sm:w-[15rem] lg:w-[16rem]'
              )}
            >
              {near ? <Clip source={s} label={sources.length === 1 ? `Video of ${title}` : `Video ${i + 1} of ${title}`} /> : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Clip({ source: s, label }: { source: VideoSource; label: string }) {
  if (s.kind === 'file') return <OnScreenVideo src={s.src} label={label} />
  if (s.kind === 'youtube') return <iframe src={youtubeEmbed(s.id)} title={label} allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" className="absolute inset-0 h-full w-full border-0" />
  return <InstagramFrame src={s.embed} reel={!s.href.includes('/p/')} title={label} interactive load />
}

/** Plays muted and looping while it is on screen, and pauses when scrolled away. */
function OnScreenVideo({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <video ref={ref} src={src} muted loop playsInline preload="metadata" aria-label={label} className="absolute inset-0 h-full w-full object-cover" />
}
