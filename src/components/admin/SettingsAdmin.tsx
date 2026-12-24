'use client'

import Link from 'next/link'
import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Btn, Card, Input, PageHeader, Select, Textarea, Toggle, useMutate } from './ui'
import { ImageField, PhotosField } from './ImagePicker'
import { accent } from '@/lib/accent'
import { cn } from '@/lib/format'
import { currencySymbol } from '@/lib/currency'
import { converter, type Rounding } from '@/lib/currency-convert'
import type { CurrencySettings, HeroSlide, HomepageSettings, SettingsKey, ShowcaseReview, SiteSettings } from '@/types/commerce'
import { SHOWCASE_MAX } from '@/lib/showcase'
import { REVIEW_PHOTOS_MAX } from '@/lib/review-source'
import { heroCopy } from '@/lib/hero-copy'
import { SITE_IMAGES, type SiteImageKey } from '@/lib/site-images'
import { MAX_REELS } from '@/lib/reels'
import { VideoField } from './VideoField'
import { SizeGuideForm } from './SizeGuideAdmin'
import { DeliveryForm } from './DeliveryAdmin'
import { GST_STATES, financialYear, isValidGstin, normalizeGstin } from '@/lib/invoice'

const TABS: { key: SettingsKey; label: string; blurb: string }[] = [
  { key: 'store', label: 'Store details', blurb: 'Name, contact details, address and social links. Shown in the header, footer, contact page, policies and order pages.' },
  { key: 'commerce', label: 'Checkout & shipping', blurb: 'Currency, shipping rates, tax, returns and rewards. Prices and totals are recalculated on the server with these values.' },
  { key: 'delivery', label: 'Delivery dates', blurb: 'The estimated delivery date shoppers see when they type their PIN code: how many days each part of India takes.' },
  { key: 'announcement', label: 'Announcement bar', blurb: 'The rotating line of text above the navigation on every page.' },
  { key: 'reviews', label: 'Reviews', blurb: 'Decide whether new customer reviews need your approval before they appear.' },
  { key: 'homepage', label: 'Home page', blurb: 'The hero panels and words, which sections show, and the shop\'s short statement.' },
  { key: 'images', label: 'Site images', blurb: 'Every photograph on the site pages, by page. Upload or pick one to replace it; remove it to go back to the original.' },
  { key: 'seo', label: 'Search & sharing', blurb: 'How the site appears in Google results and when a link is shared.' },
  { key: 'invoice', label: 'Invoices', blurb: 'GST tax invoices: issued and emailed to the customer as a PDF when you mark an order Confirmed.' },
  { key: 'sizeGuide', label: 'Size guide', blurb: 'The size charts on product pages and the size guide page, how to measure, and the fit note.' },
]

