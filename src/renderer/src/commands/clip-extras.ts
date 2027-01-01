// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The rest of a clip's controls (the Inspector's cards: color, effects,
// mask, crop, green screen, sound effects, animation, keys), as fields of
// clip.set: what the user does with the sliders, an agent does by name, with
// the sliders' own limits and the store's own merging (a patch changes the
// fields it names, null takes the whole thing off).
import type { BlendMode, Clip, FxKey, KfChannel, Project, PropKeyframe } from '../types'
import { AMBIENT_FX, BLEND_MODES, CLIP_ANIMS, FX_KEYS, IDLE_STYLES, KF_CHANNELS, VIDEO_FX, defaultAudioFx, defaultBloom, defaultHalation, defaultIsolate, neutralGrade, neutralTone, uid } from '../types'
import { generateMotionFx } from '../effects/cinematic'
import { VOICE_PRESETS } from '../audio/clean'
import { hasLook, LOOK_PRESETS, NO_LOOK, type CameraLook } from '../effects/look-data'
import { MOVE_FEELS, newPictureMove, PICTURE_MOVES, PICTURE_PHYSICS } from '../motion/picture-moves'
import { LUT_PRESETS, PRESET_PREFIX } from '../playback/draw/lut-table'
import { gridLocal, sameFrame } from '../timeline/key-grid'
import { CommandError, type CommandEnv } from './core'
import { s, type Infer } from './schema'

const n = (min: number, max: number, description?: string) => s.optional(s.number({ min, max, ...(description ? { description } : {}) }))
const off = <T>(x: Parameters<typeof s.nullable<T>>[0]) => s.optional(s.nullable(x))

const EASE = ['smooth', 'linear', 'easeIn', 'easeOut', 'hold'] as const
const MAX_KEYS = 500
/** A channel's keys: `at` in seconds INTO THE CLIP (never a timeline time: a
 *  key stays with its clip when the clip is moved). */
const keyList = (min: number | undefined, max: number | undefined) =>
  off(s.array(s.object({ at: s.number({ min: 0, description: 'seconds' }), v: s.number({ min, max }), ease: s.optional(s.enum(EASE)) }), { max: MAX_KEYS }))
const plainKeys = (max: number) => off(s.array(s.object({ at: s.number({ min: 0, description: 'seconds' }), v: s.number({ min: 0, max }) }), { max: MAX_KEYS }))

const maskGeom = { cx: s.optional(s.number({ description: 'px' })), cy: s.optional(s.number({ description: 'px' })), w: s.optional(s.number({ min: 1, description: 'px' })), h: s.optional(s.number({ min: 1, description: 'px' })), rot: s.optional(s.number({ description: 'radians' })) }

/** The fields clip.set has besides its first ones. */
/** A camera look's dials, as the Look tab has them; `preset` starts from a
 *  ready one. */
export const lookFields = s.object({
  preset: s.optional(s.enum(LOOK_PRESETS.map((l) => l.id))),
  grain: n(0, 1), weave: n(0, 1), halation: n(0, 1), fade: n(0, 1), flicker: n(0, 1), dust: n(0, 1), mono: n(0, 1), vignette: n(0, 1),
  vShape: s.optional(s.enum(['round', 'sides', 'bars'] as const)),
  vMotion: s.optional(s.enum(['still', 'breathe', 'drift', 'sweep'] as const)),
  vSpeed: n(0.2, 2), bars: n(0, 1), gate: n(0, 1)
})
export const LOOK_OVER = ['below', 'graphics', 'all'] as const
/** The look a patch makes of `was` (a preset starts anew). */
export function lookOf(was: CameraLook | undefined, patch: Infer<typeof lookFields>): CameraLook {
  const { preset, ...dials } = patch
  return merged(NO_LOOK, preset ? LOOK_PRESETS.find((l) => l.id === preset)?.look : was, dials)
}

