// SVG drawings for the band: progress rows with a dotted fill and a pill, and ring gauges.
// Pure functions of their inputs, returning markup for the Svg element. Colors are raw hex
// (an SVG cannot read theme keys), tuned for dark themes.

export const INK = {
  text: '#eceef2',
  muted: '#a9afba',
  faint: '#6b7280',
  purple: '#9d8cfa',
  green: '#34b27d',
  red: '#f0566a',
  amber: '#f2a24a',
  blue: '#5b8def',
  orange: '#e8835f',
} as const

// Tiles, tracks and the lit row: a translucent gray, so it sits one step above whatever ground
// the app paints (its stock dark, a theme mod's, a code theme's).
const RAISED = 'fill="#8b93a1" fill-opacity="0.2"'

const FONT = "Inter, 'Segoe UI', system-ui, sans-serif"

// How wide to draw per layout column. A column is about 8 CSS pixels; drawing a little wider
// than the slot shrinks everything by the same tenth, down to the app's own small text.
const COLUMN = 8.9

/** The width to draw at, so a drawing is laid out for its slot instead of being stretched to it. */
export function slotWidth(columns: number | undefined, fallback: number, min: number): number {
  // The app reports one column until it has measured the slot.
  if (columns === undefined || columns < 10) return fallback

  return Math.max(min, Math.min(1600, Math.round(columns * COLUMN)))
}

