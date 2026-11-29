import Image from 'next/image'
import Link from 'next/link'
import Rail from './Rail'
import { DEPARTMENT_TITLES, type Department } from '@/lib/categories'

export interface CategoryTile {
  slug: string
  href: string
  title: string
  badge: string
  image: string
  department: Department
  /** Active pieces in the category; only categories with at least one get a tile. */
  count: number
}

/**
 * "Shop by category": one short row of the categories that have pieces to buy, each a small
 * photograph with its name and how many pieces it holds. Fed by the categories set to "Show on
 * home page" in the admin, in admin order; a category with no active pieces gets no tile (its
 * page would only say "coming soon"). When a department has nothing yet, a last tile points to
 * the "coming soon" band further down the page. The row scrolls sideways when it runs long.
 */
export default function CategoryRail({ tiles, soon }: { tiles: CategoryTile[]; soon?: { label: string; href: string } }) {
  if (!tiles.length) return null
  const mixed = new Set(tiles.map((t) => t.department)).size > 1

  return (
    <section aria-labelledby="category-grid-title" className="bg-ivory pb-[clamp(1.5rem,3vw,2.5rem)] pt-[clamp(2.75rem,5vw,4.5rem)] text-ink">
      <div className="container-wide">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-eyebrow text-stone">Find your fit</p>
            <h2 id="category-grid-title" className="mt-2 font-serif text-[clamp(1.75rem,2.6vw,2.4rem)] leading-[1.05]">
              Shop by <em>category</em>
            </h2>
          </div>
          <Link href="/shop" className="shrink-0 border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            Shop all
          </Link>
        </div>

        <Rail label="Categories" className="mt-6">
          {tiles.map((t) => (
            <li key={t.slug} className="w-[38vw] max-w-[13rem] shrink-0 snap-start sm:w-[11.5rem] lg:w-[12.5rem]">
              <Link href={t.href} className="group block">
                <span className="relative block aspect-[4/5] overflow-hidden bg-bone">
                  {t.image ? (
                    <Image
                      src={t.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 200px, (min-width: 640px) 184px, 38vw"
                      className="object-cover transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
                      unoptimized={t.image.startsWith('/api/media/')}
                    />
                  ) : (
                    // No photograph yet (Admin → Categories → Image): the name, set large.
                    <span className="absolute inset-0 flex items-end bg-parchment p-4 font-serif text-[1.5rem] leading-[1.02] transition-colors duration-500 group-hover:bg-oat/60">
                      {t.title}
                    </span>
                  )}
                  {t.badge ? <span className="absolute left-2 top-2 bg-ivory px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-ink">{t.badge}</span> : null}
                </span>
                <span className="mt-2.5 block truncate text-[0.88rem] font-medium group-hover:underline group-hover:underline-offset-4">{t.title}</span>
                {/* "Shirts" could be Men's or Women's: the department says which. */}
                <span className="mt-0.5 block text-[0.74rem] text-stone">
                  {mixed ? `${DEPARTMENT_TITLES[t.department]} · ` : ''}
                  {t.count} piece{t.count === 1 ? '' : 's'}
                </span>
              </Link>
            </li>
          ))}
          {soon ? (
            <li className="w-[38vw] max-w-[13rem] shrink-0 snap-start sm:w-[11.5rem] lg:w-[12.5rem]">
              <a href={soon.href} className="group flex aspect-[4/5] flex-col justify-between border border-dashed border-ink/20 p-4 transition-colors hover:border-ink/50">
                <span className="text-[0.66rem] font-medium uppercase tracking-[0.16em] text-stone">Coming soon</span>
                <span>
                  <span className="block font-serif text-[1.45rem] leading-[1.05]">{soon.label}</span>
                  <span className="mt-2 block text-[0.78rem] text-stone group-hover:text-ink group-hover:underline group-hover:underline-offset-4">Get notified</span>
                </span>
              </a>
            </li>
          ) : null}
        </Rail>
      </div>
    </section>
  )
}
