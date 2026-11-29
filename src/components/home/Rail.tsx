'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from '@/components/kit/icons'
import { cn } from '@/lib/format'

/**
 * A row that scrolls sideways: swiped on a phone, with a previous / next button on a computer
 * while there is more to see that way. It runs from edge to edge on a phone (so the next card
 * peeks in) and sits inside the page margins from `md` up.
 */
export default function Rail({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const start = el.scrollLeft <= 4
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
    setEdges((s) => (s.start === start && s.end === end ? s : { start, end }))
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    el.addEventListener('scroll', measure, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [measure])

  const page = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' })
  }

  const button = 'grid h-10 w-10 place-items-center border border-ink/15 bg-ivory text-ink transition-colors hover:border-ink disabled:pointer-events-none disabled:opacity-30'

  return (
    <div className={cn('relative', className)}>
      <ul
        ref={ref}
        aria-label={label}
        className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto px-gutter md:mx-0 md:scroll-px-0 md:gap-4 md:px-0"
      >
        {children}
      </ul>
      {edges.start && edges.end ? null : (
        <div className="mt-5 hidden justify-end gap-2 md:flex">
          <button type="button" className={button} onClick={() => page(-1)} disabled={edges.start} aria-label="Scroll back">
            <ArrowLeft size={16} />
          </button>
          <button type="button" className={button} onClick={() => page(1)} disabled={edges.end} aria-label="Scroll forward">
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
