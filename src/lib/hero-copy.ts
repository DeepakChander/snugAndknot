import type { HomepageSettings } from '@/types/commerce'

/**
 * The hero's words. A store still holding the first default words (never edited in Admin → Settings →
 * Home page → Hero) gets the current ones, field by field; anything the admin wrote stays as written.
 * The home page shows these and the admin form opens on them, so the two always agree.
 */
const RETIRED_COPY = {
  heroEyebrow: 'Everyday clothing for',
  heroTitle: 'Men, Women & Kids',
  heroSubtitle: 'Trendy · Comfortable · Premium',
  primaryCtaLabel: 'Shop now',
  primaryCtaHref: '/shop',
  secondaryCtaLabel: 'See the collections',
  secondaryCtaHref: '/collections',
} as const
export const HERO_COPY = {
  heroEyebrow: '',
  heroTitle: 'Designed for the *Way You Live.*',
  heroSubtitle: 'Discover thoughtfully crafted fashion and lifestyle essentials for every generation.',
  primaryCtaLabel: 'Explore collection',
  primaryCtaHref: '/collections',
  secondaryCtaLabel: 'Our story',
  secondaryCtaHref: '/about',
} as const
/** Fields that change together: a button's link moves only with its words, so a link the admin chose stays. */
const GROUPS: (keyof typeof RETIRED_COPY)[][] = [['heroEyebrow'], ['heroTitle'], ['heroSubtitle'], ['primaryCtaLabel', 'primaryCtaHref'], ['secondaryCtaLabel', 'secondaryCtaHref']]

export function heroCopy(home: HomepageSettings): HomepageSettings {
  const out = { ...home }
  for (const group of GROUPS) if (group.every((k) => home[k] === RETIRED_COPY[k])) for (const k of group) out[k] = HERO_COPY[k]
  return out
}
