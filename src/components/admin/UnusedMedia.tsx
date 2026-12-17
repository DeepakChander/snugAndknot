'use client'

import Image from 'next/image'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUIStore } from '@/stores/ui-store'
import { api, ApiError } from '@/lib/api'
import { cn, formatDate } from '@/lib/format'
import { Btn, Card, confirmAction } from './ui'

type Item = { id: string; url: string; filename: string; mime: string; size: number; createdAt: string }

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** Finds uploads nothing on the site uses any more, and deletes the ticked ones once confirmed. */
export default function UnusedMedia() {
  const router = useRouter()
  const addToast = useUIStore((s) => s.addToast)
  const [items, setItems] = useState<Item[] | null>(null)
  const [keep, setKeep] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const chosen = (items ?? []).filter((m) => !keep.has(m.id))
  const size = chosen.reduce((sum, m) => sum + m.size, 0)

  async function find() {
    setBusy(true)
    try {
      setItems((await api<{ media: Item[] }>('/api/admin/media/unused')).media)
      setKeep(new Set())
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Could not check the files. Please try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!confirmAction(`Delete ${chosen.length} file${chosen.length === 1 ? '' : 's'} (${mb(size)}) for good? This cannot be undone.`)) return
    setBusy(true)
    try {
      const res = await api<{ count: number; bytes: number; kept: number }>('/api/admin/media/unused', { method: 'DELETE', body: { ids: chosen.map((m) => m.id) } })
      addToast(`${res.count} file${res.count === 1 ? '' : 's'} deleted, ${mb(res.bytes)} freed.${res.kept ? ` ${res.kept} kept: now in use.` : ''}`)
      setItems(null)
      router.refresh()
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Could not delete the files. Please try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card
      className="mb-6"
      title="Free up space"
      actions={
        <Btn size="sm" variant="outline" loading={busy && !items} onClick={find}>
          Find unused files
        </Btn>
      }
    >
      <p className="text-sm text-stone">
        Finds photos and videos that no product, page, review, setting or past order uses any more. Files from the last 7 days are never listed. Nothing is deleted until you confirm.
      </p>
      {items && !items.length ? <p className="mt-4 text-sm">No unused files. Everything older than 7 days is in use.</p> : null}
      {items?.length ? (
        <>
          <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
            {items.map((m) => {
              const on = !keep.has(m.id)
              return (
                <li key={m.id}>
                  <label className={cn('block cursor-pointer overflow-hidden rounded-xl border bg-white', on ? 'border-error' : 'border-ink/10 opacity-60')}>
                    <span className="relative block aspect-square bg-parchment">
                      {m.mime.startsWith('video/') ? (
                        <video src={`${m.url}#t=0.1`} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        <Image src={m.url} alt="" fill sizes="160px" className="object-cover" />
                      )}
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() =>
                          setKeep((k) => {
                            const next = new Set(k)
                            if (!next.delete(m.id)) next.add(m.id)
                            return next
                          })
                        }
                        aria-label={`Delete ${m.filename}`}
                        className="absolute left-2 top-2 h-4 w-4 accent-burgundy"
                      />
                    </span>
                    <span className="block truncate px-2 pt-1.5 text-[11px]" title={m.filename}>
                      {m.filename}
                    </span>
                    <span className="block px-2 pb-1.5 text-[11px] text-stone">
                      {mb(m.size)} · {formatDate(m.createdAt)}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Btn variant="danger" loading={busy} disabled={!chosen.length} onClick={remove}>
              Delete {chosen.length} file{chosen.length === 1 ? '' : 's'} ({mb(size)})
            </Btn>
            <p className="text-xs text-stone">Untick anything you want to keep.</p>
          </div>
        </>
      ) : null}
    </Card>
  )
}
