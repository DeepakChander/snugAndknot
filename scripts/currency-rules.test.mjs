/**
 * Unit tests for the currency rules shared by the server and the browser (src/lib/currency.ts):
 * which currency a country sees first, and that a price of 0 in an additional currency is no price.
 * No server or database needed:
 *   node --test scripts/currency-rules.test.mjs
 * (Node 22.18+ / 23.6+ runs the TypeScript source directly; the file only imports types.)
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { currencyForCountry, findCurrency, productPriceIn, variantPriceIn } from '../src/lib/currency.ts'

const base = { currency: 'INR', locale: 'en-IN', freeShippingThreshold: 999, standardShippingRate: 49, expressShippingRate: 99, pointsPerDollar: 0.01 }
const usd = { code: 'USD', locale: 'en-US', countries: [], pointsPerUnit: 1, standardShippingRate: 8, expressShippingRate: 18, freeShippingThreshold: 150 }
const shop = (extra) => ({ ...base, ...extra })

test('an additional currency with no countries: everyone sees the base currency', () => {
  const s = shop({ extraCurrencies: [usd] })
  for (const k of ['IN', 'US', 'GB', 'ZZ', '', undefined]) assert.equal(currencyForCountry(s, k).code, 'INR', String(k))
})

test('a currency listed for one country: that country only', () => {
  const s = shop({ extraCurrencies: [{ ...usd, countries: ['US'] }] })
  assert.equal(currencyForCountry(s, 'US').code, 'USD')
  assert.equal(currencyForCountry(s, 'us').code, 'USD')
  assert.equal(currencyForCountry(s, 'GB').code, 'INR')
  assert.equal(currencyForCountry(s, 'IN').code, 'INR')
})

test('"every other country": the base countries keep the base currency, listed countries win, unknown gets the base', () => {
  const s = shop({ baseCountries: ['IN'], extraCurrencies: [{ ...usd, otherCountries: true }, { ...usd, code: 'AED', countries: ['AE'] }] })
  assert.equal(currencyForCountry(s, 'IN').code, 'INR')
  assert.equal(currencyForCountry(s, 'US').code, 'USD')
  assert.equal(currencyForCountry(s, 'GB').code, 'USD')
  assert.equal(currencyForCountry(s, 'AE').code, 'AED')
  assert.equal(currencyForCountry(s, 'ZZ').code, 'INR')
  assert.equal(currencyForCountry(s, '').code, 'INR')
  assert.equal(currencyForCountry(s, 'not-a-code').code, 'INR')
})

test('a price of 0 in an additional currency is no price; the base currency is unchanged', () => {
  const s = shop({ extraCurrencies: [usd] })
  const USD = findCurrency(s, 'USD')
  const INR = findCurrency(s, 'INR')
  const zero = { price: 1499, compareAtPrice: null, prices: { USD: { price: 0, compareAtPrice: null } } }
  assert.equal(productPriceIn(zero, USD), null)
  assert.equal(variantPriceIn(zero, { price: 1499, compareAtPrice: null, prices: {} }, USD), null)
  assert.deepEqual(productPriceIn(zero, INR), { price: 1499, compareAtPrice: null })
  const priced = { price: 1499, compareAtPrice: null, prices: { USD: { price: 19, compareAtPrice: null } } }
  // A size override of 0 falls back to the product's own price in that currency.
  assert.deepEqual(variantPriceIn(priced, { price: 1499, compareAtPrice: null, prices: { USD: { price: 0, compareAtPrice: null } } }, USD), { price: 19, compareAtPrice: null })
  assert.deepEqual(variantPriceIn(priced, { price: 1499, compareAtPrice: null, prices: { USD: { price: 21, compareAtPrice: null } } }, USD), { price: 21, compareAtPrice: null })
})
