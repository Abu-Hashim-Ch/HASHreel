// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// clip.set with the rest of a clip's controls, and track.set: an agent gets
// what the user's sliders and buttons give (the same project), within their
// limits, and the fields are read with help, not sent with every list.
import { fixture, hash, resetWorld } from './undo-fixture'
import assert from 'node:assert/strict'
import test from 'node:test'
import { useStore } from '../renderer/src/state/store'
import { CommandError, commandByName, runCommand, type CommandEnv } from '../renderer/src/commands'
import { familyOf } from '../renderer/src/agent/families'
import { editOperations, opsHelp } from '../renderer/src/agent/tools'
import { draftChanges } from '../renderer/src/agent/draft-words'
import { changeText, wordsText } from '../renderer/src/agent/said'
import type { Project } from '../renderer/src/types'

const S = useStore.getState
const env = (): CommandEnv => ({ random: Math.random, now: () => new Date() })
const set = (p: Project, clipId: string, a: object): Project => runCommand(p, commandByName('clip.set'), { clipId, ...a }, env()).project
const track = (p: Project, a: object): Project => runCommand(p, commandByName('track.set'), a, env()).project

/** The store's way and clip.set give the same project. */
function same(label: string, store: () => void, clipId: string, a: object): void {
  resetWorld(); S().loadProject(fixture()); store()
  const x = S().project
  resetWorld(); S().loadProject(fixture())
  const y = set(S().project, clipId, a)
  assert.deepEqual(JSON.parse(JSON.stringify(y.clips[clipId])), JSON.parse(JSON.stringify(x.clips[clipId])), label)
  assert.equal(hash(y), hash(x), label)
}

test('each control: clip.set gives what the slider or button gives', () => {
  same('grade', () => S().setClipGrade('ca', { saturation: 1.3, warmth: 0.2 }), 'ca', { grade: { saturation: 1.3, warmth: 0.2 } })
  same('tone', () => S().setClipTone('ca', { exposure: 0.5 }), 'ca', { tone: { exposure: 0.5 } })
  same('lut', () => { S().setClipLut('ca', 'preset:night'); S().setClipLutAmount('ca', 0.4) }, 'ca', { lut: 'preset:night', lutAmount: 0.4 })
  same('blur', () => S().setClipBlur('ca', 12), 'ca', { blur: 12 })
  same('effects', () => S().setClipEffect('ca', { sharpen: 0.3, vignette: 0.5, grain: 0.2, chromaAb: 4, duotone: { dark: '#000000', light: '#ffffff' }, videoFx: { style: 'vhs', amount: 0.6 } } as never), 'ca', { sharpen: 0.3, vignette: 0.5, grain: 0.2, chromaAb: 4, duotone: { dark: '#000000', light: '#ffffff' }, videoFx: { style: 'vhs' } })
  same('glow, halation, mosaic, isolate', () => S().setClipFx('ca', { bloom: { amount: 0.5 }, halation: { amount: 0.4 }, mosaic: 20, isolate: { color: '#00ff00' } }), 'ca', { bloom: { amount: 0.5 }, halation: { amount: 0.4 }, mosaic: 20, isolate: { color: '#00ff00' } })
  same('crop', () => S().setClipCrop('ca', { l: 0.1, b: 0.2 }), 'ca', { crop: { l: 0.1, b: 0.2 } })
  same('green screen', () => S().setClipChroma('ca', { enabled: true, color: '#00ff00' }), 'ca', { chroma: { color: '#00ff00' } })
  same('mask', () => S().setClipMask('ca', { shape: 'round', feather: 10, invert: true }), 'ca', { mask: { shape: 'round', feather: 10, invert: true } })
  same('pen mask', () => S().setClipMask('ca', { shape: 'path' }), 'ca', { mask: { shape: 'path' } })
  same('blend', () => S().setClipBlendMode('ov', 'screen'), 'ov', { blend: { mode: 'screen' } })
  same('flip', () => S().setClipFlip('ca', { h: true }), 'ca', { flipH: true })
  same('reverse', () => S().toggleReverse('ca'), 'ca', { reversed: true })
  same('fill', () => S().fillFrame('ov'), 'ov', { fit: 'fill' })
  same('fit', () => S().fitFrame('ov'), 'ov', { fit: 'fit' })
  same('center', () => S().centerClip('ov'), 'ov', { fit: 'center' })
  same('animation', () => S().setClipAnim('ov', { in: 'pop', out: 'fade' }), 'ov', { anim: { in: 'pop', out: 'fade' } })
  same('idle', () => S().setClipIdle('ov', { style: 'float' }), 'ov', { idle: { style: 'float' } })
  same('motion', () => S().setMotionFx('ca', { zoomTo: 1.2 }), 'ca', { motion: { zoomTo: 1.2 } })
  same('sound effects', () => S().setClipAudioFx('m1', { eqLow: 3, comp: { ratio: 4 } as never }), 'm1', { audioFx: { eqLow: 3, comp: { ratio: 4 } } })
  same('pitch', () => S().setClipKeepPitch('m1', false), 'm1', { keepPitch: false })
  same('switched off', () => S().setClipsDisabled(['ca'], true), 'ca', { disabled: true })
  same('volume keys', () => S().setVolumeKeyframes('m1', [{ time: 1, value: 1 }, { time: 2, value: 0.2 }]), 'm1', { keys: { volume: [{ at: 1, v: 1 }, { at: 2, v: 0.2 }] } })
})

