import type { DeliveryRule, DeliverySettings } from '@/types/commerce'

/**
 * Estimated delivery dates from the shop's own rules (Admin → Settings → Delivery dates). A rule
 * covers whole states and/or PIN codes (a full one, or its first digits for an area). The rule with
 * the longest matching PIN code wins, then the first rule that lists the state, then the days for
 * everywhere else. Days are working days in India, counted from today, or from the next working day
 * when the order comes after the cut-off time or on a day off.
 */
export type RuleMatch = Pick<DeliveryRule, 'minDays' | 'maxDays' | 'deliver'>

export function ruleFor(pin: string, state: string, s: Pick<DeliverySettings, 'rules' | 'otherMinDays' | 'otherMaxDays'>): RuleMatch {
  let best: DeliveryRule | null = null
  let length = 0
  for (const rule of s.rules) {
    for (const p of rule.pins) {
      if (p.length > length && pin.startsWith(p)) {
        best = rule
        length = p.length
      }
    }
  }
  best ??= s.rules.find((r) => r.states.includes(state)) ?? null
  return best ?? { minDays: s.otherMinDays, maxDays: s.otherMaxDays, deliver: true }
}

const DAY = 86_400_000
const IST = 5.5 * 3_600_000
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)

/** The first and last day a parcel should arrive (YYYY-MM-DD, in India) for an order placed `now`. */
export function deliveryDates(rule: RuleMatch, s: Pick<DeliverySettings, 'cutoffHour' | 'packingDays' | 'workingDays' | 'holidays'>, now: Date): { from: string; to: string } {
  // India's clock, read with the UTC functions.
  const local = new Date(now.getTime() + IST)
  const works = (t: number) => (s.workingDays.length ? s.workingDays.includes(new Date(t).getUTCDay()) : true) && !s.holidays.includes(iso(t))
  // Two months of days off in a row would be a mistake in the settings, not a holiday: stop looking.
  const next = (t: number) => {
    let d = t + DAY
    for (let i = 0; i < 60 && !works(d); i++) d += DAY
    return d
  }
  let day = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())
  if (!works(day) || local.getUTCHours() >= s.cutoffHour) day = next(day)
  const after = (days: number) => {
    let d = day
    for (let i = 0; i < days; i++) d = next(d)
    return iso(d)
  }
  return { from: after(s.packingDays + rule.minDays), to: after(s.packingDays + rule.maxDays) }
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Tue, 29 Dec" for 2026-12-29. */
export function dayLabel(date: string): string {
  const d = new Date(`${date}T00:00:00Z`)
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/** "Tue, 29 Dec – Thu, 31 Dec", or one day when both are the same. */
export function rangeLabel(from: string, to: string): string {
  return from === to ? dayLabel(from) : `${dayLabel(from)} – ${dayLabel(to)}`
}

/** The six digits of a PIN code as typed ("110 001"), or null. India's never start with 0. */
export function cleanPin(v: string): string | null {
  const pin = v.replace(/\s+/g, '')
  return /^[1-9]\d{5}$/.test(pin) ? pin : null
}
