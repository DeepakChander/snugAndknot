import type { SiteSettings } from '@/types/commerce'
import { SAMPLE_REVIEWS } from '@/lib/showcase'
import { EMPTY_SITE_IMAGES } from '@/lib/site-images'

/**
 * Defaults for every admin-editable setting. Stored values are deep-merged over
 * these, so adding a new field here never breaks an existing database.
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  store: {
    name: 'Snug&Knot',
    tagline: 'Everyday clothing for men, women and kids.',
    description: 'Trendy, comfortable, premium everyday clothing for men, women and kids.',
    email: 'support@snugandknot.com',
    phone: '+91-9355704093',
    whatsapp: '+91-9355704093',
    address: { street: '', city: '', state: '', zip: '', country: 'India' },
    social: {
      instagram: 'https://instagram.com/snugandknot',
      pinterest: 'https://pinterest.com/snugandknot',
      tiktok: 'https://tiktok.com/@snugandknot',
      twitter: 'https://twitter.com/snugandknot',
      linkedin: 'https://www.linkedin.com/company/snug-and-knot/',
    },
    departments: { men: true, women: true, kids: true },
    marketplaces: [],
  },
  commerce: {
    currency: 'USD',
    locale: 'en-US',
    freeShippingThreshold: 150,
    standardShippingRate: 8,
    expressShippingRate: 18,
    taxRate: 0,
    returnWindowDays: 30,
    deliveryEstimate: '3–7 working days',
    refundDays: 7,
    freeReturns: false,
    pointsPerDollar: 1,
    codEnabled: true,
    onlinePaymentsEnabled: false,
    baseCountries: [],
    extraCurrencies: [],
  },
  announcement: {
    enabled: true,
    messages: [
      'Free shipping on orders over {free-shipping}',
      'Delivery in 3–7 working days',
      '30-day returns on unworn pieces',
    ],
    link: '/shop',
  },
  reviews: {
    moderation: 'manual',
  },
  homepage: {
    sections: { workshop: true, shopCategories: true, gallery: true, newIn: true, collections: true, reviews: true, journal: true, promises: true, story: true, help: true },
    heroImage: '/images/site/hero-rail.jpg',
    heroSlides: [],
    feature: { enabled: true, collectionHandle: 'coastal-escape', image: '', ctaLabel: 'Shop the edit' },
    heroPanels: [
      { label: 'Women', href: '/shop/women', image: '/images/site/women.jpg' },
      { label: 'Men', href: '/shop/men', image: '/images/site/men.jpg' },
      { label: 'Kids', href: '/shop/kids', image: '/images/site/kids.jpg' },
    ],
    // The same words as HERO_COPY in lib/hero-copy.ts.
    heroWordsEdited: false,
    heroEyebrow: 'Snug & Knot · The new edit',
    heroTitle: 'Soft by nature. *Sharp by design.*',
    heroSubtitle: 'Knitwear and everyday pieces for men, women and kids, cut clean and made to be worn on repeat.',
    primaryCtaLabel: 'Explore collection',
    primaryCtaHref: '/collections',
    secondaryCtaLabel: 'Our story',
    secondaryCtaHref: '/about',
    manifesto:
      'Everyday clothing for men, women and kids that is easy to wear and made to last: well-cut basics and seasonal pieces, chosen with *care*.',
  },
  seo: {
    title: 'Snug & Knot | Premium Fashion for Men, Women & Kids',
    description:
      'Discover Snug & Knot — thoughtfully designed fashion for men, women and kids. Experience modern style, everyday comfort and quality craftsmanship. Designed by us. Made by us.',
    // 1200×630, the size link previews expect: three of the real pieces side by side.
    ogImage: '/images/og/snugandknot.jpg',
  },
  // The client showcase: no secret link until the admin makes one. The samples show on the live
  // home page (each tagged Sample) until the first real review is approved.
  showcase: { enabled: false, token: '', onSite: true, reviews: SAMPLE_REVIEWS },
  // Every site photograph on its built-in one until the admin picks another (Admin → Settings → Site images).
  images: EMPTY_SITE_IMAGES,
  // The home page's Instagram reels: the shop's two reels to start with (Admin → Settings → Home page → Instagram reels).
  reels: {
    enabled: true,
    eyebrow: 'Seen on Instagram',
    title: 'Worn in *real life.*',
    text: 'Real people, real rooms, the same knits you see here. Tag @snugandknot to be featured.',
    links: ['https://www.instagram.com/reel/DgkLrxTAbpr/', 'https://www.instagram.com/reel/DgNkG8EIAnT/'],
  },
  // On by default: invoices start by themselves once the business name, address and GSTIN are filled in.
  invoice: {
    enabled: true,
    legalName: '',
    address: '',
    gstin: '',
    state: '',
    phone: '',
    email: '',
    prefix: 'SK',
    hsn: '6110',
    gstRate: 5,
    higherGstRate: 18,
    higherRateAbove: 2500,
    exportGst: 'lut',
    lutArn: '',
    bank: '',
    declaration: 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
  },
  // The size guide shown on product pages and /size-guide; edited in Settings → Size guide.
  // Parcels go out from Delhi. The days keep to the "3–7 working days" the shop promises everywhere else.
  delivery: {
    enabled: true,
    shipsFrom: 'Delhi',
    cutoffHour: 14,
    packingDays: 0,
    workingDays: [1, 2, 3, 4, 5, 6],
    holidays: [],
    rules: [
      // Gurugram, Faridabad, Noida and Ghaziabad by PIN code: they are in Haryana and Uttar Pradesh.
      { name: 'Delhi NCR', states: ['DL'], pins: ['121', '122', '2010', '2013'], minDays: 3, maxDays: 4, deliver: true },
      { name: 'North India', states: ['CH', 'HP', 'HR', 'PB', 'RJ', 'UK', 'UP'], pins: [], minDays: 3, maxDays: 5, deliver: true },
      { name: 'West and Central India', states: ['DH', 'GA', 'GJ', 'MH', 'MP'], pins: [], minDays: 4, maxDays: 6, deliver: true },
      { name: 'East India', states: ['BR', 'CG', 'JH', 'OD', 'WB'], pins: [], minDays: 4, maxDays: 6, deliver: true },
      { name: 'South India', states: ['AP', 'KA', 'KL', 'PY', 'TN', 'TS'], pins: [], minDays: 5, maxDays: 7, deliver: true },
      { name: 'North-East, Kashmir, Ladakh and islands', states: ['AN', 'AR', 'AS', 'JK', 'LA', 'LD', 'ML', 'MN', 'MZ', 'NL', 'SK', 'TR'], pins: [], minDays: 6, maxDays: 7, deliver: true },
    ],
    otherMinDays: 3,
    otherMaxDays: 7,
  },
  sizeGuide: {
    charts: [
      {
        id: 'knitwear',
        name: 'Knitwear',
        unit: 'in',
        kind: 'body',
        columns: ['Chest', 'Waist', 'Hips'],
        rows: [
          { size: 'XS', values: ['32–34', '24–26', '34–36'] },
          { size: 'S', values: ['34–36', '26–28', '36–38'] },
          { size: 'M', values: ['38–40', '30–32', '38–40'] },
          { size: 'L', values: ['40–42', '32–34', '40–42'] },
          { size: 'XL', values: ['42–44', '34–36', '42–44'] },
          { size: 'XXL', values: ['44–46', '36–38', '44–46'] },
        ],
      },
    ],
    howTo: [
      { label: 'Chest', text: 'Measure around the fullest part of your chest, keeping the tape level under your arms.', image: '' },
      { label: 'Waist', text: 'Measure around your natural waistline, the narrowest part of your torso.', image: '' },
      { label: 'Hips', text: 'Stand with feet together and measure around the fullest part of your hips.', image: '' },
    ],
    fitNote: 'Between sizes? Our cardigans have a relaxed cut — take your usual size, or size down for a closer fit. Knit tees are cut athletic; size up for a looser drape.',
  },
  // The home page video wall stays hidden until it is switched on with at least one playable clip.
  videos: {
    enabled: false,
    heading: '#SnugAndKnot',
    intro: 'Show us how you wear yours. Tag @snugandknot and #SnugAndKnot for a chance to be featured here.',
    ctaLabel: 'Follow @snugandknot',
    ctaHref: 'https://instagram.com/snugandknot',
    items: [],
  },
}

export function mergeSettings<T extends object>(base: T, override: unknown): T {
  if (!override || typeof override !== 'object' || Array.isArray(override)) return base
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) }
  for (const [k, v] of Object.entries(override as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k]
    if (b && typeof b === 'object' && !Array.isArray(b) && v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = mergeSettings(b as object, v)
    } else if (v !== undefined && k in (base as object)) {
      out[k] = v
    }
  }
  return out as T
}
