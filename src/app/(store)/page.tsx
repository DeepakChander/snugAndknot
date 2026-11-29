import HomeHero, { type HeroPanelView } from '@/components/home/HomeHero'
import Spotlight from '@/components/home/Spotlight'
import ProductRail, { type ProductList } from '@/components/home/ProductRail'
import Collections from '@/components/home/Collections'
import HomeFeature from '@/components/home/HomeFeature'
import Statement from '@/components/home/Statement'
import ClientReviews from '@/components/home/ClientReviews'
import ShowcaseReviews from '@/components/home/ShowcaseReviews'
import VideoWall from '@/components/home/VideoWall'
import ComingSoon, { type SoonDepartment } from '@/components/home/ComingSoon'
import HelpStrip from '@/components/home/HelpStrip'
import JournalCards from '@/components/home/JournalCards'
import Promises from '@/components/home/Promises'
import type { Metadata } from 'next'
import { getCollections, getLatestReviews, getProducts, getStoreSettings } from '@/server/catalog'
import JsonLd from '@/components/seo/JsonLd'
import { organizationLd, websiteLd } from '@/lib/seo'
import { JOURNAL } from '@/lib/journal'
import { buildWall } from '@/lib/video'
import type { HomeSections, Product } from '@/types/commerce'
import { DEPARTMENT_TITLES, openDepartments, type Department } from '@/lib/categories'

export const metadata: Metadata = { alternates: { canonical: '/', types: { 'application/rss+xml': [{ url: '/journal/feed.xml', title: 'Snug&Knot Journal' }] } } }

/** Rows of pieces hold this many at most. */
const RAIL_MAX = 12
/** A row with fewer pieces in stock than this is topped up with sold-out ones, so it does not look broken. */
const RAIL_MIN = 4

/** Whether a piece can be bought: no variants, or at least one in stock (the product card's own rule). */
const inStock = (p: Product) => p.variants.length === 0 || p.variants.some((v) => v.available)

/** In-stock pieces first (in the order given), sold-out ones only to reach RAIL_MIN. */
function railOf(list: Product[]): Product[] {
  const available = list.filter(inStock)
  const soldOut = list.filter((p) => !inStock(p))
  return [...available, ...soldOut.slice(0, Math.max(0, RAIL_MIN - available.length))].slice(0, RAIL_MAX)
}

/**
 * The home page, top to bottom: hero, the promises line, In focus (one piece set large), New in,
 * the campaign band, the shop's statement, Collections, the video wall, customer reviews, Coming
 * soon, Before you buy and the Journal. The rows of pieces and the quiet sections take turns, so
 * the page is never one grid after another. Each section after the hero can be switched off in
 * Admin → Settings → Home page (the video wall under Video wall), and each stays out of the page
 * on its own while it has nothing real to show: no piece out of stock in focus, no collection or
 * campaign band that would open on an empty page.
 */
