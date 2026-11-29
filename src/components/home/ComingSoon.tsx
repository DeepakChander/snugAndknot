import Image from 'next/image'
import NewsletterForm from '@/components/chrome/NewsletterForm'

export interface SoonDepartment {
  title: string
  /** The department's hero panel photograph, when the admin set one. */
  image: string
}

/** "Women", "Women and Kids", "Women, Men and Kids". */
export function joinTitles(titles: string[]): string {
  return titles.length < 2 ? (titles[0] ?? '') : `${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}`
}

/**
 * The open departments that have no pieces yet, said once instead of a row of empty category
 * tiles: their photographs (the hero panels'), a line and an email sign-up, the same one the
 * empty category pages use. Left out while every open department has pieces.
 */
export default function ComingSoon({ departments }: { departments: SoonDepartment[] }) {
  if (!departments.length) return null
  const names = joinTitles(departments.map((d) => d.title))
  const photos = departments.filter((d) => d.image).slice(0, 2)

  return (
    <section id="coming-soon" aria-labelledby="coming-soon-title" className="scroll-mt-[calc(var(--nav-offset)+1rem)] bg-ivory py-[clamp(3rem,6vw,5rem)] text-ink">
      <div className={`container-wide grid items-center gap-8 md:gap-12 ${photos.length ? 'md:grid-cols-2' : ''}`}>
        {photos.length ? (
          // One photograph sits landscape, two sit side by side, so the band stays about a screen tall.
          <div className={`grid gap-3 ${photos.length === 2 ? 'max-w-[38rem] grid-cols-2' : ''}`}>
            {photos.map((d) => (
              <div key={d.title} className={`relative overflow-hidden bg-bone ${photos.length === 2 ? 'aspect-[3/4]' : 'aspect-[4/3]'}`}>
                <Image src={d.image} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover object-top" unoptimized={d.image.startsWith('/api/media/')} />
                <span className="absolute bottom-3 left-3 bg-ivory px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em]">{d.title}</span>
              </div>
            ))}
          </div>
        ) : null}
        <div className={photos.length ? 'max-w-lg' : 'mx-auto max-w-xl text-center'}>
          <p className="text-eyebrow text-stone">Coming soon</p>
          <h2 id="coming-soon-title" className="mt-3 font-serif text-[clamp(2rem,3.4vw,3rem)] leading-[1.04]">
            {names}, <em>on the way</em>
          </h2>
          <p className="mt-4 text-[0.98rem] leading-relaxed text-stone">
            We are adding pieces for {names.toLowerCase()} now. Leave your email and we will tell you the day they arrive.
          </p>
          <NewsletterForm source="home-coming-soon" tone="light" cta="Notify me" className="mt-6 max-w-md text-left" />
        </div>
      </div>
    </section>
  )
}
