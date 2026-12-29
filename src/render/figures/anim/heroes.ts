/**
 * Wie die vier Helden getroffen werden, wanken, wieder aufstehen und sich freuen. Alle übrigen Figuren nehmen dafür die gemeinsamen Bewegungen aus reactions.ts.
 * Der Wächter fängt den Stoß mit den Beinen und stemmt sich dagegen, der Schattenläufer gibt nach und dreht ihn weg, die Arkanistin verliert für einen Augenblick die Haltung und nimmt sie wieder an, der Seelenrufer krümmt sich darum.
 */
import type { AnimClip, ClassId } from '../../../contracts/ids';
import type { V3 } from '../core/rig';
import type { StyleId } from './clips';
import { C, type Clip, type Key } from './pose';
import type { Side } from './reactions';
import type { Move } from './strikes';

/** Stoßrichtung im Leib: `f` nach vorn, `s` nach links, `t` Verdrehung */ interface Push { f: number; s: number; t: number }
const FROM: Record<Side, Push[]> = { front: [{ f: -1, s: 0.15, t: 0.8 }, { f: -1, s: -0.2, t: -0.9 }], back: [{ f: 1, s: 0.1, t: 0.5 }, { f: 1, s: -0.15, t: -0.6 }], left: [{ f: -0.2, s: -1, t: 0.6 }], right: [{ f: -0.2, s: 1, t: -0.6 }] };
/** Art der Waffenführung, soweit sie für den Leib zählt */ type Hold = 'shield' | 'both' | 'pair' | 'staff' | 'loose';
const holdOf = (s: StyleId): Hold => (s === 'shield' ? 'shield' : s === 'great' || s === 'maul' ? 'both' : s === 'dual' || s === 'sword' ? 'pair' : s === 'staff' || s === 'totem' ? 'staff' : 'loose');
const HIT = { phased: false, dur: 0.38, blend: 0.045 } as const, REEL = { phased: false, dur: 1.1, fullBody: true, blend: 0.06 } as const;
/** Der Stoß fährt durch den Leib: Rumpf in Stoßrichtung, der Kopf bleibt erst zurück und schlägt dann nach. `k` = wie weit, `sink` = wie tief die Knie nachgeben */
const jar = (u: number, { f, s, t }: Push, k: number, sink: number, head: number, more: Partial<Key> = {}): Key => ({ u, hip: [s * 0.09 * k, -sink, f * 0.11 * k], hipR: [f * 0.14 * k + 0.02, t * 0.16 * k, -s * 0.12 * k], spine: [f * 0.2 * k + 0.05, t * 0.18 * k, -s * 0.16 * k], chest: [f * 0.24 * k + 0.02, t * 0.28 * k, -s * 0.2 * k], head: [-f * 0.36 * head, -t * 0.3 * head, s * 0.32 * head], ...more });

