/**
 * Die Waffe schont den eigenen Körper: Haltungen sind für einen Nennkörper geschrieben, die Modelle sind breiter, kürzer oder tragen Röcke. Schnitte die Waffe in Rumpf, Kopf oder Bein, weicht sie so weit aus, wie dort Platz fehlt:
 * nahe der Hand rückt die Hand, weiter außen dreht sich nur die Waffe. Umfänge und Waffenlänge kommen aus dem Netz.
 */
import type * as THREE from 'three';
import { B } from '../core/rig';
import type { FigureModel } from '../model';
import type { BoneState } from './biped';

/** Körperteil als Kapsel zwischen zwei Knochen; `w`: um so viel breiter als tief (Rumpf) */
interface Part { a: number; b: number; /** Lage der Mitte vor dem ersten Knochen, in dessen Raum */ z: number; r: number; w: number; /** Kopf: von dieser bis zu dieser Höhe über seinem Knochen, statt zwischen zwei Knochen */ y0?: number; y1?: number }
/** Schild am linken Waffenknochen: Unter- und Oberkante, halbe Breite, Abstand vor der Hand */ export interface Board { low: number; high: number; half: number; z: number }
export interface Hull { board?: Board; parts: readonly Part[]; /** Reichweite und hinteres Ende der Waffen rechts und links (m) */ tipR: number; tailR: number; tipL: number; tailL: number; /** halbe Breite der Waffen in acht gleichen Abschnitten von der Hand bis zur Spitze */ wideR: Float64Array; wideL: Float64Array }