test('a patch keeps the fields beside it; null and 0 take a thing off and leave no trace', () => {
  const p = fixture()
  const on = set(p, 'ca', { grade: { contrast: 1.2 }, bloom: { amount: 0.5 }, blur: 5, mask: {}, crop: { l: 0.1 }, anim: { in: 'pop' }, keys: { x: [{ at: 0, v: 1 }], bloom: [{ at: 1, v: 0.9 }] } })
  assert.deepEqual(set(on, 'ca', { grade: { warmth: 0.5 } }).clips.ca.grade, { brightness: 1, contrast: 1.2, saturation: 1, warmth: 0.5 })
  const gone = set(on, 'ca', { grade: null, bloom: null, blur: 0, mask: null, crop: null, anim: null, keys: { x: null } })
  assert.deepEqual(gone.clips.ca, p.clips.ca)
})

test('keys: seconds into the clip, on the frame grid, in order; they replace the channel, and the value sent with them is set', () => {
  const p = set(fixture(), 'cb', { transform: { scale: 1.1 }, keys: { scale: [{ at: 4, v: 2 }, { at: 0.004, v: 1, ease: 'linear' }], opacity: [{ at: 0, v: 0 }, { at: 1, v: 1 }] } })
  const k = p.clips.cb.channels!.scale!
  assert.deepEqual(k.map((x) => [+x.time.toFixed(4), x.value, x.easing]), [[0, 1, 'linear'], [4, 2, undefined]])
  assert.equal(p.clips.cb.transform.scale, 1.1)
  assert.equal(p.clips.cb.channels!.opacity!.length, 2)
  const m = set(fixture(), 'ca', { mask: { w: 100, h: 50, keys: [{ at: 0, cx: 0 }, { at: 2, cx: 200 }] } })
  assert.deepEqual(m.clips.ca.mask!.keyframes!.map((x) => [x.time, x.cx, x.w]), [[0, 0, 100], [2, 200, 100]])
})

test('a speed curve is the editor\'s', () => {
  const curve = { points: [{ u: 0, v: 1 }, { u: 1, v: 3 }] }
  resetWorld(); S().loadProject(fixture())
  const y = set(S().project, 'cb', { speedCurve: curve })
  assert.ok(y.clips.cb.speedCurve && y.clips.cb.duration < 10)
  assert.equal(set(y, 'cb', { speedCurve: null }).clips.cb.speedCurve, undefined)
})

