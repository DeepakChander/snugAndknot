/**
 * Unit tests for the size guide helpers (src/lib/size-guide.ts): unit conversion, which chart a
 * product uses, which drawing explains a measurement, and new chart ids.
 *   node --test scripts/size-guide.test.mjs
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chartFor, chartId, convertMeasure, measureKey } from '../src/lib/size-guide.ts'

test('inches and centimetres: every number converts, ranges too', () => {
  assert.equal(convertMeasure('44', 'in', 'cm'), '112', '111.76 → nearest half')
  assert.equal(convertMeasure('25.5', 'in', 'cm'), '65')
  assert.equal(convertMeasure('22.75', 'in', 'cm'), '58')
  assert.equal(convertMeasure('32–34', 'in', 'cm'), '81.5–86.5')
  assert.equal(convertMeasure('112', 'cm', 'in'), '44', 'back to inches, nearest quarter')
  assert.equal(convertMeasure('57', 'cm', 'in'), '22.5')
  assert.equal(convertMeasure('Free size', 'in', 'cm'), 'Free size', 'text stays')
  assert.equal(convertMeasure('44', 'in', 'in'), '44')
})

test('a product uses its own chart, else the first', () => {
  const guide = { charts: [{ id: 'men' }, { id: 'women' }], howTo: [], fitNote: '' }
  assert.equal(chartFor(guide, 'women').id, 'women')
  assert.equal(chartFor(guide, 'gone').id, 'men', 'a removed chart falls back to the first')
  assert.equal(chartFor(guide, undefined).id, 'men')
  assert.equal(chartFor({ charts: [], howTo: [], fitNote: '' }, 'x'), null)
})

test('the drawing for a measurement, from its heading', () => {
  assert.equal(measureKey('CHEST'), 'chest')
  assert.equal(measureKey('Bust'), 'chest')
  assert.equal(measureKey('Sleeve length'), 'sleeve', 'sleeve wins over length')
  assert.equal(measureKey('Length'), 'length')
  assert.equal(measureKey('Shoulder'), 'shoulder')
  assert.equal(measureKey('Hips'), 'hips')
  assert.equal(measureKey('Inseam'), null)
})

test('new chart ids are unique', () => {
  assert.equal(chartId("Men's knitwear", []), 'men-s-knitwear')
  assert.equal(chartId('Chart 2', ['chart-2']), 'chart-2-2')
  assert.equal(chartId('!!!', []), 'chart')
})