export function Section({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-6 border-b border-ink/10 py-8 first:pt-0 last:border-0 last:pb-0 lg:grid-cols-[16rem_1fr]">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        {description ? <p className="mt-1 text-xs leading-relaxed text-stone">{description}</p> : null}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

export function Counter({ value, max }: { value: string; max: number }) {
  return <span className={cn('tabular-nums', value.length > max && 'text-error')}>{value.length} / {max}</span>
}

export function SaveBar({ dirty, busy, onSave, onReset }: { dirty: boolean; busy: boolean; onSave: () => void; onReset: () => void }) {
  return (
    <div className="sticky bottom-4 z-10 mt-8 flex items-center justify-end gap-3 rounded-full border border-ink/10 bg-white/90 p-2 pl-5 shadow-lg backdrop-blur">
      <p className="mr-auto text-xs text-stone">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
      <Btn variant="ghost" disabled={!dirty || busy} onClick={onReset}>
        Discard
      </Btn>
      <Btn disabled={!dirty} loading={busy} onClick={onSave}>
        Save changes
      </Btn>
    </div>
  )
}

/** One form per section: keeps a draft, saves just that section, reports errors at the field. */
export function useSection<K extends SettingsKey>(key: K, initial: SiteSettings[K]) {
  const { run, busy, fieldErrors } = useMutate()
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const dirty = useMemo(() => JSON.stringify(saved) !== JSON.stringify(draft), [saved, draft])
  async function save() {
    const res = await run<{ value: SiteSettings[K] }>('PUT', '/api/admin/settings', { section: key, value: draft }, 'Settings saved — the store is updated.')
    if (res) {
      setSaved(res.value)
      setDraft(res.value)
    }
    return !!res
  }
  return { draft, setDraft, saved, dirty, busy, err: fieldErrors, save, reset: () => setDraft(saved) }
}

/* ─────────────────────────── Sections ─────────────────────────── */

function StoreForm({ initial }: { initial: SiteSettings['store'] }) {
  const s = useSection('store', initial)
  const d = s.draft
  const set = (patch: Partial<typeof d>) => s.setDraft({ ...d, ...patch })
  const addr = (k: keyof typeof d.address, v: string) => set({ address: { ...d.address, [k]: v } })
  const social = (k: keyof typeof d.social, v: string) => set({ social: { ...d.social, [k]: v } })
  return (
    <>
      <Card>
        <Section title="Brand" description="The name is used in the logo, page titles and policies.">
          <Input label="Store name" value={d.name} error={s.err.name} onChange={(e) => set({ name: e.target.value })} />
          <Input label="Tagline" value={d.tagline} error={s.err.tagline} onChange={(e) => set({ tagline: e.target.value })} hint="Shown at the foot of every page." />
          <Textarea label="Short description" rows={3} value={d.description} error={s.err.description} onChange={(e) => set({ description: e.target.value })} hint="Used for search results when no search description is set." />
        </Section>
        <Section title="Contact" description="Shown in the footer, contact page, help widget, policies and order pages.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Email" type="email" value={d.email} error={s.err.email} onChange={(e) => set({ email: e.target.value })} />
            <Input label="Phone (optional)" type="tel" value={d.phone} error={s.err.phone} onChange={(e) => set({ phone: e.target.value })} />
          </div>
          <Input
            label="WhatsApp number"
            type="tel"
            value={d.whatsapp ?? ''}
            error={s.err.whatsapp}
            onChange={(e) => set({ whatsapp: e.target.value })}
            placeholder="+91 93557 04093"
            hint="With the country code. Shoppers tap the green button at the bottom right to message you on WhatsApp; leave it empty to show the help menu there instead."
            wrapClassName="max-w-sm"
          />
        </Section>
        <Section title="Address" description="Your studio or business address.">
          <Input label="Street" value={d.address.street} error={s.err['address.street']} onChange={(e) => addr('street', e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="City" value={d.address.city} error={s.err['address.city']} onChange={(e) => addr('city', e.target.value)} />
            <Input label="State / region" value={d.address.state} error={s.err['address.state']} onChange={(e) => addr('state', e.target.value)} />
            <Input label="ZIP / postcode" value={d.address.zip} error={s.err['address.zip']} onChange={(e) => addr('zip', e.target.value)} />
          </div>
          <Input label="Country" value={d.address.country} error={s.err['address.country']} onChange={(e) => addr('country', e.target.value)} />
        </Section>
        <Section
          title="Marketplaces"
          description="Where else you sell, such as Myntra, Amazon, Flipkart, AJIO, Nykaa or FirstCry. Each shows as its logo in the white “Also shop us on” band above the footer, linking to your store there; from five, the row drifts slowly on a loop. With none, the band is hidden. Add only the stores you actually sell on, with the official logo or “available on” badge from your seller account."
        >
          <div className="space-y-3">
            {(d.marketplaces ?? []).map((m, i) => {
              const setM = (patch: Partial<typeof m>) => set({ marketplaces: (d.marketplaces ?? []).map((x, j) => (j === i ? { ...x, ...patch } : x)) })
              return (
                <div key={i} className="grid gap-4 rounded-xl border border-ink/10 p-4 lg:grid-cols-[1fr_14rem]">
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
                      <Input label="Name" list="marketplace-names" value={m.name} error={s.err[`marketplaces.${i}.name`]} onChange={(e) => setM({ name: e.target.value })} placeholder="Myntra" />
                      <Input label="Link to your store there" value={m.url} error={s.err[`marketplaces.${i}.url`]} onChange={(e) => setM({ url: e.target.value })} placeholder="https://www.myntra.com/…" />
                    </div>
                    <p className="text-xs text-stone">The logo shows in its own colours on white: a transparent PNG or SVG, wide rather than tall, works best. Without one, the name shows.</p>
                    <Btn size="sm" variant="ghost" className="text-error" onClick={() => set({ marketplaces: (d.marketplaces ?? []).filter((_, j) => j !== i) })}>
                      Remove
                    </Btn>
                  </div>
                  <ImageField label="Logo" aspect="aspect-[3/1]" value={m.logo ?? ''} onChange={(v) => setM({ logo: v })} />
                </div>
              )
            })}
            {(d.marketplaces ?? []).length < 8 ? (
              <Btn size="sm" variant="outline" onClick={() => set({ marketplaces: [...(d.marketplaces ?? []), { name: '', url: '', logo: '' }] })}>
                Add a marketplace
              </Btn>
            ) : null}
            {s.err.marketplaces ? <p className="text-xs text-error">{s.err.marketplaces}</p> : null}
            <datalist id="marketplace-names">
              {['Amazon', 'Flipkart', 'Myntra', 'AJIO', 'Nykaa Fashion', 'FirstCry', 'Meesho', 'Tata CLiQ'].map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
        </Section>
        <Section title="Social links" description="Leave a field empty to hide that icon.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Instagram" value={d.social.instagram} error={s.err['social.instagram']} onChange={(e) => social('instagram', e.target.value)} placeholder="https://instagram.com/…" />
            <Input label="Pinterest" value={d.social.pinterest} error={s.err['social.pinterest']} onChange={(e) => social('pinterest', e.target.value)} placeholder="https://pinterest.com/…" />
            <Input label="TikTok" value={d.social.tiktok} error={s.err['social.tiktok']} onChange={(e) => social('tiktok', e.target.value)} placeholder="https://tiktok.com/@…" />
            <Input label="X / Twitter" value={d.social.twitter} error={s.err['social.twitter']} onChange={(e) => social('twitter', e.target.value)} placeholder="https://x.com/…" />
            <Input label="LinkedIn" value={d.social.linkedin} error={s.err['social.linkedin']} onChange={(e) => social('linkedin', e.target.value)} placeholder="https://www.linkedin.com/company/…" />
          </div>
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

/** The Razorpay connection as the server sees it. Never carries a key or secret. */
export interface RazorpayConnection {
  configured: boolean
  mode: 'test' | 'live' | null
  webhook: boolean
  webhookUrl: string
  /** Active products with no price yet, per additional currency. */
  missingPrices: Record<string, number>
}

/** Country codes typed as text ("IN, NP") and parsed, so commas and spaces can be typed freely. */
function CountryCodes({ label, value, error, hint, onChange }: { label: string; value: string[]; error?: string; hint: string; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join(', '))
  return (
    <Input
      label={label}
      value={text}
      error={error}
      onChange={(ev) => {
        setText(ev.target.value)
        onChange(ev.target.value.split(/[\s,]+/).map((c) => c.trim().toUpperCase()).filter(Boolean))
      }}
      className="font-mono uppercase"
      hint={hint}
    />
  )
}

/** One additional currency. */
function CurrencyRow({ value, index, base, err, onChange, onRemove, missing }: { value: CurrencySettings; index: number; base: string; err: Record<string, string>; onChange: (v: CurrencySettings) => void; onRemove: () => void; missing: number | undefined }) {
  const num = (v: string) => (v === '' ? 0 : Number(v))
  const e = (k: string) => err[`extraCurrencies.${index}.${k}`]
  const sym = currencySymbol(value.code || 'XXX', value.locale || 'en')
  return (
    <div className="rounded-2xl border border-ink/10 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="font-mono text-sm">{value.code || 'New currency'}</p>
        <Btn size="sm" variant="ghost" className="text-error" onClick={onRemove}>
          Remove
        </Btn>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Currency code" value={value.code} maxLength={3} error={e('code')} onChange={(ev) => onChange({ ...value, code: ev.target.value.toUpperCase() })} className="font-mono uppercase" hint="e.g. INR" />
        <Input label="Locale" value={value.locale} error={e('locale')} onChange={(ev) => onChange({ ...value, locale: ev.target.value })} className="font-mono" hint="e.g. en-IN" />
        <CountryCodes
          label="Shown first in"
          value={value.countries}
          error={e('countries') ?? Object.entries(err).find(([k]) => k.startsWith(`extraCurrencies.${index}.countries.`))?.[1]}
          onChange={(countries) => onChange({ ...value, countries })}
          hint="Country codes, e.g. US, GB"
        />
        <Input label="Standard shipping" type="number" min={0} step="0.01" prefix={sym} value={value.standardShippingRate} error={e('standardShippingRate')} onChange={(ev) => onChange({ ...value, standardShippingRate: num(ev.target.value) })} />
        <Input label="Express shipping" type="number" min={0} step="0.01" prefix={sym} value={value.expressShippingRate} error={e('expressShippingRate')} onChange={(ev) => onChange({ ...value, expressShippingRate: num(ev.target.value) })} />
        <Input label="Free shipping from" type="number" min={0} step="0.01" prefix={sym} value={value.freeShippingThreshold} error={e('freeShippingThreshold')} onChange={(ev) => onChange({ ...value, freeShippingThreshold: num(ev.target.value) })} />
        <Input label="Points per 1 spent" type="number" min={0} max={100} step="0.01" value={value.pointsPerUnit} error={e('pointsPerUnit')} onChange={(ev) => onChange({ ...value, pointsPerUnit: num(ev.target.value) })} hint="e.g. 0.01 per rupee ≈ 1 per dollar" />
      </div>
      <div className="mt-4">
        <Toggle
          checked={!!value.otherCountries}
          onChange={(v) => onChange({ ...value, otherCountries: v })}
          label="Also every other country"
          description={`Shoppers from any country not listed here, under another currency or under ${base || 'the main currency'} see ${value.code || 'this currency'} first.`}
        />
        {e('otherCountries') ? <p className="mt-1 text-xs text-error">{e('otherCountries')}</p> : null}
      </div>
      {missing ? (
        <p className="mt-3 rounded-xl bg-gold/15 p-3 text-xs text-gold-deep">
          {missing} active product{missing === 1 ? ' has' : 's have'} no {value.code} price yet. Shoppers paying in {value.code} cannot buy {missing === 1 ? 'it' : 'them'} until you add one (Products → edit → Pricing).
        </p>
      ) : null}
    </div>
  )
}

/**
 * Changes the main currency (e.g. USD → INR) by converting every price, coupon amount and shipping
 * figure at the owner's rate. Amounts already set in the new currency are kept; the old currency
 * stays on as an extra one with its exact old amounts.
 */
function ChangeMainCurrency({ commerce, dirty }: { commerce: SiteSettings['commerce']; dirty: boolean }) {
  const { run, busy, fieldErrors } = useMutate()
  const from = commerce.currency.toUpperCase()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState(from === 'INR' ? '' : 'INR')
  const [rate, setRate] = useState('')
  const [rounding, setRounding] = useState<Rounding>('whole')
  const to = code.trim().toUpperCase()
  const r = Number(rate)
  const conv = r > 0 ? converter(r, rounding) : null
  const own = (commerce.extraCurrencies ?? []).find((c) => c.code.toUpperCase() === to)
  const fmt = (n: number, c: string) => {
    try {
      return new Intl.NumberFormat(c === 'INR' ? 'en-IN' : 'en', { style: 'currency', currency: c, maximumFractionDigits: rounding === 'exact' ? 2 : 0 }).format(n)
    } catch {
      return `${n} ${c}`
    }
  }
  const examples = [1, 25, 139, commerce.freeShippingThreshold].filter((n, i, a) => n > 0 && a.indexOf(n) === i)
  if (!open) {
    return (
      <Section title="Change the main currency" description={`The shop is priced in ${from}. Switching to another currency (for example INR) converts every price at a rate you give.`}>
        <Btn variant="outline" size="sm" onClick={() => setOpen(true)}>
          Change main currency…
        </Btn>
      </Section>
    )
  }
  return (
    <Section
      title="Change the main currency"
      description={
        <>
          Converts every product and size price, compare-at price, coupon amount, shipping threshold and rate from {from} into the new currency, in one go. Amounts you already set in the new currency are kept. {from} stays on as an extra currency with exactly today&apos;s amounts, and past orders keep the currency they were paid in. Check your announcement bar afterwards: any price written in its text does not change by itself.
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="New main currency" value={code} maxLength={3} error={fieldErrors.code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="font-mono uppercase" placeholder="INR" />
        <Input label={`1 ${from} = ? ${to || '…'}`} type="number" min={0} step="0.0001" value={rate} error={fieldErrors.rate} onChange={(e) => setRate(e.target.value)} hint="Today's exchange rate, or the rate you want to price at." />
        <label className="block text-sm">
          <span className="mb-1.5 block text-xs font-medium text-ink/70">Round prices to</span>
          <select value={rounding} onChange={(e) => setRounding(e.target.value as Rounding)} className="h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm outline-none focus:border-ink/50">
            <option value="whole">Whole amounts (₹11,537)</option>
            <option value="ninety-nine">Ending in 99 (₹11,499)</option>
            <option value="exact">Exact, with paise/cents</option>
          </select>
        </label>
      </div>
      {own ? <p className="text-xs text-stone">{to} is already an extra currency: its shipping settings and every price you set in it are kept; only the missing ones are converted.</p> : null}
      {conv && to.length === 3 && to !== from ? (
        <p className="text-xs text-stone">
          For example: {examples.map((n) => `${fmt(n, from)} → ${fmt(conv(n), to)}`).join(' · ')}
        </p>
      ) : null}
      {dirty ? <p className="text-xs text-error">Save or discard the other changes on this page first.</p> : null}
      <div className="flex gap-2">
        <Btn
          size="sm"
          loading={busy}
          disabled={dirty || !(r > 0) || to.length !== 3 || to === from}
          onClick={async () => {
            if (!window.confirm(`Change the main currency from ${from} to ${to} at 1 ${from} = ${r} ${to}? Every price is converted now.`)) return
            if (await run('POST', '/api/admin/settings/currency', { code: to, rate: r, rounding }, `The shop is now priced in ${to}.`)) setOpen(false)
          }}
        >
          Convert to {to || '…'}
        </Btn>
        <Btn size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Btn>
      </div>
    </Section>
  )
}

/**
 * More banners for the home hero, after the campaign photograph: with two or more in all, the hero
 * fades from one to the next about every two seconds (visitors can pause it). Up to five, in this order.
 */
function HeroBanners({ value, err, onChange }: { value: HeroSlide[]; err: Record<string, string>; onChange: (v: HeroSlide[]) => void }) {
  const MAX = 5
  const update = (i: number, patch: Partial<HeroSlide>) => onChange(value.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const move = (i: number, by: -1 | 1) => {
    const j = i + by
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }
  const e = (i: number, k: keyof HeroSlide) => err[`heroSlides.${i}.${k}`]
  return (
    <div className="space-y-3 rounded-xl border border-ink/10 p-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-stone">More banners</p>
        <p className="mt-1 text-sm text-ink/70">
          Optional. Each one becomes another slide after the campaign photograph; with two or more in all, the hero changes about every two seconds, pauses when a visitor points at it, and has a pause button. Up to {MAX}.
        </p>
      </div>
      {value.map((b, i) => (
        <div key={i} className="grid gap-4 rounded-xl bg-ink/[0.02] p-4 xl:grid-cols-[1fr_22rem]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-stone">Banner {i + 2}</p>
              <div className="flex gap-1">
                <Btn size="sm" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move banner ${i + 2} up`}>
                  ↑
                </Btn>
                <Btn size="sm" variant="ghost" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`Move banner ${i + 2} down`}>
                  ↓
                </Btn>
                <Btn size="sm" variant="ghost" className="text-error" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                  Remove
                </Btn>
              </div>
            </div>
            <Input label="Eyebrow" value={b.eyebrow} error={e(i, 'eyebrow')} onChange={(ev) => update(i, { eyebrow: ev.target.value })} hint="The small spaced line above the title." />
            <Input label="Title" value={b.title} error={e(i, 'title')} onChange={(ev) => update(i, { title: ev.target.value })} hint="Put *asterisks* around words to set them in italics." />
            <Textarea label="Subtitle" rows={2} value={b.subtitle} error={e(i, 'subtitle')} onChange={(ev) => update(i, { subtitle: ev.target.value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Button label" value={b.ctaLabel} error={e(i, 'ctaLabel')} onChange={(ev) => update(i, { ctaLabel: ev.target.value })} placeholder="Shop the edit" hint="Leave empty for no button." />
              <Input label="Button link" value={b.ctaHref} error={e(i, 'ctaHref')} onChange={(ev) => update(i, { ctaHref: ev.target.value })} placeholder="/shop/men/knitwear" />
            </div>
          </div>
          <div className="space-y-4">
            <ImageField label="Photograph (wide)" aspect="aspect-[16/9]" value={b.image} onChange={(v) => update(i, { image: v })} />
            {e(i, 'image') ? <p className="text-xs text-error">{e(i, 'image')}</p> : null}
            <ImageField label="Phone photograph (optional)" value={b.mobileImage} onChange={(v) => update(i, { mobileImage: v })} />
            <p className="text-xs text-stone">Wide: about 16:9, at least 2400 px wide, calm space at the lower left for the words. Phone: portrait, about 4:5; without one the wide photograph is cropped.</p>
          </div>
        </div>
      ))}
      {value.length < MAX ? (
        <Btn size="sm" variant="outline" onClick={() => onChange([...value, { image: '', mobileImage: '', eyebrow: '', title: '', subtitle: '', ctaLabel: '', ctaHref: '' }])}>
          Add a banner
        </Btn>
      ) : null}
    </div>
  )
}

function CommerceForm({ initial, payments }: { initial: SiteSettings['commerce']; payments: RazorpayConnection }) {
  const s = useSection('commerce', initial)
  const d = s.draft
  const set = (patch: Partial<typeof d>) => s.setDraft({ ...d, ...patch })
  const num = (v: string) => (v === '' ? 0 : Number(v))
  const preview = useMemo(() => {
    try {
      return new Intl.NumberFormat(d.locale || 'en-US', { style: 'currency', currency: d.currency || 'USD' }).format(1234.5)
    } catch {
      return 'Check the currency and locale'
    }
  }, [d.locale, d.currency])
  return (
    <>
      <Card>
        <Section title="Currency" description={<>The base currency: every price, rate and threshold on this page is in it. Preview: <strong className="font-medium text-ink">{preview}</strong></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Main currency" value={d.currency} readOnly hint="Change it with the tool below: it converts every price." className="font-mono uppercase" />
            <Input label="Locale" value={d.locale} error={s.err.locale} onChange={(e) => set({ locale: e.target.value })} hint="Number format, e.g. en-US, en-GB, fr-FR." className="font-mono" />
            <CountryCodes
              label="Shown first in"
              value={d.baseCountries ?? []}
              error={s.err.baseCountries ?? Object.entries(s.err).find(([k]) => k.startsWith('baseCountries.'))?.[1]}
              onChange={(baseCountries) => set({ baseCountries })}
              hint={`Countries that always see ${d.currency} first, e.g. IN. Needed when another currency covers every other country.`}
            />
          </div>
        </Section>
        <ChangeMainCurrency commerce={initial} dirty={s.dirty} />
        <Section
          title="More currencies"
          description="Sell in another currency too, such as USD next to INR. You set every price in it yourself (Products → Pricing), plus its shipping. Shoppers in the countries you list see it first (one currency can also cover every other country), and anyone can switch in the footer. Orders are charged in the currency the shopper sees. A price of 0 counts as no price."
        >
          <div className="space-y-3">
            {(d.extraCurrencies ?? []).map((c, i) => (
              <CurrencyRow
                key={i}
                index={i}
                base={d.currency}
                value={c}
                err={s.err}
                missing={payments.missingPrices[c.code]}
                onChange={(v) => set({ extraCurrencies: d.extraCurrencies.map((x, j) => (j === i ? v : x)) })}
                onRemove={() => set({ extraCurrencies: d.extraCurrencies.filter((_, j) => j !== i) })}
              />
            ))}
            {(d.extraCurrencies ?? []).length < 3 ? (
              <Btn
                size="sm"
                variant="outline"
                onClick={() =>
                  set({
                    extraCurrencies: [
                      ...(d.extraCurrencies ?? []),
                      d.currency !== 'INR' && !(d.extraCurrencies ?? []).some((x) => x.code === 'INR')
                        ? { code: 'INR', locale: 'en-IN', countries: ['IN'], otherCountries: false, standardShippingRate: 0, expressShippingRate: 0, freeShippingThreshold: 0, pointsPerUnit: 0.01 }
                        : { code: '', locale: 'en-US', countries: [], otherCountries: false, standardShippingRate: 0, expressShippingRate: 0, freeShippingThreshold: 0, pointsPerUnit: 1 },
                    ],
                  })
                }
              >
                Add a currency
              </Btn>
            ) : null}
          </div>
        </Section>
        <Section title="Shipping" description="Standard shipping becomes free once the bag reaches the threshold. Set the threshold to 0 to always charge.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Free shipping from" type="number" min={0} step="0.01" value={d.freeShippingThreshold} error={s.err.freeShippingThreshold} onChange={(e) => set({ freeShippingThreshold: num(e.target.value) })} />
            <Input label="Standard rate" type="number" min={0} step="0.01" value={d.standardShippingRate} error={s.err.standardShippingRate} onChange={(e) => set({ standardShippingRate: num(e.target.value) })} />
            <Input label="Express rate" type="number" min={0} step="0.01" value={d.expressShippingRate} error={s.err.expressShippingRate} onChange={(e) => set({ expressShippingRate: num(e.target.value) })} />
          </div>
        </Section>
        <Section title="Extra tax added at checkout" description="Leave this at 0 for Indian GST: GST is already inside your prices and checkout shows it (Settings → Invoices). Anything above 0 is added on top of the discounted subtotal instead.">
          <Input label="Tax rate (%)" type="number" min={0} max={50} step="0.001" value={d.taxRate} error={s.err.taxRate} onChange={(e) => set({ taxRate: num(e.target.value) })} wrapClassName="max-w-xs" />
        </Section>
        <Section title="Delivery" description="Shown on product pages, at checkout, on the shipping page and in the FAQ. Leave it empty to say nothing about delivery time.">
          <Input label="Delivery time" value={d.deliveryEstimate ?? ''} maxLength={60} error={s.err.deliveryEstimate} onChange={(e) => set({ deliveryEstimate: e.target.value })} placeholder="3–7 working days" wrapClassName="max-w-sm" />
        </Section>
        <Section title="Returns & rewards" description="Customers can request a return within this many days of delivery. The refund terms below are written into the shipping page, the FAQ and the terms. Members earn points on every order.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Return window (days)" type="number" min={0} max={365} value={d.returnWindowDays} error={s.err.returnWindowDays} onChange={(e) => set({ returnWindowDays: Math.trunc(num(e.target.value)) })} />
            <Input label="Refund issued within (working days)" type="number" min={1} max={60} value={d.refundDays ?? 7} error={s.err.refundDays} onChange={(e) => set({ refundDays: Math.trunc(num(e.target.value)) })} hint="After the return reaches you and passes its check." />
            <Input label="Points earned per 1 spent" type="number" min={0} max={100} step="0.1" value={d.pointsPerDollar} error={s.err.pointsPerDollar} onChange={(e) => set({ pointsPerDollar: num(e.target.value) })} />
          </div>
          <Toggle checked={d.freeReturns ?? false} onChange={(v) => set({ freeReturns: v })} label="Free return shipping on every return" description={d.freeReturns ? 'You cover return shipping for every return.' : 'You cover it only when a piece arrives damaged, faulty or wrong; otherwise the customer sends it back at their cost.'} />
        </Section>
        <Section
          title="Payment"
          description={
            payments.configured
              ? `Razorpay is connected in ${payments.mode} mode${payments.mode === 'test' ? ': payments use test cards and no real money moves' : ''}. Turn online payments on to offer them at checkout.`
              : 'Online payments need the Razorpay keys on the server first (SNUGKNOT_RAZORPAY_KEY_ID and SNUGKNOT_RAZORPAY_KEY_SECRET; see the README). Until then cash on delivery is the only way to pay.'
          }
        >
          <div className="space-y-5">
            <Toggle
              checked={d.onlinePaymentsEnabled}
              disabled={!payments.configured && !d.onlinePaymentsEnabled}
              onChange={(v) => set({ onlinePaymentsEnabled: v })}
              label="Accept online payments (Razorpay)"
              description={
                !payments.configured
                  ? 'Not connected yet.'
                  : d.onlinePaymentsEnabled
                    ? 'Customers can pay by card and the other methods your Razorpay account allows. Orders are placed once the payment is confirmed.'
                    : 'Off: checkout does not offer online payment.'
              }
            />
            <Toggle
              checked={d.codEnabled}
              onChange={(v) => set({ codEnabled: v })}
              label="Accept cash on delivery"
              description={
                d.codEnabled
                  ? 'Customers can place orders and pay when they arrive.'
                  : d.onlinePaymentsEnabled && payments.configured
                    ? 'Off: customers pay online only.'
                    : 'Checkout is paused: customers are asked to contact you instead.'
              }
            />
            {payments.configured ? (
              <p className={cn('rounded-xl p-3 text-xs', payments.webhook ? 'bg-success/10 text-success' : 'bg-gold/15 text-gold-deep')}>
                {payments.webhook ? (
                  <>Webhook secret set. Razorpay should send events to <span className="font-mono">{payments.webhookUrl}</span>.</>
                ) : (
                  <>
                    Recommended: in Razorpay → Webhooks, add <span className="font-mono">{payments.webhookUrl}</span> with the events payment.captured, payment.authorized, order.paid and refund.processed, and set the same secret as SNUGKNOT_RAZORPAY_WEBHOOK_SECRET. Without it, a customer who closes the page right after paying is still placed, but only when the 30-minute check runs.
                  </>
                )}
              </p>
            ) : null}
          </div>
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

function AnnouncementForm({ initial }: { initial: SiteSettings['announcement'] }) {
  const s = useSection('announcement', initial)
  const d = s.draft
  const set = (patch: Partial<typeof d>) => s.setDraft({ ...d, ...patch })
  const msgs = d.messages
  const setMsg = (i: number, v: string) => set({ messages: msgs.map((m, j) => (j === i ? v : m)) })
  const move = (i: number, j: number) => {
    const a = [...msgs]
    ;[a[i], a[j]] = [a[j], a[i]]
    set({ messages: a })
  }
  return (
    <>
      <Card>
        <Section title="Show the bar">
          <Toggle checked={d.enabled} onChange={(v) => set({ enabled: v })} label="Show the announcement bar" description="When off, the bar is hidden on every page." />
        </Section>
        <Section
          title="Messages"
          description={
            <>
              Up to 8. They rotate every few seconds in this order. Write <code className="font-mono">{'{free-shipping}'}</code> for the free-shipping amount: each shopper sees it in their own currency, and it follows your checkout settings.
            </>
          }
        >
          <div className="rounded-xl bg-noir px-4 py-2.5 text-center text-xs tracking-wide text-bone/85">{msgs.find((m) => m.trim()) ?? 'Preview'}</div>
          <ul className="space-y-2">
            {msgs.map((m, i) => (
              <li key={i} className="flex items-start gap-2">
                <Input aria-label={`Message ${i + 1}`} value={m} maxLength={160} error={s.err[`messages.${i}`]} onChange={(e) => setMsg(i, e.target.value)} wrapClassName="flex-1" hint={<Counter value={m} max={160} />} />
                <Btn size="sm" variant="ghost" className="mt-1.5" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Move up">
                  ↑
                </Btn>
                <Btn size="sm" variant="ghost" className="mt-1.5" disabled={i === msgs.length - 1} onClick={() => move(i, i + 1)} aria-label="Move down">
                  ↓
                </Btn>
                <Btn size="sm" variant="ghost" className="mt-1.5 text-error" onClick={() => set({ messages: msgs.filter((_, j) => j !== i) })}>
                  Remove
                </Btn>
              </li>
            ))}
          </ul>
          {msgs.length < 8 ? (
            <Btn size="sm" variant="outline" onClick={() => set({ messages: [...msgs, ''] })}>
              Add message
            </Btn>
          ) : null}
        </Section>
        <Section title="Link" description="Optional. Clicking the bar opens this page.">
          <Input label="Link" value={d.link} error={s.err.link} onChange={(e) => set({ link: e.target.value })} placeholder="/shop" />
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

function ReviewsForm({ initial }: { initial: SiteSettings['reviews'] }) {
  const s = useSection('reviews', initial)
  const options = [
    { v: 'manual' as const, title: 'I approve each review', body: 'New reviews wait in Reviews until you approve them. Recommended.' },
    { v: 'auto' as const, title: 'Publish straight away', body: 'Reviews appear on the product as soon as they are submitted. You can still hide them later.' },
  ]
  return (
    <>
      <Card>
        <Section title="Moderation" description="Only signed-in customers can review, once per product. Reviews from people who bought the piece are marked as verified.">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Review moderation">
            {options.map((o) => (
              <label key={o.v} className={cn('cursor-pointer rounded-2xl border p-4 transition-colors', s.draft.moderation === o.v ? 'border-ink bg-white' : 'border-ink/15 hover:border-ink/40')}>
                <input type="radio" name="moderation" className="sr-only" checked={s.draft.moderation === o.v} onChange={() => s.setDraft({ moderation: o.v })} />
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className={cn('grid h-4 w-4 place-items-center rounded-full border', s.draft.moderation === o.v ? 'border-ink' : 'border-ink/30')}>{s.draft.moderation === o.v ? <span className="h-2 w-2 rounded-full bg-ink" /> : null}</span>
                  {o.title}
                </span>
                <span className="mt-1.5 block pl-6 text-xs text-stone">{o.body}</span>
              </label>
            ))}
          </div>
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

const HERO_WORDS = ['heroEyebrow', 'heroTitle', 'heroSubtitle', 'primaryCtaLabel', 'primaryCtaHref', 'secondaryCtaLabel', 'secondaryCtaHref'] as const

/**
 * The first banner of the home page: a small preview of its photograph with the words over it, and an
 * Edit button that opens the caption, heading, text and buttons. Save keeps the whole home page form;
 * Cancel puts only these words back.
 */
function FirstBanner({
  draft: d,
  saved,
  err,
  busy,
  set,
  onSave,
}: {
  draft: HomepageSettings
  saved: HomepageSettings
  err: Record<string, string>
  busy: boolean
  set: (patch: Partial<HomepageSettings>) => void
  onSave: () => Promise<boolean>
}) {
  const [editing, setEditing] = useState(false)
  const words = (patch: Partial<HomepageSettings>) => set({ ...patch, heroWordsEdited: true })
  const changed = HERO_WORDS.some((k) => d[k] !== saved[k])
  const cancel = () => {
    set({ ...Object.fromEntries(HERO_WORDS.map((k) => [k, saved[k]])), heroWordsEdited: saved.heroWordsEdited })
    setEditing(false)
  }
  return (
    <div className="space-y-4 rounded-xl border border-ink/10 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-stone">Banner 1 (the first banner)</p>
          <p className="mt-1 text-sm text-ink/70">What shoppers see first: its caption, heading, text and buttons.</p>
        </div>
        {editing ? null : (
          <Btn size="sm" variant="outline" onClick={() => setEditing(true)}>
            Edit caption and content
          </Btn>
        )}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <div aria-label="Preview of the first banner" role="group" className="relative flex min-h-56 flex-col justify-end overflow-hidden rounded-xl bg-ink p-5 text-white">
            {d.heroImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10" />
              </>
            ) : null}
            <div className="relative">
              {d.heroEyebrow ? <p className="text-[0.62rem] font-medium uppercase tracking-[0.24em] text-white/85">{d.heroEyebrow}</p> : null}
              <p className="mt-2 font-serif text-3xl leading-none [&_em]:text-white/80">{accent(d.heroTitle)}</p>
              {d.heroSubtitle ? <p className="mt-2 max-w-md text-sm text-white/90">{d.heroSubtitle}</p> : null}
              {d.primaryCtaLabel || d.secondaryCtaLabel ? (
                <p className="mt-3 flex flex-wrap gap-2 text-[0.62rem] font-medium uppercase tracking-[0.12em]">
                  {d.primaryCtaLabel ? <span className="bg-white px-3 py-1.5 text-ink">{d.primaryCtaLabel}</span> : null}
                  {d.secondaryCtaLabel ? <span className="border border-white/70 px-3 py-1.5">{d.secondaryCtaLabel}</span> : null}
                </p>
              ) : null}
            </div>
          </div>
          {editing ? (
            <div className="space-y-4">
              <Input label="Caption" value={d.heroEyebrow} maxLength={80} error={err.heroEyebrow} onChange={(e) => words({ heroEyebrow: e.target.value })} hint="The small spaced line above the heading. Leave empty to hide it." />
              <Input label="Heading" value={d.heroTitle} maxLength={160} error={err.heroTitle} onChange={(e) => words({ heroTitle: e.target.value })} hint="Put *asterisks* around words to set them in italics." />
              <Textarea label="Text" rows={3} value={d.heroSubtitle} maxLength={400} error={err.heroSubtitle} onChange={(e) => words({ heroSubtitle: e.target.value })} hint="The sentence under the heading. Leave empty to hide it." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Main button label" value={d.primaryCtaLabel} maxLength={40} error={err.primaryCtaLabel} onChange={(e) => words({ primaryCtaLabel: e.target.value })} hint="Leave empty to hide it." />
                <Input label="Main button link" value={d.primaryCtaHref} error={err.primaryCtaHref} onChange={(e) => words({ primaryCtaHref: e.target.value })} placeholder="/shop" />
                <Input label="Second button label" value={d.secondaryCtaLabel} maxLength={40} error={err.secondaryCtaLabel} onChange={(e) => words({ secondaryCtaLabel: e.target.value })} hint="Leave empty to hide it." />
                <Input label="Second button link" value={d.secondaryCtaHref} error={err.secondaryCtaHref} onChange={(e) => words({ secondaryCtaHref: e.target.value })} placeholder="/collections" />
              </div>
              <div className="flex gap-2">
                <Btn
                  size="sm"
                  disabled={!changed}
                  loading={busy}
                  onClick={async () => {
                    if (await onSave()) setEditing(false)
                  }}
                >
                  Save banner
                </Btn>
                <Btn size="sm" variant="ghost" disabled={busy} onClick={cancel}>
                  Cancel
                </Btn>
              </div>
            </div>
          ) : null}
        </div>
        <div className="space-y-3">
          <ImageField label="Campaign photograph" aspect="aspect-[16/9]" value={d.heroImage ?? ''} onChange={(v) => set({ heroImage: v })} />
          <p className="text-xs text-stone">It fills the whole first screen with the words over it. A wide landscape photograph (about 16:9 or 3:2, at least 2400 px wide) with the people to the right and calm space at the lower left for the words. Remove it to show the panels below side by side instead.</p>
        </div>
      </div>
    </div>
  )
}

function HomepageForm({ initial, collections }: { initial: SiteSettings['homepage']; collections: { handle: string; title: string }[] }) {
  // Opens on the words the home page shows (a store still on the first default words gets the current ones).
  const s = useSection('homepage', heroCopy(initial))
  const d = s.draft
  const set = (patch: Partial<typeof d>) => s.setDraft({ ...d, ...patch })
  const feature = d.feature ?? { enabled: true, collectionHandle: '', image: '', ctaLabel: 'Shop the edit' }
  return (
    <>
      <Card>
        <Section
          title="Hero"
          description={
            <>
              The first screen: a wide campaign photograph, or up to three photograph panels side by side (one per department) with this copy and the buttons in a band underneath.{' '}
              <Link href="/" target="_blank" className="underline">
                Open the home page ↗
              </Link>
            </>
          }
        >
          <FirstBanner draft={d} saved={s.saved} err={s.err} busy={s.busy} set={set} onSave={s.save} />
          <HeroBanners value={d.heroSlides ?? []} err={s.err} onChange={(heroSlides) => set({ heroSlides })} />
          <div className="space-y-4">
            {(d.heroPanels ?? []).map((p, i) => {
              const setPanel = (patch: Partial<typeof p>) => set({ heroPanels: (d.heroPanels ?? []).map((x, j) => (j === i ? { ...x, ...patch } : x)) })
              return (
                <div key={i} className="grid gap-4 rounded-xl border border-ink/10 p-4 xl:grid-cols-[1fr_22rem]">
                  <div className="space-y-3">
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-stone">Panel {i + 1}</p>
                    <Input label="Label" value={p.label} error={s.err[`heroPanels.${i}.label`]} onChange={(e) => setPanel({ label: e.target.value })} placeholder="Women" hint="Leave empty to hide this panel." />
                    <Input label="Link" value={p.href} error={s.err[`heroPanels.${i}.href`]} onChange={(e) => setPanel({ href: e.target.value })} placeholder="/shop/women" />
                    <p className="text-xs text-stone">No photograph? A panel linking to /shop/women, /shop/men or /shop/kids shows one of that department&apos;s pieces; with none, the panel is hidden. Portrait photographs (about 4:5 or 2:3) fill it best.</p>
                  </div>
                  <ImageField label="Photograph" value={p.image} onChange={(v) => setPanel({ image: v })} />
                </div>
              )
            })}
          </div>
        </Section>
        <Section title="Campaign band" description="One collection set large on a dark band after New in: its photograph, name and description, three of its pieces and a button.">
          <Toggle checked={d.feature?.enabled ?? true} onChange={(v) => set({ feature: { ...feature, enabled: v } })} label="Show the campaign band" description="It also stays hidden while the chosen collection is missing, has no photograph or has no active pieces." />
          <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
            <div className="space-y-4">
              <Select label="Collection" value={feature.collectionHandle} error={s.err['feature.collectionHandle']} onChange={(e) => set({ feature: { ...feature, collectionHandle: e.target.value } })}>
                {collections.some((c) => c.handle === feature.collectionHandle) ? null : <option value={feature.collectionHandle}>{feature.collectionHandle ? `${feature.collectionHandle} (missing)` : 'Choose a collection'}</option>}
                {collections.map((c) => (
                  <option key={c.handle} value={c.handle}>
                    {c.title.replace(/\*/g, '')}
                  </option>
                ))}
              </Select>
              <Input label="Button label" value={feature.ctaLabel} error={s.err['feature.ctaLabel']} onChange={(e) => set({ feature: { ...feature, ctaLabel: e.target.value } })} placeholder="Shop the edit" />
              <p className="text-xs text-stone">The name, line and description come from the collection itself (Collections). Leave the photograph empty to use the collection&apos;s own.</p>
            </div>
            <ImageField label="Photograph (optional)" value={feature.image} onChange={(v) => set({ feature: { ...feature, image: v } })} />
          </div>
        </Section>
        <Section title="Sections" description="Show or hide each part of the home page, in the order it appears. The video wall has its own switch under Video wall.">
          <div className="space-y-4">
            {(
              [
                ['promises', 'Promises', 'One thin line under the hero: shipping, returns and payment, from your checkout settings.'],
                ['shopCategories', 'Shop by category', 'Large photograph cards right after the hero: Men, Women, Kids (the open ones that have pieces, with their hero panel photographs) and Home & Living. While it is off, the department photographs sit as tiles under the hero.'],
                ['workshop', 'About Snug & Knot', 'A short introduction to the shop after New in, with a photograph, linking to the About page.'],
                ['newIn', 'New in', 'The latest pieces in one row (in stock first), with a Bestsellers tab when pieces are marked Bestseller.'],
                ['story', 'About the shop', 'Your statement below (About the shop), set large, with a link to the About page.'],
                ['collections', 'Collections', 'Up to three featured collections that have active pieces.'],
                ['reviews', 'Customer reviews', 'The latest approved reviews; hidden anyway until there are some.'],
                ['help', 'Before you buy', 'Links to the size guide, care instructions and contact page.'],
                ['gallery', 'Lookbook', 'A grid of photographs before the end of the page, with a link to shop (photographs under Site images).'],
              ] as const
            ).map(([key, label, description]) => (
              <Toggle key={key} checked={d.sections?.[key] ?? true} onChange={(v) => set({ sections: { ...d.sections, [key]: v } })} label={label} description={description} />
            ))}
          </div>
        </Section>
        <Section title="About the shop" description="A short statement about the shop, set large on the home page and used where the site describes itself (for example to AI assistants reading /llms.txt). Put *asterisks* around words to set them in italics.">
          <Textarea label="Manifesto" rows={4} value={d.manifesto} error={s.err.manifesto} onChange={(e) => set({ manifesto: e.target.value })} hint={<Counter value={d.manifesto} max={600} />} />
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

const noSubscribe = () => () => {}

/** A long random secret for the showcase link (URL-safe). */
function newShowcaseToken() {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * The home page reviews while the shop has no approved ones: the ones marked as a real customer's
 * words show on the live site when switched on; all of them show through a private preview link.
 * Saves on every change.
 */
function ShowcaseForm({ initial, products }: { initial: SiteSettings['showcase']; products: { handle: string; title: string }[] }) {
  const { run, busy } = useMutate()
  const [d, setD] = useState(initial)
  const [copied, setCopied] = useState(false)
  const save = async (next: SiteSettings['showcase'], msg: string) => {
    const res = await run<{ value: SiteSettings['showcase'] }>('PUT', '/api/admin/settings', { section: 'showcase', value: next }, msg)
    if (res) setD(res.value)
  }
  // The site's own address, read in the browser (empty while the page is drawn on the server).
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => '')
  const link = d.token && origin ? `${origin}/?showcase=${d.token}` : ''
  return (
    <Card className="mt-6">
      <Section
        title="Customer reviews on the home page"
        description="While the shop has no approved reviews, the home page's reviews section shows the reviews below that you have marked as a real customer's words. Write in what customers told you (WhatsApp, Instagram, in person), tick “A real customer's review” and save. Unticked ones are placeholders: they never show on the live site. The first review approved under Reviews replaces them all."
      >
        <Toggle
          checked={d.onSite}
          disabled={busy}
          onChange={(v) => save({ ...d, onSite: v }, v ? 'Reviews marked real show on the live site' : 'These reviews are hidden from the live site')}
          label="Show the reviews marked real on the live site"
          description={d.onSite ? `${d.reviews.filter((r) => r.real).length} of ${d.reviews.length} are marked real and show on the home page, until the first review is approved under Reviews.` : 'Off: only the private preview link below shows them.'}
        />
        <Toggle
          checked={d.enabled}
          disabled={busy || !d.token}
          onChange={(v) => save({ ...d, enabled: v }, v ? 'Showcase link is on' : 'Showcase link is off')}
          label="Private preview link works"
          description={d.token ? (d.enabled ? 'Anyone with the link sees all of these reviews, placeholders too.' : 'Off: the link shows the normal home page.') : 'Make a link first.'}
        />
        {link ? (
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-ink/[0.04] px-3 py-2 text-xs">{link}</code>
            <Btn
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link)
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 2000)
                } catch {}
              }}
            >
              {copied ? 'Copied' : 'Copy link'}
            </Btn>
          </div>
        ) : null}
        <div>
          <Btn size="sm" variant={d.token ? 'ghost' : 'primary'} loading={busy} onClick={() => save({ ...d, enabled: true, token: newShowcaseToken() }, d.token ? 'New link made: the old one no longer works' : 'Showcase link made')}>
            {d.token ? 'New link (the old one stops working)' : 'Make a link'}
          </Btn>
        </div>
      </Section>
      <SampleReviewsEditor initial={d.reviews} products={products} onSave={(reviews) => save({ ...d, reviews }, 'Reviews saved')} busy={busy} />
    </Card>
  )
}

/**
 * The home page reviews: rewrite, add or remove them (up to SHOWCASE_MAX), and mark the ones that are
 * a real customer's words. Only those show on the live site; none counts towards a rating.
 */
function SampleReviewsEditor({ initial, products, onSave, busy }: { initial: ShowcaseReview[]; products: { handle: string; title: string }[]; onSave: (r: ShowcaseReview[]) => void; busy: boolean }) {
  const [rows, setRows] = useState(initial)
  const dirty = JSON.stringify(rows) !== JSON.stringify(initial)
  const set = (i: number, patch: Partial<ShowcaseReview>) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const add = () => setRows([...rows, { id: `sample-${Date.now().toString(36)}`, author: '', rating: 5, title: '', body: '', daysAgo: 7, productHandle: products[0]?.handle ?? '' }])
  const invalid = rows.some((r) => !r.author.trim() || r.body.trim().length < 10)
  return (
    <Section
      title={`Reviews (${rows.length} of ${SHOWCASE_MAX})`}
      description="Newest first. Replace a placeholder with what a customer really said, tick “A real customer's review”, then save. They never count towards a rating. Reviews written on the site are under Reviews."
    >
      <div className="space-y-4">
        {rows.map((r, i) => (
          <div key={r.id} className="space-y-3 rounded-2xl border border-ink/10 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input label="Name" value={r.author} maxLength={60} onChange={(e) => set(i, { author: e.target.value })} placeholder="Priya S." />
              <Select label="Stars" value={String(r.rating)} onChange={(e) => set(i, { rating: Number(e.target.value) })}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {'★'.repeat(n)}
                    {'☆'.repeat(5 - n)} ({n})
                  </option>
                ))}
              </Select>
              <Select label="Piece" value={r.productHandle} onChange={(e) => set(i, { productHandle: e.target.value })}>
                <option value="">No piece</option>
                {products.map((p) => (
                  <option key={p.handle} value={p.handle}>
                    {p.title}
                  </option>
                ))}
                {r.productHandle && !products.some((p) => p.handle === r.productHandle) ? <option value={r.productHandle}>(a piece that is no longer active)</option> : null}
              </Select>
              <Input label="Days ago" type="number" min={0} max={365} value={String(r.daysAgo)} onChange={(e) => set(i, { daysAgo: Math.max(0, Math.min(365, Math.round(Number(e.target.value) || 0))) })} />
            </div>
            <Input label="Title (optional)" value={r.title} maxLength={120} onChange={(e) => set(i, { title: e.target.value })} />
            <Textarea label="Review" rows={2} value={r.body} maxLength={600} onChange={(e) => set(i, { body: e.target.value })} />
            <PhotosField value={r.photos ?? []} onChange={(photos) => set(i, { photos })} max={REVIEW_PHOTOS_MAX} label="Customer photos (optional)" hint="Photos the customer took wearing the piece, with their agreement." />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Toggle checked={!!r.real} onChange={(v) => set(i, { real: v })} label="A real customer's review" description={r.real ? 'Shows on the live site.' : 'Placeholder: hidden from the live site.'} />
              <Btn size="sm" variant="ghost" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                Remove
              </Btn>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <Btn size="sm" variant="outline" onClick={add} disabled={rows.length >= SHOWCASE_MAX}>
            Add a review
          </Btn>
          <Btn size="sm" loading={busy} disabled={!dirty || invalid} onClick={() => onSave(rows)}>
            Save reviews
          </Btn>
          {dirty ? (
            <Btn size="sm" variant="ghost" onClick={() => setRows(initial)}>
              Undo changes
            </Btn>
          ) : null}
          {invalid ? <p className="text-xs text-stone">Each needs a name and at least a sentence.</p> : null}
        </div>
      </div>
    </Section>
  )
}

/**
 * The home page's Instagram reels: links, in order, two to a row. Instagram reels play when tapped;
 * a video file or a YouTube link plays on its own.
 */
function ReelsForm({ initial }: { initial: SiteSettings['reels'] }) {
  const s = useSection('reels', initial)
  const d = s.draft
  const setLink = (i: number, v: string) => s.setDraft({ ...d, links: d.links.map((l, j) => (j === i ? v : l)) })
  const move = (i: number, by: number) => {
    const links = [...d.links]
    const [x] = links.splice(i, 1)
    links.splice(i + by, 0, x)
    s.setDraft({ ...d, links })
  }
  return (
    <>
      <Card className="mt-6">
        <Section
          title="Instagram reels"
          description="A short heading, then the reels two to a row on the home page (no captions on the reels themselves). For each reel, upload the video from your computer (it plays on its own, muted, on a loop) or paste a link: a YouTube video or .mp4 file also plays on its own; an Instagram reel plays only when tapped, and one with licensed music only opens on Instagram."
        >
          <Toggle checked={d.enabled} onChange={(v) => s.setDraft({ ...d, enabled: v })} label="Show the reels on the home page" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Small line above" value={d.eyebrow} error={s.err.eyebrow} onChange={(e) => s.setDraft({ ...d, eyebrow: e.target.value })} placeholder="Seen on Instagram" hint="Leave empty to hide." />
            <Input label="Heading" value={d.title} error={s.err.title} onChange={(e) => s.setDraft({ ...d, title: e.target.value })} placeholder="Worn in *real life.*" hint="Put *stars* around words to set them in italics." />
          </div>
          <Textarea label="Line under the heading" rows={2} value={d.text} error={s.err.text} onChange={(e) => s.setDraft({ ...d, text: e.target.value })} hint="Leave empty to hide. The Follow on Instagram link uses the Instagram address in Store." />
          <div className="space-y-3">
            {d.links.map((l, i) => (
              <div key={i} className="rounded-xl border border-ink/10 bg-white/60 p-3">
                <VideoField label={`Reel ${i + 1}`} value={l} error={s.err[`links.${i}`]} onChange={(v) => setLink(i, v)} placeholder="Upload a video, or paste an Instagram, YouTube or .mp4 link">
                  <Btn size="sm" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move reel ${i + 1} up`}>
                    ↑
                  </Btn>
                  <Btn size="sm" variant="ghost" disabled={i === d.links.length - 1} onClick={() => move(i, 1)} aria-label={`Move reel ${i + 1} down`}>
                    ↓
                  </Btn>
                  <Btn size="sm" variant="ghost" className="text-error" onClick={() => s.setDraft({ ...d, links: d.links.filter((_, j) => j !== i) })}>
                    Remove
                  </Btn>
                </VideoField>
              </div>
            ))}
            <Btn size="sm" variant="outline" disabled={d.links.length >= MAX_REELS} onClick={() => s.setDraft({ ...d, links: [...d.links, ''] })}>
              Add a reel
            </Btn>
          </div>
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

/**
 * GST invoices: the registered business details printed on every invoice, the numbering, HSN and
 * rates. Never shown on the storefront. Invoices start only once switched on here.
 */
function InvoiceForm({ initial }: { initial: SiteSettings['invoice'] }) {
  const s = useSection('invoice', initial)
  const d = s.draft
  const set = (patch: Partial<SiteSettings['invoice']>) => s.setDraft({ ...d, ...patch })
  const gstin = normalizeGstin(d.gstin)
  const gstinOk = isValidGstin(gstin)
  const gstState = gstinOk ? GST_STATES[gstin.slice(0, 2)] : ''
  const series = `${d.prefix.trim().toUpperCase() || 'SK'}/${financialYear(new Date())}`
  const missing = [!d.legalName.trim() && 'business name', !d.address.trim() && 'address', !gstinOk && 'GSTIN'].filter(Boolean) as string[]
  return (
    <>
      <Card>
        <Section
          title="Issue invoices"
          description="An order gets its invoice number and the customer gets the invoice as a PDF by email the moment you mark the order Confirmed (or Shipped or Delivered, if you skip a step). A cancelled order keeps its invoice, marked CANCELLED: issue a credit note for it in your accounts."
        >
          <Toggle
            checked={d.enabled}
            onChange={(v) => set({ enabled: v })}
            label="Issue GST invoices"
            description={
              !d.enabled
                ? 'Off: no invoices are issued.'
                : missing.length
                  ? `They start by themselves once you fill in the ${missing.join(', ')} below and save.`
                  : 'On: every confirmed order gets its invoice.'
            }
          />
        </Section>
        <Section title="Your business" description="Exactly as on your GST registration. Printed at the top of every invoice.">
          <Input label="Registered business name" value={d.legalName} error={s.err.legalName} onChange={(e) => set({ legalName: e.target.value })} placeholder="e.g. ABC Knitwear" />
          <Textarea label="Registered address" rows={3} value={d.address} error={s.err.address} onChange={(e) => set({ address: e.target.value })} hint="One line per line, with the pin code." />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="GSTIN"
              value={d.gstin}
              error={s.err.gstin ?? (gstin && !gstinOk ? 'This GSTIN does not look right: check each character' : undefined)}
              onChange={(e) => {
                const v = normalizeGstin(e.target.value)
                set({ gstin: v, state: isValidGstin(v) ? GST_STATES[v.slice(0, 2)] : d.state })
              }}
              className="font-mono uppercase"
              hint={gstState ? `Registered in ${gstState} (code ${gstin.slice(0, 2)}).` : '15 characters.'}
            />
            <Input label="State" value={d.state} error={s.err.state} onChange={(e) => set({ state: e.target.value })} hint="Filled in from the GSTIN." />
            <Input label="Phone on invoices" value={d.phone} error={s.err.phone} onChange={(e) => set({ phone: e.target.value })} />
            <Input label="Email on invoices" type="email" value={d.email} error={s.err.email} onChange={(e) => set({ email: e.target.value })} />
          </div>
        </Section>
        <Section title="Numbering" description="Invoice numbers run 1, 2, 3 … with no gaps and start again at 1 every April (the financial year).">
          <Input label="Prefix" value={d.prefix} error={s.err.prefix} onChange={(e) => set({ prefix: e.target.value.toUpperCase() })} wrapClassName="max-w-xs" hint={`Invoices this year: ${series}/1, ${series}/2 …`} />
        </Section>
        <Section
          title="HSN and GST rate"
          description="Your prices in rupees include GST: it is taken out of each piece at its rate, and checkout shows it as “Includes GST”. Garments are 5% up to ₹2,500 a piece and 18% above (since 22 September 2025). A product can have its own HSN code (Products → the product → HSN code). If you add a tax at checkout instead (Checkout & shipping → Tax), that tax is shown."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Default HSN code" value={d.hsn} error={s.err.hsn} onChange={(e) => set({ hsn: e.target.value })} hint="6110: knitted jerseys, pullovers, cardigans." />
            <Input label="GST rate (%)" type="number" min={0} max={40} step="0.01" value={d.gstRate} error={s.err.gstRate} onChange={(e) => set({ gstRate: Number(e.target.value) })} />
            <Input label="Higher GST rate (%)" type="number" min={0} max={40} step="0.01" value={d.higherGstRate} error={s.err.higherGstRate} onChange={(e) => set({ higherGstRate: Number(e.target.value) })} hint="For pieces priced above the amount on the right. 0: one rate for everything." />
            <Input label="Higher rate above (₹ per piece, without GST)" type="number" min={0} step="1" value={d.higherRateAbove} error={s.err.higherRateAbove} onChange={(e) => set({ higherRateAbove: Number(e.target.value) })} />
          </div>
        </Section>
        <Section
          title="Orders delivered outside India"
          description="An export is zero-rated under GST. With a Letter of Undertaking (LUT, filed once a year on the GST portal as form RFD-11) no GST is charged and the invoice says so. Without one, IGST is paid and claimed back as a refund. Prices are not changed either way; the customer's own country may charge import duty or tax on delivery."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="GST on exports" value={d.exportGst} error={s.err.exportGst} onChange={(e) => set({ exportGst: e.target.value === 'igst' ? 'igst' : 'lut' })}>
              <option value="lut">No GST (LUT)</option>
              <option value="igst">IGST paid</option>
            </Select>
            {d.exportGst === 'lut' ? (
              <Input label="LUT reference (ARN)" value={d.lutArn} error={s.err.lutArn} onChange={(e) => set({ lutArn: e.target.value.toUpperCase() })} className="font-mono uppercase" hint="Printed on export invoices. Renew it every April." />
            ) : null}
          </div>
        </Section>
        <Section title="Bottom of the invoice" description="Bank details are optional (useful for business buyers paying by transfer).">
          <Textarea label="Bank details" rows={3} value={d.bank} error={s.err.bank} onChange={(e) => set({ bank: e.target.value })} hint="One line per line, e.g. Bank, A/c No., IFSC, branch. Leave empty to leave them off." />
          <Textarea label="Declaration" rows={2} value={d.declaration} error={s.err.declaration} onChange={(e) => set({ declaration: e.target.value })} />
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

/** Every site photograph, grouped by page. Empty: the built-in one (shown, with "Original"). */
function SiteImagesForm({ initial }: { initial: SiteSettings['images'] }) {
  const s = useSection('images', initial)
  const d = s.draft
  const pages = [...new Set(SITE_IMAGES.map((x) => x.page))]
  return (
    <>
      <Card>
        <Section
          title="Department photographs and hero banner"
          description="The Men, Women and Kids photographs and the hero banner are set with the hero."
        >
          <Link href="/admin/settings?tab=homepage" className="text-sm underline">
            Open Home page → Hero
          </Link>
        </Section>
        {pages.map((page) => (
          <Section key={page} title={page} description={page === 'Home page' ? 'Photographs further down the home page.' : undefined}>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {SITE_IMAGES.filter((x) => x.page === page).map((x) => {
                const key = x.key as SiteImageKey
                const own = d[key]?.trim()
                return (
                  <div key={key} className="space-y-2">
                    <ImageField label={x.label} aspect={x.aspect} value={own || x.src} onChange={(v) => s.setDraft({ ...d, [key]: v === x.src ? '' : v })} />
                    <p className="text-xs text-stone">{x.hint}</p>
                    <p className="text-xs">
                      {own ? (
                        <button type="button" className="underline" onClick={() => s.setDraft({ ...d, [key]: '' })}>
                          Go back to the original
                        </button>
                      ) : (
                        <span className="text-stone">Original photograph</span>
                      )}
                    </p>
                    {s.err[key] ? <p className="text-xs text-error">{s.err[key]}</p> : null}
                  </div>
                )
              })}
            </div>
          </Section>
        ))}
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

function SeoForm({ initial }: { initial: SiteSettings['seo'] }) {
  const s = useSection('seo', initial)
  const d = s.draft
  const set = (patch: Partial<typeof d>) => s.setDraft({ ...d, ...patch })
  return (
    <>
      <Card>
        <Section title="Search result" description="Used for the home page and as the default for other pages.">
          <div className="rounded-2xl border border-ink/10 bg-white p-4">
            <p className="text-xs text-[#1a7f37]">snug-andknot.vercel.app</p>
            <p className="mt-0.5 truncate text-lg text-[#1a0dab]">{d.title || 'Page title'}</p>
            <p className="line-clamp-2 text-sm text-ink/70">{d.description || 'Add a description to control the text under your link.'}</p>
          </div>
          <Input label="Title" value={d.title} error={s.err.title} onChange={(e) => set({ title: e.target.value })} hint={<Counter value={d.title} max={60} />} />
          <Textarea label="Description" rows={3} value={d.description} error={s.err.description} onChange={(e) => set({ description: e.target.value })} hint={<Counter value={d.description} max={160} />} />
        </Section>
        <Section title="Sharing image" description="Shown when a link to the site is shared on social media or in messages. 1200 × 630 works best.">
          <ImageField label="Image" aspect="aspect-[1200/630]" value={d.ogImage} onChange={(v) => set({ ogImage: v })} />
          {s.err.ogImage ? <p className="text-xs text-error">{s.err.ogImage}</p> : null}
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

/* ─────────────────────────── Page ─────────────────────────── */

export function SettingsAdmin({ settings, tab, payments, collections = [], products = [] }: { settings: SiteSettings; tab: SettingsKey; payments: RazorpayConnection; collections?: { handle: string; title: string }[]; products?: { handle: string; title: string }[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const current = TABS.find((t) => t.key === tab) ?? TABS[0]
  return (
    <>
      <PageHeader title="Settings" description={current.blurb} />
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-full border border-ink/10 bg-white/70 p-1 [scrollbar-width:none]" role="tablist" aria-label="Settings sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={t.key === current.key}
            onClick={() => router.replace(`${pathname}?tab=${t.key}`, { scroll: false })}
            className={cn('h-9 shrink-0 rounded-full px-4 text-sm transition-colors', t.key === current.key ? 'bg-ink text-ivory' : 'text-ink/70 hover:bg-ink/[0.06]')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={current.label}>
        {current.key === 'store' ? <StoreForm initial={settings.store} /> : null}
        {/* Keyed by the currency: after a switch the form starts again from the converted values. */}
        {current.key === 'commerce' ? <CommerceForm key={settings.commerce.currency} initial={settings.commerce} payments={payments} /> : null}
        {current.key === 'delivery' ? <DeliveryForm initial={settings.delivery} /> : null}
        {current.key === 'announcement' ? <AnnouncementForm initial={settings.announcement} /> : null}
        {current.key === 'reviews' ? <ReviewsForm initial={settings.reviews} /> : null}
        {current.key === 'homepage' ? (
          <>
            {/* Each form in its own box, so its save bar stays with it instead of covering the one above. */}
            <div>
              <HomepageForm initial={settings.homepage} collections={collections} />
            </div>
            <div>
              <ReelsForm initial={settings.reels} />
            </div>
            <div>
              <ShowcaseForm initial={settings.showcase} products={products} />
            </div>
          </>
        ) : null}
        {current.key === 'images' ? <SiteImagesForm initial={settings.images} /> : null}
        {current.key === 'seo' ? <SeoForm initial={settings.seo} /> : null}
        {current.key === 'invoice' ? <InvoiceForm initial={settings.invoice} /> : null}
        {current.key === 'sizeGuide' ? <SizeGuideForm initial={settings.sizeGuide} /> : null}
      </div>
    </>
  )
}
