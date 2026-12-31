// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// Automatic version numbers of the exports: on in a new profile; the first
// export (save window) is _v1, the next ones _v2, _v3 with nothing asked and
// nothing replaced; the cover shares the number; off, the plain name.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { probeStreams, TESTDATA } from '../media.mjs'
export const name = 'export-version'

export async function run({ c, app, media, lib }) {
  const { assert } = lib
  const out = join(TESTDATA, 'cikti', 'e2e-version')
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  const at = (f) => join(out, f)
  // As a new profile: nothing remembered about the numbers.
  await c.run(() => { localStorage.removeItem('snipp-export-number'); return true })
  const [other] = await lib.seedAssets(app, c, [media.other])
  await lib.seedTimeline(c, [other.id])
  await c.run(() => {
    const s = window.__store.getState()
    const p = structuredClone(s.project)
    p.name = 'reklam'
    s.loadProject(p)
    window.__store.getState().setDirty(false)
    return true
  })
  const shown = () => c.run(() => [...document.querySelectorAll('.xw-file-name')].map((e) => e.textContent))
  const confirms = () => c.run(() => (window.__e2eDialogs ?? []).filter((d) => d.kind === 'confirm').length)
  const open = async () => {
    await c.click('topbar.export')
    await c.waitId('dialog.export')
    if ((await c.run(() => document.querySelector('[data-testid="export.youtube"]')?.checked)) === true) await c.click('export.youtube')
  }
  const go = async (files) => {
    await c.click('export.start')
    await c.waitGone('dialog.export', 10000)
    await c.waitFor(files.join(', '), async () => {
      const st = await c.st((s) => s.exportStatus)
      if (st?.error) throw new Error('export failed: ' + st.error)
      return st?.done && files.every((f) => existsSync(at(f)))
    }, 180000, 250)
  }
  const before = await confirms()

  // ---- the first export: the save window, _v1 ----------------------------------
  await open()
  assert.equal(await c.run(() => document.querySelector('[data-testid="export.number"]').checked), true, 'on by default')
  assert.deepEqual(await shown(), ['reklam_v1.mp4'], 'the name shown')
  if (process.env.SHOT) await c.shot(process.env.SHOT)
  lib.answer(app, { kind: 'save', path: at('reklam_v1.mp4') })
  await go(['reklam_v1.mp4'])
  assert.ok(!existsSync(at('reklam_v1_v1.mp4')), 'not numbered twice')
  const v1 = readFileSync(at('reklam_v1.mp4'))

  // ---- again: _v2, with its cover; v1 untouched, nothing asked -------------------
  const since = Date.now()
  await open()
  await c.waitFor('v2 shown', async () => (await shown())[0] === 'reklam_v2.mp4', 8000)
  await c.click('export.cover.on')
  await c.waitFor('the cover shares the number', async () => (await shown()).some((n) => /^reklam_v2-.+\.png$/.test(n)), 8000)
  const cover = (await shown()).find((n) => n.endsWith('.png'))
  await go(['reklam_v2.mp4', cover])
  assert.ok(probeStreams(at('reklam_v2.mp4')).some((s) => s.codec_type === 'video'), 'v2 is a video')
  assert.ok(readFileSync(at('reklam_v1.mp4')).equals(v1), 'v1 as it was')

  // ---- a file that came in while the window was open: moved on ------------------
  await open()
  await c.click('export.cover.on')
  await c.waitFor('v3 shown', async () => (await shown())[0] === 'reklam_v3.mp4', 8000)
  writeFileSync(at('reklam_v3.mp4'), 'mine')
  await go(['reklam_v4.mp4'])
  assert.equal(readFileSync(at('reklam_v3.mp4'), 'utf8'), 'mine', 'the other file is not touched')
  assert.deepEqual(lib.dialogsAsked(app, since).map((d) => d.kind), [], 'no system window')
  assert.equal(await confirms(), before, 'nothing asked')

  // ---- off: the plain name, remembered ------------------------------------------
  await open()
  await c.click('export.number')
  await c.waitFor('the plain name', async () => (await shown())[0] === 'reklam.mp4', 8000)
  await go(['reklam.mp4'])
  await open()
  assert.equal(await c.run(() => document.querySelector('[data-testid="export.number"]').checked), false, 'remembered')

  await c.key('Escape')
  rmSync(out, { recursive: true, force: true })
  console.log('     _v1, _v2 with its cover, a file met on the way skipped, off: the plain name')
}
