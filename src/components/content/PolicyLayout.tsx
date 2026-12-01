'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { scrollToTarget } from '@/lib/motion/lenis'
import { accent } from '@/lib/accent'
import { cn } from '@/lib/format'

export interface PolicyNavItem {
  id: string
  label: string
}

/**
 * The shared frame of the policy pages (Shipping & returns, Privacy, Terms): a quiet centred
 * header with a hairline under it, then the page's contents in a sticky list on the left that
 * follows the reading position, and the text on the right. On a phone the contents sit above the
 * text in two columns.
 */
export default function PolicyLayout({ eyebrow, title, intro, nav, children }: { eyebrow: string; title: string; intro?: string; nav: PolicyNavItem[]; children: ReactNode }) {
  const [active, setActive] = useState(nav[0]?.id)

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (visible) setActive(visible.target.id)
      },
      { rootMargin: '-25% 0px -65% 0px' }
    )
    nav.forEach((n) => {
      const el = document.getElementById(n.id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [nav])

  return (
    <>
      <section className="border-b border-ink/10 bg-bone pt-nav text-ink">
        <div className="container-wide pb-14 pt-14 text-center md:pb-20 md:pt-20">
          <p className="sk-rise text-eyebrow text-stone">{eyebrow}</p>
          <h1 className="sk-rise mt-5 font-serif text-[clamp(2.9rem,7vw,5.4rem)] font-normal leading-[0.98] [animation-delay:100ms]">{accent(title)}</h1>
          {intro ? <p className="sk-rise mx-auto mt-5 max-w-xl text-[0.98rem] leading-relaxed text-stone [animation-delay:180ms]">{intro}</p> : null}
          <span aria-hidden className="sk-rise mx-auto mt-8 block h-px w-14 bg-burgundy/70 [animation-delay:240ms]" />
        </div>
      </section>

      <div className="bg-ivory pb-24 text-ink md:pb-28">
        <div className="container-wide grid gap-10 pt-10 md:pt-16 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-20">
          <nav aria-label="On this page" className="lg:sticky lg:top-[calc(var(--nav-offset)+2rem)] lg:self-start">
            <p className="text-[0.68rem] font-medium uppercase tracking-[0.22em] text-stone">In this section</p>
            <ol className="mt-4 grid grid-cols-2 gap-x-5 lg:grid-cols-1">
              {nav.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => scrollToTarget(`#${n.id}`, -110)}
                    aria-current={active === n.id ? 'true' : undefined}
                    className={cn(
                      'relative block w-full border-b border-ink/10 py-2.5 text-left text-[0.8rem] transition-colors lg:pl-4',
                      active === n.id ? 'text-ink lg:before:absolute lg:before:inset-y-2 lg:before:left-0 lg:before:w-px lg:before:bg-ink' : 'text-stone hover:text-ink'
                    )}
                  >
                    {n.label}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div className="min-w-0 max-w-[46rem]">{children}</div>
        </div>
      </div>
    </>
  )
}

/** A part opener: the small numbered label, a serif heading and the paragraph under it. */
export function PolicyPart({ id, label, title, children, className }: { id: string; label: string; title: string; children?: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn('scroll-mt-32 border-b border-ink/10 pb-10', className)}>
      <p className="text-[0.68rem] font-medium uppercase tracking-[0.24em] text-stone">{label}</p>
      <h2 className="mt-3 font-serif text-[clamp(2rem,3.6vw,2.6rem)] font-normal leading-[1.08]">{title}</h2>
      <div className="mt-4 space-y-3 leading-relaxed text-ink/70">{children}</div>
    </section>
  )
}

/** One numbered section of the text. */
export function PolicySection({ id, number, title, children }: { id: string; number: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 border-b border-ink/10 py-10">
      <p className="text-[0.68rem] font-medium uppercase tracking-[0.22em] text-burgundy">{number}</p>
      <h3 className="mt-2 font-serif text-[clamp(1.6rem,2.6vw,2rem)] font-normal leading-[1.15]">{title}</h3>
      <div className="mt-4 space-y-3 leading-relaxed text-ink/70 [&_strong]:font-medium [&_strong]:text-ink">{children}</div>
    </section>
  )
}

/** A figure on a card: a small label, the value in the serif and a note. */
export function PolicyFact({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="border border-ink/10 bg-bone/60 p-5">
      <p className="text-[0.66rem] uppercase tracking-[0.16em] text-stone">{label}</p>
      <p className="mt-1.5 font-serif text-[1.75rem] leading-tight">{value}</p>
      <p className="text-[0.66rem] uppercase tracking-[0.16em] text-stone">{note}</p>
    </div>
  )
}

/** A highlighted note with a serif lead line. */
export function PolicyCallout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="my-5 border-l-2 border-burgundy bg-bone px-6 py-5">
      <p className="font-serif text-[1.4rem] leading-snug text-ink">{title}</p>
      <p className="mt-1.5 text-[0.92rem] leading-relaxed text-ink/70">{children}</p>
    </div>
  )
}
