import Link from 'next/link'
import { accent } from '@/lib/accent'

/**
 * A quiet pause between the rows of pieces: the shop's own statement about itself (Admin →
 * Settings → Home page → About the shop), set large with no photograph, and a link to the About
 * page. Left out while the statement is empty.
 */
export default function Statement({ text, storeName }: { text: string; storeName: string }) {
  if (!text.trim()) return null
  return (
    <section aria-labelledby="statement-title" className="bg-bone py-[clamp(4rem,9vw,8rem)] text-ink">
      <div className="container-wide">
        <div className="mx-auto max-w-[56rem] text-center">
          <h2 id="statement-title" className="text-eyebrow text-stone">
            About {storeName}
          </h2>
          <p className="mt-6 text-balance font-serif text-[clamp(1.9rem,3.6vw,3.3rem)] leading-[1.12] tracking-[-0.01em]">{accent(text.trim())}</p>
          <Link href="/about" className="mt-9 inline-block border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Our story
          </Link>
        </div>
      </div>
    </section>
  )
}
