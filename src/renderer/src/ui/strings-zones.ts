// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 SnippStudio contributors
// The words of the platforms' safe zones (components/preview/SafeZonePicker.tsx).
// English and Turkish; spread into STRINGS by ui/strings.ts.
export const STRINGS_ZONES = {
  'zone.title': { en: 'Platform safe zones', tr: 'Platform güvenli bölgeleri' },
  'zone.title.shape': { en: 'Platform safe zones · {shape}', tr: 'Platform güvenli bölgeleri · {shape}' },
  'zone.none': { en: 'No overlay is made for this frame shape. They exist for 9:16, 4:5, 1:1, 16:9, 1.91:1 and 4:3.', tr: 'Bu kare biçimi için hazır bölge yok. 9:16, 4:5, 1:1, 16:9, 1.91:1 ve 4:3 için var.' },
  'zone.off': { en: 'Off', tr: 'Kapalı' },
  'zone.strength': { en: 'Strength', tr: 'Güç' },
  'zone.legend': { en: 'Red: app buttons or cropping can cover it. Orange: spare room, content may go there. Never exported.', tr: 'Kırmızı: uygulama düğmeleri ya da kırpma örtebilir. Turuncu: pay, içerik gelebilir. Dışa aktarılmaz.' },
  'zone.p.universal': { en: 'All platforms', tr: 'Tüm platformlar' },
  'zone.p.instagram': { en: 'Instagram', tr: 'Instagram' },
  'zone.p.facebook': { en: 'Facebook', tr: 'Facebook' },
  'zone.p.tiktok': { en: 'TikTok', tr: 'TikTok' },
  'zone.p.youtube': { en: 'YouTube', tr: 'YouTube' },
  'zone.p.snapchat': { en: 'Snapchat', tr: 'Snapchat' },
  'zone.p.linkedin': { en: 'LinkedIn', tr: 'LinkedIn' },
  'zone.p.x': { en: 'X', tr: 'X' },
  'zone.p.reddit': { en: 'Reddit', tr: 'Reddit' },
  'zone.k.feed': { en: 'Feed', tr: 'Akış' },
  'zone.k.reels': { en: 'Reels', tr: 'Reels' },
  'zone.k.story': { en: 'Story', tr: 'Hikâye' },
  'zone.k.all': { en: 'Reels + Story + Feed', tr: 'Reels + Hikâye + Akış' },
  'zone.k.shorts': { en: 'Shorts', tr: 'Shorts' },
  'zone.k.inFeed': { en: 'In-feed', tr: 'Akış içi' },
  'zone.k.inFeedRtl': { en: 'In-feed, right-to-left', tr: 'Akış içi, sağdan sola' },
  'zone.k.anchor': { en: 'With anchor', tr: 'Bağlantılı' },
  'zone.k.anchorRtl': { en: 'With anchor, right-to-left', tr: 'Bağlantılı, sağdan sola' },
  'zone.k.topView': { en: 'TopView', tr: 'TopView' },
  'zone.k.video': { en: 'Video', tr: 'Video' },
  'zone.k.image': { en: 'Image', tr: 'Görsel' }
} satisfies Record<string, { en: string; tr: string }>
