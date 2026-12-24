'use client'

import { useState } from 'react'
import { Btn, Card, Input, Select, Textarea, Toggle, confirmAction } from './ui'
import { Section, SaveBar, useSection } from './SettingsAdmin'
import { INDIA_STATES } from '@/lib/india'
import { rangeLabel } from '@/lib/delivery'
import { api, ApiError } from '@/lib/api'
import { cn } from '@/lib/format'
import type { DeliveryEstimate, DeliveryRule, DeliverySettings } from '@/types/commerce'

const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const STATES = Object.entries(INDIA_STATES).sort((a, b) => a[1].localeCompare(b[1]))
const hourLabel = (h: number) => (h === 24 ? 'No cut-off' : h === 0 ? 'Midnight (always the next day)' : h === 12 ? '12 noon' : h < 12 ? `${h} am` : `${h - 12} pm`)
const split = (v: string) => v.split(/[\s,;]+/).filter(Boolean)

/** A list typed as text: what was typed stays on screen (commas and all) while it still means the saved list. */
function ListField({ label, value, onChange, error, hint, placeholder }: { label: string; value: string[]; onChange: (v: string[]) => void; error?: string; hint?: string; placeholder?: string }) {
  const [text, setText] = useState(value.join(', '))
  const shown = split(text).join() === value.join() ? text : value.join(', ')
  return (
    <Textarea
      label={label}
      rows={2}
      value={shown}
      error={error}
      hint={hint}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value)
        onChange(split(e.target.value))
      }}
    />
  )
}

/** The first message for a field or anything inside it ("rules.0.pins.3"). */
const errorAt = (err: Record<string, string>, path: string) => err[path] ?? Object.entries(err).find(([k]) => k.startsWith(`${path}.`))?.[1]

