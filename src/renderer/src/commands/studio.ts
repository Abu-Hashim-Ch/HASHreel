// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// What was only on the user's buttons: hold a frame, take the sound out of a
// video, use a cleaned voice, lower the music under speech, a look layer, a
// motion tracker. The same bodies as the buttons (ops/studio.ts).
import type { Project } from '../types'
import { uid } from '../types'
import { hasLook } from '../effects/look-data'
import { keyOnFrame, onFrameGrid } from '../timeline/key-grid'
import { LOOK_OVER, lookFields, lookOf } from './clip-extras'
import { CommandError, defineCommand } from './core'
import { lockedPartner } from './ops/links'
import { addLookIn, clearDuckIn, duckIn, duckPlan, extractAudioIn, freezeIn, restoreSoundIn, useCleanedIn } from './ops/studio'
import { requireClip, requireFreshId, requireTrack } from './require'
import { s } from './schema'

const n = (min: number, max: number, description?: string) => s.optional(s.number({ min, max, ...(description ? { description } : {}) }))
const kindOf = (p: Project, id: string): string | undefined => p.assets.find((a) => a.id === p.clips[id]?.assetId)?.kind

export const freezeClip = defineCommand({
  name: 'studio.freeze',
  summary: 'Hold a video\'s frame at a time for some seconds (default 2): the clip is cut there, everything after moves later. Returns the held clip.',
  params: s.object({ clipId: s.id(), time: s.time(), hold: n(0.1, 60, 'seconds') }),
  check(p, { clipId, time }) {
    const c = requireClip(p, clipId, 'studio.freeze')
    const no = (why: string): never => { throw new CommandError('studio.freeze', why) }
    if (kindOf(p, clipId) !== 'video') no(`clip "${clipId}" is not a video: make a still longer instead`)
    if (c.freeze !== undefined) no(`clip "${clipId}" is a held frame already`)
    if (time <= c.start + 0.05 || time >= c.start + c.duration - 0.05) no(`time must lie inside clip "${clipId}" (${+c.start.toFixed(3)} to ${+(c.start + c.duration).toFixed(3)})`)
    if (lockedPartner(p, [clipId], true)) no(`the linked sound of clip "${clipId}" is on a locked track`)
  },
  apply(p, { clipId, time, hold }): string | null {
    return freezeIn(p, clipId, time, hold ?? 2, true)
  }
})

/** Whether a video clip's own sound can still be taken out. */
function soundOut(p: Project, clipId: string, cmd: string): void {
  const c = requireClip(p, clipId, cmd)
  const a = p.assets.find((x) => x.id === c.assetId)
  if (a?.kind !== 'video') throw new CommandError(cmd, `clip "${clipId}" is not a video`)
  if (!a.hasAudio || c.freeze !== undefined) throw new CommandError(cmd, `clip "${clipId}" has no sound`)
  if (c.audioExtracted) throw new CommandError(cmd, `the sound of clip "${clipId}" was taken out already: it is a clip of its own on an audio track`)
}

export const extractAudio = defineCommand({
  name: 'studio.extractAudio',
  summary: "Put a video clip's sound on an audio track as a clip linked to it. Returns the sound clip.",
  params: s.object({ clipId: s.id() }),
  check: (p, { clipId }) => soundOut(p, clipId, 'studio.extractAudio'),
  apply: (p, { clipId }): string | null => extractAudioIn(p, clipId)
})

