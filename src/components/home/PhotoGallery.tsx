import Image from 'next/image'
import Link from 'next/link'
import Reveal from '@/components/motion/Reveal'

/**
 * The photographs of "In the details". Four are free stock photographs from Unsplash (Unsplash
 * License; sources in docs/photo-credits.md), one is our own cardigan. The first is the large one.
 */
const PHOTOS: { src: string; alt: string; position?: string }[] = [
  { src: '/images/lookbook/sleeves.jpg', alt: 'Hands in the sleeves of a chunky brown knit sweater', position: '50% 45%' },
  { src: '/images/lookbook/hanger-sun.jpg', alt: 'A fine cream knit on a hanger in afternoon light' },
  { src: '/images/products/women/ivory-cable-cardigan-3.jpg', alt: 'Our ivory cable knit cardigan', position: '50% 30%' },
  { src: '/images/lookbook/cream-green.jpg', alt: 'Cream and sage green knits folded together' },
  { src: '/images/lookbook/patterned.jpg', alt: 'A patterned knit sweater over a checked shirt', position: '50% 35%' },
]

/**
 * In the details: a quiet grid of knitwear photographs before the end of the home page (where the
 * Journal used to be). One large photograph and four smaller ones beside it; on a phone, the large one
 * across the top and the others two by two. Each settles in as it scrolls into view and zooms in slightly on hover.
 */
export default function PhotoGallery() {
  return (
    <section aria-labelledby="gallery-title" className="bg-ivory py-[clamp(3.5rem,7vw,6rem)] text-ink">
      <div className="container-wide">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-eyebrow text-stone">In the details</p>
            <h2 id="gallery-title" className="mt-3 text-headline">
              The feel of <em>knit</em>
            </h2>
          </div>
          <Link href="/shop" className="border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Shop all pieces
          </Link>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-2 md:mt-10 md:grid-cols-4 md:grid-rows-[repeat(2,minmax(0,19rem))] md:gap-3 lg:grid-rows-[repeat(2,minmax(0,22rem))]">
          {PHOTOS.map((p, i) => (
            <li key={p.src} className={i === 0 ? 'col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto' : 'aspect-square md:aspect-auto'}>
              <Reveal delay={Math.min(i, 4) * 0.06} className="group relative h-full w-full overflow-hidden bg-parchment">
                <Image
                  src={p.src}
                  alt={p.alt}
                  fill
                  sizes={i === 0 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                  className="object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
                  style={p.position ? { objectPosition: p.position } : undefined}
                />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
