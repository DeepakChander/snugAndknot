'use client'

import Image from 'next/image'
import PageHero from './PageHero'
import { siteImage } from '@/lib/site-images'
import PolicyLayout, { PolicyCallout, PolicyFact, PolicyPart, PolicySection, type PolicyNavItem } from './PolicyLayout'
import Reveal from '@/components/motion/Reveal'
import { ButtonLink } from '@/components/kit/Button'
import SizeGuideTable from '@/components/product/SizeGuideTable'
import { useSettings } from '@/components/providers/SettingsProvider'

const SHIPPING_NAV: PolicyNavItem[] = [
  { id: 'shipping', label: 'Shipping & Delivery' },
  { id: 'processing', label: 'Order Processing' },
  { id: 'india', label: 'Shipping in India' },
  { id: 'international', label: 'International Shipping' },
  { id: 'customs', label: 'Customs & Duties' },
  { id: 'tracking', label: 'Tracking & Delivery Issues' },
  { id: 'returns', label: 'Returns & Refunds' },
  { id: 'eligibility', label: 'Return Eligibility' },
  { id: 'request', label: 'How to Request a Return' },
  { id: 'damaged', label: 'Damaged or Incorrect Items' },
  { id: 'refunds', label: 'Refunds & Exchanges' },
  { id: 'cancellations', label: 'Order Cancellations' },
  { id: 'contact', label: 'Contact' },
]

const RETURN_STEPS: [string, string][] = [
  ['01 — Get in touch.', 'Email our support team with your order number and the reason for your request.'],
  ['02 — Share details.', 'Include clear photographs or a short video if the item is damaged, defective or incorrect. Please retain the product and its packaging until we respond.'],
  ['03 — Review and instructions.', 'Our team will review the request and, if approved, share the applicable return instructions.'],
  ['04 — Inspection.', 'Once the item is received, it may be inspected to confirm its condition and eligibility.'],
  ['05 — Resolution.', 'Following approval, we will confirm the applicable refund, replacement or other resolution.'],
]

/**
 * Shipping & returns, in the owner's words (the policy they supplied in December 2026), word for
 * word. The support address is the store's email from Admin → Settings.
 */
