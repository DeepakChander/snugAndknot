import 'server-only'
import { z } from 'zod'
import { MAX_PRODUCT_VIDEOS, MAX_WALL_PRODUCTS, MAX_WALL_VIDEOS, WALL_DEPARTMENTS, detectVideo } from '@/lib/video'
import { SHOWCASE_MAX } from '@/lib/showcase'
import { MAX_REELS } from '@/lib/reels'
import { SITE_IMAGE_KEYS } from '@/lib/site-images'
import { isIndia, isValidGstin, normalizeGstin, normalizePin } from '@/lib/invoice'
import { INDIA_STATES } from '@/lib/india'
import { SIZE_LIMITS } from '@/lib/size-guide'
import { REVIEW_PHOTOS_MAX } from '@/lib/review-source'

const VIDEO_URL_HELP = 'Upload a video, or use an https:// link to an .mp4, .webm or .mov file, a YouTube video or Short, or an Instagram post or reel'

/**
 * Removes characters that are invisible but dangerous in stored text: control characters
 * (other than tab and line breaks) and the Unicode direction overrides used to disguise text
 * ("gnp.exe" shown as "exe.png"). Also normalises to NFC so look-alike sequences compare equal.
 * HTML needs no stripping here: React escapes every value it renders.
 */
const UNSAFE_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g
export const cleanText = (v: string) => v.normalize('NFC').replace(UNSAFE_CHARS, '')
const text = () => z.string().overwrite(cleanText)
const trimmed = (max: number) => text().trim().max(max)
const required = (max: number, label = 'This field') => text().trim().min(1, `${label} is required`).max(max)
export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address').max(254)
const money = z.coerce.number().finite().min(0).max(1_000_000).transform((n) => Math.round(n * 100) / 100)
const currencyCode = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'Use a 3-letter ISO currency code')

/** Prices in the additional currencies: { INR: { price, compareAtPrice } }. */
const priceBookSchema = z
  .record(currencyCode, z.object({ price: money, compareAtPrice: money.nullable().default(null) }))
  .refine((b) => Object.keys(b).length <= 10, 'At most 10 currencies')
  .default({})

const handle = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Handle must be at least 2 characters')
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens')
/** A path on this site: "/x", but not "//host" or "/\\host" (browsers treat both as another site). */
const isLocalPath = (v: string) => /^\/(?![\/\\])[^\s\\]*$/.test(v)
/** Outside photo hosts the shop can show and resize (src/lib/image-loader.ts). */
const IMAGE_HOSTS = ['images.unsplash.com', 'images.pexels.com']
const isAllowedImageUrl = (v: string) => {
  try {
    const u = new URL(v)
    if (u.protocol !== 'https:' || u.username || u.password) return false
    // Images uploaded to Cloudinary (src/server/cloudinary.ts): its image delivery addresses only.
    if (u.hostname === 'res.cloudinary.com') return /^\/[A-Za-z0-9_-]+\/image\/upload\//.test(u.pathname)
    return IMAGE_HOSTS.includes(u.hostname)
  } catch {
    return false
  }
}
/** Uploaded or bundled images ("/images/…", "/api/media/…", Cloudinary uploads) or https photos from the allowed hosts. */
const imageUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => v === '' || isLocalPath(v) || isAllowedImageUrl(v), 'Upload the image, or use a /path or an https://images.unsplash.com or images.pexels.com URL')
const isHttps = (v: string) => {
  try {
    const u = new URL(v)
    return u.protocol === 'https:' && !u.username && !u.password
  } catch {
    return false
  }
}
/** Where a button or banner may send people: a page on this site or an https:// address. Never javascript:, data: or the like. */
const linkUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || isLocalPath(v) || isHttps(v), 'Use a /path on this site or an https:// address')
const httpsUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || isHttps(v), 'Use a full https:// address')

/** The most common passwords that still meet the length rule. */
const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd', 'p@ssw0rd', 'p@ssword',
  '12345678', '123456789', '1234567890', '0123456789', '87654321', '11111111', '00000000', '12341234',
  'qwertyui', 'qwertyuiop', 'qwerty123', 'qwerty12', '1q2w3e4r', '1q2w3e4r5t', 'zaq12wsx', 'asdfghjkl',
  'iloveyou', 'iloveyou1', 'sunshine', 'princess', 'football', 'baseball', 'welcome1', 'welcome123',
  'letmein1', 'abc12345', 'abcd1234', 'admin123', 'administrator', 'trustno1', 'superman', 'starwars',
  'whatever', 'computer', 'michelle', 'jennifer', 'sweetheart', 'snugandknot', 'snugknot',
])
const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(200, 'Use at most 200 characters')
  .refine((v) => !COMMON_PASSWORDS.has(v.toLowerCase()), 'That password is too common. Choose something harder to guess.')
  .refine((v) => new Set(v).size >= 4, 'Use a less repetitive password')