/** Abschnitte der Waffenbreite */ const BINS = 8;
/** halbe Breite an der Stelle `on` */
const widthAt = (wide: Float64Array, on: number, tip: number) => { if (on <= 0 || tip < 0.2) return 0; const x = Math.min(BINS - 1, Math.max(0, (on / tip) * BINS - 0.5)), i = Math.min(BINS - 2, Math.floor(x)); return wide[i]! + (wide[i + 1]! - wide[i]!) * (x - i); };
const known = new WeakMap<object, Hull>();
const at = (l: number[], k: number) => l[Math.min(l.length - 1, Math.floor(l.length * k))] ?? 0;
export function hullOf(m: FigureModel): Hull {
  const g = m.geometry, old = known.get(g); if (old) return old;
  const P = g.getAttribute('position').array, J = g.getAttribute('skinIndex').array, rest = m.rig.pos, n = P.length / 3, by = new Map<number, number[]>(), h: { -readonly [K in keyof Hull]: Hull[K] } & { parts: Part[] } = { parts: [], tipR: 0, tailR: 0, tipL: 0, tailL: 0, wideR: new Float64Array(BINS), wideL: new Float64Array(BINS) };
  for (let i = 0; i < n; i++) { const b = J[i * 4]!; if (b < B.COUNT) { let l = by.get(b); if (!l) by.set(b, (l = [])); l.push(i); } }
  const far = (b: number, tip: 'tipR' | 'tipL', tail: 'tailR' | 'tailL') => { for (const i of by.get(b) ?? []) { const x = P[i * 3]! - rest[b * 3]!, y = P[i * 3 + 1]! - rest[b * 3 + 1]!, z = P[i * 3 + 2]! - rest[b * 3 + 2]!; if (Math.hypot(x, y) > 0.2) continue; h[tip] = Math.max(h[tip], z); h[tail] = Math.max(h[tail], -z); } };
  far(B.wpnR, 'tipR', 'tailR'); far(B.wpnL, 'tipL', 'tailL');
  for (const [b, tip, wide] of [[B.wpnR, h.tipR, h.wideR], [B.wpnL, h.tipL, h.wideL]] as const) {
    const bins: number[][] = Array.from({ length: BINS }, () => []); for (const i of by.get(b) ?? []) { const z = P[i * 3 + 2]! - rest[b * 3 + 2]!; if (z > 0.1 && tip > 0.2) bins[Math.min(BINS - 1, Math.floor((z / tip) * BINS))]!.push(Math.hypot(P[i * 3]! - rest[b * 3]!, P[i * 3 + 1]! - rest[b * 3 + 1]!)); }
    bins.forEach((l, k) => { l.sort((p, q) => p - q); wide[k] = Math.min(0.17, at(l, 0.8) * 0.75); });
  }
  { const v = by.get(B.wpnL) ?? [], span = (k: number) => { const l = v.map((i) => P[i * 3 + k]! - rest[B.wpnL * 3 + k]!).sort((p, q) => p - q); return [at(l, 0.04), at(l, 0.96)] as const; }; if (v.length > 20) { const [x0, x1] = span(0), [y0, y1] = span(1), [z0, z1] = span(2); if (y1 - y0 > 0.4 && z1 - z0 < 0.3) h.board = { low: -y0, high: y1, half: Math.min(-x0, x1) * 0.8, z: (z0 + z1) / 2 }; } }
  const trunk = (bones: number[], a: number, b: number) => {
    const l = bones.flatMap((k) => by.get(k) ?? []); if (l.length < 12) return; const zs = l.map((i) => P[i * 3 + 2]! - rest[a * 3 + 2]!).sort((p, q) => p - q), xs = l.map((i) => Math.abs(P[i * 3]!)).sort((p, q) => p - q), lo = at(zs, 0.12), hi = at(zs, 0.88), r = (hi - lo) / 2;
    h.parts.push({ a, b, z: (lo + hi) / 2, r, w: Math.max(0, at(xs, 0.85) - r) });
  };
  trunk([B.spine, B.chest], B.spine, B.neck); trunk([B.hips], B.hips, B.spine);
  { // Schädel samt Kapuze oder Helm; Hörner und Federn ragen darüber hinaus und zählen nicht
    const l = by.get(B.head) ?? [], span = (k: number) => { const v = l.map((i) => P[i * 3 + k]! - rest[B.head * 3 + k]!).sort((p, q) => p - q); return [at(v, 0.12), at(v, 0.88)] as const; }; if (l.length > 12) { const [x0, x1] = span(0), [y0, y1] = span(1), [z0, z1] = span(2), r = Math.min(0.17, (x1 - x0 + z1 - z0) / 4), mid = (y0 + y1) / 2; h.parts.push({ a: B.head, b: B.head, z: (z0 + z1) / 2, r, w: 0, y0: Math.min(mid, y0 + r), y1: Math.max(mid, y1 - r) }); }
  }
  for (const [a, b] of [[B.legL, B.shinL], [B.shinL, B.footL], [B.legR, B.shinR], [B.shinR, B.footR]] as const) {
    const ax = rest[a * 3]!, ay = rest[a * 3 + 1]!, az = rest[a * 3 + 2]!, ux = rest[b * 3]! - ax, uy = rest[b * 3 + 1]! - ay, uz = rest[b * 3 + 2]! - az, il = 1 / (ux * ux + uy * uy + uz * uz), l = (by.get(a) ?? []).map((i) => { const x = P[i * 3]! - ax, y = P[i * 3 + 1]! - ay, z = P[i * 3 + 2]! - az, t = Math.min(1, Math.max(0, (x * ux + y * uy + z * uz) * il)); return Math.hypot(x - ux * t, y - uy * t, z - uz * t); }).sort((p, q) => p - q);
    if (l.length > 6) h.parts.push({ a, b, z: 0, r: Math.min(m.key.startsWith('npc_') ? 0.24 : 0.16, at(l, 0.7)), w: 0 });
  }
  for (const a of [B.armR, B.armL]) { // Schulterstück
    const l = (by.get(a) ?? []).map((i) => Math.hypot(P[i * 3]! - rest[a * 3]!, P[i * 3 + 1]! - rest[a * 3 + 1]!, P[i * 3 + 2]! - rest[a * 3 + 2]!)).filter((d) => d < 0.18).sort((p, q) => p - q); if (l.length > 8) h.parts.push({ a, b: a, z: 0, r: at(l, 0.6), w: 0 });
  }
  known.set(g, h); return h;
}

/** Zwischenwerte: Stelle auf Waffe und Körper, Richtung dazwischen */ const D = new Float64Array(6);
/** Luft zwischen Waffe und Körper (m) */ const AIR = 0.025;
/**
 * `p` = Griff, `d` = Richtung (Länge 1), Waffe von `-tail` bis `tip`. `turnOnly`: Die Hand steht schon, nur noch die Waffe dreht sich.
 */
