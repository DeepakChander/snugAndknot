'use client'

import PolicyLayout, { PolicySection } from './PolicyLayout'
import type { LegalSection } from '@/lib/legal'

/** Privacy and Terms, in the same frame as Shipping & returns: contents on the left, numbered sections on the right. */
export default function LegalView({ eyebrow, title, intro, sections }: { eyebrow: string; title: string; intro: string; sections: LegalSection[] }) {
  return (
    <PolicyLayout eyebrow={eyebrow} title={title} intro={intro} nav={sections.map((s) => ({ id: s.id, label: s.title }))}>
      {sections.map((s, i) => (
        <PolicySection key={s.id} id={s.id} number={String(i + 1).padStart(2, '0')} title={s.title}>
          {s.body.map((p, j) => (
            <p key={j}>{p}</p>
          ))}
        </PolicySection>
      ))}
    </PolicyLayout>
  )
}
