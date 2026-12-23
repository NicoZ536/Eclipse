/** Löst den Posenvektor in Knochenlagen auf: Rumpfkette vorwärts, Arme und Beine über Zweigelenk-IK. */
import * as THREE from 'three';
import { ARM_OUT, B, type Body, type Rig } from '../core/rig';
import { C, type Pose } from './pose';
import { cos, sin, type Spring } from './motion';

const V = THREE.Vector3, Q = THREE.Quaternion;
const q1 = new Q(), q2 = new Q(), v1 = new V(), v2 = new V(), v3 = new V(), vx = new V(), vy = new V(), vz = new V(), pole = new V(), tgt = new V(), dir = new V(), qRoot = new Q(), pivot = new V();

/** keine Drehung */ export const I = new Q();

/** Knochenlagen im Modellraum einer Figur. */
export class BoneState {
  readonly p: THREE.Vector3[]; readonly q: THREE.Quaternion[]; readonly s: Float32Array; readonly rest: THREE.Vector3[]; readonly n: number; /** Ruhelage relativ zum Elternknochen */ private rel: Float64Array;
  constructor(readonly rig: Rig) { this.n = rig.names.length; this.rest = Array.from({ length: this.n }, (_, i) => new V(rig.pos[i * 3]!, rig.pos[i * 3 + 1]!, rig.pos[i * 3 + 2]!)); this.p = this.rest.map((v) => v.clone()); this.q = this.rest.map(() => new Q()); this.s = new Float32Array(this.n).fill(1); this.rel = Float64Array.from(rig.pos, (v, k) => { const a = rig.parent[(k / 3) | 0]!; return a < 0 ? v : v - rig.pos[a * 3 + (k % 3)]!; }); }
  /** starre Weitergabe vom Elternknochen */
  follow(i: number) {
    const a = this.rig.parent[i]!; if (a < 0) return; const q = this.q[a]!, p = this.p[a]!, s = this.s[a]!, r = this.rel, j = i * 3, x = r[j]! * s, y = r[j + 1]! * s, z = r[j + 2]! * s, qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); this.q[i]!.set(qx, qy, qz, qw); this.p[i]!.set(x + qw * tx + qy * tz - qz * ty + p.x, y + qw * ty + qz * tx - qx * tz + p.y, z + qw * tz + qx * ty - qy * tx + p.z); this.s[i] = s;
  }
  /** drei Zeilen je Knochen, siehe bonePalette.ts */
  toMatrices(out: Float32Array) {
    for (let i = 0; i < this.n; i++) {
      const q = this.q[i]!, p = this.p[i]!, r = this.rest[i]!, s = this.s[i]!, x = q.x, y = q.y, z = q.z, w = q.w, o = i * 12;
      const a = (1 - 2 * (y * y + z * z)) * s, b = 2 * (x * y + z * w) * s, c = 2 * (x * z - y * w) * s, d = 2 * (x * y - z * w) * s, f = (1 - 2 * (x * x + z * z)) * s, g = 2 * (y * z + x * w) * s, h = 2 * (x * z + y * w) * s, k = 2 * (y * z - x * w) * s, l = (1 - 2 * (x * x + y * y)) * s;
      out[o] = a; out[o + 1] = d; out[o + 2] = h; out[o + 3] = p.x - (a * r.x + d * r.y + h * r.z);
      out[o + 4] = b; out[o + 5] = f; out[o + 6] = k; out[o + 7] = p.y - (b * r.x + f * r.y + k * r.z);
      out[o + 8] = c; out[o + 9] = g; out[o + 10] = l; out[o + 11] = p.z - (c * r.x + g * r.y + l * r.z);
    }
  }
}
/** Drehung aus Nick, Gier und Roll in der Reihenfolge YXZ */
export function turn(x: number, y: number, z: number, out: THREE.Quaternion) { const c1 = cos(x / 2), c2 = cos(y / 2), c3 = cos(z / 2), s1 = sin(x / 2), s2 = sin(y / 2), s3 = sin(z / 2); return out.set(s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3); }
export const euler = (p: Pose, o: number, out: THREE.Quaternion, k = 1) => turn(p[o]! * k, p[o + 1]! * k, p[o + 2]! * k, out);

