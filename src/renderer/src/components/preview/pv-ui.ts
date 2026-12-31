// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The preview's own view state (cila A): the crop mode and the safe-area
// guides. Kept out of the project store (it is how the preview is looked at,
// never an edit: no undo step, nothing saved in the project), like the
// timeline's viewport (playback/viewport.ts).
import { create } from 'zustand'
import { readChoice, type ZoneChoice } from './safe-zones'

const SAFE_KEY = 'snipp-safe-guides'
const ZONE_KEY = 'hashreel-safe-zone'
const ZONE_STRENGTH_KEY = 'hashreel-safe-zone-strength'
const NARRATION_KEY = 'snipp-narration-line'

function readSafe(): boolean {
  try {
    return localStorage.getItem(SAFE_KEY) === 'on'
  } catch {
    return false
  }
}

function readOn(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'on'
  } catch {
    return false
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function readStrength(): number {
  const n = Number(read(ZONE_STRENGTH_KEY))
  return n >= 0.1 && n <= 1 ? n : 0.4
}

const keep = (key: string, on: boolean): void => keepText(key, on ? 'on' : 'off')

function keepText(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* the choice lasts this session */
  }
}

/** The click-and-type note's box: where its pin is (parts of the frame). */
export interface QuickNoteAt {
  x: number
  y: number
  /** The film was playing when the click stopped it: Enter plays on. */
  wasPlaying: boolean
}

export const usePreviewUi = create<{
  /** The selected clip's crop is edited with handles in the preview. */
  cropMode: boolean
  /** The 5 % and 10 % frames are drawn over the picture (preview only). */
  safeGuides: boolean
  /** The platform safe zone drawn over the picture (preview only), and how
   *  strongly (0.1 – 1). */
  zone: ZoneChoice
  zoneStrength: number
  setZone: (zone: ZoneChoice) => void
  setZoneStrength: (strength: number) => void
  setCropMode: (on: boolean) => void
  /** The player fills the window (the ` key); never saved. */
  playerMax: boolean
  setPlayerMax: (on: boolean) => void
  setSafeGuides: (on: boolean) => void
  // ONIZLEME-UYGULA-PLAN.md: the clock being typed into (G), the narration
  // line (Shift+C, kept), the shortcut list (?), the click-and-type note's
  // box, the review's "before" frame (B).
  timeEdit: boolean
  narration: boolean
  keyList: boolean
  quickNote: QuickNoteAt | null
  reviewBefore: boolean
  /** A comparison drawn smaller while playing (its two pictures cost more
   *  than a frame's time): said over the preview. Set by the draw. */
  compareDraft: boolean
  setTimeEdit: (on: boolean) => void
  setNarration: (on: boolean) => void
  setKeyList: (on: boolean) => void
  setQuickNote: (at: QuickNoteAt | null) => void
  setReviewBefore: (on: boolean) => void
}>((set) => ({
  cropMode: false,
  playerMax: false,
  setPlayerMax: (playerMax) => set({ playerMax }),
  safeGuides: readSafe(),
  zone: readChoice(read(ZONE_KEY)),
  zoneStrength: readStrength(),
  setZone: (zone) => {
    keepText(ZONE_KEY, JSON.stringify(zone))
    set({ zone })
  },
  setZoneStrength: (zoneStrength) => {
    keepText(ZONE_STRENGTH_KEY, String(zoneStrength))
    set({ zoneStrength })
  },
  timeEdit: false,
  narration: readOn(NARRATION_KEY),
  keyList: false,
  quickNote: null,
  reviewBefore: false,
  compareDraft: false,
  setTimeEdit: (timeEdit) => set({ timeEdit }),
  setNarration: (narration) => {
    keep(NARRATION_KEY, narration)
    set({ narration })
  },
  setKeyList: (keyList) => set({ keyList }),
  setQuickNote: (quickNote) => set({ quickNote }),
  setReviewBefore: (reviewBefore) => set({ reviewBefore }),
  setCropMode: (cropMode) => set({ cropMode }),
  setSafeGuides: (safeGuides) => {
    try {
      localStorage.setItem(SAFE_KEY, safeGuides ? 'on' : 'off')
    } catch {
      /* the choice lasts this session */
    }
    set({ safeGuides })
  }
}))

/** The safe-area frames, as parts of the picture in from each edge. */
export const SAFE_INSETS = [0.05, 0.1] as const
