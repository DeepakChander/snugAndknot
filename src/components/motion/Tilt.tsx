'use client'

import { useRef, type ReactNode } from 'react'
import { cn } from '@/lib/format'

/**
 * A light 3D tilt: the card leans a few degrees towards a mouse pointer and settles back when it
 * leaves. Mouse only (a finger or a keyboard never moves it), and nothing at all for people who ask
 * for reduced motion. Writes the transform straight to the element, so React does not re-render.
 */
export default function Tilt({ children, className, max = 4 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null)

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `perspective(1100px) rotateY(${(x * max * 2).toFixed(2)}deg) rotateX(${(-y * max * 2).toFixed(2)}deg) translateZ(0)`
  }
  const leave = () => {
    if (ref.current) ref.current.style.transform = ''
  }

  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={cn('transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] will-change-transform', className)}>
      {children}
    </div>
  )
}
