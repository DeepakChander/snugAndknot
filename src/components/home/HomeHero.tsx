import Image from 'next/image'
import Link from 'next/link'
import { accent, plain } from '@/lib/accent'
import { cn } from '@/lib/format'
import { ButtonLink } from '@/components/kit/Button'
import HeroCarousel, { type HeroSlideView } from './HeroCarousel'
import HeroMarquee from './HeroMarquee'
import type { HeroSlide, HomepageSettings } from '@/types/commerce'
import type { Department } from '@/lib/categories'

/**
 * The hero's knitwear photographs, after the campaign photograph. Free stock photographs from
 * Unsplash (Unsplash License: commercial use, no credit needed; sources in docs/photo-credits.md).
 * They set the mood, so the copy speaks about the shop, not about the garments in the picture. A
 * slide that points at a department falls back to the collections while that department is closed.
 */
const HERO_PHOTOS: { image: string; position: string; eyebrow: string; title: string; subtitle: string; cta: string; href: string; department?: Department }[] = [
  { image: '/images/lookbook/hero-cream-collar.jpg', position: 'object-[50%_40%]', eyebrow: 'Knitwear · This season', title: 'Soft by *design*', subtitle: 'Knits made to be lived in', cta: 'Shop women', href: '/shop/women', department: 'women' },
  { image: '/images/lookbook/hero-fence.jpg', position: 'object-[58%_0%]', eyebrow: 'For him', title: 'Easy layers, *every day*', subtitle: 'Knitted tees, jumpers and cardigans', cta: 'Shop men', href: '/shop/men', department: 'men' },
  { image: '/images/lookbook/hero-hangers.jpg', position: 'object-[60%_45%]', eyebrow: 'Designed by us · Made by us', title: 'Made to *last*', subtitle: 'Knitted, linked and finished in our own workshop', cta: 'Our story', href: '/about' },
  { image: '/images/lookbook/hero-stack.jpg', position: 'object-center', eyebrow: 'Men, women & kids', title: 'Knits for the *whole family*', subtitle: 'Pieces for every age', cta: 'See the collections', href: '/collections' },
]

/**
 * The campaign photograph: a girl and a boy on a plain studio backdrop (Unsplash, see
 * docs/photo-credits.md), widened with the same backdrop on the left so the words sit on calm grey,
 * with a tall cut for phones. A store still pointing at the earlier campaign photograph gets this one.
 */
const CAMPAIGN = { image: '/images/hero/hero-girl-boy.jpg', mobile: '/images/hero/hero-girl-boy-tall.jpg' }
const RETIRED_CAMPAIGN = '/images/hero/campaign.webp'

export interface HeroPanelView {
  label: string
  href: string
  image: string
}

/**
 * Home hero, in one of two layouts (Admin → Settings → Home page → Hero):
 *
 * - With a wide campaign photograph (and/or more banners): it fills the first screen, with the line,
 *   the serif title and the buttons over its lower left, and the department photographs as a row of
 *   tiles under it. Two or more banners in all fade from one to the next (see HeroCarousel).
 * - Without any: the departments side by side in full-height photographs, each named large in the
 *   serif, and the line, title and buttons in a band underneath so nothing covers the clothes.
 *
 * The only motion is the copy rising in, a slight zoom on hover and the slideshow's fade.
 */
