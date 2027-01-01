// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The designed subtitle looks in the program itself: every tile drawn, a click
// puts the look on, its font and colours change under the grid and in the
// Subtitles tab, a title added afterwards stays plain, and undo brings it back.
// CAPTION_SHOTS=<folder> also keeps pictures of the panel.
import { join } from 'node:path'
import { SUBS } from '../media.mjs'
export const name = 'caption-design-looks'

export async function run({ c, app, media, lib }) {
  const { assert } = lib
  const shots = process.env.CAPTION_SHOTS
  const shot = async (n) => { if (shots) await c.shot(join(shots, n + '.png')) }
  const [talk] = await lib.seedAssets(app, c, [media.talk])
  await lib.seedTimeline(c, [talk.id])
  await lib.openCards(c, ['Caption looks', 'Big word', 'Whole line', 'Card and extras'])
  await lib.dockPage(c, 'captions')
  c.chooseFiles([media.srt])
  await c.click('subs.import-srt')
  await c.waitFor('the subtitles', async () => (await c.st((s) => s.project.captions.length)) === SUBS.length)
  await lib.seek(c, (SUBS[0].start + SUBS[0].end) / 2)
  await c.waitId('captions.look.mango')
  const empty = await c.run(() => [...document.querySelectorAll('[data-testid^="captions.look."] canvas')].filter((cv) => {
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return false
    return true
  }).length)
  assert.equal(empty, 0, 'every tile drawn')
  const ids = await c.run(() => [...document.querySelectorAll('[data-testid^="captions.look."]')].map((e) => e.dataset.testid))
  assert.ok(ids.length >= 130, `${ids.length} looks`)
  await shot('gallery-1')
  for (const [i, id] of ['captions.look.ruby', 'captions.look.pinknight', 'captions.look.blockwipe'].entries()) {
    await c.run((x) => document.querySelector(`[data-testid="${x}"]`).scrollIntoView({ block: 'center' }), id)
    await shot('gallery-' + (i + 2))
  }

  const style = () => c.st((s) => s.project.captionStyle)
  const past = await c.st((s) => s.past.length)
  await c.click('captions.look.mango')
  await c.waitFor('mango worn', async () => (await c.attr('captions.look.mango', 'aria-pressed')) === 'true', 3000)
  assert.equal((await style()).keyWord.fontFamily, 'Archivo Expanded')
  assert.equal(await c.st((s) => s.past.length), past + 1, 'one undo step')
  await c.waitId('captions.look-edit')
  await c.run(() => document.querySelector('[data-testid="captions.look-edit"]').scrollIntoView({ block: 'center' }))
  await shot('quick-edit')

  // The rest of the settings, in the Subtitles tab.
  await c.click('inspector.tab.subs')
  await c.waitId('subs.big.motion')
  await c.run(() => document.querySelector('[data-testid="subs.big.on"]').scrollIntoView({ block: 'start' }))
  await c.select('subs.big.motion', 'letters')
  await c.waitFor('the animation', async () => (await style()).keyWord.motion === 'letters', 3000)
  await shot('big-word-settings')
  await c.click('subs.big.on')
  await c.waitFor('the big word off', async () => (await style()).keyWord.enabled === false, 3000)
  await c.click('subs.big.on')
  await c.waitFor('and on, as it was', async () => { const k = (await style()).keyWord; return k.enabled && k.fontFamily === 'Archivo Expanded' }, 3000)

  // A card look: its small words and its colour are the user's to change.
  await c.click('captions.look.breakingtyper')
  await c.waitFor('the card worn', async () => (await style()).card?.label === 'BREAKING', 3000)
  await c.run(() => document.querySelector('[data-testid="captions.look-edit"]').scrollIntoView({ block: 'center' }))
  await shot('card-edit')
  await c.click('subs.card.on')
  await c.waitFor('the card off', async () => (await style()).card.enabled === false, 3000)
  await c.click('captions.look.champion')
  await c.waitFor('the card gone with its look', async () => { const s = await style(); return !s.card && s.keyWord.depth?.enabled }, 3000)

  // A title added now is plain text, whatever the subtitles wear.
  await lib.seek(c, 6)
  await lib.addText(c)
  const text = await c.waitFor('a title', async () => c.st((s) => s.project.captions.find((x) => x.manual && !x.shape) ?? null))
  assert.ok(text.style, 'with a style of its own')
}
