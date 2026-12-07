'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAuthStore } from '@/stores/auth-store'
import { useUIStore } from '@/stores/ui-store'
import { useSettings } from '@/components/providers/SettingsProvider'
import Overlay, { CloseButton } from '@/components/kit/Overlay'
import { Button } from '@/components/kit/Button'
import { Field } from '@/components/kit/Field'
import { cn } from '@/lib/format'
import { siteImage } from '@/lib/site-images'

const EASE = [0.16, 1, 0.3, 1] as const
/** A new code can be asked for after this many seconds. */
const RESEND_AFTER = 30

/**
 * Sign in and create an account. Where mail is set up, signing in starts the Amazon way: an email
 * address, Continue, then the six-digit code we email (a new address gets its account at that step,
 * with a name). A password is always one click away, and Create account keeps the password form.
 */
export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, authMode, setAuthMode, login, signup, requestCode, verifyCode, clearErrors, error, fieldErrors } = useAuthStore()
  const addToast = useUIStore((s) => s.addToast)
  const { store, signInCodes, images } = useSettings()
  const signInImage = siteImage(images, 'signIn')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  // Signing in by code: which way, which step, and what the server said about the address.
  const [method, setMethod] = useState<'code' | 'password'>(signInCodes ? 'code' : 'password')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [code, setCode] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [minutes, setMinutes] = useState(10)
  const [devCode, setDevCode] = useState<string | undefined>()
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (resendIn <= 0) return
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [resendIn])

  const welcome = (created: boolean) => {
    const first = useAuthStore.getState().user?.name.split(' ')[0]
    addToast(created ? `Welcome to ${store.name}, ${first}. 100 points added.` : `Welcome back, ${first}.`)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    const ok = authMode === 'signup' ? await signup(name, email, phone, password) : await login(email, password)
    setBusy(false)
    if (ok) {
      welcome(authMode === 'signup')
      setPassword('')
    }
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault()
    setBusy(true)
    const res = await requestCode(email)
    setBusy(false)
    if (!res) return
    setIsNew(res.isNew)
    setMinutes(res.minutes)
    setDevCode(res.devCode)
    setCode('')
    setStep('code')
    setResendIn(RESEND_AFTER)
  }

  async function checkCode(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    const res = await verifyCode(email, code, isNew ? { name, phone } : undefined)
    setBusy(false)
    if (res) {
      welcome(res.created)
      setStep('email')
      setCode('')
    }
  }

  const switchMethod = (m: 'code' | 'password') => {
    clearErrors()
    setMethod(m)
    setStep('email')
  }

  const tabs = [
    { id: 'login' as const, label: 'Sign in' },
    { id: 'signup' as const, label: 'Create account' },
  ]
  const byCode = authMode === 'login' && signInCodes && method === 'code'
  const errorBox = error ? (
    <p role="alert" className="bg-error/[0.07] px-4 py-3 text-sm text-error">
      {error}
    </p>
  ) : null

  return (
    <Overlay open={isAuthModalOpen} onClose={closeAuthModal} label={authMode === 'signup' ? 'Create an account' : 'Sign in'} side="center" className="bg-ivory text-ink">
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        <div className="relative hidden min-h-[560px] overflow-hidden md:block">
          <Image src={signInImage} alt="" fill sizes="45vw" className="object-cover" unoptimized={signInImage.startsWith('/api/media/')} />
          <div className="absolute inset-0 bg-gradient-to-t from-noir/80 via-noir/10 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8 text-bone">
            <p className="text-eyebrow text-bone/70">Members</p>
            <p className="mt-3 text-[1.6rem] font-medium leading-[0.95]">Save your bag, track orders, earn points on every piece.</p>
          </div>
        </div>

        <div className="relative p-7 sm:p-10">
          <CloseButton onClick={closeAuthModal} className="absolute right-5 top-5" />

          {authMode === 'forgot-password' ? (
            <div className="pt-6">
              <h2 className="text-[1.6rem] font-medium">Forgotten your password?</h2>
              {signInCodes ? (
                <>
                  <p className="mt-4 text-stone">Sign in with a code instead: we email you a six-digit code, no password needed.</p>
                  <Button
                    type="button"
                    size="lg"
                    className="mt-8"
                    arrow
                    onClick={() => {
                      setAuthMode('login')
                      switchMethod('code')
                    }}
                  >
                    Email me a code
                  </Button>
                </>
              ) : (
                <>
                  <p className="mt-4 text-stone">Email us from the address on your account and we will reset it for you, usually within one working day.</p>
                  <a href={`mailto:${store.email}?subject=Password%20reset`} className="btn mt-8 h-12 bg-ink px-7 text-sm text-ivory">
                    <span className="btn-fill" />
                    Email {store.email}
                  </a>
                </>
              )}
              <button type="button" onClick={() => setAuthMode('login')} className="link-wipe mt-6 block text-sm">
                Back to sign in
              </button>
            </div>
          ) : (
            <>
              <div className="relative mt-4 flex gap-6 border-b border-ink/10" role="tablist">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={authMode === t.id}
                    onClick={() => setAuthMode(t.id)}
                    className={cn('relative pb-3 text-sm transition-colors', authMode === t.id ? 'text-ink' : 'text-stone hover:text-ink')}
                  >
                    {t.label}
                    {authMode === t.id ? <motion.span layoutId="auth-tab" className="absolute inset-x-0 -bottom-px h-[2px] bg-burgundy" transition={{ duration: 0.5, ease: EASE }} /> : null}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {byCode && step === 'email' ? (
                  <motion.form
                    key="code-email"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    onSubmit={sendCode}
                    className="mt-8 space-y-4"
                    noValidate
                  >
                    <h2 className="text-[1.6rem] font-medium leading-none">Sign in or create an account</h2>
                    <p className="pb-2 text-sm text-stone">Enter your email and we will send you a six-digit code. No password needed.</p>
                    <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={fieldErrors.email} data-autofocus />
                    {errorBox}
                    <Button type="submit" size="lg" block loading={busy} arrow>
                      Continue
                    </Button>
                    <button type="button" onClick={() => switchMethod('password')} className="link-wipe text-sm text-stone">
                      Sign in with a password instead
                    </button>
                  </motion.form>
                ) : byCode && step === 'code' ? (
                  <motion.form
                    key="code-check"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    onSubmit={checkCode}
                    className="mt-8 space-y-4"
                    noValidate
                  >
                    <h2 className="text-[1.6rem] font-medium leading-none">{isNew ? 'Create your account' : 'Enter your code'}</h2>
                    <p className="pb-2 text-sm text-stone">
                      We sent a six-digit code to <span className="font-medium text-ink">{email}</span>. It works for {minutes} minutes.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          clearErrors()
                          setStep('email')
                        }}
                        className="underline underline-offset-4 hover:text-ink"
                      >
                        Change
                      </button>
                    </p>
                    {isNew ? (
                      <>
                        <Field label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={fieldErrors.name} hint="For your new account and your orders." />
                        <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} error={fieldErrors.phone} hint="For updates about your orders." />
                      </>
                    ) : null}
                    <Field
                      label="Code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      error={fieldErrors.code}
                      className="font-mono tracking-[0.3em]"
                      {...(isNew ? {} : { 'data-autofocus': true })}
                    />
                    {devCode ? <p className="bg-gold/15 px-4 py-2 text-xs text-gold-deep">Development server without email: the code is {devCode}.</p> : null}
                    {errorBox}
                    <Button type="submit" size="lg" block loading={busy} disabled={code.length !== 6} arrow>
                      {isNew ? 'Create account' : 'Sign in'}
                    </Button>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-stone">
                      <button type="button" onClick={() => sendCode()} disabled={resendIn > 0 || busy} className="link-wipe disabled:cursor-default disabled:opacity-60">
                        {resendIn > 0 ? `Send a new code in ${resendIn}s` : 'Send a new code'}
                      </button>
                      <button type="button" onClick={() => switchMethod('password')} className="link-wipe">
                        Use a password instead
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  <motion.form
                    key={authMode}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    onSubmit={submit}
                    className="mt-8 space-y-4"
                    noValidate
                  >
                    <h2 className="text-[1.6rem] font-medium leading-none">{authMode === 'signup' ? 'Create an account' : 'Welcome back'}</h2>
                    <p className="pb-2 text-sm text-stone">
                      {authMode === 'signup' ? 'Create an account and receive 100 welcome points.' : 'Sign in to see your orders, wishlist and rewards.'}
                    </p>
                    {authMode === 'signup' ? (
                      <Field label="Full name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} error={fieldErrors.name} data-autofocus />
                    ) : null}
                    <Field
                      label="Email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      error={fieldErrors.email}
                      {...(authMode === 'login' ? { 'data-autofocus': true } : {})}
                    />
                    {authMode === 'signup' ? (
                      <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} error={fieldErrors.phone} hint="For updates about your orders." />
                    ) : null}
                    <Field
                      label="Password"
                      type={showPw ? 'text' : 'password'}
                      autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      minLength={authMode === 'signup' ? 8 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      error={fieldErrors.password}
                      hint={authMode === 'signup' ? 'At least 8 characters.' : undefined}
                      trailing={
                        <button type="button" onClick={() => setShowPw((v) => !v)} className="text-label text-stone hover:text-ink" aria-label={showPw ? 'Hide password' : 'Show password'}>
                          {showPw ? 'Hide' : 'Show'}
                        </button>
                      }
                    />
                    {errorBox}
                    <Button type="submit" size="lg" block loading={busy} arrow>
                      {authMode === 'signup' ? 'Create account' : 'Sign in'}
                    </Button>
                    {authMode === 'login' ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button type="button" onClick={() => setAuthMode('forgot-password')} className="link-wipe text-sm text-stone">
                          Forgotten password?
                        </button>
                        {signInCodes ? (
                          <button type="button" onClick={() => switchMethod('code')} className="link-wipe text-sm text-stone">
                            Email me a code instead
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-xs text-stone">By creating an account you agree to our terms of service and privacy policy.</p>
                    )}
                  </motion.form>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </Overlay>
  )
}