// Text on a filled pill: dark on the bright accents, white on the dim ones.
function onFill(color: string): string {
  const [r, g, b] = [1, 3, 5].map(at => {
    const v = parseInt(color.slice(at, at + 2), 16) / 255

    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]

  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#15171c' : '#ffffff'
}

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// A rough text width in pixels, good enough to size a pill and lay out a row.
function textWidth(text: string, size: number, bold = false): number {
  let units = 0

  for (const ch of text) {
    units += /[฀-๿]/.test(ch) ? 0.5 : /[ ilIjtfr.,:'·|/()-]/.test(ch) ? 0.36 : /[mwMW%]/.test(ch) ? 0.85 : 0.57
  }

  return units * size * (bold ? 1.06 : 1)
}

function clip(text: string, size: number, max: number): string {
  if (textWidth(text, size, true) <= max) return text
  let out = text

  while (out.length > 1 && textWidth(`${out}…`, size, true) > max) out = out.slice(0, -1)

  return `${out}…`
}

// An accent as small text on its own tint: a third of the way to white, so it stays readable.
function lighter(color: string): string {
  return `#${[1, 3, 5].map(at => Math.round(parseInt(color.slice(at, at + 2), 16) * 0.66 + 255 * 0.34).toString(16).padStart(2, '0')).join('')}`
}

export type BarRow = {
  /** The row's name, left of the bar. */
  label: string
  /** The mark before the name: a dot while running, a tick when done, a bang when something failed. */
  mark: 'dot' | 'tick' | 'bang'
  /** 0 to 1. */
  fraction: number
  /** The pill: a bold word, then a count such as "3/5". */
  pillWord: string
  pillCount: string
  pillIcon?: 'tick' | 'cross'
  color: string
  /** How many equal parts the bar is cut into, drawn as tick marks. */
  parts: number
  /** The text at the far right; a percentage by default. */
  right?: string
}

let serial = 0

export function barRows(rows: BarRow[], width = 900): string {
  const rowH = 36
  const height = rows.length * rowH + 4
  const x0 = Math.round(Math.max(120, Math.min(300, width * 0.32)))
  const x1 = width - 64
  const span = x1 - x0
  const body: string[] = []
  const defs: string[] = []

  rows.forEach((row, i) => {
    const id = `p${(serial += 1)}`
    const y = 2 + i * rowH
    const mid = y + 16
    const f = Math.max(0, Math.min(1, row.fraction))
    const fillW = Math.max(f > 0 ? 24 : 0, span * f)
    const markColor = row.mark === 'bang' ? INK.red : row.mark === 'tick' ? INK.green : row.color

    defs.push(
      `<pattern id="${id}d" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="3.4" height="3.4" rx="0.6" fill="${row.color}"/></pattern>`,
      `<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="1" stop-color="#fff" stop-opacity="0.95"/></linearGradient>`,
      `<mask id="${id}m"><rect x="${x0}" y="${y + 5}" width="${fillW}" height="22" fill="url(#${id}g)"/></mask>`,
      `<clipPath id="${id}c"><rect x="${x0}" y="${y + 5}" width="${span}" height="22" rx="11"/></clipPath>`,
    )

    // The mark and the name.
    if (row.mark === 'dot') body.push(`<circle cx="9" cy="${mid}" r="5" fill="${markColor}"/>`)
    else if (row.mark === 'tick')
      body.push(`<path d="M3 ${mid} l4.5 4.5 l8 -9" fill="none" stroke="${markColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`)
    else body.push(`<text x="6" y="${mid + 6}" font-size="18" font-weight="800" fill="${markColor}">!</text>`)
    body.push(
      `<text x="26" y="${mid + 5}" font-size="14" font-weight="600" fill="${INK.text}">${esc(clip(row.label, 14, x0 - 38))}</text>`,
    )

    // The track, the dotted fill fading in from the left, and the tick marks.
    body.push(`<rect x="${x0}" y="${y + 5}" width="${span}" height="22" rx="11" ${RAISED}/>`)
    body.push(
      `<g clip-path="url(#${id}c)"><rect x="${x0}" y="${y + 5}" width="${fillW}" height="22" fill="url(#${id}d)" mask="url(#${id}m)"/></g>`,
    )

    for (let k = 1; k < row.parts; k += 1) {
      const tx = x0 + (span * k) / row.parts
      const inside = tx < x0 + fillW
      body.push(
        `<line x1="${tx}" y1="${y + 11}" x2="${tx}" y2="${y + 21}" stroke="${inside ? '#ffffff' : INK.faint}" stroke-opacity="${inside ? 0.55 : 0.8}" stroke-width="${inside ? 2 : 1.5}"/>`,
      )
    }

    // The pill sits at the end of the fill.
    const icon = row.pillIcon === undefined ? 0 : 18
    const pillW = 22 + icon + textWidth(row.pillWord, 13, true) + (row.pillCount === '' ? 0 : 7 + textWidth(row.pillCount, 13))
    const px = Math.max(x0, Math.min(x0 + fillW - pillW, x1 - pillW))
    body.push(`<rect x="${px}" y="${y + 3}" width="${pillW}" height="26" rx="13" fill="${row.color}"/>`)
    const ink = onFill(row.color)
    let tx = px + 11

    if (row.pillIcon === 'tick')
      body.push(`<path d="M${tx} ${mid} l4 4 l7.5 -8.5" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`)
    if (row.pillIcon === 'cross')
      body.push(`<path d="M${tx + 1} ${mid - 5} l9 9 M${tx + 10} ${mid - 5} l-9 9" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`)
    tx += icon
    body.push(
      `<text x="${tx}" y="${mid + 4.5}" font-size="13" fill="${ink}"><tspan font-weight="700">${esc(row.pillWord)}</tspan><tspan dx="7" fill-opacity="0.85">${esc(row.pillCount)}</tspan></text>`,
    )

    body.push(
      `<text x="${width - 4}" y="${mid + 4.5}" font-size="13" text-anchor="end" fill="${INK.muted}">${esc(row.right ?? `${Math.round(f * 100)}%`)}</text>`,
    )
  })

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" font-family="${FONT}">` +
    `<defs>${defs.join('')}</defs>${body.join('')}</svg>`
  )
}

export type Gauge = {
  /** 0 to 100. */
  percent: number
  /** What is measured, after the percentage, such as "5h · resets in 4h 3m". */
  caption: string
  icon: 'clock' | 'calendar' | 'stack' | 'ci'
  /** A color of its own; absent, low is green and high red, as for usage. */
  color?: string
}

function gaugeColor(percent: number): string {
  return percent < 50 ? INK.green : percent < 80 ? INK.amber : INK.red
}

function iconPath(kind: Gauge['icon'], cx: number, cy: number): string {
  const s = `stroke="${INK.muted}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"`

  if (kind === 'clock') return `<circle cx="${cx}" cy="${cy}" r="7" ${s}/><path d="M${cx} ${cy - 4} V${cy} l3 2" ${s}/>`
  if (kind === 'calendar')
    return `<rect x="${cx - 7}" y="${cy - 6}" width="14" height="13" rx="2.5" ${s}/><path d="M${cx - 7} ${cy - 1.5} H${cx + 7} M${cx - 3.5} ${cy - 8} V${cy - 4} M${cx + 3.5} ${cy - 8} V${cy - 4}" ${s}/>`

  if (kind === 'ci') return `<path d="M${cx - 6} ${cy - 6} L${cx + 6} ${cy} L${cx - 6} ${cy + 6} Z" ${s}/>`

  return `<path d="M${cx - 7} ${cy - 4} L${cx} ${cy - 7.5} L${cx + 7} ${cy - 4} L${cx} ${cy - 0.5} Z M${cx - 7} ${cy + 0.5} L${cx} ${cy + 4} L${cx + 7} ${cy + 0.5} M${cx - 7} ${cy + 4.5} L${cx} ${cy + 8} L${cx + 7} ${cy + 4.5}" ${s}/>`
}

/** A ring gauge for each meter; a meter that does not fit starts a new line. */
export function gaugeRow(gauges: Gauge[], width = 900): string {
  const lineH = 32
  const r = 11
  const body: string[] = []
  let x = 4
  let cy = 19

  for (const g of gauges) {
    const pct = Math.max(0, Math.min(100, g.percent))
    const pctText = `${Math.round(pct)}%`
    const textAt = r * 2 + 9
    const caption = clip(g.caption, 13, Math.max(40, width - textAt - textWidth(pctText, 13, true) - 16))
    const total = textAt + textWidth(pctText, 13, true) + 7 + textWidth(caption, 13)

    if (x + total > width - 4 && x > 4) {
      x = 4
      cy += lineH
    }

    const cx = x + r + 2
    const length = 2 * Math.PI * r
    const color = g.color ?? gaugeColor(pct)

    body.push(
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#8b93a1" stroke-opacity="0.3" stroke-width="2.6"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" ` +
        `stroke-dasharray="${((length * pct) / 100).toFixed(1)} ${length.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`,
      `<g transform="translate(${cx} ${cy}) scale(0.72)">${iconPath(g.icon, 0, 0)}</g>`,
      `<text x="${x + textAt}" y="${cy + 4.5}" font-size="13"><tspan font-weight="700" fill="${INK.text}">${pctText}</tspan>` +
        `<tspan dx="7" fill="${INK.muted}">${esc(caption)}</tspan></text>`,
    )
    x += total + 8
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${cy + 19}" width="100%" font-family="${FONT}">` +
    `${body.join('')}</svg>`
  )
}

/** "4h 3m", "6d 19h", "12m": the time left until an ISO timestamp. */
export function timeLeft(iso: string | undefined, now: number): string {
  if (iso === undefined) return ''
  const ms = Date.parse(iso) - now

  if (Number.isNaN(ms) || ms <= 0) return ''
  const minutes = Math.floor(ms / 60000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes % 60}m`

  return `${minutes}m`
}

const SIDE = 400

/** A row of stat tiles, such as Cost, Tokens and Time. */
export function statTiles(tiles: { label: string; value: string }[], width = SIDE): string {
  const gap = 8
  const w = (width - gap * (tiles.length - 1)) / tiles.length
  const body = tiles.map((t, i) => {
    const x = i * (w + gap)

    return (
      `<rect x="${x + 1}" y="1" width="${w - 2}" height="58" rx="10" ${RAISED}/>` +
      `<text x="${x + 12}" y="22" font-size="12" fill="${INK.muted}">${esc(t.label)}</text>` +
      `<text x="${x + 12}" y="45" font-size="17" font-weight="700" fill="${INK.text}">${esc(clip(t.value, 17, w - 18))}</text>`
    )
  })

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 60" width="100%" font-family="${FONT}">${body.join('')}</svg>`
}

export type StackRow = BarRow & {
  /** Under the name: a status word, then plain details. */
  status?: { text: string; color: string }
  details?: string
  /** Short lines under the status, such as a phase's steps. */
  lines?: string[]
  /** A pass criterion, drawn last. */
  criteria?: string
}

// One wrapped line per ~width, cut at spaces; Thai has none, so it is cut by length.
function wrap(text: string, size: number, max: number, limit: number): string[] {
  const out: string[] = []
  let rest = text

  while (rest !== '' && out.length < limit) {
    if (textWidth(rest, size) <= max) {
      out.push(rest)
      break
    }

    let cut = rest.length

    while (cut > 1 && textWidth(rest.slice(0, cut), size) > max) cut -= 1
    const space = rest.lastIndexOf(' ', cut)
    const at = space > cut * 0.5 ? space : cut
    out.push(rest.slice(0, at).trimEnd())
    rest = rest.slice(at).trimStart()
  }

  if (rest !== '' && out.length === limit && !out[limit - 1].endsWith(rest)) out[limit - 1] = clip(`${out[limit - 1]} ${rest}`, size, max)

  return out
}

/** Rows stacked for a narrow pane: name, status, steps, then a full-width bar with its pill. */
export function stackRows(rows: StackRow[], width = SIDE): string {
  const body: string[] = []
  const defs: string[] = []
  let y = 4

  for (const row of rows) {
    const id = `s${(serial += 1)}`
    const f = Math.max(0, Math.min(1, row.fraction))
    const markColor = row.mark === 'bang' ? INK.red : row.mark === 'tick' ? INK.green : row.color
    const top = y

    // Name, with its mark.
    if (row.mark === 'dot') body.push(`<circle cx="9" cy="${y + 13}" r="5" fill="${markColor}"/>`)
    else if (row.mark === 'tick')
      body.push(`<path d="M3 ${y + 13} l4.5 4.5 l8 -9" fill="none" stroke="${markColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`)
    else body.push(`<text x="5" y="${y + 19}" font-size="18" font-weight="800" fill="${markColor}">!</text>`)

    for (const line of wrap(row.label, 14, width - 30, 2)) {
      body.push(`<text x="26" y="${y + 19}" font-size="14" font-weight="700" fill="${INK.text}">${esc(line)}</text>`)
      y += 21
    }

    if (row.status !== undefined || row.details !== undefined) {
      const status = row.status === undefined ? '' : `<tspan fill="${row.status.color}" font-weight="600">${esc(row.status.text)}</tspan>`
      const details = row.details === undefined ? '' : `<tspan dx="8" fill="${INK.muted}">${esc(clip(row.details, 12.5, width - 110))}</tspan>`
      body.push(`<text x="26" y="${y + 15}" font-size="12.5">${status}${details}</text>`)
      y += 22
    }

    for (const line of (row.lines ?? []).slice(0, 4)) {
      for (const part of wrap(line, 12.5, width - 50, 2)) {
        body.push(`<text x="40" y="${y + 15}" font-size="12.5" fill="${INK.muted}">${esc(part)}</text>`)
        y += 17
      }
    }

    if ((row.lines ?? []).length > 4) {
      body.push(`<text x="40" y="${y + 15}" font-size="12.5" fill="${INK.muted}">+${(row.lines ?? []).length - 4} more</text>`)
      y += 19
    }

    if (row.criteria !== undefined) {
      const lines = wrap(row.criteria, 12.5, width - 118, 2)
      body.push(`<text x="40" y="${y + 15}" font-size="12.5" font-weight="600" fill="${INK.amber}">เกณฑ์ผ่าน</text>`)
      lines.forEach((line, k) => {
        body.push(`<text x="106" y="${y + 15 + k * 17}" font-size="12.5" fill="${INK.muted}">${esc(line)}</text>`)
      })
      y += 17 * lines.length
    }

    // The bar.
    const bx0 = 26
    const bx1 = width - 56
    const span = bx1 - bx0
    const fillW = Math.max(f > 0 ? 24 : 0, span * f)
    const by = y + 8

    defs.push(
      `<pattern id="${id}d" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="3.4" height="3.4" rx="0.6" fill="${row.color}"/></pattern>`,
      `<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="1" stop-color="#fff" stop-opacity="0.95"/></linearGradient>`,
      `<mask id="${id}m"><rect x="${bx0}" y="${by}" width="${fillW}" height="22" fill="url(#${id}g)"/></mask>`,
      `<clipPath id="${id}c"><rect x="${bx0}" y="${by}" width="${span}" height="22" rx="11"/></clipPath>`,
    )
    body.push(`<rect x="${bx0}" y="${by}" width="${span}" height="22" rx="11" ${RAISED}/>`)
    body.push(`<g clip-path="url(#${id}c)"><rect x="${bx0}" y="${by}" width="${fillW}" height="22" fill="url(#${id}d)" mask="url(#${id}m)"/></g>`)

    for (let k = 1; k < row.parts; k += 1) {
      const tx = bx0 + (span * k) / row.parts
      const inside = tx < bx0 + fillW
      body.push(`<line x1="${tx}" y1="${by + 5}" x2="${tx}" y2="${by + 17}" stroke="${inside ? '#ffffff' : INK.faint}" stroke-opacity="${inside ? 0.55 : 0.8}" stroke-width="${inside ? 2 : 1.5}"/>`)
    }

    const icon = row.pillIcon === undefined ? 0 : 18
    const pillW = 22 + icon + textWidth(row.pillWord, 13, true) + (row.pillCount === '' ? 0 : 7 + textWidth(row.pillCount, 13))
    const px = Math.max(bx0, Math.min(bx0 + fillW - pillW, bx1 - pillW))
    const pmid = by + 11
    body.push(`<rect x="${px}" y="${by - 2}" width="${pillW}" height="26" rx="13" fill="${row.color}"/>`)
    const ink = onFill(row.color)
    let tx = px + 11

    if (row.pillIcon === 'tick')
      body.push(`<path d="M${tx} ${pmid} l3.5 3.5 l6.5 -7.5" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`)
    if (row.pillIcon === 'cross')
      body.push(`<path d="M${tx + 1} ${pmid - 4.5} l8 8 M${tx + 9} ${pmid - 4.5} l-8 8" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`)
    tx += icon
    body.push(
      `<text x="${tx}" y="${pmid + 5}" font-size="13" fill="${ink}"><tspan font-weight="700">${esc(row.pillWord)}</tspan>` +
        (row.pillCount === '' ? '' : `<tspan dx="7" fill-opacity="0.85">${esc(row.pillCount)}</tspan>`) +
        `</text>`,
    )
    body.push(`<text x="${width - 4}" y="${pmid + 5}" font-size="13" text-anchor="end" fill="${INK.muted}">${esc(row.right ?? `${Math.round(f * 100)}%`)}</text>`)

    y = by + 22 + 22
    if (y - top < 10) y = top + 10
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${y}" width="100%" font-family="${FONT}">` +
    `<defs>${defs.join('')}</defs>${body.join('')}</svg>`
  )
}

export type BranchRow = {
  name: string
  isCurrent: boolean
  /** Unix seconds of the branch's last commit. */
  committedAt: number
  subject: string
  /** Short chips after the name, each with its own color. */
  chips: { text: string; color: string }[]
}

export function ago(seconds: number, nowMs: number): string {
  const s = Math.max(0, Math.floor(nowMs / 1000 - seconds))

  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  if (s < 86400 * 60) return `${Math.floor(s / 86400)}d`

  return `${Math.floor(s / (86400 * 30))}mo`
}

/** The branch list: name and age, the last commit's subject, then status chips. */
export function branchRows(rows: BranchRow[], nowMs: number, width = SIDE): string {
  const body: string[] = []
  const rowH = 56
  let y = 0

  for (const row of rows) {
    const mid = y + 18

    // The current branch is lit one soft step above the pane, in the same gray as the tiles.
    if (row.isCurrent) body.push(`<rect x="0" y="${y + 2}" width="${width}" height="${rowH - 6}" rx="8" ${RAISED}/>`)
    body.push(
      row.isCurrent
        ? `<circle cx="14" cy="${mid}" r="5" fill="${INK.purple}"/>`
        : `<circle cx="14" cy="${mid}" r="4.5" fill="none" stroke="${INK.faint}" stroke-width="1.6"/>`,
    )

    const age = ago(row.committedAt, nowMs)
    body.push(
      `<text x="30" y="${mid + 6}" font-size="14" font-weight="700" fill="${row.isCurrent ? INK.text : '#d3d7de'}">${esc(clip(row.name, 14, width - 80))}</text>`,
      `<text x="${width - 10}" y="${mid + 5}" font-size="12.5" text-anchor="end" fill="${INK.muted}">${esc(age)}</text>`,
    )

    // Chips first, then the commit subject in what room is left.
    let x = 30
    const cy = y + 32

    for (const chip of row.chips) {
      const w = textWidth(chip.text, 11.5, true) + 14

      if (x + w > width - 6) break
      body.push(
        `<rect x="${x}" y="${cy}" width="${w}" height="19" rx="9.5" fill="${chip.color}" fill-opacity="0.18" stroke="${chip.color}" stroke-opacity="0.55"/>`,
        `<text x="${x + 7}" y="${cy + 13.5}" font-size="11.5" font-weight="700" fill="${lighter(chip.color)}">${esc(chip.text)}</text>`,
      )
      x += w + 6
    }

    if (row.subject !== '' && width - x - 14 > 50) {
      body.push(`<text x="${x + 4}" y="${cy + 13.5}" font-size="11.5" fill="${INK.muted}">${esc(clip(row.subject, 11.5, width - x - 14))}</text>`)
    }

    y += rowH
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${Math.max(y, 10)}" width="100%" font-family="${FONT}">${body.join('')}</svg>`
}
