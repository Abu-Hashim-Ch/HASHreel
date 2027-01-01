// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The edits behind the freeze frame, extract audio, clean voice, automatic
// ducking and look layer buttons: one body each, for the store (the user's
// press) and for the commands an agent sends (commands/studio.ts).
import type { CameraLook } from '../../effects/look-data'
import type { Clip, Project } from '../../types'
import { instanceOf, neutralGrade, uid } from '../../types'
import { planDuckingKeyframes, type DuckingOptions, type VolumePoint } from '../../audio/ducking'
import { automationGainAt } from '../../audio/envelope'
import { clipOpacityAt, clipTransformAt, maskGeomAt } from '../../playback/pose'
import { mediaAtLocal, takePart } from '../../timeline/media-time'
import { automationOf, freshNestedIds, holdFxKeys } from '../../timeline/slice'
import { clone, findTrack, freeTrackAt, sortTrack } from './base'
import { divideAutomation, divideClipExtras } from './split'
import { insertTimeElsewhere } from './ripple'

/** Holds the frame at `t` for `holdSec`: the clip is cut there, the rest of
 *  the timeline moves on. The held clip's id, or null when nothing was made. */
export function freezeIn(p: Project, clipId: string, t: number, holdSec: number, linkAV: boolean): string | null {
  const clip = p.clips[clipId]
  if (!clip) return null
  const track = findTrack(p, clip.trackId)
  if (!track || track.locked) return null
  if (t <= clip.start + 0.05 || t >= clip.start + clip.duration - 0.05) return null
  const cutAt = t - clip.start
  // The frame on screen at the playhead (a backwards clip shows its
  // media from the end: timeline/media-time.ts).
  const mediaT = mediaAtLocal(clip, cutAt)
  const source = automationOf(clip)
  // What its keys show at the playhead: the held frame keeps it (phase
  // Ç2c.1, decision 5; report K5: it showed the clip's static pose, so
  // the picture jumped into and out of the hold).
  const held = {
    transform: clipTransformAt(clip, cutAt),
    opacity: clipOpacityAt(clip, cutAt),
    mask: clip.mask ? maskGeomAt(clip.mask, cutAt) : null,
    volume: automationGainAt(clip, cutAt)
  }
  // Split: left keeps the original id; right resumes after the hold.
  const right: Clip = { ...clone(clip), id: uid(), instance: instanceOf(clip) }
  // (A compound's children: ids of their own in each copy; phase 11b.)
  freshNestedIds(right)
  takePart(right, clip, cutAt, clip.duration)
  right.duration = clip.start + clip.duration - t
  right.start = t + holdSec
  takePart(clip, clip, 0, cutAt)
  clip.duration = cutAt
  // The same division a normal split does (phase Ç2c.1, decision 1).
  divideAutomation(clip, right, cutAt, source)
  // The hold itself.
  const hold: Clip = { ...clone(clip), id: uid() }
  freshNestedIds(hold)
  // The held frame is its own thing, not a piece of the footage.
  delete hold.instance
  hold.start = t
  hold.duration = holdSec
  hold.freeze = mediaT
  delete hold.speedCurve
  delete hold.transitionOut
  // A held frame animates nothing. The legacy array was cleared and the
  // per-channel one — the one clips actually use now — was not, so the
  // hold played the whole move over a frozen picture.
  delete hold.channels
  holdFxKeys(hold, cutAt)
  delete hold.volumeKeyframes
  delete hold.autoDucking
  if (hold.mask) delete hold.mask.keyframes
  hold.transform = { ...held.transform }
  hold.opacity = held.opacity
  hold.volume = held.volume
  if (hold.mask && held.mask) {
    const { points, rot, ...geom } = held.mask
    Object.assign(hold.mask, geom)
    if (rot !== undefined) hold.mask.rot = rot
    if (points) hold.mask.points = points.map((q) => ({ ...q }))
  }
  p.clips[right.id] = right
  p.clips[hold.id] = hold
  track.clipIds.push(right.id, hold.id)
  divideClipExtras(p, clip, right, cutAt + right.duration, cutAt, cutAt)
  // The hold is a still: no way in or out of its own.
  delete hold.anim
  delete hold.fadeIn
  delete hold.fadeOut
  delete hold.motionFx
  // Everything after the split point shifts right by the hold.
  for (const id of track.clipIds) {
    const other = p.clips[id]
    if (other && other.id !== clip.id && other.id !== hold.id && other.id !== right.id && other.start >= t) {
      other.start += holdSec
    }
  }
  sortTrack(p, track)
  // And the rest of the timeline with it: the other tracks (the linked
  // voice above all), markers, Shorts bands and the
  // templates. Only this track moved before, so lip-sync was off by
  // the hold from there on.
  insertTimeElsewhere(p, t, holdSec, track.id, linkAV ? clip.linkId : undefined)
  return hold.id
}

