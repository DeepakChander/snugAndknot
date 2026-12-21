import { MediaAdmin } from '@/components/admin/CatalogAdmin'
import { mediaLibrary } from '@/server/media-library'
import { requireAdminPage } from '@/server/guards'

export const metadata = { title: 'Media' }

export default async function AdminMedia() {
  await requireAdminPage()
  return <MediaAdmin media={await mediaLibrary()} />
}
