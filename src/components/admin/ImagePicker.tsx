'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '@/lib/api'
import { useUIStore } from '@/stores/ui-store'
import Overlay, { CloseButton } from '@/components/kit/Overlay'
import { Btn } from './ui'
import { cn } from '@/lib/format'

type MediaItem = { id: string; url: string; filename: string; mime: string; size: number }

const MAX = 4 * 1024 * 1024

/** Upload a file to the media library; returns its URL. */
export async function uploadImage(file: File): Promise<string> {
  if (file.size > MAX) throw new ApiError(413, 'Images must be 4 MB or smaller.')
  const fd = new FormData()
  fd.append('file', file)
  const { url } = await api<{ url: string }>('/api/admin/media', { method: 'POST', body: fd })
  return url
}

/** Grid of already-uploaded images plus the site's own photography. */
export function MediaLibrary({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (url: string) => void }) {
  const [items, setItems] = useState<MediaItem[] | null>(null)
  useEffect(() => {
    if (!open) return
    api<{ media: MediaItem[] }>('/api/admin/media')
      // Videos live in the same library; this picker is for images.
      .then((r) => setItems(r.media.filter((m) => m.mime.startsWith('image/'))))
      .catch(() => setItems([]))
  }, [open])
  const builtIn = [
    '/images/site/hero-rail.jpg',
    '/images/site/women.jpg',
    '/images/site/men.jpg',
    '/images/site/kids.jpg',
    '/images/site/friends.jpg',
    '/images/site/lookbook-fur.jpg',
    '/images/site/lookbook-olive.jpg',
    '/images/site/lookbook-mono.jpg',
    '/images/site/lookbook-milan.jpg',
    '/images/site/lookbook-neon.jpg',
    '/images/site/knit-white.jpg',
    '/images/site/shopping.jpg',
    '/images/site/store.jpg',
    '/images/site/magazine.jpg',
    '/images/site/street-arches.jpg',
    '/images/site/mannequins.jpg',
    '/images/site/seaside.jpg',
    '/images/site/studio.jpg',
    '/images/products/women/ivory-cable-cardigan-1.jpg',
    '/images/products/women/terracotta-textured-cardigan-1.jpg',
    '/images/products/men/navy-tan-colorblock-tee-1.jpg',
    '/images/products/men/black-red-contrast-tee-1.jpg',
    '/images/about/knitting-floor.jpg',
    '/images/about/knitting-machines.jpg',
    '/images/about/knitting-row.jpg',
    '/images/about/knitting-aisle.jpg',
    '/images/about/sewing-room.jpg',
    '/images/workshop/pointelle.jpg',
    '/images/hero/workshop-wide-poster.jpg',
    '/images/Collections-Hero/Winter.png',
    "/images/collection-home/Artisan's.png",
    '/images/Collections-Hero/Essentials.png',
    '/images/Collections-Hero/Coastal.png',
    '/images/lookbook/quiet-luxury-1.png',
    '/images/collection-home/Lived-In.png',
    '/images/blog/wardrobe-essentials.png',
    '/images/lookbook/soft-focus-2.png',
    '/images/collection-home/Material-Intimacy.png',
  ]
  return (
    <Overlay open={open} onClose={onClose} label="Media library" side="center" className="bg-[#f6f2ea] text-ink">
      <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
        <h2 className="font-display text-3xl">Media library</h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="max-h-[70dvh] overflow-y-auto p-6" data-lenis-prevent>
        <p className="mb-3 text-xs font-medium text-stone">Uploaded</p>
        {items === null ? (
          <p className="text-sm text-stone">Loading…</p>
        ) : items.length ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {items.map((m) => (
              <button key={m.id} type="button" onClick={() => (onPick(m.url), onClose())} className="group relative aspect-square overflow-hidden rounded-xl bg-white ring-1 ring-ink/10 hover:ring-2 hover:ring-ink">
                <Image src={m.url} alt={m.filename} fill sizes="160px" className="object-cover" unoptimized />
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone">Nothing uploaded yet.</p>
        )}
        <p className="mb-3 mt-8 text-xs font-medium text-stone">Store photography</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {builtIn.map((src) => (
            <button key={src} type="button" onClick={() => (onPick(src), onClose())} className="relative aspect-square overflow-hidden rounded-xl bg-white ring-1 ring-ink/10 hover:ring-2 hover:ring-ink">
              <Image src={src} alt="" fill sizes="160px" className="object-cover" />
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  )
}

/** Single image field: preview, URL, upload, or pick from the library. */
export function ImageField({ value, onChange, label = 'Image', aspect = 'aspect-[4/5]' }: { value: string; onChange: (url: string) => void; label?: string; aspect?: string }) {
  const file = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [library, setLibrary] = useState(false)
  const addToast = useUIStore((s) => s.addToast)
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-ink/70">{label}</p>
      <div className="flex gap-4">
        <div className={cn('relative w-28 shrink-0 overflow-hidden rounded-xl bg-parchment ring-1 ring-ink/10', aspect)}>
          {value ? <Image src={value} alt="" fill sizes="112px" className="object-cover" unoptimized={value.startsWith('/api/media/')} /> : <span className="absolute inset-0 flex items-center justify-center text-xs text-stone">No image</span>}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="/images/… or https://…" className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-ink/50" />
          <div className="flex flex-wrap gap-2">
            <Btn
              size="sm"
              variant="outline"
              loading={busy}
              onClick={() => file.current?.click()}
            >
              Upload
            </Btn>
            <Btn size="sm" variant="outline" onClick={() => setLibrary(true)}>
              Library
            </Btn>
          </div>
          <input
            ref={file}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              setBusy(true)
              try {
                onChange(await uploadImage(f))
                addToast('Image uploaded.')
              } catch (err) {
                addToast(err instanceof ApiError ? err.message : 'Upload failed.', 'error')
              } finally {
                setBusy(false)
              }
            }}
          />
        </div>
      </div>
      <MediaLibrary open={library} onClose={() => setLibrary(false)} onPick={onChange} />
    </div>
  )
}

/**
 * Several photos (a review's customer photos): thumbnails in order, each with a remove button, then
 * upload one or more at once or pick from the library, up to `max`.
 */
export function PhotosField({ value, onChange, max, label = 'Photos', hint }: { value: string[]; onChange: (urls: string[]) => void; max: number; label?: string; hint?: string }) {
  const file = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [library, setLibrary] = useState(false)
  const addToast = useUIStore((s) => s.addToast)
  const room = max - value.length
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-ink/70">{label}</p>
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={src} className="relative h-28 w-24 overflow-hidden rounded-xl bg-parchment ring-1 ring-ink/10">
            <Image src={src} alt={`Photo ${i + 1}`} fill sizes="96px" className="object-cover" unoptimized={src.startsWith('/api/media/')} />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink/80 text-sm leading-none text-ivory hover:bg-burgundy"
            >
              ×
            </button>
          </div>
        ))}
        {room > 0 ? (
          <div className="flex h-28 flex-col justify-center gap-2">
            <Btn size="sm" variant="outline" loading={busy} onClick={() => file.current?.click()}>
              {value.length ? 'Add more' : 'Upload photos'}
            </Btn>
            <Btn size="sm" variant="ghost" onClick={() => setLibrary(true)}>
              From library
            </Btn>
          </div>
        ) : null}
      </div>
      <p className="mt-1.5 text-xs text-stone">
        {hint ? `${hint} ` : ''}
        {value.length} of {max}. JPG, PNG or WebP, 4 MB each at most.
      </p>
      <input
        ref={file}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="hidden"
        onChange={async (e) => {
          const picked = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (!picked.length) return
          const files = picked.slice(0, room)
          if (picked.length > room) addToast(`Only ${room} more photo${room === 1 ? '' : 's'} fit${room === 1 ? 's' : ''}: the first ${room} were added.`, 'error')
          setBusy(true)
          const added: string[] = []
          try {
            for (const f of files) added.push(await uploadImage(f))
            addToast(added.length === 1 ? 'Photo uploaded.' : `${added.length} photos uploaded.`)
          } catch (err) {
            addToast(err instanceof ApiError ? err.message : 'Upload failed.', 'error')
          } finally {
            if (added.length) onChange([...value, ...added].slice(0, max))
            setBusy(false)
          }
        }}
      />
      <MediaLibrary open={library} onClose={() => setLibrary(false)} onPick={(url) => !value.includes(url) && value.length < max && onChange([...value, url])} />
    </div>
  )
}
