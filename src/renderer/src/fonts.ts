// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
import anton from './assets/fonts/Anton-Regular.ttf'
import archivoBlack from './assets/fonts/ArchivoBlack-Regular.ttf'
import archivoExpanded from './assets/fonts/ArchivoExpanded-Black.ttf'
import bangers from './assets/fonts/Bangers-Regular.ttf'
import bebasNeue from './assets/fonts/BebasNeue-Regular.ttf'
import instrumentSerifItalic from './assets/fonts/InstrumentSerif-Italic.ttf'
import instrumentSerif from './assets/fonts/InstrumentSerif-Regular.ttf'
import inter from './assets/fonts/Inter-Variable.ttf'
import luckiestGuy from './assets/fonts/LuckiestGuy-Regular.ttf'
import merriweather from './assets/fonts/Merriweather-Variable.ttf'
import montserrat from './assets/fonts/Montserrat-Variable.ttf'
import oswald from './assets/fonts/Oswald-Variable.ttf'
import pacifico from './assets/fonts/Pacifico-Regular.ttf'
import permanentMarker from './assets/fonts/PermanentMarker-Regular.ttf'
import playfairItalic from './assets/fonts/PlayfairDisplay-Italic-Variable.ttf'
import playfair from './assets/fonts/PlayfairDisplay-Variable.ttf'
import poppinsExtraBold from './assets/fonts/Poppins-ExtraBold.ttf'
import poppinsSemiBold from './assets/fonts/Poppins-SemiBold.ttf'
import rockSalt from './assets/fonts/RockSalt-Regular.ttf'
import abrilFatface from './assets/fonts/AbrilFatface-Regular.ttf'
import alfaSlab from './assets/fonts/AlfaSlabOne-Regular.ttf'
import baloo from './assets/fonts/Baloo2-Variable.ttf'
import cabinSketch from './assets/fonts/CabinSketch-Bold.ttf'
import caveat from './assets/fonts/Caveat-Variable.ttf'
import cinzel from './assets/fonts/Cinzel-Variable.ttf'
import cormorant from './assets/fonts/CormorantGaramond-Italic-Variable.ttf'
import courierPrime from './assets/fonts/CourierPrime-Bold.ttf'
import greatVibes from './assets/fonts/GreatVibes-Regular.ttf'
import kaushan from './assets/fonts/KaushanScript-Regular.ttf'
import leagueSpartan from './assets/fonts/LeagueSpartan-Variable.ttf'
import michroma from './assets/fonts/Michroma-Regular.ttf'
import patrickHand from './assets/fonts/PatrickHand-Regular.ttf'
import jetBrains from './ui/fonts/JetBrainsMono-latin.woff2'
import pixelify from './assets/fonts/PixelifySans-Variable.ttf'
import poiret from './assets/fonts/PoiretOne-Regular.ttf'
import righteous from './assets/fonts/Righteous-Regular.ttf'
import wetPaint from './assets/fonts/RubikWetPaint-Regular.ttf'
import specialElite from './assets/fonts/SpecialElite-Regular.ttf'
import tiltNeon from './assets/fonts/TiltNeon-Variable.ttf'
// Snipp's own heavy display face, drawn in code (scripts/make-display-font.py).
import snippDisplay from './assets/fonts/SnippDisplay.ttf'
import { fontChoices, fontInstalledBy, uiPlatform, windowMeasure, type FontChoice } from './os-platform'

/**
 * Bundled open-source fonts (SIL OFL / Apache-2.0). They must be registered
 * via the FontFace API — canvas text does not trigger lazy @font-face
 * loading on its own.
 */
/**
 * The variable ones. A FontFace registered without a weight descriptor
 * defaults to 400, which pins a variable font to a single instance — so
 * asking canvas for 900 got exactly the same glyphs as 400 and the Weight
 * control appeared to do nothing at all. Declaring the axis range is what
 * makes the other weights exist.
 */
const VARIABLE = new Set(['Inter', 'Merriweather', 'Montserrat', 'Oswald', 'Playfair Display', 'JetBrains Mono', 'Baloo 2', 'Caveat', 'Cinzel', 'Cormorant Garamond', 'League Spartan', 'Pixelify Sans'])

