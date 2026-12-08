'use client'

import { useState } from 'react'
import { Btn, Card, Input, Select, Textarea, confirmAction } from './ui'
import { ImageField } from './ImagePicker'
import { Section, SaveBar, useSection } from './SettingsAdmin'
import { ChartTable, MeasureDrawing } from '@/components/product/SizeGuideTable'
import { SIZE_LIMITS, chartId, convertMeasure, measureKey, unitName } from '@/lib/size-guide'
import { cn } from '@/lib/format'
import type { SizeChart, SiteSettings } from '@/types/commerce'

type Guide = SiteSettings['sizeGuide']

/**
 * Settings → Size guide: the charts (sizes down, measurements across), how to measure, and the fit
 * note. Product pages show the chart the product picks (Products → the product → Size chart).
 */
export function SizeGuideForm({ initial }: { initial: Guide }) {
  const s = useSection('sizeGuide', initial)
  const d = s.draft
  const [active, setActive] = useState(0)
  const [preview, setPreview] = useState<'in' | 'cm' | null>(null)
  const [paste, setPaste] = useState('')
  const [pasteError, setPasteError] = useState<string | null>(null)
  const i = Math.min(active, d.charts.length - 1)
  const chart = d.charts[i]
  const setGuide = (patch: Partial<Guide>) => s.setDraft({ ...d, ...patch })
  const setChart = (patch: Partial<SizeChart>) => setGuide({ charts: d.charts.map((c, j) => (j === i ? { ...c, ...patch } : c)) })
  const err = (path: string) => s.err[`charts.${i}.${path}`]

  const setColumn = (k: number, name: string) => setChart({ columns: chart.columns.map((c, j) => (j === k ? name : c)) })
  const addColumn = () => setChart({ columns: [...chart.columns, ''], rows: chart.rows.map((r) => ({ ...r, values: [...r.values, ''] })) })
  const removeColumn = (k: number) =>
    setChart({ columns: chart.columns.filter((_, j) => j !== k), rows: chart.rows.map((r) => ({ ...r, values: r.values.filter((_, j) => j !== k) })) })
  const setCell = (row: number, k: number, value: string) =>
    setChart({ rows: chart.rows.map((r, j) => (j === row ? { ...r, values: chart.columns.map((_, c) => (c === k ? value : (r.values[c] ?? ''))) } : r)) })
  const setSize = (row: number, size: string) => setChart({ rows: chart.rows.map((r, j) => (j === row ? { ...r, size } : r)) })
  const addRow = () => setChart({ rows: [...chart.rows, { size: '', values: chart.columns.map(() => '') }] })
  const removeRow = (row: number) => setChart({ rows: chart.rows.filter((_, j) => j !== row) })
  const moveRow = (row: number, by: -1 | 1) => {
    const rows = [...chart.rows]
    const to = row + by
    if (to < 0 || to >= rows.length) return
    ;[rows[row], rows[to]] = [rows[to], rows[row]]
    setChart({ rows })
  }

  const addChart = () => {
    const name = `Chart ${d.charts.length + 1}`
    const next: SizeChart = { ...chart, id: chartId(name, d.charts.map((c) => c.id)), name, rows: chart.rows.map((r) => ({ ...r, values: r.values.map(() => '') })) }
    setGuide({ charts: [...d.charts, next] })
    setActive(d.charts.length)
  }
  const removeChart = () => {
    if (d.charts.length < 2 || !confirmAction(`Delete the chart “${chart.name}”? Products that use it show the first chart instead.`)) return
    setGuide({ charts: d.charts.filter((_, j) => j !== i) })
    setActive(0)
  }
  const other = chart.unit === 'in' ? 'cm' : 'in'
  const convertAll = () =>
    setChart({ unit: other, rows: chart.rows.map((r) => ({ ...r, values: r.values.map((v) => convertMeasure(v, chart.unit, other)) })) })

  // A table copied from a spreadsheet (or typed): the first line is the headings, then one size per line.
  const usePasted = () => {
    const lines = paste
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => (l.includes('\t') ? l.split('\t') : l.includes(',') ? l.split(',') : l.split(/\s{2,}|\s(?=\d)/)).map((c) => c.trim()))
    if (lines.length < 2 || lines[0].length < 2) {
      setPasteError('Paste the headings on the first line (Size, Chest, Length …), then one line per size.')
      return
    }
    const columns = lines[0].slice(1).slice(0, SIZE_LIMITS.columns)
    const rows = lines.slice(1, SIZE_LIMITS.rows + 1).map((l) => ({ size: l[0], values: columns.map((_, k) => l[k + 1] ?? '') }))
    setChart({ columns, rows })
    setPaste('')
    setPasteError(null)
  }

  // How-to steps the chart's measurements still lack.
  const missingSteps = chart.columns.filter((c) => c.trim() && !d.howTo.some((h) => h.label.trim().toLowerCase() === c.trim().toLowerCase()))
  const setStep = (k: number, patch: Partial<Guide['howTo'][number]>) => setGuide({ howTo: d.howTo.map((h, j) => (j === k ? { ...h, ...patch } : h)) })

  return (
    <>
      <Card>
        <Section
          title="Size charts"
          description="Most shops need one. Add more for different cuts (e.g. men, women, kids); each product picks its chart under Products → the product → Size chart, and the size guide page shows them all."
        >
          <div className="flex flex-wrap items-center gap-2">
            {d.charts.map((c, j) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActive(j)}
                className={cn('rounded-full border px-4 py-1.5 text-sm', j === i ? 'border-ink bg-ink text-ivory' : 'border-ink/15 bg-white hover:border-ink/40')}
              >
                {c.name || 'Untitled'}
              </button>
            ))}
            {d.charts.length < SIZE_LIMITS.charts ? (
              <Btn size="sm" variant="ghost" onClick={addChart}>
                + Add a chart
              </Btn>
            ) : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Chart name" value={chart.name} error={err('name')} onChange={(e) => setChart({ name: e.target.value })} hint={i === 0 ? 'The first chart: used by every product that picks none.' : undefined} />
            <Select label="What is measured" value={chart.kind} onChange={(e) => setChart({ kind: e.target.value === 'body' ? 'body' : 'garment' })}>
              <option value="garment">The piece (garment)</option>
              <option value="body">The body (shopper measures themself)</option>
            </Select>
            <div>
              <Select label="Numbers are in" value={chart.unit} onChange={(e) => setChart({ unit: e.target.value === 'cm' ? 'cm' : 'in' })}>
                <option value="in">Inches</option>
                <option value="cm">Centimetres</option>
              </Select>
              <button type="button" onClick={convertAll} className="mt-1.5 pl-1 text-xs text-stone underline hover:text-ink">
                Convert the numbers to {unitName(other)}
              </button>
            </div>
          </div>
          {d.charts.length > 1 ? (
            <div>
              <Btn size="sm" variant="danger" onClick={removeChart}>
                Delete this chart
              </Btn>
            </div>
          ) : null}
        </Section>

        <Section
          title="Measurements and sizes"
          description={`Type a number or a range (e.g. 44 or 32–34) in ${unitName(chart.unit)}. Shoppers can switch between inches and centimetres; the numbers are converted for them.`}
        >
          <div className="overflow-x-auto rounded-xl ring-1 ring-ink/10">
            <table className="w-full min-w-[34rem] bg-white text-sm">
              <thead>
                <tr className="bg-ink/[0.03]">
                  <th className="w-24 px-2 py-2 text-left text-xs font-medium text-stone">Size</th>
                  {chart.columns.map((c, k) => (
                    <th key={k} className="px-1 py-2">
                      <div className="flex items-center gap-1">
                        <input
                          aria-label={`Measurement ${k + 1}`}
                          value={c}
                          onChange={(e) => setColumn(k, e.target.value)}
                          placeholder="e.g. Chest"
                          className={cn('w-full min-w-0 rounded-lg border bg-white px-2 py-1.5 text-xs font-medium uppercase tracking-[0.06em]', err(`columns.${k}`) ? 'border-error' : 'border-ink/15')}
                        />
                        {chart.columns.length > 1 ? (
                          <button type="button" onClick={() => removeColumn(k)} className="rounded p-1 text-stone hover:bg-ink/10 hover:text-ink" aria-label={`Remove ${c || 'this measurement'}`}>
                            ×
                          </button>
                        ) : null}
                      </div>
                    </th>
                  ))}
                  <th className="w-24" />
                </tr>
              </thead>
              <tbody>
                {chart.rows.map((r, row) => (
                  <tr key={row} className="border-t border-ink/10">
                    <td className="px-2 py-1.5">
                      <input
                        aria-label={`Size ${row + 1}`}
                        value={r.size}
                        onChange={(e) => setSize(row, e.target.value.toUpperCase())}
                        placeholder="M"
                        className={cn('w-full rounded-lg border px-2 py-1.5 font-mono', err(`rows.${row}.size`) ? 'border-error' : 'border-ink/15')}
                      />
                    </td>
                    {chart.columns.map((_, k) => (
                      <td key={k} className="px-1 py-1.5">
                        <input
                          aria-label={`${r.size || `Size ${row + 1}`} ${chart.columns[k] || `measurement ${k + 1}`}`}
                          value={r.values[k] ?? ''}
                          onChange={(e) => setCell(row, k, e.target.value)}
                          inputMode="decimal"
                          className="w-full rounded-lg border border-ink/15 px-2 py-1.5 text-center font-mono tabular-nums"
                        />
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-1 text-right">
                      <button type="button" onClick={() => moveRow(row, -1)} disabled={row === 0} className="rounded p-1 text-stone hover:bg-ink/10 disabled:opacity-30" aria-label="Move up">
                        ↑
                      </button>
                      <button type="button" onClick={() => moveRow(row, 1)} disabled={row === chart.rows.length - 1} className="rounded p-1 text-stone hover:bg-ink/10 disabled:opacity-30" aria-label="Move down">
                        ↓
                      </button>
                      {chart.rows.length > 1 ? (
                        <button type="button" onClick={() => removeRow(row)} className="rounded p-1 text-stone hover:bg-ink/10 hover:text-error" aria-label={`Remove size ${r.size}`}>
                          ×
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {err('rows') || err('columns') ? <p className="text-xs text-error">{err('rows') ?? err('columns')}</p> : null}
          {Object.entries(s.err)
            .filter(([k]) => k.startsWith(`charts.${i}.rows.`) && k.endsWith('.size'))
            .slice(0, 1)
            .map(([k, m]) => (
              <p key={k} className="text-xs text-error">
                {m}
              </p>
            ))}
          <div className="flex flex-wrap gap-2">
            {chart.rows.length < SIZE_LIMITS.rows ? (
              <Btn size="sm" variant="outline" onClick={addRow}>
                + Add a size
              </Btn>
            ) : null}
            {chart.columns.length < SIZE_LIMITS.columns ? (
              <Btn size="sm" variant="outline" onClick={addColumn}>
                + Add a measurement
              </Btn>
            ) : null}
          </div>
          <details className="rounded-xl bg-ink/[0.03] p-3 text-sm">
            <summary className="cursor-pointer text-xs font-medium">Paste a table instead (from Excel or Google Sheets)</summary>
            <Textarea
              label="Table"
              rows={5}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder={'Size\tChest\tLength\tShoulder\tSleeve\nXS\t44\t25.5\t22.5\t21.5\nS\t46\t26\t23.25\t21.75'}
              hint="First line: the headings. Then one line per size. It replaces this chart's table."
              wrapClassName="mt-3"
            />
            {pasteError ? <p className="mt-1 text-xs text-error">{pasteError}</p> : null}
            <Btn size="sm" className="mt-2" onClick={usePasted} disabled={!paste.trim()}>
              Use this table
            </Btn>
          </details>
        </Section>

        <Section title="Preview" description="What shoppers see on the product page (the size they picked is highlighted).">
          <div>
            <ChartTable chart={chart} unit={preview ?? chart.unit} highlight={chart.rows[1]?.size} />
            <div className="mt-2 flex gap-1">
              {(['in', 'cm'] as const).map((u) => (
                <button key={u} type="button" onClick={() => setPreview(u)} className={cn('rounded-full px-3 py-1 text-xs', (preview ?? chart.unit) === u ? 'bg-ink text-ivory' : 'hover:bg-ink/10')}>
                  {u === 'in' ? 'Inch' : 'Cm'}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section
          title="How to measure"
          description="One step per measurement, shown under the table with a drawing. Chest, Length, Shoulder, Sleeve, Waist and Hips have a built-in drawing; upload your own photo or drawing to use it instead."
        >
          {d.howTo.map((h, k) => {
            const key = measureKey(h.label)
            return (
              <div key={k} className="grid gap-3 rounded-xl border border-ink/10 bg-white p-4 sm:grid-cols-[1fr_auto]">
                <div className="space-y-3">
                  <Input label="Measurement" value={h.label} error={s.err[`howTo.${k}.label`]} onChange={(e) => setStep(k, { label: e.target.value })} hint="Use the same name as the table heading." />
                  <Textarea label="How to measure it" rows={2} value={h.text} error={s.err[`howTo.${k}.text`]} onChange={(e) => setStep(k, { text: e.target.value })} />
                  <ImageField label="Own photo or drawing (optional)" aspect="aspect-square" value={h.image} onChange={(v) => setStep(k, { image: v })} />
                </div>
                <div className="flex flex-col items-end justify-between gap-3">
                  {!h.image && key ? <MeasureDrawing measure={key} className="h-28 w-28" /> : <span />}
                  <Btn size="sm" variant="ghost" onClick={() => setGuide({ howTo: d.howTo.filter((_, j) => j !== k) })}>
                    Remove
                  </Btn>
                </div>
              </div>
            )
          })}
          <div className="flex flex-wrap gap-2">
            {d.howTo.length < SIZE_LIMITS.howTo
              ? missingSteps.slice(0, SIZE_LIMITS.howTo - d.howTo.length).map((c) => (
                  <Btn key={c} size="sm" variant="outline" onClick={() => setGuide({ howTo: [...d.howTo, { label: c, text: chart.kind === 'garment' ? (STEP_TEXT[measureKey(c) ?? ''] ?? '') : '', image: '' }] })}>
                    + Add a step for {c}
                  </Btn>
                ))
              : null}
            {d.howTo.length < SIZE_LIMITS.howTo ? (
              <Btn size="sm" variant="ghost" onClick={() => setGuide({ howTo: [...d.howTo, { label: '', text: '', image: '' }] })}>
                + Add a step
              </Btn>
            ) : null}
          </div>
        </Section>

        <Section title="Fit note" description="A line of advice under the table. Leave it empty to show none.">
          <Textarea label="Fit note" rows={3} value={d.fitNote} error={s.err.fitNote} onChange={(e) => setGuide({ fitNote: e.target.value })} />
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

/** Starting words for a new step, by measurement (garment measurements, laid flat). */
const STEP_TEXT: Record<string, string> = {
  chest: 'Lay the piece flat. Measure straight across, 1 inch below the armholes, and double it.',
  length: 'From the highest point of the shoulder, next to the collar, straight down to the hem.',
  shoulder: 'Straight across the back, from one shoulder seam to the other.',
  sleeve: 'From the shoulder seam down the outside of the sleeve to the end of the cuff.',
  waist: 'Lay the piece flat. Measure straight across at the narrowest point, and double it.',
  hips: 'Lay the piece flat. Measure straight across at the hem, and double it.',
}
