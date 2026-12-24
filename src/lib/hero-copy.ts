import type { HomepageSettings } from '@/types/commerce'
import { currentImage } from '@/lib/site-images'

/**
 * The hero's words and photographs. A store still holding earlier default words (never edited in
 * Admin → Settings → Home page → Hero) gets the current ones, field by field, and an earlier built-in
 * photograph gets the current one; anything the admin wrote or chose stays as it is, even an emptied
 * line or words that happen to match an old default (`heroWordsEdited`, set by the form). The home page
 * shows these and the admin form opens on them, so the two always agree.
 */
const RETIRED_COPIES = [
  {
    heroEyebrow: 'Everyday clothing for',
    heroTitle: 'Men, Women & Kids',
    heroSubtitle: 'Trendy · Comfortable · Premium',
    primaryCtaLabel: 'Shop now',
    primaryCtaHref: '/shop',
    secondaryCtaLabel: 'See the collections',
    secondaryCtaHref: '/collections',
  },
  {
    heroEyebrow: '',
    heroTitle: 'Designed for the *Way You Live.*',
    heroSubtitle: 'Discover thoughtfully crafted fashion and lifestyle essentials for every generation.',
    primaryCtaLabel: 'Explore collection',
    primaryCtaHref: '/collections',
    secondaryCtaLabel: 'Our story',
    secondaryCtaHref: '/about',
  },
] as const
export const HERO_COPY = {
  heroEyebrow: 'Snug & Knot · The new edit',
  heroTitle: 'Soft by nature. *Sharp by design.*',
  heroSubtitle: 'Knitwear and everyday pieces for men, women and kids, cut clean and made to be worn on repeat.',
  primaryCtaLabel: 'Explore collection',
  primaryCtaHref: '/collections',
  secondaryCtaLabel: 'Our story',
  secondaryCtaHref: '/about',
} as const
type CopyKey = keyof typeof HERO_COPY
/** Fields that change together: a button's link moves only with its words, so a link the admin chose stays. */
const GROUPS: CopyKey[][] = [['heroEyebrow'], ['heroTitle'], ['heroSubtitle'], ['primaryCtaLabel', 'primaryCtaHref'], ['secondaryCtaLabel', 'secondaryCtaHref']]

export function heroCopy(home: HomepageSettings): HomepageSettings {
  const out = { ...home }
  if (!home.heroWordsEdited) for (const group of GROUPS) if (RETIRED_COPIES.some((old) => group.every((k) => home[k] === old[k]))) for (const k of group) out[k] = HERO_COPY[k]
  if (out.heroImage) out.heroImage = currentImage(out.heroImage)
  if (out.heroPanels) out.heroPanels = out.heroPanels.map((p) => (p.image ? { ...p, image: currentImage(p.image) } : p))
  return out
}
