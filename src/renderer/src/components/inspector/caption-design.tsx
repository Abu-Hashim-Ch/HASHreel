// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The settings of the designed subtitles (playback/draw/caption-design.ts):
// the big word, the whole line's entrance, the words not said yet and those
// already said. In the Inspector's Subtitles tab as two sections, and the
// fonts and colours alone under the Captions page's style grid.
import type { CaptionStyle } from '../../types'
import { KEY_WORD_DEFAULT, POPUPS, type KeyWordLook } from '../../subtitles/key-line'
import { Field, Section, Segmented, Select, Toggle, useT } from '../../ui'
import { FontSelect, weightOptions } from './fonts'
import { ColourField } from './parts'
import { UndoSlider } from './sliders'

const PICKS = ['auto', 'last', 'first'] as const
const ENTERS = ['none', 'fade', 'punch', 'shake', 'bounce', 'block', 'blocks'] as const
const ENTER_DEFAULT: NonNullable<CaptionStyle['enter']> = { style: 'none', duration: 0.3, color: '#25d0c2' }
const SAID_DEFAULT: NonNullable<CaptionStyle['said']> = { enabled: true, from: '#ffe08a', to: '#ff7a3d' }

interface Props {
  style: CaptionStyle
  setCaptionStyle: (patch: Partial<CaptionStyle>) => void
}

/** The big word's font and colours. */
function BigWordColours({ look, set }: { look: KeyWordLook; set: (patch: Partial<KeyWordLook>) => void }): JSX.Element {
  const t = useT()
  const g = look.gradient ?? { enabled: false, from: look.color, to: look.color }
  return (
    <>
      <Field label={t('insp.big.font')}>
        <FontSelect value={look.fontFamily} testid="subs.big.font" onChange={(fontFamily) => set({ fontFamily })} />
      </Field>
      <Toggle label={t('insp.big.twoColours')} checked={g.enabled} onChange={(enabled) => set({ gradient: { ...g, enabled } })} />
      {g.enabled ? (
        <>
          <ColourField label={t('insp.big.top')} testid="subs.big.top" value={g.from} onChange={(from) => set({ gradient: { ...g, from } })} />
          <ColourField label={t('insp.big.bottom')} testid="subs.big.bottom" value={g.to} onChange={(to) => set({ gradient: { ...g, to } })} />
        </>
      ) : (
        <ColourField label={t('insp.big.colour')} testid="subs.big.colour" value={look.color} onChange={(color) => set({ color })} />
      )}
      <UndoSlider label={t('insp.big.glow')} value={look.glow} onChange={(glow) => set({ glow })} min={0} max={1} step={0.01} />
      {look.glow > 0 && <ColourField label={t('insp.big.glowColour')} testid="subs.big.glow-colour" value={look.glowColor} onChange={(glowColor) => set({ glowColor })} />}
      {look.underline?.enabled && (
        <ColourField label={t('insp.big.underlineColour')} value={look.underline.color} onChange={(color) => set({ underline: { enabled: true, color } })} />
      )}
    </>
  )
}

const setterOf = ({ style, setCaptionStyle }: Props) => (patch: Partial<KeyWordLook>): void =>
  setCaptionStyle({ keyWord: { ...KEY_WORD_DEFAULT, ...style.keyWord, ...patch } })

