/** Abschluss der Unterstadt (Etappe 7). Schauplatz: render/film/sets/cellar.ts. Ohne Stimme: Die Untertitel erzählen allein, im Präsens. */
import type { UnderFilmId } from '../contracts/film';
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** Nach dem ersten Sieg über Osric: Die Tür geht auf. */
const CLOSE: Script = {
  id: 'u_close', cuts: cutList([['u1', 1, 'cellar', 8.2], ['u2', 2, 'cellar', 7.4], ['u3', 3, 'cellar', 8]]), dur: 23.6, hold: 21.8, handover: 23.1, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    { from: 0.9, to: 3.5, text: 'Dann gehen beide Flügel der großen Tür auf.' }, { from: 3.6, to: 7.6, text: 'Hundert Jahre haben sie darauf gewartet. Keiner drängelt.' },
    { from: 8.9, to: 11.8, text: 'Oben geht gerade die Sonne auf.' }, { from: 11.85, to: 15.2, text: 'Wer hundert Jahre im Keller war, bleibt da erst einmal stehen.' },
    { from: 16.4, to: 19.4, text: 'Osric traut sich als Letzter hinaus. Greta wartet auf ihn.' }, { from: 19.45, to: 22.5, text: 'Die Tür lassen sie offen.' },
  ],
  cues: [
    { at: 1.6, snd: 'lever', gain: 0.6, rate: 0.8 }, { at: 2.7, snd: 'gate_portcullis_open', gain: 0.6, rate: 0.75 }, { at: 3.4, snd: 'loot_beam', gain: 0.3, rate: 0.7, dur: 4 }, ...steps('foot_stone', 0.2, 0.9, [6.1, 6.7, 7.2, 7.7]),
    ...steps('foot_stone', 0.22, 1, [8.5, 9.05, 9.6, 10.15, 10.7, 11.25, 11.8, 12.35, 12.9, 13.45, 14, 14.55]), { at: 9, snd: 'wx_gust', gain: 0.25 }, { at: 12.4, snd: 'soul_release', gain: 0.4, rate: 0.75 }, ...steps('foot_stone', 0.25, 0.85, [20, 20.6, 21.2, 21.8, 22.4]), { at: 21.2, snd: 'soul_release', gain: 0.5, rate: 0.7 },
  ],
  score: [{ at: 0, to: 8, track: 'sanctum', gain: 0.7, fade: 1.2, out: 1.2 }, { at: 8.2, to: 23.6, track: 'title', gain: 0.9, fade: 1.4, out: 1 }],
  beds: [{ at: 0, to: 8.2, snd: 'bed_sanctum', gain: 0.3 }, { at: 8.2, to: 15.6, snd: 'bed_hub', gain: 0.35 }, { at: 15.6, to: 23.6, snd: 'bed_hub', gain: 0.2 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.2, 0], [15.3, 0], [15.6, 1], [16.3, 0]] }, { color: 'white', keys: [[0, 0], [7.4, 0], [8.2, 1], [9, 0], [21.9, 0], [23, 1], [23.6, 1]] }],
};
export const UNDER_SCRIPTS: Record<UnderFilmId, Script> = { u_close: CLOSE };
export const UNDER_CAMS: Record<string, CamPath> = {
  // Über die Köpfe hinweg auf die Tür
  'u1': { hand: 0.01,
    wide: [{ t: 0, p: [-1.6, 2.7, 9.6], l: [0.2, 1.7, 0], fov: 42 }, { t: 4, p: [-0.8, 2.5, 8.6], l: [0.1, 1.7, 0], fov: 40 }, { t: 8.2, p: [0, 2.3, 7.4], l: [0, 1.7, 0], fov: 38 }],
    tall: [{ t: 0, p: [-0.9, 2.9, 10.4], l: [0.3, 1.9, 0], fov: 54 }, { t: 4, p: [-0.5, 2.7, 9.4], l: [0.2, 1.9, 0], fov: 52 }, { t: 8.2, p: [0, 2.5, 8.2], l: [0, 1.9, 0], fov: 50 }] },
  // Oben an der Treppe: Sie kommen ins Licht
  'u2': { hand: 0.012,
    wide: [{ t: 0, p: [2.4, 4.6, -13.2], l: [0, 1.7, -3.2], fov: 40 }, { t: 7.4, p: [1.4, 4.5, -14.2], l: [0, 3.1, -7.2], fov: 38 }],
    tall: [{ t: 0, p: [1.4, 5.0, -14.4], l: [0, 1.8, -3.4], fov: 50 }, { t: 7.4, p: [0.8, 4.8, -15.6], l: [0, 3.2, -7.2], fov: 48 }] },
  // Greta und Osric in der offenen Tür
  'u3': { hand: 0.01,
    wide: [{ t: 0, p: [-2.6, 1.9, 5.6], l: [0.5, 1.45, 1], fov: 38 }, { t: 8, p: [-0.9, 2.1, 7.2], l: [0.1, 1.7, 0], fov: 38 }],
    tall: [{ t: 0, p: [-1.8, 1.9, 6.4], l: [0.4, 1.6, 1], fov: 48 }, { t: 8, p: [-0.5, 2.1, 8.2], l: [0.1, 1.9, 0], fov: 48 }] },
};
