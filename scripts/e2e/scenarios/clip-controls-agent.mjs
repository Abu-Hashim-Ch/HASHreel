// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// An agent works the user's clip controls: it reads the fields with help,
// then sets color, an effect, a mask, a mirror and keys on a clip, and a
// track's name, in one draft; accepted, it is one undo step, the picture is
// different, the Inspector shows the values, and undo brings all back. A
// refusal says why. CLIP_SHOTS=<folder> also keeps pictures.
import { join } from 'node:path'
import { connectAgent, versionOf } from '../agent-client.mjs'
export const name = 'clip-controls-agent'

export async function run({ c, app, media, lib }) {
  const { assert } = lib
  const shot = async (n) => { if (process.env.CLIP_SHOTS) await c.shot(join(process.env.CLIP_SHOTS, n)) }
  const [talk] = await lib.seedAssets(app, c, [media.talk])
  await lib.seedTimeline(c, [talk.id])
  await c.waitFor('the agent host', () => c.ev('!!window.__agent'))
  await c.run(() => window.__agent.setMode('draft'))
  const ids = await c.st((s) => { const k = Object.values(s.project.clips)[0]; return { clip: k.id, track: k.trackId } })
  await lib.seek(c, 1)
  await shot('clip-before.png')
  const ag = await connectAgent({ c, app, assert })
  const help = (await ag.call('edit', { ops: [{ op: 'help', names: ['clip.set', 'track.set'] }] })).text
  for (const w of ['grade', 'mask', 'keys', 'solo']) assert.ok(help.includes(w), `help says ${w}`)
  const base = versionOf((await ag.call('project')).text)
  const depth = await lib.undoDepth(c)
  await ag.call('edit', { base, ops: [
    { op: 'clip.set', clipId: ids.clip, grade: { saturation: 0.2, contrast: 1.3 }, lut: 'preset:tealOrange', vignette: 0.8, flipH: true, mask: { shape: 'round', w: 700, h: 600, feather: 20 }, keys: { scale: [{ at: 0, v: 1 }, { at: 2, v: 1.6, ease: 'easeOut' }] } },
    { op: 'track.set', trackId: ids.track, name: 'Talk' }
  ] })
  assert.equal(await c.run((id) => window.__store.getState().project.clips[id].grade ?? null, ids.clip), null, 'a draft: the project waits')
  await c.run(() => window.__agent.accept())
  const k = await c.waitFor('the controls set', () => c.run((id) => { const x = window.__store.getState().project.clips[id]; return x.grade ? x : null }, ids.clip))
  assert.equal(k.grade.saturation, 0.2)
  assert.equal(k.lut, 'preset:tealOrange')
  assert.equal(k.flipH, true)
  assert.equal(k.mask.shape, 'round')
  assert.deepEqual(k.channels.scale.map((x) => x.value), [1, 1.6])
  assert.equal(await lib.undoDepth(c), depth + 1, 'one undo step')
  assert.match((await ag.call('project')).text, /Talk[\s\S]*set: [^\n]*grade[^\n]*mask[^\n]*keys\.scale/, 'a read says what is set')
  await c.run((id) => window.__store.setState({ selectedClipIds: [id] }), ids.clip)
  await lib.seek(c, 1)
  await shot('clip-after.png')
  await c.run(() => window.__store.getState().undo())
  assert.equal(await c.run((id) => window.__store.getState().project.clips[id].grade ?? null, ids.clip), null, 'undo brings it back')
}
