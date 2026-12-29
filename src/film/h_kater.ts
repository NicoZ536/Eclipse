/** Drehbuch `h_kater`: erste Rückkehr in die Zuflucht im zweiten Kapitel. Ohne Worte: Kuschel holt sich eine Wurst, Gizmo sitzt auf Ysoldes Buch, und Corvin deckt am Ende beide zu. */
import type { CamPath } from './camera';
import { cutList } from './cuts';
import type { Script } from './script';

/** Längen: Weg zur Theke, die Wurst, das Buch, geteilt wird, zugedeckt */ const D = [3.4, 8.8, 7.6, 4.6, 9.6] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[4]! + D[4];
export const SCRIPT: Script = {
  id: 'h_kater', cuts: cutList(D.map((d, i) => [`h_kater_${i + 1}`, i + 1, 'h_kater', d])), dur: DUR, hold: DUR - 1.9, handover: DUR - 0.5, bars: 0.4, soft: 1.1, voice: [], captions: [],
  cues: [
    /* Kuschel setzt sich vor die Theke und fragt */ { at: 2.7, snd: 'cat_meow_kuschel', gain: 0.4 },
    { at: AT[1]! + 0.5, snd: 'ui_coin_pay', gain: 0.2 }, { at: AT[1]! + 3.1, snd: 'ui_coin_pay', gain: 0.2 }, { at: AT[1]! + 2.5, snd: 'ge_tap', gain: 0.22, rate: 1.2 }, { at: AT[1]! + 5.95, snd: 'ge_tap', gain: 0.35, rate: 0.9 }, { at: AT[1]! + 6.38, snd: 'ge_tap', gain: 0.4, rate: 0.85 },
    /* die Feder kratzt */ ...[0.1, 0.38, 0.7, 0.98, 1.34].map((t, i) => ({ at: AT[2]! + t, snd: 'ui_dialog_next', gain: 0.2, rate: 0.9 + (i % 3) * 0.12 })), { at: AT[3]! + 2.5, snd: 'mt_cloth', gain: 0.22, rate: 1.3 },
    { at: AT[2]! + 0.2, snd: 'sig_pages', gain: 0.25 }, { at: AT[2]! + 4.15, snd: 'cat_mew_gizmo', gain: 0.5 }, { at: AT[2]! + 5.7, snd: 'sig_pages', gain: 0.3, rate: 0.9 },
    { at: AT[4]! + 1.6, snd: 'mt_cloth', gain: 0.22, rate: 0.8 }, { at: AT[4]! + 3.4, snd: 'mt_cloth', gain: 0.2, rate: 0.7 },
  ],
  score: [{ at: 0, to: DUR, track: 'hub', gain: 1, fade: 1.6, out: 1.2 }],
  // Kuschel schnurrt, solange die Hand auf ihm liegt
  beds: [{ at: 0, to: DUR, snd: 'bed_hub', gain: 0.35 }, { at: AT[3]!, to: DUR, snd: 'em_fire', gain: 0.25 }, { at: AT[4]! + 5.1, to: AT[4]! + 8, snd: 'cat_purr_kuschel', gain: 0.55, fade: 0.6 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [0.9, 0], [DUR - 1.8, 0], [DUR - 0.6, 1], [DUR, 1]] }],
};
export const CAMS: Record<string, CamPath> = {
  h_kater_1: { hand: 0.01,
    wide: [{ t: 0, p: [2.2, 0.75, 3.6], l: [4.4, 0.8, -1.4], fov: 40 }, { t: 3.4, p: [4, 0.85, 1.1], l: [5.5, 0.95, -3.4], fov: 36 }],
    tall: [{ t: 0, p: [2, 0.8, 4.4], l: [4.4, 1, -1.4], fov: 54 }, { t: 3.4, p: [4, 0.9, 1.8], l: [5.6, 1.1, -3.4], fov: 52 }] },
  h_kater_2: { hand: 0.006,
    wide: [{ t: 0, p: [5.9, 1.5, -0.5], l: [5.66, 1.36, -3.6], fov: 30 }, { t: 5, p: [5.6, 1.48, -0.6], l: [5.5, 1.38, -3.6], fov: 29 }, { t: 8.8, p: [5.3, 1.5, -0.8], l: [5.36, 1.42, -3.6], fov: 27 }],
    tall: [{ t: 0, p: [5.9, 1.5, 1.1], l: [5.75, 1.3, -3.6], fov: 47 }, { t: 5.4, p: [5.85, 1.5, 1], l: [5.72, 1.32, -3.6], fov: 47 }, { t: 9, p: [5.4, 1.5, 0.4], l: [5.35, 1.36, -3.6], fov: 40 }] },
  h_kater_3: { hand: 0.006,
    wide: [{ t: 0, p: [-4.95, 1.42, -0.6], l: [-5.38, 1.18, -3.4], fov: 29 }, { t: 7.8, p: [-5.2, 1.34, -0.95], l: [-5.4, 1.2, -3.4], fov: 28 }],
    tall: [{ t: 0, p: [-5.1, 1.5, 0.5], l: [-5.45, 1.2, -3.4], fov: 43 }, { t: 7.8, p: [-5.35, 1.45, 0.3], l: [-5.5, 1.2, -3.4], fov: 43 }] },
  h_kater_4: { hand: 0.006,
    wide: [{ t: 0, p: [4, 0.62, 6.6], l: [4.4, 0.42, 3.5], fov: 30 }, { t: 4.6, p: [4.15, 0.58, 6.1], l: [4.42, 0.4, 3.5], fov: 28 }],
    tall: [{ t: 0, p: [4, 0.75, 7.9], l: [4.15, 0.5, 3.5], fov: 44 }, { t: 4.6, p: [4.1, 0.7, 7.6], l: [4.1, 0.5, 3.5], fov: 43 }] },
  // Von schräg vorn: Hände, Tuch und alle drei Gesichter, das Feuer weit dahinter
  h_kater_5: { hand: 0.006,
    wide: [{ t: 0, p: [6.4, 1.15, 6.4], l: [4.15, 0.68, 3.2], fov: 36 }, { t: 3.2, p: [6.05, 1.05, 6.05], l: [4.12, 0.55, 3.25], fov: 34 }, { t: 6.4, p: [5.9, 1, 5.95], l: [4.12, 0.55, 3.25], fov: 34 }, { t: 8.4, p: [6.1, 1.02, 6.2], l: [4.12, 0.72, 3.25], fov: 38 }, { t: 9.6, p: [6.12, 1.02, 6.22], l: [4.12, 0.73, 3.25], fov: 38 }],
    tall: [{ t: 0, p: [6.4, 1.25, 7.5], l: [4, 0.8, 3.2], fov: 41 }, { t: 4, p: [6.1, 1.15, 7.2], l: [3.95, 0.72, 3.25], fov: 41 }, { t: 9.6, p: [5.8, 1.05, 7], l: [3.95, 0.7, 3.25], fov: 40 }] },
};
