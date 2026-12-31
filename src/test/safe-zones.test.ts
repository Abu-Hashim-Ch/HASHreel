// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { NO_ZONE, pickZone, projectShape, readChoice, SAFE_ZONES, shapeOf, zoneShown, zonesFor } from '../renderer/src/components/preview/safe-zones'
import { STRINGS } from '../renderer/src/ui/strings'

const RATIO = { '9:16': 9 / 16, '4:5': 4 / 5, '1:1': 1, '16:9': 16 / 9, '1.91:1': 1.91, '4:3': 4 / 3 }

test('every overlay has its picture, in its shape, and its names', () => {
  assert.equal(new Set(SAFE_ZONES.map((z) => z.id)).size, SAFE_ZONES.length)
  for (const z of SAFE_ZONES) {
    const file = join(process.cwd(), 'src/renderer/src/assets/safe-zones', `${z.picture}.png`)
    assert.ok(existsSync(file), file)
    const png = readFileSync(file)
    assert.ok(Math.abs(png.readUInt32BE(16) / png.readUInt32BE(20) / RATIO[z.shape] - 1) < 0.005, z.id)
    for (const k of [`zone.p.${z.platform}`, `zone.k.${z.kind}`]) assert.ok(k in STRINGS, k)
  }
})

test('the shape is the frame’s, at any resolution; odd frames have none', () => {
  for (const [w, h, s] of [[1080, 1920, '9:16'], [720, 1280, '9:16'], [2160, 3840, '9:16'], [1080, 1350, '4:5'], [1080, 1080, '1:1'], [1920, 1080, '16:9'], [1080, 608, '16:9'], [1200, 628, '1.91:1'], [1440, 1080, '4:3'], [2560, 1080, null], [1080, 1440, null]] as const) assert.equal(shapeOf(w, h), s, `${w}x${h}`)
  assert.equal(projectShape({ mode: 'shorts', settings: { width: 1920, height: 1080 } }), '9:16')
  assert.equal(projectShape({ mode: 'frame', settings: { width: 1920, height: 1080 } }), '16:9')
})

test('a choice follows the frame: the same platform in the new shape, its own placement in each', () => {
  const by = (id: string) => SAFE_ZONES.find((z) => z.id === id)!
  assert.equal(zoneShown(NO_ZONE, '9:16'), null)
  const c = pickZone(NO_ZONE, by('instagram/story/9:16'))
  assert.equal(zoneShown(c, '9:16')?.id, 'instagram/story/9:16')
  assert.equal(zoneShown(c, '1:1')?.id, 'instagram/feed/1:1')
  assert.equal(zoneShown(pickZone(c, by('tiktok/anchor/9:16')), '4:5'), null, 'TikTok has no 4:5 overlay')
  const off = pickZone(c, null)
  assert.equal(zoneShown(off, '9:16'), null)
  assert.deepEqual(readChoice(JSON.stringify(c)), c)
  for (const bad of [null, '', 'x', 'null', '{"platform":"nope","picked":{"9:16":"nope"}}']) assert.deepEqual(readChoice(bad), NO_ZONE)
  assert.ok(zonesFor('9:16').length >= 15)
})
