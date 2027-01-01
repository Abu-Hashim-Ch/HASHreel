// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// An agent works the studio controls in the app: a look layer, a held frame,
// moves and a tracker in a draft; a voice cleaned and music lowered by jobs,
// each a result to apply; a voice-over recorded (Chromium's fake microphone)
// only when the user says yes.
import { join } from 'node:path'
import { connectAgent, versionOf } from '../agent-client.mjs'
export const name = 'studio-controls-agent'
export const timeoutMs = 120000

export async function run({ app: first, media, lib, relaunch }) {
  const { assert } = lib
  const app = await relaunch({ extraArgs: ['--use-fake-device-for-media-stream'] })
  const c = app.cdp
  await lib.reset(c)
  const shot = async (n) => { if (process.env.CLIP_SHOTS) await c.shot(join(process.env.CLIP_SHOTS, n)) }
  const [talk] = await lib.seedAssets(app, c, [media.talk])
  await lib.seedTimeline(c, [talk.id])
  await c.waitFor('the agent host', () => c.ev('!!window.__agent'))
  await c.run(() => window.__agent.setMode('draft'))
  const ag = await connectAgent({ c, app, assert })
  const project = async () => (await ag.call('project')).text
  const edit = async (...ops) => {
    const r = await ag.call('edit', { base: versionOf(await project()), ops })
    await c.run(() => window.__agent.accept())
    return r.text
  }
  const clips = () => c.st((s) => Object.values(s.project.clips))
  const clip = (await clips())[0].id

  // ---- the plain edits ----
  await edit({ op: 'studio.freeze', clipId: clip, time: 4, hold: 1.5 })
  assert.equal((await clips()).filter((k) => k.freeze !== undefined).length, 1, 'a held frame')
  await c.run(() => window.__store.getState().undo())
  await edit({ op: 'studio.addLook', start: 0, end: 5, look: { preset: 'noir' } }, { op: 'clip.set', clipId: clip, moves: { actions: [{ kind: 'enter', at: 0, side: 'left' }] } })
  await edit({ op: 'studio.tracker', keys: [{ time: 0, x: 100, y: 100 }, { time: 3, x: 400, y: 200 }], follow: [clip] })
  await c.waitFor('look, moves, tracker', async () => { const k = await clips(); return k.some((x) => x.cameraLook?.mono === 1) && k.some((x) => x.moves && x.trackerId) })
  await lib.seek(c, 2)
  await shot('studio-look.png')

  // ---- a voice cleaned: a job, its result applied ----
  const made = (await ag.call('job', { start: 'clean_voice', with: { clipId: clip, noise: 0.5 }, wait: 60 })).text
  const r1 = /"result":"(r\d+)"/.exec(made)?.[1]
  assert.ok(r1, made)
  assert.ok(!(await clips()).some((k) => k.cleaned), 'nothing before it is applied')
  await ag.call('edit', { base: versionOf(await project()), ops: [{ op: 'apply', result: r1 }] })
  await c.run(() => window.__agent.accept())
  const voice = await c.waitFor('the cleaned sound', async () => (await clips()).find((k) => k.cleaned))
  assert.equal(voice.cleaned.noise, 0.5)

  // ---- music lowered under it ----
  const music = await c.run((id) => {
    const st = window.__store.getState()
    const a = st.project.assets.find((x) => x.kind === 'audio' && x.id !== id)
    return st.addClipsAt([a.id], null, 0, { newTrack: 'audio' }).clipIds[0]
  }, voice.assetId)
  const musicTrack = await c.st((s, id) => s.project.clips[id].trackId, music)
  const low = (await ag.call('job', { start: 'lower_music', with: { voice: voice.trackId, music: musicTrack, level: 0.2 }, wait: 60 })).text
  const r2 = /"result":"(r\d+)"/.exec(low)?.[1]
  assert.ok(r2, low)
  await ag.call('edit', { base: versionOf(await project()), ops: [{ op: 'apply', result: r2 }] })
  await c.run(() => window.__agent.accept())
  await c.waitFor('the music lowered', async () => (await clips()).find((k) => k.id === music)?.autoDucking?.duckRatio === 0.2)
  await shot('studio-sound.png')

  // ---- a voice-over: the user says no, then yes ----
  await c.ev('window.__e2eConfirm = () => false')
  const no = await ag.call('job', { start: 'record', with: { script: 'Hello there' }, wait: 20 })
  assert.match(no.text, /said no/)
  assert.equal(await c.ev('window.__said = 0, window.__e2eConfirm = (m) => (window.__said++, true), 1'), 1)
  const n = (await clips()).length
  const yes = (await ag.call('job', { start: 'record', with: { script: 'Hello there', at: 1, seconds: 2 }, wait: 30 })).text
  assert.match(yes, /Recorded \d/, yes)
  assert.equal(await c.ev('window.__said'), 1, 'the user was asked')
  assert.equal((await clips()).length, n + 1, 'the take is on the timeline')
}
