import type { Metadata } from 'next'
import AdminLogin from '@/components/admin/AdminLogin'
import { adminSetupProblems } from '@/server/auth'
import { getSettings } from '@/server/repo/settings'
import { siteImage } from '@/lib/site-images'

export const metadata: Metadata = { title: 'Admin sign in', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams
  const image = siteImage(await getSettings().then((s) => s.images).catch(() => undefined), 'adminLogin')
  return <AdminLogin problems={adminSetupProblems()} denied={denied === '1'} image={image} />
}