test('refusals say why, and nothing is set', () => {
  const p = fixture()
  const no = (id: string, a: object, re: RegExp): void => assert.throws(() => set(p, id, a), (e) => e instanceof CommandError && re.test(e.message), `${JSON.stringify(a)}`)
  no('m1', { grade: { contrast: 1.1 } }, /sound only: grade needs a picture/)
  no('m1', { keys: { x: [] } }, /sound only: keys\.x/)
  no('cl', { blur: 3 }, /locked track/)
  no('ov', { reversed: true }, /not a video/)
  no('ca', { lut: 'nope' }, /no LUT "nope".*preset:warmFilm/)
  no('ca', { lutAmount: 0.5 }, /send lut too/)
  no('ca', { grade: { contrast: 9 } }, /grade\.contrast: /)
  no('ca', { keys: { x: [{ at: 11, v: 0 }] } }, /past the end/)
  no('ca', { keys: { x: [{ at: 1, v: 0 }, { at: 1.001, v: 2 }] } }, /one frame/)
  no('cb', { fit: 'fill' }, /has keys on scale/)
  no('ca', { speed: 2, keys: { x: [{ at: 1, v: 0 }] } }, /second clip\.set/)
  no('ov', { speedCurve: { points: [{ u: 0, v: 1 }] } }, /cannot have a speed curve/)
  const keyed = set(p, 'ca', { keys: { bloom: [{ at: 1, v: 0.5 }] } })
  assert.ok(keyed.clips.ca.bloom, 'the effect its keys drive is there')
  assert.throws(() => set(keyed, 'ca', { bloom: { amount: 0.2 } }), /keys\.bloom/)
})

test('track.set: the header\'s switches; a locked track, and a track with a clip locked against agents, are left alone', () => {
  const p = track(fixture(), { trackId: 'a2', muted: true, solo: true, name: ' Music ' })
  const t = p.tracks.find((x) => x.id === 'a2')!
  assert.deepEqual([t.muted, t.solo, t.name], [true, true, 'Music'])
  assert.equal(track(p, { trackId: 'a2', muted: false }).tracks.find((x) => x.id === 'a2')!.muted, undefined)
  assert.equal(track(fixture(), { trackId: 'v2', hidden: true }).tracks.find((x) => x.id === 'v2')!.hidden, true)
  assert.throws(() => track(fixture(), { trackId: 'v3', hidden: true }), /is locked/)
  assert.throws(() => track(fixture(), { trackId: 'a2', hidden: true }), /mute it instead/)
  assert.throws(() => track(fixture(), { trackId: 'a2' }), /nothing to change/)
  const held = fixture(); held.clips.ca.agentLock = true
  assert.throws(() => track(held, { trackId: 'v1', hidden: true }), /locked against agents/)
  assert.throws(() => track(held, { trackId: 'a2', solo: true }), /locked against agents/)
})

test('the list shows the first fields only; help shows all; edits tied to the whole clip are not replayed on a piece', () => {
  const line = editOperations().split('\n').find((l) => l.startsWith('clip.set{'))!
  assert.doesNotMatch(line, /bloom|keys\?|mask/)
  assert.match(line, /help/)
  const h = opsHelp(['clip.set'])
  for (const w of ['grade', 'chroma', 'mask', 'keys', 'speedCurve', 'volume', 'seconds into the clip']) assert.ok(h.includes(w), w)
  assert.equal(familyOf('clip.set', { clipId: 'a', grade: {} }), 'record')
  for (const k of ['keys', 'anim', 'speedCurve']) assert.equal(familyOf('clip.set', { clipId: 'a', [k]: {} }), 'structural')
})

test('the draft list says what changes: keyframes are not called sound', () => {
  const p = fixture()
  assert.deepEqual(draftChanges(p, set(p, 'ca', { keys: { x: [{ at: 0, v: 1 }] } }), []).map((c) => c.key), ['d22c.change.keys'])
  assert.deepEqual(draftChanges(p, set(p, 'ca', { bloom: { amount: 1 } }), []).map((c) => c.key), ['d22c.change.effect'])
})

test('a label of several settings reads the same each time it is drawn', () => {
  const p = fixture()
  const [c] = draftChanges(p, set(p, 'ca', { blur: 5, keys: { x: [{ at: 0, v: 1 }] } }), [])
  const once = [wordsText(c.badge!), changeText(c)]
  assert.deepEqual([wordsText(c.badge!), changeText(c)], once)
  assert.match(once[0], /^keyframes \+1$/)
})
