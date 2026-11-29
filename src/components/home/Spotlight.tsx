import Image from 'next/image'
import Link from 'next/link'
import { ProductPrice } from '@/components/kit/Price'
import SpotlightBuy from './SpotlightBuy'
import type { Product } from '@/types/commerce'

/**
 * "In focus": one piece set large right under the promises line, instead of a row of category
 * tiles: two of its photographs side by side, then its name, price, a few lines about it, what
 * it is made of and how it fits, and its sizes to add straight to the bag. The page picks the
 * piece (the first featured one in stock); without one in stock the section is left out.
 */
export default function Spotlight({ product }: { product: Product }) {
  const photos = product.images.filter((i) => i.src).slice(0, 2)
  const href = `/product/${product.handle}`
  const facts: [string, string][] = []
  for (const [label, value] of [
    ['Fabric', product.details.fabric],
    ['Fit', product.details.fit],
    ['Care', product.details.care],
  ] as const) {
    if (value?.trim()) facts.push([label, value.trim()])
  }

  return (
    <section aria-labelledby="spotlight-title" className="bg-bone text-ink">
      <div className="container-wide grid gap-8 py-[clamp(2.5rem,6vw,5rem)] lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
        {photos.length ? (
          <Link href={href} tabIndex={-1} aria-hidden className={`group grid gap-3 ${photos.length === 2 ? 'grid-cols-2' : ''}`}>
            {photos.map((img, i) => (
              <span key={img.src} className={`relative block overflow-hidden bg-parchment ${photos.length === 2 ? 'aspect-[3/4]' : 'aspect-[4/5]'}`}>
                <Image
                  src={img.src}
                  alt=""
                  fill
                  sizes={photos.length === 2 ? '(min-width: 1024px) 27vw, 50vw' : '(min-width: 1024px) 54vw, 100vw'}
                  priority={i === 0}
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]"
                  unoptimized={img.src.startsWith('/api/media/')}
                />
              </span>
            ))}
          </Link>
        ) : null}

        <div className="max-w-lg">
          <p className="text-eyebrow text-stone">In focus</p>
          <h2 id="spotlight-title" className="mt-3 font-serif text-[clamp(2rem,3.4vw,3rem)] leading-[1.04]">
            <Link href={href} className="hover:underline hover:decoration-1 hover:underline-offset-4">
              {product.title}
            </Link>
          </h2>
          {/* Only the price fields cross to the client component, not the whole product. */}
          <ProductPrice product={{ price: product.price, compareAtPrice: product.compareAtPrice, prices: product.prices }} className="mt-3 block text-[1.05rem] font-medium" />
          {product.description.trim() ? <p className="mt-5 line-clamp-4 text-[0.95rem] leading-relaxed text-ink/75">{product.description}</p> : null}
          {facts.length ? (
            <dl className="mt-6 divide-y divide-ink/10 border-y border-ink/10 text-[0.86rem]">
              {facts.map(([label, value]) => (
                <div key={label} className="flex gap-4 py-2.5">
                  <dt className="w-16 shrink-0 text-stone">{label}</dt>
                  <dd className="min-w-0">{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <SpotlightBuy
            piece={{
              id: product.id,
              handle: product.handle,
              title: product.title,
              image: photos[0]?.src ?? '',
              variants: product.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, price: v.price, available: v.available })),
            }}
          />
          <Link href={href} className="mt-6 inline-block border-b border-ink pb-1 text-[0.74rem] font-medium uppercase tracking-[0.14em]">
            View details
          </Link>
        </div>
      </div>
    </section>
  )
}
