import Image from 'next/image'
import Link from 'next/link'
import { formatDate } from '@/lib/format'
import type { JournalPost } from '@/lib/journal'

/**
 * The Journal, kept short: the latest story as a photograph card, and the next two as plain
 * lines with a small picture beside it.
 */
export default function JournalCards({ posts }: { posts: JournalPost[] }) {
  if (!posts.length) return null
  const [lead, ...rest] = posts
  // Each separator travels with the item after it, so a wrapped line never ends on a lone dot.
  const meta = (p: JournalPost) => (
    <span className="flex flex-wrap gap-x-2 text-[0.68rem] uppercase tracking-[0.12em] text-stone">
      {[p.tag, formatDate(p.date), p.readTime].map((bit, i) => (
        <span key={i}>
          {i ? (
            <span aria-hidden className="mr-2">
              ·
            </span>
          ) : null}
          {bit}
        </span>
      ))}
    </span>
  )

  return (
    <section aria-labelledby="journal-title" className="bg-ivory py-[clamp(3rem,6vw,5rem)] text-ink">
      <div className="container-wide">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-eyebrow text-stone">Stories</p>
            <h2 id="journal-title" className="mt-2 font-serif text-[clamp(1.75rem,2.6vw,2.4rem)] leading-[1.05]">
              The <em>journal</em>
            </h2>
          </div>
          <Link href="/journal" className="shrink-0 border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            All stories
          </Link>
        </div>
        <div className="mt-6 grid gap-8 md:grid-cols-[1.15fr_1fr] md:gap-10">
          <Link href={`/journal/${lead.slug}`} className="group block">
            <span className="relative block aspect-[16/9] overflow-hidden bg-parchment">
              <Image src={lead.image} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]" />
            </span>
            <span className="mt-4 block">{meta(lead)}</span>
            <h3 className="mt-2 font-serif text-[clamp(1.4rem,2vw,1.85rem)] leading-[1.15] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{lead.title}</h3>
          </Link>
          {rest.length ? (
            <ul className="flex flex-col divide-y divide-ink/10 border-y border-ink/10 md:self-start">
              {rest.slice(0, 2).map((p) => (
                <li key={p.slug}>
                  <Link href={`/journal/${p.slug}`} className="group flex items-center gap-4 py-5">
                    <span className="relative block h-20 w-20 shrink-0 overflow-hidden bg-parchment md:h-24 md:w-24">
                      <Image src={p.image} alt="" fill sizes="96px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      {meta(p)}
                      <h3 className="mt-1.5 text-[1.02rem] leading-snug group-hover:underline group-hover:underline-offset-4">{p.title}</h3>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  )
}
