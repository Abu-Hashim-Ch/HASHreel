// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
import assert from 'node:assert/strict'
import test from 'node:test'
import { fitFraction, insideFrame, SUBTITLE_WIDTH } from '../renderer/src/playback/draw/caption-fit'
import { resizeProjectCanvas } from '../renderer/src/project/resize'
import type { Caption, Clip } from '../renderer/src/types'
import { defaultCaptionMotion, defaultProject } from '../renderer/src/types'

test('canvas aspect changes in place and remaps every project-space animation', () => {
  const project = defaultProject('16:9')
  const trackId = project.tracks[0].id
  const clip: Clip = {
    id: 'clip', assetId: 'asset', trackId, start: 4, inPoint: 0, duration: 6, volume: 1,
    transform: { x: 960, y: 540, scale: 2, rotation: 0 },
    channels: {
      x: [{ id: 'x', time: 2, value: 480 }],
      y: [{ id: 'y', time: 2, value: 810 }],
      scale: [{ id: 'scale', time: 2, value: 4 }]
    },
    motionFx: {
      enabled: true, zoomFrom: 1, zoomTo: 1, panX: 160, panY: 90,
      shakeAmp: 8, shakeRotAmp: 0, shakeSpeed: 1, seed: 1,
      gentlePanX: 64, gentlePanY: -45
    }
  }
  project.clips[clip.id] = clip
  project.tracks[0].clipIds.push(clip.id)
  project.trackers = [{ id: 'tracker', name: 'Face', keyframes: [{ id: 'tk', time: 0, x: 1200, y: 700 }] }]
  const caption: Caption = {
    id: 'caption', start: 0, end: 2, text: 'Text', manual: true,
    motion: { ...defaultCaptionMotion(), x: 200, y: 100 },
    kfs: [{ id: 'ck', time: 1, ...defaultCaptionMotion(), x: 400, y: 200 }]
  }
  project.captions.push(caption)

  assert.equal(resizeProjectCanvas(project, 1080, 1920), true)
  assert.deepEqual(project.settings, { width: 1080, height: 1920, fps: 60 })
  assert.deepEqual(clip.transform, { x: 540, y: 960, scale: 1.125, rotation: 0 })
  assert.equal(clip.channels!.x![0].value, 270)
  assert.equal(clip.channels!.y![0].value, 1440)
  assert.equal(clip.motionFx!.panX, 90)
  assert.equal(clip.motionFx!.panY, 160)
  assert.equal(clip.motionFx!.gentlePanX, 36)
  assert.equal(clip.motionFx!.gentlePanY, -80)
  assert.equal(caption.motion!.x, 112.5)
  assert.ok(Math.abs(caption.motion!.y - 177.77777777777777) < 1e-9)
  assert.equal(project.trackers[0].keyframes[0].x, 675)
  assert.ok(Math.abs(project.trackers[0].keyframes[0].y - 1244.4444444444443) < 1e-9)
})

test('switching landscape to portrait and back restores geometry', () => {
  const project = defaultProject('16:9')
  const originalStyle = structuredClone(project.captionStyle)
  project.clips.clip = {
    id: 'clip', assetId: 'asset', trackId: project.tracks[0].id, start: 0, inPoint: 0,
    duration: 2, volume: 1, transform: { x: 731, y: 402, scale: 0.73, rotation: 0.2 }
  }
  const originalTransform = structuredClone(project.clips.clip.transform)

  resizeProjectCanvas(project, 1080, 1920)
  resizeProjectCanvas(project, 1920, 1080)

  for (const key of ['x', 'y', 'scale', 'rotation'] as const) {
    assert.ok(Math.abs(project.clips.clip.transform[key] - originalTransform[key]) < 1e-9)
  }
  assert.ok(Math.abs(project.captionStyle.fontSize - originalStyle.fontSize) < 1e-9)
  assert.ok(Math.abs(project.captionStyle.outlineWidth - originalStyle.outlineWidth) < 1e-9)
})

test('invalid or unchanged canvas sizes are ignored', () => {
  const project = defaultProject()
  assert.equal(resizeProjectCanvas(project, 1920, 1080), false)
  assert.equal(resizeProjectCanvas(project, 0, 1080), false)
  assert.deepEqual(project.settings, { width: 1920, height: 1080, fps: 60 })
})

/** A style's letters on the frame, in pixels (drawn for a frame 1080 high). */
const px = (p: ReturnType<typeof defaultProject>, size = p.captionStyle.fontSize): number => (size * p.settings.height) / 1080

test('a subtitle follows the canvas shape: bigger on a phone than its width says, smaller on a wide one, the same share at 4K', () => {
  const wide = defaultProject('16:9')
  const before = px(wide)
  resizeProjectCanvas(wide, 3840, 2160)
  assert.ok(Math.abs(px(wide) - before * 2) < 1e-9, '4K: twice the pixels, the same share of the picture')
  resizeProjectCanvas(wide, 1080, 1920)
  assert.ok(px(wide) > before * 1.2 && px(wide) < before * 1.35, `vertical: ${px(wide)}`)
  resizeProjectCanvas(wide, 1080, 1080)
  assert.ok(px(wide) > before * 0.8 && px(wide) < before, `square: ${px(wide)}`)
  resizeProjectCanvas(wide, 1920, 1080)
  assert.ok(Math.abs(px(wide) - before) < 1e-9, 'back where it was, whatever lay between')
})

test('a title keeps its width rule, and its share of the picture at 4K', () => {
  const project = defaultProject('16:9')
  const title: Caption = { id: 't', start: 0, end: 2, text: 'Title', manual: true, style: { ...structuredClone(project.captionStyle), fontSize: 100 } }
  project.captions.push(title)
  resizeProjectCanvas(project, 3840, 2160)
  assert.equal(title.style!.fontSize, 100)
  resizeProjectCanvas(project, 1920, 1080)
  resizeProjectCanvas(project, 1080, 1920)
  assert.equal(title.style!.fontSize, 56.25)
})

test('a subtitle stays inside the frame, a title where it was put', () => {
  const sub = { manual: false }
  assert.equal(insideFrame(sub, 900, 100, 1080), 900, 'room enough: not moved')
  assert.ok(Math.abs(insideFrame(sub, 1060, 200, 1080) - (1080 - 21.6 - 100)) < 1e-9)
  assert.equal(insideFrame(sub, 900, 2000, 1080), 540)
  assert.equal(insideFrame({ manual: true }, 1060, 200, 1080), 1060)
  assert.equal(fitFraction(sub, {}), SUBTITLE_WIDTH)
  assert.equal(fitFraction(sub, { fitWidth: 0.5 }), 0.5)
  assert.equal(fitFraction({ manual: true }, {}), 0)
})
