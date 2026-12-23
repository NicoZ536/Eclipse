/** Gemeinsames der ersten sechs Hauptleute: das Glied der Sonnenkette, Reste des geschwärzten Dienstpanzers mit herausgekratztem Sonnenzeichen, Farben, Hilfen für Zusatzteile. Leiber, Ketten und Schlüsselbilder kommen aus dem Werkzeug der Wärter. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { C, type Key, type Pose } from '../anim/pose';
import type { BoneState } from '../anim/biped';
import type { ClipOpt } from '../anim/pose';
import { armFrame, cloth, leather, metal } from '../parts/body';
import { sunMark } from '../parts/gear';
import { PI, lerp, tuck, type Fn } from './bosses_b_parts';
import { fling } from './wardens_a_kit';
import { HIT, bell, jar, raw, seen } from './wardens_b_kit';

/** Glied der Kette zur Sonne: Gold, in dem noch Licht steht. Bei allen Hauptleuten gleich, damit man es wiedererkennt */
export const SUN: Paint = { c: '#e2ae4e', c2: '#ffdc94', raw: true, noise: 0.1, glow: 0.42, ao: false }, SUNHOT: Paint = { c: '#ffe3a2', raw: true, noise: 0, glow: 0.9, ao: false };
/** Dienstpanzer: geschwärzt, kantig, an den Kanten blank gerieben */
export const BLACK = metal('#5b5866', '#44424f', { ...raw, metal: 0.4 }), BLACKL = metal('#8f8c98', '#74717e', { ...raw, metal: 0.45 }), SCAR = metal('#c9c5c6', '#b3aeb4', { raw: true, metal: 0.3, noise: 0.1 }), OLDGOLD = metal('#9d8450', '#7c683f', { ...raw, metal: 0.4 });
export const IRON = metal('#55535d', '#3f3e49', { ...raw, metal: 0.4 }), STEEL = metal('#a3aab2', '#7d858f', { ...raw, metal: 0.5 }), HIDE = leather('#6b4f3b', '#503b2e', raw), HIDEL = leather('#9b7853', '#7d5f42', raw), HIDED = leather('#40332e', '#2f2624', raw), WOOD = leather('#94744f', '#745a3c', { ...raw, noise: 0.35 }), ROPE = leather('#c3aa7c', '#a08558', { ...raw, noise: 0.35 }), LINEN = cloth('#d8ccb0', '#bdaf91', raw), BONE = cloth('#e4d8ba', '#c6b792', { raw: true, noise: 0.14 });