export default async function HomePage() {
  const [products, collections, latest, settings] = await Promise.all([
    getProducts({ sort: 'featured' }),
    getCollections(),
    getLatestReviews(6),
    getStoreSettings(),
  ])
  // A setting saved before the switches existed has none: every section shows.
  const on = (k: keyof HomeSections) => settings.homepage.sections?.[k] ?? true
  const open = openDepartments(settings.store)

  const forDept = (d: Department) => products.filter((p) => p.gender === d || (d !== 'kids' && p.gender === 'unisex'))
  const firstImage = (list: Product[]) => list.find((p) => p.images[0])?.images[0].src ?? ''

  // Hero panels from the admin, in order. A panel with no photograph of its own that links to a
  // department shows one of that department's pieces; a panel with no photograph at all is left out
  // (so Kids appears once it has one).
  const department = (href: string) => /^\/shop\/(men|women|kids)\/?$/.exec(href)?.[1] as Department | undefined
  const adminPanels = (settings.homepage.heroPanels ?? []).filter((p) => p.label.trim() && p.href)
  const heroPanels: HeroPanelView[] = adminPanels
    // A panel for a closed department goes with it.
    .filter((p) => !department(p.href) || open.includes(department(p.href)!))
    .map((p) => {
      const d = department(p.href)
      return { label: p.label, href: p.href, image: p.image || (d ? firstImage(forDept(d)) : '') }
    })
    // Over a campaign photograph the panels are only links, so they need no photograph of their own.
    .filter((p) => p.image || settings.homepage.heroImage)

  // Open departments with no pieces at all are said once, in "Coming soon", with their hero photograph.
  const soon: SoonDepartment[] = on('comingSoon')
    ? open
        .filter((d) => forDept(d).length === 0)
        .map((d) => ({ title: DEPARTMENT_TITLES[d], image: adminPanels.find((p) => department(p.href) === d)?.image ?? '' }))
    : []

  const byNewest = [...products].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

  // In focus: the first featured piece in stock (products come in featured order), else the first
  // bestseller in stock, else the newest piece in stock; with none in stock there is no section.
  const spotlight = on('spotlight')
    ? (products.find((p) => p.featured && inStock(p)) ?? products.find((p) => p.bestseller && inStock(p)) ?? byNewest.find(inStock))
    : undefined

  // New in: the latest pieces, leaving out the piece in focus just above it while at least RAIL_MIN
  // others remain; Bestsellers: the pieces marked Bestseller, in featured order. The Bestsellers tab
  // only when it is a list of its own (at least two, not the same as New in).
  const newest = railOf(spotlight && products.length - 1 >= RAIL_MIN ? byNewest.filter((p) => p.id !== spotlight.id) : byNewest)
  const best = railOf(products.filter((p) => p.bestseller))
  const sameAsNew = best.length === newest.length && best.every((p, i) => p.id === newest[i]?.id)
  const lists: ProductList[] = [
    { key: 'new', label: 'New in', href: '/shop?sort=newest', products: newest },
    ...(best.filter(inStock).length >= 2 && !sameAsNew ? [{ key: 'best', label: 'Bestsellers', href: '/shop', products: best }] : []),
  ]

  // The campaign band: the chosen collection, while it exists, has a photograph and has pieces on
  // sale (otherwise "Shop the edit" would open on an empty collection).
  const feature = settings.homepage.feature
  const featured = feature?.enabled ? collections.find((c) => c.handle === feature.collectionHandle && (feature.image || c.image)) : undefined
  const featuredPieces = featured ? featured.productIds.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p) : []

  // Video wall: nothing renders until the admin switches it on with at least one playable clip.
  const wall = settings.videos.enabled ? buildWall(settings.videos.items, products) : []

  return (
    <>
      <JsonLd data={[organizationLd(settings), websiteLd(settings)]} />
      <HomeHero home={settings.homepage} storeName={settings.store.name} panels={heroPanels} />
      {on('promises') ? <Promises /> : null}
      {spotlight ? <Spotlight product={spotlight} /> : null}
      {on('newIn') ? <ProductRail lists={lists} /> : null}
      {feature && featured && featuredPieces.length ? <HomeFeature feature={feature} collection={featured} pieces={featuredPieces} /> : null}
      {on('story') ? <Statement text={settings.homepage.manifesto ?? ''} storeName={settings.store.name} /> : null}
      {on('collections') ? <Collections collections={collections} products={products} /> : null}
      {wall.length ? <VideoWall heading={settings.videos.heading} intro={settings.videos.intro} ctaLabel={settings.videos.ctaLabel} ctaHref={settings.videos.ctaHref} items={wall} tabs departments={open} /> : null}
      {/* With no real reviews yet, the private client showcase link can preview the section with sample ones. */}
      {on('reviews') ? latest.reviews.length ? <ClientReviews reviews={latest.reviews} average={latest.average} count={latest.count} /> : <ShowcaseReviews /> : null}
      <ComingSoon departments={soon} />
      {on('help') ? <HelpStrip /> : null}
      {on('journal') ? <JournalCards posts={JOURNAL} /> : null}
    </>
  )
}