export const cleanVoice = defineCommand({
  name: 'studio.cleanVoice',
  summary: 'Play the cleaned recording a clean_voice job made (apply its result); assetId null: the original sound again. A video\'s own sound goes to an audio track first.',
  params: s.object({ clipId: s.id(), assetId: s.nullable(s.id()), noise: n(0, 1), ess: n(0, 1) }),
  check(p, { clipId, assetId }) {
    const no = (why: string): never => { throw new CommandError('studio.cleanVoice', why) }
    const c = requireClip(p, clipId, 'studio.cleanVoice')
    if (assetId === null) {
      if (!c.cleaned) no(`clip "${clipId}" plays its original sound`)
      return
    }
    if (kindOf(p, clipId) === 'video') soundOut(p, clipId, 'studio.cleanVoice')
    const src = p.assets.find((a) => a.id === (c.cleaned?.from ?? c.assetId))
    const made = p.assets.find((a) => a.id === assetId)
    if (!made || made.kind !== 'audio') return no(`there is no cleaned recording "${assetId}": job {"start":"clean_voice"} makes one`)
    // (Cleaning keeps the length to the sample: another length is another recording.)
    if (!src?.hasAudio || Math.abs(made.duration - src.duration) > 0.05) no(`"${made.name}" was not made from the sound of clip "${clipId}"`)
  },
  apply(p, { clipId, assetId, noise, ess }): string | null {
    if (assetId === null) {
      restoreSoundIn(p, p.clips[clipId])
      return null
    }
    const sound = kindOf(p, clipId) === 'video' ? extractAudioIn(p, clipId) : clipId
    if (!sound) return null
    useCleanedIn(p.clips[sound], assetId, { noise: noise ?? 0.6, ess: ess ?? 0.5 })
    return sound === clipId ? null : sound
  }
})

/** The panel's own starting values (inspector/project-tab.tsx). */
const DUCK = { level: 0.25, attack: 0.18, hold: 0.3, release: 0.45 }
const CELL = 0.1

export const duckMusic = defineCommand({
  name: 'studio.duck',
  summary: 'Lower a music track while a voice track speaks. speech: the ranges spoken (a lower_music job measures them: apply its result); null takes it off again. level: the part of the volume left.',
  params: s.object({ voice: s.id(), music: s.id(), speech: s.nullable(s.array(s.range(), { min: 1, max: 5000 })), level: n(0.05, 0.7), attack: n(0.05, 0.6, 'seconds'), hold: n(0, 1, 'seconds'), release: n(0.1, 1.5, 'seconds') }),
  check(p, a) {
    requireTrack(p, a.voice, 'studio.duck', { kind: 'audio' })
    const music = requireTrack(p, a.music, 'studio.duck', { kind: 'audio', edit: true })
    if (a.voice === a.music) throw new CommandError('studio.duck', 'voice and music must be two tracks')
    if (a.speech === null && !music.clipIds.some((id) => p.clips[id]?.autoDucking)) throw new CommandError('studio.duck', `track "${a.music}" (${music.name}) is not lowered`)
    if (a.speech && !duckPlan(p, a.voice, a.music, cells(a.speech), options(a))) throw new CommandError('studio.duck', 'no clip of the music track plays under that speech')
  },
  apply(p, a): void {
    if (a.speech === null) return clearDuckIn(p, a.music)
    const plan = duckPlan(p, a.voice, a.music, cells(a.speech), options(a))
    if (plan) duckIn(p, a.voice, options(a), plan)
  }
})
const options = (a: { level?: number; attack?: number; hold?: number; release?: number }) => ({ cell: CELL, duckRatio: a.level ?? DUCK.level, attack: a.attack ?? DUCK.attack, hold: a.hold ?? DUCK.hold, release: a.release ?? DUCK.release })
/** Spoken ranges as the detector's cells (0.1 s), and back. */
function cells(ranges: readonly (readonly [number, number])[]): boolean[] {
  const out: boolean[] = new Array(Math.ceil(Math.max(...ranges.map((r) => r[1])) / CELL - 1e-6)).fill(false)
  for (const [a, b] of ranges) for (let i = Math.floor(a / CELL + 1e-6); i < b / CELL - 1e-6; i++) out[i] = true
  return out
}
export function speechRanges(activity: readonly boolean[]): [number, number][] {
  const out: [number, number][] = []
  activity.forEach((on, i) => {
    if (!on) return
    const end = +((i + 1) * CELL).toFixed(3)
    if (i > 0 && activity[i - 1]) out[out.length - 1][1] = end
    else out.push([+(i * CELL).toFixed(3), end])
  })
  return out
}

