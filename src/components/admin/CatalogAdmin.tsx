'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCurrency, useMoney } from '@/components/providers/SettingsProvider'
import { useUIStore } from '@/stores/ui-store'
import Overlay, { CloseButton } from '@/components/kit/Overlay'
import { Badge, Btn, Card, Empty, Input, PageHeader, Select, Textarea, Toggle, confirmAction, useMutate } from './ui'
import { ImageField, uploadImage } from './ImagePicker'
import UnusedMedia from './UnusedMedia'
import { uploadVideo } from './VideoField'
import { ApiError } from '@/lib/api'
import { cn, formatDate } from '@/lib/format'
import type { Category, CategoryDepartment, Collection, Coupon, StoreSettings } from '@/types/commerce'
import { categoryHref } from '@/lib/categories'

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

type ProductLite = { id: string; title: string; image: string; status: string }

/* ─────────────────────────── Collections ─────────────────────────── */

function CollectionEditor({ collection, products, onClose }: { collection: Collection | null; products: ProductLite[]; onClose: () => void }) {
  const { run, busy, fieldErrors } = useMutate()
  const [c, setC] = useState<Omit<Collection, 'id'>>(
    collection ?? { handle: '', title: '', subtitle: '', description: '', image: '', productIds: [], featured: true, position: 0 }
  )
  const [touched, setTouched] = useState(!!collection)
  const set = <K extends keyof typeof c>(k: K, v: (typeof c)[K]) => setC((x) => ({ ...x, [k]: v }))
  const chosen = c.productIds.map((id) => products.find((p) => p.id === id)).filter(Boolean) as ProductLite[]
  const available = products.filter((p) => !c.productIds.includes(p.id))

  async function save() {
    const res = collection ? await run('PUT', `/api/admin/collections/${collection.id}`, c, 'Collection saved.') : await run('POST', '/api/admin/collections', c, 'Collection created.')
    if (res) onClose()
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
        <h2 className="font-display text-3xl">{collection ? 'Edit collection' : 'New collection'}</h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-6" data-lenis-prevent>
        <Input
          label="Title"
          value={c.title}
          error={fieldErrors.title}
          onChange={(e) => {
            const title = e.target.value
            setC((x) => ({ ...x, title, handle: touched ? x.handle : slug(title) }))
          }}
        />
        <Input
          label="URL handle"
          prefix="/"
          value={c.handle}
          error={fieldErrors.handle}
          hint={`/collections/${c.handle || '…'}`}
          onChange={(e) => {
            setTouched(true)
            set('handle', e.target.value.toLowerCase())
          }}
        />
        <Input label="Subtitle" value={c.subtitle} onChange={(e) => set('subtitle', e.target.value)} placeholder="The cold-weather edit" />
        <Textarea label="Description" rows={3} value={c.description} onChange={(e) => set('description', e.target.value)} />
        <ImageField label="Cover image" value={c.image} onChange={(v) => set('image', v)} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Order" type="number" min={0} value={c.position} onChange={(e) => set('position', Number(e.target.value) || 0)} hint="Lower shows first." />
          <div className="pt-6">
            <Toggle checked={c.featured} onChange={(v) => set('featured', v)} label="Featured" />
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-ink/70">Pieces in this collection ({chosen.length})</p>
          <ul className="space-y-1.5">
            {chosen.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 rounded-xl border border-ink/10 bg-white p-2">
                <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-parchment">{p.image ? <Image src={p.image} alt="" fill sizes="36px" className="object-cover" /> : null}</span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {p.title} {p.status !== 'active' ? <Badge tone="warn">{p.status}</Badge> : null}
                </span>
                <Btn size="sm" variant="ghost" disabled={i === 0} onClick={() => set('productIds', swap(c.productIds, i, i - 1))} aria-label="Move up">
                  ↑
                </Btn>
                <Btn size="sm" variant="ghost" disabled={i === chosen.length - 1} onClick={() => set('productIds', swap(c.productIds, i, i + 1))} aria-label="Move down">
                  ↓
                </Btn>
                <Btn size="sm" variant="ghost" className="text-error" onClick={() => set('productIds', c.productIds.filter((x) => x !== p.id))}>
                  Remove
                </Btn>
              </li>
            ))}
          </ul>
          {available.length ? (
            <Select label="Add a piece" value="" onChange={(e) => e.target.value && set('productIds', [...c.productIds, e.target.value])} wrapClassName="mt-3">
              <option value="">Choose a product…</option>
              {available.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                  {p.status !== 'active' ? ` (${p.status})` : ''}
                </option>
              ))}
            </Select>
          ) : null}
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-ink/10 p-6">
        <Btn variant="ghost" onClick={onClose}>
          Cancel
        </Btn>
        <Btn onClick={save} loading={busy}>
          Save collection
        </Btn>
      </div>
    </div>
  )
}

