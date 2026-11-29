import Link from 'next/link'
import { ArrowRight, HelpIcon, LeafIcon, RulerIcon } from '@/components/kit/icons'

const ITEMS = [
  { Icon: RulerIcon, title: 'Find your size', body: 'Body measurements for every size we make.', href: '/size-guide' },
  { Icon: LeafIcon, title: 'Care for your pieces', body: 'How to wash, dry and fold them so they last.', href: '/care-instructions' },
  { Icon: HelpIcon, title: 'Ask us anything', body: 'Questions about a size or an order? Write to us.', href: '/contact' },
]

/** Help before buying: size, care and contact, as three small links (no photographs). */
export default function HelpStrip() {
  return (
    <section aria-labelledby="help-title" className="border-t border-ink/10 bg-ivory py-[clamp(2.5rem,5vw,4rem)] text-ink">
      <div className="container-wide">
        <h2 id="help-title" className="text-eyebrow text-stone">
          Before you buy
        </h2>
        <ul className="mt-5 grid gap-3 md:grid-cols-3 md:gap-4">
          {ITEMS.map(({ Icon, title, body, href }) => (
            <li key={href}>
              <Link href={href} className="group flex h-full items-start gap-4 bg-bone p-5 transition-colors hover:bg-parchment md:p-6">
                <Icon size={22} className="mt-0.5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.95rem] font-medium">{title}</span>
                  <span className="mt-1 block text-[0.84rem] leading-relaxed text-stone">{body}</span>
                </span>
                <ArrowRight size={16} className="mt-1 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
