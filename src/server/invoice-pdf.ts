import 'server-only'
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import type { Invoice, InvoiceParty } from '@/types/commerce'
import { amountInWords, taxSummary } from '@/lib/invoice'

/**
 * Draws a saved GST invoice as an A4 PDF, laid out like the shop's paper tax invoice: the seller and
 * the invoice references at the top, ship-to and bill-to, the goods with HSN, quantity, rate and
 * amount, the GST, the total in words, a tax summary by HSN and rate, then bank details, the
 * declaration and the signatory line. Long orders run onto more pages, with the table heading
 * repeated. A cancelled order's invoice is marked CANCELLED.
 *
 * The built-in PDF fonts only cover Western European letters, so anything else (another script, an
 * emoji) is printed as "?" rather than failing the whole invoice.
 */

const A4 = { w: 595.28, h: 841.89 }
const M = 28
const W = A4.w - 2 * M
const INK = rgb(0.09, 0.08, 0.07)
const GREY = rgb(0.4, 0.38, 0.36)
const RED = rgb(0.75, 0.12, 0.1)
const RULE = 0.6

/** Only characters the standard fonts can print (Windows-1252 letters); the rest become "?". */
export function printable(s: string | null | undefined): string {
  return (s ?? '')
    .normalize('NFKC')
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, '-')
    .replace(/…/g, '...')
    .replace(/₹/g, 'Rs.')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?')
}

