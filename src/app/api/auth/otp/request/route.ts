import { findUserByEmail, isEnvAdminEmail } from '@/server/auth'
import { rateLimit } from '@/server/rate-limit'
import { clientIp, HttpError, ok, parseBody, route } from '@/server/http'
import { otpRequestSchema } from '@/server/validation'
import { CODE_TTL_MINUTES, codeShownInResponse, codesAvailable, issueCode } from '@/server/otp'
import { loginCodeToCustomer } from '@/server/notify-events'

const PASSWORD_ONLY = 'Please sign in to this account with its password.'

/**
 * Step one of signing in by code: emails a six-digit code to the address. Works for a new address
 * too (the account is made when the code is checked). The store owner's and other admin accounts
 * sign in with their password only. A few codes per address and per connection.
 */
export const POST = route(async (req) => {
  const { email } = await parseBody(req, otpRequestSchema)
  if (!codesAvailable()) throw new HttpError(503, 'Sign-in codes are not available right now. Please use your password.')
  await rateLimit('otpSendIp', clientIp(req))
  await rateLimit('otpSendEmail', email)
  if (isEnvAdminEmail(email)) throw new HttpError(400, PASSWORD_ONLY)
  const row = await findUserByEmail(email)
  if (row && (row.role === 'admin' || row.managed_by_env === true)) throw new HttpError(400, PASSWORD_ONLY)
  const code = await issueCode(email)
  await loginCodeToCustomer(email, code, CODE_TTL_MINUTES, !row)
  return ok({ sent: true, isNew: !row, minutes: CODE_TTL_MINUTES, ...(codeShownInResponse() ? { devCode: code } : {}) }, { headers: { 'Cache-Control': 'no-store' } })
})
