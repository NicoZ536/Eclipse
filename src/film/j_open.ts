/**
 * Drehbuch `j_open`: Jorids Jagdbrett. Sie nagelt ihre Zeichnungen an, bis das Brett zu voll ist und kippt; Brannoc fängt es mit der Eisenhand und trinkt weiter. Dann wird es ernst: Vier der Gezeichneten sehen zurück.
 * Ohne Stimme, im Präsens. Dass die Hauptleute noch leben und warum, sagt Jorid gleich danach selbst (data/npcs/hunts), darum steht es hier nicht. Am Ende hängen die vier, mit denen die Jagd beginnt.
 */
import type { CamPath } from './camera';
import { cutList } from './cuts';
import type { Script } from './script';

/** Längen: erster Nagel, drei Sprünge, Kippen, Brannoc trinkt, an den Blättern entlang, Rurik und Gerlind, Baldur, Alma, Schluss */
const D = [3.6, 1, 1, 1.1, 3, 3.4, 3.8, 2.8, 2.3, 2.3, 4.7] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[10]! + D[10], cs = (t: number) => Math.round(t * 100) / 100;
const cap = (cut: number, from: number, to: number, text: string) => ({ from: cs(AT[cut]! + from), to: cs(AT[cut]! + to), text }), at = (cut: number, t: number) => cs(AT[cut]! + t);
/** Schläge des kleinen Hammers je Einstellung; danach richten sich Bild (sets/j_open) und Klang */
export const HITS: Record<string, readonly number[]> = { j_open_nail: [0.6, 1.2, 1.75], j_open_more1: [0.24, 0.66], j_open_more2: [0.3, 0.72], j_open_more3: [0.26, 0.7], j_open_tip: [0.5] };
/** Das Brett liegt in der Eisenhand */ export const CATCH = 1.95;
const knock = (cut: number, id: string) => HITS[id]!.map((t, i, l) => ({ at: at(cut, t), snd: 'ch_bolt', gain: i === l.length - 1 ? 0.5 : 0.38, rate: 1.25 + 0.06 * i }));

