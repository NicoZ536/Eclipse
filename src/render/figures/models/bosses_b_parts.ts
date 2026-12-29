/** Werkzeug der drei späten Bosse: gebrochene Platten, Fellkragen, zerfetzte Umhänge, Ketten, Sonnenring, Phasensteuerung. */
import * as THREE from 'three';
import type { V3 } from '../core/rig';
import { type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { glide, type BoneState } from '../anim/biped';
import { C } from '../anim/pose';
import { smoothstep } from '../../../core/math';
import { B } from '../core/rig';
import type { ExtraCtx } from '../model';
import { chainSkin, type CapeShape } from '../parts/gear';

export const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export type Fn = (u: number, v: number) => V3;
/** fester Zufallswert 0..1 */
export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- Bruchkanten
/** Zackenlinie 0..amp mit n Bruchstellen, abwechselnd tief und flach. */
export const jag = (seed: number, amp: number, n: number, base = 0) => (t: number) => { const f = t * n, i = Math.floor(f), k = f - i, h = (j: number) => (j % 2 ? 0.55 + 0.45 * hash(seed + j) : 0.3 * hash(seed + j)); return base + amp * lerp(h(i), h(i + 1), k); };
export interface Cut { /** Einzug je Kante als Anteil der Fläche */ u0?: (v: number) => number; u1?: (v: number) => number; v0?: (u: number) => number; v1?: (u: number) => number }
export const cutFn = (fn: Fn, c: Cut = {}): Fn => (u, v) => fn(lerp(c.u0?.(v) ?? 0, 1 - (c.u1?.(v) ?? 0), u), lerp(c.v0?.(u) ?? 0, 1 - (c.v1?.(u) ?? 0), v));
type Side = 'u0' | 'u1' | 'v0' | 'v1';
/** Platte mit Bruchkante ringsum; nur die heilen Seiten tragen noch ihr Kantenband. Liefert die beschnittene Fläche für Risse. */
export function relic(s: Sculpt, fn: Fn, p: Paint, o: { skin: Skin; from: V3; nu?: number; nv?: number; thick?: number; edge: Paint; trim?: Paint; trimW?: number; sides?: Side[]; cut?: Cut; inner?: boolean; hatch?: number; ridge?: (u: number, v: number) => number }): Fn {
  const g = cutFn(fn, o.cut), th = o.thick ?? 0.016, w = o.trimW ?? 0.1, base = { skin: o.skin, from: o.from, ...(o.hatch !== undefined ? { hatch: o.hatch } : {}) }, nu = o.nu ?? 6, nv = o.nv ?? 3;
  s.plate(g, p, { ...base, nu, nv, trim: 0.05, trimPaint: o.edge, thick: th, raise: 0.0015, inner: !!o.inner, ...(o.ridge ? { ridge: o.ridge } : {}) });
  if (o.trim) for (const q of o.sides ?? []) {
    const strip: Fn = q === 'v0' ? (u, v) => g(u, v * w) : q === 'v1' ? (u, v) => g(u, 1 - w + v * w) : q === 'u0' ? (u, v) => g(u * w, v) : (u, v) => g(1 - w + u * w, v), along = q[0] === 'v';
    s.plate(strip, o.trim, { ...base, nu: along ? nu : 2, nv: along ? 2 : nv, trim: 0.12, thick: th + 0.012, raise: 0.002, ...(o.ridge ? { ridge: (u, v) => o.ridge!(along ? u : q === 'u0' ? u * w : 1 - w + u * w, along ? (q === 'v0' ? v * w : 1 - w + v * w) : v) } : {}) });
  }
  return g;
}

// ---------------------------------------------------------------- Fell
/** Fellkragen als offener Bogen: gestaffelte, grobe Zotteln von a0 bis a1 (Azimut ab vorn), Hals bleibt vorn frei. */
export function pelt(s: Sculpt, p: Paint, tips: Paint, o: { a0: number; a1: number; r: [number, number]; y: number; z?: number; rows: number; n: number; len: number; w: number; skin: Skin; /** Abstand der Reihen nach außen, unten */ step: [number, number]; rise?: number }) {
  const count = s.seg(o.n, 5);
  for (let row = o.rows - 1; row >= 0; row--) for (let i = 0; i < count; i++) {
    const h = hash(i * 3.1 + row * 7.7), a = lerp(o.a0, o.a1, (i + (row % 2 ? 0.5 : 0.05) + (h - 0.5) * 0.3) / count), x = Math.sin(a), z = Math.cos(a), rx = o.r[0] + row * o.step[0], rz = o.r[1] + row * o.step[0] * 0.8, y = o.y - row * o.step[1] + (o.rise ?? 0) * Math.max(0, -z), l = o.len * (0.75 + 0.55 * h) * (1 + row * 0.12), lean = (h - 0.5) * 0.5;
    const at = (d: number, dy: number): V3 => [x * (rx + d) + z * d * lean, y + dy, z * (rz + d) - x * d * lean + (o.z ?? 0)];
    s.horn([at(-0.03, 0.0), at(l * 0.34, l * 0.12), at(l * 0.72, -l * 0.16), at(l * 0.86, -l * 0.62)], o.w * (0.85 + 0.4 * hash(i + row * 5)), row === 0 || h > 0.62 ? tips : p, { skin: o.skin, seg: 5, steps: 3, flat: 0.55, taper: 1.9, crease: 62, noOcc: row > 0 });
  }
}

// ---------------------------------------------------------------- Gestein und Ketten
const UP = new THREE.Vector3(0, 1, 0), nq = new THREE.Vector3();
/** Zeichnet mit +Y entlang der Richtung n, Ursprung in p. */
export function onto(s: Sculpt, p: V3, n: V3, roll: number, fn: () => void) { const q = new THREE.Quaternion().setFromUnitVectors(UP, nq.set(...n).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll)); s.at(p, q, 1, fn); }
/** Schmiedekette entlang einer Punktfolge; Glieder stehen abwechselnd quer. */
export function chainLinks(s: Sculpt, at: (t: number) => V3, n: number, r: number, p: Paint, skin: Skin, /** hängende Kette: Glieder folgen diesen Knochen */ hang?: string[]) {
  const d = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = at(Math.max(0, t - 0.5 / n)), b = at(Math.min(1, t + 0.5 / n)), l = (d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).length() * 0.5 + r * 0.55), q = new THREE.Quaternion().setFromUnitVectors(z, d.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(z, (i % 2) * PI * 0.5 + 0.5)), sk = hang ? hang[Math.min(hang.length - 1, Math.floor(t * hang.length))]! : skin;
    s.at(at(t), q, 1, () => s.tube([0, 1, 2, 3, 4, 5, 6].map((k): V3 => { const w = (k / 6) * 2 * PI; return [Math.sin(w) * r, 0, Math.cos(w) * l]; }), r * 0.36, p, { skin: sk, seg: 4, steps: 6, caps: false, noOcc: true })); }
}

