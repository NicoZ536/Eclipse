/**
 * Auftakt und Abschluss der Frostkrone (Etappe 1). Bauplan: docs/FROSTKRONE.md, Abschnitt „Filme“.
 * Ohne Stimme: Die Untertitel erzählen allein, im Präsens und mit „ihr“.
 */
import type { StageFilmId } from '../contracts/film';
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** Nach Reesas Bitte: Warum gehen wir dorthin, und wer wartet dort? */
const OPEN: Script = {
  id: 'f_open', cuts: cutList([['s8', 1, 'court', 6.2], ['p1', 2, 'pass', 6.2], ['p2', 3, 'pass', 4.8], ['p3', 4, 'pass', 6]]), dur: 23.7, hold: 22, handover: 23.2, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    { from: 0.9, to: 3.5, text: 'Überall im Land wird es warm.' }, { from: 3.55, to: 6, text: 'Nur oben am Pass schneit es weiter.' },
    { from: 6.9, to: 9.6, text: 'Dort steht die Frostkrone.' }, { from: 9.65, to: 12.2, text: 'Sie ist die Winterburg von Karhaz.' },
    { from: 13, to: 16.9, text: 'Jemand löscht dort jedes Feuer.' }, { from: 17.8, to: 20.1, text: 'Es ist Edda, Linns Amme.' }, { from: 20.15, to: 22.9, text: 'Sie glaubt, dass Linn noch immer friert.' },
  ],
  cues: [
    { at: 0.4, snd: 'wx_gust', gain: 0.25 }, { at: 3.6, snd: 'wx_gust', gain: 0.5, rate: 0.8 }, { at: 6.3, snd: 'wx_gust', gain: 0.9, rate: 0.75 }, { at: 9.4, snd: 'wx_gust', gain: 0.7, rate: 0.85 }, ...steps('foot_stone', 0.3, 0.8, [6.7, 7.25, 7.8, 8.35, 8.9, 9.45, 10, 10.55, 11.1, 11.65]),
    { at: 12.5, snd: 'em_fire', gain: 0.6, dur: 2.2 }, { at: 14.6, snd: 'steam_hiss', gain: 0.7 }, { at: 14.8, snd: 'wx_gust', gain: 0.8, rate: 0.7 }, { at: 17.4, snd: 'em_fire', gain: 0.5, dur: 5 }, { at: 18.6, snd: 'sig_whisper', gain: 0.4 }, { at: 20.6, snd: 'wx_gust', gain: 0.6, rate: 0.65 },
  ],
  score: [{ at: 0, to: 6, track: 'hub', gain: 1, fade: 1, out: 1.2 }, { at: 6.2, to: 23.7, track: 'sanctum', gain: 1, fade: 1.6, out: 1 }],
  beds: [{ at: 0, to: 6.2, snd: 'bed_hub', gain: 0.35 }, { at: 6.2, to: 23.7, snd: 'bed_valtheris', gain: 0.4 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1, 0], [5.9, 0], [6.2, 1], [6.9, 0], [16.7, 0], [17, 1], [17.6, 0], [22.2, 0], [23.1, 1], [23.7, 1]] }],
};
/** Nach dem ersten Sieg über Edda: Was hat sich geändert? */
const CLOSE: Script = {
  id: 'f_close', cuts: cutList([['p4', 1, 'pass', 7.6], ['p5', 2, 'pass', 7.2], ['s9', 3, 'court', 8]]), dur: 23.3, hold: 21.4, handover: 22.8, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    { from: 1.1, to: 4.1, text: 'Linns Schlitten ist da. Edda muss kein Feuer mehr holen.' }, { from: 4.15, to: 7.3, text: 'Sie schenkt euch die Laterne, die einmal Linn gehört hat.' },
    { from: 8.2, to: 11.2, text: 'In der Frostkrone brennt wieder Licht.' }, { from: 11.25, to: 14.5, text: 'Der Schneesturm hört auf, zum ersten Mal seit hundert Jahren.' },
    { from: 15.8, to: 18.6, text: 'Auch vor eurer Mauer schmilzt der letzte Schnee.' }, { from: 18.65, to: 22, text: 'Der Winter, in dem Linn erfroren ist, ist endlich vorbei.' },
  ],
  cues: [
    { at: 0.5, snd: 'wx_gust', gain: 0.5, rate: 0.75 }, { at: 3.4, snd: 'loot_beam', gain: 0.35, rate: 0.7, dur: 4 }, { at: 5.2, snd: 'soul_release', gain: 0.6, rate: 0.7 },
    { at: 8, snd: 'imp_fire', gain: 0.5 }, { at: 8.8, snd: 'imp_fire', gain: 0.5, rate: 0.95 }, { at: 9.6, snd: 'imp_fire', gain: 0.45, rate: 0.9 }, { at: 10.4, snd: 'imp_fire', gain: 0.4, rate: 0.85 }, { at: 11.2, snd: 'soul_release', gain: 0.5 }, { at: 15.4, snd: 'wx_gust', gain: 0.25 },
  ],
  score: [{ at: 0, to: 14.6, track: 'title', gain: 0.9, fade: 1.6, out: 1.2 }, { at: 14.8, to: 23.3, track: 'hub', gain: 1.1, fade: 1.2, out: 1 }],
  beds: [{ at: 0, to: 7.6, snd: 'bed_valtheris', gain: 0.35 }, { at: 7.6, to: 14.8, snd: 'em_fire', gain: 0.35 }, { at: 14.8, to: 23.3, snd: 'bed_hub', gain: 0.35 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.3, 0], [7.3, 0], [7.6, 0.9], [8.1, 0], [14.5, 0], [14.8, 1], [15.5, 0]] }, { color: 'white', keys: [[21.5, 0], [22.7, 1], [23.3, 1]] }],
};
export const FROST_SCRIPTS: Record<Exclude<StageFilmId, 'f_sands'>, Script> = { f_open: OPEN, f_close: CLOSE };