/** Langes Kettenglied in der x-y-Ebene um den lokalen Ursprung: `r` halbe Breite, `l` halbe Länge, `w` Stärke; an der Schweißstelle sitzt ein Eisenstift, die Kerbe darin glüht */
export function sunLink(s: Sculpt, r: number, l: number, w: number, skin: Skin, o: { gap?: number; seg?: number } = {}) {
  const g = o.gap ?? 0, n = 14, at = (t: number): V3 => { const a = lerp(g, 2 * PI - g, t), sa = Math.sin(a), ca = Math.cos(a), k = Math.max(0, l - r); return [sa * r, ca * r + Math.sign(ca) * k * Math.min(1, Math.abs(ca) * 3), 0]; };
  s.tube(Array.from({ length: n + 1 }, (_, i) => at(i / n)), w, SUN, { skin, seg: o.seg ?? 6, steps: 18, caps: g > 0, crease: 28, noOcc: true, hatch: 1.4 });
  for (const t of g > 0 ? [0.25, 0.75] : [0.25]) { const a = at(t - 0.035), b = at(t + 0.035); s.tube([a, b], w * 1.35, BLACKL, { skin, seg: 6, steps: 1, crease: 30, noOcc: true }); s.tube([at(t - 0.012), at(t + 0.012)], w * 1.5, SUNHOT, { skin, seg: 6, steps: 1, noOcc: true, line: false }); }
}
/** Das Zeichen des Dienstherrn auf einer Platte: matte Sonne, quer darüber die Kratzer, mit denen sie es loswerden wollten */
export function scratched(s: Sculpt, fn: Fn, c: [number, number], r: [number, number], skin: Skin, from: V3, lift = 0.03) {
  const plate = fn, one = (x: number) => Math.min(1, Math.max(0, x)); fn = (u, v) => plate(one(u), one(v)); // Zacken und Kratzer greifen über den Rand hinaus, die Platte ist dort nicht erklärt
  sunMark(s, { fn, skin }, c, r, OLDGOLD, { star: true, n: 8, ray: 1.5, from, lift });
  for (const [x, y, k] of [[-0.55, -0.25, 1.35], [-0.05, 0.05, 1.6], [0.5, 0.3, 1.25]] as const) s.crack(fn, [[c[0] + (x - 0.75) * r[0], c[1] + (y + 0.95 * k * 0.8) * r[1]], [c[0] + x * r[0], c[1] + y * r[1]], [c[0] + (x + 0.8) * r[0], c[1] + (y - 0.95 * k * 0.8) * r[1]]], Math.max(0.012, 0.016 * k), SCAR, { skin, from, lift: lift + 0.006 });
}
/** kantiger Querschnitt statt eines Kreises: Winkel → Halbmesserfaktor */ const box = (a: number, n = 5) => 1 / (Math.abs(Math.cos(a)) ** n + Math.abs(Math.sin(a)) ** n) ** (1 / n);
/** Kantige Schulterplatte des Dienstpanzers (links, über s.both oder s.right spiegeln): eine Kappe mit geradem Rand, `lames` Reifen darunter; `mark` trägt das Zeichen */
export function shoulder(s: Sculpt, o: { k?: number; lames?: number; mark?: boolean; p?: Paint; edge?: Paint; bone?: string; up?: number } = {}) {
  const k = o.k ?? 1, p = o.p ?? BLACK, e = o.edge ?? BLACKL, up = o.up ?? 0, sk: Skin = o.bone ?? (() => ['armL', 0.3, 'shL', 0.7]), low = (i: number): Skin => o.bone ?? (() => ['armL', 0.45 + i * 0.15, 'shL', 0.55 - i * 0.15]);
  armFrame(s, () => {
    for (let i = (o.lames ?? 2) - 1; i >= 0; i--) { const y = (-0.075 - i * 0.075) * k; s.plate((u, v) => { const a = lerp(-1.7, 1.7, u), r = (0.128 - i * 0.008) * k * box(a) * (1 + 0.12 * v); return [Math.cos(a) * r, y - v * 0.09 * k, Math.sin(a) * r * 1.08]; }, p, { skin: low(i), inner: true, trimPaint: e, nu: 6, nv: 1, trim: 0.15, from: [0, y, 0], thick: 0.014 * k, crease: 25 }); }
    const cap: Fn = (u, v) => { const a = lerp(-1.95, 1.95, u), t = lerp(0.12, 1, v), r = 0.16 * k * box(a) * (t < 0.62 ? t / 0.62 : 1 + (t - 0.62) * 0.22), top = 0.13 + up; return [Math.cos(a) * r - 0.02 * k, (t < 0.62 ? lerp(top, 0.085, (t - 0.12) / 0.5) : lerp(0.085, -0.055, (t - 0.62) / 0.38)) * k, Math.sin(a) * r * 1.1]; };
    s.plate(cap, p, { skin: sk, trimPaint: e, nu: 8, nv: 4, trim: 0.1, from: [0, -0.05, 0], thick: 0.022 * k, crease: 25, studs: 6, inner: true });
    if (o.mark) scratched(s, cap, [0.5, 0.42], [0.17, 0.24], sk, [0, -0.1, 0], 0.034 * k);
  });
}
/** Kantige Armschiene (links) */
export function bracer(s: Sculpt, o: { k?: number; p?: Paint; edge?: Paint } = {}) {
  const L = s.rig.body.armL, k = o.k ?? 1; s.at(s.rig.at('foreL'), [0, 0, 0.32], 1, () => s.plate((u, v) => { const a = lerp(-2.6, 2.6, u), r = lerp(0.072, 0.055, v) * k * box(a, 4); return [Math.cos(a) * r, -L * lerp(0.12, 0.86, v), Math.sin(a) * r * 1.05]; }, o.p ?? BLACK, { skin: 'foreL', trimPaint: o.edge ?? BLACKL, nu: 7, nv: 2, trim: 0.13, from: [0, -L * 0.5, 0], thick: 0.013, crease: 25, studs: 3 }));
}
/** Kantige Beinschiene mit Knie (links) */
export function shinPlate(s: Sculpt, o: { k?: number; p?: Paint; edge?: Paint } = {}) {
  const a = s.rig.at('shinL'), L = s.rig.body.legL, k = o.k ?? 1, p = o.p ?? BLACK, e = o.edge ?? BLACKL;
  s.plate((u, v) => { const b = lerp(-1.9, 1.9, u), r = lerp(0.1, 0.075, v) * k * box(b, 4); return [a[0] + Math.sin(b) * r, a[1] - 0.05 - v * L * 0.72, a[2] - 0.008 + Math.cos(b) * r * 1.08]; }, p, { skin: 'shinL', trimPaint: e, nu: 7, nv: 2, trim: 0.12, from: [a[0], a[1] - 0.2, 0], thick: 0.014, crease: 25 });
  s.plate((u, v) => { const b = lerp(-1.2, 1.2, u), y = lerp(0.1, -0.09, v), r = (0.115 - 0.05 * Math.abs(v - 0.5)) * k; return [a[0] + Math.sin(b) * r, a[1] + y, a[2] + Math.cos(b) * r * 1.15 + 0.012]; }, p, { skin: ['legL', 'shinL'], trimPaint: e, nu: 4, nv: 2, trim: 0.16, from: a, thick: 0.016, crease: 25 });
}

