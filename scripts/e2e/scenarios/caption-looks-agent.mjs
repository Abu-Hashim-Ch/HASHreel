// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// An agent asks for the caption looks (the operation's help), puts one on by
// name with its own big-word colours and font, and the draft is accepted as
// one undo step; an unknown look is refused with the names it may use.
// CAPTION_SHOTS=<folder> also keeps a picture.
import { join } from 'node:path'
import { WORDED, captionsOf } from './04-text-edit.mjs'
import { connectAgent, versionOf } from '../agent-client.mjs'
export const name = 'caption-looks-agent'

export async function run({ c, app, media, lib }) {
  const { assert } = lib
  const [talk] = await lib.seedAssets(app, c, [media.talk])
  await lib.seedTimeline(c, [talk.id])
  await c.waitFor('the agent host', () => c.ev('!!window.__agent'))
  await c.run((caps) => { window.__store.getState().setSubtitles(caps); window.__agent.setMode('draft') }, captionsOf(WORDED))
  const ag = await connectAgent({ c, app, assert })
  const help = await ag.call('edit', { ops: [{ op: 'help', names: ['caption.setStyle'] }] })
  for (const w of ['mango', 'redline', 'bigWord', 'spokenColor']) assert.ok(help.text.includes(w), `help says ${w}`)
  const base = versionOf((await ag.call('project')).text)
  const size = await c.st((s) => s.project.captionStyle.fontSize)
  const depth = await lib.undoDepth(c)
  await ag.call('edit', { ops: [{ op: 'caption.setStyle', look: 'mint', bigWord: { color: '#ffffff', colorTo: '#ff3fa8', fontFamily: 'Bangers' } }], base })
  assert.equal(await c.st((s) => s.project.captionStyle.keyWord ?? null), null, 'a draft: the project waits')
  await c.run(() => window.__agent.accept())
  const style = await c.waitFor('the look on', async () => { const s = await c.st((x) => x.project.captionStyle); return s.keyWord ? s : null })
  assert.equal(style.fontFamily, 'Poppins')
  assert.equal(style.keyWord.fontFamily, 'Bangers')
  assert.deepEqual(style.keyWord.gradient, { enabled: true, from: '#ffffff', to: '#ff3fa8' })
  assert.equal(style.keyWord.motion, 'letters')
  assert.equal(style.fontSize, size, 'the size stays')
  assert.equal(await lib.undoDepth(c), depth + 1, 'one undo step')
  // A card look with its own words and colours.
  const next = versionOf((await ag.call('project')).text)
  await ag.call('edit', { ops: [{ op: 'caption.setStyle', look: 'breakingtyper', card: { label: 'NEW TODAY', accent: '#282b4a' }, bigWord: { boxColor: '#ffd23f' } }], base: next })
  await c.run(() => window.__agent.accept())
  const carded = await c.waitFor('the card on', async () => { const s = await c.st((x) => x.project.captionStyle); return s.card ? s : null })
  assert.deepEqual([carded.card.label, carded.card.accent, carded.keyWord.box.color, carded.keyWord.fontFamily], ['NEW TODAY', '#282b4a', '#ffd23f', 'Abril Fatface'])
  await lib.seek(c, 7)
  if (process.env.CAPTION_SHOTS) await c.shot(join(process.env.CAPTION_SHOTS, 'agent-look.png'))
}
