import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'
import AboutView from '@/components/content/AboutView'
import { getStoreSettings } from '@/server/catalog'
import { openDepartments } from '@/lib/categories'

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getStoreSettings(), {
    title: 'Our story',
    description: 'The story, manufacturing roots and design philosophy behind Snug & Knot: 20 years of garment making and our own knitting workshop in India. Designed by us, made by us.',
    path: '/about',
  })
}

export default async function AboutPage() {
  const { store } = await getStoreSettings()
  return <AboutView storeName={store.name} departments={openDepartments(store)} />
}
