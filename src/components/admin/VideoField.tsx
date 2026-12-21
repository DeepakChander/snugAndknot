'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api, ApiError } from '@/lib/api'
import { detectVideo } from '@/lib/video'
import { useUIStore } from '@/stores/ui-store'
import Overlay, { CloseButton } from '@/components/kit/Overlay'
import { Btn, Input } from './ui'
import { formatDate } from '@/lib/format'

const MAX_MB = 50
const TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
/** Parts sent at the same time. */
const PARALLEL = 3

type MediaItem = { id: string; url: string; filename: string; mime: string; size: number; createdAt: string }

async function sendPart(id: string, seq: number, blob: Blob) {
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await fetch(`/api/admin/media/videos/${id}?part=${seq}`, { method: 'PUT', body: blob, headers: { 'Content-Type': 'application/octet-stream' }, credentials: 'same-origin' })
    } catch {
      if (attempt < 2) continue
      throw new ApiError(0, 'The upload lost its connection. Check your internet and try again.')
    }
    if (res.ok) return
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    // A server hiccup is worth another try; a refusal (wrong type, too large) is not.
    if (res.status >= 500 && attempt < 2) continue
    throw new ApiError(res.status, data.error ?? `Upload failed (${res.status})`)
  }
}

type Started = { id: string; parts: number; partBytes: number } | { cloudinary: { uploadUrl: string; fields: Record<string, string> } }

/** Sends the whole file straight to Cloudinary with the shop's one-time signature; returns its https address. */
function uploadToCloudinary(file: File, target: { uploadUrl: string; fields: Record<string, string> }, onProgress?: (percent: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    for (const [k, v] of Object.entries(target.fields)) form.append(k, v)
    form.append('file', file)
    // XMLHttpRequest rather than fetch: it reports upload progress.
    const xhr = new XMLHttpRequest()
    xhr.open('POST', target.uploadUrl)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.min(99, Math.round((e.loaded / e.total) * 100)))
    }
    xhr.onerror = () => reject(new ApiError(0, 'The upload lost its connection. Check your internet and try again.'))
    xhr.onload = () => {
      let body: { secure_url?: unknown; error?: { message?: unknown } } = {}
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        // Handled below as a failed upload.
      }
      if (xhr.status >= 200 && xhr.status < 300 && typeof body.secure_url === 'string') {
        onProgress?.(100)
        resolve(body.secure_url)
      } else {
        reject(new ApiError(xhr.status, typeof body.error?.message === 'string' ? `Cloudinary: ${body.error.message}` : `Upload failed (${xhr.status})`))
      }
    }
    onProgress?.(0)
    xhr.send(form)
  })
}

/**
 * Uploads a video from the computer and returns its address: on Cloudinary (https://res.cloudinary.com/…)
 * when the shop is set up for it, else in the shop's own storage (/api/media/vid_…), where it goes up in
 * parts of a few MB each so large files get past the host's per-request limit. `onProgress` gets 0–100.
 */
export async function uploadVideo(file: File, onProgress?: (percent: number) => void): Promise<string> {
  if (!TYPES.includes(file.type)) throw new ApiError(415, 'Upload an MP4, WebM or MOV video.')
  if (file.size > MAX_MB * 1024 * 1024) throw new ApiError(413, `Videos must be ${MAX_MB} MB or smaller. Export a shorter or smaller version and try again.`)
  const started = await api<Started>('/api/admin/media/videos', { body: { filename: file.name, type: file.type, size: file.size } })
  if ('cloudinary' in started) return uploadToCloudinary(file, started.cloudinary, onProgress)
  const { id, parts, partBytes } = started
  let next = 0
  let done = 0
  onProgress?.(0)
  const worker = async () => {
    while (next < parts) {
      const seq = next++
      await sendPart(id, seq, file.slice(seq * partBytes, (seq + 1) * partBytes))
      onProgress?.(Math.round((++done / parts) * 100))
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, parts) }, worker))
  const { url } = await api<{ url: string }>(`/api/admin/media/videos/${id}`, { method: 'POST' })
  return url
}