const BUNDLED: [string, string][] = [
  ['Snipp Display', snippDisplay],
  ['Anton', anton],
  ['Archivo Black', archivoBlack],
  ['Archivo Expanded', archivoExpanded],
  ['Bangers', bangers],
  ['Bebas Neue', bebasNeue],
  ['Instrument Serif', instrumentSerif],
  ['Inter', inter],
  ['Merriweather', merriweather],
  ['Montserrat', montserrat],
  ['Oswald', oswald],
  ['Pacifico', pacifico],
  ['Playfair Display', playfair],
  ['Poppins', poppinsExtraBold],
  ['Luckiest Guy', luckiestGuy],
  ['Permanent Marker', permanentMarker],
  ['Rock Salt', rockSalt],
  ['Abril Fatface', abrilFatface],
  ['Alfa Slab One', alfaSlab],
  ['Baloo 2', baloo],
  ['Cabin Sketch', cabinSketch],
  ['Caveat', caveat],
  ['Cinzel', cinzel],
  ['Cormorant Garamond', cormorant],
  ['Courier Prime', courierPrime],
  ['Great Vibes', greatVibes],
  ['JetBrains Mono', jetBrains],
  ['Kaushan Script', kaushan],
  ['League Spartan', leagueSpartan],
  ['Michroma', michroma],
  ['Patrick Hand', patrickHand],
  ['Pixelify Sans', pixelify],
  ['Poiret One', poiret],
  ['Righteous', righteous],
  ['Rubik Wet Paint', wetPaint],
  ['Special Elite', specialElite],
  ['Tilt Neon', tiltNeon]
]

/** The further faces of a family above: its true italic, its other weight. */
const MORE_FACES: [string, string, FontFaceDescriptors][] = [
  ['Instrument Serif', instrumentSerifItalic, { style: 'italic' }],
  ['Playfair Display', playfairItalic, { style: 'italic', weight: '400 900' }],
  ['Poppins', poppinsSemiBold, { weight: '100 699' }]
]
/** The weights a face of BUNDLED stands for when its family has another. */
const FACE_WEIGHT: Record<string, string> = { Poppins: '700 900', 'Playfair Display': '400 900' }

/**
 * The handwritten pair, grouped under a heading of their own.
 *
 * The names have to be SHORT, because a closed select draws the chosen option
 * in that option's own face — and "Handwritten (marker)" set in a marker font
 * measures 130px against the 128px the box has. Measured, not guessed. The
 * group heading carries the word "handwritten" instead, in the interface font,
 * where it costs nothing.
 */
export const HANDWRITTEN_FONTS = ['Permanent Marker', 'Rock Salt']

export const FONT_LABELS: Record<string, string> = {
  'Snipp Display': 'Snipp Display',
  'Permanent Marker': 'Marker',
  'Rock Salt': 'Pen'
}

/** Subtitle font choices: bundled open-source fonts first, then system fonts. */
export const FONT_FAMILIES: string[] = [
  ...BUNDLED.map(([name]) => name),
  'Segoe UI Black',
  'Arial Black',
  'Impact',
  'Franklin Gothic Medium',
  'Bahnschrift',
  'Candara',
  'Verdana',
  'Tahoma',
  'Trebuchet MS',
  'Georgia',
  'Comic Sans MS',
  'Arial'
]

/** The faces that are always there: bundled, or imported into this window. */
function alwaysHere(): Set<string> {
  return new Set([...BUNDLED.map(([name]) => name), ...imported])
}

/** What a font picker lists (phase 10a.6, F1). Windows: FONT_FAMILIES as it
 *  is. Elsewhere the system faces this computer lacks are left out, and the
 *  chosen one, if it lacks it, stays marked. */
export function fontPickerChoices(current?: string): FontChoice[] {
  const m = uiPlatform() === 'win32' ? null : windowMeasure()
  return fontChoices(FONT_FAMILIES, alwaysHere(), uiPlatform(), m ? (f) => fontInstalledBy(m, f) : null, current)
}

/** Is `family` a face this computer cannot draw (the export check, phase
 *  10a.6, F1)? Never on Windows (as before phase 10), never for a bundled or
 *  imported face, never when it cannot be measured. */
