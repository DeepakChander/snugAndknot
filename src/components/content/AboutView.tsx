'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import Reveal, { RevealGroup, RevealItem } from '@/components/motion/Reveal'
import Tilt from '@/components/motion/Tilt'
import { ButtonLink } from '@/components/kit/Button'
import { DEPARTMENT_TITLES, type Department } from '@/lib/categories'
import { useSettings } from '@/components/providers/SettingsProvider'
import { heroCopy } from '@/lib/hero-copy'
import { DEPARTMENT_IMAGES, siteImagesOf } from '@/lib/site-images'

/*
 * Our story, built on the owner's About text: the clothing brand first (the opening and the story),
 * then how a piece comes together (the process), and only then the manufacturing in India behind
 * it, its figures, capabilities and the one-minute workshop film, followed by responsible sourcing (with its disclaimer, word for
 * word), quality, the departments, the vision and the closing line. The opening, manufacturing and
 * quality photographs are free Unsplash photographs (docs/photo-credits.md); the vision band is
 * from the workshop. Calm motion: copy rising in, a slow zoom on the opening photograph, figures
 * counting up and a light tilt on the cards.
 */

const STATS: { value: number; suffix?: string; label: string }[] = [
  { value: 20, suffix: '+', label: 'Years of garment-making experience' },
  { value: 23, label: 'Computerised flat-knitting machines' },
  { value: 3, label: 'Gauges: 7 GG, 12 GG and 14 GG' },
  { value: 4, label: 'Stages in house, from knitting to pressing' },
]

const CAPABILITIES = [
  { title: 'Knitting', body: 'Computerized flat knitting for varied structures, patterns and textures.' },
  { title: 'Stitching', body: 'Garment assembly with attention to construction and measurements.' },
  { title: 'Linking', body: 'Joining knitted garment components with care and precision.' },
  { title: 'Pressing & finishing', body: 'Final garment preparation with attention to presentation and detail.' },
]

const PROCESS = [
  { title: 'Design & development', body: 'Exploring silhouettes, textures, colours and details to develop each product.' },
  { title: 'Material selection', body: 'Considering fibre composition, fabric characteristics and intended use.' },
  { title: 'Construction', body: 'Developing garments with attention to specifications and workmanship.' },
  { title: 'Finishing', body: 'Bringing the garment together through appropriate assembly and finishing.' },
  { title: 'Quality checks', body: 'Checking measurements, appearance, construction and finishing before dispatch.' },
]

const STANDARDS = [
  {
    code: 'GOTS',
    title: 'Global Organic Textile Standard',
    body: 'A recognised standard for organic fibres and the environmental and social criteria applied across certified textile processing. We seek eligible certified materials where relevant to a product.',
  },
  {
    code: 'SEDEX / SMETA',
    title: 'Supply-chain transparency',
    body: 'We value supplier transparency and workplace assessments addressing areas such as labour standards, health and safety, environmental practices and business ethics.',
  },
  {
    code: 'BETTER COTTON',
    title: 'Responsible cotton sourcing',
    body: 'We recognise initiatives that support improvements in cotton-growing practices and seek appropriate sourcing routes and documentation when making related claims.',
  },
  {
    code: 'RWS',
    title: 'Responsible Wool Standard',
    body: 'We recognise the importance of animal welfare, land management and traceability when sourcing wool, and seek eligible certified supply chains where applicable.',
  },
]

const QUALITY = ['Considered material selection', 'Thoughtful construction', 'Comfort-focused design', 'Attention to detail', 'Product checks before dispatch']


/** Counts up once when it scrolls into view. Renders the real number first, so it is never wrong without JS. */
function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()
  const started = useRef(false)

  // Writes straight to the text node, so the count does not re-render React sixty times a second.
  useEffect(() => {
    const el = ref.current
    if (!el || reduce || started.current) return
    if (!inView) {
      el.textContent = '0'
      return
    }
    started.current = true
    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    })
    return () => controls.stop()
  }, [inView, reduce, value])

  return (
    <span ref={ref} className="tabular-nums">
      {value}
    </span>
  )
}

