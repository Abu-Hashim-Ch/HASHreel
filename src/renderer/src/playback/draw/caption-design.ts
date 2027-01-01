// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The designed subtitles: a big word in a second font and colour, entrances
// of the whole line, words dimmed until they are said or coloured once they
// are, one word at a time, and the word animations that need more than a
// transform (letters, masks, cuts), and the boxes, strips and card behind them
// (caption-card.ts). Only a subtitle whose style asks for one
// of these comes here (hasDesign); every other one is drawn by captions.ts as
// it always was. Preview and export use this same code: everything depends on
// the time alone.
import type { Caption, CaptionStyle } from '../../types'
import { bigWordLines, bigWords } from '../../subtitles/key-line'
import { boilAt, captionFont, drawMarkerStroke, hash2, hexToRgba, inkOverMarker, penEase } from './captions'
import { cardInsets, drawCard, drawConfetti } from './caption-card'
import type { Ctx2D } from './core'

export type WordMotion = NonNullable<CaptionStyle['popup']['style']>

/** The word animations only this file draws. */
export const DESIGN_MOTIONS = [
  'drop', 'lean', 'rush', 'slam', 'hit', 'bounce', 'blurrise', 'maskup', 'wipe',
  'letters', 'letterfade', 'sprout', 'spread', 'flicker', 'slice', 'shine',
  'spin', 'stretch', 'swing', 'zoom', 'scramble', 'glitch', 'echo'
] as const satisfies readonly WordMotion[]
const NEW_MOTION: ReadonlySet<string> = new Set(DESIGN_MOTIONS)

/** Does this subtitle need the designed path? (Titles and shapes never do:
 *  they start as a copy of the subtitle style.) */
export function hasDesign(caption: Caption, style: CaptionStyle): boolean {
  if (caption.manual || caption.shape) return false
  return !!(
    style.keyWord?.enabled ||
    style.unsaid?.enabled ||
    style.said?.enabled ||
    style.oneWord ||
    style.card?.enabled ||
    style.strips?.enabled ||
    style.caret?.enabled ||
    style.confetti?.enabled ||
    (style.stack && style.stack !== 'none') ||
    (style.enter && style.enter.style !== 'none') ||
    (style.popup?.enabled && NEW_MOTION.has(style.popup.style ?? 'pop'))
  )
}

const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x))
const smooth = (x: number): number => {
  const p = clamp(x)
  return p * p * (3 - 2 * p)
}
const settle = (x: number): number => 1 - (1 - clamp(x)) ** 4
const over = (x: number, c = 1.5): number => {
  const p = clamp(x) - 1
  return 1 + (c + 1) * p ** 3 + c * p * p
}
/** A value through [time, value] points, eased between them. */
const through = (t: number, pts: readonly (readonly [number, number])[]): number => {
  if (t <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * smooth((t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))
  }
  return pts[pts.length - 1][1]
}

/** How a word stands at a moment: on top of its laid-out place. */
interface Pose {
  a?: number
  x?: number
  y?: number
  s?: number
  sx?: number
  sy?: number
  rot?: number
  skew?: number
  blur?: number
}

/** The animations that are one transform of the whole word; null: another kind. */
export function wordPose(motion: WordMotion, u: number, dur: number, size: number, time: number, i: number, bounce = 1): Pose | null {
  const p = clamp(u / dur)
  const e = smooth(p)
  const o = settle(p)
  const inv = 1 - e
  switch (motion) {
    case 'plain':
    case 'marker':
      return {}
    case 'pop':
      return { a: clamp(p * 2), s: 0.35 + 0.65 * over(p, 1.2 * bounce) }
    case 'fade':
    case 'shimmer':
      return { a: e }
    case 'rise':
      return { a: e, y: inv * size * 0.55 }
    case 'focus':
      return { a: e, blur: inv * size * 0.14, s: 1.08 - 0.08 * e }
    case 'soft':
      return { a: e, s: 0.96 + 0.04 * e }
    case 'lift':
      return { a: e, y: inv * size * 0.18 }
    case 'ghost':
      return { a: e, blur: inv * size * 0.06 }
    case 'bloom':
      return { a: e, s: 0.7 + 0.3 * e, blur: inv * size * 0.1 }
    case 'glide':
      return { a: e, x: -inv * size * 1.5 }
    case 'tilt':
      return { a: clamp(p * 3), rot: 0.16 * (1 - over(p)), y: size * 0.3 * (1 - over(p)), s: 0.86 + 0.14 * over(p) }
    case 'flip':
      return { a: clamp(p * 2), sy: Math.max(0.02, Math.sin((e * Math.PI) / 2)) }
    case 'fluid':
      return { a: e, x: Math.sin(3.14 * time + i * 1.7) * size * 0.035, y: inv * size * 0.4 + Math.sin(5.03 * time + i * 1.1) * size * 0.055 }
    case 'wave':
      return { a: e, y: inv * size * 0.6 + Math.sin(3.14 * time + i * 0.9) * size * 0.045 }
    case 'drift':
      return { a: e, y: inv * size * 0.25 + Math.sin(2.51 * time + i * 1.3) * size * 0.05 }
    case 'drop':
      return { a: clamp(p * 1.4), y: -(1 - o) * size * 0.6 }
    case 'lean':
      return { a: clamp(p * 1.7), x: (1 - o) * size * 1.5, skew: -0.2 * (1 - o) }
    case 'rush':
      return { a: clamp(p * 3), x: -(1 - o) * size * 2.8, skew: -0.5 * (1 - o), blur: (1 - o) * size * 0.08 }
    case 'slam': {
      const after = u - dur
      return { a: clamp(p * 2), s: 1 + 0.3 * (1 - p * p), blur: (1 - p) * size * 0.05, y: after > 0 ? size * 0.035 * Math.exp(-12 * after) * Math.sin(60 * after) : 0 }
    }
    case 'bounce':
      return { a: clamp(p * 8), s: through(p, [[0, 0.3], [0.4, 1.2], [0.65, 0.92], [0.85, 1.05], [1, 1]]) }
    case 'blurrise':
      return { a: clamp(p * 1.6), y: (1 - o) * size * 0.34, blur: (1 - o) * size * 0.13 }
    case 'spin':
      return { a: clamp(p * 3), rot: -2.6 * (1 - o), s: 0.25 + 0.75 * o }
    case 'stretch':
      return { a: clamp(p * 5), sx: through(p, [[0, 1.9], [0.4, 0.84], [0.68, 1.07], [1, 1]]), sy: through(p, [[0, 0.55], [0.4, 1.16], [0.68, 0.96], [1, 1]]) }
    case 'swing':
      return { a: clamp(p * 4), sx: through(p, [[0, 0.03], [0.6, 1.07], [1, 1]]) }
    case 'zoom':
      return { a: clamp(p * 1.6), s: 1 + 1.6 * (1 - o), blur: (1 - o) * size * 0.05 }
    default:
      return null
  }
}