/**
 * A mobile number for a new account: 8 to 15 digits, with or without the country code, and only
 * the characters people type in a phone number (digits, spaces, +, -, brackets, dots).
 */
export const PHONE_MESSAGE = 'Enter your mobile number (8 to 15 digits)'
export const phoneSchema = text()
  .trim()
  .min(1, 'Mobile number is required')
  .max(40, PHONE_MESSAGE)
  .refine((v) => /^[0-9+\-().\s]+$/.test(v), PHONE_MESSAGE)
  .refine((v) => {
    const digits = v.replace(/\D/g, '').length
    return digits >= 8 && digits <= 15
  }, PHONE_MESSAGE)

export const signupSchema = z
  .object({
    name: required(80, 'Name'),
    email: emailSchema,
    phone: phoneSchema,
    password: newPassword,
  })
  .refine((v) => v.password.toLowerCase() !== v.email && v.password.toLowerCase() !== v.email.split('@')[0], {
    path: ['password'],
    message: 'Your password cannot be your email address',
  })

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(200),
})

/** Sign in by email code: ask for a code, then send it back (with a name and mobile number when the account is new). */
export const otpRequestSchema = z.object({ email: emailSchema })
export const otpVerifySchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code from the email'),
  name: trimmed(80).optional(),
  /** Needed only when the code creates a new account; the route checks that. */
  phone: phoneSchema.optional(),
})

export const profileSchema = z.object({
  name: required(80, 'Name'),
  phone: trimmed(40).nullable().optional(),
})

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: newPassword,
})

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Choose a rating').max(5),
  title: required(120, 'Title'),
  body: text().trim().min(10, 'Tell us a little more (10+ characters)').max(4000),
  fit: z.enum(['small', 'true', 'large']).nullable().optional(),
})

/** Per-order caps: unpaid cash-on-delivery orders hold stock, so one order cannot empty the shelves. */
export const MAX_LINE_QTY = 10
export const MAX_ORDER_PIECES = 30
const lineSchema = z.object({
  variantId: required(120),
  quantity: z.coerce.number().int().min(1).max(MAX_LINE_QTY, `At most ${MAX_LINE_QTY} of one piece per order`),
})

export const quoteSchema = z.object({
  lines: z.array(lineSchema).max(20),
  couponCode: trimmed(40).nullable().optional(),
  shippingMethod: z.enum(['standard', 'express']).optional(),
  /** The currency the shopper sees. Unknown or unset: the base currency. */
  currency: currencyCode.optional(),
  /** Where the order will go (as picked at checkout): decides how GST applies. Unset: judged by the currency. */
  country: trimmed(80).optional(),
})

export const addressSchema = z.object({
  firstName: required(60, 'First name'),
  lastName: required(60, 'Last name'),
  line1: required(160, 'Address'),
  line2: trimmed(160).optional(),
  city: required(80, 'City'),
  state: required(80, 'State / region'),
  postalCode: required(20, 'Postal code'),
  country: required(80, 'Country'),
  phone: trimmed(40).optional(),
})

export const orderSchema = z.object({
  lines: z
    .array(lineSchema)
    .min(1, 'Your bag is empty')
    .max(20, 'At most 20 different pieces per order')
    .refine((l) => l.reduce((n, x) => n + x.quantity, 0) <= MAX_ORDER_PIECES, `Orders are limited to ${MAX_ORDER_PIECES} pieces. Contact us for larger orders.`),
  couponCode: trimmed(40).nullable().optional(),
  shippingMethod: z.enum(['standard', 'express']),
  email: emailSchema,
  address: addressSchema,
  notes: trimmed(500).nullable().optional(),
  paymentMethod: z.enum(['cod', 'razorpay']),
  /** The currency the shopper saw. It must be one the shop sells in, or the order is refused. */
  currency: currencyCode.optional(),
  /** A business buyer's details for a GST invoice (optional). */
  business: z
    .object({
      name: trimmed(120),
      gstin: z.string().transform(normalizeGstin).refine(isValidGstin, 'Check the GSTIN: 15 characters, as on the GST certificate'),
    })
    .nullable()
    .optional(),
}).superRefine((o, ctx) => {
  // An Indian PIN code is six digits; it also tells the state (and so the GST) when the state is unclear.
  if (isIndia(o.address.country) && !normalizePin(o.address.postalCode)) {
    ctx.addIssue({ code: 'custom', path: ['address', 'postalCode'], message: 'Enter the 6-digit PIN code' })
  }
  // Cash on delivery needs a number the courier can call (8 to 15 digits, with or without the country code).
  const digits = (o.address.phone ?? '').replace(/\D/g, '').length
  if (o.paymentMethod === 'cod' && (digits < 8 || digits > 15)) {
    ctx.addIssue({ code: 'custom', path: ['address', 'phone'], message: 'Add a mobile number: the courier needs it for cash on delivery' })
  }
})

