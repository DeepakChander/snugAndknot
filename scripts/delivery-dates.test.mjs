/**
 * Unit tests for the delivery dates (src/lib/delivery.ts), the sale countdown (src/lib/countdown.ts)
 * and the built-in PIN code list. No server or database needed:
 *   node --test scripts/delivery-dates.test.mjs
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cleanPin, deliveryDates, rangeLabel, ruleFor } from '../src/lib/delivery.ts'
import { timeLeft } from '../src/lib/countdown.ts'
import { INDIA_STATES } from '../src/lib/india.ts'

const places = JSON.parse(readFileSync(new URL('../src/server/data/india-pincodes.json', import.meta.url), 'utf8'))
const week = { cutoffHour: 14, packingDays: 0, workingDays: [1, 2, 3, 4, 5, 6], holidays: [] }
const days = (minDays, maxDays = minDays) => ({ minDays, maxDays, deliver: true })
const ist = (s) => new Date(`${s}+05:30`)

test('counts working days from today, skipping Sunday', () => {
  // Thursday 24 December 2026, before the cut-off: Fri 1, Sat 2, Mon 3, Tue 4.
  assert.deepEqual(deliveryDates(days(3, 4), week, ist('2026-12-24T10:00:00')), { from: '2026-12-28', to: '2026-12-29' })
})
test('after the cut-off the count starts the next working day; exactly at it counts as after', () => {
  assert.equal(deliveryDates(days(3), week, ist('2026-12-24T13:59:59')).from, '2026-12-28')
  assert.equal(deliveryDates(days(3), week, ist('2026-12-24T14:00:00')).from, '2026-12-29')
  assert.equal(deliveryDates(days(3), { ...week, cutoffHour: 24 }, ist('2026-12-24T23:59:00')).from, '2026-12-28')
})
test("uses India's date, not the server's (UTC)", () => {
  // 20:00 UTC on the 24th is already 01:30 on Friday the 25th in India.
  assert.equal(deliveryDates(days(1), week, new Date('2026-12-24T20:00:00Z')).from, '2026-12-26')
})
test('an order on Sunday counts from Monday; holidays and packing days push it on', () => {
  assert.equal(deliveryDates(days(1), week, ist('2026-12-27T09:00:00')).from, '2026-12-29')
  assert.equal(deliveryDates(days(1), { ...week, holidays: ['2026-12-25'] }, ist('2026-12-24T09:00:00')).from, '2026-12-26')
  assert.equal(deliveryDates(days(1), { ...week, packingDays: 2 }, ist('2026-12-24T09:00:00')).from, '2026-12-28')
})
test('crosses the year', () => assert.equal(rangeLabel(...Object.values(deliveryDates(days(3, 6), week, ist('2026-12-30T09:00:00')))), 'Sat, 2 Jan – Wed, 6 Jan'))
test('settings with every day off still answer', () => {
  assert.match(deliveryDates(days(2), { ...week, workingDays: [], holidays: [] }, ist('2026-12-24T09:00:00')).from, /^2026-12-26$/)
})
test('the longest PIN code wins, then the state, then everywhere else', () => {
  const s = {
    rules: [
      { name: 'North', states: ['HR'], pins: [], ...days(5) },
      { name: 'Gurugram', states: [], pins: ['122'], ...days(3) },
      { name: 'One office', states: [], pins: ['122001'], ...days(1), deliver: false },
    ],
    otherMinDays: 7,
    otherMaxDays: 9,
  }
  assert.equal(ruleFor('122001', 'HR', s).deliver, false)
  assert.equal(ruleFor('122002', 'HR', s).minDays, 3)
  assert.equal(ruleFor('132001', 'HR', s).minDays, 5)
  assert.deepEqual(ruleFor('400001', 'MH', s), days(7, 9))
})
test('PIN codes as typed', () => {
  assert.equal(cleanPin(' 110 001 '), '110001')
  for (const bad of ['', '11000', '1100011', '010001', 'abcdef']) assert.equal(cleanPin(bad), null)
})
test('the PIN code list is whole: every state, no repeats, all six digits', () => {
  const all = Object.values(places).flatMap((v) => v.split(' '))
  assert.equal(all.length, 19586)
  assert.equal(new Set(all).size, all.length)
  assert.ok(all.every((p) => cleanPin(p) === p))
  assert.deepEqual([...new Set(Object.keys(places).map((k) => k.split('|')[0]))].sort(), Object.keys(INDIA_STATES).sort())
})
test('the countdown splits the time and ends', () => {
  const end = '2026-12-26T00:00:00.000Z'
  const at = (s) => Date.parse(s) / 1000
  assert.deepEqual(timeLeft(end, at('2026-12-24T22:58:57Z')), { days: 1, hours: 1, minutes: 1, seconds: 3 })
  assert.deepEqual(timeLeft(end, at('2026-12-25T23:59:59Z')), { days: 0, hours: 0, minutes: 0, seconds: 1 })
  assert.equal(timeLeft(end, at(end)), null)
  for (const bad of ['', undefined, 'soon']) assert.equal(timeLeft(bad, 0), null)
})
