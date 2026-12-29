/** Werkzeug der vier Wärter aus Heiligtum und Aschelande: Leib aus Querschnitten, Ketten und Leinen aus Zusatzknochen, hängende und wachsende Teile, Hilfen für Schlüsselbilder. */
import * as THREE from 'three';
import { wrapAngle } from '../../../core/math';
import { B, type V3 } from '../core/rig';
import type { Paint, Ring, Sculpt, Skin } from '../core/sculpt';
import type { BoneState } from '../anim/biped';
import { C, type Key, type Pose } from '../anim/pose';
import type { ExtraCtx } from '../model';
import { PI, lerp, tuck } from './bosses_b_parts';

export const raw = { raw: true, noise: 0.25 };
export const ICE: Paint = { c: '#8cc0dd', c2: '#dceff7', raw: true, noise: 0.12, stipple: true, glow: 0.14, ao: false };
export const ramp = (u: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); };
/** steigt von a bis b, fällt von c bis d */
export const bell = (u: number, a: number, b: number, c: number, d: number) => ramp(u, a, b) * (1 - ramp(u, c, d));
/** Merker je lebender Figur */
export const store = <T>(make: () => T) => { const m = new WeakMap<object, T>(); return (k: object): T => { let v = m.get(k); if (!v) m.set(k, (v = make())); return v; }; };
/** Fortschritt der Verwandlung 0..1: beginnt `at` Sekunden nach dem Phasenwechsel und dauert `len` */
export const change = (c: ExtraCtx, at: number, len = 0.35) => (c.phase < 2 ? 0 : ramp(c.act === 'phase' ? c.at : c.pt, at, at + len));

// ---------------------------------------------------------------- Leib
/** Höhenlinie: Lage 0 (Hüfte) bis 1 (Schulter), halbe Breite, Tiefe vorn und hinten */ export type Row = [number, number, number, number];
export function trunkOf(Y: (t: number) => number, T: Row[], e = 0.88) {
  return (a: number, t: number, g = 0): V3 => { let i = 0; while (i < T.length - 2 && t > T[i + 1]![0]) i++; const p = T[i]!, q = T[i + 1]!, k = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), m = k * k * (3 - 2 * k), sa = Math.sin(a), ca = Math.cos(a); return [Math.sign(sa) * Math.abs(sa) ** e * (lerp(p[1], q[1], m) + g), Y(t), Math.sign(ca) * Math.abs(ca) ** e * ((ca > 0 ? lerp(p[2], q[2], m) : lerp(p[3], q[3], m)) + g)]; };
}
export const drawTrunk = (s: Sculpt, Y: (t: number) => number, T: Row[], p: Paint, folds = 0.2, skin: Skin = ['hips', 'spine', 'chest']) => s.loft(T.map(([t, x, z, b]): Ring => ({ p: [0, Y(t), 0], r: [x, z], back: b, n: 2.25 })), p, { skin, seg: 18, flat: true, caps: 'end', crease: 50, hatch: 0.1, shade: (a) => 0.92 + folds * Math.abs(Math.sin(a * 6)) });
/** Reif um eine senkrechte Achse: [Höhe, Halbmesser] */
export const ring = (s: Sculpt, c: V3, rows: [number, number][], p: Paint, skin: Skin, o: { k?: number; seg?: number; caps?: boolean | 'start' | 'end'; crease?: number; inner?: boolean } = {}) => s.loft(rows.map(([y, r]): Ring => ({ p: [c[0], c[1] + y, c[2]], r: [r, r * (o.k ?? 1)] })), p, { skin, seg: o.seg ?? 9, flat: true, crease: o.crease ?? 32, caps: o.caps ?? false, noOcc: true, ...(o.inner ? { inner: true } : {}) });

