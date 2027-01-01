// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The settings of the designed subtitles (playback/draw/caption-design.ts):
// the big word, the whole line's entrance, the words not said yet and those
// already said. In the Inspector's Subtitles tab as two sections, and the
// fonts and colours alone under the Captions page's style grid.
import type { CaptionStyle } from '../../types'
import { BOX_DEFAULT, CARD_DECOS, CARD_DEFAULT, KEY_WORD_DEFAULT, POPUPS, STRIPS_DEFAULT, TAIL_DEFAULT, type KeyWordLook } from '../../subtitles/key-line'
import { Button, Field, Section, Segmented, Select, TextField, Toggle, useT } from '../../ui'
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

/** Several colours across the big word. */
function PaletteFields({ look, set }: { look: KeyWordLook; set: (patch: Partial<KeyWordLook>) => void }): JSX.Element {
  const t = useT()
  const p = look.palette!
  const put = (colors: string[]): void => set({ palette: { ...p, colors } })
  return (
    <>
      {p.colors.map((c, i) => (
        <ColourField key={i} label={t('insp.big.paletteN', { n: i + 1 })} testid={`subs.big.palette.${i}`} value={c} onChange={(v) => put(p.colors.map((o, j) => (j === i ? v : o)))} />
      ))}
      <Toggle label={t('insp.big.paletteSmooth')} checked={p.smooth} onChange={(smooth) => set({ palette: { ...p, smooth } })} />
      <div className="insp-colour-row">
        {p.colors.length < 8 && <Button size="sm" onClick={() => put([...p.colors, p.colors[p.colors.length - 1] ?? '#ffffff'])}>{t('insp.big.paletteAdd')}</Button>}
        {p.colors.length > 2 && <Button size="sm" variant="ghost" onClick={() => put(p.colors.slice(0, -1))}>{t('insp.big.paletteLess')}</Button>}
      </div>
    </>
  )
}

/** The box's colour; a glow that is the box's own goes with it. */
const boxColour = (look: KeyWordLook, color: string): Partial<KeyWordLook> => ({
  box: { ...BOX_DEFAULT, ...look.box, color },
  ...(look.glowColor === look.box?.color ? { glowColor: color } : {})
})

/** The big word's font and colours. */
function BigWordColours({ look, set }: { look: KeyWordLook; set: (patch: Partial<KeyWordLook>) => void }): JSX.Element {
  const t = useT()
  const g = look.gradient ?? { enabled: false, from: look.color, to: look.color }
  return (
    <>
      <Field label={t('insp.big.font')}>
        <FontSelect value={look.fontFamily} testid="subs.big.font" onChange={(fontFamily) => set({ fontFamily })} />
      </Field>
      <Toggle label={t('insp.big.palette')} testid="subs.big.palette" checked={!!look.palette?.enabled} onChange={(enabled) => set({ palette: { smooth: true, colors: [g.from, g.to], ...look.palette, enabled } })} />
      {look.palette?.enabled ? <PaletteFields look={look} set={set} /> : <>
      <Toggle label={t('insp.big.twoColours')} checked={g.enabled} onChange={(enabled) => set({ gradient: { ...g, enabled } })} />
      {g.enabled ? (
        <>
          <ColourField label={t('insp.big.top')} testid="subs.big.top" value={g.from} onChange={(from) => set({ gradient: { ...g, from } })} />
          <ColourField label={t('insp.big.bottom')} testid="subs.big.bottom" value={g.to} onChange={(to) => set({ gradient: { ...g, to } })} />
        </>
      ) : (
        <ColourField label={t('insp.big.colour')} testid="subs.big.colour" value={look.color} onChange={(color) => set({ color })} />
      )}
      </>}
      {look.box?.enabled && look.box.opacity > 0 && <ColourField label={t('insp.big.boxColour')} testid="subs.big.box-colour" value={look.box.color} onChange={(c) => set(boxColour(look, c))} />}
      {look.box?.enabled && look.box.borderWidth > 0 && <ColourField label={t('insp.big.boxBorderColour')} value={look.box.borderColor} onChange={(borderColor) => set({ box: { ...look.box!, borderColor } })} />}
      {look.depth?.enabled && <ColourField label={t('insp.big.depthColour')} testid="subs.big.depth-colour" value={look.depth.color} onChange={(color) => set({ depth: { ...look.depth!, color } })} />}
      {look.rules?.enabled && <ColourField label={t('insp.big.rulesColour')} value={look.rules.color} onChange={(color) => set({ rules: { enabled: true, color } })} />}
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
      <ExtraColours style={style} setCaptionStyle={setCaptionStyle} />
      <div className="hint">{t('caps.edit.hint')}</div>
    </div>
  )
}

