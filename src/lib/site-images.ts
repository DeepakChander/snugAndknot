/**
 * The site's own photographs, one slot per place they appear, each changeable in Admin → Settings →
 * Site images. A slot left empty shows its built-in photograph. The department photographs (Men,
 * Women, Kids) and the hero banner are set in Admin → Settings → Home page instead, with the hero.
 *
 * Built-in photographs: Unsplash (Unsplash License, or Unsplash+ for the shop's licensed ones); sources
 * in docs/photo-credits.md.
 */

export interface SiteImageSlot {
  key: string
  /** The page it appears on, used to group the slots in the admin. */
  page: string
  label: string
  /** Where it shows and what shape suits it. */
  hint: string
  src: string
  /** Preview shape in the admin. */
  aspect: string
}

export const SITE_IMAGES = [
  { key: 'homeAbout', page: 'Home page', label: 'About Snug & Knot', hint: 'Beside the short introduction after New in. Portrait or square.', src: '/images/site/friends.jpg', aspect: 'aspect-[4/5]' },
  { key: 'homeLiving', page: 'Home page', label: 'Home & Living card', hint: 'The fourth Shop by category card, and the top of the Home & Living page. Portrait.', src: '/images/categories/home-living.jpg', aspect: 'aspect-[4/5]' },
  { key: 'gallery1', page: 'Home page', label: 'Lookbook, large photograph', hint: 'The large photograph of the lookbook grid near the end of the page. Portrait.', src: '/images/site/lookbook-fur.jpg', aspect: 'aspect-[4/5]' },
  { key: 'gallery2', page: 'Home page', label: 'Lookbook, photograph 2', hint: 'Square crop.', src: '/images/site/lookbook-olive.jpg', aspect: 'aspect-square' },
  { key: 'gallery3', page: 'Home page', label: 'Lookbook, photograph 3', hint: 'Square crop.', src: '/images/site/lookbook-mono.jpg', aspect: 'aspect-square' },
  { key: 'gallery4', page: 'Home page', label: 'Lookbook, photograph 4', hint: 'Square crop.', src: '/images/site/lookbook-milan.jpg', aspect: 'aspect-square' },
  { key: 'gallery5', page: 'Home page', label: 'Lookbook, photograph 5', hint: 'Square crop.', src: '/images/site/lookbook-neon.jpg', aspect: 'aspect-square' },
  { key: 'aboutHero', page: 'About', label: 'Top of the page', hint: 'Full width behind the title. Wide, with calm space at the lower left.', src: '/images/about/stock/about-hero.jpg', aspect: 'aspect-[16/9]' },
  { key: 'aboutMaking', page: 'About', label: 'How it is made, large', hint: 'Beside "How it is made". Portrait.', src: '/images/about/stock/knitting-hands.jpg', aspect: 'aspect-[4/5]' },
  { key: 'aboutYarn', page: 'About', label: 'How it is made, small 1', hint: 'Square crop.', src: '/images/about/stock/yarn-cones.jpg', aspect: 'aspect-square' },
  { key: 'aboutSpools', page: 'About', label: 'How it is made, small 2', hint: 'Square crop.', src: '/images/about/stock/spools.jpg', aspect: 'aspect-square' },
  { key: 'aboutQuality', page: 'About', label: 'Quality', hint: 'Beside the quality list. Portrait or square.', src: '/images/about/stock/hand-finishing.jpg', aspect: 'aspect-[4/5]' },
  { key: 'aboutVision', page: 'About', label: 'Our vision (background)', hint: 'Dimmed behind "Our vision". Wide.', src: '/images/about/knitting-row.jpg', aspect: 'aspect-[16/9]' },
  { key: 'contact', page: 'Contact', label: 'Beside the form', hint: 'Portrait.', src: '/images/site/street-arches.jpg', aspect: 'aspect-[4/5]' },
  { key: 'sizeGuide', page: 'Size guide', label: 'Beside the size table', hint: 'Portrait, shown on computers.', src: '/images/site/mannequins.jpg', aspect: 'aspect-[3/4]' },
  { key: 'care', page: 'Care guide', label: 'Top of the page', hint: 'Beside the title.', src: '/images/site/knit-white.jpg', aspect: 'aspect-[4/5]' },
  { key: 'signIn', page: 'Sign in', label: 'Sign-in window', hint: 'Beside the sign-in and create-account form. Portrait.', src: '/images/site/shopping.jpg', aspect: 'aspect-[4/5]' },
  { key: 'notFound', page: 'Page not found', label: 'Page not found', hint: 'Beside the "page not found" words.', src: '/images/site/seaside.jpg', aspect: 'aspect-[4/5]' },
  { key: 'adminLogin', page: 'Admin sign-in', label: 'Admin sign-in', hint: 'Beside the admin sign-in form. Portrait.', src: '/images/site/studio.jpg', aspect: 'aspect-[4/5]' },
] as const satisfies readonly SiteImageSlot[]

export type SiteImageKey = (typeof SITE_IMAGES)[number]['key']
/** The admin's choice per slot; '' keeps the built-in photograph. */
export type SiteImages = Record<SiteImageKey, string>

export const SITE_IMAGE_KEYS = SITE_IMAGES.map((s) => s.key) as SiteImageKey[]
export const EMPTY_SITE_IMAGES = Object.fromEntries(SITE_IMAGE_KEYS.map((k) => [k, ''])) as SiteImages
const BUILT_IN = Object.fromEntries(SITE_IMAGES.map((s) => [s.key, s.src])) as Record<SiteImageKey, string>

/** The photograph a slot shows: the admin's, or the built-in one. */
export function siteImage(images: Partial<SiteImages> | undefined, key: SiteImageKey): string {
  return images?.[key]?.trim() || BUILT_IN[key]
}

/** Every slot resolved, for a client component that needs several. */
export function siteImagesOf(images: Partial<SiteImages> | undefined): SiteImages {
  return Object.fromEntries(SITE_IMAGE_KEYS.map((k) => [k, siteImage(images, k)])) as SiteImages
}

/**
 * The department photographs and the hero banner. Earlier built-in photographs a store still has saved
 * (never changed in the admin) show the current ones; a photograph the admin chose stays.
 */
export const DEPARTMENT_IMAGES = { women: '/images/site/women.jpg', men: '/images/site/men.jpg', kids: '/images/site/kids.jpg' } as const
export const HERO_BANNER = { image: '/images/site/hero-rail.jpg', mobile: '/images/site/hero-rail-tall.jpg' } as const
const RETIRED: Record<string, string> = {
  '/images/hero/women.webp': DEPARTMENT_IMAGES.women,
  '/images/hero/men.webp': DEPARTMENT_IMAGES.men,
  '/images/hero/kids.webp': DEPARTMENT_IMAGES.kids,
  '/images/hero/hero-girl-boy.jpg': HERO_BANNER.image,
  '/images/hero/campaign.webp': HERO_BANNER.image,
}
export const currentImage = (src: string): string => RETIRED[src] ?? src
