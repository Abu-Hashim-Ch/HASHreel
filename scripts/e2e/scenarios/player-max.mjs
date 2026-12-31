// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The ` key (under Esc): the player over the whole window, and back exactly
// as it was. Esc puts it back too; typing a ` in a field types it.
import { join } from 'node:path'
export const name = 'player-max'

export async function run({ c, app, media, lib, out }) {
  const { assert } = lib
  const [talk] = await lib.seedAssets(app, c, [media.talk])
  await lib.seedTimeline(c, [talk.id])
  await c.st((s) => { s.selectClip(Object.keys(s.project.clips)[0]); s.setTime(1); s.setPxPerSec?.(160) })
  await c.sleep(200)
  await c.run(() => { document.querySelector('.tl-scroll').scrollLeft = 200 })
  await c.st((s) => s.setPreviewView({ zoom: 1.4, x: 30, y: -10 }))
  await c.sleep(300)
  const press = async (key, code) => {
    await c.run((key, code) => { document.activeElement?.blur?.(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true })) }, key, code)
    await c.sleep(350)
  }
  const look = () => c.run(() => {
    const r = (sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(',') }
    const vis = (sel) => getComputedStyle(document.querySelector(sel)).visibility
    const s = window.__store.getState()
    const canvas = document.querySelector('.preview-canvas-wrap canvas')
    return {
      preview: r('.main > .preview'), picture: r('.preview-canvas-wrap'), dock: r('.workspace-dock'), inspector: r('.inspector'), timeline: r('.app > .timeline'),
      seen: ['.topbar', '.workspace-dock', '.inspector', '.app > .timeline'].map(vis).join(','),
      scroll: Math.round(document.querySelector('.tl-scroll').scrollLeft), view: s.previewView, sel: s.selectedClipIds.join(','), canvas: [canvas.width, canvas.height].join('x'), win: [innerWidth, innerHeight]
    }
  })
  const before = await look()
  await c.shot?.(join(out, 'player-max-0.png'))
  await press('`', 'Backquote')
  const big = await look()
  await c.shot?.(join(out, 'player-max-1.png'))
  assert.equal(big.preview, `0,0,${big.win[0]},${big.win[1]}`, 'the player fills the window')
  assert.equal(big.seen, 'hidden,hidden,hidden,hidden')
  assert.notEqual(big.canvas, before.canvas, 'the picture is drawn at the new size')
  assert.ok(await c.run(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight - 8); return !!e?.closest('.main > .preview') }), 'nothing of the timeline is over it')
  await press('`', 'Backquote')
  assert.deepEqual(await look(), before, 'the second press: the editor as it was')
  await press('`', 'Backquote')
  await press('Escape', 'Escape')
  assert.deepEqual((await look()).preview, before.preview, 'Escape puts it back too')
  const typed = await c.run(() => {
    const i = document.createElement('input'); document.body.append(i); i.focus()
    const e = new KeyboardEvent('keydown', { key: '`', code: 'Backquote', bubbles: true, cancelable: true }); i.dispatchEvent(e); i.remove()
    return { stopped: e.defaultPrevented, max: !!document.querySelector('.is-player-max') }
  })
  assert.deepEqual(typed, { stopped: false, max: false }, 'in a text field it is a letter')
}
