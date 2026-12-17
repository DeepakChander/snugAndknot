/**
 * Which uploads count as unused (src/server/repo/unused-media.ts), run against a throwaway in-memory
 * database built by the real migrations.
 *   node --test scripts/unused-media.test.mjs
 */
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const lite = new PGlite()
const rowsOf = (runner) => async (text, params) => (await runner.query(text, params)).rows
globalThis.__testDb = { query: rowsOf(lite), tx: (fn) => lite.transaction((t) => fn({ query: rowsOf(t) })) }
const CLIENT = 'data:text/javascript,' + encodeURIComponent('export const query = (...a) => globalThis.__testDb.query(...a); export const tx = (f) => globalThis.__testDb.tx(f)')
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
const { listUnusedMedia, deleteUnusedMedia } = await import('../src/server/repo/unused-media.ts')

const id = (n, kind = 'img') => `${kind}_${String(n).padStart(20, '0')}`
const url = (n) => `/api/media/${id(n)}`
const add = (mediaId, days = 30) =>
  lite.query(`INSERT INTO media (id, filename, mime, size, data, created_at) VALUES ($1, $1, $2, 10, '\\x00', now() - make_interval(days => $3))`, [mediaId, mediaId.startsWith('vid') ? 'video/mp4' : 'image/png', days])
const product = (handle, status, n) => lite.query('INSERT INTO products (id, handle, title, price, status, images) VALUES ($1, $1, $1, 10, $2, $3)', [handle, status, JSON.stringify([{ src: url(n), alt: '' }])])
const unusedIds = async () => (await listUnusedMedia()).map((m) => m.id).sort()

before(async () => {
  for (const m of MIGRATIONS) await lite.exec(m.sql)
  for (let n = 1; n <= 9; n++) await add(id(n))
  await add(id(10), 1)
  await add(id(11, 'vid'))
  await product('live', 'active', 1)
  await product('draft', 'draft', 2)
  await lite.query(`INSERT INTO settings (key, value) VALUES ('test-home', $1)`, [JSON.stringify({ deep: [{ banner: url(3) }] })])
  await lite.query(`INSERT INTO collections (id, handle, title, image) VALUES ('c', 'c', 'c', $1)`, [url(4)])
  // The log of admin emails names every upload: that is not a use.
  await lite.query(`INSERT INTO notifications (id, type, subject, to_email, body_html, body_text) VALUES ('n', 'image.created', $1, 'a@example.com', $1, $1)`, [url(5)])
})

test('lists only old files nothing uses; drafts, settings and collections count as use', async () => {
  assert.deepEqual(await unusedIds(), [...[5, 6, 7, 8, 9].map((n) => id(n)), id(11, 'vid')].sort())
})

test('a new upload is never listed, even before it is on a product', async () => {
  assert.ok(!(await unusedIds()).includes(id(10)))
})

test('a table added later counts as use without any change here', async () => {
  await lite.exec('CREATE TABLE later (note JSONB)')
  await lite.query('INSERT INTO later VALUES ($1)', [JSON.stringify({ x: [url(9)] })])
  assert.ok(!(await unusedIds()).includes(id(9)))
})

test('removing: only unused ones go, even when ids in use are asked for', async () => {
  // Number 6 is put back on a product after the list was shown.
  await product('back', 'active', 6)
  assert.deepEqual(await deleteUnusedMedia([id(1), id(5), id(6), id(10), id(11, 'vid')]), { count: 2, bytes: 20 })
  const left = (await lite.query('SELECT id FROM media ORDER BY id')).rows.map((r) => r.id)
  assert.deepEqual(left, [1, 2, 3, 4, 6, 7, 8, 9, 10].map((n) => id(n)))
})