// ---------------------------------------------------------------- Schlüsselbilder
/** Waffenrichtungen stehen in den Clips so, wie man sie sieht (−Y = Boden); die Pose rechnet im Brustsystem, darum wird die Beugung herausgedreht */
export const seen = (keys: Key[]): Key[] => { const bow = { hipR: 0, spine: 0, chest: 0 }; return keys.map((k) => { for (const n of ['hipR', 'spine', 'chest'] as const) if (k[n]) bow[n] = k[n]![0]; const p = bow.hipR + bow.spine + bow.chest, c = Math.cos(p), s = Math.sin(p), f = ([x, y, z]: V3): V3 => [x, y * c + z * s, z * c - y * s]; return { ...k, ...(k.dR ? { dR: f(k.dR) } : {}), ...(k.dL ? { dL: f(k.dL) } : {}) }; }); };
/** Nachzittern des Leibs nach hartem Aufprall */
export const jar = (amp: number, from = 1.06) => (p: Pose, _t: number, u: number) => { if (u < from || u > from + 1) return; const k = amp * Math.exp(-(u - from) * 5) * Math.min(1, (u - from) * 30); /* setzt weich ein, sonst springt der Kopf */ p[C.chest]! += Math.sin(u * 60) * k; p[C.head]! += Math.sin(u * 66 + 1) * k; p[C.R + 1]! += Math.sin(u * 71) * k * 0.6; };
/** schwerer Atem */
export const pant = (p: Pose, t: number, k: number, f = 3.1) => { const b = Math.sin(t * f); p[C.chest]! += 0.07 * b * k; p[C.spine]! += 0.025 * b * k; p[C.head]! += 0.05 * Math.sin(t * f - 0.8) * k; p[C.L + 1]! += 0.03 * b * k; };
export const tremble = (p: Pose, t: number, k: number) => { p[C.chest]! += Math.sin(t * 41) * 0.02 * k; p[C.head]! += Math.sin(t * 47 + 1) * 0.03 * k; p[C.R + 1]! += Math.sin(t * 53) * 0.015 * k; };
export const HIT = { strike: true, fullBody: true, gaze: 0.7, blend: 0.2 } as const;

// ---------------------------------------------------------------- Zusatzknochen
const v = new THREE.Vector3(), ax = new THREE.Vector3(), face = new THREE.Vector3(), want = new THREE.Vector3(), side = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
/** Dreht die Waffe um ihren Schaft, bis ihr Rücken (+Y am Knochen) nach `up` zeigt, dazu `roll`. Folgt der eigenen letzten Lage, damit nichts umschlägt; `hold` hält sie fest */
export function rollWeapon() {
  const was = store(() => new THREE.Vector3()), angle = (a: THREE.Vector3) => Math.atan2(side.crossVectors(face, a).dot(ax), face.dot(a));
  return (c: ExtraCtx, up: V3, roll = 0, hold = false) => {
    const wq = c.S.q[B.wpnR]!, w = was(c.S); ax.set(0, 0, 1).applyQuaternion(wq); face.set(0, 1, 0).applyQuaternion(wq); want.set(up[0], up[1], up[2]); want.addScaledVector(ax, -want.dot(ax)); const goal = want.lengthSq() > 0.01 ? angle(want) + roll : roll; let r = goal;
    if (w.lengthSq() > 0) { want.copy(w).addScaledVector(ax, -w.dot(ax)); if (want.lengthSq() > 0.02) { const a = angle(want); r = a + (hold ? 0 : wrapAngle(goal - a) * (1 - Math.exp(-16 * c.dt))); } }
    wq.multiply(q.setFromAxisAngle(zAxis, r)); w.set(0, 1, 0).applyQuaternion(wq);
  };
}
/** Hängendes Teil: bleibt im Lot und pendelt träge gegen die Bewegung seines Aufhängepunkts; `tip` neigt es zusätzlich (nicken, rollen) */
export function hanging(k = 80, d = 5) {
  const mem = store(() => ({ x: NaN, z: 0, ax: 0, az: 0, vx: 0, vz: 0 }));
  return (c: ExtraCtx, id: number, at: THREE.Vector3, yaw = 0, tipX = 0, tipZ = 0) => {
    const m = mem(c.S), h = Math.min(c.dt, 0.033), first = Number.isNaN(m.x), vx = first || h < 1e-4 ? 0 : (at.x - m.x) / h, vz = first || h < 1e-4 ? 0 : (at.z - m.z) / h; m.x = at.x; m.z = at.z;
    const cap = (a: number) => Math.max(-0.7, Math.min(0.7, a)); m.vx += ((cap(vx * 0.12) - m.ax) * k - m.vx * d) * h; m.vz += ((cap(vz * 0.12 + c.speed * 0.25) - m.az) * k - m.vz * d) * h; m.ax += m.vx * h; m.az += m.vz * h;
    c.S.p[id]!.copy(at); c.S.q[id]!.setFromEuler(e.set(m.az + tipX, yaw, -m.ax + tipZ)); c.S.s[id] = 1;
  };
}
/** Größe eines Zusatzknochens; unter 0,03 verschwindet er im Wirt */
export const size = (S: BoneState, id: number, k: number, host: number) => { if (k < 0.03) tuck(S, id, host); else S.s[id] = k; };

