import type { CommerceSettings, Coupon, CurrencyPrice, CurrencySettings, PriceBook } from '@/types/commerce'

/**
 * The shop's currencies: the base currency (the commerce settings themselves) plus any additional
 * ones, each priced separately by the owner. Shared by the server and the browser; no side effects.
 */

export interface ResolvedCurrency extends CurrencySettings {
  base: boolean
}

export function baseCurrency(commerce: CommerceSettings): ResolvedCurrency {
  return {
    code: commerce.currency.toUpperCase(),
    locale: commerce.locale,
    freeShippingThreshold: commerce.freeShippingThreshold,
    standardShippingRate: commerce.standardShippingRate,
    expressShippingRate: commerce.expressShippingRate,
    pointsPerUnit: commerce.pointsPerDollar,
    countries: (commerce.baseCountries ?? []).map((c) => c.toUpperCase()),
    base: true,
  }
}

export function currencies(commerce: CommerceSettings): ResolvedCurrency[] {
  const base = baseCurrency(commerce)
  const extra = (commerce.extraCurrencies ?? [])
    .filter((c) => c.code && c.code.toUpperCase() !== base.code)
    .map((c) => ({ ...c, code: c.code.toUpperCase(), base: false }))
  return [base, ...extra]
}

/** The settings for `code`, or null if the shop does not sell in it. */
export function findCurrency(commerce: CommerceSettings, code: string | null | undefined): ResolvedCurrency | null {
  if (!code) return null
  const upper = code.toUpperCase()
  return currencies(commerce).find((c) => c.code === upper) ?? null
}

/**
 * The currency shoppers from `country` (ISO 3166 alpha-2) see first:
 * 1. an additional currency that lists the country;
 * 2. the base currency, for the countries listed under it (e.g. IN for INR);
 * 3. the additional currency marked "every other country", for any other known country;
 * 4. the base currency (also when the country is unknown, "ZZ").
 */
export function currencyForCountry(commerce: CommerceSettings, country: string | null | undefined): ResolvedCurrency {
  const upper = country?.toUpperCase() ?? ''
  const all = currencies(commerce)
  const base = all[0]
  if (!/^[A-Z]{2}$/.test(upper) || upper === 'ZZ') return base
  const listed = all.find((c) => !c.base && c.countries.some((x) => x.toUpperCase() === upper))
  if (listed) return listed
  if (base.countries.includes(upper)) return base
  return all.find((c) => !c.base && c.otherCountries) ?? base
}

interface Priced {
  price: number
  compareAtPrice: number | null
  prices?: PriceBook
}

/** A price set in an additional currency; 0 (or less) counts as not set, so a piece is never sold for nothing. */
const setPrice = (p: CurrencyPrice | undefined): CurrencyPrice | null => (p && p.price > 0 ? p : null)

/**
 * A variant's price in `currency`. The base currency uses the variant's own price; an additional
 * currency uses the variant's override, else the product's price in it. Null: not sold in it.
 */
export function variantPriceIn(product: Priced, variant: Priced, currency: ResolvedCurrency): CurrencyPrice | null {
  if (currency.base) return { price: variant.price, compareAtPrice: variant.compareAtPrice }
  return setPrice(variant.prices?.[currency.code]) ?? setPrice(product.prices?.[currency.code])
}

/** A product's headline price in `currency` (lists and cards). Null: not sold in it. */
export function productPriceIn(product: Priced, currency: ResolvedCurrency): CurrencyPrice | null {
  if (currency.base) return { price: product.price, compareAtPrice: product.compareAtPrice }
  return setPrice(product.prices?.[currency.code])
}

/** A coupon's terms in `currency`, or null when it cannot be used in it. */
export function couponIn(coupon: Coupon, currency: ResolvedCurrency): { type: Coupon['type']; value: number; minPurchase: number } | null {
  if (currency.base) return { type: coupon.type, value: coupon.value, minPurchase: coupon.minPurchase }
  const a = coupon.amounts?.[currency.code]
  if (coupon.type === 'fixed') return a?.value ? { type: 'fixed', value: a.value, minPurchase: a.minPurchase ?? 0 } : null
  // A percentage works in any currency; a minimum spend set only in the base currency must be restated.
  if (a) return { type: 'percentage', value: coupon.value, minPurchase: a.minPurchase ?? 0 }
  return coupon.minPurchase > 0 ? null : { type: 'percentage', value: coupon.value, minPurchase: 0 }
}

/** "₹", "$", "€" … for a currency, falling back to its code. */
export function currencySymbol(code: string, locale = 'en'): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? code
  } catch {
    return code
  }
}
