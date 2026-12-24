/** Time left until `endsAt` in whole seconds, split up; null when it is over or not a date. */
export function timeLeft(endsAt: string | undefined, nowSeconds: number): { days: number; hours: number; minutes: number; seconds: number } | null {
  const end = Date.parse(endsAt ?? '')
  if (Number.isNaN(end)) return null
  const left = Math.floor(end / 1000) - nowSeconds
  if (left <= 0) return null
  return { days: Math.floor(left / 86400), hours: Math.floor((left % 86400) / 3600), minutes: Math.floor((left % 3600) / 60), seconds: left % 60 }
}

export const two = (n: number) => String(n).padStart(2, '0')