// ---------------------------------------------------------------- Wandlung
/** Was beim Phasenwechsel abspringt: bis `at` am Platz, danach fliegt es in Richtung `d` davon */
export const shed = (S: BoneState, id: number, host: number, phase: number, t: number, at: number, d: V3, spin = 5) => { if (phase < 2 || t < at) { S.s[id] = 1; return; } if (!fling(S, id, d, t - at, spin)) tuck(S, id, host); };

// ---------------------------------------------------------------- Bewegung
/** Schlag mit Wucht `heft`, danach zittert der Leib nach */
export const blow = (k: Key[], heft = 0.6, o: ClipOpt = {}): { k: Key[]; o: ClipOpt } => ({ k: seen(k), o: { ...HIT, heft, ...(heft > 0.75 ? { add: jar(0.045 * heft) } : {}), ...o } });
/** Bewegung ohne Schlag (Ruf, Pfiff, Griff) */
export const act = (k: Key[], o: ClipOpt = {}): { k: Key[]; o: ClipOpt } => ({ k: seen(k), o: { fullBody: true, blend: 0.18, ...o } });
/** Szene mit fester Dauer; Schlüssel in Sekunden */
export const scene = (dur: number, k: Key[], o: ClipOpt = {}): { k: Key[]; o: ClipOpt } => ({ k: seen(k.map((q) => ({ ...q, u: q.u / dur }))), o: { phased: false, dur, fullBody: true, blend: 0.14, ...o } });
/** Bleibt so liegen oder knien */ export const STAY = { fix: true, hold: true, blend: 0.07 } as const;
/** Haltung über der laufenden Pose, `k` 0..1 */
export const over = (P: Pose, k: number, list: readonly (readonly [number, number])[]) => { if (k > 0) for (const [i, v] of list) P[i]! += v * k; };
export { C, bell, raw };