export const EXTRA_FIELDS = {
  fit: s.optional(s.enum(['fill', 'fit', 'center'] as const)),
  flipH: s.optional(s.boolean()),
  flipV: s.optional(s.boolean()),
  reversed: s.optional(s.boolean()),
  keepPitch: s.optional(s.boolean()),
  disabled: s.optional(s.boolean()),
  grade: off(s.object({ brightness: n(0.5, 1.5), contrast: n(0.5, 1.5), saturation: n(0, 2), warmth: n(-1, 1) })),
  tone: off(s.object({ exposure: n(-2, 2), tint: n(-1, 1), highlights: n(-1, 1), shadows: n(-1, 1) })),
  lut: off(s.string({ min: 1, max: 200 })),
  lutAmount: n(0, 1),
  blur: n(0, 60),
  sharpen: n(0, 1),
  vignette: n(0, 1),
  grain: n(0, 1),
  chromaAb: n(0, 20),
  bloom: off(s.object({ amount: n(0, 1), threshold: n(0, 1), radius: n(0, 1) })),
  halation: off(s.object({ amount: n(0, 1), size: n(0, 1) })),
  mosaic: n(0, 200),
  isolate: off(s.object({ color: s.optional(s.color()), range: n(0.01, 0.5), amount: n(0, 1) })),
  duotone: off(s.object({ dark: s.color(), light: s.color() })),
  videoFx: off(s.object({ style: s.enum(VIDEO_FX.map(([id]) => id).filter((id) => id !== 'none')), amount: n(0.05, 1) })),
  ambientFx: off(s.object({ style: s.enum(AMBIENT_FX.map(([id]) => id)), amount: n(0.05, 1) })),
  blend: s.optional(s.object({ mode: s.enum(BLEND_MODES) })),
  crop: off(s.object({ l: n(0, 0.45), t: n(0, 0.45), r: n(0, 0.45), b: n(0, 0.45) })),
  chroma: off(s.object({ enabled: s.optional(s.boolean()), color: s.optional(s.color()), similarity: n(0.02, 0.9), smoothness: n(0, 0.5), spill: n(0, 1) })),
  mask: off(s.object({
    enabled: s.optional(s.boolean()),
    shape: s.optional(s.enum(['ellipse', 'rect', 'round', 'path'] as const)),
    mode: s.optional(s.enum(['cut', 'blur', 'pixelate'] as const)),
    ...maskGeom,
    feather: n(0, 120, 'px'),
    strength: n(2, 200, 'px'),
    invert: s.optional(s.boolean()),
    smooth: n(0, 1),
    points: s.optional(s.array(s.object({ x: s.number({ description: 'px' }), y: s.number({ description: 'px' }) }), { min: 3, max: 500 })),
    keys: off(s.array(s.object({ at: s.number({ min: 0, description: 'seconds' }), ...maskGeom }), { max: MAX_KEYS }))
  })),
  anim: off(s.object({ in: s.optional(s.enum(CLIP_ANIMS)), out: s.optional(s.enum(CLIP_ANIMS)), inDur: n(0.1, 3, 'seconds'), outDur: n(0.1, 3, 'seconds') })),
  idle: off(s.object({ style: s.optional(s.enum(IDLE_STYLES)), amount: n(0, 2), speed: n(0.2, 3) })),
  motion: off(s.object({ enabled: s.optional(s.boolean()), zoomFrom: n(0.8, 1.4), zoomTo: n(0.8, 1.4), panX: n(-300, 300, 'px'), panY: n(-300, 300, 'px'), shakeAmp: n(0, 30), shakeRotAmp: n(0, 2), shakeSpeed: n(0.1, 3) })),
  audioFx: off(s.object({
    preset: s.optional(s.enum(Object.keys(VOICE_PRESETS))),
    eqLow: n(-18, 18), eqMid: n(-18, 18), eqHigh: n(-18, 18), highpass: n(0, 300), lowpass: n(0, 20000),
    comp: s.optional(s.object({ enabled: s.optional(s.boolean()), threshold: n(-60, 0), ratio: n(1, 12) })),
    gate: s.optional(s.object({ enabled: s.optional(s.boolean()), threshold: n(-70, -15), release: n(20, 600) }))
  })),
  look: off(lookFields),
  lookOver: s.optional(s.enum(LOOK_OVER)),
  moves: off(s.object({
    actions: s.optional(s.array(s.object({ kind: s.enum(PICTURE_MOVES), at: s.number({ min: 0, description: 'seconds' }), dur: n(0.1, 10, 'seconds'), side: s.optional(s.enum(['left', 'right', 'bottom', 'pop', 'fade'] as const)), x: n(-0.2, 1.2), amount: n(0.2, 4) }), { min: 1, max: 100 })),
    feel: s.optional(s.enum(MOVE_FEELS.map((f) => f.id))),
    weight: n(0, 1), bounce: n(0, 1), lean: n(0, 1), squash: n(0, 1)
  })),
  keys: s.optional(s.object({
    x: keyList(undefined, undefined), y: keyList(undefined, undefined), scale: keyList(0.02, undefined), rotation: keyList(undefined, undefined), opacity: keyList(0, 1),
    volume: plainKeys(2), bloom: plainKeys(1), halation: plainKeys(1), mosaic: plainKeys(200), isolate: plainKeys(1)
  }))
}

