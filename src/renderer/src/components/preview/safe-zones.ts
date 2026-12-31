// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The platforms' safe zones shown over the preview (AdKit's overlay pack of
// 2026-10-26, the pictures in assets/safe-zones): which ones fit the frame's
// shape, and which one a choice becomes when the shape changes. Pure; the
// pictures are loaded by safe-zone-image.ts. Tested in src/test/safe-zones.test.ts.

export type ZoneShape = '9:16' | '4:5' | '1:1' | '16:9' | '1.91:1' | '4:3'
export type ZonePlatform = 'universal' | 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'snapchat' | 'linkedin' | 'x' | 'reddit'
export type ZoneKind = 'feed' | 'reels' | 'story' | 'all' | 'shorts' | 'inFeed' | 'inFeedRtl' | 'anchor' | 'anchorRtl' | 'topView' | 'video' | 'image'

export interface SafeZone {
  id: string
  platform: ZonePlatform
  kind: ZoneKind
  shape: ZoneShape
  /** The picture's name in assets/safe-zones (some platforms share one). */
  picture: string
}

const z = (platform: ZonePlatform, kind: ZoneKind, shape: ZoneShape, picture: string): SafeZone => ({ id: `${platform}/${kind}/${shape}`, platform, kind, shape, picture })

export const SAFE_ZONES: readonly SafeZone[] = [
  z('universal', 'story', '9:16', 'universal-story'),
  z('universal', 'feed', '4:5', 'meta-4x5'),
  z('universal', 'feed', '1:1', 'meta-1x1'),
  z('universal', 'feed', '16:9', 'meta-16x9'),
  ...(['instagram', 'facebook'] as const).flatMap((p) => [
    z(p, 'reels', '9:16', 'meta-reels'),
    z(p, 'story', '9:16', 'meta-story'),
    z(p, 'all', '9:16', 'meta-all'),
    z(p, 'feed', '4:5', 'meta-4x5'),
    z(p, 'feed', '1:1', 'meta-1x1'),
    z(p, 'feed', '16:9', 'meta-16x9')
  ]),
  z('tiktok', 'inFeed', '9:16', 'tiktok-feed'),
  z('tiktok', 'inFeedRtl', '9:16', 'tiktok-feed-rtl'),
  z('tiktok', 'anchor', '9:16', 'tiktok-anchor'),
  z('tiktok', 'anchorRtl', '9:16', 'tiktok-anchor-rtl'),
  z('tiktok', 'topView', '9:16', 'tiktok-topview'),
  z('youtube', 'shorts', '9:16', 'youtube-short'),
  z('snapchat', 'story', '9:16', 'snapchat'),
  z('linkedin', 'story', '9:16', 'linkedin-story'),
  z('linkedin', 'feed', '4:5', 'edge-4x5'),
  z('linkedin', 'feed', '1:1', 'edge-1x1'),
  z('linkedin', 'video', '16:9', 'edge-16x9'),
  z('linkedin', 'image', '1.91:1', 'linkedin-191'),
  z('x', 'story', '9:16', 'x-story'),
  z('x', 'feed', '4:5', 'edge-4x5'),
  z('x', 'feed', '1:1', 'edge-1x1'),
  z('x', 'feed', '16:9', 'edge-16x9'),
  z('reddit', 'feed', '4:5', 'edge-4x5'),
  z('reddit', 'feed', '1:1', 'edge-1x1'),
  z('reddit', 'feed', '16:9', 'edge-16x9'),
  z('reddit', 'feed', '4:3', 'reddit-4x3')
]

const RATIO: Record<ZoneShape, number> = { '9:16': 9 / 16, '4:5': 4 / 5, '1:1': 1, '16:9': 16 / 9, '1.91:1': 1.91, '4:3': 4 / 3 }

/** The shape a frame has, whatever its resolution; null when no overlay is
 *  made for it (a stretched overlay would mark the wrong places). */
export function shapeOf(width: number, height: number): ZoneShape | null {
  const r = width / height
  for (const [shape, want] of Object.entries(RATIO) as [ZoneShape, number][]) if (Math.abs(r / want - 1) <= 0.015) return shape
  return null
}

/** The shape of what a project puts out: the 9:16 window of Shorts mode, else
 *  the frame. */
export const projectShape = (p: { mode?: string; settings: { width: number; height: number } }): ZoneShape | null =>
  p.mode === 'shorts' && p.settings.width > p.settings.height ? '9:16' : shapeOf(p.settings.width, p.settings.height)

export const zonesFor = (shape: ZoneShape | null): SafeZone[] => SAFE_ZONES.filter((x) => x.shape === shape)

/** What is chosen: the platform last picked (null: off) and, for each shape,
 *  the placement picked in it. */
export interface ZoneChoice {
  platform: ZonePlatform | null
  picked: Partial<Record<ZoneShape, string>>
}

export const NO_ZONE: ZoneChoice = { platform: null, picked: {} }

/** The overlay to draw on a frame of this shape: the same platform's, the
 *  placement last picked in that shape first. */
export function zoneShown(choice: ZoneChoice, shape: ZoneShape | null): SafeZone | null {
  if (!choice.platform || !shape) return null
  const fits = zonesFor(shape).filter((x) => x.platform === choice.platform)
  return fits.find((x) => x.id === choice.picked[shape]) ?? fits[0] ?? null
}

export const pickZone = (choice: ZoneChoice, zone: SafeZone | null): ZoneChoice =>
  zone ? { platform: zone.platform, picked: { ...choice.picked, [zone.shape]: zone.id } } : { ...choice, platform: null }

/** A kept choice read back; anything unknown is left out. */
export function readChoice(json: string | null): ZoneChoice {
  try {
    const o = JSON.parse(json ?? '') as Partial<ZoneChoice> | null
    const platform = SAFE_ZONES.find((x) => x.platform === o?.platform)?.platform ?? null
    const picked: ZoneChoice['picked'] = {}
    for (const x of SAFE_ZONES) if (o?.picked?.[x.shape] === x.id) picked[x.shape] = x.id
    return { platform, picked }
  } catch {
    return NO_ZONE
  }
}