function swap<T>(arr: T[], i: number, j: number) {
  const a = [...arr]
  ;[a[i], a[j]] = [a[j], a[i]]
  return a
}

export function CollectionsAdmin({ collections, products }: { collections: Collection[]; products: ProductLite[] }) {
  const { run, busy } = useMutate()
  const [editing, setEditing] = useState<Collection | null | 'new'>(null)
  return (
    <>
      <PageHeader title="Collections" description="Curated groups of pieces, each with its own page, the home page fly-through and the menu." actions={<Btn onClick={() => setEditing('new')}>New collection</Btn>} />
      {collections.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((c) => (
            <Card key={c.id} pad={false}>
              <div className="relative aspect-[16/10] overflow-hidden rounded-t-2xl bg-parchment">{c.image ? <Image src={c.image} alt="" fill sizes="33vw" className="object-cover" unoptimized={c.image.startsWith('/api/media/')} /> : null}</div>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <p className="font-display text-2xl">{c.title}</p>
                  {c.featured ? <Badge tone="info">featured</Badge> : null}
                </div>
                <p className="text-xs text-stone">
                  /collections/{c.handle} · {c.productIds.length} piece(s) · order {c.position}
                </p>
                <div className="mt-4 flex gap-2">
                  <Btn size="sm" variant="outline" onClick={() => setEditing(c)}>
                    Edit
                  </Btn>
                  <a href={`/collections/${c.handle}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center rounded-full px-3 text-xs hover:bg-ink/[0.06]">
                    View ↗
                  </a>
                  <Btn size="sm" variant="danger" className="ml-auto" loading={busy} onClick={() => confirmAction(`Delete the collection “${c.title}”? The pieces themselves are kept.`) && run('DELETE', `/api/admin/collections/${c.id}`, undefined, 'Collection deleted.')}>
                    Delete
                  </Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Empty title="No collections yet" />
      )}
      <Overlay open={editing !== null} onClose={() => setEditing(null)} label="Collection editor" side="right" className="bg-[#f6f2ea] text-ink">
        {editing !== null ? <CollectionEditor key={editing === 'new' ? 'new' : editing.id} collection={editing === 'new' ? null : editing} products={products} onClose={() => setEditing(null)} /> : null}
      </Overlay>
    </>
  )
}

/* ─────────────────────────── Categories ─────────────────────────── */

const DEPT_TABS: { key: CategoryDepartment; label: string }[] = [
  { key: 'men', label: 'Men' },
  { key: 'women', label: 'Women' },
  { key: 'kids', label: 'Kids' },
  { key: '', label: 'No department' },
]

/** men + "Boys" + "T-shirts" → "kids-boys-t-shirts"; a category with no department keeps the plain slug. */
const categorySlug = (department: CategoryDepartment, group: string, title: string) =>
  [department, department === 'kids' ? slug(group) : '', slug(title)].filter(Boolean).join('-')

function CategoryRow({ category, isNew, groups, onDone }: { category: Category; isNew?: boolean; groups: string[]; onDone?: () => void }) {
  const { run, busy, fieldErrors } = useMutate()
  const [c, setC] = useState(category)
  const [touched, setTouched] = useState(!isNew)
  const listId = `groups-${category.slug || 'new'}`
  // Until the slug is typed by hand, a new category's slug follows its department, group and title.
  const update = (patch: Partial<Category>) => setC((x) => {
    const next = { ...x, ...patch }
    return touched ? next : { ...next, slug: categorySlug(next.department, next.group, next.title) }
  })
  return (
    <Card>
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto]">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <Select label="Department" value={c.department} disabled={!isNew} hint={isNew ? undefined : 'Fixed once created.'} onChange={(e) => update({ department: e.target.value as CategoryDepartment })}>
              {DEPT_TABS.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </Select>
            <Input label="Menu group" list={listId} maxLength={40} value={c.group} error={fieldErrors.group} placeholder="Topwear" hint="The column heading in the menu, e.g. Topwear or Boys." onChange={(e) => update({ group: e.target.value })} />
            <datalist id={listId}>
              {groups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>
          <Input label="Title" value={c.title} error={fieldErrors.title} placeholder="Shirts" onChange={(e) => update({ title: e.target.value })} />
          <Input
            label="Slug"
            prefix="/"
            value={c.slug}
            disabled={!isNew}
            error={fieldErrors.slug}
            hint={isNew ? `Page: ${categoryHref(c)}` : `Page: ${categoryHref(c)}. Products point at the slug, so it cannot change.`}
            onChange={(e) => (setTouched(true), setC({ ...c, slug: e.target.value.toLowerCase() }))}
          />
          <Textarea label="Description" rows={2} value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} />
          {/* The badge and "Show on home page" went with the home page's category row; they stay saved as they are. */}
          <div className="grid grid-cols-2 gap-4">
            <Input label="Order" type="number" min={0} value={c.position} onChange={(e) => setC({ ...c, position: Number(e.target.value) || 0 })} hint="Lower shows first." />
          </div>
          <Toggle checked={c.showInMenu} onChange={(v) => setC({ ...c, showInMenu: v })} label="Show in the menu" description="Lists this category under its department in the navigation, once it has active pieces." />
        </div>
        <ImageField label="Image" value={c.image} onChange={(v) => setC({ ...c, image: v })} />
        <div className="flex flex-row gap-2 lg:flex-col">
          <Btn size="sm" loading={busy} onClick={async () => (await run(isNew ? 'POST' : 'PUT', isNew ? '/api/admin/categories' : `/api/admin/categories/${category.slug}`, c, isNew ? 'Category created.' : 'Category saved.')) && onDone?.()}>
            {isNew ? 'Create' : 'Save'}
          </Btn>
          <Btn size="sm" variant="ghost" onClick={onDone}>
            {isNew ? 'Cancel' : 'Close'}
          </Btn>
          {isNew ? null : (
            <Btn size="sm" variant="danger" loading={busy} onClick={() => confirmAction(`Delete the category “${category.title}”?`) && run('DELETE', `/api/admin/categories/${category.slug}`, undefined, 'Category deleted.')}>
              Delete
            </Btn>
          )}
        </div>
      </div>
    </Card>
  )
}

/** One click to show or hide a category in the menu. */
function QuickToggle({ category, field, on, off }: { category: Category; field: 'showInMenu'; on: string; off: string }) {
  const { run, busy } = useMutate()
  const value = category[field]
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={value}
      onClick={() => run('PUT', `/api/admin/categories/${category.slug}`, { ...category, [field]: !value }, `${category.title}: ${!value ? on.toLowerCase() : off.toLowerCase()}.`)}
      title={value ? `Click to hide: ${off.toLowerCase()}` : `Click to show: ${on.toLowerCase()}`}
      className={cn('rounded-full border px-2.5 py-1 text-xs transition-colors disabled:opacity-50', value ? 'border-success/30 bg-success/10 text-success hover:bg-success/20' : 'border-ink/15 text-stone hover:border-ink/40')}
    >
      {value ? on : off}
    </button>
  )
}

/** Open or close a whole department: closed, it is gone from the menus, the home page and the shop. */
function DepartmentSwitches({ store }: { store: StoreSettings }) {
  const { run, busy } = useMutate()
  // A setting saved before the switch existed has none: every department is open.
  const open = store.departments ?? { men: true, women: true, kids: true }
  return (
    <Card className="mb-6">
      <div className="space-y-3 p-5">
        <p className="text-sm font-medium">Departments in the shop</p>
        <p className="text-xs text-stone">
          A closed department disappears from the header, the phone menu, the home page, the footer and the shop filters, and its pages show &ldquo;not found&rdquo;. Its pieces stay in search and Shop all until you hide them too.
        </p>
        <div className="flex flex-wrap gap-2">
          {(['men', 'women', 'kids'] as const).map((d) => (
            <button
              key={d}
              type="button"
              disabled={busy}
              aria-pressed={open[d]}
              onClick={() =>
                (open[d] ? confirmAction(`Close ${d === 'men' ? 'Men' : d === 'women' ? 'Women' : 'Kids'}? Shoppers will no longer see it.`) : true) &&
                run('PUT', '/api/admin/settings', { section: 'store', value: { ...store, departments: { ...open, [d]: !open[d] } } }, `${d === 'men' ? 'Men' : d === 'women' ? 'Women' : 'Kids'} ${open[d] ? 'closed' : 'opened'}.`)
              }
              className={cn('rounded-full border px-4 py-1.5 text-sm transition-colors disabled:opacity-50', open[d] ? 'border-success/30 bg-success/10 text-success hover:bg-success/20' : 'border-ink/20 text-stone hover:border-ink/40')}
            >
              {d === 'men' ? 'Men' : d === 'women' ? 'Women' : 'Kids'}: {open[d] ? 'open' : 'closed'}
            </button>
          ))}
        </div>
      </div>
    </Card>
  )
}

export function CategoriesAdmin({ categories, counts, store }: { categories: Category[]; counts: Record<string, number>; store: StoreSettings }) {
  const [tab, setTab] = useState<CategoryDepartment>('men')
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const inTab = categories.filter((c) => c.department === tab)
  const groups = [...new Set(inTab.map((c) => c.group).filter(Boolean))]
  // Rows grouped under their menu heading, in the order the headings first appear.
  const sections = [...groups, ''].map((g) => ({ group: g, rows: inTab.filter((c) => c.group === g) })).filter((x) => x.rows.length)

  return (
    <>
      <PageHeader
        title="Categories"
        description="The catalogue is organised by department (Men, Women, Kids) and, inside each, by category, grouped under menu headings. Each category has its own page (e.g. /shop/men/shirts); one with no pieces yet says they are coming, with a notify-me form. Use the switch on each row to show or hide a category in the menu. A product's department and category are set in the product editor."
        actions={!adding ? <Btn onClick={() => (setAdding(true), setOpen(null))}>New category</Btn> : undefined}
      />
      <DepartmentSwitches store={store} />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Department">
        {DEPT_TABS.map((d) => {
          const n = categories.filter((c) => c.department === d.key).length
          if (!d.key && !n) return null
          return (
            <button
              key={d.key || 'none'}
              type="button"
              role="tab"
              aria-selected={tab === d.key}
              onClick={() => (setTab(d.key), setAdding(false), setOpen(null))}
              className={cn('rounded-full border px-4 py-1.5 text-sm transition-colors', tab === d.key ? 'border-ink bg-ink text-ivory' : 'border-ink/15 hover:border-ink/40')}
            >
              {d.label} <span className="opacity-60">{n}</span>
            </button>
          )
        })}
      </div>
      <div className="space-y-6">
        {adding ? (
          <CategoryRow
            isNew
            groups={groups}
            category={{ slug: '', title: '', description: '', image: '', position: categories.length ? Math.max(...categories.map((c) => c.position)) + 1 : 0, badge: '', showOnHome: false, department: tab, group: '', showInMenu: true }}
            onDone={() => setAdding(false)}
          />
        ) : null}
        {sections.map(({ group, rows }) => (
          <section key={group || 'ungrouped'}>
            <h2 className="mb-2 px-1 text-xs font-medium uppercase tracking-[0.14em] text-stone">{group || (tab ? 'No menu group' : 'Categories')}</h2>
            <div className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
              {rows.map((c) =>
                open === c.slug ? (
                  <div key={c.slug} className="p-2">
                    <CategoryRow category={c} groups={groups} onDone={() => setOpen(null)} />
                  </div>
                ) : (
                  <div key={c.slug} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                    <span className="min-w-[8rem] flex-1 text-sm font-medium">{c.title}</span>
                    <span className="font-mono text-xs text-stone">{categoryHref(c)}</span>
                    <span className="w-24 text-xs text-stone">{counts[c.slug] ?? 0} product(s)</span>
                    <span className="flex gap-1.5">
                      <QuickToggle category={c} field="showInMenu" on="In menu" off="Hidden from menu" />
                    </span>
                    <Btn size="sm" variant="outline" onClick={() => (setOpen(c.slug), setAdding(false))}>
                      Edit
                    </Btn>
                  </div>
                )
              )}
            </div>
          </section>
        ))}
        {!inTab.length && !adding ? <Empty title="No categories in this department yet" /> : null}
      </div>
    </>
  )
}

/* ─────────────────────────── Coupons ─────────────────────────── */

function CouponEditor({ coupon, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const { run, busy, fieldErrors } = useMutate()
  const { all } = useCurrency()
  const extra = all.slice(1)
  // Per additional currency: fixed amount (fixed codes) and minimum spend, as typed.
  const [amounts, setAmounts] = useState<Record<string, { value: string; minPurchase: string }>>(() =>
    Object.fromEntries(Object.entries(coupon?.amounts ?? {}).map(([k, a]) => [k, { value: a.value ? String(a.value) : '', minPurchase: a.minPurchase ? String(a.minPurchase) : '' }]))
  )
  const [c, setC] = useState({
    code: coupon?.code ?? '',
    type: coupon?.type ?? ('percentage' as Coupon['type']),
    value: coupon ? String(coupon.value) : '10',
    minPurchase: coupon ? String(coupon.minPurchase) : '0',
    description: coupon?.description ?? '',
    expiresAt: coupon?.expiresAt ?? '',
    active: coupon?.active ?? true,
    usageLimit: coupon?.usageLimit ? String(coupon.usageLimit) : '',
  })
  async function save() {
    const amountsBody = Object.fromEntries(
      extra
        .map((x) => [x.code, amounts[x.code]] as const)
        .filter(([, a]) => a && (a.value.trim() !== '' || a.minPurchase.trim() !== ''))
        .map(([code, a]) => [code, { value: a!.value.trim() === '' ? null : Number(a!.value), minPurchase: Number(a!.minPurchase) || 0 }])
    )
    const body = { ...c, value: Number(c.value), minPurchase: Number(c.minPurchase) || 0, expiresAt: c.expiresAt || null, usageLimit: c.usageLimit ? Number(c.usageLimit) : null, amounts: amountsBody }
    const res = coupon ? await run('PUT', `/api/admin/coupons/${encodeURIComponent(coupon.code)}`, body, 'Code saved.') : await run('POST', '/api/admin/coupons', body, 'Code created.')
    if (res) onClose()
  }
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
        <h2 className="font-display text-3xl">{coupon ? `Edit ${coupon.code}` : 'New discount code'}</h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="flex-1 space-y-4 p-6">
        <Input label="Code" value={c.code} disabled={!!coupon} error={fieldErrors.code} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase().replace(/\s/g, '') })} hint="Letters, numbers, - and _. Customers type this at checkout." className="font-mono tracking-wider" />
        <div className="grid grid-cols-2 gap-4">
          <Select label="Type" value={c.type} onChange={(e) => setC({ ...c, type: e.target.value as Coupon['type'] })}>
            <option value="percentage">Percentage off</option>
            <option value="fixed">Fixed amount off</option>
          </Select>
          <Input label={c.type === 'percentage' ? 'Percent' : 'Amount'} type="number" min={0} step="0.01" value={c.value} error={fieldErrors.value} onChange={(e) => setC({ ...c, value: e.target.value })} />
        </div>
        <Input label={extra.length ? `Minimum spend (${all[0].code})` : 'Minimum spend'} type="number" min={0} step="0.01" value={c.minPurchase} onChange={(e) => setC({ ...c, minPurchase: e.target.value })} />
        {extra.map((x) => {
          const a = amounts[x.code] ?? { value: '', minPurchase: '' }
          const setA = (patch: Partial<typeof a>) => setAmounts({ ...amounts, [x.code]: { ...a, ...patch } })
          return (
            <div key={x.code} className="grid grid-cols-2 gap-4 rounded-xl bg-ink/[0.03] p-3">
              {c.type === 'fixed' ? (
                <Input label={`Amount (${x.code})`} type="number" min={0} step="0.01" value={a.value} error={fieldErrors[`amounts.${x.code}.value`]} onChange={(e) => setA({ value: e.target.value })} hint={a.value.trim() ? undefined : `Empty: the code cannot be used in ${x.code}.`} />
              ) : (
                <p className="self-center text-xs text-stone">The percentage applies in {x.code} too.</p>
              )}
              <Input label={`Minimum spend (${x.code})`} type="number" min={0} step="0.01" value={a.minPurchase} onChange={(e) => setA({ minPurchase: e.target.value })} hint={c.type === 'percentage' && Number(c.minPurchase) > 0 && !a.minPurchase.trim() ? `Set one, or the code cannot be used in ${x.code}.` : undefined} />
            </div>
          )
        })}
        <Input label="Description (shown to customers)" value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} placeholder="10% off your first order" />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Expires on (optional)" type="date" value={c.expiresAt} error={fieldErrors.expiresAt} onChange={(e) => setC({ ...c, expiresAt: e.target.value })} />
          <Input label="Usage limit (optional)" type="number" min={1} value={c.usageLimit} onChange={(e) => setC({ ...c, usageLimit: e.target.value })} hint="Total uses across all customers." />
        </div>
        <Toggle checked={c.active} onChange={(v) => setC({ ...c, active: v })} label="Active" description="Customers see active codes in their bag and at checkout. Inactive codes are hidden and refused." />
      </div>
      <div className="flex justify-end gap-2 border-t border-ink/10 p-6">
        <Btn variant="ghost" onClick={onClose}>
          Cancel
        </Btn>
        <Btn onClick={save} loading={busy}>
          Save code
        </Btn>
      </div>
    </div>
  )
}

export function CouponsAdmin({ coupons }: { coupons: Coupon[] }) {
  const money = useMoney()
  const { run, busy } = useMutate()
  const [editing, setEditing] = useState<Coupon | null | 'new'>(null)
  const today = new Date().toISOString().slice(0, 10)
  return (
    <>
      <PageHeader title="Discount codes" description="Codes customers can enter in their bag or at checkout. Each use is counted when an order is placed." actions={<Btn onClick={() => setEditing('new')}>New code</Btn>} />
      {coupons.length ? (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white/70">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-ink/10 text-left text-xs text-stone">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-3 py-3 font-medium">Discount</th>
                <th className="px-3 py-3 font-medium">Minimum</th>
                <th className="px-3 py-3 font-medium">Used</th>
                <th className="px-3 py-3 font-medium">Expires</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {coupons.map((c) => {
                const expired = !!c.expiresAt && c.expiresAt < today
                const exhausted = c.usageLimit !== null && c.usedCount >= c.usageLimit
                return (
                  <tr key={c.code}>
                    <td className="px-4 py-3">
                      <span className="font-mono tracking-wider">{c.code}</span>
                      <span className="block text-xs text-stone">{c.description}</span>
                    </td>
                    <td className="px-3 py-3">{c.type === 'percentage' ? `${c.value}%` : money(c.value)}</td>
                    <td className="px-3 py-3">{c.minPurchase ? money(c.minPurchase) : '—'}</td>
                    <td className="px-3 py-3 tabular-nums">
                      {c.usedCount}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ''}
                    </td>
                    <td className="px-3 py-3 text-stone">{c.expiresAt ? formatDate(`${c.expiresAt}T12:00:00`) : 'Never'}</td>
                    <td className="px-3 py-3">
                      <Badge tone={!c.active ? 'neutral' : expired || exhausted ? 'bad' : 'good'}>{!c.active ? 'inactive' : expired ? 'expired' : exhausted ? 'used up' : 'active'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Btn size="sm" variant="outline" onClick={() => setEditing(c)}>
                        Edit
                      </Btn>{' '}
                      <Btn size="sm" variant="ghost" className="text-error" loading={busy} onClick={() => confirmAction(`Delete ${c.code}?`) && run('DELETE', `/api/admin/coupons/${encodeURIComponent(c.code)}`, undefined, 'Code deleted.')}>
                        Delete
                      </Btn>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No discount codes" />
      )}
      <Overlay open={editing !== null} onClose={() => setEditing(null)} label="Discount code editor" side="right" className="bg-[#f6f2ea] text-ink">
        {editing !== null ? <CouponEditor key={editing === 'new' ? 'new' : editing.code} coupon={editing === 'new' ? null : editing} onClose={() => setEditing(null)} /> : null}
      </Overlay>
    </>
  )
}

/* ─────────────────────────── Media ─────────────────────────── */

type MediaItem = { id: string; url: string; filename: string; mime: string; size: number; createdAt: string }

export function MediaAdmin({ media }: { media: MediaItem[] }) {
  const { run, busy } = useMutate()
  const router = useRouter()
  const addToast = useUIStore((s) => s.addToast)
  const file = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)

  /** Images and videos alike: each goes to the right upload. */
  async function upload(files: File[]) {
    const list = files.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'))
    if (!list.length) return addToast('Choose images (JPEG, PNG, WebP, AVIF, GIF) or videos (MP4, WebM, MOV).', 'error')
    setUploading(true)
    let ok = 0
    for (const f of list) {
      try {
        if (f.type.startsWith('video/')) await uploadVideo(f, (p) => setProgress(`${f.name}: ${p}%`))
        else await uploadImage(f)
        ok++
      } catch (err) {
        addToast(`${f.name}: ${err instanceof ApiError ? err.message : 'upload failed'}`, 'error')
      }
    }
    setUploading(false)
    setProgress(null)
    if (ok) {
      addToast(`${ok} file${ok === 1 ? '' : 's'} uploaded.`)
      router.refresh()
    }
  }

  return (
    <>
      <PageHeader
        title="Media"
        description="Images and videos uploaded here are stored in your database and can be used across the site: images for products, collections and categories; videos for the reels, the video wall and products. Images: JPEG, PNG, WebP, AVIF or GIF up to 4 MB. Videos: MP4, WebM or MOV up to 50 MB."
        actions={
          <Btn loading={uploading} onClick={() => file.current?.click()}>
            Upload images or videos
          </Btn>
        }
      />
      <input ref={file} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => (upload(Array.from(e.target.files ?? [])), (e.target.value = ''))} />
      <div
        onDragOver={(e) => (e.preventDefault(), setDrag(true))}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          upload(Array.from(e.dataTransfer.files))
        }}
        className={cn('mb-6 rounded-2xl border-2 border-dashed px-6 py-10 text-center text-sm text-stone transition-colors', drag ? 'border-burgundy bg-burgundy/5' : 'border-ink/15')}
      >
        {progress ? `Uploading ${progress}` : 'Drop images or videos here to upload'}
      </div>
      <UnusedMedia />
      {media.length ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {media.map((m) => (
            <figure key={m.id} className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
              <div className="relative aspect-square bg-parchment">
                {m.mime.startsWith('video/') ? (
                  <video src={`${m.url}#t=0.1`} muted loop playsInline preload="metadata" onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <Image src={m.url} alt={m.filename} fill sizes="20vw" className="object-cover" unoptimized />
                )}
              </div>
              <figcaption className="space-y-2 p-3">
                <p className="truncate text-xs" title={m.filename}>
                  {m.filename}
                </p>
                <p className="text-[11px] text-stone">
                  {m.mime.startsWith('video/') ? `Video · ${(m.size / 1024 / 1024).toFixed(1)} MB` : `${(m.size / 1024).toFixed(0)} KB`} · {formatDate(m.createdAt)}
                </p>
                <div className="flex gap-1">
                  <Btn
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(m.url).catch(() => {})
                      addToast('URL copied.')
                    }}
                  >
                    Copy URL
                  </Btn>
                  <Btn size="sm" variant="ghost" className="text-error" loading={busy} onClick={() => confirmAction(m.mime.startsWith('video/') ? 'Delete this video? Anywhere still using it (a reel, a product) will show nothing.' : 'Delete this image? Anything still using it will show a broken image.') && run('DELETE', `/api/admin/media/${m.id}`, undefined, m.mime.startsWith('video/') ? 'Video deleted.' : 'Image deleted.')}>
                    Delete
                  </Btn>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <Empty title="No uploads yet">Uploaded images appear here.</Empty>
      )}
    </>
  )
}
