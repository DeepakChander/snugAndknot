import 'server-only'
import { query, tx, type Queryable } from '@/server/db/client'
import { iso, num } from './util'

/** Newer uploads are never called unused: they may belong to a product still being written. */
export const UNUSED_AFTER_DAYS = 7

/**
 * Tables that do not count as using a file: the files themselves, the log of admin emails (which names
 * every upload ever made), and the sign-in and rate-limit records. Every other table counts, one added
 * later included, so a new place to put a picture keeps its files safe without touching this list.
 */
const NOT_A_USE = ['media', 'media_parts', 'notifications', 'rate_limits', 'login_codes']

/** Ids of every uploaded file named anywhere in the shop: products, drafts, settings, reviews, past orders… */
async function usedIds(q: Queryable): Promise<Set<string>> {
  const tables = await q.query<{ name: string }>(
    `SELECT quote_ident(tablename) AS name FROM pg_tables WHERE schemaname = current_schema() AND NOT (tablename = ANY($1))`,
    [NOT_A_USE]
  )
  const used = new Set<string>()
  for (const { name } of tables) {
    const rows = await q.query<{ id: string }>(`SELECT DISTINCT m[1] AS id FROM ${name} t, regexp_matches(to_json(t)::text, '((?:img|vid)_[a-f0-9]{20})', 'g') AS m`)
    for (const r of rows) used.add(r.id)
  }
  return used
}

async function unused(q: Queryable) {
  const used = await usedIds(q)
  const rows = await q.query(
    `SELECT id, filename, mime, size, created_at FROM media
      WHERE ready AND created_at < now() - make_interval(days => $1) ORDER BY created_at DESC`,
    [UNUSED_AFTER_DAYS]
  )
  return rows
    .filter((r) => !used.has(r.id as string))
    .map((r) => ({ id: r.id as string, url: `/api/media/${r.id}`, filename: r.filename as string, mime: r.mime as string, size: Math.trunc(num(r.size)), createdAt: iso(r.created_at) }))
}

export const listUnusedMedia = () => unused({ query, exec: async () => {} })

/** Deletes those of `ids` that are still unused now, whatever was true when the list was shown. */
export async function deleteUnusedMedia(ids: string[]): Promise<{ count: number; bytes: number }> {
  return tx(async (q) => {
    const asked = new Set(ids)
    const gone = (await unused(q)).filter((m) => asked.has(m.id))
    if (gone.length) await q.query('DELETE FROM media WHERE id = ANY($1)', [gone.map((m) => m.id)])
    return { count: gone.length, bytes: gone.reduce((sum, m) => sum + m.size, 0) }
  })
}
