import Image from 'next/image'
import Link from 'next/link'
import { ButtonLink } from '@/components/kit/Button'
import Reveal from '@/components/motion/Reveal'

export interface CategoryCard {
  title: string
  href: string
  image: string
  /** The button: "Explore Men", "Explore Home". */
  cta: string
}

/**
 * Shop by category, right after the hero: large photograph cards (Men, Women, Kids while it has
 * pieces, Home & Living), each with its name and an Explore button under the photograph. All in one
 * row on a computer, two by two on a phone; with three, the last one is a wide card across the phone.
 */
export default function ShopByCategory({ cards }: { cards: CategoryCard[] }) {
  if (!cards.length) return null
  return (
    <section aria-labelledby="categories-title" className="bg-ivory py-[clamp(3.5rem,7vw,6rem)] text-ink">
      <div className="container-wide">
        <Reveal className="text-center">
          <p className="text-eyebrow text-stone">Shop by category</p>
          <h2 id="categories-title" className="mt-3 font-serif text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02]">
            Something for <em>everyone</em>
          </h2>
        </Reveal>
        <ul className={`mt-10 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-14 md:gap-x-4 ${cards.length >= 4 ? 'lg:grid-cols-4' : cards.length === 3 ? 'md:grid-cols-3' : ''}`}>
          {cards.map((c, i) => (
            <li key={c.href} className={cards.length === 3 && i === 2 ? 'max-md:col-span-2' : undefined}>
              <Reveal delay={i * 0.06}>
                <Link href={c.href} tabIndex={-1} aria-hidden className="group block">
                  <span className={`relative block aspect-[3/4] overflow-hidden bg-parchment ${cards.length === 3 && i === 2 ? 'max-md:aspect-[4/3]' : ''}`}>
                    <Image
                      src={c.image}
                      alt=""
                      fill
                      sizes={cards.length === 3 ? `(min-width: 768px) 33vw, ${i === 2 ? 100 : 50}vw` : '(min-width: 1024px) 25vw, 50vw'}
                      className="object-cover object-[50%_20%] transition-transform duration-[1200ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
                      unoptimized={c.image.startsWith('/api/media/')}
                    />
                  </span>
                </Link>
                <div className="mt-4 flex flex-col items-start gap-3.5 md:mt-5">
                  <h3 className="font-serif text-[clamp(1.5rem,2.2vw,2.1rem)] leading-none">{c.title}</h3>
                  <ButtonLink href={c.href} variant="outline" size="sm" arrow className="w-full px-3! sm:w-auto sm:px-5!">
                    {c.cta}
                  </ButtonLink>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
