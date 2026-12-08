'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useCartStore } from '@/stores/cart-store'
import { useAuthStore } from '@/stores/auth-store'
import { useCartQuote } from '@/hooks/use-cart-quote'
import { useHydrated } from '@/hooks/use-hydrated'
import { useMoney, useSettings, useCurrency } from '@/components/providers/SettingsProvider'
import { Button, ButtonLink } from '@/components/kit/Button'
import { Checkbox, Field, Select, TextArea } from '@/components/kit/Field'
import { ShieldIcon, TruckIcon } from '@/components/kit/icons'
import OrderSummary from './OrderSummary'
import { api, ApiError } from '@/lib/api'
import { cn } from '@/lib/format'
import { GST_STATES, isIndia, isValidGstin, normalizeGstin, normalizePin, stateCodeFromName, statesFromPin } from '@/lib/invoice'
import { payWithRazorpay, type CheckoutPayment } from '@/lib/razorpay-checkout'
import type { Address, Order, PaymentMethod, ShippingMethod } from '@/types/commerce'

const INDIAN_STATES = Object.values(GST_STATES).sort((a, b) => a.localeCompare(b))
const pinStateNames = (pin: string) => statesFromPin(pin).map((c) => GST_STATES[c])

const COUNTRIES = ['India', 'United States', 'Canada', 'United Kingdom', 'Ireland', 'Australia', 'New Zealand', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Sweden', 'Denmark', 'Norway', 'Switzerland', 'Japan', 'Singapore', 'United Arab Emirates']
const DRAFT_KEY = 'sk-checkout-draft'
export const LAST_ORDER_KEY = 'sk-last-order'

/** gstInvoice: a business buyer asks for a GST invoice with its GSTIN (orders in INR only). */
type Form = { email: string; notes: string; shippingMethod: ShippingMethod; gstInvoice: boolean; businessName: string; gstin: string } & Address

function Step({ n, title, children, aside }: { n: number; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: n * 0.06 }} className="border-t border-ink/10 py-9">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="flex items-baseline gap-4 text-[1.25rem] font-medium">
          <span className="font-mono text-sm text-stone">{String(n).padStart(2, '0')}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </motion.section>
  )
}