/** What Razorpay Checkout hands the browser after a successful payment. */
export const paymentConfirmSchema = z.object({
  razorpayOrderId: z.string().trim().regex(/^order_[A-Za-z0-9]{6,40}$/, 'Invalid payment reference'),
  razorpayPaymentId: z.string().trim().regex(/^pay_[A-Za-z0-9]{6,40}$/, 'Invalid payment reference'),
  razorpaySignature: z.string().trim().regex(/^[a-f0-9]{64}$/, 'Invalid payment signature'),
})

export const paymentCancelSchema = z.object({
  razorpayOrderId: z.string().trim().regex(/^order_[A-Za-z0-9]{6,40}$/, 'Invalid payment reference'),
})

export const orderLookupSchema = z.object({
  orderNumber: required(40, 'Order number'),
  email: emailSchema,
})

export const returnSchema = z.object({
  orderId: required(80),
  items: z.array(z.object({ orderItemId: required(120), quantity: z.coerce.number().int().min(1).max(20) })).min(1),
  reason: z.enum(['wrong-size', 'defective', 'not-as-described', 'changed-mind', 'other']),
  comments: trimmed(1000).nullable().optional(),
})

export const newsletterSchema = z.object({
  email: emailSchema,
  source: trimmed(40).regex(/^[a-z0-9-]*$/i, 'Invalid source').optional(),
})

export const contactSchema = z.object({
  name: required(80, 'Name'),
  email: emailSchema,
  subject: trimmed(160).optional(),
  message: text().trim().min(10, 'Message must be at least 10 characters').max(5000),
})

export const stockAlertSchema = z.object({
  productId: required(120),
  variantId: trimmed(120).nullable().optional(),
  email: emailSchema,
})

/* ─────────────────────────── Admin ─────────────────────────── */