/** Drehung aus drei zueinander senkrechten Achsen (Spalten X, Y, Z), wie `setFromRotationMatrix`, ohne den Umweg über eine Matrix */
export function basis(xx: number, xy: number, xz: number, yx: number, yy: number, yz: number, zx: number, zy: number, zz: number, out: THREE.Quaternion) {
  const tr = xx + yy + zz; if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); return out.set((yz - zy) * s, (zx - xz) * s, (xy - yx) * s, 0.25 / s); }
  if (xx > yy && xx > zz) { const s = 2 * Math.sqrt(1 + xx - yy - zz); return out.set(0.25 * s, (yx + xy) / s, (zx + xz) / s, (yz - zy) / s); }
  if (yy > zz) { const s = 2 * Math.sqrt(1 + yy - xx - zz); return out.set((yx + xy) / s, 0.25 * s, (zy + yz) / s, (zx - xz) / s); }
  const s = 2 * Math.sqrt(1 + zz - xx - yy); return out.set((zx + xz) / s, (zy + yz) / s, 0.25 * s, (xy - yx) / s);
}
/** Knochen entlang `d` (-Y), Beugeebene mit Normalrichtung `n`: beide Richtungen haben Länge 1, `k` = Seite der Beugung */
function limbQuat(dx: number, dy: number, dz: number, nx: number, ny: number, nz: number, k: number, restA: THREE.Quaternion, out: THREE.Quaternion) {
  const yx = -dx, yy = -dy, yz = -dz; let zx = -nx * k, zy = -ny * k, zz = -nz * k, t = zx * yx + zy * yy + zz * yz; zx -= yx * t; zy -= yy * t; zz -= yz * t; let l = zx * zx + zy * zy + zz * zz; if (l < 1e-6) { zx = -yx * yz; zy = -yy * yz; zz = 1 - yz * yz; l = zx * zx + zy * zy + zz * zz || 1; }
  t = 1 / Math.sqrt(l); zx *= t; zy *= t; zz *= t; basis(yy * zz - yz * zy, yz * zx - yx * zz, yx * zy - yy * zx, yx, yy, yz, zx, zy, zz, out); if (restA !== I) out.multiply(restA);
}
/** Zweigelenk-IK. `pole` zeigt in Richtung des Gelenks. Schreibt Lage von a, b, c. `soft` = Anteil der Länge, auf dem die Streckung ausläuft. */
export function twoBone(S: BoneState, a: number, b: number, c: number, la: number, lb: number, target: THREE.Vector3, poleDir: THREE.Vector3, bendSign: 1 | -1, restA: THREE.Quaternion, soft = 0) {
  const pa = S.p[a]!, ax = pa.x, ay = pa.y, az = pa.z; let dx = target.x - ax, dy = target.y - ay, dz = target.z - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > 1e-9) { dx /= d; dy /= d; dz /= d; } else { dx = dz = 0; dy = -1; }
  const mx = (la + lb) * 0.998, lim = mx * (1 - soft), low = Math.abs(la - lb) + 0.02; if (soft && d > lim) d = mx - (mx - lim) * Math.exp((lim - d) / (mx - lim)); else if (d > mx) d = mx; if (d < low) d = low; // weich in die Streckung: Knie und Ellbogen schnappen nie durch
  const t = poleDir.x * dx + poleDir.y * dy + poleDir.z * dz; let nx = poleDir.x - dx * t, ny = poleDir.y - dy * t, nz = poleDir.z - dz * t, l = nx * nx + ny * ny + nz * nz; if (l < 1e-6) { nx = ny = 0; nz = l = 1; } l = 1 / Math.sqrt(l); nx *= l; ny *= l; nz *= l;
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x)), ux = dx * x + nx * h, uy = dy * x + ny * h, uz = dz * x + nz * h, vx1 = dx * d - ux, vy1 = dy * d - uy, vz1 = dz * d - uz, iu = 1 / Math.sqrt(ux * ux + uy * uy + uz * uz), iv = 1 / Math.sqrt(vx1 * vx1 + vy1 * vy1 + vz1 * vz1);
  S.p[b]!.set(ax + ux, ay + uy, az + uz); S.p[c]!.set(ax + dx * d, ay + dy * d, az + dz * d);
  limbQuat(ux * iu, uy * iu, uz * iu, nx, ny, nz, bendSign, restA, S.q[a]!); limbQuat(vx1 * iv, vy1 * iv, vz1 * iv, nx, ny, nz, bendSign, restA, S.q[b]!);
}