/** What a letter passes through before it stands (scramble). */
const MIXED = 'ABCDEFGHJKLMNOPRSTUVXYZ0123456789#%?>'

/** The letters as they are read: an accent or a joined sign stays whole. */
let segmenter: { segment(s: string): Iterable<{ segment: string }> } | null | undefined
function lettersOf(word: string): string[] {
  if (segmenter === undefined) {
    const I = Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => NonNullable<typeof segmenter> }
    segmenter = I.Segmenter ? new I.Segmenter(undefined, { granularity: 'grapheme' }) : null
  }
  return segmenter ? Array.from(segmenter.segment(word), (x) => x.segment) : Array.from(word)
}

interface Face {
  big: boolean
  size: number
  font: string
  track: number
  outline: number
  outlineColor: string
  /** The words after the big one: a colour of their own. */
  color?: string
}
interface Word {
  i: number
  text: string
  start: number
  end: number
  face: Face
  /** Left edge and width as laid out. */
  x: number
  w: number
}
interface Row {
  words: Word[]
  big: boolean
  x: number
  w: number
  /** Top of the letters, baseline, bottom. */
  top: number
  base: number
  bottom: number
  /** Room above and below for the box, the lines, the tilt. */
  ext: number
}

export interface DesignArgs {
  caption: Caption
  style: CaptionStyle
  time: number
  /** The anchor: the middle of the block. */
  cx: number
  cy: number
  fontSize: number
  /** Project px per 1080p px, and device px per project px. */
  scale: number
  renderScale: number
  frameW: number
  frameH: number
  /** How much smaller it was made to stand inside the frame (set here only). */
  shrunk?: number
  decorate: (word: string) => string
  /** The key words' highlighter, behind a line of ordinary words. */
  markerRuns: (words: { index: number; left: number; right: number; text: string }[], middle: number) => void
}

