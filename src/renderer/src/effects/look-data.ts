// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// A camera look's dials and the ready ones: plain data, apart from the
// drawing (look.ts), so the commands can read them.

export interface CameraLook {
  /** Film grain, 0..1 — new grain every frame. */
  grain: number
  /** Gate weave: the picture drifting a hair frame to frame. */
  weave: number
  /** Highlights blooming warm into the dark around them. */
  halation: number
  /** Lifted, warmed blacks — the faded print. */
  fade: number
  /** The light breathing, frame to frame. */
  flicker: number
  /** Specks of dust, a hair, the odd scratch. */
  dust: number
  /** Black and white, 0..1. */
  mono: number
  /** The vignette: how dark, its shape and how it moves. */
  vignette: number
  vShape: 'round' | 'sides' | 'bars'
  vMotion: 'still' | 'breathe' | 'drift' | 'sweep'
  vSpeed: number
  /** Cinema bars (0 off … 1 a full 2.39:1 frame). */
  bars: number
  /** A Super 8 gate: the frame's corners rounded into the dark. */
  gate: number
}

export const NO_LOOK: CameraLook = { grain: 0, weave: 0, halation: 0, fade: 0, flicker: 0, dust: 0, mono: 0, vignette: 0, vShape: 'round', vMotion: 'still', vSpeed: 1, bars: 0, gate: 0 }

export const LOOK_PRESETS: { id: string; label: string; hint: string; look: CameraLook }[] = [
  { id: 'film', label: 'Film', hint: 'Shot on film: fine grain, a weaving gate, warm highlights, soft corners', look: { ...NO_LOOK, grain: 0.45, weave: 0.35, halation: 0.35, fade: 0.3, flicker: 0.2, dust: 0.2, vignette: 0.35 } },
  { id: 'super8', label: 'Super 8', hint: 'Home movie: heavy grain and weave, a breathing light, dust, the gate’s rounded corners', look: { ...NO_LOOK, grain: 0.8, weave: 0.75, halation: 0.45, fade: 0.55, flicker: 0.5, dust: 0.55, vignette: 0.55, vMotion: 'breathe', gate: 0.8 } },
  { id: 'cinema', label: 'Cinema', hint: 'Wide bars, darkened sides that drift, a little grain and glow', look: { ...NO_LOOK, grain: 0.18, halation: 0.25, vignette: 0.45, vShape: 'sides', vMotion: 'drift', vSpeed: 0.6, bars: 0.85 } },
  { id: 'dream', label: 'Dream', hint: 'Soft blooming light, lifted shadows, a slow breathing vignette', look: { ...NO_LOOK, grain: 0.12, halation: 0.75, fade: 0.45, vignette: 0.45, vMotion: 'breathe', vSpeed: 0.7 } },
  { id: 'noir', label: 'Noir', hint: 'Black and white film, hard grain, a light that sweeps side to side', look: { ...NO_LOOK, grain: 0.6, weave: 0.3, mono: 1, flicker: 0.35, dust: 0.3, vignette: 0.6, vShape: 'sides', vMotion: 'sweep', vSpeed: 0.5 } }
]

/** A look at part strength (a layer faded or turned down): every dial
 *  scaled, the shapes and motions kept. */
export function lookAt(l: CameraLook, k: number): CameraLook {
  if (k >= 0.999) return l
  const q = Math.max(0, k)
  return { ...l, grain: l.grain * q, weave: l.weave * q, halation: l.halation * q, fade: l.fade * q, flicker: l.flicker * q, dust: l.dust * q, mono: l.mono * q, vignette: l.vignette * q, bars: l.bars * q, gate: l.gate * q }
}

/** Which preset a look is, if it is one. */
export const lookName = (l: CameraLook | undefined): string | null => {
  if (!l || !hasLook(l)) return null
  const p = LOOK_PRESETS.find((x) => JSON.stringify(x.look) === JSON.stringify(l))
  return p ? p.label : 'Custom'
}

export const hasLook = (l: CameraLook | undefined | null): l is CameraLook =>
  !!l && (l.grain > 0 || l.weave > 0 || l.halation > 0 || l.fade > 0 || l.flicker > 0 || l.dust > 0 || l.mono > 0 || l.vignette > 0 || l.bars > 0 || l.gate > 0)