// ---------------------------------------------------------------- Tuch
/** Umhang aus einzelnen Fetzen: oben ein Tuch, nach unten auseinandergerissen. strips: [u0, u1, Länge 0..1]. */
export function tatters(s: Sculpt, names: string[], p: Paint, o: Required<Pick<CapeShape, 'w0' | 'w1' | 'y0' | 'y1' | 'z0' | 'z1'>> & { strips: [number, number, number][]; gap?: number; folds?: number; wrap?: number; hem?: Paint; hemW?: number; wear?: number; nv?: number; lift?: number }) {
  const sk = chainSkin(s.rig, names) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], fo = o.folds ?? 1, wrap = o.wrap ?? 0.12, fold = (u: number, v: number) => fo * (Math.sin(u * PI * 7 + 0.6 + v) * 0.55 + 0.45 * Math.sin(u * PI * 12 + 2 - v * 1.6)) * 0.034 * (0.25 + v);
  const sheet: Fn = (u, v) => { const x = u * 2 - 1; return [x * lerp(o.w0, o.w1, v), lerp(o.y0, o.y1, v) + (1 - v) * 0.02 * (1 - x * x), lerp(o.z0, o.z1, v ** 0.8) + Math.abs(x) ** 2.4 * wrap * (1 - v * 0.5) + fold(u, v) - (o.lift ?? 0)]; };
  o.strips.forEach(([a, b, len], i) => { const g = o.gap ?? 0.05, U = (u: number, v: number) => { const w = v * v * g, sway = 0.03 * Math.sin(i * 2.3 + v * 4) * v; return Math.min(1, Math.max(0, lerp(a + w * (0.4 + hash(i + 3)), b - w * (0.4 + hash(i + 9)), u) + sway)); };
    s.cloth((u, v) => { const q = sheet(U(u, v * len), v * len); return [q[0], q[1], q[2] - (i % 2) * 0.012 * v]; }, p, { skin: (x, y, z, u, v) => sk(x, y, z, U(u, v * len), v * len), nu: Math.max(3, Math.round((b - a) * 20)), nv: Math.max(5, Math.round((o.nv ?? 11) * len)), side: 1, wear: o.wear ?? 0.16, thick: 0.013, crease: 75, ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.05 } : {}), shade: (u, v) => 1 + fold(U(u, v * len), v * len) * -11 - v * 0.16 }); });
}