function Eyebrow({ children, className = 'text-stone' }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-[0.7rem] font-medium uppercase tracking-[0.26em] md:text-[0.74rem] ${className}`}>{children}</p>
}

/**
 * The one-minute workshop film, with sound. Nothing loads until it is asked for: the first frame
 * and a play button, then the browser's own controls.
 */
function Film() {
  const ref = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  return (
    <div className="relative aspect-video overflow-hidden bg-ink">
      <video
        ref={ref}
        src="/videos/about/film.mp4"
        poster="/images/about/film-poster.jpg"
        preload="none"
        playsInline
        controls={started}
        className="absolute inset-0 h-full w-full object-cover"
        aria-label="Snug & Knot in-house manufacturing, a one-minute film"
      />
      {started ? null : (
        <button
          type="button"
          onClick={() => {
            setStarted(true)
            ref.current?.play().catch(() => {})
          }}
          className="group absolute inset-0 grid place-items-center bg-black/10 text-white transition-colors hover:bg-black/20"
          aria-label="Play the film: Snug & Knot in-house manufacturing (1 minute, with sound)"
        >
          <span className="flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-ivory/90 text-ink transition-transform duration-500 group-hover:scale-105 md:h-20 md:w-20">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M7 4.5v15l13-7.5z" />
              </svg>
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-[0.7rem] font-medium uppercase tracking-[0.22em] text-white/80">Watch · 1 min</span>
              <span className="mt-1 block font-serif text-[1.6rem] leading-none">Inside our workshop</span>
            </span>
          </span>
        </button>
      )}
    </div>
  )
}

export default function AboutView({ storeName, departments }: { storeName: string; departments: Department[] }) {
  // Photographs from the admin (Site images; the departments' from Home page → Hero panels), else the built-in ones.
  const { images: saved, homepage } = useSettings()
  const img = siteImagesOf(saved)
  const panels = heroCopy(homepage).heroPanels ?? []
  const deptImage = (d: Department) => panels.find((p) => p.href.replace(/\/$/, '') === `/shop/${d}`)?.image || DEPARTMENT_IMAGES[d]
  return (
    <>
      {/* The opening: who we are, over a quiet photograph of everyday knitwear. */}
      <section data-nav-theme="dark" className="relative flex min-h-[min(92svh,820px)] items-end overflow-hidden bg-ink pt-nav text-white">
        <div className="sk-slow-zoom absolute inset-0">
          <Image src={img.aboutHero} unoptimized={img.aboutHero.startsWith('/api/media/')} alt={`A woman in a soft beige knit, the kind of everyday piece ${storeName} makes`} fill priority sizes="100vw" className="object-cover object-[50%_30%]" />
        </div>
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20 md:bg-gradient-to-r md:from-black/70 md:via-black/35 md:to-black/5" />
        <div className="container-wide relative pb-16 md:pb-24">
          <Eyebrow className="sk-rise text-white/80">Our story · Snug &amp; Knot</Eyebrow>
          <h1 className="sk-rise mt-5 max-w-3xl font-serif text-[clamp(3rem,7.4vw,6.4rem)] font-normal leading-[0.96] tracking-[-0.01em] [animation-delay:120ms]">
            Everyday clothing, <em>made with intention.</em>
          </h1>
          <p className="sk-rise mt-6 max-w-lg leading-relaxed text-white/85 [animation-delay:220ms]">A contemporary clothing brand for men, women and kids, shaped by thoughtful design, considered materials and a deep understanding of craftsmanship.</p>
          <div className="sk-rise mt-8 [animation-delay:300ms]">
            <ButtonLink href="/collections" variant="light" arrow>
              Explore our collections
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* 01 / Our story. */}
      <section aria-labelledby="about-story" className="section-pad bg-ivory text-ink">
        <div className="container-wide grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-[10%]">
          <Reveal>
            <Eyebrow>01 / Our story</Eyebrow>
            <h2 id="about-story" className="mt-5 font-serif text-[clamp(2.3rem,4.6vw,4rem)] font-normal leading-[1.04]">
              Designed for real life. <em>Made to be loved for longer.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="max-w-2xl space-y-5 leading-relaxed text-ink/70 lg:pt-10">
            <p className="text-[1.05rem] text-ink/85">Snug &amp; Knot is a contemporary clothing brand for men, women and kids, built around one simple idea: the clothes you reach for every day should feel as good as they look.</p>
            <p>We design with a light hand. Soft knits, clean shapes, easy colours and the small details that make a garment comfortable to live in. Our pieces are made to sit easily together, so what you buy works with what you already love.</p>
            <p>Our vision is to create thoughtfully developed pieces that feel relevant beyond seasons, for the whole family, at every age.</p>
            <p>Behind each piece is a deep understanding of how clothing is made. You can read more about that further down this page.</p>
            <p className="pt-2 font-serif text-[1.5rem] italic text-ink">Woven with intention.</p>
          </Reveal>
        </div>
      </section>

      {/* 02 / The process: from concept to creation. */}
      <section aria-labelledby="about-process" className="section-pad border-t border-ink/10 bg-ivory text-ink">
        <div className="container-wide">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end md:gap-16">
            <Reveal>
              <Eyebrow>02 / The process</Eyebrow>
              <h2 id="about-process" className="mt-5 font-serif text-[clamp(2.3rem,4.6vw,4rem)] font-normal leading-[1.04]">
                From concept <em>to creation.</em>
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="max-w-sm leading-relaxed text-stone">Every stage contributes to the character of a finished piece. We stay attentive to the choices and details that shape the product.</p>
            </Reveal>
          </div>
          <ol className="mt-14 grid border-ink/15 md:grid-cols-5 md:border-t">
            {PROCESS.map((s, i) => (
              <li key={s.title} className="relative border-l border-ink/15 pb-9 pl-7 md:border-l-0 md:pb-0 md:pl-0 md:pr-6 md:pt-8">
                <Reveal delay={i * 0.07}>
                  <span aria-hidden className="absolute -left-[5px] top-1 h-[9px] w-[9px] rounded-full bg-ink md:-top-[5px] md:left-0" />
                  <p className="font-serif text-[1.4rem] italic text-ink/40">{String(i + 1).padStart(2, '0')}</p>
                  <h3 className="mt-3 text-[0.76rem] font-medium uppercase tracking-[0.16em]">{s.title}</h3>
                  <p className="mt-2 text-[0.9rem] leading-relaxed text-stone">{s.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 03 / Our manufacturing: photographs of knitting and yarn beside the text, and the figures under them. The footer's "Our workshop" lands here. */}
      <section id="workshop" aria-labelledby="about-made" className="scroll-mt-[var(--nav-h)] bg-bone text-ink">
        <div className="grid lg:grid-cols-2">
          <div className="grid min-h-[520px] grid-cols-2 grid-rows-[1.6fr_1fr] gap-[3px] bg-bone lg:min-h-[680px]">
            <div className="relative col-span-2 overflow-hidden bg-parchment">
              <Image src={img.aboutMaking} unoptimized={img.aboutMaking.startsWith('/api/media/')} alt="Hands setting the yarn on a flat-knitting machine" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[60%_50%]" />
            </div>
            <div className="relative overflow-hidden bg-parchment">
              <Image src={img.aboutYarn} unoptimized={img.aboutYarn.startsWith('/api/media/')} alt="Cones of yarn ready for knitting" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="relative overflow-hidden bg-parchment">
              <Image src={img.aboutSpools} unoptimized={img.aboutSpools.startsWith('/api/media/')} alt="Spools of thread in soft colours" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </div>
          </div>
          <div className="flex flex-col justify-center px-gutter py-16 md:px-[clamp(2.5rem,7vw,7rem)] lg:py-24">
            <Reveal>
              <Eyebrow>03 / Our manufacturing</Eyebrow>
              <h2 id="about-made" className="mt-5 font-serif text-[clamp(2.3rem,4.4vw,3.8rem)] font-normal leading-[1.04]">
                Made with knowledge. <em>Built on experience.</em>
              </h2>
              <div className="mt-7 max-w-xl space-y-4 leading-relaxed text-ink/70">
                <p>Behind the pieces is our own garment manufacturing setup in India. These manufacturing roots keep us closely connected to product development and production.</p>
                <p>
                  Our facility is equipped with <strong className="font-medium text-ink">23 computerized flat-knitting machines</strong>, with capabilities across 7 GG, 12 GG and 14 GG gauges. Our in-house capabilities include
                  knitting, stitching, linking and pressing.
                </p>
                <p>Our experience also extends to knitted home textiles, including throws, blankets and cushion covers. We believe understanding the making process helps us make more considered product decisions.</p>
              </div>
            </Reveal>
          </div>
        </div>
        <div className="container-wide border-t border-ink/10">
          <RevealGroup className="grid grid-cols-2 gap-px lg:grid-cols-4">
            {STATS.map((s) => (
              <RevealItem key={s.label} className="py-10 pr-6 md:py-14">
                <p className="font-serif text-[clamp(3rem,6vw,4.8rem)] leading-none text-burgundy">
                  <Counter value={s.value} />
                  {s.suffix}
                </p>
                <p className="mt-3 max-w-[14rem] text-[0.72rem] font-medium uppercase leading-relaxed tracking-[0.16em] text-stone">{s.label}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* Our capabilities: the four crafts in house. */}
      <section aria-labelledby="about-capabilities" className="section-pad bg-ivory text-ink">
        <div className="container-wide">
          <Reveal className="mx-auto max-w-2xl text-center">
            <Eyebrow>Our capabilities</Eyebrow>
            <h2 id="about-capabilities" className="mt-5 font-serif text-[clamp(2.3rem,4.6vw,4rem)] font-normal leading-[1.04]">
              The craft behind <em>the product.</em>
            </h2>
            <p className="mt-5 leading-relaxed text-stone">A connected understanding of garment construction — from knitted structures to the finishing details.</p>
          </Reveal>
          <RevealGroup className="mt-14 grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((c, i) => (
              <RevealItem key={c.title} className="bg-ivory p-7 md:p-9">
                <p className="font-serif text-[1.6rem] italic text-ink/35">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-8 text-[0.78rem] font-medium uppercase tracking-[0.18em]">{c.title}</h3>
                <p className="mt-3 text-[0.92rem] leading-relaxed text-stone">{c.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* The film: a minute inside the workshop. */}
      <section aria-label="Inside our workshop" className="bg-ivory pb-[clamp(4rem,8vw,7rem)] text-ink">
        <div className="container-wide">
          <Reveal>
            <Film />
          </Reveal>
        </div>
      </section>

      {/* 04 / Responsible sourcing, with its disclaimer word for word. */}
      <section aria-labelledby="about-sourcing" className="section-pad bg-bone text-ink">
        <div className="container-wide">
          <Reveal className="max-w-3xl">
            <Eyebrow>04 / Responsible sourcing</Eyebrow>
            <h2 id="about-sourcing" className="mt-5 font-serif text-[clamp(2.3rem,4.6vw,4rem)] font-normal leading-[1.04]">
              Better materials. <em>More considered choices.</em>
            </h2>
            <p className="mt-6 leading-relaxed text-ink/70">
              We believe responsible fashion begins long before a finished garment reaches your wardrobe. The materials we select and the partners we work with matter. We aim to build sourcing relationships that value material
              integrity, supply-chain transparency and recognised industry standards.
            </p>
          </Reveal>
          <RevealGroup className="mt-12 grid gap-3 md:grid-cols-2">
            {STANDARDS.map((s) => (
              <RevealItem key={s.code}>
                <Tilt max={2.5} className="h-full">
                  <article className="h-full border border-ink/10 bg-ivory p-7 md:p-9">
                    <p className="font-serif text-[1.9rem] leading-none tracking-[0.02em]">{s.code}</p>
                    <h3 className="mt-3 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-stone">{s.title}</h3>
                    <p className="mt-4 text-[0.92rem] leading-relaxed text-ink/70">{s.body}</p>
                  </article>
                </Tilt>
              </RevealItem>
            ))}
          </RevealGroup>
          <Reveal>
            <p className="mt-6 border-l-2 border-stone/60 bg-parchment/70 px-5 py-4 text-[0.82rem] leading-relaxed text-ink/70">
              Our own manufacturing facility is not represented as certified under these programmes. Any product-level sourcing or certification claim will be made only where the relevant supplier credentials, product scope and supporting
              transaction documentation have been verified. SEDEX membership and SMETA assessments are not product certifications.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 05 / Quality & craftsmanship: hand finishing, close up, beside the list. */}
      <section aria-labelledby="about-quality" className="bg-ivory text-ink">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative min-h-[460px] overflow-hidden bg-parchment lg:min-h-[640px]">
            <Image src={img.aboutQuality} unoptimized={img.aboutQuality.startsWith('/api/media/')} alt="Close up of hands finishing a seam with needle and thread" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover object-[45%_50%]" />
          </div>
          <div className="flex flex-col justify-center px-gutter py-16 md:px-[clamp(2.5rem,6vw,6rem)] lg:py-24">
            <Reveal>
              <Eyebrow>05 / Quality &amp; craftsmanship</Eyebrow>
              <h2 id="about-quality" className="mt-5 font-serif text-[clamp(2.3rem,4.4vw,3.8rem)] font-normal leading-[1.04]">
                Quality is in <em>the details.</em>
              </h2>
              <p className="mt-6 max-w-lg leading-relaxed text-ink/70">
                We believe the character of a garment lies in the feel of its material, the precision of its construction, the balance of its proportions and the attention given to finishing.
              </p>
              <ul className="mt-7 max-w-lg border-t border-ink/10">
                {QUALITY.map((q) => (
                  <li key={q} className="flex items-center gap-4 border-b border-ink/10 py-3.5 text-[0.92rem]">
                    <span aria-hidden className="h-[5px] w-[5px] rotate-45 bg-burgundy/70" />
                    {q}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 06 / Our collections: the departments that are open. */}
      {departments.length ? (
        <section aria-labelledby="about-collections" className="section-pad bg-ivory text-ink">
          <div className="container-wide">
            <Reveal className="mx-auto max-w-2xl text-center">
              <Eyebrow>06 / Our collections</Eyebrow>
              <h2 id="about-collections" className="mt-5 font-serif text-[clamp(2.3rem,4.6vw,4rem)] font-normal leading-[1.04]">
                One philosophy. <em>Different expressions.</em>
              </h2>
              <p className="mt-5 leading-relaxed text-stone">Contemporary style, comfort and thoughtful design across collections for different stages of life.</p>
            </Reveal>
            <RevealGroup className={`mt-12 grid gap-3 ${departments.length === 3 ? 'md:grid-cols-3' : departments.length === 2 ? 'md:grid-cols-2' : ''}`}>
              {departments.map((d) => (
                <RevealItem key={d}>
                  <Tilt>
                    <Link href={`/shop/${d}`} className="group relative block aspect-[4/5] overflow-hidden bg-parchment text-white">
                      <Image src={deptImage(d)} unoptimized={deptImage(d).startsWith('/api/media/')} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover object-[50%_25%] transition-transform duration-[1400ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]" />
                      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
                      <span className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                        <span className="block font-serif text-[clamp(2.2rem,3.6vw,3rem)] leading-none">{DEPARTMENT_TITLES[d]}</span>
                        <span className="mt-3 inline-flex items-center gap-2 border-b border-white/80 pb-1 text-[0.68rem] font-medium uppercase tracking-[0.18em]">
                          Explore collection <span aria-hidden>↗</span>
                        </span>
                      </span>
                    </Link>
                  </Tilt>
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </section>
      ) : null}

      {/* Our vision, on the one dark band: the knitting row behind it. */}
      <section data-nav-theme="dark" aria-labelledby="about-vision" className="relative overflow-hidden bg-ink text-white">
        <Image src={img.aboutVision} unoptimized={img.aboutVision.startsWith('/api/media/')} alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="container-wide relative py-[clamp(5rem,11vw,9rem)]">
          <Reveal className="mx-auto max-w-3xl text-center">
            <Eyebrow className="text-white/70">Our vision</Eyebrow>
            <h2 id="about-vision" className="mt-5 font-serif text-[clamp(2.6rem,5.6vw,5rem)] font-normal leading-[1.02]">
              Creating with purpose. <em className="text-white/80">Evolving with time.</em>
            </h2>
            <p className="mx-auto mt-7 max-w-2xl leading-relaxed text-white/80">
              We are building Snug &amp; Knot with a belief that fashion should bring together creativity, craftsmanship and meaningful choices. Our journey is an ongoing exploration of thoughtful design, materials and modern
              manufacturing.
            </p>
          </Reveal>
        </div>
      </section>

      {/* The closing line, and the invitation. */}
      <section aria-labelledby="about-close" className="bg-bone px-gutter py-[clamp(4.5rem,9vw,8rem)] text-center text-ink">
        <Reveal className="mx-auto max-w-3xl">
          <Eyebrow>Snug &amp; Knot</Eyebrow>
          <h2 id="about-close" className="mt-5 font-serif text-[clamp(2.6rem,5.6vw,5rem)] font-normal leading-[1.02]">
            Designed by us. <em>Made by us.</em>
          </h2>
          <p className="mx-auto mt-6 max-w-xl leading-relaxed text-ink/70">
            From our manufacturing roots in India to wardrobes around the world, every step of our journey is guided by an appreciation for design, craftsmanship and quality.
          </p>
          <p className="mt-8 text-[0.8rem] font-medium uppercase tracking-[0.24em]">Woven with intention</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/shop" size="lg" arrow>
              Discover the collection
            </ButtonLink>
            <ButtonLink href="/contact" size="lg" variant="outline">
              Get in touch
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </>
  )
}