const extraSchema = s.object(EXTRA_FIELDS)
export type ClipExtras = Infer<typeof extraSchema>

const SOUND_FIELDS = new Set(['keepPitch', 'audioFx', 'disabled'])
// (An adjustment layer has no picture of its own: color, effects, a mask.)
const LAYER_FIELDS = new Set(['disabled', 'blend', 'mask', 'grade', 'tone', 'lut', 'lutAmount', 'blur', 'sharpen', 'vignette', 'grain', 'chromaAb', 'bloom', 'halation', 'mosaic', 'isolate', 'duotone', 'videoFx', 'keys', 'look', 'lookOver'])

const given = (a: ClipExtras): string[] => Object.keys(EXTRA_FIELDS).filter((k) => (a as Record<string, unknown>)[k] !== undefined)
/** Whether any of these fields is set in the call. */
export const hasExtras = (a: ClipExtras): boolean => given(a).length > 0

/** The transform and opacity channels whose keys the call itself replaces
 *  or takes off (they do not hold back the value sent with them). */
export const rekeyed = (a: { keys?: ClipExtras['keys'] }): KfChannel[] => KF_CHANNELS.filter((ch) => a.keys?.[ch] !== undefined)

const lutKeys = (p: Project): string[] => [...LUT_PRESETS.map((x) => PRESET_PREFIX + x.id), ...(p.luts ?? []).map((l) => l.name)]
const amountOf = (a: ClipExtras, fx: FxKey): unknown => (fx === 'mosaic' ? a.mosaic : a[fx]?.amount)

/** Refuses what the clip cannot have, before anything is set. */
export function checkExtras(p: Project, clip: Clip, a: ClipExtras, cmd: string): void {
  const fields = given(a)
  if (!fields.length) return
  const no = (what: string): never => { throw new CommandError(cmd, what) }
  const asset = p.assets.find((x) => x.id === clip.assetId)
  const onAudio = p.tracks.find((t) => t.id === clip.trackId)?.kind === 'audio' || asset?.kind === 'audio'
  const keyed = Object.entries(a.keys ?? {}).filter(([, v]) => v !== undefined).map(([k]) => k)
  if (onAudio) {
    const bad = [...fields.filter((f) => !SOUND_FIELDS.has(f) && f !== 'keys'), ...keyed.filter((k) => k !== 'volume').map((k) => `keys.${k}`)]
    if (bad.length) no(`clip "${clip.id}" is sound only: ${bad.join(', ')} ${bad.length === 1 ? 'needs' : 'need'} a picture`)
  }
  if (clip.adjustment) {
    const bad = [...fields.filter((f) => !LAYER_FIELDS.has(f)), ...keyed.filter((k) => k !== 'opacity' && !(FX_KEYS as string[]).includes(k)).map((k) => `keys.${k}`)]
    if (bad.length) no(`clip "${clip.id}" is an adjustment layer: it has no ${bad.join(', ')}`)
  }
  if (a.reversed !== undefined && asset?.kind !== 'video') no(`clip "${clip.id}" is not a video: only a video plays backwards`)
  if (a.lut && !lutKeys(p).includes(a.lut)) no(`there is no LUT "${a.lut}" (there are: ${lutKeys(p).join(', ')})`)
  if (a.lutAmount !== undefined && !(a.lut === undefined ? clip.lut : a.lut)) no(`clip "${clip.id}" has no LUT for lutAmount: send lut too`)
  if (a.fit && a.fit !== 'center' && !clip.nested && !(asset?.width && asset.height)) no(`the size of clip "${clip.id}"'s picture is not known: fit cannot be worked out`)
  if (a.lookOver !== undefined && !clip.adjustment) no(`clip "${clip.id}" is not a layer: lookOver is a look layer's (studio.addLook makes one)`)
  if (a.moves && !a.moves.actions && !clip.moves) no(`clip "${clip.id}" has no moves yet: send moves.actions`)
  for (const m of a.moves?.actions ?? []) {
    if (m.at >= clip.duration) no(`moves: ${m.at} is past the end of clip "${clip.id}" (at: seconds into the clip, under ${+clip.duration.toFixed(3)})`)
    if (m.side && m.kind !== 'enter' && m.kind !== 'exit') no(`moves: side is for enter and exit, not ${m.kind}`)
    if (m.x !== undefined && m.kind !== 'move' && m.kind !== 'dash') no(`moves: x is for move and dash, not ${m.kind}`)
    if (m.amount !== undefined && m.kind !== 'approach' && m.kind !== 'retreat') no(`moves: amount is for approach and retreat, not ${m.kind}`)
  }
  // A keyed amount is its keys', not the effect's own.
  for (const fx of FX_KEYS) if (amountOf(a, fx) !== undefined && clip.fxKeys?.[fx]?.length && a.keys?.[fx] === undefined) no(`the ${fx} of clip "${clip.id}" is keyed: change it with keys.${fx} (null takes the keys off)`)
  const fps = p.settings.fps
  const lists: [string, { at: number }[]][] = [...Object.entries(a.keys ?? {}).map(([k, v]) => [`keys.${k}`, v ?? []] as [string, { at: number }[]]), ['mask.keys', a.mask?.keys ?? []]]
  for (const [name, list] of lists) {
    const at = list.map((k) => k.at).sort((x, y) => x - y)
    if (at.length && at[at.length - 1] > clip.duration + 1e-6) no(`${name}: ${at[at.length - 1]} is past the end of clip "${clip.id}" (at: seconds into the clip, 0 to ${+clip.duration.toFixed(3)})`)
    for (let i = 1; i < at.length; i++) if (sameFrame(at[i], at[i - 1], fps)) no(`${name}: two keys at ${at[i]} are on one frame`)
  }
}

