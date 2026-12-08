import type { Invoice, InvoiceLine, InvoiceParty, InvoiceSettings, Order } from '@/types/commerce'

/**
 * GST tax invoices: the rules shared by the server (issuing, the PDF) and the admin (checking a GSTIN
 * as it is typed). Imports types only, so the tests run it directly:
 *   node --test scripts/invoice.test.mjs
 */

/** GST state codes (the first two digits of a GSTIN). */
export const GST_STATES: Record<string, string> = {
  '01': 'Jammu and Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '26': 'Dadra and Nagar Haveli and Daman and Diu',
  '27': 'Maharashtra',
  '29': 'Karnataka',
  '30': 'Goa',
  '31': 'Lakshadweep',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '34': 'Puducherry',
  '35': 'Andaman and Nicobar Islands',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
  '38': 'Ladakh',
}

/** Other ways shoppers write a state, after squashing (lower case, letters only). */
const STATE_ALIASES: Record<string, string> = {
  jk: '01', jammukashmir: '01', jammuandkashmir: '01',
  hp: '02',
  uttaranchal: '05',
  hr: '06',
  newdelhi: '07', nctofdelhi: '07', delhincr: '07', dl: '07',
  rj: '08',
  up: '09',
  br: '10',
  orissa: '21', od: '21',
  chattisgarh: '22', cg: '22',
  mp: '23',
  gj: '24',
  dadranagarhaveli: '26', damananddiu: '26', damandiu: '26', dnh: '26', dd: '26',
  mh: '27',
  ka: '29',
  ga: '30',
  kl: '32',
  tamilnadu: '33', tn: '33',
  pondicherry: '34', py: '34',
  andamannicobar: '35', andamanandnicobar: '35',
  telengana: '36', ts: '36', tg: '36',
  ap: '37',
}

const squash = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '')

const BY_NAME: Record<string, string> = Object.fromEntries(Object.entries(GST_STATES).map(([code, name]) => [squash(name), code]))

/** The GST state code for a state as a shopper typed it ("Uttar Pradesh", "UP", "new delhi"), or null. */
export function stateCodeFromName(name: string | null | undefined): string | null {
  const s = squash(name ?? '')
  if (!s) return null
  return BY_NAME[s] ?? STATE_ALIASES[s] ?? null
}

/* ───────────────────────── PIN code → state ───────────────────────── */

/**
 * The state(s) a PIN code's area covers, most likely first, by its first two digits with three-digit
 * exceptions. Source: India Post's sorting-district table as listed on Wikipedia ("Postal Index
 * Number", read 2026-12-09), widened where one sorting district crosses a state line (Mohali in 160,
 * Valsad in 396, Kochi in 682, Uttarakhand inside Uttar Pradesh's range, Jharkhand inside Bihar's).
 * It only suggests: the shopper's chosen state is what the invoice uses.
 */
const PIN2: Record<string, string[]> = {
  '11': ['07'], '12': ['06'], '13': ['06'], '14': ['03'], '15': ['03'], '16': ['04', '03'], '17': ['02'], '18': ['01'], '19': ['01'],
  '20': ['09'], '21': ['09'], '22': ['09'], '23': ['09'], '24': ['09'], '25': ['09'], '26': ['09'], '27': ['09'], '28': ['09'],
  '30': ['08'], '31': ['08'], '32': ['08'], '33': ['08'], '34': ['08'],
  '36': ['24'], '37': ['24'], '38': ['24'], '39': ['24'],
  '40': ['27'], '41': ['27'], '42': ['27'], '43': ['27'], '44': ['27'],
  '45': ['23'], '46': ['23'], '47': ['23'], '48': ['23'], '49': ['22'],
  '50': ['36'], '51': ['37'], '52': ['37'], '53': ['37'],
  '56': ['29'], '57': ['29'], '58': ['29'], '59': ['29'],
  '60': ['33'], '61': ['33'], '62': ['33'], '63': ['33'], '64': ['33'], '65': ['33'], '66': ['33'],
  '67': ['32'], '68': ['32'], '69': ['32'],
  '70': ['19'], '71': ['19'], '72': ['19'], '73': ['19'], '74': ['19'],
  '75': ['21'], '76': ['21'], '77': ['21'], '78': ['18'],
  '80': ['10', '20'], '81': ['10', '20'], '82': ['10', '20'], '83': ['10', '20'], '84': ['10'], '85': ['10'],
}
const PIN3: Record<string, string[]> = {
  '194': ['38', '01'],
  '244': ['09', '05'], '246': ['05'], '247': ['09', '05'], '248': ['05'], '249': ['05'], '262': ['09', '05'], '263': ['05'],
  '362': ['24', '26'], '396': ['24', '26'],
  '403': ['30', '27'],
  '533': ['37', '34'], '605': ['34', '33'], '609': ['33', '34'], '673': ['32', '34'], '682': ['32', '31'],
  '737': ['11'], '744': ['35'],
  '790': ['12'], '791': ['12'], '792': ['12'], '793': ['17'], '794': ['17'], '795': ['14'], '796': ['15'], '797': ['13'], '798': ['13'], '799': ['16'],
  '813': ['10', '20'],
  '814': ['20', '10'], '815': ['20', '10'], '816': ['20', '10'], '822': ['20', '10'],
  '825': ['20', '10'], '826': ['20', '10'], '827': ['20', '10'], '828': ['20', '10'], '829': ['20', '10'],
  '831': ['20', '10'], '832': ['20', '10'], '833': ['20', '10'], '834': ['20', '10'], '835': ['20', '10'],
}