export default function HomeHero({ home, storeName, panels, photos, departments }: { home: HomepageSettings; storeName: string; panels: HeroPanelView[]; photos: boolean; departments: Department[] }) {
  const label = `${storeName}: ${plain(home.heroTitle)}`
  const extra = (home.heroSlides ?? []).filter((s) => s.image)
  if (home.heroImage || extra.length || photos) return <CampaignHero home={home} label={label} panels={panels} extra={extra} photos={photos} departments={departments} />

  return (
    <section aria-label={label} className="bg-ivory pt-[calc(var(--nav-h)+var(--announce-h,0px))] text-ink">
      <Panels panels={panels} className="h-[min(128vw,74svh)] md:h-[calc(100svh-var(--nav-h)-var(--announce-h,0px)-8.5rem)] md:min-h-[540px]" priority />

      <div className="container-wide flex flex-col gap-6 py-8 md:min-h-[8.5rem] md:flex-row md:items-center md:justify-between md:gap-12 md:py-6">
        <div className="sk-rise">
          {home.heroEyebrow ? <p className="text-eyebrow text-stone">{home.heroEyebrow}</p> : null}
          <h1 className="mt-2 font-serif text-[clamp(2.2rem,4vw,3.6rem)] leading-none">{accent(home.heroTitle)}</h1>
        </div>
        <div className="sk-rise flex flex-col gap-4 [animation-delay:120ms] md:items-end">
          {home.heroSubtitle ? <p className="text-[0.78rem] uppercase tracking-[0.2em] text-stone">{home.heroSubtitle}</p> : null}
          <Buttons home={home} />
        </div>
      </div>
      <HeroMarquee />
    </section>
  )
}

/** The department photographs side by side, each named large; a swipeable row on phones when there are three. */
function Panels({ panels, className, priority }: { panels: HeroPanelView[]; className: string; priority?: boolean }) {
  const n = panels.length
  if (!n) return null
  return (
    <div className={cn('no-scrollbar flex gap-[3px] overflow-x-auto md:grid md:overflow-visible', n > 2 && 'snap-x snap-mandatory')} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {panels.map((p, i) => (
        <Link
          key={p.href + p.label}
          href={p.href}
          className={cn('group relative block shrink-0 snap-start overflow-hidden bg-parchment md:w-auto', className, n === 1 ? 'w-full' : n === 2 ? 'w-[calc(50%-1.5px)]' : 'w-[76vw]')}
        >
          <Image
            src={p.image}
            alt=""
            fill
            priority={priority && i < 2}
            sizes={`(min-width: 768px) ${Math.round(100 / n)}vw, ${n > 2 ? 76 : n === 2 ? 50 : 100}vw`}
            className="object-cover object-[50%_22%] transition-transform duration-[1400ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]"
            unoptimized={p.image.startsWith('/api/media/')}
          />
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
          <span className="sk-rise absolute inset-x-0 bottom-0 p-4 text-white [animation-delay:200ms] sm:p-6 md:p-9">
            <span className="block font-serif text-[clamp(2rem,4.6vw,4.4rem)] leading-none">{p.label}</span>
            <span className="mt-3 inline-flex items-center gap-2 border-b border-white/80 pb-1 text-[0.66rem] font-medium uppercase tracking-[0.18em] transition-colors group-hover:border-white md:mt-4 md:text-[0.74rem]">
              Shop {p.label.toLowerCase()} <span aria-hidden>→</span>
            </span>
          </span>
        </Link>
      ))}
    </div>
  )
}

function Buttons({ home, light }: { home: HomepageSettings; light?: boolean }) {
  return (
    <div className="flex flex-wrap gap-3">
      {home.primaryCtaLabel ? (
        <ButtonLink href={home.primaryCtaHref || '/shop'} variant={light ? 'light' : 'primary'} arrow>
          {home.primaryCtaLabel}
        </ButtonLink>
      ) : null}
      {home.secondaryCtaLabel ? (
        <ButtonLink href={home.secondaryCtaHref || '/collections'} variant={light ? 'outline-light' : 'outline'}>
          {home.secondaryCtaLabel}
        </ButtonLink>
      ) : null}
    </div>
  )
}