/** Under the style grid: the fonts and colours the chosen look uses. */
export function LookQuickEdit({ style, setCaptionStyle }: Props): JSX.Element {
  const t = useT()
  const hl = style.highlight?.enabled ? style.highlight : null
  const marker = style.popup?.enabled && style.popup.style === 'marker'
  const block = style.enter?.style === 'block' || style.enter?.style === 'blocks' ? style.enter : null
  return (
    <div className="cap-look-edit" role="group" aria-label={t('caps.edit')} data-testid="captions.look-edit">
      <div className="cap-look-group">{t('caps.edit')}</div>
      <Field label={t('insp.font')}>
        <FontSelect value={style.fontFamily} testid="captions.edit.font" onChange={(fontFamily) => setCaptionStyle({ fontFamily })} />
      </Field>
      <ColourField label={t('insp.textColour')} testid="captions.edit.colour" value={style.color} onChange={(color) => setCaptionStyle({ color })} />
      {style.outlineWidth > 0 && <ColourField label={t('insp.outline.colour')} value={style.outlineColor} onChange={(outlineColor) => setCaptionStyle({ outlineColor })} />}
      {style.bgOpacity > 0 && <ColourField label={t('insp.bg')} value={style.bgColor} onChange={(bgColor) => setCaptionStyle({ bgColor })} />}
      {hl && !marker && <ColourField label={t('insp.hl.title')} testid="captions.edit.spoken" value={hl.color} onChange={(color) => setCaptionStyle({ highlight: { ...hl, color } })} />}
      {(hl?.box || marker) && (
        <ColourField
          label={t('insp.hl.boxColour')}
          testid="captions.edit.box"
          value={style.highlight?.boxColor ?? (marker ? '#f1ef00' : '#25d0c2')}
          onChange={(boxColor) => setCaptionStyle({ highlight: { enabled: false, color: '#111111', scale: 1, ...style.highlight, boxColor } })}
        />
      )}
      {style.keyWord?.enabled && <BigWordColours look={style.keyWord} set={setterOf({ style, setCaptionStyle })} />}
      {style.said?.enabled && <SaidColours style={style} setCaptionStyle={setCaptionStyle} />}
      {block && <ColourField label={t('insp.line2.blockColour')} value={block.color} onChange={(color) => setCaptionStyle({ enter: { ...block, color } })} />}
      <div className="hint">{t('caps.edit.hint')}</div>
    </div>
  )
}

function SaidColours({ style, setCaptionStyle }: Props): JSX.Element {
  const t = useT()
  const said = style.said ?? SAID_DEFAULT
  return (
    <>
      <ColourField label={t('insp.line2.said.top')} value={said.from} onChange={(from) => setCaptionStyle({ said: { ...said, from } })} />
      <ColourField label={t('insp.line2.said.bottom')} value={said.to} onChange={(to) => setCaptionStyle({ said: { ...said, to } })} />
    </>
  )
}

