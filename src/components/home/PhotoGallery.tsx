import Image from 'next/image'
import Link from 'next/link'
import Reveal from '@/components/motion/Reveal'

/** How each photograph sits in its tile (the built-in ones; any photograph the admin picks is centred). */
const BUILT_IN: Record<string, { alt: string; position?: string }> = {
  '/images/site/lookbook-fur.jpg': { alt: 'A soft grey jacket over a burgundy knit', position: '50% 30%' },
  '/images/site/lookbook-olive.jpg': { alt: 'An olive dress caught mid-turn by a brick window', position: '50% 40%' },
  '/images/site/lookbook-mono.jpg': { alt: 'A tailored coat in black and white', position: '50% 30%' },
  '/images/site/lookbook-milan.jpg': { alt: 'A pale blue coat on a city square', position: '50% 35%' },
  '/images/site/lookbook-neon.jpg': { alt: 'Striped wide trousers against a teal wall', position: '50% 40%' },
}

/**
 * The lookbook: a quiet grid of photographs before the end of the home page (Admin → Settings → Site
 * images → Lookbook). One large photograph and four smaller ones beside it; on a phone, the large one
 * across the top and the others two by two. Each settles in as it scrolls into view and zooms in slightly on hover.
 */
export default function PhotoGallery({ photos }: { photos: string[] }) {
  return (
    <section aria-labelledby="gallery-title" className="bg-ivory py-[clamp(3.5rem,7vw,6rem)] text-ink">
      <div className="container-wide">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-eyebrow text-stone">The lookbook</p>
            <h2 id="gallery-title" className="mt-3 text-headline">
              Worn <em>your way</em>
            </h2>
          </div>
          <Link href="/shop" className="border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Shop all pieces
          </Link>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-2 md:mt-10 md:grid-cols-4 md:grid-rows-[repeat(2,minmax(0,19rem))] md:gap-3 lg:grid-rows-[repeat(2,minmax(0,22rem))]">
          {photos.map((src, i) => {
            const p = BUILT_IN[src] ?? { alt: '' }
            return (
            <li key={`${i}-${src}`} className={i === 0 ? 'col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto' : 'aspect-square md:aspect-auto'}>
              <Reveal delay={Math.min(i, 4) * 0.06} className="group relative h-full w-full overflow-hidden bg-parchment">
                <Image
                  src={src}
                  alt={p.alt}
                  unoptimized={src.startsWith('/api/media/')}
                  fill
                  sizes={i === 0 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                  className="object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
                  style={p.position ? { objectPosition: p.position } : undefined}
                />
              </Reveal>
            </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