/** An Indian PIN code as written ("462 023" → "462023"), or "" when it is not six digits. */
export function normalizePin(pin: string | null | undefined): string {
  const v = (pin ?? '').replace(/[\s-]/g, '')
  return /^[1-9][0-9]{5}$/.test(v) ? v : ''
}

/** The GST state codes a PIN code's area covers, most likely first (empty when unknown, e.g. Army Post Office). */
export function statesFromPin(pin: string | null | undefined): string[] {
  const v = normalizePin(pin)
  if (!v) return []
  return PIN3[v.slice(0, 3)] ?? PIN2[v.slice(0, 2)] ?? []
}

/** Whether a country, as a shopper picked it ("India", "IN"), is India. */
export function isIndia(country: string | null | undefined): boolean {
  const s = squash(country ?? '')
  return s === 'india' || s === 'in' || s === 'bharat'
}

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const GSTIN_SHAPE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

/** A GSTIN as written: upper case, no spaces. */
export function normalizeGstin(g: string | null | undefined): string {
  return (g ?? '').toUpperCase().replace(/\s+/g, '')
}

/** Whether a GSTIN has the right shape, a real state code and a correct check digit. */
export function isValidGstin(g: string | null | undefined): boolean {
  const v = normalizeGstin(g)
  if (!GSTIN_SHAPE.test(v) || !GST_STATES[v.slice(0, 2)]) return false
  let sum = 0
  for (let i = 0; i < 14; i++) {
    const p = GSTIN_CHARS.indexOf(v[i]) * (i % 2 ? 2 : 1)
    sum += Math.floor(p / 36) + (p % 36)
  }
  return GSTIN_CHARS[(36 - (sum % 36)) % 36] === v[14]
}

/** The financial year (April to March, India time) a moment falls in, written "26-27". */
export function financialYear(at: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'numeric' }).formatToParts(at)
  const year = Number(parts.find((p) => p.type === 'year')?.value)
  const month = Number(parts.find((p) => p.type === 'month')?.value)
  const start = month >= 4 ? year : year - 1
  return `${String(start % 100).padStart(2, '0')}-${String((start + 1) % 100).padStart(2, '0')}`
}

/** The invoice series for a moment: "SK/26-27". Numbers in it run 1, 2, 3 … with no gaps. */
export function invoiceSeries(prefix: string, at: Date): string {
  return `${prefix.trim().toUpperCase() || 'INV'}/${financialYear(at)}`
}

export const invoiceFileName = (number: string) => `Invoice-${number.replace(/[^A-Za-z0-9-]+/g, '-')}.pdf`

/* ───────────────────────── Amount in words ───────────────────────── */

const ONES = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN']
const TENS = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY']

function twoDigits(n: number): string {
  if (n < 20) return ONES[n]
  return [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(' ')
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100)
  const rest = n % 100
  return [h ? `${ONES[h]} HUNDRED` : '', rest ? twoDigits(rest) : ''].filter(Boolean).join(' ')
}

