// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The ready jobs by name, on the Agent tab: the same jobs as the command
// box's icons (that box is folded until it is opened). No agent is needed.
import { useState } from 'react'
import { READY, type ReadyId } from '../../agent/command'
import { Button, Tooltip, useT } from '../../ui'
import { READY_ICON, READY_KEY, doReady } from './CommandBox'

export function ReadyJobs({ onTranscribe }: { onTranscribe: () => void }): JSX.Element {
  const t = useT()
  const [busy, setBusy] = useState<ReadyId | null>(null)
  const run = async (id: ReadyId): Promise<void> => {
    setBusy(id)
    try {
      await doReady(id, onTranscribe)
    } finally {
      setBusy(null)
    }
  }
  return (
    <section className="agent-card" data-testid="agent.jobs">
      <div className="agent-card-title">{t('agent.jobs.title')}</div>
      <div className="agent-line">{t('agent.jobs.note')}</div>
      <div className="agent-jobs">
        {READY.map((id) => {
          const button = (
            <Button key={id} size="sm" variant="secondary" icon={busy === id ? 'loader-circle' : READY_ICON[id]} disabled={busy !== null} onClick={() => void run(id)} testid={`agent.jobs.${id}`}>
              {t(READY_KEY[id])}
            </Button>
          )
          return id === 'broll' || id === 'brollFull' ? <Tooltip key={id} content={t('agent.ready.broll.hint')}>{button}</Tooltip> : button
        })}
      </div>
    </section>
  )
}
