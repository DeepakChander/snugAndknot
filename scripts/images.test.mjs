/**
 * Unit tests for picture sizes: which address each picture is fetched from (src/lib/image-loader.ts)
 * and the resizing itself (src/server/images.ts).
 *   node --test scripts/images.test.mjs
 */
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import sharp from 'sharp'

// "@/…" is the app's own alias for src/.
registerHooks({ resolve: (s, c, next) => next(s.startsWith('@/') ? new URL(`../src/${s.slice(2)}.ts`, import.meta.url).href : s, c) })
const { default: loader } = await import('../src/lib/image-loader.ts')
const { askedWidth, resized, shrunkUpload } = await import('../src/server/images.ts')

const ID = 'img_0123456789abcdef0123'
/** Noise, so the files are as hard to compress as a photograph. */
const photo = (width, height, channels = 3) =>
  sharp({ create: { width, height, channels, background: '#888', noise: { type: 'gaussian', mean: 128, sigma: 30 } } })

test('no picture goes through the Vercel optimiser', () => {
  for (const src of [`/api/media/${ID}`, '/images/a/b.jpg', "/images/collection-home/Artisan's.png", '/images/x.svg', 'https://images.unsplash.com/photo-1?w=2000&h=900', 'https://images.pexels.com/p/1.jpeg', 'https://i.ytimg.com/vi/x/hq.jpg'])
    assert.doesNotMatch(loader({ src, width: 640 }), /_next\/image/)
})

test('addresses: uploads, built-in pictures, outside hosts, everything else', () => {
  assert.equal(loader({ src: `/api/media/${ID}`, width: 640 }), `/api/media/${ID}?w=640`)
  assert.equal(loader({ src: '/images/a/b.jpg', width: 700 }), '/api/picture?src=%2Fimages%2Fa%2Fb.jpg&w=828', 'rounds up to a width on offer')
  assert.equal(loader({ src: '/images/a/b.jpg', width: 9999 }), '/api/picture?src=%2Fimages%2Fa%2Fb.jpg&w=2560')
  const u = new URL(loader({ src: 'https://images.unsplash.com/photo-1?w=2000&h=900', width: 384 }))
  assert.equal(u.searchParams.get('w'), '384')
  assert.equal(u.searchParams.get('h'), null)
  assert.equal(loader({ src: '/images/x.svg', width: 640 }), '/images/x.svg')
})

test('only the widths the site uses are accepted', () => {
  assert.equal(askedWidth('640'), 640)
  for (const w of [null, '', '0', '641', '-640', '1e9', 'x']) assert.equal(askedWidth(w), null)
})

test('resizing: smaller WebP, never enlarged, JPEG on request', async () => {
  const png = await photo(1122, 1402).png().toBuffer()
  const small = await resized(png, 640)
  const meta = await sharp(small.data).metadata()
  assert.deepEqual([small.mime, meta.format, meta.width, meta.height], ['image/webp', 'webp', 640, 800])
  assert.ok(small.data.length < png.length)
  assert.equal((await sharp((await resized(png, 1920)).data).metadata()).width, 1122)
  assert.equal((await resized(png, 640, 'jpeg')).mime, 'image/jpeg')
})

test('a sideways phone photo comes out upright', async () => {
  const turned = await photo(800, 400).jpeg().withMetadata({ orientation: 6 }).toBuffer()
  const meta = await sharp((await resized(turned, 256)).data).metadata()
  assert.deepEqual([meta.width, meta.height], [256, 512])
})

test('a broken file gives null, so the original is sent', async () => {
  const quiet = console.error
  console.error = () => {}
  assert.equal(await resized(Buffer.from('not a picture'), 640), null)
  assert.equal(await shrunkUpload(Buffer.from('not a picture')), null)
  console.error = quiet
})

test('animations are left alone', async () => {
  const frame = await photo(40, 40).png().toBuffer()
  const gif = await sharp([frame, await sharp(frame).negate().png().toBuffer()], { join: { animated: true } }).gif().toBuffer()
  assert.equal((await sharp(gif).metadata()).pages, 2)
  assert.equal(await resized(gif, 96), null)
  assert.equal(await shrunkUpload(gif), null)
})

test('uploads: a PNG photograph becomes a much smaller JPEG, no side over 2560', async () => {
  const png = await photo(3000, 1500).png().toBuffer()
  const out = await shrunkUpload(png)
  const meta = await sharp(out.data).metadata()
  assert.deepEqual([out.mime, meta.width, meta.height], ['image/jpeg', 2560, 1280])
  assert.ok(out.data.length < png.length / 2)
})

test('uploads: see-through parts are kept', async () => {
  const clear = await sharp({ create: { width: 600, height: 600, channels: 4, background: { r: 200, g: 20, b: 20, alpha: 0.4 } } }).png({ compressionLevel: 0 }).toBuffer()
  const out = await shrunkUpload(clear)
  assert.equal(out.mime, 'image/png')
  assert.equal((await sharp(out.data).stats()).isOpaque, false)
})

test('uploads: a file that would not get smaller is kept as it is', async () => {
  const tight = await photo(400, 400).jpeg({ quality: 30, mozjpeg: true }).toBuffer()
  assert.equal(await shrunkUpload(tight), null)
})
