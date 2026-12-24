'use client'

import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null

/** One clock for the whole page, running only while something shows a countdown. */
function subscribe(l: () => void) {
  listeners.add(l)
  timer ??= setInterval(() => listeners.forEach((x) => x()), 1000)
  return () => {
    listeners.delete(l)
    if (!listeners.size && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}
const idle = () => () => {}

/** The time in whole seconds, ticking each second while `on`. Null on the server and the first client render. */
export function useNow(on = true): number | null {
  return useSyncExternalStore<number | null>(
    on ? subscribe : idle,
    () => (on ? Math.floor(Date.now() / 1000) : null),
    () => null
  )
}
