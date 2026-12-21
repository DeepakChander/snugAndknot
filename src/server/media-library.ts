import 'server-only'
import { cloudinaryConfig, listUploads, type LibraryItem } from './cloudinary'
import { listMedia } from './repo/misc'

/**
 * Everything in Admin → Media: uploads on Cloudinary (when it is set up) and those still in the
 * shop database, newest first. If Cloudinary cannot be reached, the database's files still show.
 */
export async function mediaLibrary(): Promise<LibraryItem[]> {
  const own = await listMedia()
  const cfg = cloudinaryConfig()
  if (!cfg) return own
  let cloud: LibraryItem[] = []
  try {
    cloud = await listUploads(cfg)
  } catch (err) {
    console.error('[media] Could not list the uploads on Cloudinary; showing those in the shop database only.', err)
  }
  return [...cloud, ...own].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}