/** A whole number in words, the Indian way: crore, lakh, thousand, hundred. */
export function numberInWords(n: number): string {
  n = Math.floor(Math.abs(n))
  if (n === 0) return 'ZERO'
  const crore = Math.floor(n / 10_000_000)
  const lakh = Math.floor((n % 10_000_000) / 100_000)
  const thousand = Math.floor((n % 100_000) / 1000)
  const rest = n % 1000
  return [
    crore ? `${numberInWords(crore)} CRORE` : '',
    lakh ? `${twoDigits(lakh)} LAKH` : '',
    thousand ? `${twoDigits(thousand)} THOUSAND` : '',
    rest ? threeDigits(rest) : '',
  ]
    .filter(Boolean)
    .join(' ')
}

/** "INR SEVENTEEN THOUSAND EIGHT HUNDRED FIFTY ONLY", with paise when there are any. */
export function amountInWords(amount: number, currency = 'INR'): string {
  const paise = Math.round(amount * 100)
  const whole = Math.floor(paise / 100)
  const cents = paise % 100
  const minor = currency === 'INR' ? 'PAISE' : 'CENTS'
  return `${currency} ${numberInWords(whole)}${cents ? ` AND ${twoDigits(cents)} ${minor}` : ''} ONLY`
}

/* ───────────────────────── The invoice ───────────────────────── */

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/** Splits `total` over `weights` in proportion, to the paisa, so the parts add up exactly. */
function split(total: number, weights: number[]): number[] {
  const sum = weights.reduce((s, w) => s + w, 0)
  if (!sum) return weights.map((_, i) => (i === weights.length - 1 ? round2(total) : 0))
  const parts = weights.map((w) => round2((total * w) / sum))
  const diff = round2(total - parts.reduce((s, p) => s + p, 0))
  if (diff && parts.length) parts[parts.length - 1] = round2(parts[parts.length - 1] + diff)
  return parts
}

/** The GST rate for one piece whose price includes GST: the higher rate above the threshold (without GST). */
export function inclusiveRate(unitPrice: number, s: Pick<InvoiceSettings, 'gstRate' | 'higherGstRate' | 'higherRateAbove'>): number {
  const low = Math.max(0, s.gstRate)
  if (!(s.higherGstRate > 0 && s.higherRateAbove > 0)) return low
  return unitPrice / (1 + low / 100) > s.higherRateAbove ? s.higherGstRate : low
}

/* ───────────────────────── GST in the price ───────────────────────── */

/**
 * How GST applies to an order:
 *  - domestic: delivered in India. Prices include GST (5% a piece up to the threshold, the higher rate above).
 *  - export-lut: delivered abroad under a Letter of Undertaking: zero-rated, no GST in the price.
 *  - export-igst: delivered abroad with IGST paid (refunded to the shop later): GST stays in the price.
 */
export type GstMode = 'domestic' | 'export-lut' | 'export-igst'

export const EXPORT_ENDORSEMENT: Record<'export-lut' | 'export-igst', string> = {
  'export-lut': 'SUPPLY MEANT FOR EXPORT UNDER BOND OR LETTER OF UNDERTAKING WITHOUT PAYMENT OF INTEGRATED TAX',
  'export-igst': 'SUPPLY MEANT FOR EXPORT ON PAYMENT OF INTEGRATED TAX',
}

type GstRates = Pick<InvoiceSettings, 'gstRate' | 'higherGstRate' | 'higherRateAbove' | 'exportGst'>

export function gstMode(country: string | null | undefined, s: Pick<InvoiceSettings, 'exportGst'>): GstMode {
  if (isIndia(country)) return 'domestic'
  return s.exportGst === 'igst' ? 'export-igst' : 'export-lut'
}

export interface GstPart {
  /** Price without GST. */
  taxable: number
  rate: number
  tax: number
}

export interface IncludedGst {
  mode: GstMode
  /** One per line, in order, after its share of the discount. */
  lines: GstPart[]
  shipping: GstPart | null
  /** All the GST inside the total. */
  tax: number
  /** GST by rate, for "Includes GST 5% ₹47.62". */
  rates: { rate: number; taxable: number; tax: number }[]
}

/**
 * The GST already inside a cart's prices. The checkout shows it and the invoice prints it, from this
 * one function, so the two always agree. A discount lowers each line in proportion; shipping carries
 * the highest rate among the pieces (it goes with the goods).
 */
