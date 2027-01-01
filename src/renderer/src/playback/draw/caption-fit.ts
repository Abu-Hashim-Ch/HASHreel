// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// How a subtitle stays inside the frame. The drawing and the preview's
// selection box ask here, so the box is always where the letters are.
import type { Caption, CaptionStyle } from '../../types'

/** The widest a subtitle's line gets with no limit of its own (parts of the frame). */
export const SUBTITLE_WIDTH = 0.92
/** The part of the frame's height kept free above and below a subtitle. */
export const SUBTITLE_MARGIN = 0.02

/** The width a line is shrunk to, in parts of the frame; 0 = as wide as it is
 *  (a title: it may run out of the frame on purpose). */
export function fitFraction(caption: Pick<Caption, 'manual' | 'shape'>, style: Pick<CaptionStyle, 'fitWidth'>): number {
  if (style.fitWidth && style.fitWidth > 0) return style.fitWidth
  return caption.manual || caption.shape ? 0 : SUBTITLE_WIDTH
}

/** The middle of a subtitle `blockH` high, moved only as far as it takes to
 *  bring the whole of it into the frame. A title stays where it was put. */
export function insideFrame(caption: Pick<Caption, 'manual' | 'shape'>, middle: number, blockH: number, frameH: number): number {
  if (caption.manual || caption.shape) return middle
  const edge = frameH * SUBTITLE_MARGIN + blockH / 2
  return edge * 2 >= frameH ? frameH / 2 : Math.max(edge, Math.min(frameH - edge, middle))
}