/** Settings → Delivery dates: how long parcels take to each part of India, for the PIN code check on products. */
export function DeliveryForm({ initial }: { initial: DeliverySettings }) {
  const s = useSection('delivery', initial)
  const d = s.draft
  const set = (patch: Partial<DeliverySettings>) => s.setDraft({ ...d, ...patch })
  const num = (v: string) => Math.max(0, Math.round(Number(v) || 0))
  const setRule = (i: number, patch: Partial<DeliveryRule>) => set({ rules: d.rules.map((r, j) => (j === i ? { ...r, ...patch } : r)) })
  // A state belongs to one rule: choosing it here takes it out of the others.
  const toggleState = (i: number, code: string) =>
    set({ rules: d.rules.map((r, j) => ({ ...r, states: j === i && !r.states.includes(code) ? [...r.states, code] : r.states.filter((c) => c !== code) })) })
  const uncovered = STATES.filter(([code]) => !d.rules.some((r) => r.states.includes(code)))

  return (
    <>
      <Card>
        <Section title="Delivery date check" description="A box on every product where the shopper types a PIN code and sees the estimated delivery date. All 19,586 PIN codes of India are built in.">
          <Toggle checked={d.enabled} onChange={(enabled) => set({ enabled })} label="Show “Estimated delivery date”" description="On the product page and on every product card, to shoppers buying in rupees." />
          <Input label="Ships from" value={d.shipsFrom} maxLength={60} error={s.err.shipsFrom} onChange={(e) => set({ shipsFrom: e.target.value })} hint="Shown to shoppers. If you move, change the days below too." wrapClassName="max-w-sm" />
          <TryPin dirty={s.dirty} />
        </Section>
        <Section title="Counting the days" description="Delivery days are working days, counted in India time.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Orders placed after this time count from the next working day" value={d.cutoffHour} error={s.err.cutoffHour} onChange={(e) => set({ cutoffHour: Number(e.target.value) })}>
              {Array.from({ length: 25 }, (_, h) => (
                <option key={h} value={h}>
                  {hourLabel(h)}
                </option>
              ))}
            </Select>
            <Input label="Extra days to pack an order" type="number" min={0} max={30} value={d.packingDays} error={s.err.packingDays} onChange={(e) => set({ packingDays: num(e.target.value) })} hint="Added to every area below." />
          </div>
          <fieldset>
            <legend className="text-xs font-medium text-ink/70">Working days</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEEK.map((name, day) => {
                const on = d.workingDays.includes(day)
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set({ workingDays: on ? d.workingDays.filter((x) => x !== day) : [...d.workingDays, day].sort() })}
                    className={cn('h-8 rounded-full border px-3 text-xs transition-colors', on ? 'border-ink bg-ink text-ivory' : 'border-ink/15 bg-white text-stone hover:border-ink/40')}
                  >
                    {name}
                  </button>
                )
              })}
            </div>
            {errorAt(s.err, 'workingDays') ? <p className="mt-2 text-xs text-error">{errorAt(s.err, 'workingDays')}</p> : null}
          </fieldset>
          <Holidays value={d.holidays} error={errorAt(s.err, 'holidays')} onChange={(holidays) => set({ holidays })} />
        </Section>
        <Section title="Days for each area" description="Choose the states, and how many working days a parcel takes. PIN codes win over states, so one city can be faster or slower than the rest of its state.">
          {d.rules.map((r, i) => (
            <div key={i} className="space-y-4 rounded-xl border border-ink/10 p-4">
              <div className="flex items-start gap-3">
                <Input label="Area name (only you see it)" value={r.name} maxLength={60} error={s.err[`rules.${i}.name`]} onChange={(e) => setRule(i, { name: e.target.value })} wrapClassName="flex-1" />
                <Btn size="sm" variant="ghost" className="mt-6 text-error" onClick={() => confirmAction(`Remove the area “${r.name || 'Untitled'}”?`) && set({ rules: d.rules.filter((_, j) => j !== i) })}>
                  Remove
                </Btn>
              </div>
              <Toggle checked={r.deliver} onChange={(deliver) => setRule(i, { deliver })} label="We deliver here" description="Off: shoppers with these PIN codes read that you do not deliver there yet." />
              {r.deliver ? (
                <div className="grid max-w-sm grid-cols-2 gap-4">
                  <Input label="From (working days)" type="number" min={0} max={60} value={r.minDays} error={s.err[`rules.${i}.minDays`]} onChange={(e) => setRule(i, { minDays: num(e.target.value) })} />
                  <Input label="To (working days)" type="number" min={0} max={60} value={r.maxDays} error={s.err[`rules.${i}.maxDays`]} onChange={(e) => setRule(i, { maxDays: num(e.target.value) })} />
                </div>
              ) : null}
              <fieldset>
                <legend className="text-xs font-medium text-ink/70">States ({r.states.length})</legend>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {STATES.map(([code, name]) => {
                    const on = r.states.includes(code)
                    const elsewhere = !on && d.rules.find((x) => x.states.includes(code))
                    return (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={on}
                        title={elsewhere ? `Now in “${elsewhere.name}”. Click to move it here.` : undefined}
                        onClick={() => toggleState(i, code)}
                        className={cn('h-7 rounded-full border px-2.5 text-[0.7rem] transition-colors', on ? 'border-ink bg-ink text-ivory' : elsewhere ? 'border-ink/10 text-ink/35 hover:border-ink/40' : 'border-ink/25 bg-white hover:border-ink/50')}
                      >
                        {name}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
              <ListField label="PIN codes (optional)" value={r.pins} error={errorAt(s.err, `rules.${i}.pins`)} onChange={(pins) => setRule(i, { pins })} placeholder="122001, 1220, 201" hint="Separated by commas. The first digits cover a whole area: 1220 is every PIN code starting with 1220." />
            </div>
          ))}
          <Btn size="sm" variant="outline" disabled={d.rules.length >= 40} onClick={() => set({ rules: [...d.rules, { name: '', states: [], pins: [], minDays: d.otherMinDays, maxDays: d.otherMaxDays, deliver: true }] })}>
            Add an area
          </Btn>
          <div className="rounded-xl bg-ink/[0.02] p-4">
            <p className="text-sm font-medium">Everywhere else</p>
            <p className="mt-0.5 text-xs text-stone">{uncovered.length ? `Used for: ${uncovered.map(([, name]) => name).join(', ')}.` : 'Every state is in an area above, so this is not used now.'}</p>
            <div className="mt-3 grid max-w-sm grid-cols-2 gap-4">
              <Input label="From (working days)" type="number" min={0} max={60} value={d.otherMinDays} error={s.err.otherMinDays} onChange={(e) => set({ otherMinDays: num(e.target.value) })} />
              <Input label="To (working days)" type="number" min={0} max={60} value={d.otherMaxDays} error={s.err.otherMaxDays} onChange={(e) => set({ otherMaxDays: num(e.target.value) })} />
            </div>
          </div>
        </Section>
      </Card>
      <SaveBar dirty={s.dirty} busy={s.busy} onSave={s.save} onReset={s.reset} />
    </>
  )
}

function Holidays({ value, error, onChange }: { value: string[]; error?: string; onChange: (v: string[]) => void }) {
  const [date, setDate] = useState('')
  return (
    <div>
      <div className="flex items-end gap-2">
        <Input label="Holidays (no delivery)" type="date" value={date} error={error} onChange={(e) => setDate(e.target.value)} wrapClassName="w-52" />
        <Btn
          variant="outline"
          disabled={!date || value.includes(date)}
          onClick={() => {
            onChange([...value, date].sort())
            setDate('')
          }}
        >
          Add
        </Btn>
      </div>
      {value.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {value.map((h) => (
            <li key={h} className="flex items-center gap-2 rounded-full border border-ink/15 bg-white py-1 pl-3 pr-1.5 text-xs">
              {rangeLabel(h, h)} {h.slice(0, 4)}
              <button type="button" aria-label={`Remove ${h}`} onClick={() => onChange(value.filter((x) => x !== h))} className="grid h-5 w-5 place-items-center rounded-full hover:bg-ink/10">
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/** Asks the shop itself, so the owner sees exactly what a shopper would (from the saved settings). */
function TryPin({ dirty }: { dirty: boolean }) {
  const [pin, setPin] = useState('')
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  async function look() {
    setBusy(true)
    try {
      const { estimate: e } = await api<{ estimate: DeliveryEstimate }>('/api/delivery', { body: { pin } })
      setAnswer(e.deliver ? `${e.pin}, ${e.place}: ${rangeLabel(e.from, e.to)} (${e.minDays}–${e.maxDays} working days).` : `${e.pin}, ${e.place}: shoppers read that you do not deliver there yet.`)
    } catch (err) {
      setAnswer(err instanceof ApiError ? err.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className="rounded-xl bg-ink/[0.02] p-4"
      onSubmit={(e) => {
        e.preventDefault()
        void look()
      }}
    >
      <div className="flex items-end gap-2">
        <Input label="Try a PIN code" inputMode="numeric" maxLength={7} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="110001" wrapClassName="w-40" />
        <Btn type="submit" variant="outline" loading={busy} disabled={!pin.trim()}>
          Check
        </Btn>
      </div>
      <p role="status" className="mt-2 text-xs text-stone">
        {answer || 'See what a shopper with this PIN code reads.'}
        {dirty ? ' Save your changes first: this uses the saved settings.' : ''}
      </p>
    </form>
  )
}