export const SCRIPT: Script = {
  id: 'j_open',
  cuts: cutList([['j_open_nail', 1, 'j_open', D[0]], ['j_open_more1', 2, 'j_open', D[1]], ['j_open_more2', 3, 'j_open', D[2]], ['j_open_more3', 4, 'j_open', D[3]], ['j_open_tip', 5, 'j_open', D[4], [{ t: CATCH, k: 0.012, dur: 0.35 }]], ['j_open_hold', 6, 'j_open', D[5]], ['j_open_row', 7, 'j_open', D[6]], ['j_open_camp', 8, 'j_open', D[7]], ['j_open_gate', 9, 'j_open', D[8]], ['j_open_fuse', 10, 'j_open', D[9]], ['j_open_end', 11, 'j_open', D[10]]]),
  dur: DUR, hold: DUR - 1.7, handover: DUR - 0.5, bars: 0.4, soft: 1, voice: [],
  captions: [
    cap(0, 0.7, 3.5, 'Jorids Zeichnungen sind trocken und kommen ans Brett.'), cap(1, 0.1, 3, 'Es werden immer mehr.'), cap(5, 0.5, 3.1, 'Brannoc trinkt erst einmal aus.'),
    cap(6, 0.2, 3.7, 'Ein paar sind noch nicht fertig. Jorid würde trotzdem jeden erkennen.'),
    cap(7, 0.2, 2.75, 'Rurik, den Hundeführer. Gerlind mit ihrer Fahne.'), cap(8, 0.15, 2.2, 'Baldur hinter seinem Schild.'), cap(9, 0.15, 2.2, 'Und Alma, die Sprengmeisterin.'),
    cap(10, 0.7, 4.1, 'Diese vier bleiben hängen. Mehr trägt das Brett noch nicht.'),
  ],
  cues: [
    ...knock(0, 'j_open_nail'), ...knock(1, 'j_open_more1'), ...knock(2, 'j_open_more2'), ...knock(3, 'j_open_more3'), ...knock(4, 'j_open_tip'),
    { at: at(0, 2.2), snd: 'mt_cloth', gain: 0.25, rate: 1.3 }, { at: at(4, 1.0), snd: 'chest_creak', gain: 0.6, rate: 0.9 }, { at: at(4, CATCH), snd: 'foot_wood', gain: 0.9, rate: 0.7 }, { at: at(4, CATCH + 0.02), snd: 'mt_plate', gain: 0.3, rate: 0.9 }, { at: at(5, 0.35), snd: 'potion', gain: 0.25, rate: 0.8 },
    { at: at(6, 3.2), snd: 'wx_gust', gain: 0.75, rate: 0.75 }, { at: at(7, 0.05), snd: 'slam', gain: 0.35, rate: 0.55 }, { at: at(8, 0.05), snd: 'slam', gain: 0.35, rate: 0.5 }, { at: at(9, 0.05), snd: 'slam', gain: 0.35, rate: 0.55 }, { at: at(9, 0.5), snd: 'dg_fuse', gain: 0.5 }, { at: at(10, 1.0), snd: 'foot_wood', gain: 0.4, rate: 0.8 },
  ],
  score: [{ at: 0, to: at(6, 2.6), track: 'hub', gain: 0.9, fade: 1, out: 1.4 }, { at: at(6, 2.2), to: at(10, 0.5), track: 'citadel', gain: 0.9, fade: 1.2, out: 1 }, { at: at(10, 0.2), to: DUR, track: 'hub', gain: 0.9, fade: 1.2, out: 1 }],
  beds: [{ at: 0, to: DUR, snd: 'bed_hub', gain: 0.3 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.1, 1], [0.8, 0]] }, { color: 'white', keys: [[DUR - 1.7, 0], [DUR - 0.6, 1], [DUR, 1]] }],
};
/** Das Brett steht im Ursprung und zeigt nach +z, links daneben liegt die Schmiede; die Lager der Hauptleute liegen weit rechts (x = 200, 400, 600) */
const MORE: CamPath = { hand: 0.006, wide: [{ t: 0, p: [-0.6, 1.55, 4.7], l: [-0.32, 1.18, 0], fov: 34 }, { t: 1.1, p: [-0.6, 1.55, 4.6], l: [-0.32, 1.18, 0] }], tall: [{ t: 0, p: [-0.45, 1.6, 9.8], l: [-0.35, 1.3, 0], fov: 42 }, { t: 1.1, p: [-0.45, 1.6, 9.7], l: [-0.35, 1.3, 0] }] };
export const CAMS: Record<string, CamPath> = {
  j_open_nail: { hand: 0.008,
    wide: [{ t: 0, p: [-1.35, 1.72, 0.42], l: [0.0, 1.66, 0.4], fov: 38 }, { t: 3.6, p: [-1.3, 1.66, 0.62], l: [0.0, 1.62, 0.42], fov: 36 }],
    tall: [{ t: 0, p: [-2.0, 1.76, 1.1], l: [0.02, 1.6, 0.36], fov: 48 }, { t: 3.6, p: [-1.95, 1.7, 1.3], l: [0.02, 1.58, 0.38] }] },
  j_open_more1: MORE, j_open_more2: MORE, j_open_more3: MORE,
  j_open_tip: { hand: 0.008,
    wide: [{ t: 0, p: [-3.75, 1.62, 3.1], l: [-0.35, 1.2, 0.3], fov: 34 }, { t: 3, p: [-3.55, 1.6, 2.95], l: [-0.4, 1.22, 0.35], fov: 33 }],
    tall: [{ t: 0, p: [-5.6, 1.85, 7.0], l: [-0.3, 1.3, 0.3], fov: 40 }, { t: 3, p: [-5.4, 1.8, 6.8], l: [-0.35, 1.3, 0.35] }] },
  j_open_hold: { hand: 0.006,
    wide: [{ t: 0, p: [0.1, 1.55, 2.75], l: [-1.2, 1.3, 0.4], fov: 30 }, { t: 3.4, p: [-0.05, 1.52, 2.5], l: [-1.24, 1.32, 0.4], fov: 29 }],
    tall: [{ t: 0, p: [0.35, 1.6, 4.1], l: [-1.42, 1.3, 0.4], fov: 40 }, { t: 3.4, p: [0.2, 1.56, 3.8], l: [-1.44, 1.32, 0.4] }] },
  j_open_row: { hand: 0.005,
    wide: [{ t: 0, p: [0.3, 0.9, 1.3], l: [0.12, 0.8, 0], fov: 33 }, { t: 1.5, p: [0.0, 1.1, 1.2], l: [-0.12, 1.08, 0] }, { t: 2.8, p: [-0.62, 1.55, 1.05], l: [-0.7, 1.56, 0] }, { t: 3.8, p: [-0.7, 1.62, 0.86], l: [-0.675, 1.62, 0], fov: 31 }],
    tall: [{ t: 0, p: [0.35, 0.95, 2.3], l: [0.3, 0.95, 0], fov: 38 }, { t: 1.5, p: [0.0, 1.12, 2.2], l: [-0.1, 1.12, 0] }, { t: 2.8, p: [-0.62, 1.55, 1.6], l: [-0.68, 1.56, 0] }, { t: 3.8, p: [-0.7, 1.62, 1.1], l: [-0.675, 1.62, 0], fov: 36 }] },
  j_open_camp: { hand: 0.008,
    wide: [{ t: 0, p: [200.0, 1.72, 2.9], l: [200.1, 1.72, 0], fov: 32 }, { t: 2.8, p: [199.95, 1.7, 2.55], l: [200.08, 1.74, 0] }],
    tall: [{ t: 0, p: [200.0, 1.75, 5.0], l: [200.1, 1.62, 0], fov: 42 }, { t: 2.8, p: [199.95, 1.72, 4.6], l: [200.08, 1.64, 0] }] },
  j_open_gate: { hand: 0.008,
    wide: [{ t: 0, p: [398.5, 2.05, 2.4], l: [400.0, 1.72, 0], fov: 32 }, { t: 2.3, p: [398.55, 2.0, 1.9], l: [399.9, 1.76, 0] }],
    tall: [{ t: 0, p: [397.8, 2.1, 2.9], l: [399.85, 1.7, 0], fov: 40 }, { t: 2.3, p: [398.0, 2.05, 2.5], l: [399.82, 1.74, 0] }] },
  j_open_fuse: { hand: 0.008,
    wide: [{ t: 0, p: [599.6, 1.3, 2.3], l: [600, 1.25, 0], fov: 32 }, { t: 2.3, p: [599.65, 1.3, 1.95], l: [600, 1.28, 0] }],
    tall: [{ t: 0, p: [599.6, 1.3, 2.7], l: [600, 1.25, 0], fov: 42 }, { t: 2.3, p: [599.65, 1.3, 2.3], l: [600, 1.28, 0] }] },
  j_open_end: { hand: 0.008,
    wide: [{ t: 0, p: [0.1, 1.5, 4.0], l: [0.05, 1.28, 0.2], fov: 34 }, { t: 4.7, p: [0.15, 1.62, 4.9], l: [0.05, 1.32, 0.2], fov: 34 }],
    tall: [{ t: 0, p: [0.1, 1.6, 10.2], l: [-0.02, 1.35, 0.2], fov: 42 }, { t: 4.7, p: [0.15, 1.7, 10.9], l: [-0.02, 1.4, 0.2] }] },
};
