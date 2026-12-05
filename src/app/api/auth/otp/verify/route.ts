import { randomBytes } from 'node:crypto'
import { createUser, findUserByEmail, isEnvAdminEmail, mapUser, sessionUser, startSession } from '@/server/auth'
import { rateLimit } from '@/server/rate-limit'
import { clientIp, HttpError, ok, parseBody, route } from '@/server/http'
import { otpVerifySchema, PHONE_MESSAGE } from '@/server/validation'
import { checkCode } from '@/server/otp'
import { customerSignedIn, customerSignedUp } from '@/server/notify-events'

const PASSWORD_ONLY = 'Please sign in to this account with its password.'

/** "asha.k@x.com" → "Asha K": a name for a new account when none was typed (it can be changed in the account). */
function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const words = local.split(/[._\-+]+/).filter((w) => /[a-z]/i.test(w))
  const name = words.map((w) => w.replace(/\d+/g, '')).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ')
  return name.slice(0, 80) || 'Customer'
}

/**
 * Step two: checks the code and signs in. An address with no account gets one (a customer, with
 * the same 100 welcome points as signing up, the mobile number it gave, and no password: it signs
 * in by code). Admin accounts
 * never sign in this way.
 */
export const POST = route(async (req) => {
  const { email, code, name, phone } = await parseBody(req, otpVerifySchema)
  const ip = clientIp(req)
  await rateLimit('otpVerify', `${email}|${ip}`)
  if (isEnvAdminEmail(email)) throw new HttpError(400, PASSWORD_ONLY)

  // A new account needs a mobile number. Asked before the code is checked, so a missing number
  // does not use up the code.
  let row = await findUserByEmail(email)
  if (!row && !phone) throw new HttpError(422, 'Add your mobile number to create your account.', { phone: PHONE_MESSAGE })

  const result = await checkCode(email, code)
  if (result === 'expired') throw new HttpError(401, 'That code has expired or was replaced. Ask for a new one.', { code: 'Ask for a new code' })
  if (result === 'wrong') throw new HttpError(401, 'That code is not right. Check the email and try again.', { code: 'Wrong code' })

  if (row && (row.role === 'admin' || row.managed_by_env === true)) throw new HttpError(400, PASSWORD_ONLY)
  const created = !row
  // A password nobody knows: the account signs in by code until its owner sets one.
  if (!row) row = await createUser({ name: name?.trim() || nameFromEmail(email), email, phone, password: randomBytes(32).toString('base64url'), points: 100 })

  await startSession(sessionUser(row))
  if (created) await customerSignedUp(mapUser(row))
  else await customerSignedIn({ id: String(row.id), email: String(row.email), name: String(row.name) }, ip, req.headers.get('user-agent'))
  return ok({ user: mapUser(row), created }, { status: created ? 201 : 200 })
})
