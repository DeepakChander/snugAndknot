import Image from 'next/image'
import Link from 'next/link'
import Tilt from '@/components/motion/Tilt'
import Reveal from '@/components/motion/Reveal'

/**
 * About Snug & Knot, on the home page: who we are in a few short lines, with a link to the full story
 * on About. It speaks about the clothes and the people who wear them; the making comes later, on About.
 * The photograph (neutral knits on a rail, Unsplash; see docs/photo-credits.md) has a light tilt.
 */
export default function CraftBand() {
  return (
    <section aria-labelledby="craft-title" className="bg-ivory py-[clamp(3.5rem,7vw,6rem)] text-ink">
      <div className="container-wide grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <Tilt className="relative">
          <div className="relative aspect-[4/5] overflow-hidden bg-parchment md:aspect-[4/4.4]">
            <Image src="/images/about/stock/rail.jpg" alt="Soft neutral knits hanging on a rail beside dried pampas grass" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[45%_50%]" />
          </div>
        </Tilt>
        <Reveal>
          <p className="text-eyebrow text-stone">About Snug &amp; Knot</p>
          <h2 id="craft-title" className="mt-3 font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-[1.02]">
            More Than What <em>You Wear.</em>
          </h2>
          <p className="mt-6 max-w-md text-[1.02rem] leading-relaxed text-stone">
            Snug &amp; Knot makes everyday pieces for men, women and kids: soft knits, clean lines and quiet details, designed to feel like yours from the first wear and to stay in your wardrobe for years.
          </p>
          <Link href="/about" className="mt-9 inline-block border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Read our story
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