/** On the project's frame grid, inside the clip (as the key buttons put it). */
const gridAt = (p: Project, clip: Clip, at: number): number => Math.min(clip.duration, Math.max(0, gridLocal(at, clip.start, p.settings.fps)))
const byTime = (x: { time: number }, y: { time: number }): number => x.time - y.time

/** Takes off the channel keys the call replaces (before its plain values are
 *  set, which a keyed channel refuses). */
export function dropRekeyed(clip: Clip, a: ClipExtras): void {
  for (const ch of rekeyed(a)) if (clip.channels) delete clip.channels[ch]
  if (clip.channels && Object.keys(clip.channels).length === 0) delete clip.channels
}

/** `null` and 0 take the field off; anything else is the field. */
function put<K extends keyof Clip>(clip: Clip, k: K, v: Clip[K] | null | 0 | undefined): void {
  if (v === undefined) return
  if (v === null || v === 0) delete clip[k]
  else clip[k] = v as Clip[K]
}
/** Only the fields a patch names (a field sent as undefined changes nothing). */
const named = <T extends object>(patch: T): T => Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as T
const merged = <T extends object>(base: T, was: T | undefined, patch: object): T => ({ ...base, ...was, ...named(patch) })

/** Sets every field sent. */
export function applyExtras(p: Project, clip: Clip, a: ClipExtras, env: CommandEnv): void {
  const asset = p.assets.find((x) => x.id === clip.assetId)
  if (a.fit) {
    const { width, height } = p.settings
    const w = clip.nested ? width : asset?.width
    const h = clip.nested ? height : asset?.height
    const pose: Partial<Record<'x' | 'y' | 'scale', number>> = { x: width / 2, y: height / 2 }
    if (a.fit !== 'center' && w && h) pose.scale = (a.fit === 'fill' ? Math.max : Math.min)(width / w, height / h)
    const held = (Object.keys(pose) as KfChannel[]).filter((ch) => clip.channels?.[ch]?.length)
    if (held.length) throw new CommandError('clip.set', `clip "${clip.id}" has keys on ${held.join(', ')}: fit would not show; change them with keys (null takes them off)`)
    Object.assign(clip.transform, pose)
  }
  for (const k of ['flipH', 'flipV', 'reversed', 'disabled'] as const) if (a[k] !== undefined) put(clip, k, a[k] || null)
  // Only ever stored as `false` (types.ts).
  if (a.keepPitch !== undefined) put(clip, 'keepPitch', a.keepPitch ? null : false)
  if (a.grade !== undefined) put(clip, 'grade', a.grade && merged(neutralGrade(), clip.grade, a.grade))
  if (a.tone !== undefined) put(clip, 'tone', a.tone && merged(neutralTone(), clip.tone, a.tone))
  put(clip, 'lut', a.lut)
  if (a.lut === null) delete clip.lutAmount
  if (a.lutAmount !== undefined) {
    if (a.lutAmount >= 0.9995) delete clip.lutAmount
    else clip.lutAmount = a.lutAmount
  }
  if (a.blur !== undefined) put(clip, 'blur', a.blur <= 0.1 ? null : a.blur)
  for (const k of ['sharpen', 'vignette', 'grain', 'chromaAb', 'mosaic'] as const) put(clip, k, a[k])
  if (a.bloom !== undefined) put(clip, 'bloom', a.bloom && merged(defaultBloom(), clip.bloom, a.bloom))
  if (a.halation !== undefined) put(clip, 'halation', a.halation && merged(defaultHalation(), clip.halation, a.halation))
  if (a.isolate !== undefined) put(clip, 'isolate', a.isolate && merged(defaultIsolate(), clip.isolate, a.isolate))
  // An effect taken off goes with its keys.
  for (const fx of FX_KEYS) if (clip.fxKeys && (a[fx] === null || a.keys?.[fx] !== undefined)) delete clip.fxKeys[fx]
  put(clip, 'duotone', a.duotone)
  if (a.videoFx !== undefined) put(clip, 'videoFx', a.videoFx && { style: a.videoFx.style, amount: a.videoFx.amount ?? clip.videoFx?.amount ?? 0.6 })
  if (a.ambientFx !== undefined) {
    const f = a.ambientFx
    put(clip, 'ambientFx', f && { ...clip.ambientFx, style: f.style, amount: f.amount ?? clip.ambientFx?.amount ?? (f.style === 'living-frame' ? 0.6 : 0.45), seed: clip.ambientFx?.seed ?? ((env.random() * 0x7fffffff) | 0) })
  }
  if (a.blend) put(clip, 'blendMode', a.blend.mode === 'normal' ? null : (a.blend.mode as BlendMode))
  if (a.crop !== undefined) {
    const c = a.crop && merged({ l: 0, t: 0, r: 0, b: 0 }, clip.crop, a.crop)
    put(clip, 'crop', c && (c.l || c.t || c.r || c.b) ? c : null)
  }
  if (a.chroma !== undefined) put(clip, 'chroma', a.chroma && merged({ enabled: true, color: '#00d000', method: 'chroma' as const, spill: 0.5, similarity: 0.4, smoothness: 0.1 }, clip.chroma, a.chroma))
  if (a.mask !== undefined) setMask(p, clip, a.mask)
  if (a.anim !== undefined) {
    const next = a.anim && { in: 'none' as const, out: 'none' as const, inDur: 0.5, outDur: 0.5, ...clip.anim, ...named(a.anim) }
    put(clip, 'anim', next && (next.in !== 'none' || next.out !== 'none') ? next : null)
  }
  if (a.idle !== undefined) {
    const next = a.idle && { style: 'none' as const, amount: 0.5, speed: 1, ...clip.idle, ...named(a.idle) }
    put(clip, 'idle', next && next.style !== 'none' && next.amount > 0 ? next : null)
  }
  if (a.motion !== undefined) put(clip, 'motionFx', a.motion && merged(generateMotionFx(0, 1, p), clip.motionFx, a.motion))
  if (a.audioFx !== undefined) {
    const base = clip.audioFx ?? defaultAudioFx()
    const { preset, ...own } = a.audioFx ?? {}
    const ready = preset ? VOICE_PRESETS[preset].fx : undefined
    const f = a.audioFx && { ...ready, ...named(own), ...(ready || own.comp ? { comp: { ...ready?.comp, ...named(own.comp ?? {}) } } : {}) }
    put(clip, 'audioFx', f && { ...base, ...named(f), comp: { ...base.comp, ...named(f.comp ?? {}) }, gate: { ...(base.gate ?? defaultAudioFx().gate!), ...named(f.gate ?? {}) } })
  }
  if (a.look !== undefined) {
    const k = clip.adjustment ? 'cameraLook' : 'look'
    const next = a.look && lookOf(clip[k], a.look)
    put(clip, k, next && hasLook(next) ? next : null)
  }
  if (a.lookOver) put(clip, 'lookOver', a.lookOver === 'below' ? null : a.lookOver)
  if (a.moves !== undefined) setMoves(clip, a.moves)
  if (a.keys) setKeys(p, clip, a.keys)
  if (clip.fxKeys && Object.keys(clip.fxKeys).length === 0) delete clip.fxKeys
}

