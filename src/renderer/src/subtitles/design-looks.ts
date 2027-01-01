// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The designed subtitle looks of the Captions page: fonts, colours and
// animation together, every part a setting the user can change afterwards.
// One look for each idea: where several were alike, the clearest was kept.
// Only fonts the program carries (fonts.ts). Pure data; the names are in
// ui/strings-caption-looks.ts.
import type { CaptionStyle } from '../types'
import { KEY_WORD_DEFAULT, type KeyWordLook } from './key-line'

export type LookGroup = 'everyday' | 'glow' | 'elegant' | 'script' | 'impact'
type Look = Partial<CaptionStyle>
type Motion = NonNullable<CaptionStyle['popup']['style']>

const SOFT = { enabled: true, color: '#000000', blur: 14, dx: 0, dy: 3 }
const words = (style: Motion, duration: number, intensity = 1): CaptionStyle['popup'] => ({ enabled: true, duration, intensity, style })
/** Ordinary words: a face, white, no outline, a soft shadow. */
const text = (fontFamily: string, fontWeight: number, more: Look = {}): Look => ({
  fontFamily, fontWeight, color: '#ffffff', outlineWidth: 0, shadow: SOFT, popup: words('lift', 0.22), ...more
})
const spoken = (color: string, scale = 1): CaptionStyle['highlight'] => ({ enabled: true, color, scale })
/** The big word: a face, a size, a two-colour fill with its glow, a motion. */
const big = (fontFamily: string, fontWeight: number, scale: number, fill: [string, string], motion: KeyWordLook['motion'], duration: number, more: Partial<KeyWordLook> = {}): KeyWordLook => ({
  ...KEY_WORD_DEFAULT, fontFamily, fontWeight, scale, color: fill[1], gradient: { enabled: fill[0] !== fill[1], from: fill[0], to: fill[1] },
  glow: 0.5, glowColor: fill[1], motion, duration, ...more
})