/** Kette oder Leine: Knochen in gleichem Abstand entlang einer Kurve, ihr Netz liegt in Ruhe geradeaus nach +Z */
export class Strand {
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private t = new THREE.Vector3(); private x = new THREE.Vector3(); private y = new THREE.Vector3(); private m = new THREE.Matrix4();
  readonly P = [0, 1, 2, 3].map(() => new THREE.Vector3());
  /** Lage im letzten Bild je Figur: Die Knochen selbst stehen zu Beginn jedes Bildes wieder in Ruhe */ private last = new WeakMap<BoneState, THREE.Vector3[]>(); /** Querachsen im letzten Bild */ private sides = new WeakMap<BoneState, THREE.Vector3[]>();
  constructor(readonly ids: readonly number[], readonly gap: number, readonly floor = 0.035) {}
  private at(t: number, o: THREE.Vector3) { const [a, b, c, d] = this.P as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], u = 1 - t; return o.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t); }
  /** Legt die Punkte auf die Kurve `P`. `even`: gleichmäßig verteilt (Leine), sonst mit festem Abstand und über das Ende hinaus geradeaus (Kette). `ease` je Glied: Anteil des Wegs in diesem Bild */
  lay(S: BoneState, even: boolean, ease?: (i: number) => number) {
    const n = this.ids.length, { a, b } = this, seen = ease && this.last.get(S); if (seen) this.ids.forEach((id, j) => S.p[id]!.copy(seen[j]!)); else ease = undefined; a.copy(this.P[0]!); let len = 0; if (even) { for (let i = 1; i <= 24; i++) { this.at(i / 24, b); len += b.distanceTo(a); a.copy(b); } a.copy(this.P[0]!); }
    const gap = even ? len / (n - 1) : this.gap; let k = 0, run = 0, step = 0, i = 0; b.copy(a);
    const put = (o: THREE.Vector3) => { const p = S.p[this.ids[i]!]!, f = ease ? ease(i) : 1; if (f >= 1 || !Number.isFinite(p.x)) p.copy(o); else p.lerp(o, f); if (p.y < this.floor) p.y = this.floor; i++; };
    put(a); while (i < n) { if (k < 48) { a.copy(b); this.at(++k / 48, b); step = b.distanceTo(a); if (step < 1e-6) continue; while (i < n && run + step >= gap * i - 1e-6) { v.copy(a).lerp(b, Math.min(1, Math.max(0, (gap * i - run) / step))); put(v); } run += step; if (k === 48) this.t.copy(this.P[3]!).sub(this.P[2]!).normalize(); } else { v.copy(this.P[3]!).addScaledVector(this.t, Math.max(0, gap * i - run)); put(v); } }
    if (!even && ease) for (let j = 1; j < n; j++) { const p = S.p[this.ids[j]!]!, o = S.p[this.ids[j - 1]!]!; v.copy(p).sub(o); const l = v.length() || 1; p.copy(o).addScaledVector(v, gap / l); if (p.y < this.floor) p.y = this.floor; }
    let kept = this.last.get(S); if (!kept) this.last.set(S, (kept = this.ids.map(() => new THREE.Vector3()))); this.ids.forEach((id, j) => kept[j]!.copy(S.p[id]!));
    // Ausrichtung: Tangente, Querachse wird mitgeführt. Schlägt ein Glied fast ganz um, spränge sie auf die andere Seite: Sie folgt ihrer eigenen letzten Lage
    let held = ease && this.sides.get(S); const fresh = !held; if (!held) this.sides.set(S, (held = this.ids.map(() => new THREE.Vector3()))); this.x.set(1, 0, 0); for (let j = 0; j < n; j++) { const p = S.p[this.ids[j]!]!, t = this.t.copy(S.p[this.ids[Math.min(n - 1, j + 1)]!]!).sub(S.p[this.ids[Math.max(0, j - 1)]!]!); if (t.lengthSq() < 1e-8) t.set(0, 0, 1); t.normalize(); this.x.addScaledVector(t, -this.x.dot(t)); if (this.x.lengthSq() < 1e-4) this.x.set(0, 1, 0).addScaledVector(t, -t.y); this.x.normalize(); this.y.crossVectors(t, this.x); const h = held[j]!; if (!fresh) { const d = Math.atan2(h.dot(this.y), h.dot(this.x)), turn = Math.sign(d) * Math.max(0, Math.abs(d) - 0.35); if (turn) { this.x.multiplyScalar(Math.cos(turn)).addScaledVector(this.y, Math.sin(turn)); this.y.crossVectors(t, this.x); } } h.copy(this.x); S.q[this.ids[j]!]!.setFromRotationMatrix(this.m.makeBasis(this.x, this.y, t)); S.s[this.ids[j]!] = 1; void p; }
  }
}
/** Seil auf den Knochen eines Strangs, die ab `o` nach +Z liegen */
export const cord = (s: Sculpt, names: string[], o: V3, gap: number, r: number, p: Paint) => { const n = names.length, L = gap * (n - 1); s.loft(Array.from({ length: n * 2 - 1 }, (_, i): Ring => { const t = i / (n * 2 - 2); return { p: [o[0], o[1], o[2] + t * L], r: r * (i % 2 ? 0.86 : 1.08), v: t }; }), p, { skin: (_x, _y, z) => { const f = Math.min(n - 1.001, Math.max(0, (z - o[2]) / gap)), i = Math.floor(f); return [names[i]!, 1 - f + i, names[i + 1]!, f - i]; }, seg: 5, caps: true, noOcc: true, hatch: 0.9 }); };
/** Aufgeschossenes Tau: n Windungen um eine Achse +Z */
export const coil = (s: Sculpt, r: [number, number], w: number, n: number, p: Paint, skin: Skin, o: { depth?: number; seg?: number; loose?: number } = {}) => { for (let k = 0; k < n; k++) { const g = 1 + (o.loose ?? 0.06) * Math.sin(k * 2.4), z = ((k - (n - 1) / 2) / n) * (o.depth ?? 0.12); s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI + k; return [Math.sin(a) * r[0] * g, Math.cos(a) * r[1] * g, z + 0.012 * Math.sin(a * 2 + k)]; }), w, p, { skin, seg: 5, steps: 11, caps: false, hatch: 1, noOcc: true }); } };
/** Kettenglied mit Mitte in p; `turn` stellt es quer, Länge entlang +Z */
export const link = (s: Sculpt, p: V3, r: number, l: number, w: number, paint: Paint, skin: Skin, turn: number) => s.at(p, [0, 0, turn], 1, () => s.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k): V3 => { const a = (k / 8) * 2 * PI; return [Math.sin(a) * r, 0, Math.cos(a) * l]; }), w, paint, { skin, seg: 5, steps: 8, caps: false, noOcc: true, crease: 30 }));
/** Rauch- oder Dampfstrich: geschwungen, unten und oben spitz */
export const wisp = (s: Sculpt, p: V3, h: number, r: number, paint: Paint, skin: Skin, g = 1) => s.loft(Array.from({ length: 9 }, (_, j): Ring => { const t = j / 8, k = r * Math.sin(PI * (0.06 + 0.92 * t ** 0.8)) ** 0.8 * (1 + 0.25 * Math.sin(t * 13)); return { p: [p[0] + r * g * Math.sin(t * 5.5) * (0.3 + t), p[1] + t * h, p[2] + r * 0.7 * Math.cos(t * 5 + g) * t], r: [k, k * 0.6] }; }), paint, { skin, seg: 6, caps: true, crease: 75, noOcc: true });
