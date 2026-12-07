import HomeHero, { type HeroPanelView } from '@/components/home/HomeHero'
import ProductRail, { type ProductList } from '@/components/home/ProductRail'
import CraftBand from '@/components/home/CraftBand'
import Collections from '@/components/home/Collections'
import HomeFeature from '@/components/home/HomeFeature'
import Statement from '@/components/home/Statement'
import ClientReviews from '@/components/home/ClientReviews'
import ShowcaseReviews from '@/components/home/ShowcaseReviews'
import VideoWall from '@/components/home/VideoWall'
import InstagramReels from '@/components/home/InstagramReels'
import ComingSoon, { type SoonDepartment } from '@/components/home/ComingSoon'
import HelpStrip from '@/components/home/HelpStrip'
import PhotoGallery from '@/components/home/PhotoGallery'
import Promises from '@/components/home/Promises'
import ShopByCategory, { type CategoryCard } from '@/components/home/ShopByCategory'
import type { Metadata } from 'next'
import { getCollections, getLatestReviews, getProducts, getStoreSettings } from '@/server/catalog'
import JsonLd from '@/components/seo/JsonLd'
import { sampleReviews } from '@/server/showcase'
import { organizationLd, websiteLd } from '@/lib/seo'
import { buildWall } from '@/lib/video'
import { heroCopy } from '@/lib/hero-copy'
import { DEPARTMENT_IMAGES, siteImage, siteImagesOf } from '@/lib/site-images'
import type { HomeSections, Product } from '@/types/commerce'
import { DEPARTMENT_TITLES, HOME_LIVING, openDepartments, type Department } from '@/lib/categories'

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
 * The home page, top to bottom: hero (the banner photograph under the headline, any more banners from
 * the admin, then a slow line of words), Shop by category (Men, Women,
 * Kids, Home & Living), the promises line, New in, About Snug & Knot (a short introduction linking to About),
 * the campaign band, the shop's statement, Collections, the Instagram reels (links from Admin →
 * Settings → Home page → Instagram reels), the video wall, customer reviews, Coming soon, Before you
 * buy and the lookbook (a grid of photographs). Every photograph can be changed in the admin. The rows of pieces and the quiet sections take turns, so
 * the page is never one grid after another. Each section after the hero can be switched off in
 * Admin → Settings → Home page (the video wall under Video wall), and each stays out of the page
 * on its own while it has nothing real to show: no piece out of stock in focus, no collection or
 * campaign band that would open on an empty page.
 */
