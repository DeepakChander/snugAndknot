/**
 * Uploads on Cloudinary (src/server/cloudinary.ts) and how their pictures are shown and accepted.
 * Cloudinary itself is replaced by a stand-in fetch: no request leaves the machine.
 *   node --test scripts/cloudinary.test.mjs
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { registerHooks } from 'node:module'
import { afterEach, test } from 'node:test'

registerHooks({
  resolve(s, c, next) {
    if (s === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true }
    if (s.startsWith('@/')) return next(new URL(`../src/${s.slice(2)}.ts`, import.meta.url).href, c)
    return next(s, c)
  },
})
const cld = await import('../src/server/cloudinary.ts')
const { default: loader, cloudinaryShareCard } = await import('../src/lib/image-loader.ts')
const { detectVideo } = await import('../src/lib/video.ts')
const { productSchema } = await import('../src/server/validation.ts')

const CFG = { cloud: 'demo-shop', key: '123456789012345', secret: 'test-secret' }
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})
/** Records each request and answers with `reply(url, init)`. */
function standIn(reply) {
  const calls = []
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init })
    const { status = 200, body } = reply(String(url), init)
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  }
  return calls
}
const expected = (params, secret) => createHash('sha1').update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&') + secret).digest('hex')

test('CLOUDINARY_URL: the dashboard line, with or without its name; anything else is off', () => {
  assert.deepEqual(cld.cloudinaryConfig({ CLOUDINARY_URL: 'cloudinary://123:abc-DEF_9@demo-shop' }), { cloud: 'demo-shop', key: '123', secret: 'abc-DEF_9' })
  assert.deepEqual(cld.cloudinaryConfig({ CLOUDINARY_URL: '  CLOUDINARY_URL=cloudinary://123:abc@demo  ' }), { cloud: 'demo', key: '123', secret: 'abc' })
  for (const v of [undefined, '', 'cloudinary://123@demo', 'cloudinary://:abc@demo', 'https://123:abc@demo', 'cloudinary://123:abc@', 'not a url'])
    assert.equal(cld.cloudinaryConfig({ CLOUDINARY_URL: v }), null, String(v))
})