/** The videos already uploaded, to use one again. */
function VideoLibrary({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (url: string) => void }) {
  const [items, setItems] = useState<MediaItem[] | null>(null)
  useEffect(() => {
    if (!open) return
    api<{ media: MediaItem[] }>('/api/admin/media')
      .then((r) => setItems(r.media.filter((m) => m.mime.startsWith('video/'))))
      .catch(() => setItems([]))
  }, [open])
  return (
    <Overlay open={open} onClose={onClose} label="Uploaded videos" side="center" className="bg-[#f6f2ea] text-ink">
      <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
        <h2 className="font-display text-3xl">Uploaded videos</h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="max-h-[70dvh] overflow-y-auto p-6" data-lenis-prevent>
        {items === null ? (
          <p className="text-sm text-stone">Loading…</p>
        ) : items.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {items.map((m) => (
              <button key={m.id} type="button" onClick={() => (onPick(m.url), onClose())} className="overflow-hidden rounded-xl bg-white text-left ring-1 ring-ink/10 hover:ring-2 hover:ring-ink">
                <video src={`${m.url}#t=0.1`} muted playsInline preload="metadata" className="aspect-[9/16] w-full bg-parchment object-cover" />
                <span className="block truncate px-2 pt-1.5 text-xs" title={m.filename}>
                  {m.filename}
                </span>
                <span className="block px-2 pb-2 text-[11px] text-stone">
                  {(m.size / 1024 / 1024).toFixed(1)} MB · {formatDate(m.createdAt)}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone">No videos uploaded yet. Use “Upload from computer”.</p>
        )}
      </div>
    </Overlay>
  )
}

/**
 * One video: a link, or a file uploaded from the computer (which plays on its own, muted, on the
 * site). Shows a small preview, what kind of video it is, upload progress, and lets the admin pick
 * a video uploaded before. `children`: extra buttons beside these (reorder, remove).
 */
export function VideoField({
  label,
  value,
  onChange,
  error,
  placeholder = 'https://… .mp4, YouTube or Instagram link',
  preview = true,
  inputClassName,
  children,
}: {
  label: string
  value: string
  onChange: (url: string) => void
  error?: string
  placeholder?: string
  /** False when the page shows its own, larger preview. */
  preview?: boolean
  inputClassName?: string
  children?: ReactNode
}) {
  const file = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [library, setLibrary] = useState(false)
  const addToast = useUIStore((s) => s.addToast)
  const source = value.trim() ? detectVideo(value) : null
  const uploaded = value.trim().startsWith('/api/media/vid_')
  const hint =
    progress !== null
      ? `Uploading… ${progress}%`
      : source?.kind === 'file'
        ? uploaded
          ? 'Uploaded video: plays on its own, muted, on a loop.'
          : 'Video file: plays on its own, muted, on a loop.'
        : source?.kind === 'youtube'
          ? 'YouTube: plays on its own, muted.'
          : source?.kind === 'instagram'
            ? 'Instagram: plays only when tapped. Upload the video file to have it play on its own.'
            : 'Upload a video from your computer (MP4, WebM or MOV, up to 50 MB), or paste a link.'
  return (
    <div className="flex gap-3">
      {preview ? (
        <div className="relative aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-lg bg-parchment ring-1 ring-ink/10 sm:w-20">
          {source?.kind === 'file' ? (
            <video key={source.src} src={source.src} muted loop autoPlay playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center p-1 text-center text-[10px] leading-tight text-stone">{source?.kind === 'youtube' ? 'YouTube' : source?.kind === 'instagram' ? 'Instagram' : 'No video'}</span>
          )}
        </div>
      ) : null}
      <div className="min-w-0 flex-1 space-y-2">
        <Input label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClassName} error={error ?? (value.trim() && !source ? 'Not a video link we can play' : undefined)} hint={hint} />
        <div className="flex flex-wrap items-center gap-2">
          <Btn size="sm" variant="outline" loading={progress !== null} onClick={() => file.current?.click()}>
            Upload from computer
          </Btn>
          <Btn size="sm" variant="outline" disabled={progress !== null} onClick={() => setLibrary(true)}>
            Uploaded videos
          </Btn>
          {value ? (
            <Btn size="sm" variant="ghost" disabled={progress !== null} onClick={() => onChange('')}>
              Clear
            </Btn>
          ) : null}
          {children}
        </div>
        {progress !== null ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
            <div className="h-full bg-ink transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        ) : null}
        <input
          ref={file}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            setProgress(0)
            try {
              onChange(await uploadVideo(f, setProgress))
              addToast('Video uploaded. Save to put it live.')
            } catch (err) {
              addToast(err instanceof ApiError ? err.message : 'Upload failed.', 'error')
            } finally {
              setProgress(null)
            }
          }}
        />
      </div>
      <VideoLibrary open={library} onClose={() => setLibrary(false)} onPick={onChange} />
    </div>
  )
}