export const DESIGN_LOOKS: [id: string, look: Look, group: LookGroup][] = [
  // ---- every word alike ---------------------------------------------------------------
  ['quickpop', text('Montserrat', 900, { uppercase: true, outlineColor: '#000000', outlineWidth: 9, popup: words('pop', 0.18, 0.9), highlight: spoken('#ffdc2e', 1.04) }), 'everyday'],
  ['softrise', text('Poppins', 600, { popup: words('blurrise', 0.4) }), 'everyday'],
  ['dim', text('Montserrat', 800, { popup: words('plain', 0.16), unsaid: { enabled: true, opacity: 0.28 } }), 'everyday'],
  ['warmfill', text('Inter', 800, { popup: { enabled: false, duration: 0.16, intensity: 1, style: 'pop' }, said: { enabled: true, from: '#ffe08a', to: '#ff7a3d' } }), 'everyday'],
  ['freshink', text('Archivo Black', 400, { uppercase: true, outlineColor: '#08070c', outlineWidth: 8, popup: words('rise', 0.2), highlight: spoken('#4dff88', 1.05) }), 'everyday'],
  ['oneword', text('Montserrat', 900, { uppercase: true, outlineColor: '#000000', outlineWidth: 8, popup: words('pop', 0.14, 0.6), oneWord: true }), 'everyday'],
  ['slideup', text('Inter', 800, { popup: words('maskup', 0.38) }), 'everyday'],
  ['dropdown', text('Poppins', 800, { popup: words('drop', 0.3) }), 'everyday'],
  ['leanin', text('Montserrat', 800, { popup: words('lean', 0.34) }), 'everyday'],
  ['sideletters', text('Poppins', 800, { popup: words('letterfade', 0.34) }), 'everyday'],
  ['letterpop', text('Montserrat', 800, { popup: words('sprout', 0.2) }), 'everyday'],
  ['typewriter', text('Inter', 700, { popup: words('type', 0.3), enter: { style: 'fade', duration: 0.1, color: '#ffffff' } }), 'everyday'],
  ['limemarker', text('Inter', 800, { popup: words('marker', 0.2), highlight: { enabled: false, color: '#111111', scale: 1, boxColor: '#c6f432' }, enter: { style: 'fade', duration: 0.1, color: '#ffffff' } }), 'everyday'],
  ['minimal', text('Inter', 500, { uppercase: true, letterSpacing: 7, popup: { enabled: false, duration: 0.16, intensity: 1, style: 'pop' }, enter: { style: 'fade', duration: 0.3, color: '#ffffff' } }), 'everyday'],
  // ---- a small line and a glowing big word --------------------------------------------
  ['mango', text('Poppins', 600, { keyWord: big('Archivo Expanded', 900, 1.75, ['#fff0a0', '#ff9d1c'], 'slam', 0.16) }), 'glow'],
  ['mint', text('Poppins', 600, { keyWord: big('Montserrat', 900, 2.1, ['#d9fff0', '#1fe0a0'], 'letters', 0.34) }), 'glow'],
  ['violet', text('Poppins', 600, { keyWord: big('Poppins', 800, 2.1, ['#f0dcff', '#a24bff'], 'focus', 0.45, { uppercase: false }) }), 'glow'],
  ['ruby', text('Oswald', 600, { keyWord: big('Anton', 400, 2.3, ['#ffb0a8', '#ff2340'], 'wipe', 0.4) }), 'glow'],
  ['clearsky', text('Inter', 600, { keyWord: big('Archivo Expanded', 900, 1.75, ['#f2fbff', '#3fb4ff'], 'maskup', 0.42) }), 'glow'],
  ['limehit', text('Poppins', 600, { keyWord: big('Archivo Black', 400, 2.2, ['#f8ffb0', '#b4f000'], 'hit', 0.24) }), 'glow'],
  ['money', text('Inter', 800, { keyWord: big('Inter', 900, 2, ['#7dff78', '#22d61c'], 'pop', 0.22) }), 'glow'],
  // ---- serifs ------------------------------------------------------------------------------
  ['oldgold', text('Instrument Serif', 400, { uppercase: true, letterSpacing: 8, popup: words('fade', 0.35), keyWord: big('Playfair Display', 800, 2, ['#fff3c4', '#c98a1b'], 'shine', 0.5, { uppercase: false, glow: 0.28 }) }), 'elegant'],
  ['roseserif', text('Instrument Serif', 400, { popup: words('fade', 0.35), keyWord: big('Playfair Display', 800, 2.2, ['#ffe9ec', '#f08aa0'], 'focus', 0.7, { uppercase: false, italic: true, glow: 0.28 }) }), 'elegant'],
  ['reditalic', text('Inter', 800, { popup: words('focus', 0.3), keyWord: big('Playfair Display', 700, 1.35, ['#ef3b45', '#ef3b45'], 'focus', 0.45, { uppercase: false, italic: true, glow: 0 }) }), 'elegant'],
  ['silver', text('Instrument Serif', 400, { italic: true, popup: words('fade', 0.35), keyWord: big('Instrument Serif', 400, 1.9, ['#ffffff', '#9fb0c6'], 'spread', 0.9, { letterSpacing: 0.08, glow: 0.2 }) }), 'elegant'],
  ['evening', text('Playfair Display', 800, { popup: words('fade', 0.3), keyWord: big('Instrument Serif', 400, 1.5, ['#ffe2c2', '#ffb070'], 'maskup', 0.6, { uppercase: false, italic: true, glow: 0.2 }) }), 'elegant'],
  ['emeraldserif', text('Instrument Serif', 400, { uppercase: true, letterSpacing: 6, popup: words('fade', 0.35), keyWord: big('Playfair Display', 900, 2.1, ['#d9ffe9', '#25b877'], 'letterfade', 0.5, { uppercase: false, glow: 0.28 }) }), 'elegant'],
  // ---- handwriting with bold -----------------------------------------------------------------
  ['desiscript', text('Archivo Expanded', 900, { uppercase: true, keyWord: big('Pacifico', 400, 1.9, ['#fff2b8', '#ff9a3a'], 'wipe', 0.5, { uppercase: false, glow: 0.3 }) }), 'script'],
  ['pinknight', text('Oswald', 600, { uppercase: true, letterSpacing: 7, keyWord: big('Pacifico', 400, 2.2, ['#ffe3f5', '#ff3fa8'], 'flicker', 0.42, { uppercase: false, glow: 0.7 }) }), 'script'],
  ['boldink', text('Permanent Marker', 400, { color: '#ffcf9a', keyWord: big('Archivo Black', 400, 1.9, ['#fff4dc', '#ff6a2b'], 'tilt', 0.34) }), 'script'],
  // ---- loud ------------------------------------------------------------------------------------
  ['headline', text('Anton', 400, { uppercase: true, popup: words('maskup', 0.36), keyWord: big('Anton', 400, 1.7, ['#ffe9a0', '#ffc400'], 'maskup', 0.42, { glow: 0.16 }) }), 'impact'],
  ['fastlane', text('Anton', 400, { uppercase: true, italic: true, popup: words('rush', 0.3), keyWord: big('Anton', 400, 2, ['#d8f6ff', '#12c8ff'], 'rush', 0.3, { italic: true, glow: 0.35 }) }), 'impact'],
  ['stamp', text('Poppins', 600, { keyWord: big('Archivo Black', 400, 2.2, ['#ffffff', '#d6d9e2'], 'slam', 0.16, { glow: 0.16 }) }), 'impact'],
  ['sunset', text('Poppins', 600, { keyWord: big('Montserrat', 900, 2.2, ['#ffd95e', '#ff4f8b'], 'letters', 0.34, { glowColor: '#ff5f8f' }) }), 'impact'],
  ['hotdeal', text('Poppins', 600, { keyWord: big('Luckiest Guy', 400, 1.9, ['#fff27a', '#ffb800'], 'bounce', 0.4, { glow: 0, outlineWidth: 14, outlineColor: '#08070c' }) }), 'impact'],
  ['redline', text('Inter', 600, { keyWord: big('Inter', 800, 1.7, ['#ffffff', '#ffffff'], 'maskup', 0.42, { uppercase: false, glow: 0, underline: { enabled: true, color: '#ff3b4e' } }) }), 'impact'],
  ['icecut', text('Oswald', 600, { uppercase: true, letterSpacing: 3, keyWord: big('Bebas Neue', 400, 2.9, ['#ffffff', '#7fd4ff'], 'slice', 0.34) }), 'impact'],
  ['gaming', text('Montserrat', 900, { uppercase: true, outlineColor: '#000000', outlineWidth: 13, popup: words('plain', 0.16), enter: { style: 'shake', duration: 0.2, color: '#ffffff' } }), 'impact'],
  ['comic', text('Bangers', 400, { uppercase: true, color: '#ffe12e', outlineColor: '#000000', outlineWidth: 12, letterSpacing: 2, popup: { enabled: false, duration: 0.16, intensity: 1, style: 'pop' }, highlight: spoken('#ff5147', 1.06), enter: { style: 'bounce', duration: 0.34, color: '#ffffff' } }), 'impact'],
  ['blockwipe', text('Poppins', 800, { popup: { enabled: false, duration: 0.16, intensity: 1, style: 'pop' }, enter: { style: 'block', duration: 0.6, color: '#25d0c2' } }), 'impact'],
  ['doubleblock', text('Poppins', 800, { popup: { enabled: false, duration: 0.16, intensity: 1, style: 'pop' }, enter: { style: 'blocks', duration: 0.5, color: '#e5322d' } }), 'impact']
]