export type HandMode = 'grip' | 'up';
export interface BipedOpts { handR: HandMode; handL: HandMode; /** Griffabstand der linken Hand entlang der Waffe */ grip2: number; /** Füße nach außen */ toeOut: number; /** Standbreite */ wide: number; /** Beine nach hinten geknickt */ digi: boolean; hover: number; /** Länge der Waffe rechts, verhindert Eintauchen in den Boden */ reach: number }
const armRest = { L: new Q(), R: new Q() };
for (const [k, s] of [['L', 1], ['R', -1]] as const) armRest[k].setFromAxisAngle(new V(0, 0, 1), s * ARM_OUT).invert();

/** Hebt eine Richtung so an, dass die Spitze über dem Boden bleibt. */
function liftTip(d: THREE.Vector3, y: number, len: number) { const lim = clampY((0.03 - y) / len); if (d.y >= lim) return; let h = Math.hypot(d.x, d.z); if (h < 0.05) { d.z += 0.05; h = Math.hypot(d.x, d.z); } const k = Math.sqrt(1 - lim * lim) / h; d.set(d.x * k, lim, d.z * k); }
const clampY = (v: number) => Math.min(0.98, Math.max(-0.98, v));
/** Dasselbe nach der Gesamtdrehung (Sturz): dreht den Waffenknochen um den Griff. */
export function groundWeapon(S: BoneState, reach: number) { const q = S.q[B.wpnR]!, p = S.p[B.wpnR]!; if (p.y < 0.06) { const up = 0.06 - p.y; p.y += up; S.p[B.handR]!.y += up; for (let i = B.COUNT; i < S.n; i++) if (S.rig.parent[i] === B.wpnR) S.p[i]!.y += up; } v1.set(0, 0, 1).applyQuaternion(q); if (p.y + v1.y * reach > 0.02) return; v2.copy(v1); liftTip(v2, p.y, reach); q.premultiply(q1.setFromUnitVectors(v1, v2)); for (let i = B.COUNT; i < S.n; i++) if (S.rig.parent[i] === B.wpnR) { S.p[i]!.sub(p).applyQuaternion(q1).add(p); S.q[i]!.premultiply(q1); } }