const money = (n: number) => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%`
const day = (iso: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(iso))

interface Fonts {
  regular: PDFFont
  bold: PDFFont
}

interface TextOpts {
  size?: number
  bold?: boolean
  color?: ReturnType<typeof rgb>
  align?: 'left' | 'right' | 'center'
  /** Box width for right/centre alignment. */
  width?: number
}

class Sheet {
  pages: PDFPage[] = []
  page!: PDFPage
  /** Distance from the top of the page. */
  y = M

  private doc: PDFDocument
  readonly f: Fonts

  constructor(doc: PDFDocument, f: Fonts) {
    this.doc = doc
    this.f = f
  }

  addPage() {
    this.page = this.doc.addPage([A4.w, A4.h])
    this.pages.push(this.page)
    this.y = M
  }

  font(bold?: boolean) {
    return bold ? this.f.bold : this.f.regular
  }

  width(s: string, size: number, bold?: boolean) {
    return this.font(bold).widthOfTextAtSize(printable(s), size)
  }

  text(s: string, x: number, top: number, o: TextOpts = {}) {
    const size = o.size ?? 9
    const t = printable(s)
    if (!t) return
    const w = this.width(t, size, o.bold)
    const box = o.width ?? 0
    const dx = o.align === 'right' ? box - w : o.align === 'center' ? (box - w) / 2 : 0
    this.page.drawText(t, { x: x + dx, y: A4.h - top - size * 0.8, size, font: this.font(o.bold), color: o.color ?? INK })
  }

  /** Words wrapped to fit `width`; a single word too long for it is cut. */
  wrap(s: string, width: number, size: number, bold?: boolean): string[] {
    const out: string[] = []
    for (const para of printable(s).split(/\s{2,}|\n/)) {
      let line = ''
      for (const word of para.split(' ').filter(Boolean)) {
        let w = word
        while (this.width(w, size, bold) > width && w.length > 1) {
          let cut = w.length - 1
          while (cut > 1 && this.width(w.slice(0, cut), size, bold) > width) cut--
          if (line) {
            out.push(line)
            line = ''
          }
          out.push(w.slice(0, cut))
          w = w.slice(cut)
        }
        const next = line ? `${line} ${w}` : w
        if (this.width(next, size, bold) <= width) line = next
        else {
          if (line) out.push(line)
          line = w
        }
      }
      if (line) out.push(line)
    }
    return out
  }

  hline(x1: number, x2: number, top: number) {
    this.page.drawLine({ start: { x: x1, y: A4.h - top }, end: { x: x2, y: A4.h - top }, thickness: RULE, color: INK })
  }

  vline(x: number, top: number, bottom: number) {
    this.page.drawLine({ start: { x, y: A4.h - top }, end: { x, y: A4.h - bottom }, thickness: RULE, color: INK })
  }

  box(x: number, top: number, w: number, h: number) {
    this.page.drawRectangle({ x, y: A4.h - top - h, width: w, height: h, borderColor: INK, borderWidth: RULE })
  }

  get bottom() {
    return A4.h - M - 18
  }
}

/** A party's block: label, name, address lines, GSTIN, state. Returns its height. */
function party(s: Sheet, label: string, p: InvoiceParty, x: number, top: number, width: number, draw: boolean): number {
  let y = top + 5
  const put = (t: string, o: TextOpts = {}) => {
    const size = o.size ?? 9
    for (const line of s.wrap(t, width - 10, size, o.bold)) {
      if (draw) s.text(line, x + 5, y, o)
      y += size + 2.5
    }
  }
  if (label) put(label, { size: 8, color: GREY })
  if (label) y += 2
  put(p.name, { size: 10, bold: true })
  for (const l of p.lines) put(l)
  if (p.gstin) put(`GSTIN/UIN : ${p.gstin}`)
  put(`State : ${p.state}${p.stateCode ? `, Code : ${p.stateCode}` : ''}`)
  if (p.phone) put(`Contact : ${p.phone}`)
  if (p.email && !label) put(`E-Mail : ${p.email}`)
  return y - top + 4
}

/** Renders the invoice to PDF bytes. */
export async function renderInvoicePdf(inv: Invoice, opts: { cancelled?: boolean } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Tax invoice ${inv.number}`)
  doc.setAuthor(printable(inv.seller.name))
  doc.setCreator('Snug&Knot')
  doc.setProducer('Snug&Knot')
  doc.setCreationDate(new Date(inv.issuedAt))
  const s = new Sheet(doc, { regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) })
  s.addPage()

  // Title.
  s.text('Tax Invoice', M, s.y, { size: 13, bold: true, align: 'center', width: W })
  s.text('(Original for recipient)', M, s.y + 3, { size: 8.5, align: 'right', width: W })
  s.y += 20
  if (opts.cancelled) {
    s.text('CANCELLED', M, s.y - 2, { size: 11, bold: true, color: RED, align: 'center', width: W })
    s.y += 14
  }
  // Exports: the endorsement Rule 46 asks for, and the Letter of Undertaking reference.
  if (inv.endorsement) {
    for (const l of s.wrap(inv.endorsement, W, 8.5, true)) {
      s.text(l, M, s.y - 2, { size: 8.5, bold: true, align: 'center', width: W })
      s.y += 11
    }
    if (inv.lut) {
      s.text(`LUT ARN : ${inv.lut}`, M, s.y - 2, { size: 8.5, align: 'center', width: W })
      s.y += 11
    }
    s.y += 4
  }

  // Seller and the invoice references.
  const half = W / 2
  const quarter = W / 4
  const refs: [string, string][][] = [
    [['Invoice No.', inv.number], ['Dated', day(inv.issuedAt)]],
    [["Buyer's Order No.", inv.orderNumber], ['Dated', day(inv.orderDate)]],
    [['Mode/Terms of Payment', inv.paymentTerms], ['Other References', inv.paymentReference ?? '']],
    [['Place of Supply', inv.placeOfSupply], ['Destination', inv.shipTo.lines.at(-2) ?? '']],
  ]
  const refRow = 30
  const top = s.y
  const sellerH = party(s, '', inv.seller, M, top, half, false)
  const blockH = Math.max(sellerH, refs.length * refRow)
  party(s, '', inv.seller, M, top, half, true)
  s.box(M, top, W, blockH)
  s.vline(M + half, top, top + blockH)
  s.vline(M + half + quarter, top, top + refs.length * refRow)
  refs.forEach((row, i) => {
    const y = top + i * refRow
    if (i) s.hline(M + half, M + W, y)
    row.forEach(([label, value], j) => {
      const x = M + half + j * quarter + 4
      s.text(label, x, y + 4, { size: 7.5, color: GREY })
      s.text(s.wrap(value, quarter - 8, 8.5, true)[0] ?? '', x, y + 15, { size: 8.5, bold: true })
    })
  })
  if (refs.length * refRow < blockH) s.hline(M + half, M + W, top + refs.length * refRow)
  s.y = top + blockH

  // Ship to and bill to.
  {
    const t = s.y
    const h = Math.max(party(s, 'Consignee (Ship to) :', inv.shipTo, M, t, half, false), party(s, 'Buyer (Bill to) :', inv.buyer, M + half, t, half, false))
    party(s, 'Consignee (Ship to) :', inv.shipTo, M, t, half, true)
    party(s, 'Buyer (Bill to) :', inv.buyer, M + half, t, half, true)
    s.box(M, t, W, h)
    s.vline(M + half, t, t + h)
    s.y = t + h
  }

  // The goods.
  const cols = [
    { key: 'sl', label: 'Sl. No.', w: 32, align: 'center' as const },
    { key: 'desc', label: 'Description of Goods', w: 0, align: 'left' as const },
    { key: 'hsn', label: 'HSN/SAC', w: 52, align: 'center' as const },
    { key: 'qty', label: 'Quantity', w: 50, align: 'right' as const },
    { key: 'rate', label: 'Rate', w: 62, align: 'right' as const },
    { key: 'per', label: 'per', w: 28, align: 'center' as const },
    { key: 'amount', label: 'Amount', w: 80, align: 'right' as const },
  ]
  cols[1].w = W - cols.reduce((sum, c) => sum + c.w, 0)
  const xs: number[] = []
  cols.reduce((x, c) => (xs.push(x), x + c.w), M)
  const col = (k: string) => cols.findIndex((c) => c.key === k)
  const cell = (k: string, value: string, y: number, o: TextOpts = {}) => {
    const i = col(k)
    s.text(value, xs[i] + 4, y, { ...o, align: o.align ?? cols[i].align, width: cols[i].w - 8 })
  }

  let tableTop = s.y
  const header = () => {
    tableTop = s.y
    s.hline(M, M + W, s.y)
    cols.forEach((c, i) => s.text(c.label, xs[i] + 2, s.y + 7, { size: 8.5, bold: true, align: 'center', width: c.w - 4 }))
    s.y += 22
    s.hline(M, M + W, s.y)
  }
  const closeTable = () => {
    s.vline(M, tableTop, s.y)
    xs.slice(1).forEach((x) => s.vline(x, tableTop, s.y))
    s.vline(M + W, tableTop, s.y)
    s.hline(M, M + W, s.y)
  }
  const room = (h: number) => {
    if (s.y + h <= s.bottom) return
    closeTable()
    s.addPage()
    s.text(`Tax Invoice ${inv.number} (continued)`, M, s.y, { size: 9, bold: true })
    s.y += 16
    header()
  }

  header()
  s.y += 4
  inv.lines.forEach((l, i) => {
    const descW = cols[col('desc')].w - 8
    const title = s.wrap(l.description, descW, 9, true)
    const details = [...l.details, ...(l.tax > 0 ? [`GST ${pct(l.gstRate)}`] : [])].flatMap((d) => s.wrap(d, descW - 8, 8.5))
    const h = Math.max(title.length * 11.5 + details.length * 11 + 6, 18)
    room(h)
    const y = s.y
    cell('sl', l.shipping ? '' : `${i + 1}.`, y)
    title.forEach((t, j) => s.text(t, xs[col('desc')] + 4, y + j * 11.5, { size: 9, bold: true }))
    details.forEach((d, j) => s.text(d, xs[col('desc')] + 12, y + title.length * 11.5 + j * 11, { size: 8.5 }))
    cell('hsn', l.hsn, y)
    cell('qty', l.shipping ? '' : String(l.quantity), y, { bold: true })
    cell('rate', l.shipping ? '' : money(l.rate), y)
    cell('per', l.shipping ? '' : 'Pcs', y)
    cell('amount', money(l.taxable), y)
    s.y += h
  })

  // GST lines.
  const rates = [...new Set(inv.lines.filter((l) => l.tax > 0).map((l) => l.gstRate))]
  const one = rates.length === 1 ? rates[0] : null
  const taxRows: [string, number][] = inv.interState
    ? [[`IGST${one !== null ? ` @ ${pct(one)}` : ''}`, inv.igst]]
    : [
        [`CGST${one !== null ? ` @ ${pct(one / 2)}` : ''}`, inv.cgst],
        [`SGST${one !== null ? ` @ ${pct(one / 2)}` : ''}`, inv.sgst],
      ]
  room(taxRows.length * 14 + 10)
  s.y += 4
  for (const [label, amount] of taxRows) {
    cell('desc', label, s.y, { bold: true, align: 'right' })
    cell('amount', money(amount), s.y, { bold: true })
    s.y += 14
  }
  s.y += 4

  // Total.
  room(22)
  s.hline(M, M + W, s.y)
  cell('desc', 'Total', s.y + 6, { bold: true, align: 'right' })
  cell('qty', `${inv.quantity} Pcs`, s.y + 6, { bold: true })
  cell('amount', `${inv.currency === 'INR' ? '' : `${inv.currency} `}${money(inv.total)}`, s.y + 6, { bold: true, size: 9.5 })
  s.y += 22
  closeTable()

  // Everything below the table stays together on one page.
  const summary = taxSummary(inv)
  const declaration = s.wrap(inv.declaration, half - 12, 8)
  const bankLines = inv.bank.flatMap((b) => s.wrap(b, half - 12, 8))
  const signH = Math.max(70, (bankLines.length ? bankLines.length * 10 + 16 : 0) + declaration.length * 10 + 20)
  const tailH = 34 + 22 + (summary.length + 1) * 14 + 26 + signH + 20
  if (s.y + tailH > s.bottom) {
    s.addPage()
    s.text(`Tax Invoice ${inv.number} (continued)`, M, s.y, { size: 9, bold: true })
    s.y += 16
  }

  // Amount in words.
  {
    const t = s.y
    s.text('Amount Chargeable (in words)', M + 4, t + 4, { size: 8, color: GREY })
    s.text('E. & O.E', M, t + 4, { size: 8, color: GREY, align: 'right', width: W - 4 })
    const words = s.wrap(amountInWords(inv.total, inv.currency), W - 8, 9, true)
    words.forEach((w, i) => s.text(w, M + 4, t + 16 + i * 11, { bold: true }))
    const h = 20 + words.length * 11
    s.box(M, t, W, h)
    s.y = t + h
  }

  // Tax summary by HSN and rate.
  {
    const heads = inv.interState
      ? ['HSN/SAC', 'Taxable Value', 'IGST Rate', 'IGST Amount', 'Total Tax Amount']
      : ['HSN/SAC', 'Taxable Value', 'CGST Rate', 'CGST Amount', 'SGST Rate', 'SGST Amount', 'Total Tax Amount']
    const w = W / heads.length
    const t = s.y
    heads.forEach((h, i) => s.text(h, M + i * w + 2, t + 6, { size: 8, bold: true, align: 'center', width: w - 4 }))
    s.y += 20
    s.hline(M, M + W, s.y)
    const row = (vals: string[], bold = false) => {
      vals.forEach((v, i) => s.text(v, M + i * w + 4, s.y + 4, { size: 8.5, bold, align: i === 0 ? 'left' : 'right', width: w - 8 }))
      s.y += 14
    }
    for (const r of summary) {
      row(inv.interState ? [r.hsn, money(r.taxable), pct(r.rate), money(r.igst), money(r.tax)] : [r.hsn, money(r.taxable), pct(r.rate / 2), money(r.cgst), pct(r.rate / 2), money(r.sgst), money(r.tax)])
    }
    s.hline(M, M + W, s.y)
    const taxTotal = inv.cgst + inv.sgst + inv.igst
    row(inv.interState ? ['Total', money(inv.taxable), '', money(inv.igst), money(taxTotal)] : ['Total', money(inv.taxable), '', money(inv.cgst), '', money(inv.sgst), money(taxTotal)], true)
    s.box(M, t, W, s.y - t)
    heads.slice(1).forEach((_, i) => s.vline(M + (i + 1) * w, t, s.y))
    s.y += 4
    s.text(`Tax Amount (in words) : ${amountInWords(taxTotal, inv.currency)}`, M + 4, s.y + 2, { size: 8.5 })
    s.y += 18
  }

  // Bank details and declaration; signatory.
  {
    const t = s.y
    let y = t + 5
    if (bankLines.length) {
      s.text("Company's Bank Details", M + 4, y, { size: 8, bold: true })
      y += 11
      for (const b of bankLines) {
        s.text(b, M + 4, y, { size: 8 })
        y += 10
      }
      y += 5
    }
    if (declaration.length) {
      s.text('Declaration', M + 4, y, { size: 8, bold: true })
      y += 11
      for (const d of declaration) {
        s.text(d, M + 4, y, { size: 8 })
        y += 10
      }
    }
    const h = Math.max(signH, y - t + 4)
    s.text(`for ${inv.seller.name}`, M + half, t + 6, { size: 9, bold: true, align: 'right', width: half - 6 })
    s.text('Authorised Signatory', M + half, t + h - 16, { size: 8.5, align: 'right', width: half - 6 })
    s.box(M, t, W, h)
    s.vline(M + half, t, t + h)
    s.y = t + h
  }

  // Footer on every page.
  s.pages.forEach((p, i) => {
    s.page = p
    s.text('This is a computer generated invoice', M, A4.h - M - 10, { size: 7.5, color: GREY, align: 'center', width: W })
    if (s.pages.length > 1) s.text(`Page ${i + 1} of ${s.pages.length}`, M, A4.h - M - 10, { size: 7.5, color: GREY, align: 'right', width: W })
  })

  return doc.save()
}