export function includedGst(input: {
  lines: { price: number; quantity: number }[]
  subtotal: number
  discount: number
  shipping: number
  mode: GstMode
  settings: GstRates
}): IncludedGst {
  const { mode, settings } = input
  const zero = mode === 'export-lut'
  const part = (amount: number, rate: number): GstPart => {
    const tax = round2(amount - amount / (1 + rate / 100))
    return { taxable: round2(amount - tax), rate, tax }
  }
  const net = split(round2(input.subtotal - input.discount), input.lines.map((l) => round2(l.price * l.quantity)))
  const lines = input.lines.map((l, i) => part(net[i], zero ? 0 : inclusiveRate(net[i] / Math.max(1, l.quantity), settings)))
  const shipping = input.shipping > 0 ? part(input.shipping, zero ? 0 : Math.max(0, ...lines.map((l) => l.rate))) : null
  const all = shipping ? [...lines, shipping] : lines
  const byRate = new Map<number, { rate: number; taxable: number; tax: number }>()
  for (const p of all) {
    const r = byRate.get(p.rate) ?? { rate: p.rate, taxable: 0, tax: 0 }
    r.taxable = round2(r.taxable + p.taxable)
    r.tax = round2(r.tax + p.tax)
    byRate.set(p.rate, r)
  }
  return {
    mode,
    lines,
    shipping,
    tax: round2(all.reduce((s, p) => s + p.tax, 0)),
    rates: [...byRate.values()].filter((r) => r.tax > 0).sort((a, b) => a.rate - b.rate),
  }
}

const lines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

export interface InvoiceInput {
  order: Order
  settings: InvoiceSettings
  /** HSN codes set on the products (by product id). */
  hsnByProduct: Record<string, string>
  number: string
  issuedAt: Date
}

/**
 * Works out a GST invoice from an order and the invoice settings. The totals always equal what the
 * customer was charged:
 *  - when tax was added at checkout (the order has tax), that tax is shown, spread over the pieces;
 *  - otherwise prices included GST, and it is taken out of each piece at its rate (and out of the
 *    shipping at the highest rate of the pieces, as shipping goes with the goods).
 * A discount lowers each piece in proportion to its price. Within one state the tax is CGST + SGST
 * (half each); between states it is IGST.
 */
