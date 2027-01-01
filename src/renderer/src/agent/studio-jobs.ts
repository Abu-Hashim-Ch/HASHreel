// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The agent's longer studio work, as jobs: a voice cleaned and music measured
// against speech give a result to apply (an edit like any other, in the
// draft); a voice-over is recorded only when the user says yes, each time.
import { useStore } from '../state/store'
import { assetById, uid, type Asset, type Project } from '../types'
import { api } from '../platform'
import { cleanRecording } from '../audio/clean-run'
import { askedTake, useTake } from '../audio/voiceover-run'
import { useVoiceover } from '../audio/voiceover-store'
import { requestShell } from '../components/app/requests'
import { trackSpeechActivity } from '../export/audio'
import { runCommand, commandByName, defaultEnv, type CommandCall } from '../commands'
import { speechRanges } from '../commands/studio'
import { validate, s, type Infer, type Schema } from '../commands/schema'
import { confirmDialog, t } from '../ui'
import { filmCameIn } from './drafts'
import { resultText, type AnalysisResult } from './answers'
import { sec } from './format'
import { startJob, type Job } from './jobs'
import type { StudioJob } from './studio-names'

const amount = s.optional(s.number({ min: 0, max: 1 }))
const SHAPES = {
  clean_voice: s.object({ clipId: s.id(), noise: amount, ess: amount }),
  lower_music: s.object({ voice: s.id(), music: s.id(), level: s.optional(s.number({ min: 0.05, max: 0.7 })), attack: s.optional(s.number({ min: 0.05, max: 0.6 })), hold: amount, release: s.optional(s.number({ min: 0.1, max: 1.5 })) }),
  record: s.object({ script: s.optional(s.string({ max: 100000 })), at: s.optional(s.time()), seconds: s.optional(s.number({ min: 1, max: 3600 })) })
}

export interface StudioContext {
  session: string
  client: string
  /** What the agent's seconds and ids are of. */
  project: Project
  token: string
  results: Map<string, AnalysisResult>
  nextId: () => string
  /** Agent access went off, the session ended, or another project opened. */
  stopped: () => boolean
}

/** The fields of `with`, checked; every problem said. */
function fields<K extends StudioJob>(kind: K, raw: unknown): Infer<(typeof SHAPES)[K]> {
  const problems = validate(SHAPES[kind] as unknown as Schema<unknown>, raw ?? {})
  if (problems.length) throw new Error(`job ${kind}, with: ${problems.join('; ')}`)
  return (raw ?? {}) as Infer<(typeof SHAPES)[K]>
}

const alive = (ctx: StudioContext): void => {
  if (ctx.stopped()) throw new Error('cancelled')
}

/** Keeps a one-command result for {"op":"apply"}, and words it. */
function keep(ctx: StudioContext, project: Project, kind: string, head: string, line: string, call: CommandCall): string {
  const r: AnalysisResult = { id: ctx.nextId(), kind, token: ctx.token, project, live: useStore.getState().projectVersion, head, items: [{ line }], apply: () => [call] }
  ctx.results.set(r.id, r)
  return resultText(r, project)
}

export function startStudioJob(kind: StudioJob, raw: unknown, ctx: StudioContext): Job {
  const key = `${kind}:${ctx.session}:${ctx.token}:${JSON.stringify(raw ?? {})}`
  if (kind === 'clean_voice') return cleanVoice(fields(kind, raw), ctx, key)
  if (kind === 'lower_music') return lowerMusic(fields(kind, raw), ctx, key)
  return record(fields(kind, raw), ctx)
}