/** The clip's own sound as a linked clip on an audio track; its id. */
export function extractAudioIn(p: Project, clipId: string): string | null {
  const clip = p.clips[clipId]
  const asset = clip ? p.assets.find((a) => a.id === clip.assetId) : undefined
  if (!clip || !asset?.hasAudio) return null
  // A sibling asset for the same file, treated as pure audio.
  let audioAsset = p.assets.find((a) => a.kind === 'audio' && a.path === asset.path && a.id !== asset.id)
  if (!audioAsset) {
    audioAsset = { ...asset, id: uid(), kind: 'audio', name: `${asset.name} (audio)`, thumbnail: undefined }
    p.assets.push(audioAsset)
  }
  // An audio track free under the clip (a new one if none is): pushed
  // onto the first one and cascaded, the extracted sound landed after
  // the voice-over already there, out of sync with its picture, or moved
  // the user's own audio along.
  const track = freeTrackAt(p, 'audio', null, clip.start, clip.start + clip.duration)
  const linkId = uid()
  const audioClip: Clip = {
    id: uid(),
    assetId: audioAsset.id,
    trackId: track.id,
    start: clip.start,
    inPoint: clip.inPoint,
    duration: clip.duration,
    transform: { x: 0, y: 0, scale: 1, rotation: 0 },
    volume: clip.volume > 0 ? clip.volume : 1,
    linkId,
    // It plays what the video clip played: its speed, direction, fades
    // and volume curve.
    ...(clip.speed !== undefined ? { speed: clip.speed } : {}),
    ...(clip.keepPitch === false ? { keepPitch: false as const } : {}),
    ...(clip.speedCurve ? { speedCurve: clone(clip.speedCurve) } : {}),
    ...(clip.reversed ? { reversed: true } : {}),
    ...(clip.fadeIn ? { fadeIn: clip.fadeIn } : {}),
    ...(clip.fadeOut ? { fadeOut: clip.fadeOut } : {}),
    ...(clip.volumeKeyframes ? { volumeKeyframes: clone(clip.volumeKeyframes) } : {}),
    ...(clip.muted ? { muted: true } : {})
  }
  p.clips[audioClip.id] = audioClip
  track.clipIds.push(audioClip.id)
  sortTrack(p, track)
  // The video clip carries no sound anymore; the linked audio clip does.
  clip.audioExtracted = true
  clip.linkId = linkId
  return audioClip.id
}

/** The clip plays the cleaned file; what it was made from is kept. */
export function useCleanedIn(clip: Clip, assetId: string, settings: { noise: number; ess: number }): void {
  const from = clip.cleaned?.from ?? clip.assetId
  clip.assetId = assetId
  clip.cleaned = { from, noise: settings.noise, ess: settings.ess }
}

export function restoreSoundIn(p: Project, clip: Clip): void {
  if (!clip.cleaned) return
  if (p.assets.some((a) => a.id === clip.cleaned!.from)) clip.assetId = clip.cleaned.from
  delete clip.cleaned
}

