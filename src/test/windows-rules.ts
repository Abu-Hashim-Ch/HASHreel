// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// A test whose paths are Windows ones (C:\…) asks for Windows' path rules, so
// it checks the same thing on a Linux or macOS computer. Only the rules
// change: the files such a test writes are still this computer's.
import { setPlatformForTests } from '../main/platform-path'
import { setRecentsPlatformForTests } from '../main/recents-store'

export const windowsRules = (fn: () => void | Promise<void>) => async (): Promise<void> => {
  setPlatformForTests('win32')
  setRecentsPlatformForTests('win32')
  try {
    await fn()
  } finally {
    setPlatformForTests(null)
    setRecentsPlatformForTests(null)
  }
}
