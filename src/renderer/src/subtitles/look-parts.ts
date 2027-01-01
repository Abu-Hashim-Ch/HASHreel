// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The pieces the ready subtitle looks are put together from (design-looks.ts,
// type-looks.ts). Pure data.
import type { CaptionStyle } from '../types'
import { KEY_WORD_DEFAULT, type KeyWordLook } from './key-line'

export type LookGroup = 'everyday' | 'glow' | 'elegant' | 'script' | 'impact' | 'sticker' | 'card' | 'retro'
export type Look = Partial<CaptionStyle>
export type Motion = NonNullable<CaptionStyle['popup']['style']>

export const SOFT = { enabled: true, color: '#000000', blur: 14, dx: 0, dy: 3 }
export const words = (style: Motion, duration: number, intensity = 1): CaptionStyle['popup'] => ({ enabled: true, duration, intensity, style })
/** Ordinary words: a face, white, no outline, a soft shadow. */
export const text = (fontFamily: string, fontWeight: number, more: Look = {}): Look => ({
  fontFamily, fontWeight, color: '#ffffff', outlineWidth: 0, shadow: SOFT, popup: words('lift', 0.22), ...more
})
export const spoken = (color: string, scale = 1): CaptionStyle['highlight'] => ({ enabled: true, color, scale })
/** The big word: a face, a size, a two-colour fill with its glow, a motion. */
export const big = (fontFamily: string, fontWeight: number, scale: number, fill: [string, string], motion: KeyWordLook['motion'], duration: number, more: Partial<KeyWordLook> = {}): KeyWordLook => ({
  ...KEY_WORD_DEFAULT, fontFamily, fontWeight, scale, color: fill[1], gradient: { enabled: fill[0] !== fill[1], from: fill[0], to: fill[1] },
  glow: 0.5, glowColor: fill[1], motion, duration, ...more
})

/** A card behind it all. */
export const card = (color: string, more: Partial<NonNullable<CaptionStyle['card']>> = {}): Look => ({
  card: {
    enabled: true, color, opacity: 1, borderColor: '#ffffff', borderWidth: 0, radius: 0.16, padX: 0.5, padY: 0.42,
    tilt: 0, align: 'left', deco: 'none', accent: '#e5322d', label: '', ...more
  }
})
/** The box behind the big word. */
export const box = (color: string, more: Partial<NonNullable<KeyWordLook['box']>> = {}): KeyWordLook['box'] => ({
  enabled: true, color, opacity: 1, radius: 0.04, padX: 0.16, padY: 0.14, borderColor: '#ffffff', borderWidth: 0, ...more
})
export const letters = (...colors: string[]): KeyWordLook['palette'] => ({ enabled: true, colors, smooth: false })
export const across = (...colors: string[]): KeyWordLook['palette'] => ({ enabled: true, colors, smooth: true })
export const depth = (color: string, size = 0.09): KeyWordLook['depth'] => ({ enabled: true, color, size })
export const caret = (color: string, shape: NonNullable<CaptionStyle['caret']>['shape'] = 'line'): Look => ({ caret: { enabled: true, shape, color } })
export const NOT_MOVING: CaptionStyle['popup'] = { enabled: false, duration: 0.16, intensity: 1, style: 'pop' }
