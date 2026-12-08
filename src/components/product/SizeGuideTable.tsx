'use client'

import Image from 'next/image'
import { useState } from 'react'
import { useSettings } from '@/components/providers/SettingsProvider'
import { chartFor, convertMeasure, measureKey, unitName, type MeasureKey } from '@/lib/size-guide'
import { cn } from '@/lib/format'
import type { SizeChart, SizeGuideSettings } from '@/types/commerce'

/**
 * The size guide as the owner set it in Admin → Settings → Size guide: the chart (a product's own, or
 * every chart on /size-guide), an inch / cm switch, how to measure with a drawing per measurement,
 * and the fit note.
 */
export default function SizeGuideTable({ chartId, all = false, highlight, className }: { chartId?: string | null; all?: boolean; highlight?: string | null; className?: string }) {
  const { sizeGuide } = useSettings()
  const first = chartFor(sizeGuide, chartId)
  const [picked, setPicked] = useState(first?.id ?? '')
  const chart = all ? (sizeGuide.charts.find((c) => c.id === picked) ?? first) : first
  const [unit, setUnit] = useState<'in' | 'cm' | null>(null)
  if (!chart) return null
  const shown = unit ?? chart.unit
  // The steps for the measurements in this chart, in the chart's order; others after them on /size-guide.
  const steps = howToFor(sizeGuide, chart, all)

  return (
    <div className={cn('min-w-0', className)}>
      {all && sizeGuide.charts.length > 1 ? (
        <div role="tablist" aria-label="Size charts" className="mb-5 flex flex-wrap gap-2">
          {sizeGuide.charts.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === chart.id}
              onClick={() => setPicked(c.id)}
              className={cn('rounded-full border px-4 py-1.5 text-sm transition-colors', c.id === chart.id ? 'border-ink bg-ink text-ivory' : 'border-ink/20 hover:border-ink/60')}
            >
              {c.name}
            </button>
          ))}
        </div>
      ) : null}
      <ChartTable chart={chart} unit={shown} highlight={highlight} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-stone">
        <p>
          {chart.kind === 'garment' ? 'Measurements of the piece' : 'Body measurements'}, in {unitName(shown)}.
        </p>
        <div className="flex items-center gap-1" role="group" aria-label="Unit">
          {(['in', 'cm'] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={shown === u}
              onClick={() => setUnit(u)}
              className={cn('rounded-full px-3 py-1 text-[0.72rem] uppercase tracking-[0.1em] transition-colors', shown === u ? 'bg-ink text-ivory' : 'text-ink hover:bg-ink/10')}
            >
              {u === 'in' ? 'Inch' : 'Cm'}
            </button>
          ))}
        </div>
      </div>

      {steps.length ? (
        <section className="mt-8">
          <h3 className="text-eyebrow text-stone">How to measure</h3>
          <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-4">
            {steps.map((h) => {
              const key = measureKey(h.label)
              return (
                <li key={h.label} className="flex gap-4 rounded-2xl border border-ink/10 p-4">
                  {h.image ? (
                    <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-parchment">
                      <Image src={h.image} alt={`How to measure: ${h.label}`} fill sizes="96px" className="object-cover" unoptimized={h.image.startsWith('/api/media/')} />
                    </span>
                  ) : key ? (
                    <MeasureDrawing measure={key} kind={chart.kind} className="h-24 w-24 shrink-0" />
                  ) : null}
                  <div className="min-w-0">
                    <p className="font-medium">{h.label}</p>
                    {h.text ? <p className="mt-1 text-sm leading-relaxed text-stone">{h.text}</p> : null}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {sizeGuide.fitNote ? <p className="mt-6 rounded-2xl bg-parchment/60 p-4 text-sm">{sizeGuide.fitNote}</p> : null}
    </div>
  )
}

/** The table: sizes down the side, measurements across, in the unit chosen. */
export function ChartTable({ chart, unit, highlight }: { chart: SizeChart; unit: 'in' | 'cm'; highlight?: string | null }) {
  const hl = highlight?.trim().toLowerCase()
  return (
    <div className="overflow-x-auto rounded-2xl border border-ink/10">
      <table className="w-full text-sm">
        <caption className="sr-only">
          {chart.name}: {chart.kind === 'garment' ? 'measurements of the piece' : 'body measurements'} in {unitName(unit)}
        </caption>
        <thead className="bg-ink/[0.03]">
          <tr>
            <th scope="col" className="px-2 py-3 sm:px-3 text-left text-eyebrow font-normal text-stone">
              Size
            </th>
            {chart.columns.map((c, i) => (
              <th key={i} scope="col" className="px-2 py-3 sm:px-3 text-center text-eyebrow font-normal text-stone">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((r) => (
            <tr key={r.size} className={cn('border-t border-ink/10', hl && hl === r.size.toLowerCase() && 'bg-gold/15')}>
              <th scope="row" className="px-2 py-3 sm:px-3 text-left font-mono font-normal">
                {r.size}
              </th>
              {chart.columns.map((_, i) => (
                <td key={i} className="px-2 py-3 sm:px-3 text-center font-mono tabular-nums">
                  {r.values[i] ? convertMeasure(r.values[i], chart.unit, unit) : '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function howToFor(guide: SizeGuideSettings, chart: SizeChart, all: boolean) {
  const cols = chart.columns.map((c) => c.toLowerCase())
  const inChart = cols.flatMap((c) => guide.howTo.filter((h) => h.label.toLowerCase() === c))
  if (!all) return inChart
  return [...inChart, ...guide.howTo.filter((h) => !inChart.includes(h))]
}

/**
 * A simple drawing of a jumper with the measurement marked: across the chest, from the shoulder to
 * the hem, shoulder to shoulder, down the sleeve, round the waist or the hips.
 */
export function MeasureDrawing({ measure, kind = 'garment', className }: { measure: MeasureKey; kind?: 'garment' | 'body'; className?: string }) {
  const lines: Record<MeasureKey, [number, number, number, number]> = {
    chest: [62, 92, 138, 92],
    length: [124, 38, 124, 176],
    shoulder: [62, 45, 138, 45],
    sleeve: [143, 48, 182, 140],
    waist: [62, 132, 138, 132],
    hips: [62, 166, 138, 166],
  }
  const [x1, y1, x2, y2] = lines[measure]
  // Short ticks across each end of the line.
  const len = Math.hypot(x2 - x1, y2 - y1)
  const nx = (-(y2 - y1) / len) * 6
  const ny = ((x2 - x1) / len) * 6
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`Where to measure ${measure}`} className={cn('rounded-xl bg-parchment/70 text-ink', className)}>
      <path
        d="M84 30 Q100 44 116 30 L142 41 L186 142 L167 150 L140 92 L140 178 L60 178 L60 92 L33 150 L14 142 L58 41 Z"
        fill="currentColor"
        fillOpacity={kind === 'garment' ? 0.08 : 0.05}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeDasharray={kind === 'body' ? '5 4' : undefined}
      />
      <g stroke="var(--color-burgundy)" strokeWidth={3} strokeLinecap="round">
        <line x1={x1} y1={y1} x2={x2} y2={y2} />
        <line x1={x1 - nx} y1={y1 - ny} x2={x1 + nx} y2={y1 + ny} />
        <line x1={x2 - nx} y1={y2 - ny} x2={x2 + nx} y2={y2 + ny} />
      </g>
    </svg>
  )
}
