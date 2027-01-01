// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The studio commands and the looks and moves of clip.set: what an agent
// sends makes the project the user's button makes, and a refusal says why.
import { fixture, hash, resetWorld } from './undo-fixture'
import assert from 'node:assert/strict'
import test from 'node:test'
import { useStore } from '../renderer/src/state/store'
import { CommandError, commandByName, runCommand } from '../renderer/src/commands'
import { speechRanges } from '../renderer/src/commands/studio'
import { draftChanges } from '../renderer/src/agent/draft-words'
import { changeText } from '../renderer/src/agent/said'
import { projectText } from '../renderer/src/agent/format'
import { LOOK_PRESETS, NO_LOOK } from '../renderer/src/effects/look-data'
import { VOICE_PRESETS } from '../renderer/src/audio/clean'
import { MOVE_FEELS } from '../renderer/src/motion/picture-moves'
import type { Project } from '../renderer/src/types'

const S = useStore.getState
const run = (p: Project, name: string, a: object): Project => runCommand(p, commandByName(name), a, { random: Math.random, now: () => new Date() }).project
const base = (): Project => {
  const p = fixture()
  for (const a of p.assets) if (a.kind === 'video') a.hasAudio = true
  return p
}
/** New ids differ: they are numbered in the order they are met. */
const plain = (p: Project): string => {
  const seen = new Map<string, string>()
  return JSON.stringify(p).replace(/[0-9a-f]{8}-[0-9a-f-]{4,27}/g, (id) => seen.get(id) ?? (seen.set(id, `#${seen.size}`), seen.get(id)!))
}
function same(label: string, store: () => void, name: string, a: object): Project {
  resetWorld(); S().loadProject(base()); store()
  const x = S().project
  resetWorld(); S().loadProject(base())
  const y = run(S().project, name, a)
  assert.equal(plain(y), plain(x), label)
  return y
}
const refused = (name: string, a: object, why: RegExp, p = base()): void => assert.throws(() => run(p, name, a), (e: Error) => e instanceof CommandError && why.test(e.message), `${name} ${JSON.stringify(a)}`)
const speech: [number, number][] = [[1, 2.5], [5, 6]]
const duck = { cell: 0.1, duckRatio: 0.3, attack: 0.18, hold: 0.3, release: 0.45 }
const active = Array.from({ length: 60 }, (_, i) => (i >= 10 && i < 25) || i >= 50)

test('each studio command gives what its button gives', () => {
  same('freeze', () => { S().selectClip('cb'); S().setTime(15); S().insertFreezeFrame(3) }, 'studio.freeze', { clipId: 'cb', time: 15, hold: 3 })
  same('extract', () => S().extractAudio('cb'), 'studio.extractAudio', { clipId: 'cb' })
  same('duck', () => S().applyAutoDucking('a1', 'a2', active, duck), 'studio.duck', { voice: 'a1', music: 'a2', speech, level: 0.3 })
  same('look layer', () => S().addLookLayer(LOOK_PRESETS[0].look, 2, 8, 'all'), 'studio.addLook', { start: 2, end: 8, look: { preset: LOOK_PRESETS[0].id }, over: 'all' })
  same('clip look', () => S().setClipLook(['ca'], { ...NO_LOOK, grain: 0.5 }), 'clip.set', { clipId: 'ca', look: { grain: 0.5 } })
  same('voice sound', () => S().setClipAudioFx('sa', VOICE_PRESETS.podcast.fx as never), 'clip.set', { clipId: 'sa', audioFx: { preset: 'podcast' } })
})

test('lowering and cleaning are taken off again, back to what was there', () => {
  const p = base()
  const low = run(p, 'studio.duck', { voice: 'a1', music: 'a2', speech })
  assert.ok(low.clips.m1.volumeKeyframes!.some((k) => k.value < 0.3 * (p.clips.m1.volume || 1)))
  assert.deepEqual(run(low, 'studio.duck', { voice: 'a1', music: 'a2', speech: null }).clips.m1, p.clips.m1)
  const q = base()
  const src = q.assets.find((a) => a.id === q.clips.cb.assetId)!
  q.assets.push({ ...src, id: 'made', kind: 'audio', name: 'made', path: 'C:/made.wav' })
  const cleaned = run(q, 'studio.cleanVoice', { clipId: 'cb', assetId: 'made' })
  const sound = Object.values(cleaned.clips).find((c) => c.cleaned)!
  assert.equal(cleaned.clips.cb.audioExtracted, true, 'the picture gives its sound up')
  assert.equal(sound.linkId, cleaned.clips.cb.linkId)
  const back = run(cleaned, 'studio.cleanVoice', { clipId: sound.id, assetId: null })
  assert.equal(back.clips[sound.id].cleaned, undefined)
  assert.notEqual(back.clips[sound.id].assetId, 'made')
})

