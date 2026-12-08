/**
 * Unit tests for GST invoices (src/lib/invoice.ts): GSTIN checks, state codes, the financial year,
 * amounts in words and the tax worked out from an order. No server or database needed:
 *   node --test scripts/invoice.test.mjs
 * The GSTINs below are made up (valid shape and check digit, no real business).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { amountInWords, buildInvoice, financialYear, gstMode, includedGst, inclusiveRate, invoiceSeries, isIndia, isValidGstin, normalizePin, numberInWords, stateCodeFromName, statesFromPin, taxSummary } from '../src/lib/invoice.ts'

const SELLER_UP = '09ABCDE1234F1ZY'
const BUYER_MP = '23PQRST5678K1ZA'

const settings = {
  enabled: true,
  legalName: 'Test Knitwear',
  address: 'Unit 1\nTest Estate\nGhaziabad 201102',
  gstin: SELLER_UP,
  state: 'Uttar Pradesh',
  phone: '',
  email: '',
  prefix: 'SK',
  hsn: '6110',
  gstRate: 5,
  higherGstRate: 18,
  higherRateAbove: 2500,
  exportGst: 'lut',
  lutArn: 'AD0912260000001',
  bank: '',
  declaration: 'Declaration.',
}

function order(over = {}) {
  return {
    id: 'ord_1',
    orderNumber: 'SK-2026-00001',
    userId: 'usr_1',
    email: 'buyer@example.com',
    customerName: 'Test Buyer',
    status: 'confirmed',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    shippingMethod: 'standard',
    currency: 'INR',
    subtotal: 2100,
    shipping: 0,
    discount: 0,
    tax: 0,
    total: 2100,
    couponCode: null,
    shippingAddress: { firstName: 'Test', lastName: 'Buyer', line1: '1 Road', city: 'Lucknow', state: 'Uttar Pradesh', postalCode: '226001', country: 'India', phone: '9000000000' },
    trackingNumber: null,
    notes: null,
    pointsEarned: 0,
    pointsGranted: false,
    placedAt: '2026-12-01T10:00:00.000Z',
    confirmedAt: null,
    shippedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    paidAt: null,
    paymentReference: null,
    buyerGstin: null,
    buyerBusiness: null,
    invoiceNumber: null,
    invoiceIssuedAt: null,
    items: [
      { id: 'i1', productId: 'p1', variantId: 'v1', handle: 'a', title: 'Cotton jumper', image: '', size: 'M', color: 'Black', price: 1050, quantity: 2 },
    ],
    ...over,
  }
}

const make = (o, s = settings) => buildInvoice({ order: o, settings: s, hsnByProduct: {}, number: 'SK/26-27/1', issuedAt: new Date('2026-12-02T10:00:00Z') })

test('GSTIN: shape, state code and check digit', () => {
  assert.equal(isValidGstin(SELLER_UP), true)
  assert.equal(isValidGstin(BUYER_MP), true)
  assert.equal(isValidGstin(' 09abcde1234f1zy '), true, 'lower case and spaces are fine')
  assert.equal(isValidGstin('09ABCDE1234F1ZX'), false, 'wrong check digit')
  assert.equal(isValidGstin('99ABCDE1234F1ZY'), false, 'no state 99')
  assert.equal(isValidGstin('09ABCDE1234F1Z'), false, 'too short')
  assert.equal(isValidGstin(''), false)
})

test('state names as shoppers type them', () => {
  assert.equal(stateCodeFromName('Uttar Pradesh'), '09')
  assert.equal(stateCodeFromName('UP'), '09')
  assert.equal(stateCodeFromName('new delhi'), '07')
  assert.equal(stateCodeFromName('Jammu & Kashmir'), '01')
  assert.equal(stateCodeFromName('Orissa'), '21')
  assert.equal(stateCodeFromName('Atlantis'), null)
  assert.equal(stateCodeFromName(''), null)
})

test('financial year runs April to March, India time', () => {
  assert.equal(financialYear(new Date('2026-06-24T00:00:00Z')), '26-27')
  assert.equal(financialYear(new Date('2027-03-31T12:00:00Z')), '26-27')
  // 31 March 19:00 UTC is already 1 April in India.
  assert.equal(financialYear(new Date('2027-03-31T19:00:00Z')), '27-28')
  assert.equal(financialYear(new Date('2099-12-01T00:00:00Z')), '99-00')
  assert.equal(invoiceSeries('sk', new Date('2026-06-24T00:00:00Z')), 'SK/26-27')
})

test('amounts in words, Indian style', () => {
  assert.equal(amountInWords(17850), 'INR SEVENTEEN THOUSAND EIGHT HUNDRED FIFTY ONLY')
  assert.equal(amountInWords(1234567.5), 'INR TWELVE LAKH THIRTY FOUR THOUSAND FIVE HUNDRED SIXTY SEVEN AND FIFTY PAISE ONLY')
  assert.equal(numberInWords(0), 'ZERO')
  assert.equal(numberInWords(100), 'ONE HUNDRED')
  assert.equal(numberInWords(25_00_00_000), 'TWENTY FIVE CRORE')
})

test('price includes GST, same state: CGST + SGST taken out of the price', () => {
  const inv = make(order())
  assert.equal(inv.interState, false)
  assert.equal(inv.taxIncluded, true)
  const [l] = inv.lines
  assert.equal(l.gstRate, 5)
  assert.equal(l.taxable, 2000)
  assert.equal(l.tax, 100)
  assert.equal(l.rate, 1000)
  assert.equal(inv.cgst, 50)
  assert.equal(inv.sgst, 50)
  assert.equal(inv.igst, 0)
  assert.equal(inv.total, 2100, 'the invoice total is what the customer paid')
})

test('another state: IGST', () => {
  const inv = make(order({ shippingAddress: { ...order().shippingAddress, state: 'Madhya Pradesh' } }))
  assert.equal(inv.interState, true)
  assert.equal(inv.igst, 100)
  assert.equal(inv.cgst + inv.sgst, 0)
  assert.equal(inv.placeOfSupply, 'Madhya Pradesh (23)')
})

test("a business buyer's GSTIN sets the place of supply and prints as the buyer", () => {
  const inv = make(order({ buyerGstin: BUYER_MP, buyerBusiness: 'Test Boutique' }))
  assert.equal(inv.interState, true)
  assert.equal(inv.buyer.name, 'Test Boutique')
  assert.equal(inv.buyer.gstin, BUYER_MP)
  assert.equal(inv.shipTo.name, 'Test Buyer')
})

test('pieces above the threshold use the higher rate', () => {
  assert.equal(inclusiveRate(2625, settings), 5, '2625 incl. 5% = 2500: not above')
  assert.equal(inclusiveRate(2626, settings), 18)
  assert.equal(inclusiveRate(9999, { ...settings, higherRateAbove: 0 }), 5, 'threshold 0: one rate')
  const inv = make(order({ subtotal: 5900, total: 5900, items: [{ ...order().items[0], price: 5900, quantity: 1 }] }))
  assert.equal(inv.lines[0].gstRate, 18)
  assert.equal(inv.lines[0].taxable, 5000)
  assert.equal(inv.total, 5900)
})

test('discount and shipping: spread over the pieces, totals still match the order', () => {
  const o = order({
    subtotal: 3000,
    discount: 300,
    shipping: 99,
    total: 2799,
    items: [
      { ...order().items[0], id: 'a', price: 1000, quantity: 1 },
      { ...order().items[0], id: 'b', productId: 'p2', price: 1000, quantity: 2, title: 'Cardigan' },
    ],
  })
  const inv = make(o)
  assert.equal(inv.lines.length, 3)
  assert.equal(inv.lines[2].description, 'Shipping charges')
  assert.equal(inv.lines[2].gstRate, 5)
  const net = inv.lines.reduce((s, l) => s + l.taxable + l.tax, 0)
  assert.equal(Math.round(net * 100) / 100, 2799)
  assert.equal(inv.total, 2799)
  assert.equal(inv.quantity, 3, 'shipping is not a piece')
  const sum = taxSummary(inv).reduce((s, r) => s + r.cgst + r.sgst, 0)
  assert.equal(Math.round(sum * 100) / 100, Math.round((inv.cgst + inv.sgst) * 100) / 100)
})

test('tax added at checkout: that tax is shown, not taken out again', () => {
  const o = order({ subtotal: 2000, tax: 100, total: 2100, items: [{ ...order().items[0], price: 1000, quantity: 2 }] })
  const inv = make(o)
  assert.equal(inv.taxIncluded, false)
  assert.equal(inv.lines[0].taxable, 2000)
  assert.equal(inv.lines[0].tax, 100)
  assert.equal(inv.lines[0].gstRate, 5)
  assert.equal(inv.total, 2100)
})

test('HSN: the product’s own code, else the default', () => {
  const inv = buildInvoice({ order: order(), settings, hsnByProduct: { p1: '6106' }, number: 'SK/26-27/1', issuedAt: new Date() })
  assert.equal(inv.lines[0].hsn, '6106')
  assert.equal(make(order()).lines[0].hsn, '6110')
})

test('PIN codes: the state(s) an area covers, most likely first', () => {
  assert.equal(normalizePin('462 023'), '462023')
  assert.equal(normalizePin('062023'), '', 'no PIN starts with 0')
  assert.equal(normalizePin('46202'), '', 'six digits')
  assert.deepEqual(statesFromPin('462023'), ['23'], 'Bhopal: Madhya Pradesh')
  assert.deepEqual(statesFromPin('201102'), ['09'], 'Ghaziabad: Uttar Pradesh')
  assert.deepEqual(statesFromPin('110001'), ['07'], 'Delhi')
  assert.deepEqual(statesFromPin('560001'), ['29'], 'Bengaluru: Karnataka')
  assert.deepEqual(statesFromPin('248001'), ['05'], 'Dehradun: Uttarakhand, inside UP\'s range')
  assert.deepEqual(statesFromPin('403001'), ['30', '27'], 'Panaji: Goa first')
  assert.deepEqual(statesFromPin('682001'), ['32', '31'], 'Kochi: Kerala first, Lakshadweep shares the district')
  assert.deepEqual(statesFromPin('834001'), ['20', '10'], 'Ranchi: Jharkhand first')
  assert.deepEqual(statesFromPin('800001'), ['10', '20'], 'Patna: Bihar first')
  assert.deepEqual(statesFromPin('737101'), ['11'], 'Gangtok: Sikkim')
  assert.deepEqual(statesFromPin('160017'), ['04', '03'], 'Chandigarh, Mohali shares 160')
  assert.deepEqual(statesFromPin('999999'), [], 'Army Post Office: no state')
  assert.equal(isIndia('India'), true)
  assert.equal(isIndia('IN'), true)
  assert.equal(isIndia('United States'), false)
})

test('Invoice: the state comes from the PIN code when the typed state is unclear', () => {
  const inv = make(order({ shippingAddress: { ...order().shippingAddress, state: 'M.P. state', city: 'Bhopal', postalCode: '462023' } }))
  assert.equal(inv.shipTo.stateCode, '23')
  assert.equal(inv.placeOfSupply, 'Madhya Pradesh (23)')
  assert.equal(inv.interState, true)
})

test('GST in the price: checkout and invoice agree to the paisa', () => {
  const lines = [
    { price: 1050, quantity: 2 },
    { price: 3540, quantity: 1 },
  ]
  const g = includedGst({ lines, subtotal: 5640, discount: 564, shipping: 99, mode: 'domestic', settings })
  // 5076 after the discount: 945 a piece (5%) and 3186 (above 2,500 without GST: 18%).
  assert.deepEqual(g.lines.map((l) => l.rate), [5, 18])
  assert.equal(g.shipping.rate, 18, 'shipping takes the highest rate')
  const o = order({
    subtotal: 5640, discount: 564, shipping: 99, total: 5175,
    items: [
      { id: 'i1', productId: 'p1', variantId: 'v1', handle: 'a', title: 'Jumper', image: '', size: 'M', color: null, price: 1050, quantity: 2 },
      { id: 'i2', productId: 'p2', variantId: 'v2', handle: 'b', title: 'Coat', image: '', size: 'L', color: null, price: 3540, quantity: 1 },
    ],
  })
  const inv = make(o)
  assert.equal(round(inv.cgst + inv.sgst + inv.igst), g.tax)
  assert.equal(inv.total, 5175)
  assert.deepEqual(g.rates.map((r) => r.rate), [5, 18])
})

test('Exports: zero-rated under LUT, or IGST paid', () => {
  assert.equal(gstMode('India', settings), 'domestic')
  assert.equal(gstMode('United States', settings), 'export-lut')
  assert.equal(gstMode('United States', { ...settings, exportGst: 'igst' }), 'export-igst')
  const abroad = { ...order().shippingAddress, city: 'New York', state: 'NY', postalCode: '10001', country: 'United States' }
  const lut = make(order({ currency: 'USD', subtotal: 120, total: 120, shippingAddress: abroad, buyerGstin: BUYER_MP, items: [{ id: 'i1', productId: 'p1', variantId: 'v1', handle: 'a', title: 'Jumper', image: '', size: 'M', color: null, price: 60, quantity: 2 }] }))
  assert.equal(lut.igst + lut.cgst + lut.sgst, 0, 'no GST on a zero-rated export')
  assert.equal(lut.taxable, 120)
  assert.equal(lut.interState, true)
  assert.equal(lut.placeOfSupply, 'Outside India (United States)')
  assert.match(lut.endorsement, /LETTER OF UNDERTAKING WITHOUT PAYMENT OF INTEGRATED TAX/)
  assert.equal(lut.lut, 'AD0912260000001')
  assert.equal(lut.buyer.gstin, null, 'a foreign buyer has no GSTIN')
  const igst = make(order({ shippingAddress: abroad }), { ...settings, exportGst: 'igst' })
  assert.equal(igst.cgst + igst.sgst, 0)
  assert.equal(igst.igst, 100, '2100 incl. 5% IGST')
  assert.match(igst.endorsement, /ON PAYMENT OF INTEGRATED TAX/)
  assert.equal(igst.lut, null)
  assert.equal(make(order()).endorsement, null, 'domestic invoices carry no endorsement')
})

const round = (n) => Math.round(n * 100) / 100
