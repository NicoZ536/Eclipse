/** Drehbuch `b_citadel`: der letzte Abend am Feuer und der Morgen, an dem die Gruppe durchs Portal geht. Ohne Stimme. Kuschel und Gizmo sind nur dort zu sehen, wo keine Waffe liegt. */
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** am Feuer · Brannoc schleift · Talla gibt Brot · Reesa und die Sonne · Kuschel · Gizmo auf dem Umhang · das Portal · die beiden Kater */
const D = [5.6, 4, 5.8, 5, 7.8, 8, 6.2, 7.4] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[7]! + D[7], S = 'b_citadel';
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text });
const NAMES = ['feuer', 'schleifstein', 'brot', 'sonne', 'kuschel', 'gizmo', 'portal', 'warten'];
export const SCRIPT: Script = {
  id: S, cuts: cutList(NAMES.map((n, i) => [`${S}_${n}`, i + 1, S, D[i]!])),
  dur: DUR, hold: DUR - 1.7, handover: DUR - 0.4, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    cap(0, 1.2, 4.8, 'Der letzte Abend, bevor es zur Zitadelle geht.'), cap(1, 0.5, 3.6, 'Brannoc schleift eure Waffen, jede zweimal.'),
    cap(2, 0.5, 4.6, 'Talla verteilt Brot: „Esst! Hungrig zieht hier keiner los!“'), cap(3, 0.6, 4.4, 'Morgen soll die schwarze Sonne wieder hell werden.'),
    cap(4, 2.6, 6.2, 'Kuschel setzt sich zu euch ans Feuer.'), cap(5, 0.8, 4.2, 'Talla wollte gerade ihren Umhang anziehen.'), cap(5, 4.9, 7.2, 'Jetzt liegt Gizmo darauf.'),
    cap(6, 0.8, 4.2, 'Am Morgen öffnet Reesa das Portal zur Zitadelle.'), cap(7, 1.4, 5.2, 'Kuschel und Gizmo halten euch den Platz am Feuer frei.'),
  ],
  cues: [...steps('foot_stone', 0.3, 0.9, [0.6, 1.2])],
  score: [{ at: 0, to: DUR, track: 'hub', gain: 0.9, fade: 1.4, out: 1.6 }],
  beds: [{ at: 0, to: DUR, snd: 'bed_hub', gain: 0.35 }, { at: 0, to: AT[6]!, snd: 'em_fire', gain: 0.35 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.3, 0], [AT[6]! - 0.7, 0], [AT[6]! - 0.05, 1], [AT[6]! + 0.15, 1], [AT[6]! + 1, 0], [DUR - 1.6, 0], [DUR - 0.5, 1], [DUR, 1]] }],
};
const cam = (hand: number, a: [number, number, number], la: [number, number, number], fa: number, b: [number, number, number], lb: [number, number, number], fb: number, t: number, back = 0.55, wider = 11): CamPath => {
  const off = (p: [number, number, number], l: [number, number, number]): [number, number, number] => { const d = [p[0] - l[0], p[1] - l[1], p[2] - l[2]], n = Math.hypot(...d); return [p[0] + (d[0]! / n) * back, p[1] + (d[1]! / n) * back, p[2] + (d[2]! / n) * back]; };
  return { hand, wide: [{ t: 0, p: a, l: la, fov: fa }, { t, p: b, l: lb, fov: fb }], tall: [{ t: 0, p: off(a, la), l: la, fov: fa + wider }, { t, p: off(b, lb), l: lb, fov: fb + wider }] };
};
export const CAMS: Record<string, CamPath> = {
  [`${S}_feuer`]: cam(0.008, [2.6, 1.9, 6.4], [0, 1.0, -1.4], 38, [1.7, 1.6, 5.4], [-0.1, 1.0, -1.6], 37, D[0], 2.4, 21),
  [`${S}_schleifstein`]: cam(0.006, [3.5, 1.35, -2.2], [5.1, 1.12, -4.15], 34, [3.7, 1.3, -2.35], [5.1, 1.16, -4.15], 32, D[1]),
  [`${S}_brot`]: cam(0.006, [0.55, 1.4, -1.55], [-1.5, 1.05, -0.02], 38, [0.4, 1.36, -1.45], [-1.5, 1.06, -0.02], 36, D[2], 0.8, 16),
  [`${S}_sonne`]: cam(0.006, [0.06, 1.42, -7.5], [1.11, 1.66, -10.32], 34, [0.07, 1.44, -7.65], [1.09, 1.68, -10.47], 33, D[3], 0.3, 35),
  [`${S}_kuschel`]: cam(0.006, [0.2, 0.8, 2.15], [-1.75, 0.66, -0.1], 38, [-0.02, 0.76, 1.95], [-1.75, 0.52, -0.05], 38, D[4]),
  [`${S}_gizmo`]: cam(0.006, [-1.3, 0.98, 5.4], [-2.95, 0.74, 2.1], 39, [-1.55, 0.97, 5.0], [-2.94, 0.7, 2.1], 39, D[5]),
  [`${S}_portal`]: cam(0.008, [41.2, 1.7, 6.2], [40, 1.7, -3], 38, [40.6, 1.65, 5], [40, 1.7, -3], 36, D[6], 1.4),
  [`${S}_warten`]: cam(0.005, [0.3, 0.55, 3.5], [-1.15, 0.5, 1.3], 34, [0.05, 0.56, 3.2], [-1.15, 0.52, 1.3], 32, D[7]),
};
// Hochkant passen Reesa und die Sonne nur ins Bild, wenn der Blick etwas weiter rechts liegt
for (const k of CAMS[`${S}_sonne`]!.tall) k.l = [k.l[0] + 0.38, k.l[1], k.l[2]];
