/** Drehbuch `b_citadel`: der letzte Abend am Feuer und der Morgen, an dem die Gruppe durchs Portal geht. Ohne Stimme. Kuschel und Gizmo sind nur dort zu sehen, wo keine Waffe liegt. */
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import type { Script } from './script';

/** am Feuer · Brannoc schleift · Talla gibt Brot · Reesa und die Sonne · Kuschel · Gizmo auf dem Umhang · das Portal · die beiden Kater */
const D = [5.6, 4, 5.8, 5, 7.8, 8, 6.2, 7.4] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), DUR = AT[7]! + D[7], S = 'b_citadel';
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text });
const NAMES = ['feuer', 'schleifstein', 'brot', 'sonne', 'kuschel', 'gizmo', 'portal', 'warten'];
/** Klinge über den Stein: ein Zug je Sekunde, am lautesten in der Mitte (Bild: 0,2 · sin 3,1 t) */
const grind = (gain: number, mids: number[]) => mids.map((t, i) => ({ at: t - 0.45, snd: 'ge_scrape', gain, rate: i % 2 ? 0.93 : 1 }));
/** Einer steigt die Stufen hinauf (Tritt alle 0,46 s, der erste nach 0,54 s) und verschwindet im Portal */
const climb = (from: number, treads: number) => [...steps('foot_stone', 0.3, 0.86 + from * 0.08, Array.from({ length: treads }, (_, i) => AT[6]! + from + 0.54 + i * 0.46)), { at: AT[6]! + from + 0.3 + treads * 0.46, snd: 'portal', gain: 0.28, rate: 1.15 }];
export const SCRIPT: Script = {
  id: S, cuts: cutList(NAMES.map((n, i) => [`${S}_${n}`, i + 1, S, D[i]!])),
  dur: DUR, hold: DUR - 1.7, handover: DUR - 0.4, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    cap(0, 1.2, 4.8, 'Der letzte Abend vor dem Kampf gegen das Herz der Eclipse.'), cap(1, 0.5, 3.6, 'Brannoc schleift eure Waffen, jede zweimal.'),
    cap(2, 0.5, 4.6, 'Talla verteilt Brot: „Esst! Hungrig zieht hier keiner los!“'), cap(3, 0.6, 4.4, 'Morgen soll die schwarze Sonne wieder hell werden.'),
    cap(4, 2.6, 6.2, 'Kuschel setzt sich zu euch ans Feuer.'), cap(5, 0.8, 4.2, 'Talla wollte gerade ihren Umhang anziehen.'), cap(5, 4.9, 7.2, 'Jetzt sitzt Gizmo darauf.'),
    cap(6, 0.8, 4.2, 'Am Morgen geht ihr noch einmal durch das Portal zur Zitadelle.'), cap(7, 1.4, 5.2, 'Kuschel und Gizmo halten euch den Platz am Feuer frei.'),
  ],
  cues: [
    ...steps('foot_stone', 0.3, 0.9, [0.6, 1.2]), ...grind(0.14, [0.6, 1.6, 2.6, 3.6, 4.6].map((t) => t + 0.41)), ...grind(0.5, [1.01, 2.03].map((t) => AT[1]! + t)), { at: AT[1]! + 2.3, snd: 'fg_draw', gain: 0.22, rate: 1.5, dur: 0.7 },
    { at: AT[2]! + 1.2, snd: 'mt_cloth', gain: 0.3, rate: 0.9 }, { at: AT[2]! + 2.2, snd: 'mt_cloth', gain: 0.24, rate: 1.15 }, { at: AT[2]! + 3.6, snd: 'ui_wear_soft', gain: 0.22, rate: 0.9 }, { at: AT[3]! + 0.6, snd: 'wx_gust', gain: 0.45, rate: 0.7 },
    ...steps('foot_stone', 0.32, 1.02, [1.32, 1.82, 2.32, 2.82].map((t) => AT[5]! + t)), { at: AT[5]! + 3.9, snd: 'mt_cloth', gain: 0.24 }, { at: AT[5]! + 5.35, snd: 'cat_mew_gizmo', gain: 0.45 },
    { at: AT[6]! + 0.1, snd: 'portal_build', gain: 0.4 }, ...climb(1.5, 6), ...climb(0.9, 4), ...climb(0.3, 3), ...climb(1.1, 5),
  ],
  score: [{ at: 0, to: DUR, track: 'hub', gain: 0.9, fade: 1.4, out: 1.6 }],
  beds: [{ at: 0, to: DUR, snd: 'bed_hub', gain: 0.35 }, { at: 0, to: AT[6]!, snd: 'em_fire', gain: 0.35 }, { at: AT[7]!, to: DUR, snd: 'em_fire', gain: 0.2 },
    { at: AT[4]! + 3.4, to: AT[4]! + 7.6, snd: 'cat_purr_kuschel', gain: 0.55, fade: 0.6 }, { at: AT[6]!, to: AT[7]! + 1.6, snd: 'em_portal', gain: 0.4, fade: 0.6 }, { at: AT[7]! + 3.4, to: DUR, snd: 'cat_purr_kuschel', gain: 0.4, fade: 0.8 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.3, 0], [AT[6]! - 0.7, 0], [AT[6]! - 0.05, 1], [AT[6]! + 0.15, 1], [AT[6]! + 1, 0], [DUR - 1.6, 0], [DUR - 0.5, 1], [DUR, 1]] }],
};
const cam = (hand: number, a: [number, number, number], la: [number, number, number], fa: number, b: [number, number, number], lb: [number, number, number], fb: number, t: number, back = 0.55, wider = 11): CamPath => {
  const off = (p: [number, number, number], l: [number, number, number]): [number, number, number] => { const d = [p[0] - l[0], p[1] - l[1], p[2] - l[2]], n = Math.hypot(...d); return [p[0] + (d[0]! / n) * back, p[1] + (d[1]! / n) * back, p[2] + (d[2]! / n) * back]; };
  return { hand, wide: [{ t: 0, p: a, l: la, fov: fa }, { t, p: b, l: lb, fov: fb }], tall: [{ t: 0, p: off(a, la), l: la, fov: fa + wider }, { t, p: off(b, lb), l: lb, fov: fb + wider }] };
};
export const CAMS: Record<string, CamPath> = {
  [`${S}_feuer`]: cam(0.008, [2.6, 1.9, 6.4], [0, 1.0, -1.4], 38, [1.7, 1.6, 5.4], [-0.1, 1.0, -1.6], 37, D[0], 2.4, 21),
  [`${S}_schleifstein`]: cam(0.006, [3.5, 1.35, -2.2], [5.1, 1.12, -4.15], 34, [3.7, 1.3, -2.35], [5.1, 1.16, -4.15], 32, D[1]),
  [`${S}_brot`]: cam(0.006, [0.55, 1.4, -1.55], [-1.5, 1.12, -0.02], 39, [0.4, 1.36, -1.45], [-1.5, 1.15, -0.02], 39, D[2], 0.8, 16),
  [`${S}_sonne`]: cam(0.006, [0.06, 1.42, -7.5], [1.11, 1.66, -10.32], 34, [0.07, 1.44, -7.65], [1.09, 1.68, -10.47], 33, D[3], 0.3, 35),
  [`${S}_kuschel`]: cam(0.006, [0.2, 0.8, 2.15], [-1.75, 0.74, -0.1], 41, [-0.02, 0.78, 2.15], [-1.75, 0.76, -0.08], 42, D[4]),
  [`${S}_gizmo`]: cam(0.006, [-1.3, 0.98, 5.4], [-2.95, 0.74, 2.1], 39, [-1.55, 0.97, 5.0], [-2.94, 0.7, 2.1], 39, D[5]),
  [`${S}_portal`]: cam(0.008, [41.2, 1.7, 6.2], [40, 1.7, -3], 38, [40.6, 1.65, 5], [40, 1.7, -3], 36, D[6], 1.4),
  [`${S}_warten`]: cam(0.005, [0.3, 0.55, 3.5], [-1.15, 0.5, 1.3], 34, [0.1, 0.57, 3.3], [-1.15, 0.55, 1.3], 33, D[7]),
};
// Hochkant passen Reesa und die Sonne nur ins Bild, wenn der Blick etwas weiter rechts liegt
for (const k of CAMS[`${S}_sonne`]!.tall) k.l = [k.l[0] + 0.38, k.l[1], k.l[2]];
