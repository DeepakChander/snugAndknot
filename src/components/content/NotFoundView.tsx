import Image from 'next/image'
import Link from 'next/link'
import Wordmark from '@/components/chrome/Wordmark'
import { ButtonLink } from '@/components/kit/Button'
import { siteImage } from '@/lib/site-images'
import { getStoreSettings } from '@/server/catalog'

/** Shared by app/not-found (outside the store chrome) and in-store 404s. */
export default async function NotFoundView({ standalone = false }: { standalone?: boolean }) {
  // A missing database must not turn a 404 into a 500: then the built-in photograph.
  const photo = siteImage(await getStoreSettings().then((s) => s.images).catch(() => undefined), 'notFound')
  return (
    <div className="bg-ivory pt-nav text-ink">
      <div className="container-wide grid min-h-[70svh] items-center gap-10 py-16 lg:grid-cols-[1.2fr_1fr]">
        <div>
          {standalone ? (
            <Link href="/" className="mb-12 inline-block">
              <Wordmark className="text-2xl" />
            </Link>
          ) : null}
          <p className="text-eyebrow text-stone">Error 404</p>
          <h1 className="mt-4 max-w-[14ch] text-display">
            We dropped a <em>stitch</em>.
          </h1>
          <p className="mt-5 max-w-md text-lead text-stone">This page may have moved or never existed. Let us find you something to wear instead.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/shop">Shop everything</ButtonLink>
            <ButtonLink href="/" variant="outline">
              Back home
            </ButtonLink>
          </div>
        </div>
        <div className="relative hidden aspect-[4/5] overflow-hidden bg-parchment lg:block">
          <Image src={photo} alt="" fill priority sizes="40vw" className="object-cover" unoptimized={photo.startsWith('/api/media/')} />
        </div>
      </div>
    </div>
  )
}
