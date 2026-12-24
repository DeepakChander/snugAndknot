/**
 * Domain types shared by the server (repositories, API routes) and the UI.
 * Everything here is JSON-serialisable: dates are ISO strings, money is a number in
 * the store currency.
 */

import type { SiteImages } from '@/lib/site-images'

export type Gender = 'men' | 'women' | 'kids' | 'unisex'
export type ProductStatus = 'active' | 'draft' | 'archived'

export interface ProductImage {
  src: string
  alt: string
  width?: number
  height?: number
  /**
   * The colour this photo shows (a name from the product's colours). Choosing that colour on the
   * product page shows its photos. Empty: the photo is shown for every colour.
   */
  color?: string
}

export interface ColorSwatch {
  name: string
  hex: string
}

export interface ProductDetails {
  fabric?: string
  fit?: string
  care?: string
  sustainability?: string
  features?: string[]
  /**
   * Pieces that are the same style in other colours share this name (Admin → product → Colours): the
   * product page shows their colours beside this one's, each linking to that piece.
   */
  colorGroup?: string
  /**
   * Videos of the piece (Admin → product → Videos), in order: uploaded from the computer
   * (/api/media/vid_…) or links (.mp4/.webm/.mov file, YouTube, Instagram). Shown centred under the
   * photos on the product page; an uploaded video or file plays on its own, muted and looping.
   */
  videos?: string[]
  /** Older single video, from before a product could have several. Read with productVideos(). */
  video?: string
  /** The HSN code printed on GST invoices for this piece. Empty: the default in Settings → Invoices. */
  hsn?: string
  /** The size chart for this piece (Settings → Size guide). Empty or unknown: the first chart. */
  sizeChart?: string
  /** "Sale ends in …" countdown (Admin → product → Sale countdown). It only shows the time; prices do not change when it ends. */
  saleTimer?: { on: boolean; endsAt: string }
}

/** Another colour of the same style: a piece in the same colour group. */
export interface ColorSibling {
  handle: string
  title: string
  color: ColorSwatch
  available: boolean
}

/** A price in one of the store's additional currencies. */
export interface CurrencyPrice {
  price: number
  compareAtPrice: number | null
}

/**
 * Prices in the additional currencies, keyed by ISO code (e.g. { INR: { price: 11999, compareAtPrice: null } }).
 * The base currency's price lives in `price` / `compareAtPrice` as before.
 */
export type PriceBook = Record<string, CurrencyPrice>

export interface Variant {
  id: string
  title: string
  sku: string
  size: string | null
  color: string | null
  price: number
  compareAtPrice: number | null
  inventory: number
  available: boolean
  position: number
  /** Overrides of the product's additional-currency prices for this variant only. */
  prices: PriceBook
}

export interface Product {
  id: string
  handle: string
  title: string
  description: string
  details: ProductDetails
  vendor: string
  productType: string
  gender: Gender
  category: string
  tags: string[]
  price: number
  compareAtPrice: number | null
  /** Prices in the additional currencies. A currency missing here is not sold in that currency yet. */
  prices: PriceBook
  images: ProductImage[]
  colors: ColorSwatch[]
  sizes: string[]
  featured: boolean
  isNew: boolean
  bestseller: boolean
  status: ProductStatus
  seoTitle: string | null
  seoDescription: string | null
  variants: Variant[]
  rating: number
  reviewCount: number
  createdAt: string
  updatedAt: string
}

export interface Category {
  slug: string
  title: string
  description: string
  image: string
  position: number
  /** Optional short pill beside the name on the home grid, e.g. "3XL TO 6XL". Empty for none. */
  badge: string
  /** Whether the category gets a tile in the home page's "Shop by category" grid. */
  showOnHome: boolean
  /** Men, Women or Kids; '' for an older category that belongs to no department. */
  department: CategoryDepartment
  /** Optional heading the category sits under in the menu, e.g. "Topwear" or "Boys". */
  group: string
  /** Listed in the navigation menu (once it has active pieces). */
  showInMenu: boolean
}

