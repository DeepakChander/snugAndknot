'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { useUIStore } from '@/stores/ui-store'
import { useCurrency, useMoney, useSettings } from '@/components/providers/SettingsProvider'
import { currencySymbol } from '@/lib/currency'
import { Badge, Btn, Card, Input, PageHeader, Select, STATUS_TONE, Textarea, Toggle, confirmAction, useMutate } from './ui'
import { VideoField } from './VideoField'
import SaleTimerCard from './SaleTimerCard'
import ProductPhotos, { type DraftColor, type DraftImage } from './ProductPhotos'
import { cn } from '@/lib/format'
import { MAX_PRODUCT_VIDEOS, productVideos } from '@/lib/video'
import type { Category, Gender, PriceBook, Product, ProductStatus } from '@/types/commerce'

/** `prices`: this variant's own price per additional currency; empty inherits the product's. */
type VariantRow = { id?: string; title?: string; sku: string; size: string; color: string; price: string; compareAtPrice: string; inventory: string; prices: Record<string, string> }

interface Draft {
  title: string
  handle: string
  description: string
  vendor: string
  productType: string
  gender: Gender
  category: string
  tags: string
  price: string
  compareAtPrice: string
  /** Per additional currency (e.g. INR): price and compare-at. An empty price: not sold in it yet. */
  prices: Record<string, { price: string; compareAtPrice: string }>
  images: DraftImage[]
  colors: DraftColor[]
  colorGroup: string
  videos: string[]
  /** HSN code for GST invoices; empty: the default in Settings → Invoices. */
  hsn: string
  sizeChart: string
  /** The "Sale ends in" countdown. */
  saleTimer: { on: boolean; endsAt: string }
  fabric: string
  fit: string
  care: string
  sustainability: string
  features: string
  featured: boolean
  isNew: boolean
  bestseller: boolean
  status: ProductStatus
  seoTitle: string
  seoDescription: string
  variants: VariantRow[]
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

function swap<T>(arr: T[], i: number, j: number) {
  const a = [...arr]
  ;[a[i], a[j]] = [a[j], a[i]]
  return a
}

function toDraft(p: Product | null): Draft {
  // Keys by position, so the server's render and the browser's agree; colours added later get new ones.
  const colors: DraftColor[] = (p?.colors ?? []).map((c, i) => ({ key: `saved-${i}`, name: c.name, hex: c.hex }))
  return {
    title: p?.title ?? '',
    handle: p?.handle ?? '',
    description: p?.description ?? '',
    vendor: p?.vendor ?? 'Snug&Knot',
    productType: p?.productType ?? '',
    gender: p?.gender ?? 'women',
    category: p?.category ?? '',
    tags: (p?.tags ?? []).join(', '),
    price: p ? String(p.price) : '',
    compareAtPrice: p?.compareAtPrice ? String(p.compareAtPrice) : '',
    prices: Object.fromEntries(Object.entries(p?.prices ?? {}).map(([c, x]) => [c, { price: String(x.price), compareAtPrice: x.compareAtPrice ? String(x.compareAtPrice) : '' }])),
    // A photo tagged with a colour the piece no longer has is shown for every colour.
    images: (p?.images ?? []).map(({ color, ...img }) => ({ ...img, colorKey: colors.find((c) => c.name === color)?.key ?? '' })),
    colors,
    colorGroup: p?.details.colorGroup ?? '',
    videos: p ? productVideos(p.details) : [],
    hsn: p?.details.hsn ?? '',
    sizeChart: p?.details.sizeChart ?? '',
    saleTimer: p?.details.saleTimer ?? { on: false, endsAt: '' },
    fabric: p?.details.fabric ?? '',
    fit: p?.details.fit ?? '',
    care: p?.details.care ?? '',
    sustainability: p?.details.sustainability ?? '',
    features: (p?.details.features ?? []).join('\n'),
    featured: p?.featured ?? false,
    isNew: p?.isNew ?? true,
    bestseller: p?.bestseller ?? false,
    status: p?.status ?? 'draft',
    seoTitle: p?.seoTitle ?? '',
    seoDescription: p?.seoDescription ?? '',
    variants: (p?.variants ?? []).map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      size: v.size ?? '',
      color: v.color ?? '',
      price: String(v.price),
      compareAtPrice: v.compareAtPrice ? String(v.compareAtPrice) : '',
      inventory: String(v.inventory),
      prices: Object.fromEntries(Object.entries(v.prices ?? {}).map(([c, x]) => [c, String(x.price)])),
    })),
  }
}

