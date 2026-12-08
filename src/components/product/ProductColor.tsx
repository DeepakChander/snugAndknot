'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

type Value = { color: string | null; setColor: (c: string | null) => void; colors: string[] }

const Ctx = createContext<Value | null>(null)

/**
 * The colour chosen on the product page, shared by the photos and the buy panel: choosing a colour
 * shows that colour's photos. `colors`: the colours the piece is sold in, first chosen at the start.
 */
export function ProductColorProvider({ colors, children }: { colors: string[]; children: ReactNode }) {
  const [color, setColor] = useState<string | null>(colors[0] ?? null)
  return <Ctx.Provider value={{ color, setColor, colors }}>{children}</Ctx.Provider>
}

export function useProductColor(): Value | null {
  return useContext(Ctx)
}
