// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The designed subtitles: which word is the big one, how the line breaks
// round it, that only subtitles asking for it take the new drawing path, and
// that every look and animation draws at every moment without a broken number
// or a canvas state left behind.
import './dom-stub'
import assert from 'node:assert/strict'
import test from 'node:test'
import { BOX_DEFAULT, bigWordLines, bigWords, CARD_DECOS, CARD_DEFAULT, KEY_WORD_DEFAULT, POPUPS, STRIPS_DEFAULT, TAIL_DEFAULT, toggleBigWords } from '../renderer/src/subtitles/key-line'
import { DESIGN_LOOKS } from '../renderer/src/subtitles/design-looks'
import { gridLooks, styleWithLook, wearsLook } from '../renderer/src/subtitles/caption-looks'
import { DESIGN_MOTIONS, hasDesign } from '../renderer/src/playback/draw/caption-design'
import { drawCaptions } from '../renderer/src/playback/draw/captions'
import { STRINGS } from '../renderer/src/ui/strings'
import { setCaptionStyle } from '../renderer/src/commands/captions'
import { defaultCaptionStyle, type Caption, type CaptionStyle } from '../renderer/src/types'

const cap = (text: string, more: Partial<Caption> = {}): Caption =>
  ({ id: 'c1', start: 0, end: 2.4, text, words: text.split(' ').map((w, i) => ({ text: w, start: i * 0.4, end: i * 0.4 + 0.4 })), ...more }) as Caption

test('the big word: your choice, else the strong one, else the longest, else by place', () => {
  const auto = { pick: 'auto' as const, count: 1 }
  const line = ['yeh', 'sabse', 'zaroori', 'baat', 'hai']
  assert.deepEqual(bigWords(line, auto), [2], 'the longest, not the small last one')
  assert.deepEqual(bigWords(['sirf', '50%', 'discount', 'aaj'], auto), [1], 'a number')
  assert.deepEqual(bigWords(line, auto, [4]), [4], 'yours wins')
  assert.deepEqual(bigWords(line, auto, []), [], 'none is a choice too')
  assert.deepEqual(bigWords(line, auto, [9]), [], 'a word that is gone')
  assert.deepEqual(bigWords(line, { pick: 'last', count: 2 }), [3, 4])
  assert.deepEqual(bigWords(line, { pick: 'first', count: 9 }), [0, 1, 2, 3, 4])
  assert.deepEqual(bigWords([], auto), [])
  assert.deepEqual(bigWords(line, { pick: 'first', count: 99 }, [1]), [0, 1, 2, 3, 4], 'every word, whatever is marked')
})

test('the big word stands on a line of its own, or inside its line', () => {
  const w = ['yeh', 'sabse', 'zaroori', 'baat', 'hai']
  assert.deepEqual(bigWordLines(w, new Set([2]), true, 28), [[0, 1], [2], [3, 4]])
  assert.deepEqual(bigWordLines(w, new Set([2]), false, 28), [[0, 1, 2, 3, 4]])
  assert.deepEqual(bigWordLines(w, new Set(), true, 10), [[0, 1], [2], [3, 4]])
})

test('a word clicked in the preview: it becomes the big one; again: none', () => {
  const c = cap('yeh sabse zaroori baat hai')
  const first = toggleBigWords(c, KEY_WORD_DEFAULT, [3])
  assert.deepEqual(first, [3], 'in place of the automatic one')
  assert.deepEqual(toggleBigWords({ ...c, marks: first }, KEY_WORD_DEFAULT, [4]), [3, 4])
  assert.deepEqual(toggleBigWords({ ...c, marks: first }, KEY_WORD_DEFAULT, [3]), [])
})

