/**
 * Which discount codes a bag is offered (couponOffers in src/server/repo/coupons.ts), run against a
 * throwaway in-memory database built by the real migrations.
 *   node --test scripts/coupon-offers.test.mjs
 */
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const lite = new PGlite()
globalThis.__testDb = { query: async (text, params) => (await lite.query(text, params)).rows }
const CLIENT = 'data:text/javascript,' + encodeURIComponent('export const query = (...a) => globalThis.__testDb.query(...a)')
registerHooks({
  resolve(s, c, next) {
    if (s === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true }
    if (s === '@/server/db/client') return { url: CLIENT, shortCircuit: true }
    if (s.startsWith('@/')) return next(new URL(`../src/${s.slice(2)}.ts`, import.meta.url).href, c)
    if (s.startsWith('./') && c.parentURL?.includes('/src/') && !/\.\w+$/.test(s)) return next(`${s}.ts`, c)
    return next(s, c)
  },
})
const { MIGRATIONS } = await import('../src/server/db/migrations.ts')
const { couponOffers, couponProblem, getCoupon, upsertCoupon } = await import('../src/server/repo/coupons.ts')

const INR = { code: 'INR', base: true }
const USD = { code: 'USD', base: false }
const TODAY = new Date('2026-12-22T10:00:00Z')
const add = (code, over = {}) => upsertCoupon({ code, type: 'percentage', value: 10, minPurchase: 0, description: '', expiresAt: null, active: true, usageLimit: null, amounts: {}, ...over })
const offers = (subtotal, currency = INR) => couponOffers(subtotal, currency, TODAY)
const codes = async (...a) => (await offers(...a)).map((o) => o.code)

before(async () => {
  for (const m of MIGRATIONS) await lite.exec(m.sql)
  await lite.query('DELETE FROM coupons')
  await add('TEN')
  await add('FLAT200', { type: 'fixed', value: 200, minPurchase: 1000 })
  await add('BIG', { value: 30, minPurchase: 5000, amounts: { USD: { value: null, minPurchase: 60 } } })
  await add('LASTDAY', { value: 5, expiresAt: '2026-12-22' })
  await add('EXPIRED', { value: 90, expiresAt: '2026-12-21' })
  await add('OFF', { value: 90, active: false })
  await add('USEDUP', { value: 90, usageLimit: 1 })
  await lite.query("UPDATE coupons SET used_count = 1 WHERE code = 'USEDUP'")
})

test('usable codes first with the biggest saving on top, then the ones that need a bigger bag', async () => {
  assert.deepEqual(
    (await offers(1299)).map((o) => [o.code, o.saving, o.spendMore]),
    [['FLAT200', 200, 0], ['TEN', 129.9, 0], ['LASTDAY', 64.95, 0], ['BIG', 0, 3701]]
  )
})

test('expired, switched-off and used-up codes are never offered', async () => {
  const all = await codes(100_000)
  for (const c of ['EXPIRED', 'OFF', 'USEDUP']) assert.ok(!all.includes(c), c)
})

test('in another currency: its own minimum, and no code that has no amount in it', async () => {
  assert.deepEqual(
    (await offers(20, USD)).map((o) => [o.code, o.saving, o.spendMore]),
    [['TEN', 2, 0], ['LASTDAY', 1, 0], ['BIG', 0, 40]]
  )
})

test('every code offered as usable is accepted for that bag', async () => {
  for (const o of (await offers(1299)).filter((x) => !x.spendMore)) assert.equal(couponProblem(await getCoupon(o.code), 1299, TODAY), null, o.code)
})

test('an empty bag is offered nothing', async () => {
  assert.deepEqual(await codes(0), [])
})
