/**
 * Drehbuch `c_close`: Ende der Kette. Der große Nagel bleibt stecken, aber Arnulf und Frauke legen die Hämmer weg, und Frauke macht das letzte Glied wieder los.
 * Dann geht die Sonne auf, und sie fällt nicht. Ohne Stimme: Die Untertitel erzählen allein, im Präsens.
 */
import type { CamPath } from './camera';
import { cutList } from './cuts';
import type { Script } from './script';

/** Längen: Hämmer, Glied, Fall, Feld, Sonne, Gesicht, Hände, Schluss */ const D = [5.9, 5.6, 2.5, 3.1, 4.8, 5.6, 2.9, 6.6] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[7]! + D[7];
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text });
export const SCRIPT: Script = {
  id: 'c_close',
  cuts: cutList([['c_close_hammer', 1, 'c_close', D[0], [{ t: 0.42, k: 0.012, dur: 0.35 }]], ['c_close_link', 2, 'c_close', D[1]], ['c_close_fall', 3, 'c_close', D[2]], ['c_close_field', 4, 'c_close', D[3], [{ t: 0.95, k: 0.05, dur: 0.5 }]], ['c_close_sun', 5, 'c_close', D[4]], ['c_close_face', 6, 'c_close', D[5]], ['c_close_hand', 7, 'c_close', D[6]], ['c_close_end', 8, 'c_close', D[7]]]),
  dur: DUR, hold: DUR - 1.8, handover: DUR - 0.5, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    cap(0, 1, 5.4, 'Die Nacht ist fast vorbei. Oben am großen Nagel legt Arnulf den Hammer weg.'),
    cap(1, 0.3, 4.0, 'Frauke wollte noch ein Glied einhängen. Jetzt macht sie es wieder los.'),
    cap(3, 0.9, 3.0, 'Unten wird niemand getroffen.'),
    cap(4, 0.3, 4.6, 'Dann geht die Sonne auf. Frauke hält die Luft an. Gleich müsste die Sonne fallen.'),
    cap(5, 3.2, 5.4, 'Aber die Sonne bleibt oben.'),
    cap(7, 0.3, 4.9, 'Hundert Jahre lang haben die beiden die Sonne festgehalten. Heute schauen sie ihr nur zu.'),
  ],
  cues: [
    { at: 0.42, snd: 'ch_anvil_lo', gain: 0.55, rate: 0.7 }, { at: 0.43, snd: 'slam', gain: 0.35, rate: 0.6 }, { at: 2.4, snd: 'ch_anvil_hi', gain: 0.35, rate: 0.8 }, { at: 2.55, snd: 'ch_bolt', gain: 0.25 },
    { at: AT[1]! + 0.4, snd: 'ch_rattle', gain: 0.4 }, { at: AT[1]! + 1.4, snd: 'ch_free', gain: 0.6 }, { at: AT[1]! + 4.35, snd: 'wx_gust', gain: 0.6 },
    { at: AT[2]!, snd: 'wx_gust', gain: 0.8, rate: 0.9 }, { at: AT[3]! + 0.95, snd: 'slam', gain: 0.6, rate: 0.75 }, { at: AT[3]! + 0.97, snd: 'ch_anvil_lo', gain: 0.4, rate: 1.1 }, { at: AT[3]! + 1.41, snd: 'ch_anvil_hi', gain: 0.2 }, { at: AT[3]! + 2.16, snd: 'ch_rattle', gain: 0.2, rate: 1.2 },
    { at: AT[4]! + 1.4, snd: 'loot_beam', gain: 0.4, rate: 0.6, dur: 4 }, { at: AT[5]! + 2.6, snd: 'soul_release', gain: 0.5, rate: 0.7 }, { at: AT[6]! + 1.3, snd: 'mt_cloth', gain: 0.3, rate: 0.8 }, { at: AT[7]! + 0.5, snd: 'wx_gust', gain: 0.8 },
  ],
  score: [{ at: 0, to: AT[2]! + 0.3, track: 'hub', gain: 0.8, fade: 1.6, out: 1 }, { at: AT[4]! - 0.4, to: DUR, track: 'title', gain: 1, fade: 2.2, out: 1.2 }],
  beds: [{ at: 0, to: DUR, snd: 'bed_hub', gain: 0.3 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.15, 1], [1.1, 0], [AT[4]! - 0.35, 0], [AT[4]!, 1], [AT[4]! + 0.1, 1], [AT[4]! + 0.9, 0]] }, { color: 'white', keys: [[DUR - 1.9, 0], [DUR - 0.65, 1], [DUR, 1]] }],
};
/** Fall bei x = 400 (y = 300), Feld bei x = −400, siehe sets/c_close.ts */
export const CAMS: Record<string, CamPath> = {
  c_close_hammer: { hand: 0.008,
    wide: [{ t: 0, p: [0.75, 1.3, 4.3], l: [-0.05, 0.92, 0], fov: 32 }, { t: 2.6, p: [0.62, 1.34, 3.95], l: [-0.08, 1.0, 0] }, { t: 5.9, p: [0.42, 1.4, 3.45], l: [0.02, 1.12, 0], fov: 30 }],
    tall: [{ t: 0, p: [0.3, 1.35, 5.6], l: [-0.62, 0.95, 0.3], fov: 42 }, { t: 3.4, p: [0.15, 1.38, 5.2], l: [-0.68, 1.0, 0.3] }, { t: 5.9, p: [0, 1.42, 4.4], l: [-0.52, 1.1, 0.3], fov: 38 }] },
  c_close_link: { hand: 0.008,
    wide: [{ t: 0, p: [-0.35, 1.5, -5.75], l: [1.52, 1.34, -4.1], fov: 34 }, { t: 1.5, p: [-0.3, 1.5, -5.7], l: [1.5, 1.32, -4.1], fov: 33 }, { t: 3.4, p: [-0.45, 1.55, -5.5], l: [1.48, 1.2, -4.2], fov: 32 }, { t: 4.4, p: [-0.75, 1.62, -5.2], l: [1.5, 1.12, -4.25], fov: 34 }, { t: 5.6, p: [-0.85, 1.7, -5.2], l: [1.48, 1.0, -4.25], fov: 36 }],
    tall: [{ t: 0, p: [-1.2, 1.65, -6.1], l: [1.45, 1.25, -4], fov: 38 }, { t: 5.6, p: [-0.95, 1.8, -6.3], l: [1.42, 1.1, -4.1], fov: 38 }] },
  c_close_fall: { hand: 0.03,
    wide: [{ t: 0, p: [400.3, 301.7, 0.9], l: [400, 299.7, 0], fov: 50 }, { t: 2.5, p: [401.1, 301.9, 1.4], l: [400, 299.5, 0], fov: 54, roll: 0.14 }],
    tall: [{ t: 0, p: [400.3, 302.3, 1.2], l: [400, 299.7, 0], fov: 56 }, { t: 2.5, p: [401, 302.5, 1.7], l: [400, 299.4, 0], fov: 60, roll: 0.14 }] },
  c_close_field: { hand: 0.008,
    wide: [{ t: 0, p: [-399.7, 1.05, 4.4], l: [-400.3, 1.35, -0.8], fov: 35 }, { t: 1.3, p: [-399.8, 1.15, 4.3], l: [-400.35, 1.1, -0.8] }, { t: 3.1, p: [-399.95, 1.25, 4.0], l: [-400.45, 0.98, -0.8] }],
    tall: [{ t: 0, p: [-400.1, 1.1, 6.4], l: [-400.62, 1.35, -0.8], fov: 46 }, { t: 3.1, p: [-400.2, 1.2, 5.9], l: [-400.6, 1.1, -0.8] }] },
  c_close_sun: { hand: 0.007,
    wide: [{ t: 0, p: [0.15, 1.72, -0.1], l: [0.12, 1.55, -6], fov: 34 }, { t: 4.8, p: [0.12, 1.75, -0.7], l: [0.15, 1.62, -6] }],
    tall: [{ t: 0, p: [0.1, 1.75, 0.9], l: [0.08, 1.6, -6], fov: 44 }, { t: 4.8, p: [0.08, 1.75, 0.3], l: [0.1, 1.65, -6] }] },
  c_close_face: { hand: 0.006,
    wide: [{ t: 0, p: [0.95, 1.6, -5.9], l: [0.22, 1.62, -3.6], fov: 28 }, { t: 5.6, p: [0.7, 1.62, -5.5], l: [0.16, 1.63, -3.6], fov: 26 }],
    tall: [{ t: 0, p: [0.9, 1.62, -6.2], l: [0.32, 1.62, -3.6], fov: 34 }, { t: 5.6, p: [0.75, 1.62, -5.9], l: [0.22, 1.62, -3.6], fov: 34 }] },
  c_close_hand: { hand: 0.005,
    wide: [{ t: 0, p: [0.1, 0.96, -4.75], l: [0.02, 0.77, -3.7], fov: 21 }, { t: 2.9, p: [0.03, 0.93, -4.62], l: [0.0, 0.755, -3.7] }],
    tall: [{ t: 0, p: [0.12, 0.98, -5.25], l: [0.03, 0.78, -3.7], fov: 33 }, { t: 2.9, p: [0.02, 0.95, -5.0], l: [0.0, 0.78, -3.7] }] },
  c_close_end: { hand: 0.007,
    wide: [{ t: 0, p: [0.5, 1.5, -0.6], l: [0.05, 1.35, -5], fov: 36 }, { t: 6.6, p: [0.85, 2.35, 2.5], l: [0.15, 1.45, -5], fov: 38 }],
    tall: [{ t: 0, p: [0.4, 1.5, 0.4], l: [0.02, 1.4, -5], fov: 46 }, { t: 6.6, p: [0.55, 2.5, 3.8], l: [0.06, 1.55, -5], fov: 48 }] },
};