function setMoves(clip: Clip, patch: NonNullable<ClipExtras['moves']> | null): void {
  if (patch === null) return void delete clip.moves
  const { actions, feel, ...dials } = patch
  const was = clip.moves
  const list = actions ? actions.map(({ kind, at, ...rest }) => ({ ...newPictureMove(kind, at, uid()), ...named(rest) })).sort(byTime) : (was?.actions ?? [])
  const turned = feel !== undefined || Object.keys(named(dials)).length > 0
  const physics = turned ? merged(PICTURE_PHYSICS, feel ? MOVE_FEELS.find((f) => f.id === feel)?.physics : was?.physics, dials) : was?.physics
  clip.moves = { actions: list, ...(physics ? { physics } : {}) }
}

function setMask(p: Project, clip: Clip, patch: NonNullable<ClipExtras['mask']> | null): void {
  if (patch === null) return void delete clip.mask
  const asset = p.assets.find((x) => x.id === clip.assetId)
  const { keys, ...rest } = patch
  const mask = merged<NonNullable<Clip['mask']>>({ enabled: true, shape: 'ellipse', cx: 0, cy: 0, w: (asset?.width || 400) * 0.6, h: (asset?.height || 400) * 0.6, feather: 0 }, clip.mask, rest)
  // The pen shape starts as a diamond, as in the Inspector.
  if (mask.shape === 'path' && (mask.points?.length ?? 0) < 3) {
    const { cx, cy, w, h } = mask
    mask.points = [{ x: cx, y: cy - h / 2 }, { x: cx + w / 2, y: cy }, { x: cx, y: cy + h / 2 }, { x: cx - w / 2, y: cy }]
  }
  if (keys !== undefined) {
    delete mask.keyframes
    // Each key carries the shape's place on from the one before it.
    let g = { cx: mask.cx, cy: mask.cy, w: mask.w, h: mask.h, ...(mask.rot !== undefined ? { rot: mask.rot } : {}) }
    const list = [...(keys ?? [])].sort((x, y) => x.at - y.at).map(({ at, ...geom }) => ({ id: uid(), time: gridAt(p, clip, at), ...(g = { ...g, ...named(geom) }) }))
    if (list.length) mask.keyframes = list
  }
  clip.mask = mask
}

