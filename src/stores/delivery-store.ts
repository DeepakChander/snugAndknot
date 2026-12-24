'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api, ApiError } from '@/lib/api'
import { cleanPin } from '@/lib/delivery'
import type { DeliveryEstimate } from '@/types/commerce'

interface DeliveryStore {
  /** The shopper's PIN code, remembered in this browser only. */
  pin: string
  estimate: DeliveryEstimate | null
  /** When the estimate was fetched: an old one is asked for again, as the dates move on. */
  at: number
  busy: boolean
  error: string
  dialog: boolean
  setDialog: (open: boolean) => void
  check: (typed: string) => Promise<boolean>
  /** Fetches the dates for the remembered PIN code. Many cards call this; one request is made. */
  refresh: () => void
  clear: () => void
}

const FRESH_MS = 30 * 60_000

export const useDeliveryStore = create<DeliveryStore>()(
  persist(
    (set, get) => ({
      pin: '',
      estimate: null,
      at: 0,
      busy: false,
      error: '',
      dialog: false,

      setDialog: (dialog) => set({ dialog, error: '' }),

      check: async (typed) => {
        const pin = cleanPin(typed)
        if (!pin) {
          set({ error: 'Enter a 6-digit PIN code.' })
          return false
        }
        set({ busy: true, error: '' })
        try {
          const { estimate } = await api<{ estimate: DeliveryEstimate }>('/api/delivery', { body: { pin } })
          set({ pin, estimate, at: Date.now(), busy: false })
          return true
        } catch (err) {
          set({ busy: false, error: err instanceof ApiError ? err.message : 'Please try again.' })
          return false
        }
      },

      refresh: () => {
        const { pin, estimate, at, busy, check } = get()
        if (!pin || busy || (estimate && Date.now() - at < FRESH_MS)) return
        void check(pin).then((ok) => {
          // The remembered PIN code no longer works: start again quietly, without an error nobody asked for.
          if (!ok) set({ pin: '', estimate: null, error: '' })
        })
      },

      clear: () => set({ pin: '', estimate: null, error: '' }),
    }),
    { name: 'snug-knot-delivery', partialize: ({ pin }) => ({ pin }) }
  )
)