// ---------------------------------------------------------------- Finsternis
/** Geborstener Sonnenring in der XY-Ebene um c: dunkler Reif in Bögen, Strahlenkranz aus Gold und Violett. */
export function eclipseRing(s: Sculpt, c: V3, R: number, o: { skin: Skin; body: Paint; rays: Paint[]; arcs: [number, number][]; w?: number; ray?: number; n?: number; seam?: Paint }) {
  const w = o.w ?? R * 0.1, at = (a: number, r: number, z = 0): V3 => [c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r, c[2] + z], n = o.n ?? 24;
  for (const [a0, a1] of o.arcs) { const m = Math.max(3, Math.round((a1 - a0) * 3.4)), pts: V3[] = []; for (let i = 0; i <= m; i++) pts.push(at(lerp(a0, a1, i / m), R));
    s.tube(pts, (t) => w * (0.5 + 0.55 * Math.min(1, Math.sin(Math.min(1, Math.max(0, t)) * PI) * 2.2)) * (0.9 + 0.2 * hash(Math.round(t * 9) + a0)), o.body, { skin: o.skin, seg: 6, steps: m * 2, flat: 0.42, crease: 32, noOcc: true });
    if (o.seam) for (const sd of [1, -1]) s.tube(pts.map((_, i) => at(lerp(a0 + 0.08, a1 - 0.08, i / m), R - w * (sd > 0 ? 0.62 : 0.1), sd * w * 0.36)), w * 0.2, o.seam, { skin: o.skin, seg: 4, steps: m * 2, noOcc: true }); } // Glutnaht vorn am Innenrand, hinten mitten auf dem Reif
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + (hash(i) - 0.5) * 0.1; if (!o.arcs.some(([x, y]) => (a > x + 0.05 && a < y - 0.05) || (a + 2 * PI > x + 0.05 && a + 2 * PI < y - 0.05))) continue; const l = (o.ray ?? R * 0.4) * (i % 3 ? 0.35 + 0.35 * hash(i * 1.7) : 0.85 + 0.35 * hash(i)), b = a + 0.12 * (hash(i + 40) - 0.3);
    s.horn([at(a, R + w * 0.5), at((a + b) / 2, R + w * 0.5 + l * 0.5), at(b, R + w * 0.5 + l)], w * (i % 3 ? 0.3 : 0.42), o.rays[i % 3 ? 1 % o.rays.length : 0]!, { skin: o.skin, seg: 4, steps: 2, flat: 0.45, noOcc: true }); }
}