/** The colours (and the words) of the card and the other extras that are on. */
function ExtraColours({ style, setCaptionStyle }: Props): JSX.Element {
  const t = useT()
  const { card, tail, strips, caret } = style
  return (
    <>
      {tail?.enabled && (
        <>
          <Field label={t('insp.extra.tailFont')}>
            <FontSelect value={tail.fontFamily} onChange={(fontFamily) => setCaptionStyle({ tail: { ...tail, fontFamily } })} />
          </Field>
          <ColourField label={t('insp.extra.tailColour')} testid="subs.tail.colour" value={tail.color} onChange={(color) => setCaptionStyle({ tail: { ...tail, color } })} />
        </>
      )}
      {card?.enabled && card.opacity > 0 && <ColourField label={t('insp.extra.cardColour')} testid="subs.card.colour" value={card.color} onChange={(color) => setCaptionStyle({ card: { ...card, color } })} />}
      {card?.enabled && card.borderWidth > 0 && <ColourField label={t('insp.extra.borderColour')} value={card.borderColor} onChange={(borderColor) => setCaptionStyle({ card: { ...card, borderColor } })} />}
      {card?.enabled && card.deco !== 'none' && card.deco !== 'chat' && <ColourField label={t('insp.extra.accent')} testid="subs.card.accent" value={card.accent} onChange={(accent) => setCaptionStyle({ card: { ...card, accent } })} />}
      {card?.enabled && ['chip', 'message', 'chat', 'handles', 'code', 'paper'].includes(card.deco) && (
        <Field label={t('insp.extra.label')}>
          <TextField value={card.label} testid="subs.card.label" onChange={(label) => setCaptionStyle({ card: { ...card, label } })} />
        </Field>
      )}
      {strips?.enabled && <ColourField label={t('insp.extra.stripColour')} testid="subs.strips.colour" value={strips.color} onChange={(color) => setCaptionStyle({ strips: { ...strips, color, other: strips.other === strips.color ? color : strips.other } })} />}
      {strips?.enabled && strips.kind !== 'line' && <ColourField label={t('insp.extra.stripOther')} value={strips.other} onChange={(other) => setCaptionStyle({ strips: { ...strips, other } })} />}
      {caret?.enabled && <ColourField label={t('insp.extra.caretColour')} value={caret.color} onChange={(color) => setCaptionStyle({ caret: { ...caret, color } })} />}
    </>
  )
}

