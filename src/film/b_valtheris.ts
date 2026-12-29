/** Drehbuch `b_valtheris`: Aufbruch zum Gefallenen Wächter. Der Abend, an dem Valtheris fällt: Der Hauptmann bringt die Leute durchs Königstor, bleibt allein davor und schwört. Schnitt: hundert Jahre später, dieselbe Haltung. Untertitel im Präsens, ohne Stimme. */
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** Längen: Flucht, das letzte Kind, das Gitter, der Schwur, hundert Jahre später */ const D = [5.6, 4.7, 4.3, 5.8, 7.4] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[4]! + D[4];
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text });
export const SCRIPT: Script = {
  id: 'b_valtheris', cuts: cutList([['b_valtheris_1', 1, 'b_valtheris', D[0]], ['b_valtheris_2', 2, 'b_valtheris', D[1]], ['b_valtheris_3', 3, 'b_valtheris', D[2], [{ t: 1.3, k: 0.1, dur: 0.6 }]], ['b_valtheris_4', 4, 'b_valtheris', D[3]], ['b_valtheris_5', 5, 'b_valtheris', D[4]]]), dur: DUR, hold: DUR - 1.5, handover: DUR - 0.4, bars: 0.4, soft: 1, voice: [],
  captions: [
    cap(0, 0.9, 5.2, 'Valtheris brennt. Die Leute fliehen durch das Königstor in die Keller.'), cap(1, 0.5, 4.3, 'Der Hauptmann wartet, bis auch das letzte Kind durch ist.'), cap(2, 1.5, 4.1, 'Dann bleibt er allein draußen.'),
    cap(3, 0.3, 2.4, 'Er hat den Splitter der Stadt bei sich.'), cap(3, 2.7, 5.5, '„Solange ich hier stehe, bekommt ihn niemand.“'), cap(4, 0.7, 3.6, 'Hundert Jahre später steht er noch immer da.'),
  ],
  cues: [
    ...steps('foot_stone', 0.3, 1.2, [0.7, 0.9, 1.15, 1.35, 1.6, 1.85, 2.05, 2.3, 2.5, 2.75, 3, 3.2, 3.45, 3.7, 3.9, 4.15, 4.4, 4.65, 4.9, 5.15]), { at: 0.4, snd: 'un_crowd', gain: 0.35 }, { at: 1.4, snd: 'bell_tower', gain: 0.35, rate: 0.9 }, { at: 3.8, snd: 'bell_tower', gain: 0.3, rate: 0.9 }, { at: 2.6, snd: 'wall_crumble', gain: 0.3, rate: 0.7 },
    ...steps('foot_stone', 0.25, 1.5, [3.1, 3.3, 3.5, 3.7, 3.9, 4.1].map((t) => AT[1]! + t)),
    { at: AT[2]! + 0.72, snd: 'gate_portcullis_close', gain: 0.8 }, { at: AT[2]! + 1.3, snd: 'slam', gain: 0.45, rate: 0.9 }, ...steps('knight_step', 0.45, 0.95, [0.75, 1.25, 1.75].map((t) => AT[2]! + t)), { at: AT[2]! + 2.92, snd: 'fg_slab', gain: 0.4 }, /* die mit den Fackeln rücken an */ ...steps('knight_step', 0.2, 0.78, [0.1, 0.55, 1, 1.45, 1.9, 2.35, 2.8, 3.25, 3.7].map((t) => AT[2]! + t)),
    { at: AT[3]! + 2.2, snd: 'gu_oath', gain: 0.6 }, { at: AT[3]! + 1.6, snd: 'loot_beam', gain: 0.2, rate: 0.8, dur: 2.4 },
    { at: AT[4]! + 0.05, snd: 'wx_gust', gain: 0.4, rate: 0.7 }, { at: AT[4]! + 3, snd: 'sig_whisper', gain: 0.45, rate: 0.8 }, { at: AT[4]! + 3.95, snd: 'eclipse_shift', gain: 0.5 }, { at: AT[4]! + 4.5, snd: 'fg_breath', gain: 0.6 },
  ],
  score: [{ at: 0, to: AT[4]! - 0.3, track: 'boss_fallen_guardian', gain: 0.6, fade: 0.8, out: 0.3 }, { at: AT[4]! + 0.4, to: DUR, track: 'valtheris', gain: 0.7, fade: 1.6, out: 1 }], beds: [{ at: 0, to: AT[4]!, snd: 'em_fire', gain: 0.45 }, { at: AT[4]!, to: DUR, snd: 'bed_valtheris', gain: 0.45 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.15, 1], [0.9, 0], [DUR - 1.3, 0], [DUR - 0.5, 1], [DUR, 1]] }],
};
const OATH: CamPath = { hand: 0.006, wide: [{ t: 0, p: [0.95, 1.75, 1.3], l: [0.02, 1.72, -2], fov: 34 }, { t: 5.8, p: [0.55, 1.78, 0.8], l: [0, 1.86, -2], fov: 33 }], tall: [{ t: 0, p: [0.9, 1.7, 2.2], l: [0, 1.6, -2], fov: 46 }, { t: 5.8, p: [0.5, 1.75, 1.5], l: [0, 1.7, -2], fov: 44 }] };
/** Schnitt auf dieselbe Haltung: Die Kamera steht genau da, wo sie beim Schwur aufgehört hat */
const last = (k: 'wide' | 'tall') => OATH[k][1]!;
export const CAMS: Record<string, CamPath> = {
  b_valtheris_1: { hand: 0.016, wide: [{ t: 0, p: [3.9, 1.35, 4.6], l: [-0.5, 2.1, -4], fov: 42 }, { t: 5.6, p: [3, 1.4, 3], l: [-0.6, 1.9, -4], fov: 40 }], tall: [{ t: 0, p: [3, 1.5, 6], l: [-0.2, 2.3, -4], fov: 56 }, { t: 5.6, p: [2.3, 1.5, 4.4], l: [-0.3, 2, -4], fov: 54 }] },
  b_valtheris_2: { hand: 0.008, wide: [{ t: 0, p: [0.95, 1.36, -4.8], l: [-0.95, 1.36, -2.5], fov: 39 }, { t: 4.7, p: [0.88, 1.38, -4.7], l: [-0.9, 1.43, -2.5], fov: 39 }], tall: [{ t: 0, p: [1.3, 1.3, -5.2], l: [-0.95, 1.2, -2.5], fov: 48 }, { t: 4.7, p: [1.2, 1.3, -5.1], l: [-0.9, 1.25, -2.5], fov: 48 }] },
  b_valtheris_3: { hand: 0.01, wide: [{ t: 0, p: [0.55, 1.25, -9], l: [0.05, 1.45, -2], fov: 38 }, { t: 4.3, p: [0.45, 1.25, -8.5], l: [0.12, 1.5, -2], fov: 35 }], tall: [{ t: 0, p: [0.3, 1.3, -10.8], l: [-0.1, 1.8, -2], fov: 58 }, { t: 4.3, p: [0.3, 1.3, -10], l: [0.15, 1.7, -2], fov: 54 }] },
  b_valtheris_4: OATH,
  b_valtheris_5: { hand: 0.003, wide: [{ ...last('wide'), t: 0 }, { ...last('wide'), t: 3.4 }, { t: 7.4, p: [0.32, 1.86, 0.15], l: [0, 1.96, -2], fov: 32 }], tall: [{ ...last('tall'), t: 0 }, { ...last('tall'), t: 3.4 }, { t: 7.4, p: [0.3, 1.8, 0.9], l: [0, 1.8, -2], fov: 42 }] },
};
