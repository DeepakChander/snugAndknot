import Image from 'next/image'
import Link from 'next/link'
import Tilt from '@/components/motion/Tilt'
import Reveal from '@/components/motion/Reveal'

const PILLARS = [
  ['Thoughtful design', 'Shapes, colours and details worked out piece by piece'],
  ['Considered materials', 'Soft, breathable yarns chosen for how they wear'],
  ['Everyday comfort', 'Made to be reached for again and again'],
] as const

/**
 * Our story, on the home page: who Snug & Knot is, in a few lines, with a link to the full story on
 * About. It speaks about the clothes and the people who wear them; the making comes later, on About.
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
          <p className="text-eyebrow text-stone">Our story</p>
          <h2 id="craft-title" className="mt-3 font-serif text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02]">
            Clothes that feel like <em>yours</em> from day one.
          </h2>
          <div className="mt-5 max-w-md space-y-3 leading-relaxed text-stone">
            <p>Snug &amp; Knot began with a simple belief: what you wear every day should feel as good as it looks, and keep feeling that way.</p>
            <p>So we design easy, considered pieces for men, women and kids. Soft knits, clean lines and quiet details, made to be worn often and kept for longer.</p>
          </div>
          <ul className="mt-8 max-w-md border-t border-ink/10">
            {PILLARS.map(([title, line]) => (
              <li key={title} className="flex items-baseline gap-4 border-b border-ink/10 py-3.5">
                <span aria-hidden className="h-[5px] w-[5px] shrink-0 -translate-y-[3px] rotate-45 bg-burgundy/70" />
                <span>
                  <span className="block text-[0.74rem] font-medium uppercase tracking-[0.14em] text-ink">{title}</span>
                  <span className="mt-0.5 block text-[0.88rem] text-stone">{line}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href="/about" className="mt-9 inline-block border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Read our story
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