/** The card, the strips, the cursor and the rest: everything about them. */
export function ExtrasSection({ style, setCaptionStyle }: Props): JSX.Element {
  const t = useT()
  const card = { ...CARD_DEFAULT, ...style.card, enabled: !!style.card?.enabled }
  const setCard = (patch: Partial<typeof card>): void => setCaptionStyle({ card: { ...card, ...patch } })
  const strips = { ...STRIPS_DEFAULT, ...style.strips, enabled: !!style.strips?.enabled }
  const caret: NonNullable<CaptionStyle['caret']> = { shape: 'line', color: '#ffffff', ...style.caret, enabled: !!style.caret?.enabled }
  return (
    <Section id="Card and extras" icon="captions" title={t('insp.extra.title')}>
      <Toggle label={t('insp.extra.card')} testid="subs.card.on" checked={card.enabled} onChange={(enabled) => setCard({ enabled })} />
      {card.enabled && (
        <>
          <Field label={t('insp.extra.deco')}>
            <Select value={card.deco} testid="subs.card.deco" options={CARD_DECOS.map((v) => ({ value: v as string, label: t(`insp.extra.deco.${v}`) }))} onChange={(v) => setCard({ deco: v as typeof card.deco })} />
          </Field>
          <Field label={t('insp.extra.align')}>
            <Segmented value={card.align} label={t('insp.extra.align')} options={(['left', 'center'] as const).map((v) => ({ value: v, label: t(`insp.extra.align.${v}`) }))} onChange={(align) => setCard({ align })} />
          </Field>
          <UndoSlider label={t('insp.extra.cardOpacity')} value={card.opacity} onChange={(opacity) => setCard({ opacity })} min={0} max={1} step={0.01} />
          <UndoSlider label={t('insp.extra.radius')} value={card.radius} onChange={(radius) => setCard({ radius })} min={0} max={1.2} step={0.01} />
          <UndoSlider label={t('insp.extra.padX')} value={card.padX} onChange={(padX) => setCard({ padX })} min={0} max={2} step={0.01} />
          <UndoSlider label={t('insp.extra.padY')} value={card.padY} onChange={(padY) => setCard({ padY })} min={0} max={2} step={0.01} />
          <UndoSlider label={t('insp.extra.border')} value={card.borderWidth} onChange={(borderWidth) => setCard({ borderWidth })} min={0} max={0.2} step={0.005} />
          <UndoSlider label={t('insp.big.tilt')} value={card.tilt} onChange={(tilt) => setCard({ tilt })} min={-15} max={15} step={0.5} fmt={(v) => v.toFixed(1)} />
        </>
      )}
      <Toggle label={t('insp.extra.strips')} testid="subs.strips.on" checked={strips.enabled} onChange={(enabled) => setCaptionStyle({ strips: { ...strips, enabled } })} />
      {strips.enabled && (
        <>
          <Field label={t('insp.extra.strips.kind')}>
            <Select value={strips.kind} options={(['words', 'line', 'flap'] as const).map((v) => ({ value: v as string, label: t(`insp.extra.strips.${v}`) }))} onChange={(v) => setCaptionStyle({ strips: { ...strips, kind: v as typeof strips.kind } })} />
          </Field>
          {strips.kind !== 'line' && <UndoSlider label={t('insp.big.tilt')} value={strips.tilt} onChange={(tilt) => setCaptionStyle({ strips: { ...strips, tilt } })} min={0} max={12} step={0.5} fmt={(v) => v.toFixed(1)} />}
        </>
      )}
      <Toggle label={t('insp.extra.caret')} testid="subs.caret.on" checked={caret.enabled} onChange={(enabled) => setCaptionStyle({ caret: { ...caret, enabled } })} />
      {caret.enabled && (
        <Field label={t('insp.extra.caret.shape')}>
          <Select value={caret.shape} options={(['line', 'block', 'under', 'dot'] as const).map((v) => ({ value: v as string, label: t(`insp.extra.caret.${v}`) }))} onChange={(v) => setCaptionStyle({ caret: { ...caret, shape: v as typeof caret.shape } })} />
        </Field>
      )}
      <Field label={t('insp.extra.stack')}>
        <Segmented value={style.stack ?? 'none'} label={t('insp.extra.stack')} options={(['none', 'tower', 'steps'] as const).map((v) => ({ value: v, label: t(`insp.extra.stack.${v}`) }))} onChange={(stack) => setCaptionStyle({ stack })} />
      </Field>
      <Toggle label={t('insp.extra.tail')} testid="subs.tail.on" checked={!!style.tail?.enabled} onChange={(enabled) => setCaptionStyle({ tail: { ...TAIL_DEFAULT, ...style.tail, enabled } })} />
      <Toggle label={t('insp.extra.confetti')} testid="subs.confetti.on" checked={!!style.confetti?.enabled} onChange={(enabled) => setCaptionStyle({ confetti: { colors: ['#ff3fa8', '#ffe12e', '#35e0a0', '#4cc3ff'], ...style.confetti, enabled } })} />
      <ExtraColours style={style} setCaptionStyle={setCaptionStyle} />
    </Section>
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
          <UndoSlider label={t('insp.big.tilt')} testid="subs.big.tilt" value={look.tilt ?? 0} onChange={(tilt) => set({ tilt })} min={-15} max={15} step={0.5} fmt={(v) => v.toFixed(1)} />
          <Toggle label={t('insp.big.box')} testid="subs.big.box" checked={!!look.box?.enabled} onChange={(enabled) => set({ box: { ...BOX_DEFAULT, ...look.box, enabled } })} />
          {look.box?.enabled && (
            <>
              <UndoSlider label={t('insp.big.boxOpacity')} value={look.box.opacity} onChange={(opacity) => set({ box: { ...look.box!, opacity } })} min={0} max={1} step={0.01} />
              <UndoSlider label={t('insp.big.boxRadius')} value={look.box.radius} onChange={(radius) => set({ box: { ...look.box!, radius } })} min={0} max={0.8} step={0.01} />
              <UndoSlider label={t('insp.big.boxRoom')} value={look.box.padX} onChange={(padX) => set({ box: { ...look.box!, padX } })} min={0} max={0.8} step={0.01} />
              <UndoSlider label={t('insp.big.boxBorder')} value={look.box.borderWidth} onChange={(borderWidth) => set({ box: { ...look.box!, borderWidth } })} min={0} max={0.2} step={0.005} />
            </>
          )}
          <Toggle label={t('insp.big.depth')} testid="subs.big.depth" checked={!!look.depth?.enabled} onChange={(enabled) => set({ depth: { color: '#2f7bff', size: 0.09, ...look.depth, enabled } })} />
          {look.depth?.enabled && <UndoSlider label={t('insp.big.depthSize')} value={look.depth.size} onChange={(size) => set({ depth: { ...look.depth!, size } })} min={0.02} max={0.3} step={0.01} />}
          <Toggle label={t('insp.big.hollow')} testid="subs.big.hollow" checked={!!look.hollow} onChange={(hollow) => set({ hollow })} />
          <Toggle label={t('insp.big.rules')} checked={!!look.rules?.enabled} onChange={(enabled) => set({ rules: { color: '#ffffff', ...look.rules, enabled } })} />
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
