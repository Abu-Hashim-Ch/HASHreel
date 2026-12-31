// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The preferences kept under the app's first name, moved to its new one, once
// (31 December 2026). Loaded before anything reads a preference (main.tsx).
const OLD = 'snippstudio'
const NEW = 'hashreel'

/** Moves `snippstudio-*` keys to `hashreel-*` (a value of the new name wins),
 *  and the default shortcut set's id with them. */
export function renameKeys(store: Storage): void {
  const keys = Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k): k is string => !!k?.startsWith(`${OLD}-`))
  for (const k of keys) {
    const to = NEW + k.slice(OLD.length)
    const v = store.getItem(k)
    if (v !== null && store.getItem(to) === null) store.setItem(to, v === OLD ? NEW : v)
    store.removeItem(k)
  }
}

try {
  renameKeys(localStorage)
} catch {
  /* no storage: nothing to move */
}
