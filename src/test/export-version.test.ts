// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// Automatic version numbers of the exports (shared/export-place.ts).
import assert from 'node:assert/strict'
import test from 'node:test'
import { nextVersion, versioned, versionOf } from '../shared/export-place'

test('the next version: one past the highest there, whatever the file is', () => {
  assert.equal(nextVersion('film', []), 1)
  assert.equal(nextVersion('film', ['film.mp4', 'film_v1.mp4']), 2)
  assert.equal(nextVersion('film', ['film_v2.mp4']), 3, 'a gap is not filled')
  assert.equal(nextVersion('film', ['film_v9.mp4', 'film_v10.mp4']), 11)
  assert.equal(nextVersion('film', ['FILM_V4.MP4', 'film_v5-cover.png', 'film_v6.mp4.part']), 7)
  assert.equal(nextVersion('film', ['film two_v8.mp4', 'my film_v9.mp4', 'film_v3b.mp4', 'film_v.mp4', 'film_vx.mp4']), 1, 'other names do not count')
  assert.equal(nextVersion('a.b (1)+', ['a.b (1)+_v3.mp4', 'aXb (1)+_v7.mp4']), 4, 'the name is taken as written')
})

test('a version typed by hand goes on from there', () => {
  assert.deepEqual(versionOf('film_v3'), { base: 'film', from: 3 })
  assert.deepEqual(versionOf('film'), { base: 'film', from: 1 })
  assert.deepEqual(versionOf('_v3'), { base: '_v3', from: 1 })
  assert.equal(nextVersion('film_v3', []), 3)
  assert.equal(nextVersion('film_v3', ['film_v3.mp4']), 4)
  assert.equal(nextVersion('film_v3', ['film_v7.mp4']), 8)
  assert.equal(versioned('film_v3', 4), 'film_v4')
  assert.equal(versioned('film', 1), 'film_v1')
})
