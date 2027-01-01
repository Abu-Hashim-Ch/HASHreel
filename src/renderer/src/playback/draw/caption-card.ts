// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// What stands behind and round a designed subtitle (caption-design.ts): the
// card with what is drawn on it, and the small coloured pieces. Everything is
// measured in parts of the subtitle's letter size, and depends on the time alone.
import type { CaptionStyle } from '../../types'
import { hash2, hexToRgba } from './captions'
import type { Ctx2D } from './core'

export type CardLook = NonNullable<CaptionStyle['card']>

const LABEL = 0.5
const labelFont = (size: number): string => `600 ${size * LABEL}px "Inter", sans-serif`

export interface Insets {
  l: number
  t: number
  r: number
  b: number
  /** The narrowest the content may be (the label's own width). */
  least: number
}

/** The room between the card's edge and the words. */
export function cardInsets(ctx: Ctx2D, card: CardLook, size: number): Insets {
  const px = card.padX * size
  const py = card.padY * size
  const o: Insets = { l: px, t: py, r: px, b: py, least: 0 }
  const labelled = ['chip', 'message', 'paper'].includes(card.deco) && !!card.label
  if (labelled) {
    ctx.font = labelFont(size)
    o.least = ctx.measureText(card.label).width + size * (card.deco === 'chip' ? 0.5 : 0)
  }
  switch (card.deco) {
    case 'chip': o.t += size * 0.95; break
    case 'message': o.t += size * 0.66; o.l += size * 1.05; break
    case 'paper': o.t += size * 0.6; break
    case 'quote': o.t += size * 0.35; break
    case 'code': o.l += size * 0.95; break
    case 'search': o.r += size * 1.3; break
    case 'bulbs': o.t += size * 0.35; o.b += size * 0.35; break
    case 'double': o.l += size * 0.2; o.r += size * 0.2; o.t += size * 0.2; o.b += size * 0.2; break
    case 'bar': o.l += size * 0.2; break
    case 'tape': o.t += size * 0.15; break
  }
  return o
}

