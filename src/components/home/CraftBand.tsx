import Image from 'next/image'
import Link from 'next/link'
import Tilt from '@/components/motion/Tilt'
import Reveal from '@/components/motion/Reveal'

const FIGURES = [
  ['20+', 'Years of garment making'],
  ['23', 'Flat-knitting machines'],
  ['4', 'Stages in house'],
] as const

/**
 * "Beyond fashion. Rooted in craft.": the home page's short pointer to the workshop story (the full
 * story, the film and the workshop step by step are on About). One photograph of the knitting floor
 * with a light tilt, the owner's figures and a link. Nothing to buy: a quiet pause between rows of pieces.
 */
export default function CraftBand() {
  return (
    <section aria-labelledby="craft-title" className="bg-ivory py-[clamp(3.5rem,7vw,6rem)] text-ink">
      <div className="container-wide grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <Tilt className="relative">
          <div className="relative aspect-[4/3] overflow-hidden bg-parchment">
            <Image src="/images/about/knitting-machines.jpg" alt="Computerised flat-knitting machines in our workshop in India" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        </Tilt>
        <Reveal>
          <p className="text-eyebrow text-stone">Our story</p>
          <h2 id="craft-title" className="mt-3 font-serif text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02]">
            Beyond fashion. <em>Rooted in craft.</em>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-stone">
            Our pieces are knitted, linked, stitched and pressed in our own workshop in India, backed by over 20 years of garment-making experience.
          </p>
          <dl className="mt-8 grid max-w-md grid-cols-3 border-t border-ink/10">
            {FIGURES.map(([n, label]) => (
              <div key={label} className="pt-5 pr-3">
                <dt className="sr-only">{label}</dt>
                <dd className="font-serif text-[2.4rem] leading-none text-burgundy">{n}</dd>
                <dd className="mt-2 text-[0.7rem] uppercase leading-snug tracking-[0.14em] text-stone">{label}</dd>
              </div>
            ))}
          </dl>
          <Link href="/about" className="mt-9 inline-block border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Read our story
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