export type CategoryDepartment = '' | 'men' | 'women' | 'kids'

export interface Collection {
  id: string
  handle: string
  title: string
  subtitle: string
  description: string
  image: string
  productIds: string[]
  featured: boolean
  position: number
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected'
export type ReviewFit = 'small' | 'true' | 'large'

/** Where a review came from: written on the site, or real feedback the owner received elsewhere. */
export type ReviewSource = 'site' | 'whatsapp' | 'instagram' | 'marketplace' | 'email' | 'in-person'

export interface Review {
  id: string
  productId: string
  /** Set only on reviews loaded for the admin panel; public reviews never carry account ids. */
  userId?: string | null
  author: string
  rating: number
  title: string
  body: string
  fit: ReviewFit | null
  verified: boolean
  status: ReviewStatus
  /** 'site' unless the owner added it from WhatsApp, Instagram and so on (then never verified). */
  source: ReviewSource
  helpful: number
  adminReply: string | null
  /** Photos of the customer wearing the piece, added by the admin with the review (image URLs). */
  photos: string[]
  createdAt: string
}

export interface RatingSummary {
  average: number
  count: number
  /** Index 0 = one-star count … index 4 = five-star count. */
  distribution: [number, number, number, number, number]
  fit: { small: number; true: number; large: number }
}

export interface Coupon {
  code: string
  type: 'percentage' | 'fixed'
  value: number
  minPurchase: number
  description: string
  expiresAt: string | null
  active: boolean
  usageLimit: number | null
  usedCount: number
  /**
   * The code in the additional currencies: the fixed amount off (fixed codes) and the minimum spend.
   * A fixed code with no amount for a currency cannot be used in it.
   */
  amounts: Record<string, { value: number | null; minPurchase: number }>
}

/** A discount code suggested to a shopper for their bag, with amounts in the bag's currency. */
export interface CouponOffer {
  code: string
  description: string
  type: Coupon['type']
  value: number
  /** What the code takes off this bag; 0 while `spendMore` is above 0. */
  saving: number
  /** How much more to spend before the code can be used; 0: it can be used now. */
  spendMore: number
}

/** 'pending_payment': paid online, stock held, waiting for the payment to be confirmed. Customers never see it. */
export type OrderStatus = 'pending_payment' | 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentMethod = 'cod' | 'razorpay'
export type PaymentStatus = 'pending' | 'paid' | 'refunded'
export type ShippingMethod = 'standard' | 'express'

export interface Address {
  firstName: string
  lastName: string
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
  country: string
  phone?: string
}

export interface OrderItem {
  id: string
  productId: string | null
  variantId: string | null
  handle: string
  title: string
  image: string
  size: string | null
  color: string | null
  price: number
  quantity: number
}

export interface Order {
  id: string
  orderNumber: string
  userId: string | null
  email: string
  customerName: string
  status: OrderStatus
  paymentMethod: string
  paymentStatus: PaymentStatus
  shippingMethod: ShippingMethod
  /** ISO code of the currency every amount on this order is in. */
  currency: string
  subtotal: number
  shipping: number
  discount: number
  tax: number
  total: number
  couponCode: string | null
  shippingAddress: Address
  trackingNumber: string | null
  /** The customer's own note from checkout. */
  notes: string | null
  /** Staff-only notes. Present only on orders loaded for the admin panel. */
  adminNotes?: string | null
  pointsEarned: number
  /** Whether those points have been given yet: on delivery (cash on delivery) or on payment (online). */
  pointsGranted: boolean
  placedAt: string
  confirmedAt: string | null
  shippedAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  /** When an online payment was confirmed. Null for cash on delivery and for unpaid online orders. */
  paidAt: string | null
  /** Razorpay's payment id (pay_…), once paid online. */
  paymentReference: string | null
  /** A business buyer's GSTIN and name, given at checkout for a GST invoice. Null for everyone else. */
  buyerGstin: string | null
  buyerBusiness: string | null
  /** The GST invoice, once issued (when the order is confirmed and invoices are switched on). */
  invoiceNumber: string | null
  invoiceIssuedAt: string | null
  items: OrderItem[]
}

/**
 * A GST tax invoice as it was issued: every figure and both parties' details are saved with the
 * order, so the invoice reads the same later even if prices, settings or the address change.
 */
export interface Invoice {
  number: string
  /** ISO date-time it was issued. */
  issuedAt: string
  orderNumber: string
  orderDate: string
  currency: string
  paymentTerms: string
  paymentReference: string | null
  seller: InvoiceParty
  buyer: InvoiceParty
  shipTo: InvoiceParty
  /** Where the goods go, e.g. "Madhya Pradesh (23)". */
  placeOfSupply: string
  /** Seller and place of supply are in different states: IGST instead of CGST + SGST. */
  interState: boolean
  /** Prices already included GST (the tax was taken out of them), or it was added at checkout. */
  taxIncluded: boolean
  /** Export endorsement printed on the invoice (absent on invoices issued before exports were handled). */
  endorsement?: string | null
  /** Letter of Undertaking reference (ARN) for a zero-rated export. */
  lut?: string | null
  lines: InvoiceLine[]
  taxable: number
  cgst: number
  sgst: number
  igst: number
  total: number
  quantity: number
  bank: string[]
  declaration: string
}

export interface InvoiceParty {
  name: string
  lines: string[]
  gstin: string | null
  state: string
  stateCode: string | null
  phone?: string
  email?: string
}

export interface InvoiceLine {
  description: string
  details: string[]
  hsn: string
  quantity: number
  /** Taxable value of one piece (after any discount, without GST). */
  rate: number
  taxable: number
  gstRate: number
  tax: number
  /** Shipping is a line without a quantity in pieces. */
  shipping?: boolean
}

export type ReturnStatus = 'pending' | 'approved' | 'rejected' | 'received' | 'refunded'
export type ReturnReason = 'wrong-size' | 'defective' | 'not-as-described' | 'changed-mind' | 'other'

export interface ReturnRequest {
  id: string
  orderId: string
  orderNumber: string
  userId: string | null
  status: ReturnStatus
  reason: ReturnReason
  comments: string | null
  items: { orderItemId: string; title: string; quantity: number; price: number; image: string }[]
  refundAmount: number
  /** The order's currency, which the refund is in. */
  currency: string
  createdAt: string
}

export type UserRole = 'customer' | 'admin'
export type LoyaltyTier = 'thread' | 'stitch' | 'weave' | 'tapestry'

export interface PublicUser {
  id: string
  email: string
  name: string
  role: UserRole
  points: number
  tier: LoyaltyTier
  phone: string | null
  createdAt: string
}

export interface CartLine {
  /** Stable line id: `${variantId}` */
  id: string
  productId: string
  variantId: string
  handle: string
  title: string
  image: string
  price: number
  size: string | null
  color: string | null
  quantity: number
}

export interface Quote {
  /** The currency every amount in the quote is in. */
  currency: string
  lines: (CartLine & { available: number; lineTotal: number })[]
  subtotal: number
  discount: number
  shipping: number
  tax: number
  total: number
  /** GST already inside the total (the shop is GST-registered), or null. */
  gst: { mode: 'domestic' | 'export-lut' | 'export-igst'; tax: number; rates: { rate: number; tax: number }[] } | null
  coupon: Coupon | null
  couponError: string | null
  /** Codes to suggest while none is applied. Only the bag's own quote carries them. */
  offers?: CouponOffer[]
  freeShippingRemaining: number
  issues: string[]
}

export type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'rating'

/* ─────────────────────────── Settings ─────────────────────────── */

export interface StoreSettings {
  name: string
  tagline: string
  description: string
  email: string
  phone: string
  /** The number shoppers can message on WhatsApp (the floating button). Empty: the help menu shows instead. */
  whatsapp: string
  address: { street: string; city: string; state: string; zip: string; country: string }
  social: { instagram: string; pinterest: string; tiktok: string; twitter: string; linkedin: string }
  /** Departments open in the shop. A closed one is gone from the menus, the home page and the shop. */
  departments: { men: boolean; women: boolean; kids: boolean }
  /** Where else the shop sells (Myntra, Amazon …): the footer's "Also on" row. Empty: no row. */
  marketplaces: Marketplace[]
}

/** The shop's own store on a marketplace. */
export interface Marketplace {
  name: string
  url: string
  /** The marketplace's logo, uploaded by the owner (its official "available on" artwork). Empty: the name. */
  logo: string
}

/** An additional currency the shop sells in, with its own prices, shipping and points. */
export interface CurrencySettings {
  code: string
  locale: string
  freeShippingThreshold: number
  standardShippingRate: number
  expressShippingRate: number
  pointsPerUnit: number
  /** ISO 3166 country codes (e.g. IN) whose shoppers see this currency first. */
  countries: string[]
  /** Also shown first in every country not listed under another currency or the base currency (at most one currency). */
  otherCountries?: boolean
}

export interface CommerceSettings {
  /** The base currency: every price, rate and threshold below is in it. */
  currency: string
  /** Countries whose shoppers keep the base currency (e.g. IN), even when another currency covers every other country. */
  baseCountries?: string[]
  locale: string
  freeShippingThreshold: number
  standardShippingRate: number
  expressShippingRate: number
  /** Percent, e.g. 8.875 */
  taxRate: number
  returnWindowDays: number
  /** How long delivery takes, as shoppers read it ("3–7 working days"). Empty: not stated. */
  deliveryEstimate: string
  /** Working days from a return passing its check to the refund being issued. */
  refundDays: number
  /** Return shipping is on the shop for every return (otherwise only for damaged, faulty or wrong items). */
  freeReturns: boolean
  pointsPerDollar: number
  codEnabled: boolean
  /**
   * Offer Razorpay at checkout. In the admin this is the owner's switch; on the storefront it is true
   * only while the switch is on AND the Razorpay keys are set on the server.
   */
  onlinePaymentsEnabled: boolean
  /** More currencies, each priced separately by the owner (e.g. INR next to USD). */
  extraCurrencies: CurrencySettings[]
}

export interface AnnouncementSettings {
  enabled: boolean
  messages: string[]
  link: string
}

export interface ReviewSettings {
  moderation: 'manual' | 'auto'
}

/** One photograph panel of the home hero, e.g. Women → /shop/women. */
export interface HeroPanel {
  label: string
  href: string
  /** Empty: a photograph of one of the department's pieces (for a /shop/<department> link). */
  image: string
}

/** Which home page sections show (the hero always does; the video wall has its own switch). */
export interface HomeSections {
  /** About Snug & Knot: the short band after New in that introduces the shop, linking to About. (Key kept from when it was the workshop band.) */
  workshop: boolean
  /** Shop by category: large photograph cards (Men, Women, Kids while they have pieces, then Home & Living) right after the hero. Optional: older saves have none and show it. */
  shopCategories?: boolean
  /** The lookbook: a grid of photographs near the end of the page (Admin → Settings → Site images). */
  gallery: boolean
  newIn: boolean
  collections: boolean
  reviews: boolean
  /** No longer on the home page (the photo grid took its place); kept so older saves still pass. The journal itself is at /journal. */
  journal: boolean
  promises: boolean
  /** The shop's statement (About the shop) set large between the rows of pieces. */
  story: boolean
  /** Size guide, care and contact links. */
  help: boolean
}

/** The campaign band on the home page: one of the shop's collections, set large. */
export interface HomeFeature {
  enabled: boolean
  /** The collection it shows (its name, line, description and pieces). */
  collectionHandle: string
  /** Optional photograph in place of the collection's own. */
  image: string
  ctaLabel: string
}

/** One more banner in the home hero's slideshow, after the campaign photograph. */
export interface HeroSlide {
  /** Wide photograph (about 16:9). */
  image: string
  /** Optional portrait photograph for phones (about 4:5); empty: the wide one, cropped. */
  mobileImage: string
  eyebrow: string
  /** `*words*` are set in the italic serif. */
  title: string
  subtitle: string
  ctaLabel: string
  ctaHref: string
}

export interface HomepageSettings {
  sections: HomeSections
  /** A wide campaign photograph across the whole hero (the department panels sit on it). Empty: the panels. */
  heroImage: string
  /** More banners after the campaign photograph: with two or more in all, the hero is a slideshow. */
  heroSlides?: HeroSlide[]
  feature: HomeFeature
  /** Side-by-side photograph panels at the top of the home page (a panel with no label is hidden). */
  heroPanels: HeroPanel[]
  /** The admin has edited the words below: show them exactly as saved (see heroCopy). */
  heroWordsEdited?: boolean
  heroEyebrow: string
  heroTitle: string
  heroSubtitle: string
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
  manifesto: string
}

export interface SeoSettings {
  title: string
  description: string
  ogImage: string
}

/** One clip on the video wall. `url` is a video file, a YouTube link or an Instagram post or reel. */
export interface VideoWallItem {
  id: string
  url: string
  /** Still shown before the clip plays. Optional: YouTube and Instagram show their own cover. */
  poster: string
  caption: string
  /** Who made it, e.g. "@handle". */
  credit: string
  /** '' for none: then it shows only under All on the home page. */
  department?: '' | 'men' | 'women' | 'kids'
  productIds: string[]
}

export interface VideoWallSettings {
  enabled: boolean
  heading: string
  intro: string
  ctaLabel: string
  ctaHref: string
  items: VideoWallItem[]
}

export interface SiteSettings {
  store: StoreSettings
  commerce: CommerceSettings
  announcement: AnnouncementSettings
  reviews: ReviewSettings
  homepage: HomepageSettings
  seo: SeoSettings
  videos: VideoWallSettings
  showcase: ShowcaseSettings
  images: SiteImages
  reels: ReelsSettings
  invoice: InvoiceSettings
  sizeGuide: SizeGuideSettings
  delivery: DeliverySettings
}

/** One size chart: a measurement per size, e.g. Chest, Length, Shoulder, Sleeve. */
export interface SizeChart {
  /** Stable id a product points at (details.sizeChart). */
  id: string
  /** Shown when there is more than one chart, e.g. "Men's knitwear". */
  name: string
  /** The unit the numbers are typed in; shoppers can switch to the other one. */
  unit: 'in' | 'cm'
  /** 'garment': measured on the piece. 'body': the shopper measures themself. */
  kind: 'garment' | 'body'
  /** Column headings after Size, e.g. ["Chest", "Length", "Shoulder", "Sleeve"]. */
  columns: string[]
  /** One row per size; values line up with the columns ("44", "32–34"). */
  rows: { size: string; values: string[] }[]
}

export interface SizeGuideSettings {
  /** The first chart is the default for products that pick none. */
  charts: SizeChart[]
  /** "How to measure": one step per measurement. Empty image: the built-in drawing for it, when there is one. */
  howTo: { label: string; text: string; image: string }[]
  /** Fit advice under the table. Empty: none. */
  fitNote: string
}

/**
 * GST tax invoices (Admin → Settings → Invoices). Private: never sent to the storefront. While
 * switched off no invoice is issued; switching on needs the business name, address and GSTIN.
 */
export interface InvoiceSettings {
  enabled: boolean
  /** The registered business name, as on the GST certificate. */
  legalName: string
  /** The registered address, one line per line. */
  address: string
  gstin: string
  /** The registered state's name (its code comes from the GSTIN). */
  state: string
  phone: string
  email: string
  /** Start of every invoice number: SK → SK/26-27/1, SK/26-27/2 … (restarts each April). */
  prefix: string
  /** HSN code for pieces that have none of their own (6110: knitted jerseys and pullovers). */
  hsn: string
  /** GST rate in percent. */
  gstRate: number
  /** A higher rate for pieces whose price (without GST) is above `higherRateAbove`. 0: not used. */
  higherGstRate: number
  higherRateAbove: number
  /**
   * Orders delivered outside India: 'lut' = zero-rated under a Letter of Undertaking (no GST in the
   * price), 'igst' = IGST paid and claimed back later (GST stays in the price).
   */
  exportGst: 'lut' | 'igst'
  /** The LUT's ARN, printed on zero-rated export invoices. */
  lutArn: string
  /** Bank details printed at the bottom, one line per line. Empty: not printed. */
  bank: string
  declaration: string
}

/** The home page's Instagram reels section: a short heading, then the links, in order, two to a row. */
export interface ReelsSettings {
  enabled: boolean
  /** Small line above the heading; '' hides it. */
  eyebrow: string
  /** The heading; `*words*` become the italic accent. '' hides it. */
  title: string
  /** One line under the heading; '' hides it. */
  text: string
  /** Instagram reel or post links, YouTube links, or .mp4 / .webm / .mov files. */
  links: string[]
}

/**
 * The client showcase: reviews the admin writes for the home page's reviews section while the shop
 * has no approved reviews. Through the secret link they all show; on the live site only the ones the
 * admin has marked as a real customer's words (`real`), shown like any review. The token is never
 * sent to the storefront.
 */
export interface ShowcaseSettings {
  enabled: boolean
  /** The secret in the link (?showcase=…). Empty: no link yet. */
  token: string
  /**
   * Show the reviews marked real on the live home page while the shop has no approved reviews. The
   * first real review approved in Admin → Reviews replaces them.
   */
  onSite: boolean
  /** The reviews (Admin → Settings → Home page → Customer reviews). */
  reviews: ShowcaseReview[]
}

/** One review of the client showcase. It is not stored with the site's own reviews and never counts towards a rating. */
export interface ShowcaseReview {
  id: string
  author: string
  rating: number
  title: string
  body: string
  /** Shown this many days before today. */
  daysAgo: number
  /** The piece it is shown under; empty, or a piece that no longer exists: shown without a piece. */
  productHandle: string
  /** A real customer's words, entered by the admin: only these show on the live site. Unset: a placeholder to replace. */
  real?: boolean
  /** Photos of the customer wearing the piece (image URLs). */
  photos?: string[]
}

/** One row of the delivery rules: how long parcels take to these states and PIN codes. */
export interface DeliveryRule {
  /** For the admin only ("South India"). */
  name: string
  /** State codes (see src/lib/india.ts). */
  states: string[]
  /** PIN codes, or their first digits for an area ("1220"). They win over states. */
  pins: string[]
  /** Working days, from–to. */
  minDays: number
  maxDays: number
  /** Off: the shop does not deliver there. */
  deliver: boolean
}

/** Estimated delivery dates by PIN code (Admin → Settings → Delivery dates). */
export interface DeliverySettings {
  /** Show the "Estimated delivery date" check on products. */
  enabled: boolean
  /** Where parcels are sent from, as shoppers read it. Empty: not shown. */
  shipsFrom: string
  /** Orders from this hour (0–24, India time) count from the next working day. 24: no cut-off. */
  cutoffHour: number
  /** Working days to pack an order, added to every rule. */
  packingDays: number
  /** Days that count: 0 Sunday … 6 Saturday. */
  workingDays: number[]
  /** Days that do not count (YYYY-MM-DD). */
  holidays: string[]
  rules: DeliveryRule[]
  /** Working days for anywhere no rule covers. */
  otherMinDays: number
  otherMaxDays: number
}

/** The answer for one PIN code (/api/delivery). Dates are YYYY-MM-DD; empty when the shop does not deliver there. */
export interface DeliveryEstimate {
  pin: string
  place: string
  deliver: boolean
  from: string
  to: string
  minDays: number
  maxDays: number
}

export type SettingsKey = keyof SiteSettings
