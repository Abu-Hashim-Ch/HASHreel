// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The platforms' safe zones in the preview's View menu: only the ones made for
// the frame's shape, by platform. Picking one leaves the menu open, so they
// can be compared.
import { useStore } from '../../state/store'
import { Button, Slider, useT } from '../../ui'
import { usePreviewUi } from './pv-ui'
import { pickZone, projectShape, zoneShown, zonesFor, type SafeZone, type ZoneShape } from './safe-zones'

/** The shape of what is put out: the frame's, or the Shorts window's. */
export function useZoneShape(): ZoneShape | null {
  return useStore((s) => projectShape(s.project))
}

export function SafeZonePicker(): JSX.Element {
  const t = useT()
  const shape = useZoneShape()
  const choice = usePreviewUi((s) => s.zone)
  const strength = usePreviewUi((s) => s.zoneStrength)
  const { setZone, setZoneStrength } = usePreviewUi.getState()
  if (!shape) {
    return (
      <div className="pv-zones">
        <div className="pv-pop-title">{t('zone.title')}</div>
        <div className="pv-pop-hint" data-testid="zone.none">{t('zone.none')}</div>
      </div>
    )
  }
  const shown = zoneShown(choice, shape)
  const groups = new Map<string, SafeZone[]>()
  for (const z of zonesFor(shape)) groups.set(z.platform, [...(groups.get(z.platform) ?? []), z])
  return (
    <div className="pv-zones">
      <div className="pv-pop-title" data-testid="zone.shape">{t('zone.title.shape', { shape })}</div>
      <div className="pv-zone-list">
        <Button size="sm" variant="ghost" testid="zone.off" pressed={!shown} onClick={() => setZone(pickZone(choice, null))}>{t('zone.off')}</Button>
        {[...groups.values()].map((list) => (
          <div key={list[0].platform} className="pv-zone-row" role="group" aria-label={t(`zone.p.${list[0].platform}`)}>
            <span className="pv-zone-name">{t(`zone.p.${list[0].platform}`)}</span>
            <span className="pv-zone-kinds">
              {list.map((z) => (
                <Button key={z.id} size="sm" variant="ghost" testid={`zone.${z.id}`} pressed={shown?.id === z.id} onClick={() => setZone(pickZone(choice, z))}>{t(`zone.k.${z.kind}`)}</Button>
              ))}
            </span>
          </div>
        ))}
      </div>
      {shown && <Slider label={t('zone.strength')} testid="zone.strength" value={strength} min={0.1} max={1} step={0.01} scale={100} unit="%" decimals={0} onChange={setZoneStrength} />}
      <div className="pv-pop-hint">{t('zone.legend')}</div>
    </div>
  )
}