export const FROST_CAMS: Record<string, CamPath> = {
  // Über die Mauer hinweg: erst Reesa und die Wiese, dann hinauf zum Pass
  's8': { hand: 0.012,
    wide: [{ t: 0, p: [1.6, 1.75, -8.2], l: [0.6, 1.5, -16], fov: 40 }, { t: 2.8, p: [1.3, 2.1, -8.6], l: [-1.4, 2.4, -18], fov: 38 }, { t: 6.2, p: [0.6, 2.7, -9.8], l: [-7, 6.4, -34], fov: 33 }],
    tall: [{ t: 0, p: [1.2, 1.75, -7.4], l: [0.4, 1.7, -16], fov: 52 }, { t: 2.8, p: [0.9, 2.1, -7.8], l: [-2.2, 2.9, -18], fov: 50 }, { t: 6.2, p: [0.2, 2.7, -9.2], l: [-8.2, 7.6, -34], fov: 45 }] },
  // Die Gruppe steigt durch den Sturm hinauf
  'p1': { hand: 0.02,
    wide: [{ t: 0, p: [2.6, 1.0, 15.2], l: [0.2, 2.2, 2], fov: 42 }, { t: 6.2, p: [1.6, 1.3, 9.4], l: [0, 4.6, -12], fov: 44 }],
    tall: [{ t: 0, p: [1.6, 1.0, 16.4], l: [0.1, 2.8, 2], fov: 54 }, { t: 6.2, p: [0.9, 1.3, 10.8], l: [0, 5.4, -12], fov: 57 }] },
  // Der leere Schlitten, daneben das letzte Feuer
  'p2': { hand: 0.012,
    wide: [{ t: 0, p: [1.3, 3.3, -6.6], l: [0.6, 2.45, -11.6], fov: 42 }, { t: 4.8, p: [0.7, 3.1, -7.5], l: [0.5, 2.5, -11.6], fov: 39 }],
    tall: [{ t: 0, p: [1.0, 3.6, -3.4], l: [0.75, 2.4, -11.6], fov: 50 }, { t: 4.8, p: [0.8, 3.4, -4.2], l: [0.75, 2.45, -11.6], fov: 49 }] },
  // Edda mit der großen Laterne
  'p3': { hand: 0.012,
    wide: [{ t: 0, p: [-3.0, 2.6, -7.2], l: [1.0, 3.9, -15.4], fov: 44 }, { t: 6, p: [-1.4, 3.3, -8.0], l: [1.2, 4.9, -15.4], fov: 38 }],
    tall: [{ t: 0, p: [-2.0, 2.6, -5.8], l: [1.1, 4.1, -15.4], fov: 54 }, { t: 6, p: [-0.8, 3.3, -6.6], l: [1.3, 4.9, -15.4], fov: 48 }] },
  // Abschied: Edda am Schlitten, vorn Linns Laterne
  'p4': { hand: 0.01,
    wide: [{ t: 0, p: [-1.6, 3.6, -6.4], l: [0.9, 4.4, -15.2], fov: 44 }, { t: 3.6, p: [-1.0, 3.6, -7.6], l: [0.5, 4.35, -14.4], fov: 42 }, { t: 7.6, p: [-0.5, 3.5, -9.0], l: [-0.95, 2.95, -12.8], fov: 34 }],
    tall: [{ t: 0, p: [-1.0, 3.6, -5.0], l: [1.0, 4.5, -15.2], fov: 54 }, { t: 3.6, p: [-0.7, 3.6, -6.4], l: [0.6, 4.4, -14.4], fov: 51 }, { t: 7.6, p: [-0.6, 3.5, -8.4], l: [-1.05, 3.0, -12.8], fov: 42 }] },
  // Feuer um Feuer den Weg hinauf bis zur Burg
  'p5': { hand: 0.016,
    wide: [{ t: 0, p: [1.4, 1.6, 9.5], l: [0, 2.6, -8], fov: 44 }, { t: 7.2, p: [0.4, 4.2, 6.2], l: [0, 6.2, -26], fov: 40 }],
    tall: [{ t: 0, p: [0.8, 1.6, 11], l: [0, 3.2, -8], fov: 56 }, { t: 7.2, p: [0.2, 4.2, 7.8], l: [0, 6.8, -26], fov: 52 }] },
  // Reesa sieht zu, wie der Schnee vor der Mauer schmilzt
  's9': { hand: 0.012,
    wide: [{ t: 0, p: [-2.6, 3.2, -12.4], l: [-3.4, -0.4, -19], fov: 44 }, { t: 3.2, p: [-1.8, 3.1, -11.6], l: [-3.4, 0.5, -20], fov: 43 }, { t: 7, p: [0.2, 2.7, -5.6], l: [-2.6, 3.1, -22], fov: 44 }],
    tall: [{ t: 0, p: [-2.2, 3.2, -12], l: [-2.8, -0.2, -19], fov: 54 }, { t: 3.6, p: [-1.6, 3.1, -11], l: [-3, 0.9, -20], fov: 54 }, { t: 8, p: [0.2, 2.9, -7.2], l: [-3, 4.4, -22], fov: 54 }] },
};