export function buildInvoice({ order, settings, hsnByProduct, number, issuedAt }: InvoiceInput): Invoice {
  const sellerCode = normalizeGstin(settings.gstin).slice(0, 2) || stateCodeFromName(settings.state)
  const a = order.shippingAddress
  const mode = gstMode(a.country, settings)
  const exported = mode !== 'domestic'
  const buyerGstin = !exported && order.buyerGstin ? normalizeGstin(order.buyerGstin) : null
  // Where the goods go: the buyer's GSTIN, else the state picked at checkout, else the PIN code's area.
  const destCode = exported ? null : (buyerGstin && isValidGstin(buyerGstin) ? buyerGstin.slice(0, 2) : null) ?? stateCodeFromName(a.state) ?? statesFromPin(a.postalCode)[0] ?? null
  // An export is an inter-state supply. An unrecognised state counts as another state only if it is not the seller's state written oddly.
  const interState = exported || (destCode ? destCode !== sellerCode : squash(a.state) !== squash(settings.state))
  const destState = exported ? a.country : destCode ? GST_STATES[destCode] : a.state

  const gross = order.items.map((i) => round2(i.price * i.quantity))
  const net = split(round2(order.subtotal - order.discount), gross)
  const taxAdded = order.tax > 0
  const addedRate = taxAdded ? round2((order.tax / Math.max(0.01, order.subtotal - order.discount)) * 100) : 0
  const addedTax = taxAdded ? split(order.tax, net) : []
  const included = taxAdded ? null : includedGst({ lines: order.items, subtotal: order.subtotal, discount: order.discount, shipping: order.shipping, mode, settings })

  const items: InvoiceLine[] = order.items.map((it, i) => {
    const hsn = (it.productId && hsnByProduct[it.productId]?.trim()) || settings.hsn.trim()
    const details = [it.color ? `Colour: ${it.color}` : '', it.size ? `Size: ${it.size}` : ''].filter(Boolean)
    if (!included) {
      return { description: it.title, details, hsn, quantity: it.quantity, rate: round2(net[i] / it.quantity), taxable: net[i], gstRate: addedRate, tax: addedTax[i] }
    }
    const p = included.lines[i]
    return { description: it.title, details, hsn, quantity: it.quantity, rate: round2(p.taxable / it.quantity), taxable: p.taxable, gstRate: p.rate, tax: p.tax }
  })

  if (order.shipping > 0) {
    const p = included?.shipping ?? { taxable: order.shipping, rate: 0, tax: 0 }
    items.push({ description: 'Shipping charges', details: [], hsn: items[0]?.hsn ?? settings.hsn, quantity: 1, rate: p.taxable, taxable: p.taxable, gstRate: p.rate, tax: p.tax, shipping: true })
  }

  const taxable = round2(items.reduce((s, l) => s + l.taxable, 0))
  const tax = round2(items.reduce((s, l) => s + l.tax, 0))
  // Halved per HSN and rate, as the summary prints it, so the totals match the summary to the paisa.
  const summary = summarize(items, interState)
  const cgst = round2(summary.reduce((s, r) => s + r.cgst, 0))
  const sgst = round2(summary.reduce((s, r) => s + r.sgst, 0))
  const igst = round2(summary.reduce((s, r) => s + r.igst, 0))

  const name = `${a.firstName} ${a.lastName}`.trim() || order.customerName
  const addressLines = [a.line1, a.line2 ?? '', [a.city, a.postalCode].filter(Boolean).join(' - '), a.country].filter(Boolean)
  const shipTo: InvoiceParty = { name, lines: addressLines, gstin: null, state: destState, stateCode: destCode, phone: a.phone || undefined }
  const buyer: InvoiceParty = { ...shipTo, name: order.buyerBusiness?.trim() || name, gstin: buyerGstin, email: order.email }

  return {
    number,
    issuedAt: issuedAt.toISOString(),
    orderNumber: order.orderNumber,
    orderDate: order.placedAt,
    currency: order.currency,
    paymentTerms: order.paymentMethod === 'cod' ? 'Cash on delivery' : order.paymentMethod === 'razorpay' ? 'Paid online' : order.paymentMethod,
    paymentReference: order.paymentReference,
    seller: {
      name: settings.legalName.trim(),
      lines: lines(settings.address),
      gstin: normalizeGstin(settings.gstin) || null,
      state: (sellerCode && GST_STATES[sellerCode]) || settings.state,
      stateCode: sellerCode || null,
      phone: settings.phone.trim() || undefined,
      email: settings.email.trim() || undefined,
    },
    buyer,
    shipTo,
    placeOfSupply: exported ? `Outside India (${a.country})` : destCode ? `${destState} (${destCode})` : destState,
    interState,
    // Exports carry the Rule 46 endorsement, with the LUT reference when zero-rated.
    endorsement: mode === 'domestic' ? null : EXPORT_ENDORSEMENT[mode],
    lut: mode === 'export-lut' ? settings.lutArn.trim() || null : null,
    taxIncluded: !taxAdded,
    lines: items,
    taxable,
    cgst,
    sgst,
    igst,
    total: round2(taxable + tax),
    quantity: order.items.reduce((s, i) => s + i.quantity, 0),
    bank: lines(settings.bank),
    declaration: settings.declaration.trim(),
  }
}

export interface TaxSummaryRow {
  hsn: string
  rate: number
  taxable: number
  cgst: number
  sgst: number
  igst: number
  tax: number
}

/** Taxable value and tax by HSN code and rate: the summary under the items. */
export function taxSummary(inv: Invoice): TaxSummaryRow[] {
  return summarize(inv.lines, inv.interState)
}

function summarize(items: InvoiceLine[], interState: boolean): TaxSummaryRow[] {
  const rows = new Map<string, { hsn: string; rate: number; taxable: number; tax: number }>()
  for (const l of items) {
    const key = `${l.hsn}|${l.gstRate}`
    const row = rows.get(key) ?? { hsn: l.hsn, rate: l.gstRate, taxable: 0, tax: 0 }
    row.taxable = round2(row.taxable + l.taxable)
    row.tax = round2(row.tax + l.tax)
    rows.set(key, row)
  }
  return [...rows.values()].map((r) => {
    const cgst = interState ? 0 : round2(r.tax / 2)
    const sgst = interState ? 0 : round2(r.tax - cgst)
    return { ...r, cgst, sgst, igst: interState ? r.tax : 0 }
  })
}
