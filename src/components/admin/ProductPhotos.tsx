'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { useUIStore } from '@/stores/ui-store'
import { ApiError } from '@/lib/api'
import { cn } from '@/lib/format'
import { Btn, Card, confirmAction } from './ui'
import { MediaLibrary, uploadImage } from './ImagePicker'

/** A colour while editing. `key` stays the same when the colour is renamed, so its photos follow it. */
export type DraftColor = { key: string; name: string; hex: string }
/** A photo while editing. `colorKey`: the colour it shows; '' for every colour. */
export type DraftImage = { src: string; alt: string; width?: number; height?: number; colorKey: string }

/** The most photos one product can have (validation allows the same). */
export const MAX_PHOTOS = 40
const IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/avif,image/gif'

let keySeq = 0
/** A key for a colour added while editing (only ever made in the browser). */
const newColorKey = () => `new-${Date.now().toString(36)}${(keySeq++).toString(36)}`

/** One colour's sizes, to say what is for sale in it. */
export type ColorStock = { sizes: string[]; stock: number }

/**
 * Photos and colours together, so it is obvious which photo is which colour: each colour is a box
 * holding its own photos, with its own upload button, and photos dropped or uploaded into a box
 * belong to that colour. The first box holds the photos shown for every colour (all of them when the
 * piece comes in one colour). On the product page, choosing a colour shows its photos.
 */
