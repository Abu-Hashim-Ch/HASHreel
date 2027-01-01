// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// What an agent can do, by the user's own buttons: B-roll put where its file
// name is said (beside the speaker and full screen: a draft, accepted as one
// undo step), and the subtitles' place across the frame and their tilt.
// BROLL_SHOTS=<folder> also keeps pictures.
import { join } from 'node:path'
import { WORDED, captionsOf } from './04-text-edit.mjs'
export const name = 'broll-and-caption-place-buttons'

export async function run({ c, app, media, lib }) {
  const { assert } = lib
  const shot = async (n) => { if (process.env.BROLL_SHOTS) await c.shot(join(process.env.BROLL_SHOTS, `${n}.png`)) }
  const [talk, ...pics] = await lib.seedAssets(app, c, [media.talk, ...media.broll])
  await lib.seedTimeline(c, [talk.id])
  await c.waitFor('the agent host', () => c.ev('!!window.__agent'))

  // Nothing said yet: it says so and makes no draft.
  await lib.openBox(c)
  await c.click('agent.ready.broll')
  await c.waitFor('told why', () => c.ev(`document.body.textContent.includes('No B-roll placed')`), 10000)
  assert.equal(await c.run(() => !!window.__agent.draft()), false, 'no draft')

  await c.run((caps) => window.__store.getState().setSubtitles(caps), captionsOf(WORDED))
  const placed = () => c.st((s, ids) => Object.values(s.project.clips).filter((k) => ids.includes(k.assetId)).map((k) => ({ asset: k.assetId, start: k.start, x: k.transform.x, scale: k.transform.scale })).sort((a, b) => a.start - b.start), pics.map((p) => p.id))
  const byName = (n) => pics.find((p) => p.name.startsWith(n)).id
  const go = async (id) => {
    // (By its name on the Agent tab; the first try used the box's icon.)
    await c.click('inspector.tab.agent')
    const depth = await lib.undoDepth(c)
    await shot(`jobs-${id}`)
    await c.click(`agent.jobs.${id}`)
    await c.waitId('agent.draft', 15000)
    assert.equal((await placed()).length, 0, 'a draft: the project waits')
    await c.click('inspector.tab.agent')
    await c.waitFor('accept enabled', () => c.run(() => !document.querySelector('[data-testid="agent.draft.acceptAll"]')?.disabled), 15000)
    await c.click('agent.draft.acceptAll')
    const got = await c.waitFor('placed', async () => { const l = await placed(); return l.length ? l : null }, 10000)
    assert.equal(await lib.undoDepth(c), depth + 1, 'one undo step')
    assert.deepEqual(got.map((g) => g.asset), [byName('cat'), byName('bridge')], 'in the order they are said')
    assert.ok(lib.near(got[0].start, 0.3, 0.05) && lib.near(got[1].start, 6.4, 0.05), `just before their words: ${got.map((g) => g.start)}`)
    await lib.seek(c, 7)
    await c.sleep(400)
    await shot(id)
    await c.run(() => window.__store.getState().undo())
    await c.waitFor('undone', async () => (await placed()).length === 0)
    return got
  }
  const width = await c.st((s) => s.project.settings.width)
  const cards = await go('broll')
  const full = await go('brollFull')
  assert.ok(cards[0].x > width / 2 && cards[1].x < width / 2, 'cards beside the speaker, sides taking turns')
  assert.ok(full.every((f) => f.x === width / 2), 'full screen: in the middle')
  assert.ok(full[0].scale > cards[0].scale, 'full screen: larger')

  // ---- the subtitles' place and tilt ----------------------------------------
  await c.click('inspector.tab.subs')
  await lib.openCards(c, ['Style'])
  const style = () => c.st((s) => ({ x: s.project.captionStyle.posX ?? 0.5, r: s.project.captionStyle.rotate ?? 0 }))
  for (const [id, field] of [['subs.style.position-x', 'x'], ['subs.style.rotate', 'r']]) {
    const before = (await style())[field]
    await c.waitId(id)
    await c.run((i) => { const e = document.querySelector(`[data-testid="${i}"]`); e.scrollIntoView({ block: 'center' }); (e.matches('[role=slider],input') ? e : e.querySelector('[role=slider],input')).focus() }, id)
    for (let i = 0; i < 8; i++) await c.key('ArrowRight')
    await c.waitFor(`${id} moves the subtitles`, async () => (await style())[field] > before + 0.01, 5000)
  }
  await c.sleep(400)
  await shot('place')
  // A designed look keeps the place and the tilt the user gave.
  const own = await style()
  await lib.openCards(c, ['Caption looks'])
  await lib.dockPage(c, 'captions')
  await c.click('captions.look.mango')
  await c.waitFor('mango on', () => c.st((s) => !!s.project.captionStyle.keyWord))
  assert.deepEqual(await style(), own, 'place and tilt kept')
  await c.sleep(400)
  await lib.openBox(c)
  await shot('place-look')
}