function setKeys(p: Project, clip: Clip, keys: NonNullable<ClipExtras['keys']>): void {
  const plain = (list: readonly { at: number; v: number }[]): PropKeyframe[] => list.map((k) => ({ id: uid(), time: gridAt(p, clip, k.at), value: k.v })).sort(byTime)
  for (const ch of KF_CHANNELS) {
    const list = keys[ch]
    if (!list?.length) continue
    clip.channels = clip.channels ?? {}
    clip.channels[ch] = list.map((k) => ({ id: uid(), time: gridAt(p, clip, k.at), value: k.v, ...(k.ease && k.ease !== 'smooth' ? { easing: k.ease } : {}) })).sort(byTime)
  }
  if (keys.volume !== undefined) {
    // (The user's own envelope replaces an automatic one, as in the store.)
    delete clip.autoDucking
    put(clip, 'volumeKeyframes', keys.volume?.length ? plain(keys.volume) : null)
  }
  for (const fx of FX_KEYS) {
    const list = keys[fx]
    if (!list?.length) continue
    clip.fxKeys = clip.fxKeys ?? {}
    clip.fxKeys[fx] = plain(list)
    // The effect the keys drive has to be there.
    if (fx === 'bloom') clip.bloom = clip.bloom ?? defaultBloom()
    else if (fx === 'halation') clip.halation = clip.halation ?? defaultHalation()
    else if (fx === 'isolate') clip.isolate = clip.isolate ?? defaultIsolate()
  }
}