export function fontMissingHere(family: string): boolean {
  if (uiPlatform() === 'win32' || alwaysHere().has(family)) return false
  const m = windowMeasure()
  return !!m && !fontInstalledBy(m, family)
}

// ---------------------------------------------------------------------------
// User-imported fonts: stored in IndexedDB so they survive restarts, loaded
// via FontFace at startup and appended to FONT_FAMILIES.
// ---------------------------------------------------------------------------
const FONT_DB = 'autocut-fonts'
const FONT_STORE = 'fonts'

/** The faces imported into this window (its profile's IndexedDB). A render
 *  process of the parallel export has a profile of its own, without them. */
const imported = new Set<string>()

/** How many families were imported into this window. */
export function importedFontCount(): number {
  return imported.size
}

function openFontDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(FONT_DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(FONT_STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function registerFace(family: string, data: ArrayBuffer): Promise<void> {
  // An imported file may be variable too, and there is no way to know from
  // here — claiming the full range costs nothing for a static face, which
  // simply ignores it.
  const face = new FontFace(family, data, { weight: '100 900' })
  await face.load()
  document.fonts.add(face)
  imported.add(family)
  if (!FONT_FAMILIES.includes(family)) FONT_FAMILIES.push(family)
}

/** Imports a user .ttf/.otf file: registers it now and persists it. */
export async function addCustomFont(file: File): Promise<string> {
  const family = file.name.replace(/\.(ttf|otf|woff2?|TTF|OTF)$/i, '').replace(/[-_]/g, ' ').trim() || 'Custom font'
  const data = await file.arrayBuffer()
  await registerFace(family, data) // throws on an invalid font file
  const db = await openFontDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(FONT_STORE, 'readwrite').objectStore(FONT_STORE).put(data, family)
    tx.onsuccess = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  window.dispatchEvent(new Event('fonts-changed'))
  return family
}

async function loadCustomFonts(): Promise<void> {
  try {
    const db = await openFontDb()
    /**
     * Wait on the TRANSACTION, not on one request from inside another's
     * handler.
     *
     * getAllKeys() is issued first, so its success event fires first — and the
     * old code only assigned keys.onsuccess from inside vals.onsuccess, by
     * which time the keys request had already finished and its handler could
     * never run. The promise never settled. Nothing awaited it, so for a long
     * time that cost nothing; the moment the exporter started waiting for the
     * fonts, every export hung at "Preparing…" forever.
     */
    const entries = await new Promise<[IDBValidKey[], ArrayBuffer[]]>((resolve, reject) => {
      const tx = db.transaction(FONT_STORE, 'readonly')
      const store = tx.objectStore(FONT_STORE)
      const keys = store.getAllKeys()
      const vals = store.getAll()
      tx.oncomplete = () => resolve([keys.result, vals.result as ArrayBuffer[]])
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    const [keys, vals] = entries
    for (let i = 0; i < keys.length; i++) {
      try {
        await registerFace(String(keys[i]), vals[i])
      } catch {
        /* skip broken font */
      }
    }
    if (keys.length > 0) window.dispatchEvent(new Event('fonts-changed'))
  } catch {
    /* no custom fonts */
  }
}

let loaded: Promise<void> | null = null

export function loadBundledFonts(): Promise<void> {
  if (!loaded) {
    loaded = Promise.all(
      [...BUNDLED.map(([family, url]) => [family, url, VARIABLE.has(family) || FACE_WEIGHT[family] ? { weight: FACE_WEIGHT[family] ?? '100 900' } : {}] as const), ...MORE_FACES].map(async ([family, url, as]) => {
        try {
          const face = new FontFace(family, `url(${url})`, as)
          await face.load()
          document.fonts.add(face)
        } catch (err) {
          console.error(`Could not load bundled font ${family}:`, err)
        }
      })
    )
      .then(() => loadCustomFonts())
      // The terminal template draws in the bundled JetBrains Mono outside
      // Windows (os-platform.ts terminalMonoStack): canvas text does not load
      // a CSS face by itself, so load it here (phase 10a.6, F3).
      .then(() => (uiPlatform() === 'win32' ? undefined : document.fonts.load('500 16px "JetBrains Mono"').catch(() => undefined)))
      .then(() => undefined)
  }
  return loaded
}