export default function CheckoutView() {
  const router = useRouter()
  const hydrated = useHydrated()
  const items = useCartStore((s) => s.items)
  const couponCode = useCartStore((s) => s.couponCode)
  const clearCart = useCartStore((s) => s.clearCart)
  const user = useAuthStore((s) => s.user)
  const authStatus = useAuthStore((s) => s.status)
  const openAuthModal = useAuthStore((s) => s.openAuthModal)
  const { commerce, store } = useSettings()
  const money = useMoney()
  const { currency: cur } = useCurrency()
  const [form, setForm] = useState<Form>({
    email: '',
    firstName: '',
    lastName: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: store.address.country || 'India',
    phone: '',
    notes: '',
    shippingMethod: 'standard',
    gstInvoice: false,
    businessName: '',
    gstin: '',
  })
  const { quote, loading, notices } = useCartQuote({ shippingMethod: form.shippingMethod, country: form.country })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [placing, setPlacing] = useState(false)
  const online = commerce.onlinePaymentsEnabled
  const canCheckout = commerce.codEnabled || online
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(online ? 'razorpay' : 'cod')
  const method: PaymentMethod = paymentMethod === 'razorpay' && online ? 'razorpay' : commerce.codEnabled ? 'cod' : 'razorpay'
  const restored = useRef(false)
  const inIndia = isIndia(form.country)
  // A business GST invoice: orders delivered in India, in rupees.
  const gstOffered = cur.code === 'INR' && inIndia
  // The state(s) the PIN code's area covers; more than one: the shopper is asked to check.
  const pinStates = inIndia ? pinStateNames(form.postalCode) : []
  const indianState = inIndia ? (GST_STATES[stateCodeFromName(form.state) ?? ''] ?? '') : ''
  const business = gstOffered && form.gstInvoice

  // Restore a draft after a refresh; prefill from the signed-in account.
  useEffect(() => {
    if (restored.current) return
    restored.current = true
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null')
      if (draft) setForm((f) => ({ ...f, ...draft }))
    } catch {}
  }, [])
  useEffect(() => {
    if (!user) return
    setForm((f) => {
      const [first, ...rest] = user.name.split(' ')
      return { ...f, email: f.email || user.email, firstName: f.firstName || first, lastName: f.lastName || rest.join(' '), phone: f.phone || user.phone || '' }
    })
  }, [user])
  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form))
    } catch {}
  }, [form])

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k])
      setErrors((prev) => {
        const rest = { ...prev }
        delete rest[k]
        return rest
      })
  }

  // An Indian PIN code fills in the state (the GST depends on it); the shopper can still change it.
  const setPostal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setForm((f) => {
      if (!isIndia(f.country)) return { ...f, postalCode: value }
      const names = pinStateNames(value)
      const current = GST_STATES[stateCodeFromName(f.state) ?? ''] ?? ''
      return { ...f, postalCode: value, state: names.length && !names.includes(current) ? names[0] : f.state }
    })
    if (errors.postalCode || errors.state)
      setErrors((prev) => {
        const rest = { ...prev }
        delete rest.postalCode
        delete rest.state
        return rest
      })
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {}
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address'
    for (const [k, label] of [
      ['firstName', 'First name'],
      ['lastName', 'Last name'],
      ['line1', 'Address'],
      ['city', 'City'],
      ['state', 'State / region'],
      ['postalCode', 'Postal code'],
    ] as const) {
      if (!form[k].trim()) e[k] = `${label} is required`
    }
    if (inIndia && form.postalCode.trim() && !normalizePin(form.postalCode)) e.postalCode = 'Enter the 6-digit PIN code'
    // Cash on delivery needs a number the courier can call (the server checks the same).
    const digits = (form.phone ?? '').replace(/\D/g, '').length
    if (method === 'cod' && (digits < 8 || digits > 15)) e.phone = 'Add a mobile number: the courier needs it for cash on delivery'
    if (business && !isValidGstin(form.gstin)) e.gstin = 'Check the GSTIN: 15 characters, as on your GST certificate'
    return e
  }

  async function place(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) {
      document.getElementById(`co-${Object.keys(v)[0]}`)?.focus()
      return
    }
    setPlacing(true)
    try {
      const placed = await api<{ order: Order; payment?: CheckoutPayment }>('/api/orders', {
        body: {
          lines: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          couponCode: couponCode && quote?.coupon ? couponCode : null,
          shippingMethod: form.shippingMethod,
          email: form.email,
          address: {
            firstName: form.firstName,
            lastName: form.lastName,
            line1: form.line1,
            line2: form.line2 || undefined,
            city: form.city,
            state: form.state,
            postalCode: form.postalCode,
            country: form.country,
            phone: form.phone || undefined,
          },
          notes: form.notes || null,
          paymentMethod: method,
          currency: cur.code,
          business: business ? { name: form.businessName.trim(), gstin: normalizeGstin(form.gstin) } : null,
        },
      })
      let order = placed.order
      if (placed.payment) {
        const paid = await payOnline(placed.order, placed.payment)
        if (!paid) return
        order = paid
      }
      try {
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order))
        sessionStorage.removeItem(DRAFT_KEY)
      } catch {}
      clearCart()
      void useAuthStore.getState().fetchSession()
      router.push(`/checkout/confirmed?order=${encodeURIComponent(order.orderNumber)}`)
    } catch (err) {
      setPlacing(false)
      // The session ended while the form was open: show the sign-in step again.
      if (err instanceof ApiError && err.status === 401) {
        useAuthStore.getState().setUser(null)
        return
      }
      if (err instanceof ApiError) {
        setFormError(err.message)
        if (err.fields) {
          const mapped: Record<string, string> = {}
          for (const [k, msg] of Object.entries(err.fields)) mapped[k.replace(/^(address|business)\./, '')] = msg
          setErrors(mapped)
        }
      } else setFormError('Something went wrong. Your bag is safe — please try again.')
    }
  }

  /**
   * Razorpay's window for an order the server is holding. Returns the order to confirm, or null when
   * the customer stopped (the hold is released at once and the bag is left as it was).
   */
  async function payOnline(order: Order, payment: CheckoutPayment): Promise<Order | null> {
    const release = () => api(`/api/orders/${order.id}/payment/cancel`, { body: { razorpayOrderId: payment.razorpayOrderId } }).catch(() => {})
    let proof
    try {
      proof = await payWithRazorpay(payment, '#5b0e14')
    } catch {
      await release()
      setPlacing(false)
      setFormError('The payment window could not open, so nothing was charged. Check your connection (or any ad blocker) and try again.')
      return null
    }
    if (!proof) {
      await release()
      setPlacing(false)
      setFormError('Payment was not completed, so nothing was charged and the order was not placed. You can try again whenever you are ready.')
      return null
    }
    try {
      const res = await api<{ order: Order; confirmed: boolean; refundDue: boolean }>(`/api/orders/${order.id}/payment`, {
        body: { razorpayOrderId: proof.razorpay_order_id, razorpayPaymentId: proof.razorpay_payment_id, razorpaySignature: proof.razorpay_signature },
      })
      if (res.refundDue) {
        setPlacing(false)
        setFormError(`Your payment for order ${order.orderNumber} arrived after the pieces were released, and some have sold out. We will refund it in full; write to ${store.email} if you have any questions.`)
        return null
      }
      return res.order
    } catch (err) {
      // The money may have been taken: never tell the customer it was not. The server finishes the
      // order from Razorpay's side, and the confirmation page says it is still being confirmed.
      if (err instanceof ApiError && err.status === 400) {
        setPlacing(false)
        setFormError(`${err.message} Order reference: ${order.orderNumber}.`)
        return null
      }
      return order
    }
  }

  if (!hydrated) return <div className="min-h-[100svh] bg-ivory pt-nav" />
  if (!items.length) {
    return (
      <div className="min-h-[80svh] bg-ivory pt-nav text-ink">
        <div className="container-wide py-24 text-center">
          <h1 className="text-display">Your bag is empty</h1>
          <p className="mx-auto mt-6 max-w-md text-stone">Add a piece to your bag to check out.</p>
          <ButtonLink href="/shop" className="mt-10" arrow>
            Shop the collection
          </ButtonLink>
        </div>
      </div>
    )
  }

  // Orders belong to an account (the server refuses them otherwise), so a signed-out shopper
  // signs in or creates an account first. The bag stays as it is while they do.
  if (!user) {
    if (authStatus !== 'ready') return <div className="min-h-[100svh] bg-ivory pt-nav" />
    return (
      <div className="bg-ivory pb-28 pt-nav text-ink">
        <div className="container-wide grid grid-cols-1 gap-12 pt-10 md:pt-14 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
          <div>
            <h1 className="text-display">Checkout</h1>
            <section className="mt-10 border-t border-ink/10 py-9" aria-labelledby="co-signin-title">
              <h2 id="co-signin-title" className="text-[1.25rem] font-medium">
                Sign in to continue
              </h2>
              <p className="mt-4 max-w-lg text-stone">Sign in to your account to pay. New here? Create an account in a minute. Your bag is saved, and every order you place shows in your account.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" arrow onClick={() => openAuthModal('login')}>
                  Sign in
                </Button>
                <Button size="lg" variant="outline" onClick={() => openAuthModal('signup')}>
                  Create an account
                </Button>
              </div>
            </section>
          </div>
          <div className="lg:sticky lg:top-[calc(var(--nav-offset)+1.5rem)] lg:self-start">
            <OrderSummary quote={quote} loading={loading} compact />
          </div>
        </div>
      </div>
    )
  }

  const standardFree = (quote ? quote.subtotal - quote.discount : 0) >= cur.freeShippingThreshold && cur.freeShippingThreshold > 0

  return (
    <div className="bg-ivory pb-28 pt-nav text-ink">
      <form onSubmit={place} noValidate className="container-wide grid grid-cols-1 gap-12 pt-10 md:pt-14 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
        <div>
          <h1 className="text-display">Checkout</h1>
          <p className="mt-4 flex items-center gap-2 text-sm text-stone">
            <ShieldIcon size={16} className="text-success" /> Your details are sent securely and only used for this order.
          </p>

          <div className="mt-10">
            <Step
              n={1}
              title="Contact"
              aside={<span className="text-sm text-stone">Signed in as {user.name}</span>}
            >
              <Field id="co-email" label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} error={errors.email} hint="Order updates go to this address." />
            </Step>

            <Step n={2} title="Delivery address">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="co-firstName" label="First name" autoComplete="given-name" required value={form.firstName} onChange={set('firstName')} error={errors.firstName} />
                <Field id="co-lastName" label="Last name" autoComplete="family-name" required value={form.lastName} onChange={set('lastName')} error={errors.lastName} />
                <Field id="co-line1" label="Address" autoComplete="address-line1" required className="sm:col-span-2" value={form.line1} onChange={set('line1')} error={errors.line1} />
                <Field id="co-line2" label="Apartment, suite (optional)" autoComplete="address-line2" className="sm:col-span-2" value={form.line2 ?? ''} onChange={set('line2')} />
                <Field id="co-city" label="City" autoComplete="address-level2" required value={form.city} onChange={set('city')} error={errors.city} />
                <Field
                  id="co-postalCode"
                  label={inIndia ? 'PIN code' : 'Postal code'}
                  autoComplete="postal-code"
                  inputMode={inIndia ? 'numeric' : undefined}
                  maxLength={inIndia ? 7 : undefined}
                  required
                  value={form.postalCode}
                  onChange={setPostal}
                  error={errors.postalCode}
                  hint={inIndia && !errors.postalCode ? 'Fills in your state.' : undefined}
                />
                {inIndia ? (
                  <Select
                    id="co-state"
                    label="State"
                    autoComplete="address-level1"
                    value={indianState}
                    onChange={set('state')}
                    error={errors.state}
                    hint={pinStates.length > 1 ? `This PIN code's area covers ${pinStates.join(' and ')}. Check your state.` : undefined}
                  >
                    <option value="">Select your state</option>
                    {INDIAN_STATES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Field id="co-state" label="State / region" autoComplete="address-level1" required value={form.state} onChange={set('state')} error={errors.state} />
                )}
                <Select
                  id="co-country"
                  label="Country"
                  autoComplete="country-name"
                  value={form.country}
                  onChange={(e) => {
                    const country = e.target.value
                    // An Indian state left behind would print on a foreign address (and the reverse).
                    setForm((f) => ({ ...f, country, state: isIndia(country) === isIndia(f.country) ? f.state : '' }))
                  }}
                  error={errors.country}
                >
                  {Array.from(new Set([form.country, ...COUNTRIES])).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <Field
                  id="co-phone"
                  label={method === 'cod' ? 'Mobile number (for the courier)' : 'Phone (for the courier)'}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required={method === 'cod'}
                  className="sm:col-span-2"
                  value={form.phone ?? ''}
                  onChange={set('phone')}
                  error={errors.phone}
                  hint={method === 'cod' ? 'Needed for cash on delivery, with the country code if you are outside India.' : undefined}
                />
              </div>
              {gstOffered ? (
                <div className="mt-6">
                  <Checkbox label="I need a GST invoice for my business" checked={form.gstInvoice} onChange={(e) => setForm((f) => ({ ...f, gstInvoice: e.target.checked }))} />
                  {form.gstInvoice ? (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <Field id="co-businessName" label="Business name (optional)" autoComplete="organization" maxLength={120} value={form.businessName} onChange={set('businessName')} hint="Printed as the buyer on the invoice." />
                      <Field
                        id="co-gstin"
                        label="GSTIN"
                        required
                        autoCapitalize="characters"
                        spellCheck={false}
                        maxLength={20}
                        value={form.gstin}
                        onChange={set('gstin')}
                        error={errors.gstin}
                        hint="15 characters, e.g. 22AAAAA0000A1Z5. Your invoice is emailed when we confirm the order."
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}
            </Step>

            <Step n={3} title="Shipping">
              <div className="grid gap-3" role="radiogroup" aria-label="Shipping method">
                {(
                  [
                    { id: 'standard', title: 'Standard delivery', price: standardFree ? 0 : cur.standardShippingRate, note: [commerce.deliveryEstimate?.trim(), cur.freeShippingThreshold > 0 ? `Free over ${money(cur.freeShippingThreshold)}` : ''].filter(Boolean).join(' · ') || undefined },
                    { id: 'express', title: 'Express delivery', price: cur.expressShippingRate, note: 'Priority dispatch' },
                  ] as const
                ).map((m) => (
                  <label key={m.id} className={cn('flex cursor-pointer items-center gap-4 border p-5 transition-colors', form.shippingMethod === m.id ? 'border-ink bg-ink/[0.03]' : 'border-ink/15 hover:border-ink/40')}>
                    <input type="radio" name="shipping" value={m.id} checked={form.shippingMethod === m.id} onChange={() => setForm((f) => ({ ...f, shippingMethod: m.id }))} className="h-4 w-4 accent-[#5b0e14]" />
                    <TruckIcon size={20} className="text-ink" />
                    <span className="flex-1">
                      <span className="block">{m.title}</span>
                      {m.note ? <span className="text-xs text-stone">{m.note}</span> : null}
                    </span>
                    <span className="font-mono text-sm">{m.price ? money(m.price) : 'Free'}</span>
                  </label>
                ))}
              </div>
            </Step>

            <Step n={4} title="Payment">
              {online ? (
                <div className="grid gap-3" role="radiogroup" aria-label="Payment method">
                  {(
                    [
                      { id: 'razorpay', title: 'Pay online', note: 'Card and other methods through Razorpay. Your card details go straight to Razorpay; we never see them.', show: true },
                      { id: 'cod', title: 'Cash on delivery', note: 'Pay in cash when your order arrives, at no extra charge. We email your confirmation straight away.', show: commerce.codEnabled },
                    ] as const
                  )
                    .filter((m) => m.show)
                    .map((m) => (
                      <label key={m.id} className={cn('flex cursor-pointer items-center gap-4 border p-5 transition-colors', method === m.id ? 'border-ink bg-ink/[0.03]' : 'border-ink/15 hover:border-ink/40')}>
                        <input type="radio" name="payment" value={m.id} checked={method === m.id} onChange={() => setPaymentMethod(m.id)} className="h-4 w-4 accent-[#5b0e14]" />
                        <span className="flex-1">
                          <span className="block">{m.title}</span>
                          <span className="text-xs text-stone">{m.note}</span>
                        </span>
                        {m.id === 'razorpay' ? <ShieldIcon size={20} className="text-ink" /> : null}
                      </label>
                    ))}
                </div>
              ) : commerce.codEnabled ? (
                <div className="grid gap-3">
                  <label className="flex items-center gap-4 border border-ink bg-ink/[0.03] p-5">
                    <input type="radio" name="payment" checked readOnly className="h-4 w-4 accent-[#5b0e14]" />
                    <span className="flex-1">
                      <span className="block">Cash on delivery</span>
                      <span className="text-xs text-stone">Pay the courier in cash when your order arrives. No card details needed online.</span>
                    </span>
                  </label>
                  <div className="flex items-center gap-4 border border-dashed border-ink/15 p-5 text-stone">
                    <input type="radio" disabled className="h-4 w-4" aria-label="Card payment (not yet available)" />
                    <span className="flex-1">
                      <span className="block">Card payment</span>
                      <span className="text-xs">Online card payments are coming soon.</span>
                    </span>
                  </div>
                </div>
              ) : (
                <p className="bg-error/[0.07] p-5 text-sm text-error">Checkout is paused right now. Please contact us at {store.email} to place an order.</p>
              )}
            </Step>

            <Step n={5} title="Notes">
              <TextArea id="co-notes" label="Gift message or delivery instructions (optional)" rows={3} maxLength={500} value={form.notes} onChange={set('notes')} />
            </Step>
          </div>
        </div>

        <div className="lg:sticky lg:top-[calc(var(--nav-offset)+1.5rem)] lg:self-start">
          <OrderSummary quote={quote} loading={loading}>
            {notices.length ? (
              <ul className="mb-4 space-y-1 bg-burgundy/[0.06] p-4 text-sm text-burgundy" role="status">
                {notices.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            ) : null}
            {formError ? (
              <p role="alert" className="mb-4 bg-error/[0.07] p-4 text-sm text-error">
                {formError}
              </p>
            ) : null}
            <Button type="submit" size="lg" block loading={placing} disabled={!canCheckout || !quote || loading} arrow>
              {method === 'razorpay'
                ? placing
                  ? 'Waiting for payment…'
                  : `Pay${quote ? ` ${money(quote.total, { currency: quote.currency })}` : ''} securely`
                : placing
                  ? 'Placing order…'
                  : `Place order${quote ? ` — ${money(quote.total, { currency: quote.currency })}` : ''}`}
            </Button>
            <p className="mt-3 text-center text-xs text-stone">
              By placing your order you agree to our{' '}
              <Link href="/terms-of-service" className="underline">
                terms
              </Link>{' '}
              and{' '}
              <Link href="/privacy-policy" className="underline">
                privacy policy
              </Link>
              .
            </p>
          </OrderSummary>
        </div>
      </form>
    </div>
  )
}
