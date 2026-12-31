// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The bitrate held by the app, a quantizer given with every frame.
//
// H.264 is encoded through Chromium's D3D12 encoder (main/awake.ts: on a
// hybrid laptop the only way to the discrete card's own encoder). Its rate
// control stops far under what is asked: footage at 1080 x 1920 asked at
// 16 Mb/s came out at 5.5, worse than the integrated chip's file. With a
// quantizer a frame the same card gives a better picture for the bits than
// either (measured on an RTX 2050, 31 Dec 2026), so the quantizer is chosen
// here, from what the packets before it weighed: the average-bitrate way of
// x264 (a frame's bits halve about every 6 quantizer steps).
//
// Pure apart from `steerFor`'s question to the browser.
import { encoderConfig, type HwPref, type VideoChoice } from './encoder'

const QP_MIN = 12
/** Coarser than this a frame falls apart: rather a little over the bitrate. */
const QP_MAX = 42
/** The most the quantizer moves from one frame to the next: freely while the
 *  first frames tell what the footage weighs, gently after. */
const QP_STEP_FIRST = 12
const QP_STEP = 2
/** The frames that wait for their packet, so the next one is chosen well. */
const FIRST = 6
/** The longest such a wait, ms (an encoder that holds frames back). */
const FIRST_WAIT_MS = 250
/** The very first one, the encoder still being set up. */
const SETUP_WAIT_MS = 2500
/** How much of what earlier frames weighed is kept, frame by frame. */
const KEEP = 0.9
/** One frame (a cut) counts at most this many times the ones before it. */
const SPIKE = 3
/** Seconds of film an overshoot (or a saving) is worked off in, and the most
 *  it changes a frame's bits: the picture never pays for it at once. */
const BUFFER_SEC = 4
const OVER_MAX = 1.4

const scaleOf = (qp: number): number => 2 ** (qp / 6)

export class RateSteer {
  private qp: number
  private readonly perFrame: number
  private readonly buffer: number
  /** The quantizers of the frames whose packets have not come yet. */
  private readonly sent: number[] = []
  /** What a frame weighs at quantizer 0 (key frames apart), kept by KEEP. */
  private weight = 0
  private bits = 0
  private packets = 0
  private waits = FIRST
  private wake: (() => void) | null = null

  constructor(o: { width: number; height: number; fps: number; bitrate: number }) {
    this.perFrame = o.bitrate / o.fps
    this.buffer = o.bitrate * BUFFER_SEC
    // Before any packet: what ordinary footage took at these bits a pixel.
    const bpp = this.perFrame / (o.width * o.height)
    this.qp = Math.min(38, Math.max(16, 22 - 3.5 * Math.log2(bpp / 0.093)))
  }

  /** The next frame's quantizer. */
  next(): number {
    if (this.packets > 0) {
      const over = Math.min(OVER_MAX, Math.max(1 / OVER_MAX, 1 + (this.bits - this.packets * this.perFrame) / this.buffer))
      const want = 6 * Math.log2(Math.max(1e-6, (this.weight / this.perFrame) * over))
      const step = this.packets <= FIRST ? QP_STEP_FIRST : QP_STEP
      this.qp = Math.min(QP_MAX, Math.max(QP_MIN, Math.min(this.qp + step, Math.max(this.qp - step, want))))
    }
    const q = Math.round(this.qp)
    this.sent.push(q)
    return q
  }

  /** A packet came out (in the frames' order). */
  packet(bytes: number, key = false): void {
    const q = this.sent.shift() ?? Math.round(this.qp)
    const w = bytes * 8 * scaleOf(q)
    // A key frame weighs several others: it counts in the bits (worked off
    // below), and in the weight only while there is nothing else to go by.
    if (this.packets === 0) this.weight = key ? w / 3 : w
    else if (this.packets === 1) this.weight = w
    else if (!key) this.weight = this.weight * KEEP + Math.min(w, this.weight * SPIKE) * (1 - KEEP)
    this.bits += bytes * 8
    this.packets++
    if (this.sent.length === 0) this.wake?.()
  }

  /** After a frame was handed over: the first ones wait for their packet
   *  (not forever: an encoder that holds frames back is not waited for). */
  async settled(): Promise<void> {
    if (this.waits <= 0) return
    this.waits--
    if (this.sent.length === 0) return
    const came = await new Promise<boolean>((done) => {
      const timer = setTimeout(() => done(false), this.packets === 0 ? SETUP_WAIT_MS : FIRST_WAIT_MS)
      this.wake = () => {
        clearTimeout(timer)
        done(true)
      }
    })
    this.wake = null
    if (!came) this.waits = 0
  }
}

type Asker = (config: VideoEncoderConfig) => Promise<{ supported?: boolean }>
const askBrowser: Asker = (config) => (typeof VideoEncoder === 'undefined' ? Promise.resolve({ supported: false }) : VideoEncoder.isConfigSupported(config))

/** The steering of an export, or null: the software encoder, VP9, or an
 *  encoder that takes no quantizer keep their own rate control. */
export async function steerFor(c: VideoChoice, hw: HwPref | undefined, ask: Asker = askBrowser): Promise<RateSteer | null> {
  if (c.codec !== 'avc' || hw !== 'prefer-hardware') return null
  try {
    return (await ask(quantizerConfig(encoderConfig(c, hw)))).supported ? new RateSteer(c) : null
  } catch {
    return null
  }
}

/** The configuration with the quantizer given by the frames (in place, as
 *  mediabunny's onEncoderConfig hands it, and returned). */
export function quantizerConfig(config: VideoEncoderConfig): VideoEncoderConfig {
  delete config.bitrate
  config.bitrateMode = 'quantizer'
  return config
}

/** What a frame is encoded with (undefined: the encoder's own rate control). */
export const steered = (s: RateSteer | null): VideoEncoderEncodeOptions | undefined => (s ? { avc: { quantizer: s.next() } } : undefined)