export function drawCard(ctx: Ctx2D, card: CardLook, x: number, y: number, w: number, h: number, size: number, textColor: string): void {
  const a = card.accent
  const pad = card.padX * size
  const radius = Math.min(card.radius * size, w / 2, h / 2)
  const label = (text: string, lx: number, ly: number, color: string, alpha = 1): number => {
    ctx.save()
    ctx.globalAlpha *= alpha
    ctx.font = labelFont(size)
    ctx.fillStyle = color
    ctx.fillText(text, lx, ly)
    const lw = ctx.measureText(text).width
    ctx.restore()
    return lw
  }
  if (card.deco === 'chat') {
    ctx.fillStyle = hexToRgba(card.color, card.opacity)
    ctx.beginPath()
    ctx.moveTo(x + w - size * 0.75, y + h - 1)
    ctx.lineTo(x + w - size * 0.05, y + h + size * 0.3)
    ctx.lineTo(x + w - size * 0.2, y + h - size * 0.5)
    ctx.closePath()
    ctx.fill()
  }
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  if (card.opacity > 0) {
    ctx.fillStyle = hexToRgba(card.color, card.opacity)
    ctx.fill()
  }
  if (card.borderWidth > 0) {
    ctx.strokeStyle = card.borderColor
    ctx.lineWidth = card.borderWidth * size
    ctx.stroke()
  }
  ctx.fillStyle = a
  ctx.strokeStyle = a
  const thin = Math.max(1, size * 0.035)
  switch (card.deco) {
    case 'rules':
    case 'diamond':
      for (const ly of [y, y + h]) {
        ctx.fillRect(x, ly - thin / 2, w, thin)
        if (card.deco === 'diamond') {
          ctx.save()
          ctx.translate(x + w / 2, ly)
          ctx.rotate(Math.PI / 4)
          ctx.fillRect(-size * 0.07, -size * 0.07, size * 0.14, size * 0.14)
          ctx.restore()
        }
      }
      break
    case 'double':
      for (const [inset, line] of [[0.12, 0.05], [0.22, 0.025]]) {
        ctx.lineWidth = line * size
        ctx.strokeRect(x + inset * size, y + inset * size, w - inset * size * 2, h - inset * size * 2)
      }
      break
    case 'tape':
      ctx.save()
      ctx.translate(x + w / 2, y)
      ctx.rotate(-0.035)
      ctx.fillStyle = hexToRgba(a, 0.85)
      ctx.fillRect(-size * 0.85, -size * 0.24, size * 1.7, size * 0.44)
      ctx.restore()
      break
    case 'bar':
      ctx.fillRect(x, y, size * 0.13, h)
      break
    case 'top':
      ctx.fillRect(x, y, w, size * 0.1)
      ctx.fillRect(x + w - size * 0.45, y + size * 0.3, size * 0.16, size * 0.16)
      break
    case 'bulbs': {
      const n = Math.max(3, Math.round(w / (size * 0.42)))
      for (let i = 0; i < n; i++) {
        for (const ly of [y + size * 0.3, y + h - size * 0.3]) {
          ctx.beginPath()
          ctx.arc(x + ((i + 0.5) * w) / n, ly, size * 0.065, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      break
    }
    case 'handles': {
      ctx.lineWidth = thin * 1.2
      ctx.strokeRect(x, y, w, h)
      if (card.label) {
        ctx.font = labelFont(size)
        const lw = ctx.measureText(card.label).width
        ctx.fillRect(x, y - size * 0.72, lw + size * 0.3, size * 0.6)
        label(card.label, x + size * 0.15, y - size * 0.27, '#ffffff')
      }
      const q = size * 0.2
      for (const hx of [x, x + w]) {
        for (const hy of [y, y + h]) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(hx - q / 2, hy - q / 2, q, q)
          ctx.strokeRect(hx - q / 2, hy - q / 2, q, q)
        }
      }
      break
    }
    case 'quote':
      ctx.fillRect(x, y, w, thin)
      ctx.fillRect(x, y + h, w, thin)
      ctx.font = `900 ${size * 2}px "Playfair Display", serif`
      ctx.fillText('\u201c', x, y + size * 1.1)
      break
    case 'chip': {
      if (!card.label) break
      ctx.font = labelFont(size)
      const lw = ctx.measureText(card.label).width
      ctx.fillRect(x + pad, y + card.padY * size * 0.7, lw + size * 0.4, size * 0.72)
      label(card.label, x + pad + size * 0.2, y + card.padY * size * 0.7 + size * 0.53, '#ffffff')
      ctx.fillStyle = hexToRgba(textColor, 0.55)
      ctx.fillRect(x + pad, y + card.padY * size * 0.7 + size * 0.86, w - pad * 2, thin)
      break
    }
    case 'message':
      ctx.beginPath()
      ctx.roundRect(x + pad, y + h / 2 - size * 0.38, size * 0.76, size * 0.76, size * 0.18)
      ctx.fill()
      label(card.label, x + pad + size * 1.05, y + card.padY * size + size * 0.36, textColor, 0.55)
      break
    case 'chat':
      if (card.label) label(card.label, x + size * 0.1, y + h + size * 0.62, '#ffffff', 0.75)
      break
    case 'search': {
      const r = size * 0.48
      const cx = x + w - pad * 0.7 - r
      const cy = y + h / 2
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = size * 0.09
      ctx.beginPath()
      ctx.arc(cx - r * 0.1, cy - r * 0.1, r * 0.36, 0, Math.PI * 2)
      ctx.moveTo(cx + r * 0.17, cy + r * 0.17)
      ctx.lineTo(cx + r * 0.48, cy + r * 0.48)
      ctx.stroke()
      break
    }
    case 'code':
      label(card.label, x + pad * 0.7, y + card.padY * size + size * 0.68, textColor, 0.4)
      ctx.fillRect(x + pad + size * 0.55, y, thin, h)
      break
    case 'paper': {
      ctx.fillRect(x + pad, y + card.padY * size * 0.7, size * 0.55, size * 0.08)
      ctx.font = labelFont(size)
      const lw = ctx.measureText(card.label).width
      label(card.label, x + w - pad - lw, y + card.padY * size * 0.7 + size * 0.34, textColor, 0.6)
      break
    }
  }
}

/** Pieces that fly out round the words and hang there, `u` seconds in. */
export function drawConfetti(ctx: Ctx2D, colors: readonly string[], cx: number, cy: number, rx: number, ry: number, size: number, u: number): void {
  if (u < 0 || !colors.length) return
  const n = 18
  const out = 1 - (1 - Math.min(1, u / 0.55)) ** 3
  const alpha = Math.min(1, u / 0.1) * (1 - Math.min(1, Math.max(0, (u - 2) / 0.8)))
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha *= alpha
  for (let i = 0; i < n; i++) {
    const turn = ((i + 0.5 + hash2(i, 5) * 0.4) / n) * Math.PI * 2
    const far = 1.02 + 0.13 * (1 + hash2(i, 9))
    const s = size * (0.15 + 0.05 * hash2(i, 13))
    ctx.save()
    ctx.translate(cx + Math.cos(turn) * (rx + size * 0.35) * far * out, cy + Math.sin(turn) * (ry + size * 0.3) * far * out + Math.sin(u * 2 + i) * size * 0.05)
    ctx.rotate(i + u * hash2(i, 17) * 2)
    ctx.fillStyle = colors[i % colors.length]
    ctx.beginPath()
    if (i % 3 === 0) ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2)
    else if (i % 3 === 1) ctx.rect(-s / 2, -s / 2, s, s)
    else {
      ctx.moveTo(0, -s * 0.7)
      ctx.lineTo(s * 0.65, s * 0.5)
      ctx.lineTo(-s * 0.65, s * 0.5)
      ctx.closePath()
    }
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