test('moves: set, turned heavier, taken off', () => {
  const p = run(base(), 'clip.set', { clipId: 'ov', moves: { actions: [{ kind: 'hop', at: 1 }, { kind: 'enter', at: 0, side: 'bottom' }], feel: 'heavy' } })
  assert.deepEqual(p.clips.ov.moves!.actions.map((a) => [a.kind, a.time, a.dur, a.side]), [['enter', 0, 0.8, 'bottom'], ['hop', 1, 0.6, undefined]])
  assert.deepEqual(p.clips.ov.moves!.physics, MOVE_FEELS.find((f) => f.id === 'heavy')!.physics)
  const q = run(p, 'clip.set', { clipId: 'ov', moves: { bounce: 0.9 } })
  assert.equal(q.clips.ov.moves!.actions.length, 2)
  assert.deepEqual([q.clips.ov.moves!.physics!.bounce, q.clips.ov.moves!.physics!.weight], [0.9, 0.85])
  assert.equal(run(q, 'clip.set', { clipId: 'ov', moves: null }).clips.ov.moves, undefined)
  refused('clip.set', { clipId: 'ov', moves: { bounce: 0.5 } }, /no moves yet/)
  refused('clip.set', { clipId: 'ov', moves: { actions: [{ kind: 'hop', at: 0, side: 'left' }] } }, /side is for enter and exit/)
})

test('a tracker: made, followed, moved, removed; the draft and a read say so', () => {
  const p = base()
  const q = run(p, 'studio.tracker', { name: 'Hand', keys: [{ time: 2, x: 5, y: 6 }, { time: 1, x: 1, y: 2 }], follow: ['ov', 'c1'] })
  const t = q.trackers![0]
  assert.deepEqual(t.keyframes.map((k) => k.x), [1, 5])
  assert.equal(q.captions.find((c) => c.id === 'c1')!.trackerId, t.id)
  assert.ok(draftChanges(p, q, []).map(changeText).includes('Motion trackers changed'))
  assert.match(projectText(q, { version: 'x-1', state: 'live' } as never), /Motion trackers: .*"Hand" \(2 keys\)/)
  assert.equal(run(q, 'studio.tracker', { trackerId: t.id, unfollow: ['ov'] }).clips.ov.trackerId, undefined)
  const gone = run(q, 'studio.tracker', { trackerId: t.id, remove: true })
  assert.equal(gone.trackers, undefined)
  assert.equal(gone.clips.ov.trackerId, undefined)
  refused('studio.tracker', { name: 'x' }, /needs keys/)
  refused('studio.tracker', { trackerId: 'nope', keys: [{ time: 0, x: 0, y: 0 }] }, /no tracker "nope"/)
})

test('refusals say why, and a locked track holds', () => {
  refused('studio.freeze', { clipId: 'cb', time: 1 }, /inside clip "cb"/)
  refused('studio.cleanVoice', { clipId: 'm1', assetId: 'nope' }, /no cleaned recording/)
  refused('studio.cleanVoice', { clipId: 'm1', assetId: null }, /original sound/)
  refused('studio.addLook', { start: 0, end: 5, look: {} }, /nothing to show/)
  refused('studio.duck', { voice: 'a1', music: 'a1', speech }, /two tracks/)
  refused('studio.duck', { voice: 'a1', music: 'a2', speech: [[900, 901]] }, /no clip of the music/)
  refused('clip.set', { clipId: 'ca', lookOver: 'all' }, /not a layer/)
  const p = base()
  p.tracks.find((t) => t.id === 'a2')!.locked = true
  refused('studio.duck', { voice: 'a1', music: 'a2', speech }, /locked/, p)
  refused('studio.cleanVoice', { clipId: 'm1', assetId: 'x' }, /locked/, p)
  const before = base()
  const h = hash(before)
  run(before, 'studio.freeze', { clipId: 'cb', time: 15 })
  assert.equal(hash(before), h, 'the project given is left as it was')
})

test('speech ranges are the detector\'s cells', () => {
  assert.deepEqual(speechRanges(active), speech)
  assert.deepEqual(speechRanges([false, false]), [])
})