test("signature: Cloudinary's own worked example", () => {
  // From Cloudinary's "Generating authentication signatures" documentation.
  assert.equal(cld.sign({ eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop', public_id: 'sample_image', timestamp: 1315060510 }, 'abcd'), 'bfd09f95f331f558cbd1320e67aa8d488770583e')
})

test('image upload: signed for one new snk_img_ name; the secret is never sent', async () => {
  const calls = standIn(() => ({ body: { secure_url: 'https://res.cloudinary.com/demo-shop/image/upload/v1/snk_img_x.jpg', bytes: 1234 } }))
  const out = await cld.uploadImage(CFG, Buffer.from([1, 2, 3]), 'image/jpeg')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://api.cloudinary.com/v1_1/demo-shop/image/upload')
  const form = calls[0].init.body
  assert.match(out.id, cld.PUBLIC_ID)
  assert.equal(form.get('public_id'), out.id)
  assert.equal(form.get('api_key'), CFG.key)
  assert.equal(form.get('signature'), expected({ public_id: out.id, timestamp: form.get('timestamp') }, CFG.secret))
  assert.equal((await form.get('file').arrayBuffer()).byteLength, 3)
  for (const [, v] of form.entries()) assert.notEqual(v, CFG.secret)
  assert.deepEqual(out, { id: out.id, url: 'https://res.cloudinary.com/demo-shop/image/upload/v1/snk_img_x.jpg', bytes: 1234 })
})

test('image upload: a refusal is an error, not a broken address', async () => {
  standIn(() => ({ status: 401, body: { error: { message: 'Invalid Signature' } } }))
  await assert.rejects(cld.uploadImage(CFG, Buffer.from([1]), 'image/png'), /401.*Invalid Signature/)
})

test('video upload: the browser gets a signed form for one snk_vid_ name, never the secret', () => {
  const { uploadUrl, fields } = cld.signedVideoUpload(CFG)
  assert.equal(uploadUrl, 'https://api.cloudinary.com/v1_1/demo-shop/video/upload')
  assert.match(fields.public_id, /^snk_vid_[a-f0-9]{20}$/)
  assert.deepEqual(Object.keys(fields).sort(), ['api_key', 'public_id', 'signature', 'timestamp'])
  assert.equal(fields.signature, expected({ public_id: fields.public_id, timestamp: fields.timestamp }, CFG.secret))
  assert.ok(!JSON.stringify(fields).includes(CFG.secret))
  assert.notEqual(cld.signedVideoUpload(CFG).fields.public_id, fields.public_id, 'a new name each time')
})

test("library: only the shop's own files, images and videos, newest first", async () => {
  const calls = standIn((url) => ({
    body: {
      resources: url.includes('/resources/image/')
        ? [
            { public_id: 'snk_img_aaaaaaaaaaaaaaaaaaaa', format: 'jpg', bytes: 10, created_at: '2026-12-20T10:00:00Z', secure_url: 'https://res.cloudinary.com/demo-shop/image/upload/v1/snk_img_aaaaaaaaaaaaaaaaaaaa.jpg' },
            { public_id: 'someone_elses', format: 'png', bytes: 5, created_at: '2026-12-22T10:00:00Z', secure_url: 'https://x' },
          ]
        : [{ public_id: 'snk_vid_bbbbbbbbbbbbbbbbbbbb', format: 'mov', bytes: 99, created_at: '2026-12-21T10:00:00Z', secure_url: 'https://res.cloudinary.com/demo-shop/video/upload/v1/snk_vid_bbbbbbbbbbbbbbbbbbbb.mov' }],
    },
  }))
  const items = await cld.listUploads(CFG)
  assert.deepEqual(items.map((i) => [i.id, i.mime]), [['snk_vid_bbbbbbbbbbbbbbbbbbbb', 'video/quicktime'], ['snk_img_aaaaaaaaaaaaaaaaaaaa', 'image/jpeg']])
  assert.ok(calls.every((c) => c.init.headers.Authorization === `Basic ${Buffer.from(`${CFG.key}:${CFG.secret}`).toString('base64')}`))
  assert.ok(calls.some((c) => c.url.includes('/resources/image/upload?prefix=snk_img_')) && calls.some((c) => c.url.includes('/resources/video/upload?prefix=snk_vid_')))
})

test("delete: only the shop's own names, sent to the right kind, signed", async () => {
  const calls = standIn(() => ({ body: { result: 'ok' } }))
  assert.equal(await cld.destroyUpload(CFG, 'sample'), false)
  assert.equal(calls.length, 0, 'a name the shop did not make is never sent')
  assert.equal(await cld.destroyUpload(CFG, 'snk_vid_bbbbbbbbbbbbbbbbbbbb'), true)
  assert.equal(calls[0].url, 'https://api.cloudinary.com/v1_1/demo-shop/video/destroy')
  const form = calls[0].init.body
  assert.equal(form.get('signature'), expected({ invalidate: 'true', public_id: 'snk_vid_bbbbbbbbbbbbbbbbbbbb', timestamp: form.get('timestamp') }, CFG.secret))
  standIn(() => ({ body: { result: 'not found' } }))
  assert.equal(await cld.destroyUpload(CFG, 'snk_img_aaaaaaaaaaaaaaaaaaaa'), false)
})

const PHOTO = 'https://res.cloudinary.com/demo-shop/image/upload/v1734700000/snk_img_aaaaaaaaaaaaaaaaaaaa.jpg'

test('pictures: resized by Cloudinary at the widths on offer; share cards as a 1200 JPEG', () => {
  assert.equal(loader({ src: PHOTO, width: 700 }), 'https://res.cloudinary.com/demo-shop/image/upload/c_limit,w_828,f_auto,q_auto/v1734700000/snk_img_aaaaaaaaaaaaaaaaaaaa.jpg')
  assert.doesNotMatch(loader({ src: PHOTO, width: 640 }), /_next\/image/)
  const sized = 'https://res.cloudinary.com/demo-shop/image/upload/w_300/v1/x.jpg'
  assert.equal(loader({ src: sized, width: 640 }), sized, 'an address with its own resizing is left alone')
  assert.equal(cloudinaryShareCard('https://example.com/x.jpg'), null)
  assert.equal(cloudinaryShareCard(PHOTO), 'https://res.cloudinary.com/demo-shop/image/upload/c_limit,w_1200,f_jpg,q_auto/v1734700000/snk_img_aaaaaaaaaaaaaaaaaaaa.jpg')
})

test('a Cloudinary video plays as a video file', () => {
  const v = 'https://res.cloudinary.com/demo-shop/video/upload/v1/snk_vid_bbbbbbbbbbbbbbbbbbbb.mp4'
  assert.deepEqual(detectVideo(v), { kind: 'file', src: v })
})

test('product photos: Cloudinary image addresses are accepted; other Cloudinary paths and hosts are not', () => {
  // Only the photo is judged here: the rest of this bare product is incomplete on purpose.
  const ok = (src) => !(productSchema.safeParse({ title: 'T', handle: 'tt', price: 10, images: [{ src, alt: '' }] }).error?.issues ?? []).some((i) => i.path[0] === 'images')
  assert.equal(ok(PHOTO), true)
  assert.equal(ok('/api/media/img_0123456789abcdef0123'), true, 'older uploads still accepted')
  assert.equal(ok('https://res.cloudinary.com/demo-shop/video/upload/v1/x.mp4'), false)
  assert.equal(ok('https://res.cloudinary.com/demo-shop/raw/upload/v1/x.jpg'), false)
  assert.equal(ok('http://res.cloudinary.com/demo-shop/image/upload/v1/x.jpg'), false)
  assert.equal(ok('https://evil.example/demo-shop/image/upload/v1/x.jpg'), false)
})