// ---------------------------------------------------------------- Treffer: ein Drittel einer Sekunde
const hits: Record<ClassId, (p: Push, h: Hold) => Move> = {
  // stemmt den hinteren Fuß ein, der Schild wird an die Brust gedrückt und schiebt sofort zurück
  guardian: (p, h) => ({ o: HIT, k: [
    jar(0.1, p, 0.7, 0.12, 0.8, h === 'shield' ? { L: [0.04, -0.3, 0.42], dL: [0.2, 0.14, 0.97] } : {}),
    jar(0.27, p, 0.8, 0.22, -0.5, { ...(h === 'shield' ? { L: [0.02, -0.2, 0.46], dL: [0.1, 0.1, 1], R: [-0.5, -0.6, 0.1] } : {}), fR: [-0.08, 0, -0.34, 0.3, -0.3], fL: [0.05, 0, 0.2] }),
    jar(0.6, { f: 0.35, s: -p.s * 0.3, t: -p.t * 0.3 }, 0.8, 0.17, 0, { ...(h === 'shield' ? { L: [-0.02, -0.26, 0.74], dL: [0.05, 0.06, 1] } : {}), fR: [-0.08, 0, -0.34, 0.2, -0.3], fL: [0.05, 0, 0.22] }),
  ] }),
  // lässt sich herumreißen: die getroffene Schulter fährt zurück, die Knie knicken, dann steht er schon wieder in der Lauer
  shade: (p) => ({ o: HIT, k: [
    jar(0.1, { ...p, t: p.t * 2 }, 1, 0.2, 1, { R: [-0.76, -0.1, 0.1], dR: [-0.5, 0.6, 0.5], L: [0.7, 0, 0.3], dL: [0.5, 0.7, 0.4] }),
    jar(0.28, { f: p.f * 0.7, s: p.s, t: p.t * 2.6 }, 0.9, 0.36, -0.4, { R: [-0.8, -0.3, -0.06], dR: [-0.5, 0.2, 0.7], L: [0.6, -0.4, 0.4], dL: [0.2, 0.3, 0.9], fR: [-0.08 + p.s * 0.06, 0, -0.34 + p.f * 0.06, 0.6, -0.3], fL: [0.05 + p.s * 0.06, 0, 0.2] }),
    jar(0.6, { f: 0.5, s: -p.s * 0.3, t: -p.t * 0.6 }, 0.7, 0.28, 0.3, { R: [-0.46, -0.5, 0.3], L: [0.36, -0.4, 0.5] }),
  ] }),
  // die Brust gibt nach, die freie Hand fliegt auf; sie zieht die Schultern gerade, ehe jemand es sieht
  arcanist: (p, h) => ({ o: HIT, k: [
    jar(0.1, p, 1.1, 0.06, 1.1, { L: [0.6, -0.1, 0.4], dL: [0.4, 0.7, 0.5], ...(h === 'staff' ? { R: [-0.46, -0.3, 0.4], dR: [-0.2, 0.96, 0.1] } : {}) }),
    jar(0.27, p, 0.8, 0.13, -0.8, { L: [0.3, -0.3, 0.5], dL: [-0.3, 0.6, 0.6], fR: [-0.04 + p.s * 0.08, 0, -0.18 + p.f * 0.14, 0.2], fL: [0.05 + p.s * 0.08, 0, 0.1 + p.f * 0.1] }),
    jar(0.6, { f: -0.25, s: 0, t: 0 }, 0.7, 0.04, 0.1, { L: [0.2, -0.56, 0.4] }),
  ] }),
  // faltet sich um den Schlag, eine Hand am Leib, und richtet sich langsam wieder auf
  soulcaller: (p, h) => ({ o: HIT, k: [
    jar(0.1, { ...p, f: p.f * 0.5 }, 0.9, 0.1, 0.9, { ...(h === 'staff' ? { R: [-0.36, -0.36, 0.52], dR: [0.05, 0.98, 0.16] } : {}) }),
    jar(0.28, { f: 1.1, s: p.s * 0.8, t: p.t * 0.6 }, 1, 0.24, -0.5, { ...(h === 'staff' ? { R: [-0.3, -0.26, 0.56], dR: [0.08, 0.98, 0.1], L: [0.04, -0.5, 0.36], dL: [-0.7, 0, 0.5] } : {}), fR: [-0.05, 0, -0.2 + p.f * 0.12, 0.2], fL: [0.05, 0, 0.14 + p.f * 0.08] }),
    jar(0.62, { f: 0.7, s: 0, t: 0 }, 0.8, 0.13, -0.2),
  ] }),
};