export interface DuckPlan {
  changed: number
  updates: Map<string, { original: Clip['volumeKeyframes']; planned: VolumePoint[] | null }>
}

/** What lowering the music under the speech would write; null: nothing. */
export function duckPlan(p: Project, sourceTrackId: string, targetTrackId: string, activity: readonly boolean[], options: DuckingOptions): DuckPlan | null {
  const source = p.tracks.find((t) => t.id === sourceTrackId)
  const target = p.tracks.find((t) => t.id === targetTrackId)
  if (!source || !target || source === target || source.kind !== 'audio' || target.kind !== 'audio' || target.locked || activity.length === 0) return null
  const plan: DuckPlan = { changed: 0, updates: new Map() }
  for (const clipId of target.clipIds) {
    const clip = p.clips[clipId]
    if (!clip) continue
    const original = (clip.autoDucking ? clip.autoDucking.originalVolumeKeyframes : clip.volumeKeyframes)?.map((k) => ({ ...k }))
    const planned = planDuckingKeyframes(clip, activity, options, original)
    if (planned) plan.changed++
    if (planned || clip.autoDucking) plan.updates.set(clipId, { original, planned })
  }
  return plan.updates.size ? plan : null
}

function unduck(clip: Clip): void {
  const original = clip.autoDucking?.originalVolumeKeyframes
  if (!clip.autoDucking) return
  if (original?.length) clip.volumeKeyframes = original.map((k) => ({ ...k }))
  else delete clip.volumeKeyframes
  delete clip.autoDucking
}

export function duckIn(p: Project, sourceTrackId: string, options: DuckingOptions, plan: DuckPlan): void {
  for (const [clipId, { original, planned }] of plan.updates) {
    const clip = p.clips[clipId]
    if (!clip) continue
    if (!planned) {
      unduck(clip)
      continue
    }
    clip.autoDucking = { sourceTrackId, originalVolumeKeyframes: original, duckRatio: options.duckRatio, attack: options.attack, hold: options.hold, release: options.release }
    clip.volumeKeyframes = planned.map((k) => ({ ...k, id: uid() }))
  }
}

export function clearDuckIn(p: Project, targetTrackId: string): void {
  for (const id of p.tracks.find((t) => t.id === targetTrackId)?.clipIds ?? []) if (p.clips[id]) unduck(p.clips[id])
}

/** A look layer over [start, end]. */
export function addLookIn(p: Project, id: string, look: CameraLook | null, start: number, end: number, over: NonNullable<Clip['lookOver']> | 'below'): void {
  const a = Math.max(0, start)
  const b = Math.max(a + 0.5, end)
  const free = (t: (typeof p.tracks)[number]): boolean =>
    t.clipIds.every((cid) => {
      const c = p.clips[cid]
      return !c || c.start >= b - 1e-6 || c.start + c.duration <= a + 1e-6
    })
  // The top video track if that stretch of it is free (and it holds
  // only layers), else a new track on top: it lies over the footage.
  let track = p.tracks.find((t) => t.kind === 'video')
  const onlyLayers = track ? track.clipIds.every((cid) => p.clips[cid]?.adjustment) : false
  if (!track || track.locked || track.hidden || !free(track) || !onlyLayers) {
    const count = p.tracks.filter((t) => t.kind === 'video').length
    track = { id: uid(), kind: 'video', name: `V${count + 1}`, clipIds: [] }
    p.tracks.unshift(track)
  }
  const { width, height } = p.settings
  const clip: Clip = {
    id,
    assetId: '',
    adjustment: true,
    trackId: track.id,
    start: a,
    inPoint: 0,
    duration: b - a,
    transform: { x: width / 2, y: height / 2, scale: 1, rotation: 0 },
    volume: 0,
    grade: neutralGrade(),
    ...(look ? { cameraLook: { ...look } } : {}),
    ...(over !== 'below' ? { lookOver: over } : {})
  }
  p.clips[id] = clip
  track.clipIds.push(id)
  sortTrack(p, track)
}