export default async function HomePage() {
  const [products, collections, latest, settings] = await Promise.all([
    getProducts({ sort: 'featured' }),
    getCollections(),
    getLatestReviews(10),
    getStoreSettings(),
  ])
  // A setting saved before the switches existed has none: every section shows.
  const on = (k: keyof HomeSections) => settings.homepage.sections?.[k] ?? true
  const open = openDepartments(settings.store)
  // The hero's words and photographs, with earlier built-in ones brought up to date (see heroCopy).
  const home = heroCopy(settings.homepage)
  const images = siteImagesOf(settings.images)

  const forDept = (d: Department) => products.filter((p) => p.gender === d || (d !== 'kids' && p.gender === 'unisex'))
  const firstImage = (list: Product[]) => list.find((p) => p.images[0])?.images[0].src ?? ''

  // Hero panels from the admin, in order. A panel with no photograph of its own that links to a
  // department shows one of that department's pieces; a panel with no photograph at all is left out
  // (so Kids appears once it has one).
  const department = (href: string) => /^\/shop\/(men|women|kids)\/?$/.exec(href)?.[1] as Department | undefined
  const adminPanels = (home.heroPanels ?? []).filter((p) => p.label.trim() && p.href)
  const heroPanels: HeroPanelView[] = adminPanels
    // A panel for a closed department goes with it.
    .filter((p) => !department(p.href) || open.includes(department(p.href)!))
    .map((p) => {
      const d = department(p.href)
      return { label: p.label, href: p.href, image: p.image || (d ? firstImage(forDept(d)) : '') }
    })
    // Over a campaign photograph the panels are only links, so they need no photograph of their own.
    .filter((p) => p.image || home.heroImage)

  // Open departments with no pieces at all are said once, in "Coming soon", with their hero photograph.
  const soon: SoonDepartment[] = on('comingSoon')
    ? open
        .filter((d) => forDept(d).length === 0)
        .map((d) => ({ title: DEPARTMENT_TITLES[d], image: adminPanels.find((p) => department(p.href) === d)?.image ?? '' }))
    : []

  // Shop by category: the open departments in menu order (Men, Women, Kids), each with its hero panel
  // photograph from the admin (the default department photograph while it has none), then Home & Living.
  const categoryCards: CategoryCard[] = [
    ...open.map((d) => ({
      title: DEPARTMENT_TITLES[d],
      href: `/shop/${d}`,
      image: adminPanels.find((p) => department(p.href) === d)?.image || DEPARTMENT_IMAGES[d],
      cta: `Explore ${DEPARTMENT_TITLES[d]}`,
    })),
    { title: HOME_LIVING.title, href: HOME_LIVING.href, image: siteImage(settings.images, 'homeLiving'), cta: 'Explore Home' },
  ]

  const byNewest = [...products].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

  // New in: the latest pieces; Bestsellers: the pieces marked Bestseller, in featured order. The
  // Bestsellers tab only when it is a list of its own (at least two, not the same as New in).
  const newest = railOf(byNewest)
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

  // While there are no approved reviews: the admin's reviews marked as real customers' words.
  const entered = !latest.reviews.length && settings.showcase.onSite ? sampleReviews(settings.showcase, products, { onlyReal: true }) : { reviews: [], average: 0, count: 0 }

  // Video wall: nothing renders until the admin switches it on with at least one playable clip.
  const wall = settings.videos.enabled ? buildWall(settings.videos.items, products) : []

  return (
    <>
      <JsonLd data={[organizationLd(settings), websiteLd(settings)]} />
      <HomeHero home={home} storeName={settings.store.name} panels={heroPanels} tiles={!on('shopCategories')} />
      {on('shopCategories') ? <ShopByCategory cards={categoryCards} /> : null}
      {on('promises') ? <Promises /> : null}
      {on('newIn') ? <ProductRail lists={lists} /> : null}
      {on('workshop') ? <CraftBand image={images.homeAbout} /> : null}
      {feature && featured && featuredPieces.length ? <HomeFeature feature={feature} collection={featured} pieces={featuredPieces} /> : null}
      {on('story') ? <Statement text={settings.homepage.manifesto ?? ''} storeName={settings.store.name} /> : null}
      {on('collections') ? <Collections collections={collections} products={products} /> : null}
      {settings.reels.enabled ? <InstagramReels reels={settings.reels} instagram={settings.store.social.instagram} /> : null}
      {wall.length ? <VideoWall heading={settings.videos.heading} intro={settings.videos.intro} ctaLabel={settings.videos.ctaLabel} ctaHref={settings.videos.ctaHref} items={wall} tabs departments={open} /> : null}
      {/* With no approved reviews yet: the admin's reviews marked real; otherwise only the private
          preview link shows the admin's reviews. */}
      {on('reviews') ? (
        latest.reviews.length ? (
          <ClientReviews reviews={latest.reviews} average={latest.average} count={latest.count} />
        ) : entered.count ? (
          <ClientReviews reviews={entered.reviews} average={entered.average} count={entered.count} />
        ) : (
          <ShowcaseReviews />
        )
      ) : null}
      <ComingSoon departments={soon} />
      {on('help') ? <HelpStrip /> : null}
      {on('gallery') ? <PhotoGallery photos={[images.gallery1, images.gallery2, images.gallery3, images.gallery4, images.gallery5]} /> : null}
    </>
  )
}
