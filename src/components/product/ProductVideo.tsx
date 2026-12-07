'use client'

import InstagramFrame from '@/components/kit/InstagramFrame'
import { detectVideo, youtubeEmbed } from '@/lib/video'

/**
 * The piece's own video (Admin → product → Video), at the top of the product page's description. An
 * uploaded video or a video file plays on its own, muted and looping, at its own shape; a YouTube
 * video plays muted in its player; an Instagram reel plays when tapped. Nothing for an empty or
 * unplayable link.
 */
export default function ProductVideo({ url, title }: { url?: string; title: string }) {
  const s = url ? detectVideo(url) : null
  if (!s) return null
  const label = `Video of ${title}`
  if (s.kind === 'file')
    return <video src={s.src} autoPlay muted loop playsInline preload="metadata" aria-label={label} className="mb-4 block max-h-[34rem] w-full rounded-xl bg-parchment object-contain" />
  if (s.kind === 'youtube')
    return (
      <div className={s.shorts ? 'relative mb-4 aspect-[9/16] w-full max-w-[20rem] overflow-hidden rounded-xl bg-parchment' : 'relative mb-4 aspect-video w-full overflow-hidden rounded-xl bg-parchment'}>
        <iframe src={youtubeEmbed(s.id)} title={label} allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" className="absolute inset-0 h-full w-full border-0" />
      </div>
    )
  return (
    <div className="relative mb-4 aspect-[9/16] w-full max-w-[20rem] overflow-hidden rounded-xl bg-parchment [container-type:inline-size]">
      <InstagramFrame src={s.embed} reel={!s.href.includes('/p/')} title={label} interactive load />
    </div>
  )
}