/** Category choices for a product in `gender`: its department's, by menu group, then the department-less ones. */
function categoryOptions(categories: Category[], gender: Gender) {
  const own = categories.filter((c) => c.department === gender || (gender === 'unisex' && (c.department === 'men' || c.department === 'women')))
  const label = (c: Category) => (gender === 'unisex' ? `${c.department === 'men' ? 'Men' : 'Women'} · ` : '') + (c.group || 'Other')
  const groups = [...new Set(own.map(label))]
  return [
    ...groups.map((g) => ({ label: g, items: own.filter((c) => label(c) === g) })),
    { label: 'No department', items: categories.filter((c) => !c.department) },
  ].filter((g) => g.items.length)
}

export default function ProductEditor({ product, categories }: { product: Product | null; categories: Category[] }) {
  const router = useRouter()
  const money = useMoney()
  const { all } = useCurrency()
  const baseCur = all[0]
  const charts = useSettings().sizeGuide?.charts ?? []
  const extra = all.slice(1)
  const addToast = useUIStore((s) => s.addToast)
  const { run, busy, fieldErrors } = useMutate()
  const [d, setD] = useState<Draft>(() => toDraft(product))
  const [handleTouched, setHandleTouched] = useState(!!product)
  const [sizesInput, setSizesInput] = useState('XS, S, M, L, XL')
  const isNew = !product

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const err = (k: string) => fieldErrors[k]

  const totalStock = useMemo(() => d.variants.reduce((s, v) => s + (parseInt(v.inventory, 10) || 0), 0), [d.variants])

  function payload() {
    const num = (v: string) => (v.trim() === '' ? null : Number(v))
    // Only the shop's current currencies, and only those with a price, are sent.
    const productPrices: PriceBook = {}
    for (const c of extra) {
      const x = d.prices[c.code]
      if (x && x.price.trim() !== '') productPrices[c.code] = { price: Number(x.price), compareAtPrice: num(x.compareAtPrice) }
    }
    return {
      handle: d.handle,
      title: d.title,
      description: d.description,
      details: {
        fabric: d.fabric || undefined,
        fit: d.fit || undefined,
        care: d.care || undefined,
        sustainability: d.sustainability || undefined,
        colorGroup: d.colorGroup.trim() || undefined,
        hsn: d.hsn.trim() || undefined,
        sizeChart: d.sizeChart || undefined,
        saleTimer: d.saleTimer.on || d.saleTimer.endsAt ? d.saleTimer : undefined,
        videos: d.videos.map((v) => v.trim()).filter(Boolean),
        // Replaced by `videos`; cleared so the older single video does not come back.
        video: undefined,
        features: d.features
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      },
      vendor: d.vendor,
      productType: d.productType,
      gender: d.gender,
      category: d.category,
      tags: d.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      price: Number(d.price),
      compareAtPrice: num(d.compareAtPrice),
      prices: productPrices,
      images: d.images
        .filter((i) => i.src.trim())
        .map(({ colorKey, ...img }) => ({ ...img, color: d.colors.find((c) => c.key === colorKey)?.name.trim() || undefined })),
      colors: d.colors.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), hex: c.hex })),
      featured: d.featured,
      isNew: d.isNew,
      bestseller: d.bestseller,
      status: d.status,
      seoTitle: d.seoTitle || null,
      seoDescription: d.seoDescription || null,
      variants: d.variants.map((v) => ({
        id: v.id,
        title: v.title,
        sku: v.sku,
        size: v.size || null,
        color: v.color || null,
        price: v.price.trim() === '' ? Number(d.price) : Number(v.price),
        compareAtPrice: num(v.compareAtPrice) ?? num(d.compareAtPrice),
        inventory: parseInt(v.inventory, 10) || 0,
        prices: Object.fromEntries(
          extra
            .filter((c) => (v.prices?.[c.code] ?? '').trim() !== '')
            .map((c) => [c.code, { price: Number(v.prices[c.code]), compareAtPrice: productPrices[c.code]?.compareAtPrice ?? null }])
        ) as PriceBook,
      })),
    }
  }

  async function save() {
    if (isNew) {
      const res = await run<{ product: Product }>('POST', '/api/admin/products', payload(), 'Product created.')
      if (res) router.replace(`/admin/products/${res.product.id}`)
    } else {
      const res = await run<{ product: Product }>('PUT', `/api/admin/products/${product.id}`, payload(), 'Changes saved — the storefront is updated.')
      if (res) setD(toDraft(res.product))
    }
  }

  async function remove() {
    if (!product || !confirmAction(`Delete “${product.title}”? This removes it, its variants and its reviews. Orders keep their history.`)) return
    const res = await run('DELETE', `/api/admin/products/${product.id}`, undefined, 'Product deleted.')
    if (res) router.push('/admin/products')
  }

  function generateVariants() {
    const sizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const named = d.colors.map((c) => c.name.trim()).filter(Boolean)
    const colors = named.length ? named : ['']
    const base = (d.handle || slug(d.title) || 'item').toUpperCase().replace(/-/g, '').slice(0, 10)
    const rows: VariantRow[] = []
    for (const color of colors) {
      for (const size of sizes) {
        const existing = d.variants.find((v) => v.size === size && v.color === color)
        rows.push(
          existing ?? {
            sku: `SNK-${base}-${color ? color.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() + '-' : ''}${size.replace(/\s+/g, '').toUpperCase()}`,
            size,
            color,
            price: '',
            compareAtPrice: '',
            inventory: '0',
            prices: {},
          }
        )
      }
    }
    set('variants', rows)
  }

  /** The sizes and stock for sale in one colour. */
  const stockFor = (name: string) => {
    const rows = d.variants.filter((v) => v.color.trim() === name)
    return { sizes: rows.map((v) => v.size).filter(Boolean), stock: rows.reduce((s, v) => s + (parseInt(v.inventory, 10) || 0), 0) }
  }

  /** A colour with no sizes yet gets the sizes the piece already has (or the usual ones), with no stock. */
  function addSizesFor(color: string) {
    const known = [...new Set(d.variants.map((v) => v.size.trim()).filter(Boolean))]
    const sizes = known.length
      ? known
      : sizesInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
    const base = (d.handle || slug(d.title) || 'item').toUpperCase().replace(/-/g, '').slice(0, 10)
    const code = color.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase()
    const rows: VariantRow[] = sizes.map((size) => ({ sku: `SNK-${base}-${code ? code + '-' : ''}${size.replace(/\s+/g, '').toUpperCase()}`, size, color, price: '', compareAtPrice: '', inventory: '0', prices: {} }))
    // A size-only row with no colour becomes this colour's instead of staying beside it.
    setD((x) => ({ ...x, variants: [...x.variants.filter((v) => v.color.trim() || !sizes.includes(v.size.trim())), ...rows] }))
    addToast(`Added sizes ${sizes.join(', ')} for ${color}. Set their stock in Variants & stock, then save.`)
  }

  return (
    <>
      <PageHeader
        back={
          <Link href="/admin/products" className="mb-2 inline-block text-xs text-stone hover:text-ink">
            ← Products
          </Link>
        }
        title={isNew ? 'New product' : d.title || 'Untitled'}
        description={isNew ? 'Fill in the details, add at least one variant, then save. New products start as drafts.' : <>Status <Badge tone={STATUS_TONE[d.status]}>{d.status}</Badge> · {totalStock} in stock across {d.variants.length} variant(s)</>}
        actions={
          <>
            {!isNew ? (
              <a href={`/product/${product.handle}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-full border border-ink/15 bg-white px-4 text-sm hover:border-ink/40">
                View on store ↗
              </a>
            ) : null}
            <Btn onClick={save} loading={busy}>
              {isNew ? 'Create product' : 'Save changes'}
            </Btn>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <Card title="Basics">
            <div className="grid gap-4">
              <Input
                label="Title"
                value={d.title}
                error={err('title')}
                onChange={(e) => {
                  const title = e.target.value
                  setD((x) => ({ ...x, title, handle: handleTouched ? x.handle : slug(title) }))
                }}
              />
              <Input
                label="URL handle"
                prefix="/"
                value={d.handle}
                error={err('handle')}
                hint={`The address of the product page: /product/${d.handle || 'your-handle'}`}
                onChange={(e) => {
                  setHandleTouched(true)
                  set('handle', e.target.value.toLowerCase())
                }}
              />
              <Textarea label="Description" rows={7} value={d.description} error={err('description')} onChange={(e) => set('description', e.target.value)} />
            </div>
          </Card>

          <ProductPhotos
            title={d.title}
            images={d.images}
            colors={d.colors}
            error={err('images') ?? Object.entries(fieldErrors).find(([k]) => k.startsWith('images.'))?.[1]}
            colorError={Object.entries(fieldErrors).find(([k]) => k.startsWith('colors'))?.[1]}
            stockFor={stockFor}
            onImages={(images) => set('images', images)}
            onColors={(colors) => set('colors', colors)}
            onRename={(from, to) => setD((x) => ({ ...x, variants: x.variants.map((v) => (v.color.trim() === from ? { ...v, color: to } : v)) }))}
            onRemoveColor={(name) => setD((x) => ({ ...x, variants: x.variants.filter((v) => v.color.trim() !== name) }))}
            onAddSizes={addSizesFor}
          />

          <Card title={`Videos (${d.videos.length})`}>
            <p className="mb-4 text-xs text-stone">Shown in the middle of the product page, under the photos, so shoppers can see how the piece looks and moves. Upload a short clip from your computer and it plays on its own, muted, on a loop; or paste a YouTube or Instagram link. Add as many as {MAX_PRODUCT_VIDEOS}.</p>
            <div className="space-y-3">
              {d.videos.map((v, i) => (
                <div key={i} className="rounded-xl border border-ink/10 bg-white p-3">
                  <VideoField label={`Video ${i + 1}`} value={v} error={err(`details.videos.${i}`)} onChange={(url) => set('videos', d.videos.map((x, j) => (j === i ? url : x)))}>
                    <Btn size="sm" variant="ghost" disabled={i === 0} aria-label={`Move video ${i + 1} earlier`} onClick={() => set('videos', swap(d.videos, i, i - 1))}>
                      ↑
                    </Btn>
                    <Btn size="sm" variant="ghost" disabled={i === d.videos.length - 1} aria-label={`Move video ${i + 1} later`} onClick={() => set('videos', swap(d.videos, i, i + 1))}>
                      ↓
                    </Btn>
                    <Btn size="sm" variant="ghost" className="text-error" onClick={() => set('videos', d.videos.filter((_, j) => j !== i))}>
                      Remove
                    </Btn>
                  </VideoField>
                </div>
              ))}
            </div>
            <Btn size="sm" variant="outline" className="mt-3" disabled={d.videos.length >= MAX_PRODUCT_VIDEOS} onClick={() => set('videos', [...d.videos, ''])}>
              {d.videos.length ? '+ Add another video' : '+ Add a video'}
            </Btn>
            {err('details.videos') ? <p className="mt-2 text-xs text-error">{err('details.videos')}</p> : null}
          </Card>

          <Card title="Pricing">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={extra.length ? `Price (${baseCur.code})` : 'Price'} type="number" min={0} step="0.01" prefix={currencySymbol(baseCur.code, baseCur.locale)} value={d.price} error={err('price')} onChange={(e) => set('price', e.target.value)} hint="Default price for variants without their own." />
              <Input label={`Compare-at price${extra.length ? ` (${baseCur.code})` : ''} (optional)`} type="number" min={0} step="0.01" prefix={currencySymbol(baseCur.code, baseCur.locale)} value={d.compareAtPrice} error={err('compareAtPrice')} onChange={(e) => set('compareAtPrice', e.target.value)} hint="Shown struck through when higher than the price." />
              {extra.map((c) => {
                const x = d.prices[c.code] ?? { price: '', compareAtPrice: '' }
                const setX = (patch: Partial<typeof x>) => set('prices', { ...d.prices, [c.code]: { ...x, ...patch } })
                return [
                  <Input
                    key={`${c.code}-price`}
                    label={`Price (${c.code})`}
                    type="number"
                    min={0}
                    step="0.01"
                    prefix={currencySymbol(c.code, c.locale)}
                    value={x.price}
                    error={err(`prices.${c.code}.price`)}
                    onChange={(e) => setX({ price: e.target.value })}
                    hint={x.price.trim() ? 'Shoppers paying in this currency see this price.' : `Empty: not sold in ${c.code} yet.`}
                  />,
                  <Input key={`${c.code}-compare`} label={`Compare-at price (${c.code}) (optional)`} type="number" min={0} step="0.01" prefix={currencySymbol(c.code, c.locale)} value={x.compareAtPrice} error={err(`prices.${c.code}.compareAtPrice`)} onChange={(e) => setX({ compareAtPrice: e.target.value })} />,
                ]
              })}
            </div>
          </Card>

          <SaleTimerCard value={d.saleTimer} onChange={(v) => set('saleTimer', v)} error={err('details.saleTimer.endsAt')} onSale={Number(d.compareAtPrice) > Number(d.price)} />

          <Card title="Same style in other colours (optional)">
            <Input
              label="Colour group"
              value={d.colorGroup}
              error={fieldErrors['details.colorGroup']}
              onChange={(e) => set('colorGroup', e.target.value)}
              placeholder="e.g. half-zip-knit-jumper"
              hint="Only if each colour is its own product. Give those products the same group name and each product page shows the other colours, linking to them. For colours inside this one product, use “Add a colour” above instead."
            />
          </Card>

          <Card
            title={`Variants & stock (${d.variants.length})`}
            actions={
              <div className="flex items-center gap-2">
                <input value={sizesInput} onChange={(e) => setSizesInput(e.target.value)} className="h-8 w-40 rounded-full border border-ink/15 bg-white px-3 text-xs" aria-label="Sizes to generate" />
                <Btn size="sm" variant="outline" onClick={generateVariants}>
                  Generate sizes × colours
                </Btn>
              </div>
            }
            pad={false}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-left text-xs text-stone">
                  <tr>
                    <th className="px-4 py-2 font-medium">SKU</th>
                    <th className="px-2 py-2 font-medium">Size</th>
                    <th className="px-2 py-2 font-medium">Colour</th>
                    <th className="px-2 py-2 font-medium">Price</th>
                    <th className="px-2 py-2 font-medium">Compare-at</th>
                    {extra.map((c) => (
                      <th key={c.code} className="px-2 py-2 font-medium">
                        {c.code} price
                      </th>
                    ))}
                    <th className="px-2 py-2 font-medium">Stock</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {d.variants.map((v, i) => {
                    const upd = (patch: Partial<VariantRow>) => set('variants', d.variants.map((x, j) => (j === i ? { ...x, ...patch } : x)))
                    const cell = 'h-9 w-full rounded-lg border border-ink/15 bg-white px-2 text-sm outline-none focus:border-ink/50'
                    return (
                      <tr key={v.id ?? `new-${i}`} className="border-t border-ink/5">
                        <td className="px-4 py-2">
                          <input value={v.sku} onChange={(e) => upd({ sku: e.target.value })} className={cn(cell, 'font-mono text-xs', fieldErrors[`variants.${i}.sku`] && 'border-error')} aria-label="SKU" />
                        </td>
                        <td className="px-2 py-2">
                          <input value={v.size} onChange={(e) => upd({ size: e.target.value })} className={cn(cell, 'w-20')} aria-label="Size" />
                        </td>
                        <td className="px-2 py-2">
                          <input value={v.color} list="variant-colours" onChange={(e) => upd({ color: e.target.value })} className={cn(cell, 'w-28')} aria-label="Colour" />
                        </td>
                        <td className="px-2 py-2">
                          <input type="number" min={0} step="0.01" value={v.price} placeholder={d.price} onChange={(e) => upd({ price: e.target.value })} className={cn(cell, 'w-24')} aria-label="Price" />
                        </td>
                        <td className="px-2 py-2">
                          <input type="number" min={0} step="0.01" value={v.compareAtPrice} placeholder={d.compareAtPrice} onChange={(e) => upd({ compareAtPrice: e.target.value })} className={cn(cell, 'w-24')} aria-label="Compare-at price" />
                        </td>
                        {extra.map((c) => (
                          <td key={c.code} className="px-2 py-2">
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={v.prices?.[c.code] ?? ''}
                              placeholder={d.prices[c.code]?.price ?? ''}
                              onChange={(e) => upd({ prices: { ...v.prices, [c.code]: e.target.value } })}
                              className={cn(cell, 'w-24')}
                              aria-label={`${c.code} price`}
                            />
                          </td>
                        ))}
                        <td className="px-2 py-2">
                          <input type="number" min={0} step={1} value={v.inventory} onChange={(e) => upd({ inventory: e.target.value })} className={cn(cell, 'w-20', (parseInt(v.inventory, 10) || 0) === 0 && 'border-error/40')} aria-label="Stock" />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Btn size="sm" variant="ghost" className="text-error" onClick={() => set('variants', d.variants.filter((_, j) => j !== i))}>
                            Remove
                          </Btn>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <datalist id="variant-colours">
                {d.colors.map((c) => (
                  <option key={c.key} value={c.name} />
                ))}
              </datalist>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 px-4 py-3">
              <Btn size="sm" variant="outline" onClick={() => set('variants', [...d.variants, { sku: '', size: '', color: d.colors[0]?.name ?? '', price: '', compareAtPrice: '', inventory: '0', prices: {} }])}>
                Add variant
              </Btn>
              <span className="text-xs text-stone">
                {totalStock} in stock · empty price uses {d.price ? money(Number(d.price)) : 'the product price'}
              </span>
            </div>
            {err('variants') ? <p className="px-4 pb-3 text-xs text-error">{err('variants')}</p> : null}
            {Object.entries(fieldErrors)
              .filter(([k]) => k.startsWith('variants.'))
              .slice(0, 3)
              .map(([k, m]) => (
                <p key={k} className="px-4 pb-2 text-xs text-error">
                  Variant {Number(k.split('.')[1]) + 1}: {m}
                </p>
              ))}
          </Card>

          <Card title="Fabric, fit & care">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Fabric" value={d.fabric} onChange={(e) => set('fabric', e.target.value)} placeholder="100% Merino Wool" />
              <Input label="Fit" value={d.fit} onChange={(e) => set('fit', e.target.value)} placeholder="Relaxed fit with V-neckline" />
              <Textarea label="Care" rows={2} wrapClassName="sm:col-span-2" value={d.care} onChange={(e) => set('care', e.target.value)} />
              <Textarea label="Sourcing / sustainability" rows={2} wrapClassName="sm:col-span-2" value={d.sustainability} onChange={(e) => set('sustainability', e.target.value)} />
              <Textarea label="Features (one per line)" rows={5} wrapClassName="sm:col-span-2" value={d.features} onChange={(e) => set('features', e.target.value)} />
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card title="Status">
            <div className="space-y-4">
              <Select label="Visibility" value={d.status} onChange={(e) => set('status', e.target.value as ProductStatus)}>
                <option value="active">Active — on the storefront</option>
                <option value="draft">Draft — hidden</option>
                <option value="archived">Archived — hidden</option>
              </Select>
              <Toggle checked={d.featured} onChange={(v) => set('featured', v)} label="Featured" description="Sorted first and shown in the home page edit." />
              <Toggle checked={d.isNew} onChange={(v) => set('isNew', v)} label="New" description="Shows the “New” badge." />
              <Toggle checked={d.bestseller} onChange={(v) => set('bestseller', v)} label="Bestseller" />
            </div>
          </Card>
          <Card title="Organisation">
            <div className="space-y-4">
              <Select
                label="Department"
                value={d.gender}
                onChange={(e) => {
                  const gender = e.target.value as Gender
                  set('gender', gender)
                  // A category from the old department no longer fits: clear it rather than keep it silently.
                  if (d.category && !categoryOptions(categories, gender).some((g) => g.items.some((c) => c.slug === d.category))) set('category', '')
                }}
              >
                <option value="women">Women</option>
                <option value="men">Men</option>
                <option value="kids">Kids</option>
                <option value="unisex">Unisex (women & men)</option>
              </Select>
              <Select label="Category" value={d.category} onChange={(e) => set('category', e.target.value)} hint={<Link href="/admin/categories" className="underline">Manage categories</Link>}>
                <option value="">No category</option>
                {/* The department's own categories under their menu headings, then any with no department. */}
                {categoryOptions(categories, d.gender).map(({ label, items }) => (
                  <optgroup key={label} label={label}>
                    {items.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
                {d.category && !categories.some((c) => c.slug === d.category) ? <option value={d.category}>{d.category} (missing)</option> : null}
              </Select>
              <Input label="Product type" value={d.productType} onChange={(e) => set('productType', e.target.value)} placeholder="Cardigan" />
              <Input label="Tags" value={d.tags} onChange={(e) => set('tags', e.target.value)} hint="Comma separated — used by search." />
              <Input label="Vendor" value={d.vendor} onChange={(e) => set('vendor', e.target.value)} />
              <Input
                label="HSN code (GST invoices)"
                inputMode="numeric"
                value={d.hsn}
                error={fieldErrors['details.hsn']}
                onChange={(e) => set('hsn', e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Default from Settings → Invoices"
                hint="Only if this piece needs a different code, e.g. 6109 for a cotton T-shirt."
              />
              <Select label="Size chart" value={d.sizeChart} onChange={(e) => set('sizeChart', e.target.value)}>
                <option value="">{charts[0] ? `${charts[0].name} (the first chart)` : 'The first chart'}</option>
                {charts.slice(1).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                {d.sizeChart && !charts.some((c) => c.id === d.sizeChart) ? <option value={d.sizeChart}>Removed chart (shows the first)</option> : null}
              </Select>
            </div>
          </Card>
          <Card title="Search engines">
            <div className="space-y-4">
              <Input label="SEO title" value={d.seoTitle} onChange={(e) => set('seoTitle', e.target.value)} placeholder={d.title} hint={`${(d.seoTitle || d.title).length}/60`} />
              <Textarea label="SEO description" rows={3} value={d.seoDescription} onChange={(e) => set('seoDescription', e.target.value)} placeholder={d.description.slice(0, 155)} hint={`${(d.seoDescription || d.description.slice(0, 155)).length}/155`} />
              <div className="rounded-xl bg-white p-3 text-xs ring-1 ring-ink/10">
                <p className="truncate text-[#1a0dab]">{d.seoTitle || d.title || 'Product title'}</p>
                <p className="truncate text-[#006621]">/product/{d.handle}</p>
                <p className="line-clamp-2 text-stone">{d.seoDescription || d.description.slice(0, 155)}</p>
              </div>
            </div>
          </Card>
          {!isNew ? (
            <Card title="Danger zone">
              <p className="mb-3 text-xs text-stone">To hide a product temporarily, set it to Draft instead.</p>
              <Btn variant="danger" onClick={remove} loading={busy}>
                Delete product
              </Btn>
            </Card>
          ) : null}
        </div>
      </div>

      <div className="sticky bottom-4 z-10 mt-8 flex justify-end">
        <Btn onClick={save} loading={busy} className="shadow-xl">
          {isNew ? 'Create product' : 'Save changes'}
        </Btn>
      </div>
    </>
  )
}