export function ShippingView() {
  const { store } = useSettings()
  return (
    <PolicyLayout
      eyebrow="Customer Care · India & International"
      title="Shipping & *Returns*"
      intro="From our hands to your wardrobe. Find the information you need about order processing, delivery, returns and refunds."
      nav={SHIPPING_NAV}
    >
      <PolicyPart id="shipping" label="01 / Shipping & Delivery" title="Made with care. Delivered with care.">
        <p>At Snug &amp; Knot, we want your experience to feel considered at every step. We aim to make delivery straightforward for customers in India and in the international destinations we serve.</p>
      </PolicyPart>

      <PolicySection id="processing" number="01.01 — Order Processing" title="Preparing your order">
        <p>
          Orders are generally processed within <strong>1–3 business days</strong>, excluding Sundays and public holidays. During sale periods, holidays or periods of unusually high order volume, processing may take longer.
        </p>
        <p>Once your order has been dispatched, we will share a shipping confirmation and tracking details using the contact information provided at checkout.</p>
      </PolicySection>

      <PolicySection id="india" number="01.02 — Domestic Delivery" title="Shipping within India">
        <div className="grid gap-3 py-2 sm:grid-cols-2">
          <PolicyFact label="Estimated delivery" value="3–7 business days" note="After dispatch" />
          <PolicyFact label="Service area" value="India" note="Serviceable pin codes" />
        </div>
        <p>Delivery timelines are estimates and may vary by destination, courier availability, weather conditions and other logistical factors. Any applicable shipping charges will be displayed at checkout before payment.</p>
      </PolicySection>

      <PolicySection id="international" number="01.03 — International Delivery" title="Across borders">
        <div className="grid gap-3 py-2 sm:grid-cols-2">
          <PolicyFact label="Estimated delivery" value="7–15 business days" note="After dispatch" />
          <PolicyFact label="Destinations" value="Selected countries" note="Subject to checkout availability" />
        </div>
        <p>
          International delivery is available to supported destinations. Delivery times may vary due to customs clearance, local courier operations, import procedures and destination-specific conditions. International shipping charges, where
          supported, will be shown at checkout.
        </p>
      </PolicySection>

      <PolicySection id="customs" number="01.04 — Customs & Import Charges" title="Taxes, duties and local requirements">
        <p>
          International orders may be subject to customs duties, import taxes, VAT or other charges imposed by the destination country. Unless the checkout explicitly states that these charges are included, they are the customer&rsquo;s
          responsibility.
        </p>
        <p>Customers are responsible for checking applicable import rules before placing an order. Customs inspections or clearance procedures may extend delivery times.</p>
      </PolicySection>

      <PolicySection id="tracking" number="01.05 — Tracking & Delivery Support" title="Stay informed">
        <p>
          Tracking details will be shared after dispatch. Please allow time for the courier&rsquo;s tracking system to register the shipment. If tracking has not updated or your parcel has not arrived within the estimated delivery
          window, contact us and we will help follow up with the shipping partner.
        </p>
        <p>Please provide a complete and accurate delivery address and contact number. Once an order has been dispatched, address changes may not be possible.</p>
      </PolicySection>

      <PolicyPart id="returns" label="02 / Returns & Refunds" title="Your confidence matters." className="mt-16">
        <p>We want you to feel confident choosing Snug &amp; Knot. If there is an issue with your order, please contact us promptly so our team can review it and guide you through the next steps.</p>
        <PolicyCallout title="24-hour return request window">
          Return or issue requests must be submitted within 24 hours of delivery. Please contact our customer support team within this period and include your order number and reason for the request.
        </PolicyCallout>
      </PolicyPart>

      <PolicySection id="eligibility" number="02.01 — Return Eligibility" title="Conditions for a return">
        <p>Return requests are reviewed individually. To be considered eligible, an item must generally:</p>
        <ul className="space-y-2 pl-1">
          {['Be unused, unworn and unwashed.', 'Be in its original condition, with original tags and labels attached.', 'Be returned with original packaging and included accessories, where applicable.', 'Show no signs of alteration, damage or wear after delivery.'].map((t) => (
            <li key={t} className="flex gap-3">
              <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-ink/40" />
              {t}
            </li>
          ))}
        </ul>
        <p>Some items may be excluded for hygiene, product-specific or other legitimate reasons. Any applicable exclusions should be displayed on the relevant product page or communicated before purchase.</p>
      </PolicySection>

      <PolicySection id="request" number="02.02 — Return Request Process" title="How to request a return">
        <PolicyCallout title="Please contact us within 24 hours of delivery.">
          Requests received after this period may not be accepted, except where required by applicable law or where a different period has been expressly stated for the order.
        </PolicyCallout>
        <ol className="divide-y divide-ink/10 border-y border-ink/10">
          {RETURN_STEPS.map(([lead, body]) => (
            <li key={lead} className="py-3.5">
              <strong>{lead}</strong> {body}
            </li>
          ))}
        </ol>
      </PolicySection>

      <PolicySection id="damaged" number="02.03 — Damaged, Defective or Incorrect Items" title="If something isn’t right">
        <p>
          If you receive a damaged, defective or incorrect item, notify us within <strong>24 hours of delivery</strong>. Share your order number and clear photographs or video showing the issue and, where relevant, the outer packaging.
        </p>
        <p>
          After verification, we will work with you on an appropriate resolution, which may include a replacement or refund. For verified issues attributable to Snug &amp; Knot, we will communicate the return or collection arrangement and
          applicable costs.
        </p>
      </PolicySection>

      <PolicySection id="refunds" number="02.04 — Refunds & Exchanges" title="How refunds are handled">
        <p>
          Approved refunds will generally be initiated to the original payment method, where possible, after the returned item has been received and inspected. Your bank or payment provider may require additional time to reflect the
          amount.
        </p>
        <p>Original shipping charges are generally non-refundable unless the return is due to an error attributable to Snug &amp; Knot or applicable law requires otherwise.</p>
        <p>Exchanges depend on stock availability. If the requested size or item is unavailable, our team will explain the available alternatives, which may include an eligible return and a new order.</p>
        <p>
          International customers must contact us before sending an item back. Unless the return concerns a verified damaged, defective or incorrect item, international return shipping costs are generally the customer&rsquo;s
          responsibility. Customs duties and import taxes charged by the destination country may not be refundable.
        </p>
      </PolicySection>

      <PolicySection id="cancellations" number="02.05 — Order Cancellations" title="Before dispatch">
        <p>If you need to cancel an order, contact us as soon as possible. Cancellation may not be possible once an order has been dispatched. In that case, the applicable returns process will apply.</p>
      </PolicySection>

      <section id="contact" className="mt-14 scroll-mt-32 bg-bone px-6 py-12 text-center md:px-12">
        <p className="text-[0.68rem] font-medium uppercase tracking-[0.24em] text-stone">We&rsquo;re here to help</p>
        <h2 className="mt-3 font-serif text-[clamp(2rem,3.4vw,2.5rem)] font-normal leading-tight">Need assistance?</h2>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink/70">For shipping updates, return requests or questions about an order, please contact our customer support team.</p>
        {store.email ? (
          <a href={`mailto:${store.email}`} className="mt-5 inline-block border-b border-ink pb-0.5 text-[0.9rem] tracking-[0.02em] hover:text-burgundy">
            {store.email}
          </a>
        ) : null}
        <p className="mt-5 text-[0.78rem] text-stone">Please include your order number in all order-related enquiries.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/account/orders" variant="outline" size="sm">
            Your orders
          </ButtonLink>
          <ButtonLink href="/contact" variant="outline" size="sm">
            Contact us
          </ButtonLink>
        </div>
      </section>
    </PolicyLayout>
  )
}

