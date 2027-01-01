// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The job tool's studio kinds (agent/studio-jobs.ts runs them): apart, so
// the tool definitions load no audio code.
export const STUDIO_JOBS = ['clean_voice', 'lower_music', 'record'] as const
export type StudioJob = (typeof STUDIO_JOBS)[number]
export const isStudioJob = (v: unknown): v is StudioJob => (STUDIO_JOBS as readonly unknown[]).includes(v)