export const productSchema = z
  .object({
    handle,
    title: required(160, 'Title'),
    description: trimmed(8000),
    details: z
      .object({
        fabric: trimmed(300).optional(),
        fit: trimmed(300).optional(),
        care: trimmed(500).optional(),
        sustainability: trimmed(500).optional(),
        features: z.array(trimmed(200)).max(20).optional(),
        colorGroup: trimmed(60)
          .transform((v) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
          .optional(),
        video: trimmed(500)
          .refine((v) => v === '' || detectVideo(v) !== null, VIDEO_URL_HELP)
          .transform((v) => v || undefined)
          .optional(),
        videos: z
          .array(trimmed(500).refine((v) => v === '' || detectVideo(v) !== null, VIDEO_URL_HELP))
          .max(MAX_PRODUCT_VIDEOS, `At most ${MAX_PRODUCT_VIDEOS} videos per product`)
          .transform((list) => list.filter(Boolean))
          .optional(),
        hsn: trimmed(8)
          .refine((v) => v === '' || /^\d{4,8}$/.test(v), 'An HSN code is 4 to 8 digits')
          .transform((v) => v || undefined)
          .optional(),
        sizeChart: z
          .string()
          .trim()
          .max(40)
          .transform((v) => v || undefined)
          .optional(),
        saleTimer: z
          .object({ on: z.boolean(), endsAt: z.union([z.literal(''), z.iso.datetime({ offset: true })]) })
          .refine((t) => !t.on || t.endsAt !== '', { path: ['endsAt'], message: 'Choose when the sale ends' })
          .optional(),
      })
      .default({}),
    vendor: trimmed(80).default('Snug&Knot'),
    productType: trimmed(80).default(''),
    gender: z.enum(['men', 'women', 'kids', 'unisex']),
    category: trimmed(80).default(''),
    tags: z.array(trimmed(40)).max(40).default([]),
    price: money,
    compareAtPrice: money.nullable().default(null),
    prices: priceBookSchema,
    images: z
      .array(
        z.object({
          src: imageUrl.refine((v) => v.length > 0, 'Image URL is required'),
          alt: trimmed(300).default(''),
          width: z.number().int().positive().optional(),
          height: z.number().int().positive().optional(),
          // Which colour the photo shows; empty for every colour.
          color: trimmed(60)
            .transform((v) => v || undefined)
            .optional(),
        })
      )
      .max(40)
      .default([]),
    colors: z
      .array(z.object({ name: required(60, 'Colour name'), hex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Use a #RRGGBB colour') }))
      .max(20)
      .default([]),
    featured: z.boolean().default(false),
    isNew: z.boolean().default(false),
    bestseller: z.boolean().default(false),
    status: z.enum(['active', 'draft', 'archived']).default('draft'),
    seoTitle: trimmed(160).nullable().default(null),
    seoDescription: trimmed(320).nullable().default(null),
    variants: z
      .array(
        z.object({
          id: trimmed(120).optional(),
          title: trimmed(120).optional(),
          sku: required(80, 'SKU'),
          size: trimmed(40).nullable().default(null),
          color: trimmed(60).nullable().default(null),
          price: money,
          compareAtPrice: money.nullable().default(null),
          inventory: z.coerce.number().int().min(0).max(1_000_000),
          prices: priceBookSchema,
        })
      )
      .min(1, 'Add at least one variant')
      .max(100),
  })
  .superRefine((p, ctx) => {
    if (p.compareAtPrice !== null && p.compareAtPrice > 0 && p.compareAtPrice <= p.price) {
      ctx.addIssue({ code: 'custom', path: ['compareAtPrice'], message: 'Compare-at price must be higher than the price' })
    }
    const skus = new Set<string>()
    p.variants.forEach((v, i) => {
      const key = v.sku.toUpperCase()
      if (skus.has(key)) ctx.addIssue({ code: 'custom', path: ['variants', i, 'sku'], message: 'Duplicate SKU' })
      skus.add(key)
    })
  })

export const collectionSchema = z.object({
  handle,
  title: required(120, 'Title'),
  subtitle: trimmed(160).default(''),
  description: trimmed(2000).default(''),
  image: imageUrl.default(''),
  productIds: z.array(required(120)).max(200).default([]),
  featured: z.boolean().default(false),
  position: z.coerce.number().int().min(0).max(10_000).default(0),
})

/** Changing the main currency (Admin → Settings → Checkout & shipping). */
export const currencySwitchSchema = z.object({
  // A real ISO 4217 currency (Intl formats any three letters, so it cannot tell on its own).
  code: currencyCode.refine((c) => Intl.supportedValuesOf('currency').includes(c), 'Unknown currency code'),
  rate: z.coerce.number().finite().positive('Enter the exchange rate').max(1_000_000),
  rounding: z.enum(['exact', 'whole', 'ninety-nine']).default('whole'),
})

const productIds = z.array(z.string().trim().min(1).max(120)).min(1, 'Choose at least one product').max(200)

/** Quick actions from the admin's product list (one product or many). */
export const productActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('status'), ids: productIds, status: z.enum(['active', 'draft', 'archived']) }),
  z.object({ action: z.literal('delete'), ids: productIds }),
  // Every size of each product to 0.
  z.object({ action: z.literal('sold-out'), ids: productIds }),
  // Every size of each product that is at 0 back to `quantity`.
  z.object({ action: z.literal('restock'), ids: productIds, quantity: z.coerce.number().int().min(1).max(100_000) }),
  z.object({
    action: z.literal('inventory'),
    id: z.string().trim().min(1).max(120),
    variants: z.array(z.object({ id: z.string().trim().min(1).max(160), inventory: z.coerce.number().int().min(0).max(1_000_000) })).min(1).max(200),
  }),
  z
    .object({ action: z.literal('price'), id: z.string().trim().min(1).max(120), price: money, compareAtPrice: money.nullable().default(null), prices: priceBookSchema })
    .superRefine((p, ctx) => {
      const check = (price: number, compareAt: number | null, path: (string | number)[]) => {
        if (compareAt !== null && compareAt > 0 && compareAt <= price) ctx.addIssue({ code: 'custom', path, message: 'Compare-at price must be higher than the price' })
      }
      check(p.price, p.compareAtPrice, ['compareAtPrice'])
      for (const [code, cp] of Object.entries(p.prices)) check(cp.price, cp.compareAtPrice, ['prices', code, 'compareAtPrice'])
    }),
])

