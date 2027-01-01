// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The big word of a subtitle (CaptionStyle.keyWord): which word(s) of a line
// are set in the second font, and how the line breaks round them. Pure: the
// renderer, the preview's word picker and the tests read it.
import type { Caption, CaptionStyle } from '../types'
import { bareWord, keyWordOf } from './keywords'

export type KeyWordLook = NonNullable<CaptionStyle['keyWord']>

/** The word animations, as the panels list them. */
export const POPUPS = [
  'pop', 'fade', 'rise', 'focus', 'soft', 'lift', 'ghost', 'fluid', 'plain', 'bloom', 'wave', 'glide', 'tilt', 'drift', 'type', 'marker', 'shimmer', 'flip',
  'drop', 'lean', 'rush', 'slam', 'hit', 'bounce', 'blurrise', 'maskup', 'wipe', 'letters', 'letterfade', 'sprout', 'spread', 'flicker', 'slice', 'shine',
  'spin', 'stretch', 'swing', 'zoom', 'scramble', 'glitch', 'echo'
] as const

/** What switching the big word on starts from. */
export const KEY_WORD_DEFAULT: KeyWordLook = {
  enabled: true, pick: 'auto', count: 1, ownLine: true,
  fontFamily: 'Archivo Black', fontWeight: 400, uppercase: true, scale: 2,
  color: '#ffd23f', gradient: { enabled: false, from: '#fff0a0', to: '#ff9d1c' },
  glow: 0, glowColor: '#ff9d1c', outlineWidth: 0, outlineColor: '#000000',
  motion: 'pop', duration: 0.25
}

/** What switching on each of the other parts starts from. */
export const BOX_DEFAULT: NonNullable<KeyWordLook['box']> = { enabled: true, color: '#8a3ffc', opacity: 1, radius: 0.06, padX: 0.2, padY: 0.16, borderColor: '#ffffff', borderWidth: 0 }
export const CARD_DEFAULT: NonNullable<CaptionStyle['card']> = {
  enabled: true, color: '#0b0b10', opacity: 1, borderColor: '#ffffff', borderWidth: 0, radius: 0.16, padX: 0.5, padY: 0.42, tilt: 0, align: 'center', deco: 'none', accent: '#e5322d', label: ''
}
export const CARD_DECOS = ['none', 'rules', 'double', 'diamond', 'tape', 'bar', 'top', 'bulbs', 'handles', 'quote', 'chip', 'message', 'chat', 'search', 'code', 'paper'] as const
export const STRIPS_DEFAULT: NonNullable<CaptionStyle['strips']> = { enabled: true, kind: 'words', color: '#1e1e22', other: '#29292e', tilt: 2 }
export const TAIL_DEFAULT: NonNullable<CaptionStyle['tail']> = { enabled: true, fontFamily: 'Caveat', fontWeight: 700, uppercase: false, scale: 1, color: '#ffd23f' }

/**
 * The words of a line that are big, by index. Your own choice (`marks`) wins,
 * an empty one meaning none. 'auto': the number, strong word or name the key
 * words look for, else the longest word (the last of equals): the last word
 * of a spoken line is often a small one ("hai", "is it").
 */
export function bigWords(words: readonly string[], look: Pick<KeyWordLook, 'pick' | 'count'>, marks?: readonly number[]): number[] {
  const n = words.length
  if (n === 0) return []
  // (A look whose every word is big stays so, whatever was marked.)
  if (look.pick !== 'auto' && look.count >= 99) return words.map((_, i) => i)
  if (marks) return marks.filter((i) => i >= 0 && i < n)
  const count = Math.max(1, Math.min(n, Math.round(look.count) || 1))
  if (look.pick === 'last') return Array.from({ length: count }, (_, k) => n - count + k)
  if (look.pick === 'first') return Array.from({ length: count }, (_, k) => k)
  const found = keyWordOf(words.join(' '))
  if (found && found.words.every((i) => i < n)) return found.words
  let best = n - 1
  let len = -1
  words.forEach((w, i) => {
    const l = Array.from(bareWord(w)).length
    if (l >= len) {
      best = i
      len = l
    }
  })
  return [best]
}

/** The words of a caption as shown: its timed words, else its text's. */
export const captionWords = (c: Pick<Caption, 'text' | 'words'>): string[] =>
  c.words?.length ? c.words.map((w) => w.text) : c.text.split(/\s+/).filter(Boolean)

/** A word clicked in the preview's word picker: one that is big goes back to
 *  small; the first choice replaces the automatic one, later ones add to it. */
export function toggleBigWords(c: Caption, look: KeyWordLook, clicked: number[]): number[] {
  const now = bigWords(captionWords(c), look, c.marks)
  if (clicked.every((i) => now.includes(i))) return now.filter((i) => !clicked.includes(i))
  return c.marks ? [...new Set([...now, ...clicked])].sort((a, b) => a - b) : [...clicked].sort((a, b) => a - b)
}

/** The lines: word indices, a run of big words on a line of its own when
 *  `ownLine`, the rest broken by characters as every subtitle is. */
export function bigWordLines(words: readonly string[], big: ReadonlySet<number>, ownLine: boolean, maxChars: number): number[][] {
  const lines: number[][] = []
  let line: number[] = []
  let chars = 0
  const close = (): void => {
    if (line.length) lines.push(line)
    line = []
    chars = 0
  }
  words.forEach((w, i) => {
    const isBig = big.has(i)
    const turn = ownLine && i > 0 && big.has(i - 1) !== isBig
    const full = line.length > 0 && chars + 1 + w.length > maxChars && !(ownLine && isBig)
    if (turn || full) close()
    chars += (line.length ? 1 : 0) + w.length
    line.push(i)
  })
  close()
  return lines
}
