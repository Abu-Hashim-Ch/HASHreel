// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The bitrate held by the app (export/rate-steer.ts).
import assert from 'node:assert/strict'
import test from 'node:test'
import { RateSteer, steerFor } from '../renderer/src/export/rate-steer'

/** An encoder whose packets come `late` frames after their frame. */
function encode(bitrate: number, frames: number, weigh: (i: number, q: number) => number, late = 5): { mbps: number; qps: number[] } {
  const s = new RateSteer({ width: 1080, height: 1920, fps: 30, bitrate })
  const waiting: { b: number; key: boolean }[] = []
  const qps: number[] = []
  let bits = 0
  const out = (): void => { const p = waiting.shift()!; bits += p.b; s.packet(p.b / 8, p.key) }
  for (let i = 0; i < frames; i++) {
    const q = s.next()
    qps.push(q)
    waiting.push({ b: (weigh(i, q) * (i % 60 === 0 ? 6 : 1)) / 2 ** (q / 6), key: i % 60 === 0 })
    // (The first frames wait for their packet: settled().)
    if (i < 6 || waiting.length > late) out()
  }
  while (waiting.length) out()
  return { mbps: bits / (frames / 30) / 1e6, qps }
}

test('the average lands on the bitrate asked, on light, heavy and changing footage', () => {
  for (const mbps of [6, 16, 40])
    for (const [what, w] of [['light', () => 2e6], ['heavy', () => 3e7], ['changing', (i: number) => (i % 200 < 100 ? 2e6 : 8e6)], ['noise', (_: number, q: number) => 6e7 / 2 ** (q / 6)]] as [string, (i: number, q: number) => number][]) {
      const r = encode(mbps * 1e6, 600, w)
      if (r.qps.slice(100).every((q) => q === 12 || q === 42)) continue // at the end of the range: the finest or the coarsest picture allowed
      else assert.ok(Math.abs(r.mbps / mbps - 1) < 0.15, `${what} at ${mbps}: ${r.mbps.toFixed(2)}`)
    }
})

test('the quantizer stays in its range and moves gently; a still picture does not break it', () => {
  for (const w of [() => 1, () => 1e10, (i: number) => (i < 50 ? 1 : 1e8)]) {
    const { qps } = encode(8e6, 200, w)
    assert.ok(qps.every((q) => Number.isInteger(q) && q >= 12 && q <= 42))
    for (let i = 8; i < qps.length; i++) assert.ok(Math.abs(qps[i] - qps[i - 1]) <= 3)
  }
})

test('an overshoot at the start does not starve the frames after it', () => {
  // Six heavy frames, then ordinary footage: the quantizer stays near what the footage needs.
  const { qps } = encode(8e6, 300, (i) => (i < 6 ? 5e7 : 4e6))
  const calm = qps.slice(150)
  assert.ok(Math.max(...calm) - Math.min(...calm) <= 3, calm.join(' '))
})

test('an encoder that holds frames back is waited for once, not at every frame', async () => {
  const s = new RateSteer({ width: 640, height: 360, fps: 30, bitrate: 2e6 })
  const t0 = Date.now()
  for (let i = 0; i < 8; i++) { s.next(); await s.settled() }
  assert.ok(Date.now() - t0 < 4000)
})

test('only the hardware H.264 encoder that takes a quantizer is steered', async () => {
  const c = { codec: 'avc' as const, width: 1080, height: 1920, fps: 30, bitrate: 8e6 }
  const asked: VideoEncoderConfig[] = []
  const yes = async (x: VideoEncoderConfig) => (asked.push(x), { supported: true })
  assert.ok(await steerFor(c, 'prefer-hardware', yes))
  assert.deepEqual([asked[0].bitrateMode, 'bitrate' in asked[0]], ['quantizer', false])
  assert.equal(await steerFor(c, 'prefer-software', yes), null)
  assert.equal(await steerFor({ ...c, codec: 'vp9' }, 'prefer-hardware', yes), null)
  assert.equal(await steerFor(c, 'prefer-hardware', async () => ({ supported: false })), null)
  assert.equal(await steerFor(c, 'prefer-hardware', async () => { throw new TypeError('x') }), null)
})