function cleanVoice(a: { clipId: string; noise?: number; ess?: number }, ctx: StudioContext, key: string): Job {
  const noise = a.noise ?? 0.6
  const ess = a.ess ?? 0.5
  const clip = ctx.project.clips[a.clipId]
  if (!clip) throw new Error(`job clean_voice: there is no clip "${a.clipId}".`)
  if (ctx.project.tracks.find((x) => x.id === clip.trackId)?.locked) throw new Error(`job clean_voice: clip "${a.clipId}" is on a locked track.`)
  if (clip.agentLock) throw new Error(`job clean_voice: the user locked clip "${a.clipId}" against agents.`)
  if (clip.audioExtracted) throw new Error(`job clean_voice: the sound of clip "${a.clipId}" is a clip of its own on an audio track: send that one.`)
  const src = assetById(ctx.project, clip.cleaned?.from ?? clip.assetId)
  if (!src?.hasAudio || (src.kind !== 'audio' && src.kind !== 'video') || clip.freeze !== undefined) throw new Error(`job clean_voice: clip "${a.clipId}" has no sound of its own.`)
  return startJob('clean_voice', async (job) => {
    const file = await cleanRecording(src, { noise, ess }, (k) => {
      alive(ctx)
      job.progress = `${Math.round(k * 100)} %`
    })
    alive(ctx)
    if (!file) throw new Error(`the sound of "${src.name}" could not be read or written`)
    const asset: Asset = { id: uid(), kind: 'audio', name: file.name, path: file.path, url: file.url, size: file.size, duration: src.duration, width: 0, height: 0, hasAudio: true, ...(src.folder ? { folder: src.folder } : {}) }
    // (The new file waits in the media; the clip plays it once applied.)
    const from = useStore.getState().projectVersion
    useStore.getState().addAssets([asset])
    filmCameIn(ctx.client, ctx.session, asset, from, useStore.getState().projectVersion)
    const project = { ...ctx.project, assets: [...ctx.project.assets, asset] }
    return keep(ctx, project, 'clean_voice', `noise ${noise}, ess ${ess}. The original file is kept.`, `clip ${a.clipId} plays "${asset.name}"`, { name: 'studio.cleanVoice', params: { clipId: a.clipId, assetId: asset.id, noise, ess } })
  }, key)
}

function lowerMusic(a: { voice: string; music: string }, ctx: StudioContext, key: string): Job {
  const params = (speech: [number, number][]): object => ({ ...a, speech })
  // (The tracks are refused before the long read, in the command's own words;
  // what only the speech can tell comes after it.)
  const cmd = commandByName('studio.duck')
  const end = Math.max(0.1, ...Object.values(ctx.project.clips).map((c) => c.start + c.duration))
  cmd.check?.(ctx.project, params([[0, end]]))
  return startJob('lower_music', async () => {
    const ranges = speechRanges(await trackSpeechActivity(structuredClone(ctx.project), a.voice))
    alive(ctx)
    if (!ranges.length) return 'No speech was found on that voice track: there is nothing to apply.'
    runCommand(ctx.project, cmd, params(ranges), defaultEnv())
    const total = ranges.reduce((n, [x, y]) => n + y - x, 0)
    return keep(ctx, ctx.project, 'lower_music', `${ranges.length} stretches of speech, ${sec(total)} s.`, `the music under them lowered (${sec(ranges[0][0])} to ${sec(ranges[ranges.length - 1][1])})`, { name: 'studio.duck', params: params(ranges) })
  }, key)
}

function record(a: { script?: string; at?: number; seconds?: number }, ctx: StudioContext): Job {
  if (!api?.voiceover) throw new Error('job record: recording needs the desktop app.')
  if (useTake.getState().phase !== 'idle') throw new Error('job record: a recording is running already.')
  return startJob('record', async (job) => {
    job.progress = 'waiting for the user to say yes'
    const script = a.script?.trim()
    const overwrites = !!script && !!useVoiceover.getState().script.trim() && useVoiceover.getState().script.trim() !== script
    // The microphone opens only after the user's own yes, every time.
    const yes = await confirmDialog({
      title: t('agent.record.title'),
      message: `${t('agent.record.message')}${overwrites ? ` ${t('agent.record.script')}` : ''}`,
      confirm: t('agent.record.yes'),
      cancel: t('agent.record.no'),
      icon: 'mic'
    })
    if (!yes) throw new Error('the user said no to the recording')
    alive(ctx)
    if (script) useVoiceover.getState().putInScript(script, 'replace')
    requestShell('dock:voiceover')
    // (The page is drawn first: leaving it is what ends a take.)
    await new Promise((r) => setTimeout(r, 300))
    alive(ctx)
    if (a.at !== undefined) useStore.getState().setTime(a.at)
    job.progress = 'the user is recording'
    const end = await askedTake(a.seconds)
    if ('error' in end) throw new Error(end.error)
    return `Recorded ${sec(end.seconds)} s: clip ${end.clipId} at ${sec(end.start)} s, on a new audio track of the live project (not in the draft). Call project before the next edit.`
  })
}