const FIBRES = [
  { name: 'Knitwear', image: '/images/categories/women-knitwear.webp', steps: ['Hand wash or use the wool cycle, cold, with a gentle detergent.', 'Never wring: press the water out in a towel.', 'Dry flat in its natural shape, away from direct heat.'], note: 'Knits need washing less often than you think: airing them out between wears goes a long way.' },
  { name: 'Shirts, T-shirts & polos', image: '/images/categories/men-t-shirts.webp', steps: ['Wash cold or warm, inside out, with similar colours.', 'Shake out and hang to dry; tumble dry low only if the label allows.', 'Iron on the reverse while slightly damp for a crisp finish.'], note: 'Turning prints and dark colours inside out keeps them looking new for longer.' },
  { name: 'Denim, trousers & cargos', image: '/images/categories/men-jeans.webp', steps: ['Wash inside out, cold, with the zip and buttons done up.', 'Wash dark denim on its own for the first few washes.', 'Hang to dry to keep the shape and avoid shrinking.'], note: 'Denim softens and fits better with wear: wash it only when it needs it.' },
]

export function CareView() {
  const { images } = useSettings()
  return (
    <>
      <PageHero eyebrow="Care guide" title="Caring for your *clothes*" intro="A few simple habits keep every piece looking good for longer. Always check the care label first: it has the final word." image={siteImage(images, 'care')} />
      <section className="bg-ivory pb-24 text-ink" aria-label="By type">
        <div className="container-wide space-y-6">
          {FIBRES.map((f, i) => (
            <Reveal key={f.name} delay={0.05 * i}>
              <article className="grid overflow-hidden bg-bone/70 md:grid-cols-[1fr_1.3fr]">
                <div className="relative aspect-[4/3] md:aspect-auto">
                  <Image src={f.image} alt="" fill sizes="(min-width:768px) 40vw, 100vw" className="object-cover" />
                </div>
                <div className="p-8 md:p-12">
                  <p className="font-mono text-xs text-burgundy">{String(i + 1).padStart(2, '0')}</p>
                  <h2 className="mt-3 text-[1.6rem] font-medium">{f.name}</h2>
                  <ol className="mt-6 space-y-3">
                    {f.steps.map((s, j) => (
                      <li key={s} className="flex gap-4">
                        <span className="font-mono text-xs leading-6 text-stone">{j + 1}</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-6 text-sm text-stone">{f.note}</p>
                </div>
              </article>
            </Reveal>
          ))}
          <div className="grid gap-4 pt-12 md:grid-cols-3">
            {[
              ['Fold knits, hang shirts', 'Hangers stretch the shoulders of knitwear; shirts and trousers keep their shape on them.'],
              ['Less heat', 'Cooler washes and air drying save colour and stop shrinking.'],
              ['Mind the pills', 'A little pilling on knits is natural; remove it gently with a fabric comb.'],
            ].map(([t, b]) => (
              <div key={t} className="border border-ink/10 p-7">
                <p className="text-[1.05rem] font-medium">{t}</p>
                <p className="mt-2 text-sm text-stone">{b}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap items-center justify-between gap-6 bg-signal p-10 text-bone [&_:focus-visible]:outline-bone">
            <p className="max-w-lg text-[1.3rem] font-medium leading-tight">A loose button or a pulled thread? Write to us and we will help.</p>
            <ButtonLink href="/contact" variant="light" arrow>
              Contact us
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  )
}

export function SizeGuideView() {
  const { images } = useSettings()
  const photo = siteImage(images, 'sizeGuide')
  return (
    <>
      <PageHero eyebrow="Fit" title="Size *guide*" intro="Body measurements for every size we make. Each product page adds fit notes and what other customers found." />
      <section className="bg-ivory pb-24 text-ink">
        <div className="container-wide grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <SizeGuideTable all />
          <div className="relative hidden aspect-[3/4] overflow-hidden lg:block">
            <Image src={photo} alt="" fill sizes="35vw" className="object-cover" unoptimized={photo.startsWith('/api/media/')} />
          </div>
        </div>
      </section>
    </>
  )
}