test('only a subtitle that asks for it is drawn the new way', () => {
  const base = defaultCaptionStyle()
  const big: CaptionStyle = { ...base, keyWord: KEY_WORD_DEFAULT }
  assert.equal(hasDesign(cap('a b'), base), false)
  assert.equal(hasDesign(cap('a b'), { ...base, popup: { enabled: true, duration: 0.2, intensity: 1, style: 'pop' }, highlight: { enabled: true, color: '#ffffff', scale: 1 } }), false)
  assert.equal(hasDesign(cap('a b'), { ...base, keyWord: { ...KEY_WORD_DEFAULT, enabled: false }, unsaid: { enabled: false, opacity: 0.2 }, enter: { style: 'none', duration: 1, color: '#ffffff' } }), false)
  assert.equal(hasDesign(cap('a b'), big), true)
  assert.equal(hasDesign(cap('a b', { manual: true }), big), false, 'a title starts as a copy of the subtitle style')
  for (const m of DESIGN_MOTIONS) assert.equal(hasDesign(cap('a b'), { ...base, popup: { enabled: true, duration: 0.2, intensity: 1, style: m } }), true, m)
})

/** A canvas that only counts: every number it is given must be one. */
function fakeCanvas(): { ctx: OffscreenCanvasRenderingContext2D; depth: () => number; texts: string[] } {
  let depth = 0
  const texts: string[] = []
  const own: Record<string, unknown> = { globalAlpha: 1, letterSpacing: '0px', font: '' }
  const check = (name: string, a: unknown[]): void => {
    for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${name}(${a.join(', ')})`)
  }
  const ctx = new Proxy(own, {
    get(o, k: string) {
      if (k in o) return o[k]
      return (...a: unknown[]) => {
        check(k, a)
        if (k === 'save') depth++
        if (k === 'restore') depth--
        assert.ok(depth >= 0, 'restored more than saved')
        if (k === 'fillText' || k === 'strokeText') texts.push(String(a[0]))
        if (k === 'measureText') {
          const size = Number(/(\d+(?:\.\d+)?)px/.exec(String(o.font))?.[1] ?? 10)
          return { width: String(a[0]).length * size * 0.55, actualBoundingBoxAscent: size * 0.72, actualBoundingBoxDescent: size * 0.1 }
        }
        if (k.startsWith('create')) return { addColorStop: (at: number) => assert.ok(at >= 0 && at <= 1, `a colour stop at ${at}`) }
        return undefined
      }
    },
    set(o, k: string, v: unknown) {
      check(k, [v])
      o[k] = v
      return true
    }
  })
  return { ctx: ctx as unknown as OffscreenCanvasRenderingContext2D, depth: () => depth, texts }
}

test('every look draws at every moment: real numbers, the canvas given back, the whole line at the end', () => {
  const plain = defaultCaptionStyle()
  for (const [id, look] of DESIGN_LOOKS) {
    const style = styleWithLook(plain, look)
    for (const [W, H] of [[1080, 1920], [1920, 1080]]) {
      for (const c of [cap('yeh sabse zaroori baat hai'), cap('haan'), cap('no timed words here', { words: undefined })]) {
        for (let t = 0; t < 2.4; t += 0.05) {
          const f = fakeCanvas()
          drawCaptions(f.ctx, [c], style, t, W, H)
          assert.equal(f.depth(), 0, `${id} at ${t.toFixed(2)}`)
        }
      }
    }
    const f = fakeCanvas()
    drawCaptions(f.ctx, [cap('yeh sabse zaroori baat hai', { end: 6 })], style, 4, 1080, 1920)
    // (A word in several colours is drawn letter by letter, a hollow one by its edge.)
    const said = f.texts.join('').toLowerCase()
    for (const w of style.oneWord ? ['hai'] : ['yeh', 'sabse', 'zaroori', 'baat', 'hai']) assert.ok(said.includes(w), `${id}: ${w}`)
  }
})

test('every word animation works for the words and for the big word', () => {
  for (const m of POPUPS) {
    const style: CaptionStyle = { ...defaultCaptionStyle(), popup: { enabled: true, duration: 0.3, intensity: 1, style: m }, keyWord: { ...KEY_WORD_DEFAULT, motion: m, glow: 0.5 }, boil: { enabled: true, amount: 1, fps: 10 } }
    for (let t = 0; t < 2.4; t += 0.04) {
      const f = fakeCanvas()
      drawCaptions(f.ctx, [cap('yeh sabse zaroori baat hai')], style, t, 1080, 1920)
      assert.equal(f.depth(), 0, `${m} at ${t.toFixed(2)}`)
    }
  }
})

test('the looks: each worn after a click, gone after Plain, named in both languages, its colours ones the pickers take', () => {
  const ids = DESIGN_LOOKS.map(([id]) => id)
  assert.equal(new Set(ids).size, ids.length)
  const grid = gridLooks([], {})
  const words = STRINGS as Record<string, { en: string; tr?: string }>
  for (const [id, look, group] of DESIGN_LOOKS) {
    const on = styleWithLook(defaultCaptionStyle(), look)
    assert.ok(wearsLook(on, look), id)
    assert.ok(hasDesign(cap('a b'), on) || on.popup.enabled, id)
    assert.ok(wearsLook(styleWithLook(on, {}), {}), `${id}, then Plain`)
    assert.equal(grid.find((g) => g.id === id)?.group, group)
    assert.ok(words[`caps.look.${id}`]?.tr && words[`caps.group.${group}`]?.tr, id)
    JSON.stringify(look, (k, v: unknown) => {
      if (/colou?r$|^from$|^to$/i.test(k)) assert.match(String(v), /^#[0-9a-f]{6}$/, `${id} ${k}`)
      return v
    })
  }
  for (const m of POPUPS) assert.ok(words[`insp.popup.style.${m}`]?.tr, m)
})

test('an agent puts on a look by name and changes its big word, with the place and size kept', () => {
  const p = { captionStyle: { ...defaultCaptionStyle(), fontSize: 71, posY: 0.7 } } as unknown as Parameters<typeof setCaptionStyle.apply>[0]
  const run = (params: unknown): void => {
    const errors: string[] = []
    setCaptionStyle.params.check(params, '', errors)
    assert.deepEqual(errors, [])
    setCaptionStyle.apply(p, params as never, undefined as never)
  }
  run({ look: 'ruby', bigWord: { color: '#ffffff', colorTo: '#00aa00', fontFamily: 'Bangers' }, patch: { color: '#eeeeee' } })
  assert.equal(p.captionStyle.fontFamily, 'Oswald')
  assert.equal(p.captionStyle.color, '#eeeeee')
  assert.deepEqual([p.captionStyle.fontSize, p.captionStyle.posY], [71, 0.7])
  assert.deepEqual(p.captionStyle.keyWord?.gradient, { enabled: true, from: '#ffffff', to: '#00aa00' })
  assert.equal(p.captionStyle.keyWord?.fontFamily, 'Bangers')
  assert.equal(p.captionStyle.keyWord?.glowColor, '#00aa00', 'the glow follows the new colour')
  assert.equal(p.captionStyle.keyWord?.motion, 'wipe', 'the rest of the look stays')
  run({ bigWord: { color: '#123456' } })
  assert.equal(p.captionStyle.keyWord?.gradient?.enabled, false)
  run({ look: 'plain', spokenColor: '#ffd23f' })
  assert.equal(p.captionStyle.keyWord, undefined)
  assert.equal(p.captionStyle.highlight?.color, '#ffd23f')
  // The card, the box and the rest: the field given changes, the look stays.
  const big = (): CaptionStyle['keyWord'] => p.captionStyle.keyWord
  run({ look: 'breakingtyper', card: { label: 'NEW', accent: '#123456' }, caretColor: '#00ff00' })
  assert.deepEqual([p.captionStyle.card?.label, p.captionStyle.card?.accent, p.captionStyle.card?.color, p.captionStyle.card?.deco], ['NEW', '#123456', '#ffffff', 'chip'])
  assert.deepEqual(p.captionStyle.caret, { enabled: true, shape: 'line', color: '#00ff00' })
  run({ look: 'lightbox', bigWord: { boxColor: '#00aaff', tilt: 5 } })
  assert.deepEqual([p.captionStyle.card, p.captionStyle.caret], [undefined, undefined], 'nothing of the look before')
  assert.deepEqual([big()?.box?.color, big()?.glowColor, big()?.tilt], ['#00aaff', '#00aaff', 5], 'the glow of the box follows it')
  run({ look: 'champion', bigWord: { colors: ['#ff0000', '#0000ff'], sideColor: '#111111' } })
  assert.deepEqual(big()?.palette, { enabled: true, smooth: true, colors: ['#ff0000', '#0000ff'] })
  assert.equal(big()?.depth?.color, '#111111')
  run({ bigWord: { color: '#ffffff' } })
  assert.equal(big()?.palette?.enabled, false, 'one colour given: that one shows')
  run({ look: 'splitflap', stripColor: '#333333' })
  assert.deepEqual([p.captionStyle.strips?.kind, p.captionStyle.strips?.color, p.captionStyle.strips?.other], ['flap', '#333333', '#333333'])
  run({ look: 'coverline', tailColor: '#ff8800' })
  assert.deepEqual([p.captionStyle.tail?.color, p.captionStyle.tail?.fontFamily], ['#ff8800', 'Oswald'])
  const bad: string[] = []
  setCaptionStyle.params.check({ look: 'nope' }, '', bad)
  assert.equal(bad.length, 1)
  assert.throws(() => setCaptionStyle.check!(p, {} as never), /nothing to change/)
})

test('the looks are in the operation\'s help, not in the list sent every time', async () => {
  const { editOperations, opsHelp } = await import('../renderer/src/agent/tools')
  const help = opsHelp(['caption.setStyle'])
  for (const w of ['look', 'mango', 'bigWord', 'spokenColor']) assert.ok(help.includes(w), w)
  assert.equal(editOperations().includes('mango'), false)
})

test('the looks use only fonts the program carries, and colours in their lists are colours', async () => {
  const { readFileSync } = await import('node:fs')
  const fonts = readFileSync('src/renderer/src/fonts.ts', 'utf8')
  for (const [id, look] of DESIGN_LOOKS) {
    for (const f of [look.fontFamily, look.keyWord?.fontFamily, look.tail?.fontFamily]) if (f) assert.ok(fonts.includes(`['${f}', `), `${id}: ${f}`)
    for (const c of [...(look.keyWord?.palette?.colors ?? []), ...(look.confetti?.colors ?? [])]) assert.match(c, /^#[0-9a-f]{6}$/, id)
  }
})

test('every decoration of the card, every strip, cursor and stack draws at every moment', () => {
  const base = defaultCaptionStyle()
  const styles: Partial<CaptionStyle>[] = [
    ...CARD_DECOS.map((deco) => ({ card: { ...CARD_DEFAULT, deco, label: 'NEWS', tilt: 3, borderWidth: 0.05 } })),
    ...(['words', 'line', 'flap'] as const).map((kind) => ({ strips: { ...STRIPS_DEFAULT, kind } })),
    ...(['line', 'block', 'under', 'dot'] as const).map((shape) => ({ caret: { enabled: true, shape, color: '#ffffff' } })),
    { stack: 'tower' }, { stack: 'steps' }, { confetti: { enabled: true, colors: ['#ff0000'] } }, { confetti: { enabled: true, colors: [] } },
    { keyWord: { ...KEY_WORD_DEFAULT, palette: { enabled: true, smooth: true, colors: ['#ff0000'] }, hollow: true, tilt: 8, box: BOX_DEFAULT, rules: { enabled: true, color: '#ffffff' } }, tail: TAIL_DEFAULT }
  ]
  for (const more of styles) {
    const style = { ...base, ...more } as CaptionStyle
    assert.ok(hasDesign(cap('a b'), style), JSON.stringify(more))
    for (const c of [cap('yeh sabse zaroori baat hai dosto suno'), cap('haan'), cap('no timed words', { words: undefined })]) {
      for (let t = 0; t < 2.9; t += 0.06) {
        const f = fakeCanvas()
        drawCaptions(f.ctx, [c], style, t, 1080, 1920)
        assert.equal(f.depth(), 0)
      }
    }
  }
})