/** The copy over one banner: line, title, subtitle and buttons (the first banner's title is the page's h1). */
function SlideCopy({ eyebrow, title, subtitle, heading, children }: { eyebrow: string; title: string; subtitle: string; heading: 'h1' | 'h2'; children?: React.ReactNode }) {
  const H = heading
  return (
    <>
      <div className="sk-rise max-w-2xl text-white">
        {eyebrow ? <p className="text-eyebrow text-white/85">{eyebrow}</p> : null}
        {title ? <H className="mt-3 font-serif text-[clamp(2.8rem,6.4vw,6rem)] leading-[0.95]">{accent(title)}</H> : null}
        {subtitle ? <p className="mt-4 text-[0.8rem] uppercase tracking-[0.2em] text-white/85">{subtitle}</p> : null}
      </div>
      {children ? <div className="sk-rise mt-7 flex flex-wrap items-center gap-x-8 gap-y-4 text-white [animation-delay:150ms]">{children}</div> : null}
    </>
  )
}

/**
 * The first screen as the campaign photograph (and any more banners, as a slideshow) with the copy
 * over its lower left, and the departments that have a photograph as a row of tiles right under it.
 * A department without a photograph is a text link over the campaign instead.
 */
function CampaignHero({ home, label, panels, extra, photos, departments }: { home: HomepageSettings; label: string; panels: HeroPanelView[]; extra: HeroSlide[]; photos: boolean; departments: Department[] }) {
  const tiles = panels.filter((p) => p.image)
  const links = panels.filter((p) => !p.image)
  const slides: HeroSlideView[] = []
  if (home.heroImage) {
    const kids = home.heroImage === CAMPAIGN.image || home.heroImage === RETIRED_CAMPAIGN
    slides.push({
      image: kids ? CAMPAIGN.image : home.heroImage,
      mobileImage: kids ? CAMPAIGN.mobile : '',
      // People sit in the right half of a campaign photograph (see the hint in the admin), so a phone keeps them in view.
      position: kids ? 'object-center md:object-[100%_50%]' : 'object-[74%_30%] md:object-[50%_30%]',
      copy: (
        <SlideCopy eyebrow={home.heroEyebrow} title={home.heroTitle} subtitle={home.heroSubtitle} heading="h1">
          <Buttons home={home} light />
          {links.length ? (
            <nav aria-label="Departments" className="flex gap-6">
              {links.map((p) => (
                <Link key={p.href} href={p.href} className="border-b border-white/70 pb-1 text-[0.74rem] font-medium uppercase tracking-[0.16em] hover:border-white">
                  {p.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </SlideCopy>
      ),
    })
  }
  // The knitwear photographs (Admin → Settings → Home page → Hero photographs): right after the campaign photograph.
  if (photos) {
    for (const p of HERO_PHOTOS) {
      const href = p.department && !departments.includes(p.department) ? '/collections' : p.href
      slides.push({
        image: p.image,
        mobileImage: '',
        position: p.position,
        copy: (
          <SlideCopy eyebrow={p.eyebrow} title={p.title} subtitle={p.subtitle} heading={slides.length ? 'h2' : 'h1'}>
            <ButtonLink href={href} variant="light" arrow>
              {href === p.href ? p.cta : 'See the collections'}
            </ButtonLink>
          </SlideCopy>
        ),
      })
    }
  }
  for (const s of extra) {
    slides.push({
      image: s.image,
      mobileImage: s.mobileImage,
      position: 'object-center',
      copy: (
        <SlideCopy eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} heading={slides.length ? 'h2' : 'h1'}>
          {s.ctaLabel && s.ctaHref ? (
            <ButtonLink href={s.ctaHref} variant="light" arrow>
              {s.ctaLabel}
            </ButtonLink>
          ) : null}
        </SlideCopy>
      ),
    })
  }
  return (
    <section aria-label={label} className="bg-ivory pt-[calc(var(--nav-h)+var(--announce-h,0px))]">
      <div className="relative h-[min(150vw,80svh)] overflow-hidden bg-parchment md:h-[calc(100svh-var(--nav-h)-var(--announce-h,0px))] md:min-h-[560px]">
        <HeroCarousel slides={slides} label={label} />
      </div>
      <HeroMarquee />
      {tiles.length ? (
        <div>
          <Panels panels={tiles} className="aspect-[4/5] md:aspect-auto md:h-[min(46vw,88svh)]" />
        </div>
      ) : null}
    </section>
  )
}