// ---------------------------------------------------------------- Taumeln: gut eine Sekunde, je Held ein anderer Halt
const legs = (rx: number, ry: number, rz: number, rp: number, lx: number, ly: number, lz: number, lp = 0): Partial<Key> => ({ fR: [rx, ry, rz, rp, -0.2], fL: [lx, ly, lz, lp] });
const staggers: Record<ClassId, (p: Push, h: Hold) => Move> = {
  // der Stand reißt auf, er fällt auf ein Knie, rammt Schild oder Waffe vor sich in den Boden und drückt sich daran hoch
  guardian: (p, h) => { const { f, s } = p, up: Partial<Key> = h === 'both' ? { two: 0.6, R: [-0.2, 0.1, 0.56], dR: [-0.4, 0.86, 0.2] } : { R: [-0.8, -0.16, 0.1], dR: [-0.7, 0.6, 0.3], L: [0.7, -0.06, 0.4], dL: [0.7, 0.5, 0.5] }, prop: Partial<Key> = h === 'both' ? { two: 1, R: [-0.14, 0.02, 0.64], dR: [0.04, 0.72, -0.69] } : { R: [-0.44, -0.66, 0.3], dR: [-0.1, -0.1, 0.99], L: [0.04, -0.22, 0.72], dL: [0, 0.28, 0.96] };
    return { o: REEL, k: [
      jar(0.07, p, 1.3, 0.1, 1.2, { ...up, ...legs(-0.06, 0, -0.14, 0.1, 0.06 + s * 0.14, 0.09, 0.1 + f * 0.16, 0.2) }),
      jar(0.19, p, 1.1, 0.2, 0.3, { ...up, ...legs(-0.08, 0.03, -0.2 + f * 0.05, 0.4, 0.08 + s * 0.2, 0, 0.1 + f * 0.2) }),
      { u: 0.3, hip: [s * 0.12, -0.34, f * 0.1], ...legs(-0.1 + s * 0.1, 0.07, -0.3, 0.9, 0.08 + s * 0.2, 0, 0.16 + f * 0.14) },
      { u: 0.42, hip: [s * 0.08, -0.56, 0.02], hipR: [0.26, 0.08, 0], spine: [0.34, 0, 0], chest: [0.28, 0, 0], head: [0.34, 0, 0], ...prop, ...legs(-0.12 + s * 0.1, 0.02, -0.44, 1.4, 0.1 + s * 0.2, 0, 0.28 + f * 0.06) },
      { u: 0.54, hip: [s * 0.06, -0.5, 0.02], hipR: [0.22, 0.06, 0], spine: [0.3, 0, 0], chest: [0.22, 0, 0], head: [0.1, 0, 0], ...prop },
      { u: 0.66, hip: [s * 0.06, -0.53, 0.04], hipR: [0.28, 0.04, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [-0.16, 0, 0], ...prop, ...legs(-0.12 + s * 0.1, 0.02, -0.44, 1.35, 0.1 + s * 0.2, 0, 0.28 + f * 0.06) },
      { u: 0.84, hip: [s * 0.03, -0.24, 0.08], hipR: [0.2, 0, 0], spine: [0.18, 0, 0], chest: [0.1, 0, 0], head: [-0.24, 0, 0], ...legs(-0.09, 0, -0.34, 0.6, 0.08, 0, 0.26) },
      { u: 0.94, hip: [0, -0.12, 0.03], hipR: [0.06, -0.1, 0], spine: [0.08, 0, 0], chest: [0.04, 0, 0], ...legs(-0.06, 0.04, -0.24, 0.2, 0.05, 0, 0.22) },
    ] }; },
  // kippt über die eigenen Füße, fängt sich mit einer Hand am Boden und rutscht auf drei Punkten aus, wie eine Katze
  shade: (p) => { const { f, s } = p, side = s < -0.5 ? -1 : 1; return { o: REEL, k: [
    jar(0.07, p, 1.4, 0.12, 1.3, { R: [-0.8, 0.1, 0.1], dR: [-0.6, 0.7, 0.2], L: [0.8, 0.16, 0.2], dL: [0.6, 0.7, 0.2], ...legs(-0.05, 0.08, -0.1 + f * 0.2, 0.4, 0.05, 0, 0.1) }),
    jar(0.2, { ...p, t: p.t * 2.2 }, 1.2, 0.3, 0.2, { R: [-0.7, -0.2, -0.2], dR: [-0.6, 0.3, -0.5], L: [0.7, -0.2, 0.2], dL: [0.6, 0.4, 0.6], ...legs(-0.08 + s * 0.12, 0, -0.16 + f * 0.24, 0.3, 0.06 + s * 0.1, 0.07, 0.06 + f * 0.1, 0.2) }),
    { u: 0.36, hip: [side * 0.04, -0.52, -0.06], hipR: [0.36, 0.2 * side, 0.05 * side], spine: [0.44, 0.1 * side, 0.08 * side], chest: [0.28, 0.16 * side, 0.12 * side], head: [-0.2, 0, 0], R: [-0.4, -0.86, 0.36], dR: [-0.7, 0.05, 0.7], L: [0.84, 0.06, -0.24], dL: [0.6, 0.6, -0.5], ...legs(-0.16, 0, -0.22, 0.8, 0.22, 0, 0.24) },
    { u: 0.5, hip: [side * 0.05, -0.62, -0.08], hipR: [0.42, 0.24 * side, 0.05 * side], spine: [0.48, 0.1 * side, 0.1 * side], chest: [0.3, 0.2 * side, 0.14 * side], head: [-0.4, 0, 0], R: [-0.4, -0.84, 0.38], dR: [-0.7, 0.05, 0.7], L: [0.8, 0.24, -0.4], dL: [0.4, 0.7, -0.6], ...legs(-0.18, 0, -0.26, 1.1, 0.28, 0, 0.3) },
    { u: 0.68, hip: [side * 0.03, -0.56, -0.04], hipR: [0.4, 0.1 * side, 0], spine: [0.44, 0.05, 0.05 * side], chest: [0.24, 0.1 * side, 0.08 * side], head: [-0.54, 0, 0], R: [-0.4, -0.84, 0.4], dR: [-0.7, 0.05, 0.7], L: [0.76, 0.1, -0.36], dL: [0.4, 0.6, -0.7], ...legs(-0.18, 0, -0.28, 1.1, 0.28, 0, 0.3) },
    { u: 0.86, hip: [0, -0.3, 0.05], hipR: [0.2, -0.2, 0], spine: [0.22, 0, 0], chest: [0.1, 0.1, 0], head: [-0.26, 0, 0], ...legs(-0.08, 0.06, -0.3, 0.5, 0.12, 0, 0.27) },
  ] }; },
  // drei trippelnde Schritte unter dem langen Rock, der Stab fängt sie, die Hand geht an die Stirn
  arcanist: (p, h) => { const { f, s } = p, prop: Partial<Key> = h === 'staff' ? { R: [-0.3, 0.06, 0.62], dR: [0.05, 0.84, -0.5] } : {}, brow: Partial<Key> = h === 'staff' ? { L: [-0.02, 0.14, 0.42], dL: [-0.4, 0.6, -0.5] } : { L: [0.3, -0.34, 0.56], dL: [0, 0.5, 0.86] };
    return { o: REEL, k: [
      jar(0.07, p, 1.3, 0.05, 1.3, { L: [0.76, 0.1, 0.24], dL: [0.6, 0.7, 0.3], ...(h === 'staff' ? { R: [-0.6, -0.1, 0.36], dR: [-0.34, 0.92, 0.1] } : {}), ...legs(-0.04, 0, -0.06, 0.1, 0.05 + s * 0.12, 0.05, 0.08 + f * 0.16) }),
      jar(0.18, p, 1.2, 0.12, 0.4, { L: [0.66, -0.2, 0.3], ...legs(-0.05 + s * 0.12, 0.05, -0.1 + f * 0.12, 0.2, 0.06 + s * 0.2, 0, 0.08 + f * 0.22) }),
      jar(0.31, { f: f * 0.6, s: s * 0.8, t: -p.t * 0.5 }, 1.1, 0.16, -0.4, { ...(h === 'staff' ? { R: [-0.32, -0.1, 0.62], dR: [0, 0.98, 0.1] } : {}), L: [0.6, -0.36, 0.34], ...legs(-0.06 + s * 0.22, 0, -0.14 + f * 0.24, 0.1, 0.06 + s * 0.2, 0.02, 0.08 + f * 0.2) }),
      { u: 0.46, hip: [-0.05 + s * 0.08, -0.2, 0.05 + f * 0.05], hipR: [0.18, -0.14, 0.05], spine: [0.24, -0.06, 0.06], chest: [0.22, -0.08, 0.06], head: [0.34, 0.05, 0.1], ...prop, ...brow, ...legs(-0.06 + s * 0.22, 0, -0.14 + f * 0.24, 0.1, 0.06 + s * 0.2, 0, 0.1 + f * 0.14) },
      { u: 0.68, hip: [-0.06 + s * 0.06, -0.17, 0.05 + f * 0.04], hipR: [0.15, -0.1, 0.05], spine: [0.2, -0.05, 0.05], chest: [0.16, -0.06, 0.04], head: [0.22, 0, -0.08], ...prop, ...brow, ...legs(-0.06 + s * 0.2, 0, -0.14 + f * 0.22, 0.1, 0.06 + s * 0.2, 0, 0.1 + f * 0.14) },
      { u: 0.86, hip: [0, -0.04, 0], hipR: [0, 0, 0], spine: [-0.02, 0, 0], chest: [-0.08, 0, 0], head: [-0.1, 0, 0], L: [0.36, -0.44, 0.46], ...legs(-0.03 + s * 0.08, 0.04, -0.1 + f * 0.08, 0.1, 0.03 + s * 0.08, 0, 0.12 + f * 0.05) },
    ] }; },
  // die Knie geben nach, er hängt sich mit dem ganzen Gewicht an den Stab, der Kopf sinkt, und zieht sich daran wieder herauf
  soulcaller: (p, h) => { const { f, s } = p, hang: Partial<Key> = h === 'staff' ? { R: [-0.18, 0.4, 0.5], dR: [0.05, 0.5, -0.86], L: [0.06, -0.24, 0.62], dL: [-0.5, 0.6, 0.5] } : { L: [0.3, -0.36, 0.52] };
    return { o: REEL, k: [
      jar(0.08, p, 1.1, 0.1, 1, { L: [0.62, -0.3, 0.2], ...legs(-0.05, 0, -0.1, 0.1, 0.06 + s * 0.14, 0.06, 0.1 + f * 0.16) }),
      jar(0.22, { ...p, f: f * 0.6 + 0.3 }, 1.2, 0.24, -0.2, { ...(h === 'staff' ? { R: [-0.24, 0.1, 0.6], dR: [0, 0.94, -0.3] } : {}), ...legs(-0.07 + s * 0.12, 0.05, -0.18 + f * 0.1, 0.3, 0.08 + s * 0.2, 0, 0.1 + f * 0.2) }),
      { u: 0.4, hip: [s * 0.08 - 0.03, -0.42, 0.06], hipR: [0.36, -0.08, 0.04], spine: [0.44, 0, 0.05], chest: [0.34, 0.05, 0.05], head: [0.5, 0, 0.1], ...hang, ...legs(-0.09 + s * 0.16, 0, -0.24 + f * 0.1, 0.8, 0.1 + s * 0.2, 0, 0.14 + f * 0.16) },
      { u: 0.56, hip: [s * 0.08 + 0.03, -0.46, 0.05], hipR: [0.38, -0.04, -0.03], spine: [0.46, 0, -0.04], chest: [0.34, 0, -0.05], head: [0.54, 0, -0.12], ...hang },
      { u: 0.74, hip: [s * 0.04, -0.3, 0.06], hipR: [0.28, 0, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [0.1, 0, 0], ...hang, ...(h === 'staff' ? { R: [-0.2, 0.2, 0.56], dR: [0.04, 0.68, -0.73] } : {}), ...legs(-0.08 + s * 0.12, 0, -0.24 + f * 0.1, 0.6, 0.09 + s * 0.16, 0, 0.16 + f * 0.1) },
      { u: 0.9, hip: [0, -0.12, 0.02], hipR: [0.1, 0, 0], spine: [0.14, 0, 0], chest: [0.08, 0, 0], head: [-0.06, 0, 0], ...legs(-0.05, 0.04, -0.14, 0.2, 0.05, 0, 0.16) },
    ] }; },
};

// ---------------------------------------------------------------- Aufstehen: beginnt kniend, wie `downed` endet
const RISE = { phased: false, dur: 0.8, fullBody: true, blend: 0.12 } as const, knee: Key = { u: 0, hip: [0, -0.5, -0.06], hipR: [0.22, 0.1, 0], spine: [0.36, 0, 0], chest: [0.34, 0.1, 0], head: [0.42, 0, 0], L: [0, -0.62, 0.34], two: 0, fR: [-0.1, 0.03, -0.46, 1.45], fL: [0.12, 0, 0.24] };
const rises: Record<ClassId, (h: Hold) => Move> = {
  // stemmt sich mit einem Ruck auf das vordere Bein und schlägt die Waffe wieder in den Stand
  guardian: (h) => ({ o: RISE, k: [h === 'shield' ? { ...knee, L: [0.3, -0.36, 0.6], dL: [0.4, 0.1, 0.9] } : h === 'both' ? { ...knee, two: 1, R: [-0.2, -0.1, 0.68], dR: [-0.7, 0.6, -0.4] /* neben dem Helm, auch mit breiter Klinge */ } : knee,
    { u: 0.22, hip: [0, -0.55, 0.05], hipR: [0.4, 0.05, 0], spine: [0.46, 0, 0], chest: [0.28, 0, 0], head: [0, 0, 0], ...(h === 'both' ? { two: 1, R: [-0.18, 0, 0.68], dR: [-0.62, 0.64, -0.44] } : { R: [-0.4, -0.7, 0.4], dR: [0, -0.1, 1], L: [0.1, -0.3, 0.7], dL: [0.1, 0.3, 0.95] }), fR: [-0.1, 0.03, -0.44, 1.4], fL: [0.12, 0, 0.26] },
    { u: 0.45, hip: [0, -0.26, 0.16], hipR: [0.3, 0, 0], spine: [0.24, 0, 0], chest: [0.06, 0, 0], head: [-0.36, 0, 0], fR: [-0.1, 0.07, -0.2, 0.9], fL: [0.12, 0, 0.28] },
    { u: 0.66, hip: [0, 0, 0.03], hipR: [-0.08, -0.1, 0], spine: [-0.16, 0, 0], chest: [-0.26, 0, 0], head: [-0.24, 0, 0], ...(h === 'both' ? { two: 1, R: [-0.12, 0.24, 0.6], dR: [0, 0.99, 0.1] } : { R: [-0.72, -0.06, 0.24], dR: [-0.5, 0.86, 0.2], L: [0.5, -0.06, 0.6], dL: [0.6, 0.3, 0.74] }), fR: [-0.12, 0, -0.1, 0.1], fL: [0.12, 0, 0.2] },
    { u: 0.84, hip: [0, -0.17, 0.02], hipR: [0.08, -0.2, 0], spine: [0.1, 0.05, 0], chest: [0.04, 0.1, 0], head: [0, 0, 0], ...(h === 'both' ? { two: 1 } : { L: [0.02, -0.34, 0.66], dL: [0.1, 0.05, 1] }), fR: [-0.08, 0, -0.2], fL: [0.08, 0, 0.22] }] }),
  // stößt sich mit der Hand ab und schnellt aus der Hocke in die Lauer
  shade: () => ({ o: RISE, k: [knee,
    { u: 0.2, hip: [0, -0.6, -0.04], hipR: [0.44, 0.2, 0], spine: [0.5, 0.05, 0], chest: [0.3, 0.1, 0], head: [-0.1, 0, 0], R: [-0.4, -0.8, 0.4], dR: [-0.6, 0.05, 0.8], L: [0.6, -0.3, -0.2], dL: [0.4, 0.3, -0.7], two: 0, fR: [-0.14, 0, -0.36, 1.3], fL: [0.14, 0, 0.22] },
    { u: 0.42, hip: [0, -0.04, 0.02], hipR: [0.02, -0.4, 0], spine: [-0.08, -0.16, 0], chest: [-0.12, -0.3, 0], head: [-0.1, 0.4, 0], R: [-0.8, 0.1, 0.1], dR: [-0.7, 0.6, -0.2], L: [0.7, 0.2, 0.4], dL: [0.5, 0.8, 0.2], two: 0, fR: [-0.12, 0.16, -0.24, 0.9], fL: [0.1, 0.12, 0.12, 0.3], root: [0, 0, 0, 0.1, 0] },
    { u: 0.64, hip: [0, -0.44, 0.02], hipR: [0.3, -0.34, 0], spine: [0.32, 0, 0], chest: [0.16, 0.1, 0], head: [-0.36, 0, 0], R: [-0.7, -0.36, -0.1], dR: [-0.4, 0.2, -0.8], L: [0.2, -0.2, 0.72], dL: [-0.5, 0.5, 0.7], two: 0, fR: [-0.12, 0, -0.34, 0.6, -0.2], fL: [0.1, 0, 0.3], root: [0, 0, 0, 0, 0] },
    { u: 0.86, hip: [0, -0.22, 0], fR: [-0.05, 0, -0.27, 0.1], fL: [0.04, 0, 0.26], root: [0, 0, 0, 0, 0] }] }),
  // wird leicht: Brust und Kinn steigen zuerst, die Füße folgen, sie sinkt zurück auf den Boden
  arcanist: (h) => ({ o: RISE, k: [knee,
    { u: 0.2, hip: [0, -0.46, 0], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.1, 0, 0], head: [0.1, 0, 0], ...(h === 'staff' ? { R: [-0.3, -0.2, 0.6], dR: [0.05, 0.98, 0.18] } : {}), L: [0.4, -0.5, 0.3], dL: [0.4, 0.2, 0.8], two: 0, fR: [-0.09, 0.03, -0.42, 1.4], fL: [0.1, 0, 0.2] },
    { u: 0.52, hip: [0, 0.04, 0], hipR: [-0.08, 0, 0], spine: [-0.14, 0, 0], chest: [-0.26, 0, 0], head: [-0.3, 0, 0], ...(h === 'staff' ? { R: [-0.4, 0.06, 0.56], dR: [-0.05, 1, 0.05] } : {}), L: [0.66, 0.06, 0.34], dL: [0.5, 0.8, 0.2], two: 0, fR: [-0.02, 0.05, -0.1, 0.8], fL: [0.03, 0.03, 0.02, 0.7], root: [0, 0, 0, 0.09, 0] },
    { u: 0.72, hip: [0, 0.02, 0], spine: [-0.08, 0, 0], chest: [-0.16, 0, 0], head: [-0.16, 0, 0], L: [0.6, -0.1, 0.4], dL: [0.4, 0.8, 0.4], two: 0, fR: [-0.02, 0.01, -0.09, 0.4], fL: [0.03, 0.01, 0.08, 0.3], root: [0, 0, 0, 0.03, 0] },
    { u: 0.88, hip: [0, -0.08, 0], spine: [0.05, 0, 0], chest: [0.02, 0, 0], head: [0.04, 0, 0], fR: [-0.01, 0, -0.08], fL: [0.02, 0, 0.13], root: [0, 0, 0, 0, 0] }] }),
  // die Geister ziehen ihn hoch: erst hängt er in den Schultern, dann merkt er, dass er steht
  soulcaller: (h) => ({ o: RISE, k: [knee,
    { u: 0.24, hip: [0, -0.5, 0.02], hipR: [0.3, 0, 0.04], spine: [0.46, 0, 0.04], chest: [0.34, 0, 0.05], head: [0.56, 0, 0.12], two: 0, L: [0.2, -0.7, 0.3], fR: [-0.1, 0.03, -0.44, 1.4], fL: [0.12, 0, 0.24] },
    { u: 0.5, hip: [0, -0.12, 0.05], hipR: [0.02, 0, -0.04], spine: [0.06, 0, -0.05], chest: [-0.14, 0, -0.06], head: [0.5, 0, -0.14], ...(h === 'staff' ? { R: [-0.4, -0.3, 0.46], dR: [-0.06, 0.98, 0.14] } : {}), two: 0, L: [0.46, -0.6, 0.16], fR: [-0.06, 0.06, -0.22, 0.8], fL: [0.08, 0, 0.16] },
    { u: 0.7, hip: [0, -0.02, 0], hipR: [-0.02, 0, 0.03], spine: [0, 0, 0.04], chest: [-0.12, 0, 0.04], head: [0.1, 0, 0.08], two: 0, L: [0.44, -0.44, 0.3], fR: [-0.04, 0, -0.12, 0.2], fL: [0.05, 0, 0.14] },
    { u: 0.88, hip: [0, -0.14, 0.01], hipR: [0.06, 0, 0], spine: [0.14, 0, 0], chest: [0.08, 0, 0], head: [-0.04, 0, 0], fR: [-0.03, 0, -0.12], fL: [0.03, 0, 0.15] }] }),
};

// ---------------------------------------------------------------- Jubel: gehalten, der Leib atmet und wiegt sich darin
const pose = (k: Omit<Key, 'u'>, add: NonNullable<Clip['add']>): Move => ({ k: [{ u: 0, ...k }, { u: 1, ...k }], o: { phased: false, dur: 2.4, loop: true, blend: 0.42, add } });
const S = Math.sin, wins: Record<ClassId, (h: Hold) => Move[]> = {
  guardian: (h) => [
    h === 'both' // Waffe aufgepflanzt, beide Hände darauf, das Kinn oben
      ? pose({ hip: [0, -0.02, 0], hipR: [0, -0.04, 0], spine: [-0.02, 0, 0], chest: [-0.1, 0, 0], head: [-0.2, 0.05, 0], two: 1, R: [-0.12, -0.1, 0.6], dR: [0.02, 0.99, 0.1], fR: [-0.14, 0, -0.04, 0, -0.3], fL: [0.14, 0, 0.06, 0, 0.3] }, (p, t) => { const b = S(t * 2.1); p[C.chest]! -= b * 0.04; p[C.R + 1]! += b * 0.012; p[C.head]! += S(t * 2.1 - 0.7) * 0.03; p[C.head + 1]! += S(t * 0.7) * 0.22; })
      : pose({ hip: [0.02, -0.03, 0], hipR: [0, -0.2, -0.02], spine: [-0.04, 0.05, 0], chest: [-0.14, 0.1, 0.03], head: [-0.28, 0.1, 0], two: 0, R: [-0.24, 0.93, 0.16], dR: [0.02, 1, 0.06], ...(h === 'shield' ? { L: [0.16, -0.34, 0.6], dL: [0.3, 0.1, 0.95] } : {}), fR: [-0.1, 0, -0.14, 0, -0.25], fL: [0.08, 0, 0.16] }, (p, t) => { const b = S(t * 2.6), k = Math.max(0, S(t * 5.2)); p[C.R + 1]! += k * 0.06 - 0.03; p[C.hip + 1]! -= k * 0.02; p[C.chest]! -= b * 0.04; p[C.dR]! += S(t * 5.2 + 0.6) * 0.06; p[C.head + 1]! += S(t * 0.8) * 0.16; }),
  ],
  // eine Klinge auf der Schulter, das Gewicht auf einem Bein, der Kopf schief; oder die Verneigung mit ausgestellten Klingen
  shade: () => [
    pose({ hip: [-0.09, -0.05, 0], hipR: [0, -0.36, 0.09], spine: [0.02, 0.08, -0.1], chest: [-0.04, 0.12, -0.08], head: [0.04, 0.1, 0.16], two: 0, R: [-0.3, 0.04, 0.34], dR: [-0.1, 0.5, -0.86], L: [0.36, -0.56, 0.1], dL: [0.2, -0.6, 0.7], fR: [-0.06, 0, -0.08, 0, -0.3], fL: [0.12, 0, 0.2, 0, 0.35] }, (p, t) => { p[C.dR + 1]! += Math.max(0, S(t * 3.1)) * 0.3; p[C.R + 1]! += Math.max(0, S(t * 3.1)) * 0.04; p[C.chest]! -= S(t * 1.9) * 0.03; p[C.hip]! += S(t * 1.1) * 0.012; p[C.head + 2]! += S(t * 1.1 - 0.5) * 0.05; p[C.head + 1]! += S(t * 0.9) * 0.18; }),
    pose({ hip: [0, -0.2, -0.05], hipR: [0.36, -0.1, 0], spine: [0.3, 0, 0], chest: [0.14, 0, 0], head: [-0.1, 0, 0], two: 0, R: [-0.86, 0, -0.06], dR: [-0.8, 0.5, -0.2], L: [0.86, 0.04, 0], dL: [0.8, 0.5, -0.2], fR: [-0.05, 0, -0.36, 0.4, -0.3], fL: [0.04, 0, 0.2] }, (p, t) => { const b = S(t * 1.8); p[C.spine]! += b * 0.05; p[C.hip + 1]! -= b * 0.015; p[C.R + 1]! += S(t * 1.8 - 0.5) * 0.04; p[C.L + 1]! += S(t * 1.8 - 0.7) * 0.04; p[C.head]! -= S(t * 1.8 - 0.4) * 0.08; }),
  ],
  // hebt die offene Hand, als stünde darauf die Sonne, den Stab weit von sich
  arcanist: (h) => [pose({ hip: [0.04, 0, 0], hipR: [0, 0.14, -0.05], spine: [-0.05, 0.03, 0.05], chest: [-0.12, 0.05, 0.04], head: [-0.2, 0.2, 0.04], two: 0, ...(h === 'staff' ? { R: [-0.56, -0.14, 0.44], dR: [-0.16, 0.98, 0.05] } : {}), L: [0.46, 0.46, 0.5], dL: [0.1, 0.98, 0.1], fR: [-0.02, 0, -0.1], fL: [0.03, 0, 0.1] }, (p, t) => { p[C.L + 1]! += S(t * 1.7) * 0.05; p[C.L]! += S(t * 1.1) * 0.04; p[C.chest]! -= S(t * 1.7) * 0.025; p[C.head + 1]! += S(t * 1.1) * 0.08; p[C.hip]! += S(t * 0.8) * 0.02; })],
  // die Hand am Herzen, den Kopf gesenkt, er dankt den Geistern und wiegt sich dabei
  soulcaller: (h) => [pose({ hip: [0, -0.06, 0], hipR: [0.06, 0, 0], spine: [0.14, 0, 0], chest: [0.06, 0, 0], head: [0.22, 0.05, 0.05], two: 0, ...(h === 'staff' ? { R: [-0.28, -0.2, 0.56], dR: [0.04, 0.99, 0.08], L: [-0.1, -0.2, 0.44], dL: [-0.6, 0.6, 0.3] } : {}), fR: [-0.03, 0, -0.1], fL: [0.04, 0, 0.12] }, (p, t) => { const w = S(t * 1.3); p[C.hip]! += w * 0.03; p[C.hipR + 2]! -= w * 0.03; p[C.spine + 2]! += S(t * 1.3 - 0.4) * 0.05; p[C.chest + 2]! += S(t * 1.3 - 0.7) * 0.05; p[C.head + 2]! += S(t * 1.3 - 1.1) * 0.08; p[C.chest]! -= S(t * 1.9) * 0.03; })],
};

const made = new Map<string, readonly Move[]>(), isHero = (k: string): k is ClassId => k in hits;
/** Bewegungen eines Helden für einen Zustand; `null`: Dafür gelten die gemeinsamen */
export function heroic(kind: string, style: StyleId, clip: AnimClip, side: Side): readonly Move[] | null {
  if (!isHero(kind) || (clip !== 'hit' && clip !== 'stagger' && clip !== 'revive' && clip !== 'victory')) return null;
  const h = holdOf(style), way = clip === 'hit' || clip === 'stagger', key = `${kind}|${h}|${clip}|${way ? side : ''}`; let l = made.get(key);
  if (!l) made.set(key, (l = clip === 'hit' ? FROM[side].map((p) => hits[kind](p, h)) : clip === 'stagger' ? FROM[side].map((p) => staggers[kind](p, h)) : clip === 'revive' ? [rises[kind](h)] : wins[kind](h))); return l;
}
