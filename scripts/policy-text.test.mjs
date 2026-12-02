/**
 * Unit tests for the return-window wording (src/lib/policy.ts): a one-day window reads as the
 * December policy's 24 hours; any other window keeps the wording the site always had.
 *   node --test scripts/policy-text.test.mjs
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { returnWindowLabel, returnWindowSpan } from '../src/lib/policy.ts'

test('a one-day window reads as 24 hours', () => {
  assert.equal(returnWindowLabel(1), '24-hour')
  assert.equal(returnWindowSpan(1), '24 hours')
})

test('other windows read exactly as before', () => {
  for (const d of [7, 14, 30]) {
    assert.equal(returnWindowLabel(d), `${d}-day`)
    assert.equal(returnWindowSpan(d), `${d} days`)
  }
})
