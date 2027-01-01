// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// New projects are .hashreel files; .snipp ones keep opening and saving.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { filterRecentEntries, isSafeOutput } from '../main/security'
import { PROJECT_FILE } from '../main/project-scan'
import { PROJECT_EXT } from '../shared/product'
import { windowsRules } from './windows-rules'

test('the new and the old project types are both project files', windowsRules(() => {
  assert.equal(PROJECT_EXT, 'hashreel')
  for (const ext of ['hashreel', 'HASHREEL', 'snipp', 'autocut']) {
    assert.match(`film.${ext}`, PROJECT_FILE)
    assert.equal(isSafeOutput(`C:\\Work\\film.${ext}`), true, ext)
    assert.equal(filterRecentEntries([{ path: `C:\\Work\\film.${ext}` }], () => true)?.length, 1, ext)
  }
}))

test('no check in the app knows .snipp and forgets .hashreel', () => {
  const root = join(process.cwd(), 'src')
  const bad: string[] = []
  for (const dir of ['main', 'renderer', 'preload', 'shared'])
    for (const f of readdirSync(join(root, dir), { recursive: true }) as string[])
      if (/\.tsx?$/.test(f) && readFileSync(join(root, dir, f), 'utf8').includes('\\.(snipp|')) bad.push(f)
  assert.deepEqual(bad, [])
})