export const categorySchema = z.object({
  slug: handle,
  title: required(80, 'Title'),
  description: trimmed(1000).default(''),
  image: imageUrl.default(''),
  position: z.coerce.number().int().min(0).max(10_000).default(0),
  badge: trimmed(24).default(''),
  showOnHome: z.boolean().default(true),
  department: z.enum(['', 'men', 'women', 'kids']).default(''),
  group: trimmed(40).default(''),
  showInMenu: z.boolean().default(true),
})
  // A department's categories live at /shop/<department>/<rest of the slug>, so the slug starts with it.
  .refine((c) => !c.department || c.slug.startsWith(`${c.department}-`), {
    message: 'A category in a department needs a slug that starts with the department, e.g. men-shirts.',
    path: ['slug'],
  })

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, 'Code must be at least 3 characters')
      .max(40)
      .regex(/^[A-Z0-9_-]+$/, 'Use letters, numbers, _ or -'),
    type: z.enum(['percentage', 'fixed']),
    value: z.coerce.number().positive('Value must be greater than 0').max(1_000_000),
    minPurchase: money.default(0),
    description: trimmed(200).default(''),
    expiresAt: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
      .refine((v) => {
        const d = new Date(`${v}T00:00:00Z`)
        return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v)
      }, 'That date does not exist')
      .nullable()
      .default(null),
    active: z.boolean().default(true),
    usageLimit: z.coerce.number().int().positive().nullable().default(null),
    /** Per additional currency: the fixed amount off (fixed codes only) and the minimum spend. */
    amounts: z
      .record(currencyCode, z.object({ value: money.nullable().default(null), minPurchase: money.default(0) }))
      .default({}),
  })
  .refine((c) => c.type !== 'percentage' || c.value <= 100, { path: ['value'], message: 'A percentage cannot exceed 100' })

export const orderPatchSchema = z.object({
  status: z.enum(['placed', 'confirmed', 'shipped', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['pending', 'paid', 'refunded']).optional(),
  trackingNumber: trimmed(80).nullable().optional(),
  adminNotes: trimmed(2000).nullable().optional(),
})

/** Photos with a review: uploaded images (or site paths), at most REVIEW_PHOTOS_MAX, each once. */
const reviewPhotos = z
  .array(imageUrl.refine((v) => v !== '', 'Add the photo'))
  .max(REVIEW_PHOTOS_MAX, `At most ${REVIEW_PHOTOS_MAX} photos`)
  .transform((list) => [...new Set(list)])

/** A review the owner received off the site (Admin → Reviews → Add a review you received). */
export const receivedReviewSchema = z.object({
  productId: required(120, 'Piece'),
  author: required(60, 'Name'),
  rating: z.coerce.number().int().min(1, 'Choose 1 to 5 stars').max(5, 'Choose 1 to 5 stars'),
  title: trimmed(120).default(''),
  body: text().trim().min(10, 'Paste what the customer said (at least 10 characters)').max(2000),
  fit: z.enum(['small', 'true', 'large']).nullable().default(null),
  source: z.enum(['whatsapp', 'instagram', 'marketplace', 'email', 'in-person'], { message: 'Choose where the review came from' }),
  receivedOn: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-10-17')
    .refine((d) => !Number.isNaN(Date.parse(d)) && Date.parse(d) <= Date.now(), 'The date cannot be in the future')
    .nullable()
    .default(null),
  photos: reviewPhotos.default([]),
  // Showing a customer's words (and photos) needs their agreement.
  consent: z.literal(true, { message: 'Confirm the customer agreed to have this shown' }),
})

export const reviewPatchSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  adminReply: trimmed(2000).nullable().optional(),
  photos: reviewPhotos.optional(),
})

export const customerPatchSchema = z.object({
  role: z.enum(['customer', 'admin']).optional(),
  points: z.coerce.number().int().min(0).max(10_000_000).optional(),
})

export const messagePatchSchema = z.object({ status: z.enum(['new', 'read', 'archived']) })
export const returnPatchSchema = z.object({ status: z.enum(['pending', 'approved', 'rejected', 'received', 'refunded']) })

const wallItem = z
  .object({
    id: z.string().trim().regex(/^[A-Za-z0-9_-]{1,40}$/, 'Invalid id'),
    url: z.string().trim().min(1, 'Paste a video link').max(500).refine((v) => detectVideo(v) !== null, VIDEO_URL_HELP),
    poster: imageUrl.default(''),
    caption: trimmed(200).default(''),
    credit: trimmed(60).default(''),
    department: z.enum(WALL_DEPARTMENTS).default(''),
    productIds: z
      .array(required(120))
      .max(MAX_WALL_PRODUCTS, `Tag at most ${MAX_WALL_PRODUCTS} pieces in one video`)
      .default([])
      .transform((ids) => [...new Set(ids)]),
  })
export const videoWallSchema = z
  .object({
    enabled: z.boolean(),
    heading: trimmed(60),
    intro: trimmed(300),
    ctaLabel: trimmed(40),
    ctaHref: httpsUrl,
    items: z.array(wallItem).max(MAX_WALL_VIDEOS, `At most ${MAX_WALL_VIDEOS} videos`),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>()
    v.items.forEach((it, i) => {
      if (seen.has(it.id)) ctx.addIssue({ code: 'custom', path: ['items', i, 'id'], message: 'Duplicate video id' })
      seen.add(it.id)
    })
  })