export const addLook = defineCommand({
  name: 'studio.addLook',
  summary: 'Put a camera look (a preset and / or its dials) over a stretch of the timeline, as a layer clip. over: below (the tracks under it), graphics (those and the graphics) or all (everything but the subtitles). Returns the clip.',
  params: s.object({ start: s.time(), end: s.time(), look: lookFields, over: s.optional(s.enum(LOOK_OVER)), id: s.optional(s.id('An id for the new layer')) }),
  check(p, { start, end, look, id }) {
    requireFreshId(p, id, 'studio.addLook')
    if (end - start < 0.5 - 1e-6) throw new CommandError('studio.addLook', 'a layer is at least 0.5 s long: end must be 0.5 or more after start')
    if (!hasLook(lookOf(undefined, look))) throw new CommandError('studio.addLook', 'nothing to show: send a preset or a dial above 0')
  },
  apply(p, { start, end, look, over, id: given }): string {
    const id = given ?? uid()
    addLookIn(p, id, lookOf(undefined, look), start, end, over ?? 'below')
    return id
  }
})

export const setTracker = defineCommand({
  name: 'studio.tracker',
  summary: 'Make (no trackerId) or change a motion tracker. keys: where the point is at timeline times (px of the frame; they replace its keys). follow / unfollow: clips, subtitles, titles that move with it. Returns its id.',
  params: s.object({
    trackerId: s.optional(s.id()),
    name: s.optional(s.string({ min: 1, max: 40 })),
    keys: s.optional(s.array(s.object({ time: s.time(), x: s.number({ description: 'px' }), y: s.number({ description: 'px' }) }), { min: 1, max: 5000 })),
    follow: s.optional(s.array(s.id(), { max: 500 })),
    unfollow: s.optional(s.array(s.id(), { max: 500 })),
    remove: s.optional(s.boolean())
  }),
  check(p, a) {
    const no = (why: string): never => { throw new CommandError('studio.tracker', why) }
    const list = p.trackers ?? []
    if (a.trackerId !== undefined && !list.some((t) => t.id === a.trackerId)) no(`there is no tracker "${a.trackerId}" (${list.length ? `trackers: ${list.map((t) => `${t.id} ${t.name}`).join(', ')}` : 'the project has none'})`)
    if (a.trackerId === undefined && (!a.keys || a.remove)) no('a new tracker needs keys; to change one send its trackerId')
    if (a.trackerId !== undefined && !a.remove && [a.name, a.keys, a.follow, a.unfollow].every((v) => v === undefined)) no('nothing to change: send name, keys, follow, unfollow or remove')
    const followers = a.remove ? Object.values(p.clips).filter((c) => c.trackerId === a.trackerId).map((c) => c.id) : []
    for (const id of [...(a.follow ?? []), ...(a.unfollow ?? []), ...followers]) {
      if (p.captions.some((c) => c.id === id)) continue
      const c = requireClip(p, id, 'studio.tracker')
      if (c.adjustment || kindOf(p, id) === 'audio') no(`clip "${id}" has no picture to move`)
    }
  },
  apply(p, a): string | null {
    const fps = p.settings.fps
    const all = [...Object.values(p.clips), ...p.captions]
    if (a.remove) {
      p.trackers = (p.trackers ?? []).filter((t) => t.id !== a.trackerId)
      if (!p.trackers.length) delete p.trackers
      for (const x of all) if (x.trackerId === a.trackerId) delete x.trackerId
      return null
    }
    p.trackers = p.trackers ?? []
    let t = p.trackers.find((x) => x.id === a.trackerId)
    if (!t) {
      t = { id: uid(), name: `Tracker ${p.trackers.length + 1}`, keyframes: [] }
      p.trackers.push(t)
    }
    if (a.name?.trim()) t.name = a.name.trim()
    if (a.keys) {
      t.keyframes = []
      // (Two on one frame: the later one sent, as a drag does.)
      for (const k of a.keys) {
        const at = onFrameGrid(k.time, fps)
        const had = keyOnFrame(t.keyframes, at, fps)
        if (had) Object.assign(had, { x: k.x, y: k.y })
        else t.keyframes.push({ id: uid(), time: at, x: k.x, y: k.y })
      }
      t.keyframes.sort((x, y) => x.time - y.time)
    }
    for (const x of all) {
      if (a.follow?.includes(x.id)) x.trackerId = t.id
      else if (a.unfollow?.includes(x.id) && x.trackerId === t.id) delete x.trackerId
    }
    return t.id
  }
})
