/**
 * Drehbuch `n_close`: Ende des Nebelmeers. Drei Signalfeuer brennen, der Nebel reißt auf, und Kapitänin Runa sieht vom Steuer aus, wie die Boote zur Küste fahren.
 * Ohne Stimme: Die Untertitel erzählen allein, im Präsens. Wie die ersten Boote anlegen, zeigt danach die Zuflucht selbst; hier fahren sie nur los.
 */
import type { CamPath } from './camera';
import { cutList } from './cuts';
import type { Script } from './script';

/** Längen: Feuer, Steuerrad, Nebel reißt auf, Ruderboot, Hut, Hand am Rad, Schluss */ const D = [5, 4.6, 6, 4, 7.4, 3, 6.6] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[6]! + D[6];
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text }), at = (cut: number, t: number) => AT[cut]! + t;
export const SCRIPT: Script = {
  id: 'n_close',
  cuts: cutList([['n_close_fire', 1, 'n_close', D[0]], ['n_close_wheel', 2, 'n_close', D[1]], ['n_close_boats', 3, 'n_close', D[2]], ['n_close_row', 4, 'n_close', D[3]], ['n_close_hat', 5, 'n_close', D[4]], ['n_close_hands', 6, 'n_close', D[5]], ['n_close_end', 7, 'n_close', D[6]]]),
  dur: DUR, hold: DUR - 1.8, handover: DUR - 0.5, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    cap(0, 1, 4.8, 'Auf den Inseln brennen drei Feuer. Sie sagen allen: Die Küste ist sicher.'),
    cap(2, 0.5, 3.4, 'Der Nebel über dem Meer reißt auf.'), cap(2, 3.5, 5.9, 'Dahinter ist es Tag.'),
    cap(3, 0.3, 3.8, 'Swantje rudert voraus. Alle anderen kommen hinterher.'),
    cap(4, 0.3, 3.2, 'Kapitänin Runa zählt die Boote. Keines fehlt.'),
    cap(5, 0.5, 2.9, 'Jetzt braucht das Steuer sie nicht mehr.'),
    cap(6, 0.6, 4.6, 'Sie hat ihre Leute gut übers Meer gebracht. Den Rest schaffen sie allein.'),
  ],
  cues: [
    { at: 0.3, snd: 'sea_fire', gain: 0.6 }, { at: 1.6, snd: 'sea_fire', gain: 0.4, rate: 0.9 }, { at: 3, snd: 'sea_fire', gain: 0.3, rate: 0.85 }, { at: at(1, 0.4), snd: 'sea_hull', gain: 0.5 }, { at: at(1, 2.1), snd: 'loot_beam', gain: 0.35, rate: 0.6, dur: 4 },
    { at: at(2, 0.4), snd: 'wx_gust', gain: 0.5, rate: 0.8 }, { at: at(2, 2.6), snd: 'sea_gull', gain: 0.35 }, /* Das Blatt taucht alle 2,5 s ein (BEAT im Schauplatz) */ { at: 12.4, snd: 'sea_oar', gain: 0.25 }, { at: 14.9, snd: 'sea_oar', gain: 0.4 }, { at: 17.4, snd: 'sea_oar', gain: 0.65 },
    { at: 19.9, snd: 'sea_oar', gain: 0.3 }, { at: 22.4, snd: 'sea_oar', gain: 0.18 }, { at: at(4, 2.7), snd: 'mt_cloth', gain: 0.4 }, { at: at(4, 6.2), snd: 'soul_release', gain: 0.5, rate: 0.7 }, { at: at(5, 0.9), snd: 'sea_hull', gain: 0.4, rate: 1.1 }, { at: at(6, 0.8), snd: 'sea_gull', gain: 0.4, rate: 0.95 }, { at: at(6, 3.2), snd: 'sea_bell_low', gain: 0.35 },
  ],
  score: [{ at: 0, to: at(2, 0.4), track: 'sanctum', gain: 0.7, fade: 1.6, out: 1.4 }, { at: at(2, 0.2), to: DUR, track: 'title', gain: 1, fade: 2.4, out: 1.2 }],
  beds: [{ at: 0, to: DUR, snd: 'bed_mistsea', gain: 0.3 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.15, 1], [1.1, 0]] }, { color: 'white', keys: [[DUR - 1.9, 0], [DUR - 0.65, 1], [DUR, 1]] }],
};
/** Schiff um den Ursprung (Deck auf 2,8 m, Bug nach −z), Signalfeuer bei x = 300, siehe sets/n_close.ts */
export const CAMS: Record<string, CamPath> = {
  n_close_fire: { hand: 0.02,
    wide: [{ t: 0, p: [296.2, 1.5, 8.6], l: [301.8, 3.2, -4], fov: 40 }, { t: 5, p: [297.6, 3.4, 11.2], l: [302.2, 3.4, -10], fov: 42 }],
    tall: [{ t: 0, p: [299.4, 1.6, 12], l: [301.6, 3.8, -4], fov: 54 }, { t: 5, p: [303, 3.8, 17], l: [301.4, 4.6, -12], fov: 60 }] },
  n_close_wheel: { hand: 0.01,
    wide: [{ t: 0, p: [-1.35, 4.35, -1.75], l: [0.12, 4.38, 1.1], fov: 34 }, { t: 4.6, p: [-1.0, 4.5, -1.15], l: [0.1, 4.52, 1.1], fov: 32 }],
    tall: [{ t: 0, p: [-1.2, 4.35, -2.6], l: [0.02, 4.4, 1.1], fov: 40 }, { t: 4.6, p: [-0.9, 4.5, -1.8], l: [0.02, 4.55, 1.1], fov: 38 }] },
  n_close_boats: { hand: 0.012,
    wide: [{ t: 0, p: [-1.1, 5.0, 4.2], l: [2.2, 3.4, -10], fov: 40 }, { t: 6, p: [-0.7, 5.5, 3.4], l: [3.4, 3.2, -12], fov: 40 }],
    tall: [{ t: 0, p: [-0.7, 5.0, 5], l: [1.6, 3.8, -10], fov: 52 }, { t: 6, p: [-0.4, 5.6, 4.3], l: [2.6, 3.6, -12], fov: 52 }] },
  n_close_row: { hand: 0.018,
    wide: [{ t: 0, p: [8.1, 2.75, 5.0], l: [6.15, 0.95, -1.2], fov: 34 }, { t: 4, p: [8.3, 2.6, -0.2], l: [6.35, 0.95, -6.2], fov: 34 }],
    tall: [{ t: 0, p: [7.6, 3.1, 7.4], l: [6.1, 1.2, -1.4], fov: 44 }, { t: 4, p: [7.8, 3.0, 2.2], l: [6.2, 1.2, -6.4], fov: 44 }] },
  n_close_hat: { hand: 0.007,
    wide: [{ t: 0, p: [1.35, 4.72, -1.2], l: [0.08, 4.48, 1.05], fov: 32 }, { t: 3.6, p: [1.45, 4.66, -0.95], l: [0.12, 4.42, 1.0], fov: 35 }, { t: 7.4, p: [1.55, 4.62, -0.8], l: [0.14, 4.41, 1.0], fov: 35 }],
    tall: [{ t: 0, p: [1.5, 4.72, -1.7], l: [0.12, 4.48, 1.05], fov: 42 }, { t: 7.4, p: [1.65, 4.6, -1.2], l: [0.14, 4.38, 1.0], fov: 42 }] },
  n_close_hands: { hand: 0.006,
    wide: [{ t: 0, p: [-0.75, 4.62, -0.75], l: [0.12, 4.24, 0.8], fov: 47 }, { t: 3, p: [-0.62, 4.66, -0.95], l: [0.14, 4.25, 0.8] }],
    tall: [{ t: 0, p: [-0.75, 4.72, -2.1], l: [0.02, 4.16, 0.8], fov: 46 }, { t: 3, p: [-0.65, 4.76, -2.2], l: [0.02, 4.18, 0.8] }] },
  n_close_end: { hand: 0.012,
    wide: [{ t: 0, p: [-0.9, 5.0, 3.6], l: [3.4, 3.7, -10], fov: 38 }, { t: 6.6, p: [-1.9, 7.2, 8.2], l: [4.6, 3.0, -16], fov: 40 }],
    tall: [{ t: 0, p: [0.6, 5.0, 3.4], l: [3.2, 4, -10], fov: 50 }, { t: 6.6, p: [-0.3, 7.4, 8.8], l: [4.2, 3.6, -16], fov: 52 }] },
};
