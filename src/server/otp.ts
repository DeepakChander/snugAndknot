import 'server-only'
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { query } from '@/server/db/client'
import { newId } from '@/server/repo/util'
import { sessionSecret } from '@/server/session-token'
import { mailConfig } from '@/server/mail'

/**
 * One-time sign-in codes sent by email (the Amazon-style "get a code" sign-in). A code is six
 * digits, lasts CODE_TTL_MINUTES, works once, and dies after MAX_CODE_ATTEMPTS wrong tries. Only a
 * keyed hash of it is stored (keyed with AUTH_SECRET), so the table alone cannot sign anyone in.
 */
export const CODE_TTL_MINUTES = 10
export const MAX_CODE_ATTEMPTS = 5

const digest = (email: string, code: string) => createHmac('sha256', sessionSecret()).update(`login-code\u0000${email}\u0000${code}`).digest('hex')

/** Whether codes can reach people: mail is set up, or this is a development server (where the code is shown instead). */
export function codesAvailable(): boolean {
  return !!mailConfig() || process.env.NODE_ENV !== 'production'
}

/** A development server without mail returns the code in the response, so the flow can be tried and tested. Never in production. */
export function codeShownInResponse(): boolean {
  return process.env.NODE_ENV !== 'production' && !mailConfig()
}

/** A new code for `email`; any earlier one still open for that address stops working. */
export async function issueCode(email: string): Promise<string> {
  const e = email.trim().toLowerCase()
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  await query(`UPDATE login_codes SET used_at = now() WHERE email = $1 AND used_at IS NULL`, [e])
  await query(`INSERT INTO login_codes (id, email, code_hash, expires_at) VALUES ($1, $2, $3, now() + make_interval(mins => $4))`, [newId('otp'), e, digest(e, code), CODE_TTL_MINUTES])
  await query(`DELETE FROM login_codes WHERE created_at < now() - interval '1 day'`)
  return code
}

export type CodeCheck = 'ok' | 'wrong' | 'expired'

/** Checks a code against the latest open one for `email`, and uses it up when it matches. */
export async function checkCode(email: string, code: string): Promise<CodeCheck> {
  const e = email.trim().toLowerCase()
  const [row] = await query<{ id: string; code_hash: string; attempts: number; expired: boolean }>(
    `SELECT id, code_hash, attempts, expires_at <= now() AS expired FROM login_codes WHERE email = $1 AND used_at IS NULL ORDER BY created_at DESC LIMIT 1`,
    [e]
  )
  if (!row || row.expired || Number(row.attempts) >= MAX_CODE_ATTEMPTS) return 'expired'
  const given = Buffer.from(digest(e, code))
  const stored = Buffer.from(String(row.code_hash))
  if (given.length === stored.length && timingSafeEqual(given, stored)) {
    // The claim succeeds once, so two quick submits of the same code cannot both sign in.
    const claimed = await query(`UPDATE login_codes SET used_at = now() WHERE id = $1 AND used_at IS NULL RETURNING id`, [row.id])
    return claimed.length ? 'ok' : 'expired'
  }
  const [after] = await query<{ attempts: number }>(`UPDATE login_codes SET attempts = attempts + 1 WHERE id = $1 RETURNING attempts`, [row.id])
  if (after && Number(after.attempts) >= MAX_CODE_ATTEMPTS) await query(`UPDATE login_codes SET used_at = now() WHERE id = $1`, [row.id])
  return 'wrong'
}
