/** Drehbuch `b_woods`: Aufbruch zum Hohlen Hirsch. Vor hundert Jahren: Der Hüter des Waldes verschluckt den Splitter, damit Karhaz’ Soldaten ihn nicht bekommen, und wird davon krank. Untertitel im Präsens, ohne Stimme. */
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** Längen: der Zug der Tiere, der Einschlag, die Fackeln, verschluckt, verwandelt */ const D = [6.4, 4.9, 4.2, 4.4, 7.2] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[4]! + D[4];
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text });
export const SCRIPT: Script = {
  id: 'b_woods', cuts: cutList([['b_woods_1', 1, 'b_woods', D[0]], ['b_woods_2', 2, 'b_woods', D[1], [{ t: 2.57, k: 0.09, dur: 0.6 }]], ['b_woods_3', 3, 'b_woods', D[2]], ['b_woods_4', 4, 'b_woods', D[3]], ['b_woods_5', 5, 'b_woods', D[4], [{ t: 3.05, k: 0.06, dur: 0.8 }]]]), dur: DUR, hold: DUR - 1.5, handover: DUR - 0.4, bars: 0.4, soft: 1, voice: [],
  captions: [
    cap(0, 1, 5.6, 'Vor hundert Jahren zeigt der große Hirsch jedem den Weg aus dem Wald.'), cap(1, 1.2, 4.7, 'Dann zerbricht die Sonne, und ein Splitter fällt in seinen Wald.'), cap(2, 0.5, 4, 'Soldaten von Fürst Karhaz kommen, um ihn zu holen.'),
    cap(3, 0.6, 4.3, 'Der Hirsch verschluckt den Splitter, damit sie ihn nicht finden.'), cap(4, 0.4, 3, 'So rettet er ihn. Aber das Licht macht ihn krank.'), cap(4, 3.6, 6.2, 'Seitdem lässt er niemanden mehr hinaus.'),
  ],
  cues: [
    ...steps('hoof_step', 0.22, 0.85, [1, 1.55, 2.1, 2.65, 3.2, 3.75, 4.3, 4.85, 5.4, 5.95]), { at: 0.8, snd: 'wx_gust', gain: 0.2 },
    { at: AT[1]! + 0.9, snd: 'eclipse_shift', gain: 0.5 }, { at: AT[1]! + 2.05, snd: 'wx_gust', gain: 0.6, rate: 1.4 }, { at: AT[1]! + 2.56, snd: 'meteor_impact', gain: 0.8, rate: 1.15 }, { at: AT[1]! + 2.6, snd: 'mirror_break', gain: 0.5, rate: 0.7 }, /* Vögel fliegen auf */ { at: AT[1]! + 2.68, snd: 'mb_ravens_dive', gain: 0.35, rate: 1.2 }, { at: AT[1]! + 3, snd: 'hs_hooves', gain: 0.25, rate: 1.4, dur: 1.25 },
    ...steps('foot_grass', 0.25, 0.85, [0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((t) => AT[2]! + t)), { at: AT[2]! + 1.8, snd: 'hs_breath', gain: 0.5 },
    { at: AT[3]! + 1.25, snd: 'loot_beam', gain: 0.3, rate: 0.8, dur: 2.4 }, { at: AT[3]! + 2.85, snd: 'do_gurgle', gain: 0.4, rate: 0.8 }, { at: AT[3]! + 3.4, snd: 'soul_release', gain: 0.4, rate: 0.6 },
    { at: AT[4]! + 0.7, snd: 'hs_hurt', gain: 0.6 }, ...[1.15, 1.51, 1.87, 2.23, 2.59].map((t, i) => ({ at: AT[4]! + t, snd: 'sh_mark', gain: 0.3, rate: 0.7 + i * 0.06 })), { at: AT[4]! + 2.95, snd: 'boss_hollow_stag_roar', gain: 0.9 }, { at: AT[4]! + 3.05, snd: 'eclipse_blast', gain: 0.5, rate: 1.3 }, ...steps('foot_grass', 0.3, 1.1, [5, 5.25, 5.5, 5.75, 6, 6.25].map((t) => AT[4]! + t)),
  ],
  score: [{ at: 0, to: AT[1]! + 2.4, track: 'woods', gain: 0.8, fade: 1.2, out: 0.3 }, { at: AT[1]! + 3, to: DUR, track: 'boss_hollow_stag', gain: 0.6, fade: 1.6, out: 1 }], beds: [{ at: 0, to: DUR, snd: 'bed_woods', gain: 0.3 }, { at: AT[2]!, to: DUR, snd: 'em_fire', gain: 0.2 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.2, 0], [DUR - 1.4, 0], [DUR - 0.5, 1], [DUR, 1]] }],
};
export const CAMS: Record<string, CamPath> = {
  b_woods_1: { hand: 0.01, wide: [{ t: 0, p: [2, 0.75, -1.6], l: [-0.15, 1.35, -8.6], fov: 36 }, { t: 6.4, p: [1.7, 0.9, 1.9], l: [-0.1, 1.75, -4.4], fov: 40 }], tall: [{ t: 0, p: [1.6, 0.9, 0], l: [0, 1.6, -8.6], fov: 50 }, { t: 6.4, p: [1.1, 1, 2.2], l: [0, 1.5, -4.4], fov: 52 }] },
  b_woods_2: { hand: 0.012, wide: [{ t: 0, p: [2.4, 0.7, 3.1], l: [-0.1, 1.5, -3], fov: 38 }, { t: 2.4, p: [2.2, 0.75, 3], l: [-0.1, 1.45, -2.6], fov: 38 }, { t: 4.9, p: [1.9, 0.85, 2.7], l: [0, 1.2, -2.2], fov: 36 }], tall: [{ t: 0, p: [2.6, 1.3, 4.4], l: [-0.15, 1.7, -2.6], fov: 52 }, { t: 4.9, p: [2.3, 1.35, 4], l: [-0.15, 1.5, -2], fov: 50 }] },
  b_woods_3: { hand: 0.01, wide: [{ t: 0, p: [3.2, 1.2, 2.7], l: [0.1, 1.62, -2.2], fov: 40 }, { t: 4.2, p: [2.8, 1.3, 2.7], l: [0.1, 1.78, -2.4], fov: 40 }], tall: [{ t: 0, p: [3.2, 1.3, 4.2], l: [0.25, 1.6, -2], fov: 52 }, { t: 4.2, p: [2.8, 1.4, 4], l: [0.25, 1.7, -2], fov: 52 }] },
  b_woods_4: { hand: 0.008, wide: [{ t: 0, p: [2.9, 1.25, 1.1], l: [0, 1.35, -0.45], fov: 34 }, { t: 1.6, p: [2.9, 1.3, 1.1], l: [0, 1.62, -0.5], fov: 38 }, { t: 4.4, p: [3.3, 1.5, 1], l: [0, 1.95, -0.9], fov: 41 }], tall: [{ t: 0, p: [3.7, 1.4, 2.6], l: [-0.1, 1.5, -0.4], fov: 48 }, { t: 4.4, p: [4, 1.7, 2.2], l: [-0.1, 1.8, -0.5], fov: 50 }] },
  b_woods_5: { hand: 0.012, wide: [{ t: 0, p: [4, 1.3, 1.5], l: [-0.5, 1.35, -2.8], fov: 37 }, { t: 3, p: [3.8, 1.2, 1.4], l: [-0.4, 1.5, -2.7], fov: 37 }, { t: 4.4, p: [3.2, 1.2, 1.1], l: [-0.3, 1.75, -2.4], fov: 38 }, { t: 7.2, p: [2, 1.3, 0.7], l: [-0.15, 1.85, -1.8], fov: 34 }], tall: [{ t: 0, p: [3.4, 1.3, 3], l: [-0.3, 1.6, -2.8], fov: 50 }, { t: 7.2, p: [2.1, 1.35, 2.4], l: [-0.1, 1.95, -1.9], fov: 48 }] },
};