export function spare(S: BoneState, h: Hull, p: THREE.Vector3, d: THREE.Vector3, tail: number, tip: number, wide: Float64Array, turnOnly: boolean, /** Querachse und halbe Breite einer Platte */ cross?: THREE.Vector3, half = 0): void {
  for (let round = 0; round < 3; round++) {
    let worst = 0, nx = 0, ny = 0, nz = 0, on = 0;
    for (const c of h.parts) {
      const q = S.q[c.a]!, a = S.p[c.a]!, b = S.p[c.b]!, zx = 2 * (q.x * q.z + q.y * q.w), zy = 2 * (q.y * q.z - q.x * q.w), zz = 1 - 2 * (q.x * q.x + q.y * q.y), yx = 2 * (q.x * q.y - q.z * q.w), yy = 1 - 2 * (q.x * q.x + q.z * q.z), yz = 2 * (q.y * q.z + q.x * q.w), low = c.y0 ?? 0, high = (c.y1 ?? 0) - low, ax = a.x + zx * c.z + yx * low, ay = a.y + zy * c.z + yy * low, az = a.z + zz * c.z + yz * low;
      if (high) closest(p, d, tail, tip, ax, ay, az, yx * high, yy * high, yz * high); else closest(p, d, tail, tip, ax, ay, az, b.x + zx * c.z - ax, b.y + zy * c.z - ay, b.z + zz * c.z - az);
      let x = D[1]!, y = D[2]!, z = D[3]!;
      if (c.w) { const xx = 1 - 2 * (q.y * q.y + q.z * q.z), xy = 2 * (q.x * q.y + q.z * q.w), xz = 2 * (q.x * q.z - q.y * q.w), o = x * xx + y * xy + z * xz, k = o - Math.max(-c.w, Math.min(c.w, o)); x += xx * (k - o); y += xy * (k - o); z += xz * (k - o); } // breiter Rumpf: Abstand zur Mittelfläche statt zur Achse
      if (cross) { const o = x * cross.x + y * cross.y + z * cross.z, k = Math.max(-half, Math.min(half, o)); x -= cross.x * k; y -= cross.y * k; z -= cross.z * k; }
      let l = Math.sqrt(x * x + y * y + z * z); if (l < 0.02) { x += zx * 0.05; y += zy * 0.05; z += zz * 0.05; l = Math.sqrt(x * x + y * y + z * z); } // mitten hindurch: nach vorn hinaus
      const deep = c.r + AIR + widthAt(wide, D[0]!, tip) - l; if (deep > worst) { worst = deep; nx = x / l; ny = y / l; nz = z / l; on = D[0]!; }
    }
    if (worst < 0.004) return;
    const s = Math.abs(on), share = turnOnly ? 0 : Math.max(0, 1 - s / 0.5), by = worst * (1 - share);
    if (share) { p.x += nx * worst * share; p.y += ny * worst * share; p.z += nz * worst * share; }
    if (s > 0.06) { const k = Math.max(-0.6, Math.min(0.6, by / on)), c = nx * d.x + ny * d.y + nz * d.z; d.x += (nx - d.x * c) * k; d.y += (ny - d.y * c) * k; d.z += (nz - d.z * c) * k; d.normalize(); }
  }
}
/** Nächste Stellen zweier Strecken: `D[0]` = Lage auf der Waffe, `D[1..3]` = vom Körper zur Waffe */
function closest(p: THREE.Vector3, d: THREE.Vector3, tail: number, tip: number, ax: number, ay: number, az: number, ux: number, uy: number, uz: number) {
  const wx = p.x - ax, wy = p.y - ay, wz = p.z - az, uu = ux * ux + uy * uy + uz * uz || 1e-9, du = d.x * ux + d.y * uy + d.z * uz, dw = d.x * wx + d.y * wy + d.z * wz, uw = ux * wx + uy * wy + uz * wz, den = uu - du * du;
  let s = den > 1e-6 ? (du * uw - uu * dw) / den : 0; s = Math.min(tip, Math.max(-tail, s)); const t = Math.min(1, Math.max(0, (uw + s * du) / uu)); s = Math.min(tip, Math.max(-tail, t * du - dw));
  D[0] = s; D[1] = wx + d.x * s - ux * t; D[2] = wy + d.y * s - uy * t; D[3] = wz + d.z * s - uz * t;
}
