import 'server-only'
import places from './data/india-pincodes.json'
import { INDIA_STATES } from '@/lib/india'

/** Every PIN code in India and where it is (see data/NOTICE.md). Read once per server, on the first lookup. */
let index: Map<string, string> | null = null

export function findPin(pin: string): { state: string; stateName: string; district: string } | null {
  if (!index) {
    index = new Map()
    for (const [place, pins] of Object.entries(places)) for (const p of pins.split(' ')) index.set(p, place)
  }
  const place = index.get(pin)
  if (!place) return null
  const [state, district] = place.split('|')
  return { state, stateName: INDIA_STATES[state] ?? state, district }
}
