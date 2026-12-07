import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import NewsletterForm from '@/components/chrome/NewsletterForm'
import { getStoreSettings } from '@/server/catalog'
import { pageMeta } from '@/lib/seo'
import { HOME_LIVING } from '@/lib/categories'
import { siteImage } from '@/lib/site-images'

export async function generateMetadata(): Promise<Metadata> {
  // A "coming soon" page: kept out of search results (and the sitemap) until it has pieces.
  return pageMeta(await getStoreSettings(), {
    title: HOME_LIVING.title,
    description: 'Home & Living from Snug & Knot is on the way: soft, considered pieces for the home. Leave your email to hear the day it opens.',
    path: HOME_LIVING.href,
    robots: { index: false, follow: true },
  })
}

/**
 * Home & Living: in the menu, the footer and the home page's categories before the shop has pieces
 * for it. Until then this page says it is on the way, with the same email sign-up as the other
 * departments that are opening soon.
 */
export default async function HomeLivingPage() {
  const photo = siteImage((await getStoreSettings()).images, 'homeLiving')
  return (
    <section aria-labelledby="home-living-title" className="bg-ivory pb-[clamp(4rem,8vw,7rem)] pt-[calc(var(--nav-h)+var(--announce-h,0px))] text-ink">
      <div className="container-wide grid items-center gap-10 pt-10 md:grid-cols-2 md:gap-16 md:pt-16">
        <div className="relative aspect-[4/5] overflow-hidden bg-parchment">
          <Image src={photo} alt={photo === '/images/categories/home-living.jpg' ? 'A calm room with linen curtains, potted plants and books on the windowsill' : ''} unoptimized={photo.startsWith('/api/media/')} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="max-w-lg">
          <p className="text-eyebrow text-stone">Coming soon</p>
          <h1 id="home-living-title" className="mt-3 font-serif text-[clamp(2.6rem,5vw,4.4rem)] leading-[1.02]">
            Home &amp; <em>Living</em>
          </h1>
          <p className="mt-5 text-[1rem] leading-relaxed text-stone">
            The same comfort you wear, for the rooms you live in. We are putting together soft, considered pieces for the home, and will open this part of the shop soon.
          </p>
          <p className="mt-3 text-[1rem] leading-relaxed text-stone">Leave your email and we will tell you the day it opens.</p>
          <NewsletterForm source="home-living" tone="light" cta="Notify me" className="mt-7 max-w-md" />
          <Link href="/collections" className="mt-8 inline-block border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Explore the collections
          </Link>
        </div>
      </div>
    </section>
  )
}