/** Schulter, Arm, Hand und Waffe einer Seite. Rechts zuerst: Die linke Hand greift mit nach der Waffe. */
function solveArm(S: BoneState, P: Pose, b: Body, o: BipedOpts, right: boolean) {
  const arm = b.armU + b.armL, cq = S.q[B.chest]!;
  const o0 = right ? B.shR : B.shL, oh = right ? C.R : C.L, od = right ? C.dR : C.dL, sg = right ? -1 : 1, two = right ? 0 : P[C.two]!;
  S.follow(o0); S.follow(o0 + 1);
  const hx = P[oh]!, hy = P[oh + 1]!, hz = P[oh + 2]!;
  // Schlüsselbein folgt der Hand
  v1.set(hx * 0.035, Math.max(0, hy + 0.35) * 0.07, hz * 0.06).multiplyScalar(arm / 0.56).applyQuaternion(cq); S.p[o0 + 1]!.add(v1); turn(-hz * 0.12, -sg * hz * 0.18, sg * Math.max(0, hy + 0.3) * 0.28, q1); S.q[o0]!.multiply(q1);
  tgt.set(hx, hy, hz).multiplyScalar(arm).applyQuaternion(cq).add(S.p[o0 + 1]!);
  pole.set(sg * (0.85 + 0.5 * Math.max(0, hy)), -0.62 + 1.1 * Math.min(1, Math.max(0, -hz)) + 0.3 * Math.max(0, hy), -0.55).applyQuaternion(cq);
  if (two > 0.001) { // Griffpunkt an der Waffe
    v2.set(0, 0, o.grip2).applyQuaternion(S.q[B.wpnR]!).add(S.p[B.wpnR]!); v3.set(0, 0.07, 0).applyQuaternion(S.q[B.wpnR]!); v2.add(v3); tgt.lerp(v2, two);
  }
  twoBone(S, o0 + 1, o0 + 2, o0 + 3, b.armU, b.armL, tgt, pole, 1, right ? armRest.R : armRest.L, 0.03);
  // Hand: Waffenachse +Z entlang d, Knöchel (-Y) in Unterarmrichtung
  const mode = right ? o.handR : o.handL, hand = o0 + 3, wpn = o0 + 4; dir.set(P[od]!, P[od + 1]!, P[od + 2]!).normalize().applyQuaternion(cq); if (!Number.isFinite(dir.x)) dir.set(0, 0, 1); if (right && o.reach) liftTip(dir, S.p[hand]!.y, o.reach);
  v1.copy(S.p[hand]!).sub(S.p[o0 + 2]!).normalize();
  if (mode === 'grip' || two > 0.5) {
    v2.set(0, -0.35, 0).applyQuaternion(cq).add(v1); // Knöchelrichtung
    vz.copy(dir); vy.copy(v2).negate().addScaledVector(vz, v2.dot(vz)); if (vy.lengthSq() < 1e-5) vy.set(0, 1, 0).addScaledVector(vz, -vz.y); vy.normalize(); vx.crossVectors(vy, vz); basis(vx.x, vx.y, vx.z, vy.x, vy.y, vy.z, vz.x, vz.y, vz.z, q2);
    if (two > 0) q2.slerp(S.q[B.wpnR]!, two);
    S.q[hand]!.copy(q2).multiply(right ? armRest.R : armRest.L); S.follow(wpn); S.q[wpn]!.copy(q2);
  } else {
    S.q[hand]!.copy(S.q[o0 + 2]!); S.follow(wpn);
    vz.copy(dir); vy.set(0, 1, 0).applyQuaternion(cq); vy.lerp(v3.set(0, 1, 0), 0.5); vy.addScaledVector(vz, -vy.dot(vz)); if (vy.lengthSq() < 1e-5) vy.set(0, 0, -1); vy.normalize(); vx.crossVectors(vy, vz); basis(vx.x, vx.y, vx.z, vy.x, vy.y, vy.z, vz.x, vz.y, vz.z, S.q[wpn]!);
  }
}
function solveLeg(S: BoneState, P: Pose, b: Body, o: BipedOpts, right: boolean) {
  const LL = b.legU + b.legL, rest = S.rest;
  const o0 = right ? B.legR : B.legL, of = right ? C.fR : C.fL, sg = right ? -1 : 1; S.follow(o0);
  const yaw = P[of + 4]! + sg * o.toeOut, pitch = P[of + 3]!, sy = sin(yaw), cy = cos(yaw);
  tgt.copy(rest[o0 + 2]!); tgt.x += sg * o.wide * LL + P[of]! * LL; tgt.y += P[of + 1]! * LL + o.hover * 0.8; tgt.z += P[of + 2]! * LL;
  if (pitch > 0) { const h = (1 - cos(pitch)) * b.foot * 0.75; tgt.y += sin(pitch) * b.foot * 0.75; tgt.x += h * sy; tgt.z += h * cy; }
  pole.set(sy, 0.12, cy); if (o.digi) pole.set(-sy * 0.2, 0.1, -cy); else pole.lerp(v3.set(0, 0, 1).applyQuaternion(S.q[0]!), 0.4);
  twoBone(S, o0, o0 + 1, o0 + 2, b.legU, b.legL, tgt, pole, o.digi ? 1 : -1, I, 0.035);
  turn(pitch, yaw, 0, S.q[o0 + 2]!); S.follow(o0 + 3); if (pitch > 0) S.q[o0 + 3]!.multiply(turn(-pitch * 0.85, 0, 0, q1));
}
/** Senkt das Becken so weit, dass beide Standbeine ihren Fuß mit gebeugtem Knie erreichen. Ohne das schweben weit stehende Füße oder rutschen nach. */
export function settleHips(S: BoneState, P: Pose, b: Body, o: BipedOpts, sag: Spring, dt: number) {
  const LL = b.legU + b.legL, r = S.rest, yaw = P[C.hipR + 1]!, cy = cos(yaw), sy = sin(yaw), top = LL * 0.965; let max = Infinity;
  for (let i = 0; i < 2; i++) { const R = i === 0, f = R ? C.fR : C.fL, l = R ? B.legR : B.legL, y = P[f + 1]!; if (y > 0.2) continue; const jx = r[l]!.x, p = Math.max(0, P[f + 3]!), dx = r[l + 2]!.x + ((R ? -o.wide : o.wide) + P[f]! - P[C.hip]!) * LL - jx * cy, dz = r[l + 2]!.z + (P[f + 2]! - P[C.hip + 2]!) * LL + jx * sy, d = dx * dx + dz * dz; max = Math.min(max, r[l + 2]!.y + y * LL + sin(p) * b.foot * 0.75 + Math.sqrt(Math.max(top * top * 0.16, top * top - d)) + y * LL * 2); }
  const now = r[0]!.y + P[C.hip + 1]! * LL, over = Math.min(0.5, now - max + 0.02), sink = sag.step(over <= 0 ? 0 : (over > 0.04 ? over - 0.02 : (over * over) / 0.08) / LL, 48, 1, dt); if (sink > 0) P[C.hip + 1]! -= sink; // gefedert: Das Becken fällt nicht in einem Bild
}
/** Hebt eine gedrehte Figur (Rolle, Sturz) so weit an, dass kein Körperteil im Boden steckt. */
export function clearFloor(S: BoneState, P: Pose, size: number) {
  if (Math.abs(P[C.root + 1]!) + Math.abs(P[C.root + 2]!) < 0.02) return; let up = 0; for (let k = 0; k < SOLID.length; k += 2) up = Math.max(up, SOLID[k + 1]! * size - S.p[SOLID[k]!]!.y); if (up > 0) for (let i = 0; i < S.n; i++) S.p[i]!.y += up;
}
/** Körperteil und Halbmesser */ const SOLID = [B.hips, 0.15, B.chest, 0.17, B.head, 0.1, B.armL, 0.1, B.armR, 0.1, B.foreL, 0.05, B.foreR, 0.05, B.shinL, 0.07, B.shinR, 0.07, B.footL, 0.05, B.footR, 0.05];
export function solveBiped(S: BoneState, P: Pose, b: Body, o: BipedOpts) {
  const LL = b.legU + b.legL, rest = S.rest;
  // Rumpf
  S.p[0]!.copy(rest[0]!); S.p[0]!.x += P[C.hip]! * LL; S.p[0]!.y += P[C.hip + 1]! * LL + o.hover; S.p[0]!.z += P[C.hip + 2]! * LL; euler(P, C.hipR, S.q[0]!);
  S.follow(B.spine); S.q[B.spine]!.multiply(euler(P, C.spine, q1)); S.follow(B.chest); S.q[B.chest]!.multiply(euler(P, C.chest, q1));
  S.follow(B.neck); S.q[B.neck]!.multiply(euler(P, C.head, q1, 0.45)); S.follow(B.head); S.q[B.head]!.multiply(euler(P, C.head, q1, 0.55));
  solveArm(S, P, b, o, true); solveArm(S, P, b, o, false); solveLeg(S, P, b, o, true); solveLeg(S, P, b, o, false);
}
/** Dreht die ganze Figur (Rolle, Sturz, Wirbel). */
export function applyRoot(S: BoneState, P: Pose, LL: number, upTo: number) {
  const y = P[C.root]!, p = P[C.root + 1]!, r = P[C.root + 2]!, h = P[C.root + 3]! * LL; if (Math.abs(y) + Math.abs(p) + Math.abs(r) + Math.abs(h) < 1e-4) return;
  turn(p, y, r, qRoot); pivot.set(0, P[C.root + 4]! * LL, 0);
  for (let i = 0; i < upTo; i++) { S.p[i]!.sub(pivot).applyQuaternion(qRoot).add(pivot); S.p[i]!.y += h; S.q[i]!.premultiply(qRoot); }
}
