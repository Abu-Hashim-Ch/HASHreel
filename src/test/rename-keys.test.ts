// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
import assert from 'node:assert/strict'
import test from 'node:test'
import { renameKeys } from '../renderer/src/rename-keys'

test('preferences under the old name move to the new one, once; others stay', () => {
  const m = new Map([['snippstudio-shortcut-preset', 'snippstudio'], ['snippstudio-spoken-default', 'german'], ['hashreel-spoken-default', 'hindi'], ['snipp-export-dir', 'E:\\x']])
  const store = { get length() { return m.size }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  renameKeys(store as unknown as Storage)
  assert.deepEqual(Object.fromEntries(m), { 'hashreel-shortcut-preset': 'hashreel', 'hashreel-spoken-default': 'hindi', 'snipp-export-dir': 'E:\\x' })
})
