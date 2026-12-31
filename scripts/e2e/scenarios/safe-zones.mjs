// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The platforms' safe zones: the View menu offers the ones made for the
// frame's shape, the picked one is drawn over the preview, follows the
// project's resolution, and is never part of the exported picture.
import { join } from 'node:path'
export const name = 'safe-zones'

export async function run({ c, app, media, lib }) {
  const { assert } = lib
  const [a] = await lib.seedAssets(app, c, [media.numbered[0]])
  await lib.seedTimeline(c, [a.id])
  const size = async (w, h) => {
    await c.run((width, height) => {
      const S = window.__store
      const p = structuredClone(S.getState().project)
      p.settings = { ...p.settings, width, height }
      S.getState().loadProject(p)
      S.getState().setPreviewView({ zoom: 1, x: 0, y: 0 })
    }, w, h)
    await c.sleep(400)
  }
  // The preview's colour at a part of the frame.
  const at = (fx, fy) => c.run((fx, fy) => {
    const cv = document.querySelector('[data-testid="preview.canvas"]')
    const { width, height } = window.__store.getState().project.settings
    const k = Math.min(cv.clientWidth / width, cv.clientHeight / height)
    const dpr = cv.width / cv.clientWidth
    const x = (cv.clientWidth - width * k) / 2 + width * k * fx
    const y = (cv.clientHeight - height * k) / 2 + height * k * fy
    return [...cv.getContext('2d').getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data].slice(0, 3)
  }, fx, fy)
  const far = (p, q) => Math.max(...p.map((v, i) => Math.abs(v - q[i])))

  await size(1080, 1920)
  const top0 = await at(0.5, 0.05), mid0 = await at(0.5, 0.4)
  await c.click('preview.more')
  await c.click('zone.tiktok/inFeed/9:16')
  await c.waitFor('the overlay is drawn', async () => far(await at(0.5, 0.05), top0) > 40, 5000)
  if (process.env.SNIPP_SHOTS) await c.shot(join(process.env.SNIPP_SHOTS, 'zones-916.png'))
  assert.ok(far(await at(0.5, 0.4), mid0) <= 6, 'the clear area is as it was')
  assert.equal(await c.attr('zone.tiktok/inFeed/9:16', 'aria-pressed'), 'true', 'the menu stays open')
  // The exported picture at the red band is the clip's own.
  const out = await c.run(async () => {
    const ex = await window.__exporter()
    const s = window.__store.getState()
    const b = await createImageBitmap(new Blob([await ex.exportFramePng(s.project, s.currentTime, false, 'final')], { type: 'image/png' }))
    const o = new OffscreenCanvas(b.width, b.height)
    o.getContext('2d').drawImage(b, 0, 0)
    return [...o.getContext('2d').getImageData(b.width / 2, Math.round(b.height * 0.05), 1, 1).data].slice(0, 3)
  })
  assert.ok(far(out, top0) <= 6, `the export has no overlay: ${out} (preview without it: ${top0})`)
  await c.click('zone.instagram/reels/9:16')

  // Another resolution: the same platform's overlay for that shape.
  await size(1080, 1350)
  if (!(await c.ev(`!!document.querySelector('[data-testid="zone.shape"]')`))) await c.click('preview.more')
  assert.equal(await c.attr('zone.instagram/feed/4:5', 'aria-pressed'), 'true', 'Instagram’s 4:5 one')
  assert.equal(await c.ev(`!!document.querySelector('[data-testid="zone.tiktok/inFeed/9:16"]')`), false, 'only this shape’s are offered')
  const shown = await at(0.5, 0.03)
  if (process.env.SNIPP_SHOTS) await c.shot(join(process.env.SNIPP_SHOTS, 'zones-45.png'))
  await c.click('zone.off')
  await c.waitFor('off: the picture as it was', async () => far(await at(0.5, 0.03), shown) > 40, 5000)

  // A shape with no overlay says so.
  await size(2560, 1080)
  if (!(await c.ev(`!!document.querySelector('[data-testid="zone.none"]')`))) await c.click('preview.more')
  await c.waitFor('told', () => c.ev(`!!document.querySelector('[data-testid="zone.none"]')`), 3000)
}