// ---------------------------------------------------------------- Phasen und Zusatzknochen
export interface PhaseBlend { /** 0..1: Phase ≥ 2 */ a: number; /** 0..1: Phase ≥ 3 */ b: number; /** laufender Drehwinkel */ spin: number }
const blends = new WeakMap<BoneState, PhaseBlend>();
/** Weicher Übergang zwischen den Bossphasen je Figur. */
export function phases(c: ExtraCtx): PhaseBlend {
  const A = c.phase >= 2 ? 1 : 0, B = c.phase >= 3 ? 1 : 0; let s = blends.get(c.S); if (!s) { s = { a: A, b: B, spin: 0 }; blends.set(c.S, s); }
  const k = 1 - Math.exp(-2.4 * c.dt); s.a += (A - s.a) * k; s.b += (B - s.b) * k; s.spin += c.dt; return s;
}
/** Weiche Schalter: Wert je Figur und Name, der seinem Ziel nachläuft (Tempo hinauf, hinab in 1/s) */
export function soft() { const all = new WeakMap<object, Map<string, number>>(); return (c: ExtraCtx, key: string, want: number, up = 7, down = up): number => { let m = all.get(c.S); if (!m) all.set(c.S, (m = new Map())); const w = m.get(key), v = w === undefined ? want : w + (want - w) * (1 - Math.exp(-(want > w ? up : down) * c.dt)); m.set(key, v); return v; }; }
const ev = new THREE.Vector3(), ee = new THREE.Euler(0, 0, 0, 'YXZ'), eq = new THREE.Quaternion();
/** Verschiebt, dreht und skaliert einen Zusatzknochen im Rahmen seines Elternknochens. */
export function pose(S: BoneState, i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, k = 1) { S.p[i]!.add(ev.set(x, y, z).applyQuaternion(S.q[i]!)); S.q[i]!.multiply(eq.setFromEuler(ee.set(rx, ry, rz))); S.s[i] = k; }
/** Verborgen: winzig im Körperinneren, damit auch der Tuscherand nicht punktet. */
export function tuck(S: BoneState, i: number, host: number) { S.p[i]!.copy(S.p[host]!); S.s[i] = 0.001; }
export const swell = (t: number, f: number, ph = 0) => Math.sin(t * f + ph);

const up = new THREE.Vector3(), rootQ = new THREE.Quaternion(), arm = new THREE.Vector3(), axis = new THREE.Vector3(), lift = new THREE.Quaternion(), now = new THREE.Quaternion(), pt = new THREE.Vector3();
/** So weit hebt `restHead` die Waffe einer Figur gerade; die Hebung läuft nach, statt umzuschlagen */ const rests = new WeakMap<BoneState, { q: THREE.Quaternion; v: THREE.Vector3 }>();
/** Schwerer Waffenkopf ruht auf dem Boden statt darin: hebt die Waffe um die Faust, bis keiner der Punkte (Waffenrahmen: +Z Schaft, −Y Schneide) unter y = 0 liegt. Berücksichtigt Sturz und Drehung der ganzen Figur. `press` 0..1 drückt sie umgekehrt bis auf den Boden (Einschlag); nur aus Bodennähe, denn über Kopf schlüge die Drehachse um und risse den erhobenen Hammer in einem Bild herum. */
export function restHead(c: ExtraCtx, pts: readonly V3[], press = 0) {
  const S = c.S, P = c.P, q = now.copy(S.q[B.wpnR]!), p = S.p[B.wpnR]!, LL = c.rig.body.legU + c.rig.body.legL, o = C.root, py = P[o + 4]! * LL;
  rootQ.setFromEuler(ee.set(P[o + 1]!, P[o]!, P[o + 2]!)).invert(); up.set(0, 1, 0).applyQuaternion(rootQ); const high = (v: THREE.Vector3) => up.dot(v) - up.y * py + py + P[o + 3]! * LL;
  if (press > 0) { let low = 9; for (const a of pts) low = Math.min(low, high(pt.set(...a).applyQuaternion(q).add(p))); press *= 1 - smoothstep((low - 0.35) / 0.65); if (press < 0.001) press = 0; }
  for (let i = 0; i < 3; i++) {
    let low = press > 0 ? 9 : 0, k = -1; pts.forEach((a, j) => { const y = high(pt.set(...a).applyQuaternion(q).add(p)); if (y < low) { low = y; k = j; } }); if (k < 0) break;
    arm.set(...pts[k]!).applyQuaternion(q); axis.crossVectors(arm, up); const r = axis.length(); if (r < 0.05) break; q.premultiply(lift.setFromAxisAngle(axis.divideScalar(r), Math.max(-0.4, Math.min(0.5, (low > 0 ? press : 1) * (0.004 - low) / r))));
  }
  let r = rests.get(S); if (!r) rests.set(S, (r = { q: new THREE.Quaternion(), v: new THREE.Vector3() })); glide(r.q, r.v, q.multiply(lift.copy(S.q[B.wpnR]!).invert()), c.dt, 50); S.turnWeapon(r.q);
}