/** The big word: everything about it. */
export function BigWordSection({ style, setCaptionStyle }: Props): JSX.Element {
  const t = useT()
  const look = { ...KEY_WORD_DEFAULT, ...style.keyWord }
  const on = !!style.keyWord?.enabled
  const set = setterOf({ style, setCaptionStyle })
  return (
    <Section id="Big word" icon="type" title={t('insp.big.title')}>
      <div className="hint">{t('insp.big.hint')}</div>
      <Toggle label={t('insp.enabled')} testid="subs.big.on" checked={on} onChange={(enabled) => set({ enabled })} />
      {on && (
        <>
          <Field label={t('insp.big.pick')}>
            <Segmented value={look.pick} label={t('insp.big.pick')} options={PICKS.map((v) => ({ value: v, label: t(`insp.big.pick.${v}`) }))} onChange={(pick) => set({ pick })} />
          </Field>
          {look.pick !== 'auto' && <UndoSlider label={t('insp.big.count')} value={look.count} onChange={(count) => set({ count: Math.round(count) })} min={1} max={4} step={1} fmt={(v) => v.toFixed(0)} />}
          <Toggle label={t('insp.big.ownLine')} checked={look.ownLine} onChange={(ownLine) => set({ ownLine })} />
          <BigWordColours look={look} set={set} />
          <UndoSlider label={t('insp.big.scale')} testid="subs.big.scale" value={look.scale} onChange={(scale) => set({ scale })} min={0.5} max={4} step={0.01} />
          <Field label={t('insp.weight')}>
            <Select value={String(look.fontWeight)} options={weightOptions()} onChange={(v) => set({ fontWeight: Number(v) })} />
          </Field>
          <Toggle label={t('insp.big.italic')} checked={!!look.italic} onChange={(italic) => set({ italic })} />
          <Toggle label={t('insp.uppercase')} checked={look.uppercase} onChange={(uppercase) => set({ uppercase })} />
          <UndoSlider label={t('insp.letterSpace')} value={look.letterSpacing ?? 0} onChange={(letterSpacing) => set({ letterSpacing })} min={-0.08} max={0.4} step={0.01} />
          <UndoSlider label={t('insp.outline.width')} value={look.outlineWidth} onChange={(outlineWidth) => set({ outlineWidth })} min={0} max={30} step={0.5} fmt={(v) => v.toFixed(1)} />
          {look.outlineWidth > 0 && <ColourField label={t('insp.outline.colour')} value={look.outlineColor} onChange={(outlineColor) => set({ outlineColor })} />}
          <Toggle label={t('insp.big.underline')} checked={!!look.underline?.enabled} onChange={(enabled) => set({ underline: { color: look.underline?.color ?? '#ff3b4e', enabled } })} />
          <Field label={t('insp.big.motion')}>
            <Select
              value={look.motion}
              testid="subs.big.motion"
              options={[{ value: 'same', label: t('insp.big.motion.same') }, ...POPUPS.map((v) => ({ value: v as string, label: t(`insp.popup.style.${v}`) }))]}
              onChange={(v) => set({ motion: v as KeyWordLook['motion'] })}
            />
          </Field>
          {look.motion !== 'same' && <UndoSlider label={t('insp.popup.speed')} value={look.duration} onChange={(duration) => set({ duration })} min={0.05} max={1.5} step={0.01} />}
        </>
      )}
    </Section>
  )
}

/** The whole line: its entrance, and how the words before and after the
 *  spoken one look. */
export function WholeLineSection({ style, setCaptionStyle }: Props): JSX.Element {
  const t = useT()
  const enter = { ...ENTER_DEFAULT, ...style.enter }
  return (
    <Section id="Whole line" icon="captions" title={t('insp.line2.title')}>
      <Field label={t('insp.line2.enter')}>
        <Select value={enter.style} testid="subs.line.enter" options={ENTERS.map((v) => ({ value: v, label: t(`insp.line2.enter.${v}`) }))} onChange={(v) => setCaptionStyle({ enter: { ...enter, style: v as (typeof ENTERS)[number] } })} />
      </Field>
      {enter.style !== 'none' && <UndoSlider label={t('insp.popup.speed')} value={enter.duration} onChange={(duration) => setCaptionStyle({ enter: { ...enter, duration } })} min={0.1} max={1.2} step={0.01} />}
      {(enter.style === 'block' || enter.style === 'blocks') && <ColourField label={t('insp.line2.blockColour')} value={enter.color} onChange={(color) => setCaptionStyle({ enter: { ...enter, color } })} />}
      <Toggle label={t('insp.line2.oneWord')} checked={!!style.oneWord} onChange={(oneWord) => setCaptionStyle({ oneWord })} />
      <Toggle label={t('insp.line2.unsaid')} checked={!!style.unsaid?.enabled} onChange={(enabled) => setCaptionStyle({ unsaid: { opacity: style.unsaid?.opacity ?? 0.28, enabled } })} />
      {style.unsaid?.enabled && <UndoSlider label={t('insp.line2.unsaid.opacity')} value={style.unsaid.opacity} onChange={(opacity) => setCaptionStyle({ unsaid: { enabled: true, opacity } })} min={0} max={0.8} step={0.01} />}
      <Toggle label={t('insp.line2.said')} checked={!!style.said?.enabled} onChange={(enabled) => setCaptionStyle({ said: { ...SAID_DEFAULT, ...style.said, enabled } })} />
      {style.said?.enabled && <SaidColours style={style} setCaptionStyle={setCaptionStyle} />}
    </Section>
  )
}