export function drawDesign(ctx: Ctx2D, d: DesignArgs): void {
  const { caption, style, time, scale, renderScale } = d
  const key = style.keyWord?.enabled ? style.keyWord : null
  const timed = !!caption.words?.length
  const source = timed
    ? caption.words!
    : caption.text.split(/\s+/).filter(Boolean).map((text) => ({ text, start: caption.start, end: caption.end }))
  if (source.length === 0) return
  // (Before the measuring: a word's height is read from its baseline.)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const popOn = !!style.popup?.enabled
  const popMotion: WordMotion = style.popup?.style ?? 'pop'
  const popDur = Math.max(0.03, style.popup?.duration ?? 0.16)
  const big = new Set(key ? bigWords(source.map((w) => w.text), key, caption.marks) : [])
  const box = key?.box?.enabled ? key.box : null
  const tilt = ((key?.tilt ?? 0) * Math.PI) / 180
  const tail = style.tail?.enabled && big.size ? style.tail : null
  const lastBig = Math.max(-1, ...big)
  const isTail = (i: number): boolean => !!tail && i > lastBig
  const card = style.card?.enabled ? style.card : null
  const strips = style.strips?.enabled ? style.strips : null
  const texts = source.map((w, i) => d.decorate((big.has(i) ? key!.uppercase : isTail(i) ? tail!.uppercase : style.uppercase) ? w.text.toUpperCase() : w.text))

  let spoken = -1
  source.forEach((w, i) => {
    if (time >= w.start) spoken = i
  })
  // Two words given one start (an edited line): all of them, not the last.
  const only = style.oneWord && timed ? Math.max(0, spoken) : -1

  const c2 = ctx as CanvasRenderingContext2D
  const use = (f: Face): void => {
    ctx.font = f.font
    c2.letterSpacing = `${f.track}px`
  }
  const faceOf = (i: number, k: number): Face => {
    const isBig = big.has(i)
    if (isTail(i)) {
      const size = d.fontSize * tail!.scale * k
      return { big: false, size, font: captionFont(tail!, size), track: 0, outline: style.outlineWidth * scale * k, outlineColor: style.outlineColor, color: tail!.color }
    }
    const size = d.fontSize * (isBig ? key!.scale : 1) * k
    return isBig
      ? { big: true, size, font: captionFont(key!, size), track: (key!.letterSpacing ?? 0) * size, outline: key!.outlineWidth * scale * k, outlineColor: key!.outlineColor }
      : { big: false, size, font: captionFont(style, size), track: (style.letterSpacing ?? 0) * scale * k, outline: style.outlineWidth * scale * k, outlineColor: style.outlineColor }
  }
  const widthOf = (text: string, f: Face): number => {
    use(f)
    return Math.max(0, ctx.measureText(text).width - f.track)
  }
  const spaceOf = (f: Face): number => {
    use(f)
    return ctx.measureText(' ').width + f.size * 0.03 + f.track
  }

  // ---- the lines: laid out from their letters, shrunk to fit the frame ---------------
  const ownLine = key?.ownLine ?? true
  const stacked = !!style.stack && style.stack !== 'none'
  const index = only >= 0 ? [[only]] : bigWordLines(source.map((w) => w.text), big, ownLine, stacked ? (source.length > 6 ? 12 : 1) : style.maxLineChars)
  const inset = card ? cardInsets(ctx, card, d.fontSize) : { l: 0, t: 0, r: 0, b: 0, least: 0 }
  const limit = Math.max(d.frameW * 0.2, d.frameW * (style.fitWidth && style.fitWidth > 0 ? style.fitWidth : 0.88) - inset.l - inset.r)
  // (The strip of a word, and the box of the big one, stand between the words.)
  const SP = 0.17
  const striped = (i: number): boolean => !!strips && strips.kind !== 'line' && (strips.kind === 'flap' || !big.has(i))
  const sidePad = (i: number, f: Face): number => (big.has(i) && box ? box.padX * f.size : striped(i) ? SP * f.size : strips?.kind === 'line' && !big.has(i) ? 0.06 * f.size : 0)
  const measureRow = (ids: number[], k: number): { w: number; faces: Face[]; widths: number[]; spaces: number[] } => {
    const faces = ids.map((i) => faceOf(i, k))
    const widths = ids.map((i, j) => widthOf(texts[i], faces[j]))
    const spaces = ids.map((i, j) => {
      if (!j) return sidePad(i, faces[j])
      const pad = big.has(i) && big.has(ids[j - 1]) && !striped(i) ? 0 : sidePad(i, faces[j]) + sidePad(ids[j - 1], faces[j - 1])
      return spaceOf(faces[j].size < faces[j - 1].size ? faces[j] : faces[j - 1]) * (pad && striped(i) ? 0.25 : pad && box ? 0.7 : 1) + pad
    })
    const end = ids.length - 1
    return { w: widths.reduce((a, b) => a + b, 0) + spaces.reduce((a, b) => a + b, 0) + (end >= 0 ? sidePad(ids[end], faces[end]) : 0), faces, widths, spaces }
  }
  const bigRow = (ids: number[]): boolean => ids.every((i) => big.has(i))
  // The ordinary lines share one size; a big line is fitted by itself.
  let shared = 1
  for (const ids of index) if (!ownLine || !bigRow(ids)) shared = Math.min(shared, limit / Math.max(1, measureRow(ids, 1).w))
  const gap = (style.lineHeight ?? 1.25) / 1.25
  const rows: Row[] = []
  let y = 0
  for (const ids of index) {
    const isBig = bigRow(ids)
    const k = isBig && ownLine ? Math.min(1, limit / Math.max(1, measureRow(ids, 1).w)) : shared
    const m = measureRow(ids, k)
    const plain = ids.every(isTail) && tail ? tail.scale : 1
    let asc = d.fontSize * k * 0.74 * plain
    let desc = d.fontSize * k * 0.2 * plain
    ids.forEach((i, j) => {
      if (!m.faces[j].big) return
      use(m.faces[j])
      const b = ctx.measureText(texts[i])
      asc = isBig ? (j ? Math.max(asc, b.actualBoundingBoxAscent) : b.actualBoundingBoxAscent) : Math.max(asc, b.actualBoundingBoxAscent)
      desc = isBig ? (j ? Math.max(desc, b.actualBoundingBoxDescent) : b.actualBoundingBoxDescent) : Math.max(desc, b.actualBoundingBoxDescent)
    })
    desc = Math.max(0, Math.min(desc, asc * 0.9))
    if (rows.length) y += d.fontSize * (rows[rows.length - 1].big ? 0.42 : isBig ? 0.26 : 0.3) * gap + (key?.underline?.enabled && rows[rows.length - 1].big ? d.fontSize * 0.2 : 0)
    const bigFace = m.faces.find((f) => f.big)
    const ext =
      (bigFace && box ? (box.padY + box.borderWidth) * bigFace.size : 0) +
      (bigFace && key!.rules?.enabled ? d.fontSize * 0.2 : 0) +
      (bigFace ? Math.abs(Math.sin(tilt)) * m.w * 0.22 : 0) +
      (strips && !(bigFace && box) ? d.fontSize * 0.13 : 0)
    y += ext
    const row: Row = { words: [], big: isBig, x: 0, w: m.w, top: y, base: y + asc, bottom: y + asc + desc, ext }
    let x = 0
    ids.forEach((i, j) => {
      x += m.spaces[j]
      row.words.push({ i, text: texts[i], start: source[i].start, end: source[i].end, face: m.faces[j], x, w: m.widths[j] })
      x += m.widths[j]
    })
    y = row.bottom + ext
    rows.push(row)
  }
  const blockW = Math.max(inset.least, ...rows.map((r) => r.w))
  // The middle of the block on the anchor, and the block inside the frame.
  // (A leaning block needs room for its lower and upper corners.)
  const lean = card ? (Math.abs(Math.sin((card.tilt * Math.PI) / 180)) * (blockW + inset.l + inset.r)) / 2 : 0
  const margin = d.frameH * 0.03 + lean
  const whole = inset.t + y + inset.b
  // Taller than the frame (a tower, a tall card on a wide canvas): all of it
  // smaller, laid out again. (Nothing is drawn yet.)
  const room = d.frameH - margin * 2
  if (whole > room && (d.shrunk ?? 1) > 0.25) {
    const k = Math.max(0.5, Math.min(0.97, room / whole))
    return drawDesign(ctx, { ...d, fontSize: d.fontSize * k, scale: d.scale * k, shrunk: (d.shrunk ?? 1) * k })
  }
  const top = Math.max(margin, Math.min(d.frameH - margin - whole, d.cy - whole / 2)) + inset.t
  const mx = d.cx + (inset.l - inset.r) / 2
  const align = style.align && style.align !== 'center' ? style.align : (card?.align ?? 'center')
  for (const [k, r] of rows.entries()) {
    r.x = align === 'left' ? mx - blockW / 2 : align === 'right' ? mx + blockW / 2 - r.w : mx - r.w / 2
    if (style.stack === 'steps' && rows.length > 1) r.x += (k - (rows.length - 1) / 2) * d.fontSize * 0.55
    r.top += top
    r.base += top
    r.bottom += top
    for (const w of r.words) w.x += r.x
  }

  // ---- ink -------------------------------------------------------------------------------
  const shadowOf = (on: boolean): void => {
    const sh = style.shadow
    if (!on || !sh?.enabled) return
    ctx.shadowColor = sh.color
    ctx.shadowBlur = sh.blur * scale * renderScale
    ctx.shadowOffsetX = sh.dx * scale * renderScale
    ctx.shadowOffsetY = sh.dy * scale * renderScale
  }
  const noShadow = (): void => {
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
  }
  const boxed = style.bgOpacity > 0 || !!(style.bgBorder && style.bgBorder.width > 0)
  const down = (r: Row, f: Face, from: string, to: string): CanvasGradient => {
    const h = f.big ? r.base - r.top : f.size * 0.74
    const g = ctx.createLinearGradient(0, -h, 0, f.size * 0.06)
    g.addColorStop(0, from)
    g.addColorStop(1, to)
    return g
  }
  const palette = key?.palette?.enabled && key.palette.colors.length ? key.palette : null
  /** Where the text being drawn starts, and which letter of its word it is. */
  let inkX = 0
  let inkLetter = 0
  const bigSpan = (r: Row): [number, number] => {
    const all = r.words.filter((w) => w.face.big)
    return all.length ? [all[0].x, all[all.length - 1].x + all[all.length - 1].w] : [r.x, r.x + r.w]
  }
  const bigFill = (r: Row, f: Face): string | CanvasGradient => {
    if (palette?.smooth) {
      const [a, b] = bigSpan(r)
      const g = ctx.createLinearGradient(a - inkX, 0, Math.max(a + 1, b) - inkX, 0)
      palette.colors.forEach((c, j) => g.addColorStop(palette.colors.length > 1 ? j / (palette.colors.length - 1) : 0, c))
      return g
    }
    return key!.gradient?.enabled ? down(r, f, key!.gradient.from, key!.gradient.to) : key!.color
  }
  // A glow in the box's own colour is the box's; any other is the word's.
  const boxGlows = !!box && box.opacity > 0 && key!.glow > 0 && key!.glowColor === box.color
  /** Text with its left end on the baseline at the origin. */
  const ink = (text: string, r: Row, f: Face, color: string | undefined, glow: number): void => {
    const hollow = f.big && !!key!.hollow
    const edge = Math.max(1, hollow ? f.outline || f.size * 0.03 : 0)
    if (f.big && key!.glow > 0 && glow > 0.01 && !boxGlows) {
      for (const [size, a] of [[0.4, 0.75], [0.15, 0.8]] as const) {
        ctx.save()
        ctx.globalAlpha *= a * glow
        ctx.shadowColor = key!.glowColor
        ctx.shadowBlur = key!.glow * f.size * size * renderScale
        ctx.fillStyle = key!.glowColor
        if (hollow) {
          ctx.strokeStyle = key!.glowColor
          ctx.lineWidth = edge
          ctx.strokeText(text, 0, 0)
        } else ctx.fillText(text, 0, 0)
        ctx.restore()
      }
    }
    const depth = f.big && key!.depth?.enabled && key!.depth.size > 0 && !hollow ? key!.depth : null
    if (depth) {
      const far = depth.size * f.size
      const n = Math.max(1, Math.min(18, Math.ceil((far * renderScale) / 1.2)))
      ctx.fillStyle = depth.color
      ctx.strokeStyle = depth.color
      ctx.lineWidth = f.outline
      for (let j = n; j > 0; j--) {
        if (f.outline > 0) ctx.strokeText(text, (far * 0.55 * j) / n, (far * j) / n)
        ctx.fillText(text, (far * 0.55 * j) / n, (far * j) / n)
      }
    }
    shadowOf(!boxed && !strips && !(card && card.opacity > 0.5) && !(f.big && (key!.glow > 0 || box || depth)))
    if (hollow) {
      ctx.strokeStyle = color ?? bigFill(r, f)
      ctx.lineWidth = edge
      ctx.strokeText(text, 0, 0)
      noShadow()
      return
    }
    if (f.outline > 0) {
      ctx.strokeStyle = f.outlineColor
      ctx.lineWidth = f.outline
      ctx.strokeText(text, 0, 0)
      noShadow()
    }
    if (color) ctx.fillStyle = color
    else if (f.big && palette && !palette.smooth) {
      const all = lettersOf(text)
      all.forEach((ch, j) => {
        ctx.fillStyle = palette.colors[(inkLetter + j) % palette.colors.length]
        ctx.fillText(ch, j ? ctx.measureText(all.slice(0, j).join('')).width : 0, 0)
      })
      noShadow()
      return
    } else if (f.big) ctx.fillStyle = bigFill(r, f)
    else if (f.color) ctx.fillStyle = f.color
    else if (style.gradient?.enabled) {
      const a = ((style.gradient.angle ?? 0) * Math.PI) / 180
      const w = ctx.measureText(text).width
      const mx = w / 2
      const my = -f.size * 0.3
      const dx = (Math.cos(a) * w) / 2
      const dy = (Math.sin(a) * f.size) / 2
      const g = ctx.createLinearGradient(mx - dx, my - dy, mx + dx, my + dy)
      g.addColorStop(0, style.gradient.from)
      g.addColorStop(1, style.gradient.to)
      ctx.fillStyle = g
    } else ctx.fillStyle = style.color
    ctx.fillText(text, 0, 0)
    noShadow()
  }
  const boiling = !!style.boil?.enabled && (style.boil.amount ?? 1) > 0
  /** A piece of a line (a word, a letter) in a pose, turning round its middle. */
  const put = (text: string, r: Row, f: Face, x: number, w: number, p: Pose, color?: string, glow = 1, seed = 0): void => {
    const a = clamp(p.a ?? 1)
    if (a <= 0.003) return
    inkX = x
    ctx.save()
    ctx.globalAlpha *= a
    use(f)
    const mid = (f.big ? r.base - r.top : f.size * 0.74) / 2
    ctx.translate(x + w / 2 + (p.x ?? 0), r.base - mid + (p.y ?? 0))
    if (p.rot) ctx.rotate(p.rot)
    if (p.skew) ctx.transform(1, 0, p.skew, 1, 0, 0)
    const s = p.s ?? 1
    if (s !== 1 || p.sy !== undefined || p.sx !== undefined) ctx.scale(s * (p.sx ?? 1), s * (p.sy ?? 1))
    const blur = (p.blur ?? 0) * renderScale
    if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`
    ctx.translate(-w / 2, mid)
    if (boiling) {
      let at = 0
      lettersOf(text).forEach((ch, j) => {
        const cw = ctx.measureText(ch).width
        const b = boilAt(style, seed * 17 + j, time, f.size)
        ctx.save()
        ctx.translate(at + cw / 2 + b.dx, -mid + b.dy)
        ctx.rotate(b.rot)
        ctx.scale(b.scale, b.scale)
        ctx.translate(-cw / 2, mid)
        ink(ch, r, f, color, glow)
        ctx.restore()
        at += cw
      })
    } else ink(text, r, f, color, glow)
    ctx.restore()
  }
  const clipped = (trace: () => void, draw: () => void): void => {
    ctx.save()
    ctx.beginPath()
    trace()
    ctx.clip()
    draw()
    ctx.restore()
  }

  /** One word, `u` seconds into its animation. */
  const moving = (r: Row, w: Word, motion: WordMotion, u: number, dur: number, color: string | undefined, bump: number): void => {
    if (u < 0) return
    const f = w.face
    const word = (p: Pose, col = color, glow = 1): void => put(w.text, r, f, w.x, w.w, bump === 1 ? p : { ...p, s: (p.s ?? 1) * bump }, col, glow, w.i)
    const pose = wordPose(motion, u, dur, f.size, time, w.i, style.popup?.intensity ?? 1)
    const p = clamp(u / dur)
    const far = f.size * 2
    if (pose) {
      if (motion === 'marker') {
        const band = style.highlight?.boxColor ?? '#f1ef00'
        const mid = r.base - f.size * 0.33
        const trace = drawMarkerStroke(ctx, w.x + w.w / 2, mid, w.w + f.size * 0.4, f.size * 1.1, penEase(u / Math.min(0.38, Math.max(0.18, w.w / (f.size * 9)))), band, 1, w.i * 7)
        word({})
        if (trace) {
          inkOverMarker(ctx, trace, band, (dark, edge) => {
            use(f)
            ctx.textAlign = 'left'
            if (f.outline > 0) {
              ctx.strokeStyle = edge
              ctx.lineWidth = f.outline + 1.5
              ctx.strokeText(w.text, w.x, r.base)
            }
            ctx.fillStyle = dark
            ctx.fillText(w.text, w.x, r.base)
          })
        }
        return
      }
      word(pose)
      if (motion === 'shimmer') sweep(r, w, ((time * 0.65) % 1.4) / 1.4)
      return
    }
    const letters = (): { ch: string; x: number; w: number }[] => {
      use(f)
      const all = lettersOf(w.text)
      return all.map((ch, j) => ({ ch, x: w.x + ctx.measureText(all.slice(0, j).join('')).width, w: Math.max(0, ctx.measureText(ch).width - f.track) }))
    }
    const letter = (l: { ch: string; x: number; w: number }, j: number, q: Pose, col = color): void => {
      inkLetter = j
      put(l.ch, r, f, l.x, l.w, q, col, 1, w.i + j)
      inkLetter = 0
    }
    // Once every part has arrived the word is drawn whole, as it will stay.
    switch (motion) {
      case 'letters': {
        const each = dur / 8
        const ls = letters()
        if (u >= dur + ls.length * each) return word({})
        ls.forEach((l, j) => {
          const v = u - j * each
          const e = over(v / dur)
          if (v > 0) letter(l, j, { a: clamp((v / dur) * 3), y: f.size * 0.55 * (1 - e), s: 0.8 + 0.2 * e })
        })
        return
      }
      case 'letterfade': {
        const each = dur * 0.22
        const ls = letters()
        if (u >= dur + ls.length * each) return word({})
        ls.forEach((l, j) => {
          const v = (u - j * each) / dur
          if (v > 0) letter(l, j, { a: smooth(v), blur: f.size * 0.05 * (1 - clamp(v)), x: -f.size * 0.08 * (1 - settle(v)) })
        })
        return
      }
      case 'sprout': {
        const ls = letters()
        if (u >= dur * 2.6) return word({})
        ls.forEach((l, j) => {
          const v = u - ((hash2(w.i * 9 + j, 3) + 1) / 2) * dur * 1.6
          const e = 1 - (1 - clamp(v / dur)) ** 3
          if (v > 0) letter(l, j, { s: e })
        })
        return
      }
      case 'spread': {
        if (u >= dur) return word({})
        const ls = letters()
        ls.forEach((l, j) => letter({ ...l, x: l.x + (j - (ls.length - 1) / 2) * f.size * 0.12 * (1 - settle(p)) }, j, { a: smooth(p * 1.8), blur: f.size * 0.05 * (1 - clamp(p * 1.8)) }))
        return
      }
      case 'type': {
        const all = lettersOf(w.text)
        const shown = Math.min(all.length, Math.floor(p * all.length + 0.0001))
        const part = all.slice(0, shown).join('')
        const pw = part ? widthOf(part, f) : 0
        if (part) put(part, r, f, w.x, pw, {}, color, 1, w.i)
        if (shown < all.length && !style.caret?.enabled) {
          ctx.fillStyle = color ?? (f.big ? key!.color : f.color ?? style.color)
          ctx.fillRect(w.x + pw + f.size * 0.05, r.base - f.size * 0.74, Math.max(1.5, f.size * 0.06), f.size * 0.84)
        }
        return
      }
      case 'wipe': {
        const e = smooth(p)
        if (e >= 1) return word({})
        return clipped(() => ctx.rect(w.x - far, r.top - far, far + (w.w + f.size * 0.4) * e, far * 2 + (r.bottom - r.top)), () => word({}, color, e))
      }
      case 'maskup': {
        const o = settle(p)
        if (o >= 0.999) return word({})
        const room = Math.max(r.bottom, r.base + f.size * 0.24) + f.size * 0.04
        const way = room - r.top
        clipped(() => ctx.rect(w.x - far, r.top - f.size * 0.3, w.w + far * 2, room - r.top + f.size * 0.3), () => word({ y: way * (1 - o) }, color, 0))
        // (The glow would show the mask's edge: it comes up as the word lands.)
        if (f.big && key!.glow > 0 && o > 0.6) word({ y: way * (1 - o), a: (o - 0.6) / 0.4 })
        return
      }
      case 'hit': {
        const s = 0.5 + 0.5 * over(p)
        const flash = Math.exp(-6 * u)
        word({ s, a: clamp(p * 4) })
        if (flash > 0.03) word({ s, a: flash }, '#ffffff', 0)
        return
      }
      case 'flicker': {
        const on = u > dur ? 1 : [0.9, 0.1, 0.1, 0.7, 0.15, 1, 0.3, 0.9][Math.min(7, Math.floor(p * 8))]
        return word({ a: 0.25 + 0.75 * on }, color, on)
      }
      case 'slice': {
        const o = settle(p)
        if (o >= 0.999) return word({})
        const mid = (r.base + r.top) / 2
        const lean = f.size * 0.06
        for (const side of [-1, 1]) {
          const edge = side * far * 20
          clipped(
            () => {
              ctx.moveTo(w.x - far * 4, mid + lean)
              ctx.lineTo(w.x + w.w + far * 4, mid - lean)
              ctx.lineTo(w.x + w.w + far * 4, mid + edge)
              ctx.lineTo(w.x - far * 4, mid + edge)
              ctx.closePath()
            },
            () => word({ x: side * f.size * (1 - o), a: clamp(p * 3) })
          )
        }
        return
      }
      case 'shine': {
        word({ a: smooth(p), y: f.size * 0.09 * (1 - settle(p)) })
        const q = (u - dur * 0.9) / 0.8
        if (q > 0 && q < 1) sweep(r, w, smooth(q))
        return
      }
      case 'scramble': {
        if (u >= dur) return word({})
        const ls = letters()
        ls.forEach((l, j) => {
          if (p * (ls.length + 1) >= j + 1) return letter(l, j, {})
          const ch = MIXED[Math.floor(((hash2(w.i * 31 + j, Math.floor(u * 20)) + 1) / 2) * (MIXED.length - 0.01))]
          const cw = widthOf(ch, f)
          inkLetter = j
          put(ch, r, f, l.x + (l.w - cw) / 2, cw, { a: 0.6 }, color, 0.4, w.i + j)
          inkLetter = 0
        })
        return
      }
      case 'glitch': {
        if (u >= dur) return word({})
        const beat = Math.floor(u * 24)
        const off = (1 - p) * f.size * 0.16
        word({ x: hash2(beat, w.i) * off - off * 0.6, a: 0.75 }, '#00e5ff', 0)
        word({ x: hash2(beat, w.i + 7) * off + off * 0.6, a: 0.75 }, '#ff2bd6', 0)
        return word({ x: hash2(beat, w.i + 3) * off * 0.5, skew: hash2(beat, 11) * 0.2 * (1 - p) })
      }
      case 'echo': {
        // The word lands, and its edge runs on outwards.
        const q = (u - dur) / 0.55
        for (const late of [0, 0.25]) {
          const e = q - late
          if (e <= 0 || e >= 1) continue
          ctx.save()
          use(f)
          const cy = (r.base + r.top) / 2
          ctx.translate(w.x + w.w / 2, cy)
          ctx.scale(1 + e * 0.5, 1 + e * 0.5)
          ctx.translate(-w.w / 2, r.base - cy)
          ctx.globalAlpha *= (1 - e) * 0.7
          ctx.strokeStyle = f.big ? key!.glowColor : style.color
          ctx.lineWidth = f.size * 0.025
          ctx.strokeText(w.text, 0, 0)
          ctx.restore()
        }
        return word({ a: clamp(p * 2), s: 1 + 0.9 * (1 - settle(p)) })
      }
      default:
        word({ a: smooth(p) })
    }
  }
  /** A light passing over a word, `q` of the way. */
  const sweep = (r: Row, w: Word, q: number): void => {
    const f = w.face
    ctx.save()
    use(f)
    ctx.translate(w.x, r.base)
    const half = f.size * 0.42
    const at = -half + (w.w + half * 2) * q
    const g = ctx.createLinearGradient(at - half, 0, at + half, f.size * 0.2)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.95)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillText(w.text, 0, 0)
    ctx.restore()
  }

  const motionOf = (isBig: boolean): { motion: WordMotion; arrives: boolean; dur: number } => {
    const own = isBig && key!.motion !== 'same'
    const motion: WordMotion = own ? (key!.motion as WordMotion) : popMotion
    return { motion, arrives: own ? motion !== 'plain' || popOn : popOn, dur: own ? Math.max(0.03, key!.duration) : popDur }
  }
  const hl = timed && style.highlight?.enabled ? style.highlight : null
  /** One word, with its strip. `still`: its box moves, not the word in it. */
  const one = (r: Row, w: Word, still = false): void => {
    if (!striped(w.i)) return said(r, w, still)
    const f = w.face
    const flap = strips!.kind === 'flap'
    const q = flap || !popOn ? 1 : clamp((time - w.start) / Math.min(0.12, popDur))
    if (q <= 0) return
    const mid = r.base - f.size * 0.36
    ctx.save()
    ctx.translate(w.x + w.w / 2, mid)
    ctx.rotate((hash2(w.i, 21) * strips!.tilt * Math.PI) / 180)
    ctx.translate(-w.x - w.w / 2, -mid)
    ctx.save()
    ctx.globalAlpha *= q
    ctx.fillStyle = w.i % 2 ? strips!.other : strips!.color
    ctx.fillRect(w.x - f.size * SP, r.base - f.size * 0.95, w.w + f.size * SP * 2, f.size * 1.2)
    ctx.restore()
    said(r, w, still)
    if (flap) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(w.x - f.size * SP, mid - f.size * 0.02, w.w + f.size * SP * 2, f.size * 0.045)
    }
    ctx.restore()
  }
  /** A run of big words with what goes with them: box, lines, tilt. They move as one. */
  const frame = (r: Row, run: Word[]): void => {
    const f = run[0].face
    const { motion, arrives, dur } = motionOf(true)
    const u = time - run[0].start + (only >= 0 ? 0.035 : 0)
    const moves = arrives && !style.unsaid?.enabled
    if (moves && u < 0) return
    const pose = moves ? wordPose(motion, u, dur, f.size, time, run[0].i, style.popup?.intensity ?? 1) : {}
    const x0 = run[0].x
    const x1 = run[run.length - 1].x + run[run.length - 1].w
    const mx0 = (x0 + x1) / 2
    const my = (r.top + r.base) / 2
    const q: Pose = pose ?? {}
    ctx.save()
    ctx.globalAlpha *= clamp(q.a ?? 1)
    ctx.translate(mx0 + (q.x ?? 0), my + (q.y ?? 0))
    ctx.rotate(tilt + (q.rot ?? 0))
    if (q.skew) ctx.transform(1, 0, q.skew, 1, 0, 0)
    ctx.scale((q.s ?? 1) * (q.sx ?? 1), (q.s ?? 1) * (q.sy ?? 1))
    const blur = (q.blur ?? 0) * renderScale
    if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`
    ctx.translate(-mx0, -my)
    const grow = pose ? 1 : settle(u / 0.28)
    const px = (box?.padX ?? 0) * f.size
    const py = (box?.padY ?? 0) * f.size
    if (box && grow > 0) {
      const w = (x1 - x0 + px * 2) * grow
      const h = r.bottom - r.top + py * 2
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x0 - px, r.top - py, w, h, Math.min(box.radius * f.size, w / 2, h / 2))
      if (boxGlows) {
        ctx.shadowColor = key!.glowColor
        ctx.shadowBlur = key!.glow * f.size * 0.6 * renderScale
      }
      if (box.opacity > 0) {
        ctx.fillStyle = hexToRgba(box.color, box.opacity)
        ctx.fill()
      }
      noShadow()
      if (box.borderWidth > 0) {
        ctx.strokeStyle = box.borderColor
        ctx.lineWidth = box.borderWidth * f.size
        ctx.stroke()
      }
      ctx.restore()
    }
    for (const w of run) one(r, w, true)
    if (key!.rules?.enabled) {
      const e = smooth(u / 0.4)
      const gap = py + d.fontSize * 0.16
      const w = (x1 - x0 + f.size * 0.16) * e
      ctx.fillStyle = key!.rules.color
      for (const ly of [r.top - gap, r.bottom + gap]) ctx.fillRect(mx0 - w / 2, ly - d.fontSize * 0.02, w, d.fontSize * 0.04)
    }
    ctx.restore()
  }
  /** One word, moved and coloured by when it is said. */
  const said = (r: Row, w: Word, still: boolean): void => {
    const isBig = w.face.big
    // (Alone on the picture, a word starts a little way in: no empty frame between two.)
    const u = time - w.start + (only >= 0 ? 0.035 : 0)
    const now = hl && w.i === spoken && time < w.end && !isBig
    const color = now ? hl.color : undefined
    const bump = now ? hl.scale : 1
    if (style.unsaid?.enabled) {
      const dim = clamp(style.unsaid.opacity)
      ctx.save()
      ctx.globalAlpha *= dim + (1 - dim) * smooth(u / 0.16)
      moving(r, w, 'plain', 0, 1, color, bump)
      ctx.restore()
      return
    }
    const { motion, arrives, dur } = motionOf(isBig)
    if (still && wordPose(motion, 0, 1, 1, 0, 0)) {
      if (u >= 0 || !arrives) moving(r, w, 'plain', 0, 1, color, bump)
      return
    }
    if (only >= 0 || arrives) moving(r, w, arrives ? motion : 'plain', u, dur, color, bump)
    else moving(r, w, 'plain', 0, 1, color, bump)
    if (style.said?.enabled && !isBig && u > 0 && !now) {
      ctx.save()
      ctx.globalAlpha *= smooth(u / 0.18)
      use(w.face)
      ctx.translate(w.x, r.base)
      ctx.fillStyle = down(r, w.face, style.said.from, style.said.to)
      ctx.fillText(w.text, 0, 0)
      ctx.restore()
    }
  }

  // ---- the whole block -------------------------------------------------------------------------
  const t = time - caption.start
  const left = caption.end - time
  const firstBig = source[big.size ? Math.min(...big) : 0]
  const paint = (): void => {
    if (!card) return inner()
    const by = top - inset.t + whole / 2
    ctx.save()
    ctx.translate(d.cx, by)
    if (card.tilt) ctx.rotate((card.tilt * Math.PI) / 180)
    const s = 0.94 + 0.06 * settle(t / 0.22)
    ctx.scale(s, s)
    ctx.translate(-d.cx, -by)
    ctx.globalAlpha *= 0.15 + 0.85 * smooth(t / 0.12)
    const w = blockW + inset.l + inset.r
    drawCard(ctx, card, d.cx - w / 2, top - inset.t, w, whole, d.fontSize, style.color)
    inner()
    ctx.restore()
  }
  /** The blinking end of what is typed so far. */
  const caret = (look: NonNullable<CaptionStyle['caret']>): void => {
    const now = timed ? spoken : source.length - 1
    const placed = (i: number): { r: Row; w: Word } | null => {
      for (const r of rows) for (const w of r.words) if (w.i === i) return { r, w }
      return null
    }
    let at = placed(Math.max(0, now))
    // (A word that lands in its box is not typed: the cursor waits at the end of the line before.)
    if (at?.w.face.big && box && ownLine && motionOf(true).motion !== 'type') at = placed(rows[rows.indexOf(at.r) - 1]?.words.slice(-1)[0]?.i ?? -1)
    if (!at) return
    const { r, w } = at
    const f = w.face
    const { motion, dur } = motionOf(f.big)
    const u = time - w.start
    const all = lettersOf(w.text)
    const typed = popOn && motion === 'type' ? Math.floor(clamp(u / dur) * all.length + 0.0001) : all.length
    let x = now < 0 ? w.x : w.x + (typed > 0 ? widthOf(all.slice(0, typed).join(''), f) : 0) + f.size * 0.08
    const before = now > 0 ? placed(now - 1) : null
    if (look.shape === 'dot' && before?.r === r) x = before.w.x + before.w.w + f.size * 0.08 + (x - before.w.x - before.w.w - f.size * 0.08) * smooth(u / 0.25)
    const rest = now === source.length - 1 && u > dur
    if (rest && look.shape !== 'dot' && Math.floor((u - dur) * 2.4) % 2) return
    ctx.save()
    ctx.fillStyle = look.color
    if (look.shape === 'dot') {
      ctx.shadowColor = look.color
      ctx.shadowBlur = f.size * 0.3 * renderScale
      ctx.beginPath()
      ctx.arc(x + f.size * 0.14, r.base - f.size * 0.1, f.size * 0.12, 0, Math.PI * 2)
      ctx.fill()
    } else if (look.shape === 'under') ctx.fillRect(x, r.base + f.size * 0.04, f.size * 0.5, f.size * 0.07)
    else ctx.fillRect(x, r.base - f.size * 0.8, f.size * (look.shape === 'block' ? 0.44 : 0.07), f.size * 0.98)
    ctx.restore()
  }
  const inner = (): void => {
    words()
    if (style.caret?.enabled) caret(style.caret)
    if (style.confetti?.enabled) drawConfetti(ctx, style.confetti.colors, mx, top + y / 2, blockW / 2, y / 2, d.fontSize, time - firstBig.start)
  }
  const words = (): void => {
    // Every line's box first, then the words.
    if (boxed) {
      for (const r of rows) {
        if (popOn && !r.words.some((w) => time >= w.start)) continue
        const size = r.words[0].face.size
        const px = d.fontSize * (style.bgPadX ?? 0.35)
        const py = d.fontSize * (style.bgPadY ?? 0.18)
        const h0 = r.big ? r.top : r.base - size * 0.82
        const h1 = r.big ? r.bottom : r.base + size * 0.22
        const bw = r.w + px * 2
        const bh = h1 - h0 + py * 2
        ctx.beginPath()
        ctx.roundRect(r.x - px, h0 - py, bw, bh, Math.min((style.bgRadius ?? 0) * scale, bw / 2, bh / 2))
        shadowOf(true)
        if (style.bgOpacity > 0) {
          ctx.fillStyle = hexToRgba(style.bgColor, style.bgOpacity)
          ctx.fill()
          noShadow()
        }
        if (style.bgBorder && style.bgBorder.width > 0) {
          ctx.strokeStyle = style.bgBorder.color
          ctx.lineWidth = style.bgBorder.width * scale
          ctx.stroke()
        }
        noShadow()
      }
    }
    for (const r of rows) {
      const at = r.words.findIndex((w) => w.i === spoken)
      if (hl?.box && at >= 0 && !r.words[at].face.big && time < r.words[at].end) {
        const to = r.words[at]
        const from = r.words[Math.max(0, at - 1)]
        const glide = Math.max(0, hl.boxGlide ?? 0.12)
        const e = glide > 0 ? smooth((time - to.start) / glide) : 1
        const size = to.face.size
        const bw = from.w + (to.w - from.w) * e + size * 0.36
        ctx.fillStyle = hl.boxColor || hl.color
        ctx.beginPath()
        ctx.roundRect(from.x + (to.x - from.x) * e - size * 0.18, r.base - size * 0.92, bw, size * 1.26, size * 0.2)
        ctx.fill()
      }
      if (!r.big) d.markerRuns(r.words.map((w) => ({ index: w.i, left: w.x, right: w.x + w.w, text: w.text })), r.base - r.words[0].face.size * 0.33)
      if (strips?.kind === 'line' && !r.big) {
        const q = popOn && timed ? smooth((time - r.words[0].start) / 0.22) : 1
        const size = r.words[0].face.size
        if (q > 0) {
          ctx.fillStyle = strips.color
          ctx.fillRect(r.x - size * 0.26, r.base - size * 0.98, (r.w + size * 0.52) * q, size * 1.3)
        }
      }
      const framed = !!box || tilt !== 0 || !!key?.rules?.enabled
      for (let j = 0; j < r.words.length; j++) {
        const w = r.words[j]
        if (!w.face.big || !framed || striped(w.i)) {
          one(r, w)
          continue
        }
        let last = j
        while (last + 1 < r.words.length && r.words[last + 1].face.big) last++
        frame(r, r.words.slice(j, last + 1))
        j = last
      }
      if (r.big && key!.underline?.enabled) {
        const q = smooth((time - r.words[0].start - key!.duration * 0.8) / 0.3)
        if (q > 0) {
          ctx.fillStyle = key!.underline.color
          ctx.fillRect(r.x, r.bottom + d.fontSize * 0.1, r.w * q, d.fontSize * 0.1)
        }
      } else if (key?.underline?.enabled) {
        for (const w of r.words) {
          const q = w.face.big ? smooth((time - w.start - key.duration * 0.8) / 0.3) : 0
          if (q <= 0) continue
          ctx.fillStyle = key.underline.color
          ctx.fillRect(w.x, r.base + w.face.size * 0.12, w.w * q, w.face.size * 0.07)
        }
      }
    }
  }

  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  const enter = style.enter && style.enter.style !== 'none' ? style.enter : null
  const ed = Math.max(0.05, enter?.duration ?? 0.3)
  const about = (s: number, rot = 0): void => {
    const my = (rows[0].top + rows[rows.length - 1].bottom) / 2
    ctx.translate(d.cx, my)
    if (rot) ctx.rotate(rot)
    ctx.scale(s, s)
    ctx.translate(-d.cx, -my)
  }
  const p = t / ed
  switch (enter?.style) {
    case 'fade':
      ctx.globalAlpha *= smooth(p)
      paint()
      break
    case 'punch':
      ctx.globalAlpha *= smooth(p * 2)
      about(through(p, [[0, 0.6], [0.65, 1.1], [1, 1]]))
      paint()
      break
    case 'shake':
      ctx.globalAlpha *= smooth(p * 4)
      about(through(p, [[0, 0.45], [0.42, 1.18], [0.71, 0.96], [1, 1]]), (through(p, [[0, -2.6], [0.38, 1.8], [0.69, -0.7], [1, 0]]) * Math.PI) / 180)
      paint()
      break
    case 'bounce':
      ctx.globalAlpha *= smooth(p * 1.7)
      about(through(p, [[0, 0.3], [0.4, 1.2], [0.65, 0.92], [0.85, 1.05], [1, 1]]))
      paint()
      break
    case 'block':
    case 'blocks': {
      // A solid block crosses each line and leaves the words behind it; on a
      // subtitle long enough to read it takes them away again.
      const leaves = caption.end - caption.start > ed * 2 + 0.9
      const halves = enter!.style === 'blocks' ? 2 : 1
      const shut: [number, number, number, number][] = []
      const open: [number, number, number, number][] = []
      rows.forEach((r, k) => {
        const size = r.words[0].face.size
        const x0 = r.x - size * 0.12
        const w = r.w + size * 0.24
        const y0 = (r.big ? r.top : r.base - size * 0.82) - size * 0.08
        const h = ((r.big ? r.bottom : r.base + size * 0.24) - y0 + size * 0.06) / halves
        for (let j = 0; j < halves; j++) {
          const late = (k * 0.35 + j * 0.3) * ed
          const q = (t - late) / ed
          const z = leaves ? 1 - (left - (rows.length - 1 - k) * 0.1 * ed) / ed : 0
          // The block's two edges, as parts of the way, in and out.
          const lead = smooth(q * 2)
          const trail = smooth(q * 2 - 1)
          const back = z > 0 ? smooth(z * 2) : 0
          const gone = z > 0 ? smooth(z * 2 - 1) : 0
          if (trail > 0 && back < 1) open.push([x0, y0 + j * h, w * (back > 0 ? 1 - back : trail), h])
          if (lead > trail) shut.push([x0 + w * trail, y0 + j * h, w * (lead - trail), h])
          else if (back > gone) shut.push([x0 + w * (1 - back), y0 + j * h, w * (back - gone), h])
        }
      })
      if (open.length) clipped(() => open.forEach((o) => ctx.rect(...o)), paint)
      ctx.fillStyle = enter!.color
      for (const s of shut) ctx.fillRect(...s)
      break
    }
    default:
      paint()
  }
  ctx.restore()
}
