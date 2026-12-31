// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The safe zones' pictures, each loaded the first time it is shown.
import type { SafeZone } from './safe-zones'

const FILES = import.meta.glob<string>('../../assets/safe-zones/*.png', { eager: true, query: '?url', import: 'default' })
const made = new Map<string, HTMLImageElement>()

/** The overlay's picture, or null while it is loading (the preview's frame
 *  loop asks again; safeZoneReady is part of what it redraws on). */
export function safeZoneImage(zone: SafeZone): HTMLImageElement | null {
  let img = made.get(zone.picture)
  if (!img) {
    img = new Image()
    img.src = FILES[`../../assets/safe-zones/${zone.picture}.png`] ?? ''
    made.set(zone.picture, img)
  }
  return img.complete && img.naturalWidth > 0 ? img : null
}