const nonNegative = z.coerce.number().finite().min(0).max(1_000_000)
export const settingsSchemas = {
  store: z.object({
    name: required(80, 'Store name'),
    tagline: trimmed(200),
    description: trimmed(500),
    email: emailSchema,
    phone: trimmed(40),
    // wa.me needs the full international number: 8 to 15 digits with the country code.
    whatsapp: trimmed(24)
      .refine((v) => v === '' || /^\+?[\d\s().-]+$/.test(v), 'Use digits, with the country code (e.g. +91 93557 04093)')
      .refine((v) => v === '' || (v.replace(/\D/g, '').length >= 8 && v.replace(/\D/g, '').length <= 15), 'Use the full number with the country code (e.g. +91 93557 04093)')
      .optional(),
    address: z.object({
      street: trimmed(160),
      city: trimmed(80),
      state: trimmed(80),
      zip: trimmed(20),
      country: trimmed(80),
    }),
    social: z.object({
      instagram: httpsUrl,
      pinterest: httpsUrl,
      tiktok: httpsUrl,
      twitter: httpsUrl,
      // Added later: optional, so a save from an older admin page still passes (saveSettings fills in the default).
      linkedin: httpsUrl.optional(),
    }),
    // Optional: a save without it keeps every department open (saveSettings fills in defaults).
    departments: z.object({ men: z.boolean(), women: z.boolean(), kids: z.boolean() }).optional(),
    marketplaces: z
      .array(z.object({ name: required(40, 'Marketplace name'), url: httpsUrl.refine((v) => v !== '', 'Use a full https:// address'), logo: imageUrl.default('') }))
      .max(8, 'At most 8 marketplaces')
      .optional(),
  }),
  commerce: z.object({
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'Use a 3-letter ISO currency code'),
    // Countries that keep the base currency first; needed once another currency covers "every other country".
    baseCountries: z
      .array(z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, 'Use 2-letter country codes, e.g. IN'))
      .max(50)
      .default([]),
    locale: trimmed(20).refine((l) => {
      try {
        return Intl.NumberFormat.supportedLocalesOf([l]).length > 0
      } catch {
        return false
      }
    }, 'Unknown locale'),
    freeShippingThreshold: nonNegative,
    standardShippingRate: nonNegative,
    expressShippingRate: nonNegative,
    taxRate: z.coerce.number().finite().min(0).max(50),
    returnWindowDays: z.coerce.number().int().min(0).max(365),
    deliveryEstimate: trimmed(60).optional(),
    refundDays: z.coerce.number().int().min(1).max(60).optional(),
    freeReturns: z.boolean().optional(),
    pointsPerDollar: z.coerce.number().finite().min(0).max(100),
    codEnabled: z.boolean(),
    onlinePaymentsEnabled: z.boolean().default(false),
    extraCurrencies: z
      .array(
        z.object({
          code: currencyCode,
          locale: trimmed(20).refine((l) => {
            try {
              return Intl.NumberFormat.supportedLocalesOf([l]).length > 0
            } catch {
              return false
            }
          }, 'Unknown locale'),
          freeShippingThreshold: nonNegative,
          standardShippingRate: nonNegative,
          expressShippingRate: nonNegative,
          pointsPerUnit: z.coerce.number().finite().min(0).max(100),
          countries: z
            .array(z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, 'Use 2-letter country codes, e.g. IN'))
            .max(50)
            .default([]),
          otherCountries: z.boolean().default(false),
        })
      )
      .max(3, 'At most 3 additional currencies')
      .default([]),
  })
  .superRefine((c, ctx) => {
    const seen = new Set([c.currency])
    c.extraCurrencies.forEach((x, i) => {
      if (seen.has(x.code)) ctx.addIssue({ code: 'custom', path: ['extraCurrencies', i, 'code'], message: `${x.code} is already one of the store's currencies` })
      seen.add(x.code)
      // A real ISO 4217 currency (Intl formats any three letters, so it cannot tell on its own).
      if (!Intl.supportedValuesOf('currency').includes(x.code)) {
        ctx.addIssue({ code: 'custom', path: ['extraCurrencies', i, 'code'], message: 'Unknown currency code' })
      }
    })
    // "Every other country" goes to one currency only, and the base currency's own countries must be
    // listed first: otherwise the home shoppers (e.g. India) would be shown the other currency too.
    const others = c.extraCurrencies.flatMap((x, i) => (x.otherCountries ? [i] : []))
    others.slice(1).forEach((i) => ctx.addIssue({ code: 'custom', path: ['extraCurrencies', i, 'otherCountries'], message: 'Only one currency can cover every other country' }))
    if (others.length && !c.baseCountries.length) {
      ctx.addIssue({ code: 'custom', path: ['baseCountries'], message: `List the countries that keep ${c.currency} first (e.g. IN), so they are not shown the other currency` })
    }
  }),
  announcement: z.object({
    enabled: z.boolean(),
    messages: z.array(trimmed(160)).max(8).transform((m) => m.filter(Boolean)),
    link: linkUrl,
  }),
  reviews: z.object({ moderation: z.enum(['manual', 'auto']) }),
  homepage: z.object({
    // Optional (saveSettings fills in defaults): the wide campaign photograph and the campaign band.
    heroImage: imageUrl.optional(),
    // Optional: more banners for the hero slideshow (a save from an older admin page has none).
    heroSlides: z
      .array(
        z.object({
          image: imageUrl.refine((v) => v !== '', 'Upload a photograph for this banner'),
          mobileImage: imageUrl.default(''),
          eyebrow: trimmed(80).default(''),
          title: trimmed(160).default(''),
          subtitle: trimmed(400).default(''),
          ctaLabel: trimmed(40).default(''),
          ctaHref: linkUrl.default(''),
        })
      )
      .max(5, 'At most 5 more banners')
      .optional(),
    feature: z
      .object({ enabled: z.boolean(), collectionHandle: trimmed(120), image: imageUrl, ctaLabel: trimmed(40) })
      .optional(),
    // Optional: a save without it shows every section (saveSettings fills in defaults).
    sections: z
      .object({
        newIn: z.boolean(),
        collections: z.boolean(),
        reviews: z.boolean(),
        journal: z.boolean(),
        promises: z.boolean(),
        // Added later: optional, so a save from an older admin page still passes (saveSettings fills in
        // defaults). The old `categories`, `spotlight` (In focus) and `comingSoon` switches went with their sections;
        // a save that still sends one passes, and the key is dropped.
        workshop: z.boolean().optional(),
        shopCategories: z.boolean().optional(),
        gallery: z.boolean().optional(),
        story: z.boolean().optional(),
        help: z.boolean().optional(),
      })
      .optional(),
    // Optional: a save without it gets the default Women / Men / Kids panels (saveSettings fills in defaults).
    heroPanels: z
      .array(z.object({ label: trimmed(40), href: linkUrl, image: imageUrl }))
      .max(3)
      .optional(),
    heroWordsEdited: z.boolean().optional(),
    heroEyebrow: trimmed(80),
    heroTitle: required(160, 'Hero title'),
    heroSubtitle: trimmed(400),
    primaryCtaLabel: trimmed(40),
    primaryCtaHref: linkUrl,
    secondaryCtaLabel: trimmed(40),
    secondaryCtaHref: linkUrl,
    manifesto: trimmed(600),
  }),
  seo: z.object({
    title: required(160, 'SEO title'),
    description: trimmed(320),
    ogImage: imageUrl,
  }),
  videos: videoWallSchema,
  showcase: z.object({
    enabled: z.boolean(),
    // Long and random enough not to be guessed: the admin makes it with "New link".
    token: z
      .string()
      .trim()
      .refine((t) => t === '' || /^[A-Za-z0-9_-]{24,64}$/.test(t), 'Use "New link" to make the link'),
    // Optional: a save without it (an older admin page) falls back to the default, on (saveSettings fills in defaults).
    onSite: z.boolean().optional(),
    // Optional: a save without it (an older admin page) keeps the sample set (saveSettings fills in defaults).
    reviews: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(40),
          author: z.string().trim().min(1, 'Add a name').max(60),
          rating: z.number().int().min(1).max(5),
          title: z.string().trim().max(120),
          body: z.string().trim().min(10, 'Write at least a sentence').max(600),
          daysAgo: z.number().int().min(0).max(365),
          productHandle: z.string().trim().max(120),
          // Ticked by the admin once this is a real customer's words: only those show on the live site.
          real: z.boolean().optional(),
          photos: reviewPhotos.optional(),
        })
      )
      .max(SHOWCASE_MAX, `Up to ${SHOWCASE_MAX} sample reviews`)
      .optional(),
  }),
  // One photograph per slot; '' keeps the built-in one.
  images: z.object(Object.fromEntries(SITE_IMAGE_KEYS.map((k) => [k, imageUrl.default('')]))),
  delivery: z
    .object({
      enabled: z.boolean(),
      shipsFrom: trimmed(60),
      cutoffHour: z.number().int().min(0).max(24),
      packingDays: z.number().int().min(0).max(30),
      workingDays: z.array(z.number().int().min(0).max(6)).min(1, 'Choose at least one working day').max(7),
      holidays: z.array(z.iso.date('Use a real date')).max(100).transform((d) => [...new Set(d)].sort()),
      rules: z
        .array(
          z
            .object({
              name: required(60, 'Name'),
              states: z.array(z.string().refine((c) => c in INDIA_STATES, 'Unknown state')).max(40),
              pins: z.array(z.string().trim().regex(/^[1-9]\d{1,5}$/, 'PIN codes are 2 to 6 digits, separated by commas')).max(2000),
              minDays: z.number().int('Whole days').min(0).max(60),
              maxDays: z.number().int('Whole days').min(0).max(60),
              deliver: z.boolean(),
            })
            .refine((r) => r.minDays <= r.maxDays, { path: ['maxDays'], message: 'Must be the same as "from" or more' })
        )
        .max(40),
      otherMinDays: z.number().int().min(0).max(60),
      otherMaxDays: z.number().int().min(0).max(60),
    })
    .refine((d) => d.otherMinDays <= d.otherMaxDays, { path: ['otherMaxDays'], message: 'Must be the same as "from" or more' }),
  sizeGuide: z
    .object({
      charts: z
        .array(
          z.object({
            id: z.string().trim().regex(/^[a-z0-9-]{1,40}$/, 'Invalid chart id'),
            name: required(60, 'Chart name'),
            unit: z.enum(['in', 'cm']),
            kind: z.enum(['garment', 'body']),
            columns: z.array(required(24, 'Measurement name')).min(1, 'Add at least one measurement').max(SIZE_LIMITS.columns),
            rows: z
              .array(z.object({ size: required(12, 'Size'), values: z.array(z.string().trim().max(20, 'At most 20 characters')).max(SIZE_LIMITS.columns) }))
              .min(1, 'Add at least one size')
              .max(SIZE_LIMITS.rows),
          })
        )
        .min(1, 'Keep at least one size chart')
        .max(SIZE_LIMITS.charts),
      howTo: z.array(z.object({ label: required(40, 'Measurement'), text: trimmed(400), image: imageUrl })).max(SIZE_LIMITS.howTo),
      fitNote: trimmed(500),
    })
    .superRefine((v, ctx) => {
      v.charts.forEach((c, i) => {
        if (v.charts.findIndex((o) => o.id === c.id) !== i) ctx.addIssue({ code: 'custom', path: ['charts', i, 'name'], message: 'Two charts have the same id' })
        const sizes = c.rows.map((r) => r.size.toLowerCase())
        sizes.forEach((s, j) => {
          if (sizes.indexOf(s) !== j) ctx.addIssue({ code: 'custom', path: ['charts', i, 'rows', j, 'size'], message: `${c.rows[j].size} is listed twice` })
        })
      })
    })
    // Each row keeps exactly one value per column.
    .transform((v) => ({ ...v, charts: v.charts.map((c) => ({ ...c, rows: c.rows.map((r) => ({ ...r, values: c.columns.map((_, k) => r.values[k] ?? '') })) })) })),
  invoice: z
    .object({
      enabled: z.boolean(),
      legalName: trimmed(120),
      address: trimmed(400),
      gstin: z.string().transform(normalizeGstin).refine((v) => v === '' || isValidGstin(v), 'Check the GSTIN: 15 characters, as on the GST certificate'),
      state: trimmed(60),
      phone: trimmed(40),
      email: z.union([z.literal(''), emailSchema]),
      prefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{1,6}$/, 'Up to 6 letters or digits, e.g. SK'),
      hsn: z.string().trim().regex(/^\d{4,8}$/, 'An HSN code is 4 to 8 digits'),
      gstRate: z.coerce.number().finite().min(0).max(40),
      higherGstRate: z.coerce.number().finite().min(0).max(40),
      higherRateAbove: z.coerce.number().finite().min(0).max(1_000_000),
      exportGst: z.enum(['lut', 'igst']).default('lut'),
      lutArn: z.string().trim().toUpperCase().max(40).default(''),
      bank: trimmed(400),
      declaration: trimmed(400),
    }),
  reels: z.object({
    enabled: z.boolean(),
    eyebrow: z.string().trim().max(60).default(''),
    title: z.string().trim().max(120).default(''),
    text: z.string().trim().max(240).default(''),
    links: z
      .array(z.string().trim().min(1, 'Paste a link').max(500).refine((v) => detectVideo(v) !== null, VIDEO_URL_HELP))
      .max(MAX_REELS, `Up to ${MAX_REELS} reels`),
  }),
} as const
