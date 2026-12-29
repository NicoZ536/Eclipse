/** Drehbuch `s_joren`: Maera steigt zu ihrem Bruder hinunter, sitzt noch einmal neben ihm und nimmt seine Laterne mit. Ohne Stimme; was Joren sagt, erzählt sie danach selbst im Hof (`talk_maera_after_oracle`). */
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** Treppe hinab · der Blick nach unten · sie erkennt ihn · er macht Platz · der Schal · die Hände · er geht · die Laterne */
const D = [5.6, 3.6, 3, 7.4, 5, 3.2, 6.6, 6] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[7]! + D[7];
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text }), S = 's_joren';
export const SCRIPT: Script = {
  id: S, cuts: cutList([[`${S}_treppe`, 1, S, D[0]], [`${S}_unten`, 2, S, D[1]], [`${S}_maera`, 3, S, D[2]], [`${S}_platz`, 4, S, D[3]], [`${S}_schal`, 5, S, D[4]], [`${S}_hand`, 6, S, D[5]], [`${S}_licht`, 7, S, D[6]], [`${S}_laterne`, 8, S, D[7]]]),
  dur: DUR, hold: DUR - 1.7, handover: DUR - 0.4, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    cap(0, 1.3, 4.9, 'Maera steigt die große Treppe im Heiligtum hinunter.'), cap(2, 0.3, 2.9, 'Seit elf Jahren sucht sie ihren Bruder.'),
    cap(3, 1.7, 5.2, 'Joren nimmt die Laterne auf die Knie. Neben ihm ist Platz.'), cap(4, 0.6, 4.4, 'Den roten Schal hat sie ihm einmal gestrickt.'),
    cap(6, 0.5, 3.4, 'Er hat hier auf seine Schwester gewartet.'), cap(6, 3.5, 6, 'Jetzt kann er in Ruhe gehen.'), cap(7, 1.2, 4.2, 'Seine Laterne nimmt Maera mit nach Hause.'),
  ],
  cues: [
    ...steps('foot_stone', 0.34, 0.9, [1.05, 1.97, 2.9, 3.8, 4.7, AT[1]! + 0.85, AT[1]! + 1.8, AT[1]! + 2.75]), { at: 0.5, snd: 'step_water', gain: 0.25, rate: 0.7 }, { at: 3.2, snd: 'step_water', gain: 0.2, rate: 0.62 },
    ...steps('foot_stone', 0.3, 0.94, [0.52, 1.12, 1.72, 2.32, 2.92, 3.52, 4.1].map((t) => AT[3]! + t)), { at: AT[3]! + 2.2, snd: 'mt_cloth', gain: 0.25 }, { at: AT[3]! + 5, snd: 'mt_cloth', gain: 0.4, rate: 0.85 }, { at: AT[4]! + 1.3, snd: 'mt_cloth', gain: 0.25, rate: 1.1 },
    /* Henkel und Gehäuse der Laterne: aufs Knie, später in ihre Hand */ { at: AT[3]! + 2.3, snd: 'sc_lightsands_mid', gain: 0.35 }, { at: AT[7]! + 0.1, snd: 'sc_lightsands_mid', gain: 0.3, rate: 1.1 },
    { at: AT[6]! + 1.9, snd: 'loot_beam', gain: 0.3, rate: 0.6, dur: 4 }, { at: AT[6]! + 3.1, snd: 'soul_release', gain: 0.55, rate: 0.65 },
  ],
  score: [{ at: 0, to: AT[6]! + 0.6, track: 'sanctum', gain: 0.75, fade: 1.6, out: 2 }, { at: AT[6]!, to: DUR, track: 'title', gain: 0.8, fade: 2.2, out: 1.6 }],
  beds: [{ at: 0, to: DUR, snd: 'em_water_edge', gain: 0.35 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.4, 0], [DUR - 1.6, 0], [DUR - 0.5, 1], [DUR, 1]] }],
};
export const CAMS: Record<string, CamPath> = {
  [`${S}_treppe`]: { hand: 0.008, wide: [{ t: 0, p: [-0.3, 2.1, 2.6], l: [1.25, 2.7, -5], fov: 37 }, { t: 5.6, p: [0.2, 1.42, 1.3], l: [1.6, 2.02, -5], fov: 35 }], tall: [{ t: 0, p: [1.6, 2.1, 2.8], l: [2.1, 2.9, -5], fov: 46 }, { t: 5.6, p: [1.7, 1.45, 1.6], l: [2.2, 2.1, -5], fov: 44 }] },
  [`${S}_unten`]: { hand: 0.008, wide: [{ t: 0, p: [0.05, 3.85, -6.5], l: [0.5, 1.45, -0.6], fov: 37 }, { t: 3.6, p: [0.2, 3.5, -6.2], l: [0.42, 1.3, -0.6], fov: 37 }], tall: [{ t: 0, p: [0.6, 4.2, -7.6], l: [0.62, 1.7, -0.6], fov: 52 }, { t: 3.6, p: [0.6, 3.9, -7], l: [0.6, 1.4, -0.6], fov: 50 }] },
  [`${S}_maera`]: { hand: 0.006, wide: [{ t: 0, p: [0.72, 2.84, -1.65], l: [1.12, 2.92, -3.4], fov: 28 }, { t: 3, p: [0.76, 2.84, -1.85], l: [1.13, 2.92, -3.4], fov: 26 }], tall: [{ t: 0, p: [0.9, 2.84, -1.1], l: [1.2, 2.88, -3.4], fov: 34 }, { t: 3, p: [0.92, 2.84, -1.3], l: [1.2, 2.89, -3.4], fov: 32 }] },
  [`${S}_platz`]: { hand: 0.008, wide: [{ t: 0, p: [-0.7, 0.95, 3.1], l: [0.15, 1.08, -0.8], fov: 36 }, { t: 4.4, p: [-0.56, 0.97, 3.0], l: [0.12, 1.16, -0.8], fov: 38 }, { t: 7.4, p: [-0.45, 0.95, 2.6], l: [0.08, 0.92, -0.8], fov: 34 }], tall: [{ t: 0, p: [-0.4, 1, 3.6], l: [0.1, 1.15, -0.8], fov: 44 }, { t: 7.4, p: [-0.3, 1, 3.1], l: [0.05, 1.05, -0.8], fov: 42 }] },
  [`${S}_schal`]: { hand: 0.006, wide: [{ t: 0, p: [-0.12, 1.12, 1.2], l: [0.02, 0.97, -0.9], fov: 31 }, { t: 5, p: [-0.02, 1.14, 1.05], l: [0.02, 1.0, -0.9], fov: 30 }], tall: [{ t: 0, p: [-0.1, 1.2, 1.9], l: [0, 1.02, -0.9], fov: 40 }, { t: 5, p: [-0.05, 1.2, 1.7], l: [0, 1.04, -0.9], fov: 39 }] },
  [`${S}_hand`]: { hand: 0.004, wide: [{ t: 0, p: [0.4, 1.15, 0.75], l: [-0.08, 0.68, -0.36], fov: 25 }, { t: 3.2, p: [0.34, 1.1, 0.66], l: [-0.08, 0.68, -0.36], fov: 24 }], tall: [{ t: 0, p: [0.3, 1.2, 1.05], l: [-0.08, 0.66, -0.36], fov: 32 }, { t: 3.2, p: [0.25, 1.15, 0.95], l: [-0.08, 0.66, -0.36], fov: 31 }] },
  [`${S}_licht`]: { hand: 0.008, wide: [{ t: 0, p: [0.7, 1.5, -3.2], l: [0, 1.22, 0.6], fov: 41 }, { t: 6.6, p: [0.9, 1.7, -3.6], l: [0, 1.6, 0.6], fov: 43 }], tall: [{ t: 0, p: [0.5, 1.75, -4.3], l: [0.1, 1.6, 0.6], fov: 58 }, { t: 6.6, p: [0.7, 1.95, -4.7], l: [0.1, 2, 0.6], fov: 60 }] },
  [`${S}_laterne`]: { hand: 0.006, wide: [{ t: 0, p: [-0.35, 1.12, 0.9], l: [0.24, 1.0, -0.8], fov: 31 }, { t: 6, p: [-0.25, 1.12, 1.15], l: [0.22, 0.99, -0.8], fov: 31 }], tall: [{ t: 0, p: [-0.2, 1.15, 1.3], l: [0.26, 0.95, -0.8], fov: 38 }, { t: 6, p: [-0.1, 1.15, 1.6], l: [0.26, 0.94, -0.8], fov: 39 }] },
};
