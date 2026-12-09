import type { SizeChart, SizeGuideSettings } from '@/types/commerce'

/**
 * Size guide helpers shared by the storefront and the admin. Imports types only, so the tests run it
 * directly: node --test scripts/size-guide.test.mjs
 */

export const SIZE_LIMITS = { charts: 6, columns: 8, rows: 15, howTo: 10 } as const

/** The chart a product uses: its own pick, else the first chart. */
export function chartFor(guide: SizeGuideSettings, id?: string | null): SizeChart | null {
  return guide.charts.find((c) => c.id === id) ?? guide.charts[0] ?? null
}

const trim = (n: number) => String(Number(n.toFixed(2)))

/**
 * A measurement in the other unit. Every number in it is converted ("32–34" in → "81.5–86.5" cm):
 * centimetres to the nearest half, inches to the nearest quarter. Text without numbers stays as it is.
 */
export function convertMeasure(value: string, from: 'in' | 'cm', to: 'in' | 'cm'): string {
  if (from === to) return value
  return value.replace(/\d+(?:\.\d+)?/g, (m) => {
    const n = Number(m)
    return to === 'cm' ? trim(Math.round(n * 2.54 * 2) / 2) : trim(Math.round((n / 2.54) * 4) / 4)
  })
}

export const unitName = (u: 'in' | 'cm') => (u === 'in' ? 'inches' : 'centimetres')

/** Which built-in drawing explains a measurement, from its label ("Chest", "Sleeve length" …). */
export type MeasureKey = 'chest' | 'length' | 'shoulder' | 'sleeve' | 'waist' | 'hips'

export function measureKey(label: string): MeasureKey | null {
  const l = label.toLowerCase()
  if (/sleeve|arm/.test(l)) return 'sleeve'
  if (/chest|bust/.test(l)) return 'chest'
  if (/shoulder/.test(l)) return 'shoulder'
  if (/waist/.test(l)) return 'waist'
  if (/hip|seat/.test(l)) return 'hips'
  if (/length|height/.test(l)) return 'length'
  return null
}

/** An id for a new chart from its name, unique among the others. */
export function chartId(name: string, taken: string[]): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'chart'
  let id = base
  for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`
  return id
}
