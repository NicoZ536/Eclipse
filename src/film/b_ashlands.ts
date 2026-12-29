/** Drehbuch `b_ashlands`: vor hundert Jahren in Linns leerem Zimmer. Karhaz stellt ihren Schlitten ans Fenster, sieht sein Land brennen und lässt den Vorhang offen. Ohne Stimme. */
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** das leere Zimmer · der kalte Ofen · der Schlitten · am Fenster · das Land · der Vorhang */
const D = [5.2, 3.4, 6.2, 5.2, 4, 7.4] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[5]! + D[5], S = 'b_ashlands';
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text });
export const SCRIPT: Script = {
  id: S, cuts: cutList([[`${S}_zimmer`, 1, S, D[0]], [`${S}_ofen`, 2, S, D[1]], [`${S}_schlitten`, 3, S, D[2]], [`${S}_fenster`, 4, S, D[3]], [`${S}_land`, 5, S, D[4]], [`${S}_vorhang`, 6, S, D[5]]]),
  dur: DUR, hold: DUR - 1.7, handover: DUR - 0.4, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    cap(0, 1.1, 4.7, 'Vor hundert Jahren, in Karhaz’ altem Haus: Linns Zimmer.'), cap(1, 0.4, 3.1, 'Der Ofen ist kalt. Hier braucht ihn niemand mehr.'),
    cap(2, 0.9, 4.8, 'Seit die Sonne an der Kette hängt, friert in diesem Land keiner.'), cap(3, 1.4, 4.6, 'Karhaz stellt ihren Schlitten ans Fenster, ins Warme.'),
    cap(4, 0.7, 3.6, 'Draußen verbrennt sein ganzes Land.'), cap(5, 1, 2.9, 'Karhaz sieht es.'), cap(5, 3.6, 6.4, 'Den Vorhang zieht er nicht zu.'),
  ],
  cues: [
    { at: 1.1, snd: 'un_door', gain: 0.35, rate: 0.8 }, ...steps('foot_wood', 0.45, 0.78, [2.43, 3.15, 3.87, 4.58]), { at: AT[1]! + 2.5, snd: 'un_door', gain: 0.3, rate: 1.5 },
    { at: AT[2]! + 0.9, snd: 'mt_cloth', gain: 0.2 }, { at: AT[2]! + 2, snd: 'mt_cloth', gain: 0.16, rate: 1.1 }, { at: AT[2]! + 4.45, snd: 'foot_wood', gain: 0.3, rate: 1.3 },
    ...steps('foot_wood', 0.45, 0.78, [0.49, 1.15, 1.81, 2.47, 3.13].map((t) => AT[3]! + t)), { at: AT[3]! + 3.62, snd: 'foot_wood', gain: 0.4, rate: 1.2 },
    { at: AT[4]!, snd: 'wx_ember_gust', gain: 0.7 }, { at: AT[4]! + 0.9, snd: 'wall_crumble', gain: 0.25, rate: 0.7 }, { at: AT[5]! + 1.6, snd: 'mt_cloth', gain: 0.45, rate: 0.8 }, { at: AT[5]! + 3.5, snd: 'mt_cloth', gain: 0.4, rate: 0.9 },
  ],
  score: [{ at: 0, to: DUR, track: 'ashlands', gain: 0.6, fade: 1.6, out: 1.4 }],
  beds: [{ at: 0, to: AT[4]!, snd: 'em_fire', gain: 0.1 }, { at: AT[4]!, to: AT[5]!, snd: 'em_fire', gain: 0.7, fade: 0.15 }, { at: AT[5]!, to: DUR, snd: 'em_fire', gain: 0.22 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.3, 0]] }, { color: 'gold', keys: [[DUR - 1.7, 0], [DUR - 0.5, 1], [DUR, 1]] }],
};
export const CAMS: Record<string, CamPath> = {
  [`${S}_zimmer`]: { hand: 0.006, wide: [{ t: 0, p: [-2.2, 1.3, 2.9], l: [0.75, 1.05, -1.6], fov: 47 }, { t: 5.2, p: [-1.9, 1.35, 2.75], l: [1.35, 1.1, -1.2], fov: 47 }], tall: [{ t: 0, p: [-2.1, 1.35, 3.2], l: [0.2, 1.2, -1.8], fov: 60 }, { t: 1.6, p: [-2.05, 1.36, 3.15], l: [0.7, 1.2, -1.5], fov: 60 }, { t: 5.2, p: [-1.9, 1.4, 2.95], l: [1.9, 1.15, 0.2], fov: 58 }] },
  [`${S}_ofen`]: { hand: 0.006, wide: [{ t: 0, p: [-0.55, 1.05, 1.5], l: [-1.78, 0.82, -0.55], fov: 38 }, { t: 3.4, p: [-0.68, 1.02, 1.32], l: [-1.78, 0.82, -0.55], fov: 37 }], tall: [{ t: 0, p: [-0.45, 1.1, 1.75], l: [-1.75, 0.85, -0.55], fov: 48 }, { t: 3.4, p: [-0.55, 1.08, 1.6], l: [-1.75, 0.85, -0.55], fov: 47 }] },
  [`${S}_schlitten`]: { hand: 0.006, wide: [{ t: 0, p: [-0.8, 0.8, -2.6], l: [0.35, 0.68, -0.6], fov: 36 }, { t: 6.2, p: [-0.65, 0.95, -2.45], l: [0.48, 1.02, -0.55], fov: 37 }], tall: [{ t: 0, p: [-0.6, 0.9, -2.75], l: [0.7, 0.72, -0.6], fov: 50 }, { t: 6.2, p: [-0.5, 1, -2.65], l: [0.62, 0.9, -0.55], fov: 48 }] },
  [`${S}_fenster`]: { hand: 0.008, wide: [{ t: 0, p: [1.5, 1.5, 2.9], l: [-0.15, 1.15, -2], fov: 38 }, { t: 5.2, p: [1.15, 1.45, 1.9], l: [-0.25, 1.1, -2.2], fov: 36 }], tall: [{ t: 0, p: [1.1, 1.5, 3.1], l: [-0.2, 1.25, -2], fov: 50 }, { t: 5.2, p: [0.8, 1.45, 2.3], l: [-0.25, 1.2, -2.2], fov: 48 }] },
  [`${S}_land`]: { hand: 0.008, wide: [{ t: 0, p: [0.05, 1.7, -3.75], l: [-1.2, 0.6, -14], fov: 42 }, { t: 4, p: [-0.15, 1.95, -4.6], l: [-1.7, 0.9, -14], fov: 44 }], tall: [{ t: 0, p: [0.05, 1.7, -3.75], l: [-1.4, 0.8, -14], fov: 56 }, { t: 4, p: [-0.15, 1.95, -4.6], l: [-1.9, 1.1, -14], fov: 58 }] },
  [`${S}_vorhang`]: { hand: 0.005, wide: [{ t: 0, p: [-0.5, 1.6, -3.4], l: [0.22, 1.54, -1.75], fov: 36 }, { t: 3.6, p: [-0.45, 1.6, -3.36], l: [0.2, 1.57, -1.75], fov: 35 }, { t: 7.4, p: [-0.32, 1.63, -3.2], l: [0.04, 1.66, -1.75], fov: 26 }], tall: [{ t: 0, p: [-0.3, 1.6, -3.42], l: [0.26, 1.42, -1.75], fov: 62 }, { t: 7.4, p: [-0.22, 1.62, -3.36], l: [0.24, 1.46, -1.75], fov: 60 }] },
};