export default function ProductPhotos({
  title,
  images,
  colors,
  error,
  colorError,
  stockFor,
  onImages,
  onColors,
  onRename,
  onRemoveColor,
  onAddSizes,
}: {
  title: string
  images: DraftImage[]
  colors: DraftColor[]
  error?: string
  colorError?: string
  /** The sizes and stock for sale in a colour (by name). */
  stockFor: (name: string) => ColorStock
  onImages: (images: DraftImage[]) => void
  onColors: (colors: DraftColor[]) => void
  /** A colour's name changed: its variants follow. */
  onRename: (from: string, to: string) => void
  /** A colour was removed: its variants go too. */
  onRemoveColor: (name: string) => void
  /** Add the usual sizes for a colour that has none yet. */
  onAddSizes: (name: string) => void
}) {
  const addToast = useUIStore((s) => s.addToast)
  const [busy, setBusy] = useState<string | null>(null)
  const [libraryFor, setLibraryFor] = useState<string | null>(null)
  const [dropOn, setDropOn] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const uploadTo = useRef('')
  // Each colour's last non-empty name, so its sizes follow a rename even through an empty field.
  const lastName = useRef<Record<string, string>>({})
  const room = MAX_PHOTOS - images.length

  const colorName = (key: string) => colors.find((c) => c.key === key)?.name.trim() || 'this colour'
  /** The box a photo sits in: its colour's, or the first box when it has none (or one that is gone). */
  const boxOf = (img: DraftImage) => (colors.some((c) => c.key === img.colorKey) ? img.colorKey : '')

  async function upload(files: File[], colorKey: string) {
    const list = files.filter((f) => f.type.startsWith('image/'))
    if (!list.length) return addToast('Choose photos: JPEG, PNG, WebP, AVIF or GIF.', 'error')
    if (list.length > room) addToast(`A product holds at most ${MAX_PHOTOS} photos; only the first ${Math.max(room, 0)} are added.`, 'error')
    setBusy(colorKey)
    const added: DraftImage[] = []
    for (const f of list.slice(0, Math.max(room, 0))) {
      try {
        added.push({ src: await uploadImage(f), alt: colorKey ? `${title} in ${colorName(colorKey)}` : title, colorKey })
      } catch (err) {
        addToast(`${f.name}: ${err instanceof ApiError ? err.message : 'upload failed'}`, 'error')
      }
    }
    setBusy(null)
    if (added.length) {
      onImages([...images, ...added])
      addToast(`${added.length} photo${added.length === 1 ? '' : 's'} added${colorKey ? ` to ${colorName(colorKey)}` : ''}. Save to put ${added.length === 1 ? 'it' : 'them'} live.`)
    }
  }

  const pick = (colorKey: string) => {
    uploadTo.current = colorKey
    file.current?.click()
  }

  /** Moves photo `i` one place earlier or later among the photos in the same box. */
  function move(i: number, dir: -1 | 1) {
    const same = images.map((img, j) => (boxOf(img) === boxOf(images[i]) ? j : -1)).filter((j) => j >= 0)
    const at = same.indexOf(i)
    const j = same[at + dir]
    if (j === undefined) return
    const next = [...images]
    ;[next[i], next[j]] = [next[j], next[i]]
    onImages(next)
  }

  const update = (i: number, patch: Partial<DraftImage>) => onImages(images.map((img, j) => (j === i ? { ...img, ...patch } : img)))

  function makeMain(i: number) {
    const next = [...images]
    const [img] = next.splice(i, 1)
    onImages([img, ...next])
  }

  function box(colorKey: string, color?: DraftColor) {
    const own = images.map((img, i) => ({ img, i })).filter(({ img }) => boxOf(img) === colorKey)
    const name = color?.name.trim() ?? ''
    const duplicate = !!name && colors.filter((c) => c.name.trim().toLowerCase() === name.toLowerCase()).length > 1
    const stock = name ? stockFor(name) : null
    return (
      <section
        key={colorKey || 'all'}
        aria-label={color ? `Colour ${name || 'without a name'}` : 'Photos for every colour'}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes('Files')) return
          e.preventDefault()
          setDropOn(colorKey)
        }}
        onDragLeave={() => setDropOn(null)}
        onDrop={(e) => {
          e.preventDefault()
          setDropOn(null)
          upload(Array.from(e.dataTransfer.files), colorKey)
        }}
        className={cn('rounded-2xl border bg-white p-4 transition-colors', dropOn === colorKey ? 'border-burgundy bg-burgundy/5' : 'border-ink/10')}
      >
        <header className="mb-3 flex flex-wrap items-center gap-3">
          {color ? (
            <>
              <input
                type="color"
                value={color.hex}
                onChange={(e) => onColors(colors.map((c) => (c.key === color.key ? { ...c, hex: e.target.value } : c)))}
                className="h-11 w-11 shrink-0 cursor-pointer rounded-full border border-ink/15 bg-white p-1 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch-wrapper]:p-0"
                aria-label={`Swatch for ${name || 'this colour'}`}
                title="Choose the swatch colour shoppers see"
              />
              <div className="min-w-0 flex-1">
                <input
                  value={color.name}
                  autoFocus={!color.name}
                  onChange={(e) => {
                    const to = e.target.value
                    const from = lastName.current[color.key] ?? color.name.trim()
                    if (to.trim()) {
                      if (from && from !== to.trim()) onRename(from, to.trim())
                      lastName.current[color.key] = to.trim()
                    } else if (from) lastName.current[color.key] = from
                    onColors(colors.map((c) => (c.key === color.key ? { ...c, name: to } : c)))
                  }}
                  placeholder="Colour name, e.g. Ivory"
                  aria-label="Colour name"
                  className={cn('h-11 w-full rounded-xl border bg-white px-3 text-base font-medium outline-none focus:border-ink/50', !name || duplicate ? 'border-error/50' : 'border-ink/15')}
                />
                {!name ? <p className="mt-1 text-xs text-error">Give the colour a name, e.g. Ivory.</p> : duplicate ? <p className="mt-1 text-xs text-error">Two colours have this name. Give each its own.</p> : null}
              </div>
              <Btn
                size="sm"
                variant="ghost"
                className="text-error"
                onClick={() => {
                  const sizes = name ? stockFor(name).sizes.length : 0
                  const msg = [`Remove the colour ${name || 'without a name'}?`, own.length === 1 ? 'Its photo moves to “Photos for every colour”.' : own.length ? `Its ${own.length} photos move to “Photos for every colour”.` : '', sizes === 1 ? 'Its size in Variants & stock is removed.' : sizes ? `Its ${sizes} sizes in Variants & stock are removed.` : '', 'Nothing changes on the store until you save.']
                  if (!confirmAction(msg.filter(Boolean).join(' '))) return
                  onImages(images.map((img) => (img.colorKey === colorKey ? { ...img, colorKey: '' } : img)))
                  onColors(colors.filter((c) => c.key !== colorKey))
                  const gone = name || lastName.current[colorKey]
                  if (gone) onRemoveColor(gone)
                }}
              >
                Remove colour
              </Btn>
            </>
          ) : (
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">{colors.length ? 'Photos for every colour' : 'Photos'}</h3>
              <p className="text-xs text-stone">{colors.length ? 'Shown whichever colour the shopper chooses, after that colour’s own photos. Leave empty if every photo belongs to a colour.' : 'The first photo is the main one, used on product cards. Drag photos here or upload them.'}</p>
            </div>
          )}
        </header>

        {own.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {own.map(({ img, i }, n) => (
              <li key={`${i}-${img.src}`} className="flex flex-col overflow-hidden rounded-xl border border-ink/10 bg-ivory/40">
                <div className="relative aspect-[3/4] bg-parchment">
                  {img.src ? <Image src={img.src} alt="" fill sizes="160px" className="object-cover" unoptimized={img.src.startsWith('/api/media/')} /> : <span className="absolute inset-0 flex items-center justify-center p-2 text-center text-[11px] text-stone">Paste the photo link below</span>}
                  {i === 0 ? <span className="absolute left-1.5 top-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] text-ivory">Main photo</span> : null}
                  <button type="button" onClick={() => onImages(images.filter((_, j) => j !== i))} aria-label="Remove this photo" title="Remove this photo" className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-sm text-error shadow hover:bg-white">
                    ✕
                  </button>
                </div>
                <div className="space-y-1.5 p-2">
                  {!img.src || !(img.src.startsWith('/api/media/') || img.src.startsWith('/images/')) ? (
                    <input value={img.src} onChange={(e) => update(i, { src: e.target.value })} placeholder="Photo link (https://…)" aria-label="Photo link" className="w-full rounded-lg border border-ink/15 bg-white px-2 py-1 font-mono text-[10px] outline-none focus:border-ink/50" />
                  ) : null}
                  {colors.length ? (
                    <select value={boxOf(img)} onChange={(e) => update(i, { colorKey: e.target.value })} aria-label="Which colour this photo shows" title="Which colour this photo shows" className="h-8 w-full rounded-lg border border-ink/15 bg-white px-1.5 text-xs outline-none focus:border-ink/50">
                      <option value="">Every colour</option>
                      {colors.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.name.trim() || 'Colour without a name'}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <div className="flex items-center gap-0.5">
                    <Btn size="sm" variant="ghost" className="h-7 px-2" onClick={() => move(i, -1)} disabled={n === 0} aria-label="Move this photo earlier">
                      ←
                    </Btn>
                    <Btn size="sm" variant="ghost" className="h-7 px-2" onClick={() => move(i, 1)} disabled={n === own.length - 1} aria-label="Move this photo later">
                      →
                    </Btn>
                    {i !== 0 ? (
                      <Btn size="sm" variant="ghost" className="ml-auto h-7 px-2 text-[11px]" onClick={() => makeMain(i)} title="Use this photo on product cards">
                        Make main
                      </Btn>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <button
            type="button"
            onClick={() => pick(colorKey)}
            disabled={room <= 0 || busy !== null}
            className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink/15 px-4 py-8 text-center text-sm text-stone hover:border-ink/40 hover:text-ink disabled:opacity-50"
          >
            <span className="text-2xl leading-none" aria-hidden>
              +
            </span>
            {color ? `Upload photos of ${name || 'this colour'}` : 'Upload photos'}
            <span className="text-xs">or drag them here · JPEG, PNG, WebP up to 4 MB each</span>
          </button>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn size="sm" variant="outline" loading={busy === colorKey} disabled={room <= 0 || (busy !== null && busy !== colorKey)} onClick={() => pick(colorKey)}>
            {color ? `Upload photos of ${name || 'this colour'}` : 'Upload photos'}
          </Btn>
          <Btn size="sm" variant="outline" disabled={room <= 0} onClick={() => setLibraryFor(colorKey)}>
            Choose uploaded photo
          </Btn>
          <Btn size="sm" variant="ghost" disabled={room <= 0} onClick={() => onImages([...images, { src: '', alt: title, colorKey }])}>
            Add photo link
          </Btn>
          {stock ? (
            <span className="ml-auto text-xs text-stone">
              {stock.sizes.length ? (
                <>
                  Sizes {stock.sizes.join(', ')} · {stock.stock} in stock
                </>
              ) : (
                <>
                  No sizes yet.{' '}
                  <button type="button" onClick={() => onAddSizes(name)} className="font-medium text-ink underline underline-offset-2">
                    Add sizes for {name}
                  </button>
                </>
              )}
            </span>
          ) : null}
        </div>
      </section>
    )
  }

  return (
    <Card title={`Photos & colours (${images.length} photo${images.length === 1 ? '' : 's'}${colors.length ? `, ${colors.length} colour${colors.length === 1 ? '' : 's'}` : ''})`}>
      <ol className="mb-4 list-decimal space-y-0.5 pl-5 text-xs text-stone">
        <li>One colour? Upload its photos in the box below. No need to add a colour.</li>
        <li>More than one colour? Press “Add a colour” for each, name it, and upload that colour’s photos inside its own box.</li>
        <li>On the store, choosing a colour shows that colour’s photos. Then save.</li>
      </ol>
      <input
        ref={file}
        type="file"
        multiple
        accept={IMAGE_TYPES}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          upload(files, uploadTo.current)
        }}
      />
      <div className="space-y-4">
        {box('')}
        {colors.map((c) => box(c.key, c))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Btn variant="outline" disabled={colors.length >= 20} onClick={() => onColors([...colors, { key: newColorKey(), name: '', hex: '#c9a35c' }])}>
          + Add a colour
        </Btn>
        <span className="text-xs text-stone">{room > 0 ? `Room for ${room} more photo${room === 1 ? '' : 's'}.` : `A product holds at most ${MAX_PHOTOS} photos.`}</span>
      </div>
      {error ? <p className="mt-2 text-xs text-error">{error}</p> : null}
      {colorError ? <p className="mt-2 text-xs text-error">{colorError}</p> : null}
      <MediaLibrary
        open={libraryFor !== null}
        onClose={() => setLibraryFor(null)}
        onPick={(url) => {
          const colorKey = libraryFor ?? ''
          onImages([...images, { src: url, alt: colorKey ? `${title} in ${colorName(colorKey)}` : title, colorKey }])
        }}
      />
    </Card>
  )
}
