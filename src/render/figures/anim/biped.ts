/** Löst den Posenvektor in Knochenlagen auf: Rumpfkette vorwärts, Arme und Beine über Zweigelenk-IK. */
import type { Bulk, Empty } from './bulk';
import { spare, type Board, type Hull } from './spare';
import * as THREE from 'three';
import { clamp01, smoothstep } from '../../../core/math';
import { ARM_OUT, B, type Body, type Rig } from '../core/rig';
import { C, type Pose } from './pose';
import { Grip, Heading, cos, sin, type Spring } from './motion';

const V = THREE.Vector3, Q = THREE.Quaternion;
const q1 = new Q(), q2 = new Q(), q3 = new Q(), shaft = new Q(), v1 = new V(), v2 = new V(), v3 = new V(), pole = new V(), tgt = new V(), dir = new V(), qRoot = new Q(), pivot = new V();

/** keine Drehung */ export const I = new Q();

/** größtes Drehtempo eines Arms um die Schulter (rad/s) */ const ARM_TURN = 45;
/** Weiche Abweichung von der geschriebenen Haltung: Ausweichen setzt nicht in einem Bild ein und springt nicht, wenn ein anderer Körperteil im Weg ist */
class Yield {
  private px = 0; private py = 0; private pz = 0; private dx = 0; private dy = 0; private dz = 0; private at = new V(); private to_ = new V();
  /** Lage und Richtung vor dem Ausweichen */ from(p: THREE.Vector3, d: THREE.Vector3) { this.at.copy(p); this.to_.copy(d); }
  /** … und danach: übernimmt davon so viel, wie die Zeit erlaubt */
  to(p: THREE.Vector3, d: THREE.Vector3, dt: number) {
    const k = 1 - Math.exp(-dt / 0.05), a = this.at, b = this.to_; this.px += (p.x - a.x - this.px) * k; this.py += (p.y - a.y - this.py) * k; this.pz += (p.z - a.z - this.pz) * k; this.dx += (d.x - b.x - this.dx) * k; this.dy += (d.y - b.y - this.dy) * k; this.dz += (d.z - b.z - this.dz) * k;
    p.set(a.x + this.px, a.y + this.py, a.z + this.pz); d.set(b.x + this.dx, b.y + this.dy, b.z + this.dz).normalize();
  }
}
/** Knochenlagen im Modellraum einer Figur. */
export class BoneState {
  readonly p: THREE.Vector3[]; readonly q: THREE.Quaternion[]; readonly s: Float32Array; readonly rest: THREE.Vector3[]; readonly n: number; /** Ruhelage relativ zum Elternknochen */ private rel: Float64Array;
  /** Waffenrichtung im letzten Bild, dazu dessen Dauer */ readonly edgeR = new Heading(); readonly edgeL = new Heading(); readonly gripR = new Grip(); readonly gripL = new Grip(); /** so weit gibt das Handgelenk gerade nach */ readonly giveR = new THREE.Quaternion(); readonly giveL = new THREE.Quaternion(); /** so liegt die zweite Hand um den Schaft (Richtung quer zu ihm) */ readonly wrap = Float64Array.of(0, 1); /** Handgelenk bis Faustmitte */ readonly palm: number; /** Faustmitte links vom Handgelenk aus, in der Lage der Faust */ readonly fist2 = new THREE.Vector3(); /** Waffe am Boden */ readonly gripW = new Grip(); /** Richtung von der Schulter zur Hand */ readonly reachR = new Heading(ARM_TURN); readonly reachL = new Heading(ARM_TURN); /** so weit hat die zweite Hand den Schaft losgelassen 0..1 */ loose = 0; /** Richtung der Waffen in diesem Bild, bevor Boden und Drehtempo mitreden */ readonly aimR = new THREE.Vector3(); readonly aimL = new THREE.Vector3(); /** so weit rückt der Schild vom Körper ab */ readonly shove = { shift: new THREE.Vector3(), turn: new Yield() }; readonly yieldR = new Yield(); readonly yieldL = new Yield(); readonly swerveR = new Yield(); readonly swerveL = new Yield(); /** dort fasst sie ihn gerade (m entlang der Waffe) */ hold2 = 0; dt = 1 / 60;
  constructor(readonly rig: Rig) { this.n = rig.names.length; this.rest = Array.from({ length: this.n }, (_, i) => new V(rig.pos[i * 3]!, rig.pos[i * 3 + 1]!, rig.pos[i * 3 + 2]!)); this.p = this.rest.map((v) => v.clone()); this.q = this.rest.map(() => new Q()); this.s = new Float32Array(this.n).fill(1); this.palm = rig.names[B.wpnL] === 'wpnL' ? this.rest[B.wpnL]!.distanceTo(this.rest[B.handL]!) : 0.07; if (this.n > B.wpnL) this.fist2.copy(this.rest[B.wpnL]!).sub(this.rest[B.handL]!).applyAxisAngle(new V(0, 0, 1), -ARM_OUT); this.rel = Float64Array.from(rig.pos, (v, k) => { const a = rig.parent[(k / 3) | 0]!; return a < 0 ? v : v - rig.pos[a * 3 + (k % 3)]!; }); }
  /** Alles, was an der Waffe rechts hängt, auch über mehrere Knochen */ private held?: readonly number[];
  get atWeapon(): readonly number[] { if (this.held) return this.held; const l: number[] = [], on = new Set<number>([B.wpnR]); for (let i = B.COUNT; i < this.n; i++) if (on.has(this.rig.parent[i]!)) { on.add(i); l.push(i); } return (this.held = l); }
  /** Dreht die Waffe rechts um ihren Griff, samt allem, was an ihr hängt */
  turnWeapon(by: THREE.Quaternion) { const p = this.p[B.wpnR]!; this.q[B.wpnR]!.premultiply(by); for (const i of this.atWeapon) { this.p[i]!.sub(p).applyQuaternion(by).add(p); this.q[i]!.premultiply(by); } }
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
/** Zahlen reisen zwischen den Funktionen dieser Datei in festen Feldern: Als Argumente legt der Browser sie einzeln im Speicher ab, bei 30 Figuren einige tausend je Bild */
const E = new Float64Array(3), AX = new Float64Array(9), LQ = new Float64Array(6), UP = new Float64Array(5); /** Längen beider Glieder und Anteil der weichen Streckung für `twoBone` */ export const LIMB = new Float64Array(3);
/** Drehung aus Nick, Gier und Roll in der Reihenfolge YXZ */
export function turn(x: number, y: number, z: number, out: THREE.Quaternion) { E[0] = x; E[1] = y; E[2] = z; return spin(out); }
/** Kleine Winkel (fast alle) rechnet es an Ort und Stelle, dieselben Reihen wie `sin` und `cos` */
function spin(out: THREE.Quaternion) {
  const x = E[0]! / 2, y = E[1]! / 2, z = E[2]! / 2; let c1: number, c2: number, c3: number, s1: number, s2: number, s3: number;
  if (x < 0.8 && x > -0.8) { const q = x * x; s1 = x * (1 - q * (0.16666667 - q * (0.0083333333 - q * 0.0001984127))); c1 = 1 - q * (0.5 - q * (0.041666667 - q * (0.0013888889 - q * 0.0000248))); } else { s1 = sin(x); c1 = cos(x); }
  if (y < 0.8 && y > -0.8) { const q = y * y; s2 = y * (1 - q * (0.16666667 - q * (0.0083333333 - q * 0.0001984127))); c2 = 1 - q * (0.5 - q * (0.041666667 - q * (0.0013888889 - q * 0.0000248))); } else { s2 = sin(y); c2 = cos(y); }
  if (z < 0.8 && z > -0.8) { const q = z * z; s3 = z * (1 - q * (0.16666667 - q * (0.0083333333 - q * 0.0001984127))); c3 = 1 - q * (0.5 - q * (0.041666667 - q * (0.0013888889 - q * 0.0000248))); } else { s3 = sin(z); c3 = cos(z); }
  return out.set(s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3); }
export const euler = (p: Pose, o: number, out: THREE.Quaternion, k = 1) => { E[0] = p[o]! * k; E[1] = p[o + 1]! * k; E[2] = p[o + 2]! * k; return spin(out); };

/** Drehung aus drei zueinander senkrechten Achsen (Spalten X, Y, Z in `AX`), wie `setFromRotationMatrix`, ohne den Umweg über eine Matrix */
function basis(out: THREE.Quaternion) {
  const xx = AX[0]!, xy = AX[1]!, xz = AX[2]!, yx = AX[3]!, yy = AX[4]!, yz = AX[5]!, zx = AX[6]!, zy = AX[7]!, zz = AX[8]!, tr = xx + yy + zz; if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); return out.set((yz - zy) * s, (zx - xz) * s, (xy - yx) * s, 0.25 / s); }
  if (xx > yy && xx > zz) { const s = 2 * Math.sqrt(1 + xx - yy - zz); return out.set(0.25 * s, (yx + xy) / s, (zx + xz) / s, (yz - zy) / s); }
  if (yy > zz) { const s = 2 * Math.sqrt(1 + yy - xx - zz); return out.set((yx + xy) / s, 0.25 * s, (zy + yz) / s, (zx - xz) / s); }
  const s = 2 * Math.sqrt(1 + zz - xx - yy); return out.set((zx + xz) / s, (zy + yz) / s, 0.25 * s, (xy - yx) / s);
}
/** Knochen entlang `d` (-Y), Beugeebene mit Normalrichtung `n`, beide in `LQ` und von Länge 1; `k` = Seite der Beugung */
function limbQuat(k: number, restA: THREE.Quaternion, out: THREE.Quaternion) {
  const yx = -LQ[0]!, yy = -LQ[1]!, yz = -LQ[2]!; let zx = -LQ[3]! * k, zy = -LQ[4]! * k, zz = -LQ[5]! * k, t = zx * yx + zy * yy + zz * yz; zx -= yx * t; zy -= yy * t; zz -= yz * t; let l = zx * zx + zy * zy + zz * zz; if (l < 1e-6) { zx = -yx * yz; zy = -yy * yz; zz = 1 - yz * yz; l = zx * zx + zy * zy + zz * zz || 1; }
  t = 1 / Math.sqrt(l); zx *= t; zy *= t; zz *= t; AX[0] = yy * zz - yz * zy; AX[1] = yz * zx - yx * zz; AX[2] = yx * zy - yy * zx; AX[3] = yx; AX[4] = yy; AX[5] = yz; AX[6] = zx; AX[7] = zy; AX[8] = zz; basis(out); if (restA !== I) out.multiply(restA);
}
/** Zweigelenk-IK. `pole` zeigt in Richtung des Gelenks. Schreibt Lage von a, b, c. Vorher in `LIMB`: beide Längen und der Anteil, auf dem die Streckung ausläuft. */
export function twoBone(S: BoneState, a: number, b: number, c: number, target: THREE.Vector3, poleDir: THREE.Vector3, bendSign: 1 | -1, restA: THREE.Quaternion) {
  const la = LIMB[0]!, lb = LIMB[1]!, soft = LIMB[2]!, pa = S.p[a]!, ax = pa.x, ay = pa.y, az = pa.z; let dx = target.x - ax, dy = target.y - ay, dz = target.z - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > 1e-9) { dx /= d; dy /= d; dz /= d; } else { dx = dz = 0; dy = -1; }
  const mx = (la + lb) * 0.998, lim = mx * (1 - soft), low = Math.abs(la - lb) + 0.02; if (soft && d > lim) d = mx - (mx - lim) * Math.exp((lim - d) / (mx - lim)); else if (d > mx) d = mx; if (d < low) d = low; // weich in die Streckung: Knie und Ellbogen schnappen nie durch
  const t = poleDir.x * dx + poleDir.y * dy + poleDir.z * dz; let nx = poleDir.x - dx * t, ny = poleDir.y - dy * t, nz = poleDir.z - dz * t, l = nx * nx + ny * ny + nz * nz; if (l < 1e-6) { nx = ny = 0; nz = l = 1; } l = 1 / Math.sqrt(l); nx *= l; ny *= l; nz *= l;
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x)), ux = dx * x + nx * h, uy = dy * x + ny * h, uz = dz * x + nz * h, vx1 = dx * d - ux, vy1 = dy * d - uy, vz1 = dz * d - uz, iu = 1 / Math.sqrt(ux * ux + uy * uy + uz * uz), iv = 1 / Math.sqrt(vx1 * vx1 + vy1 * vy1 + vz1 * vz1);
  S.p[b]!.set(ax + ux, ay + uy, az + uz); S.p[c]!.set(ax + dx * d, ay + dy * d, az + dz * d);
  // Normale der Beugung je Knochen in der Ebene mitgedreht: Bei ungleich langen Gliedern kippte sie sonst um, sobald ein Knochen quer zur Linie steht
  LQ[0] = ux * iu; LQ[1] = uy * iu; LQ[2] = uz * iu; LQ[3] = nx * x - dx * h; LQ[4] = ny * x - dy * h; LQ[5] = nz * x - dz * h; limbQuat(bendSign, restA, S.q[a]!); LQ[0] = vx1 * iv; LQ[1] = vy1 * iv; LQ[2] = vz1 * iv; LQ[3] = nx * (d - x) + dx * h; LQ[4] = ny * (d - x) + dy * h; LQ[5] = nz * (d - x) + dz * h; limbQuat(bendSign, restA, S.q[b]!);
}

export type HandMode = 'grip' | 'up';
export interface BipedOpts { handR: HandMode; handL: HandMode; /** Griffabstand der linken Hand entlang der Waffe */ grip2: number; /** Füße nach außen */ toeOut: number; /** Standbreite */ wide: number; /** Beine nach hinten geknickt */ digi: boolean; /** Kniet oder sitzt mit angezogenen Beinen (Film): Füße dürfen bis an die Hüfte */ tuck?: boolean; /** Kopf und Waffenende, denen die Arme ausweichen */ bulk?: Bulk; /** Umfang des Leibs, dem die Waffen ausweichen */ hull?: Hull; /** Hände, die nichts halten: Sie hängen locker am Unterarm, statt wie um einen Griff abzuknicken */ empty?: Empty; hover: number; /** Länge der Waffe rechts, verhindert Eintauchen in den Boden */ reach: number }
const armRest = { L: new Q(), R: new Q() };
for (const [k, s] of [['L', 1], ['R', -1]] as const) armRest[k].setFromAxisAngle(new V(0, 0, 1), s * ARM_OUT).invert();

/** Hebt eine Richtung so an, dass die Spitze über dem Boden bleibt. */
function liftTip(d: THREE.Vector3, y: number, len: number) { const lim = clampY((0.03 - y) / len); if (d.y >= lim) return; let h = Math.hypot(d.x, d.z); if (h < 0.05) { d.z += 0.05; h = Math.hypot(d.x, d.z); } const k = Math.sqrt(1 - lim * lim) / h; d.set(d.x * k, lim, d.z * k); }
const clampY = (v: number) => Math.min(0.98, Math.max(-0.98, v));
/** Dasselbe nach der Gesamtdrehung (Sturz): dreht den Waffenknochen um den Griff. */
export function groundWeapon(S: BoneState, reach: number, tail = 0, lie = 0) {
  const q = S.q[B.wpnR]!, p = S.p[B.wpnR]!; if (p.y < 0.06) { const up = 0.06 - p.y; p.y += up; S.p[B.handR]!.y += up; for (const i of S.atWeapon) S.p[i]!.y += up; }
  q2.copy(q); if (p.y + 2 * (q.y * q.z - q.x * q.w) * reach <= 0.02 + lie) { v1.set(0, 0, 1).applyQuaternion(q); v2.copy(v1); liftTip(v2, p.y - lie, reach); q2.premultiply(q1.setFromUnitVectors(v1, v2)); }
  if (tail > 0.1) { v1.set(0, 0, -1).applyQuaternion(q2); if (p.y + v1.y * tail < 0.02) { v2.copy(v1); liftTip(v2, p.y, tail); q2.premultiply(q1.setFromUnitVectors(v1, v2)); } } // liegt die Waffe, liegt auch ihr hinteres Ende
  S.gripW.step(q2, S.dt); if (Math.abs(q2.dot(q)) > 1 - 1e-12) return; // Zeigt die Waffe steil nach unten, kippte sie am Boden sonst in einem Bild zur anderen Seite
  S.turnWeapon(q1.copy(q).invert().premultiply(q2)); q.copy(q2);
}

/** Zweite Klinge: Auch sie taucht nicht in den Boden */
export function groundLeft(S: BoneState, reach: number, /** Ende hinter der Hand (Bogen) */ tail: number) {
  const q = S.q[B.wpnL]!, p = S.p[B.wpnL]!; v1.set(0, 0, 1).applyQuaternion(q); const back = p.y - v1.y * tail < p.y + v1.y * reach; if (back) v1.negate(); const len = back ? tail : reach; if (len < 0.2 || p.y + v1.y * len > 0.02) return; v2.copy(v1); liftTip(v2, p.y, len); q.premultiply(q1.setFromUnitVectors(v1, v2));
}

/** Brustsystem als Matrix: Je Arm drehen sich darin fünf Richtungen */ const M = new Float64Array(9);
function frame(q: THREE.Quaternion) { const x = q.x, y = q.y, z = q.z, w = q.w; M[0] = 1 - 2 * (y * y + z * z); M[1] = 2 * (x * y - z * w); M[2] = 2 * (x * z + y * w); M[3] = 2 * (x * y + z * w); M[4] = 1 - 2 * (x * x + z * z); M[5] = 2 * (y * z - x * w); M[6] = 2 * (x * z - y * w); M[7] = 2 * (y * z + x * w); M[8] = 1 - 2 * (x * x + y * y); }
const turned = (x: number, y: number, z: number, out: THREE.Vector3) => { out.x = M[0]! * x + M[1]! * y + M[2]! * z; out.y = M[3]! * x + M[4]! * y + M[5]! * z; out.z = M[6]! * x + M[7]! * y + M[8]! * z; return out; };
/**
 * Wohin der Ellbogen zeigt: Vor dem Körper nach außen und unten; für jede andere Handlage dreht sich diese Richtung mit dem Arm mit, auf dem kürzesten Weg. Mit einer festen Richtung schlug der Ellbogen um,
 * sobald die Hand an ihr vorbeikam. Unbestimmt ist sie so nur noch dort, wo keine Hand hinkommt: quer hinter dem eigenen Rücken.
 */
const D0 = new THREE.Vector3(0.5, -0.12, 0.86).normalize(), N0 = new THREE.Vector3(0.66, -0.66, -0.36).addScaledVector(D0, -new THREE.Vector3(0.66, -0.66, -0.36).dot(D0)).normalize();
/** `D0` und `N0` im Figurenraum, je in den Anteil quer zum Leib und den Rest zerlegt: beide Arme teilen sich die Rechnung */ const DX = new Float64Array(12);
function aim() { for (let r = 0; r < 3; r++) { const i = r * 3, a = M[i]!, b = M[i + 1]!, c = M[i + 2]!; DX[r] = a * D0.x; DX[r + 3] = b * D0.y + c * D0.z; DX[r + 6] = a * N0.x; DX[r + 9] = b * N0.y + c * N0.z; } }
function elbow(sh: THREE.Vector3, sg: number) {
  let x = tgt.x - sh.x, y = tgt.y - sh.y, z = tgt.z - sh.z; const l = 1 / Math.max(1e-6, Math.sqrt(x * x + y * y + z * z)); x *= l; y *= l; z *= l; const dx = DX[0]! * sg + DX[3]!, dy = DX[1]! * sg + DX[4]!, dz = DX[2]! * sg + DX[5]!, nx = DX[6]! * sg + DX[9]!, ny = DX[7]! * sg + DX[10]!, nz = DX[8]! * sg + DX[11]!, k = (nx * x + ny * y + nz * z) / Math.max(0.05, 1 + dx * x + dy * y + dz * z);
  pole.x = nx - (dx + x) * k; pole.y = ny - (dy + y) * k; pole.z = nz - (dz + z) * k;
}
/** Näher an die rechte Faust rückt die zweite Hand nicht (m) */ const FISTS = 0.12;
/** Griffstelle der zweiten Hand: am liebsten bei `want`; reicht der Arm nicht so weit, rutscht sie am Schaft auf die rechte Hand zu. `x`, `y`, `z`: Schulter von der Waffe aus, `d`: Richtung der Waffe, `far`: Reichweite */
function slide(want: number, x: number, y: number, z: number, d: THREE.Vector3, far: number): number {
  const on = x * d.x + y * d.y + z * d.z, off = x * x + y * y + z * z - on * on, room = far * far - off, near = Math.sign(want) * Math.min(Math.abs(want), FISTS); if (Math.abs(want - on) <= Math.sqrt(Math.max(0, room))) return want;
  const goal = room > 0 ? on + Math.sign(want - on) * Math.sqrt(room) : on; return want < 0 ? Math.min(near, Math.max(want, goal)) : Math.max(near, Math.min(want, goal));
}
/** Zweihändig geführt: Haltungen sind für lange Arme geschrieben. Kommt die zweite Hand nicht an den Schaft, rückt die Waffe (`tgt`, Handgelenk rechts) auf ihre Schulter zu, bis beide Arme reichen */
function meet(S: BoneState, o: BipedOpts, arm: number, sh: THREE.Vector3, two: number, d: THREE.Vector3) {
  const r = S.rest, c = S.p[B.chest]!, a = r[B.armL]!, b = r[B.chest]!; if (!Number.isFinite(d.x)) return; turned(a.x - b.x, a.y - b.y, a.z - b.z, v2).add(c); v3.copy(tgt); const far = 0.94 * arm + 0.6 * S.palm;
  for (let k = 0; k < 4; k++) {
    const g = slide(o.grip2, v2.x - v3.x, v2.y - v3.y, v2.z - v3.z, d, far), x = v2.x - v3.x - d.x * g, y = v2.y - v3.y - d.y * g, z = v2.z - v3.z - d.z * g, l = Math.sqrt(x * x + y * y + z * z); if (l > far) { const q = 1 - far / l; v3.x += x * q; v3.y += y * q; v3.z += z * q; }
    const u = v3.x - sh.x, v = v3.y - sh.y, w = v3.z - sh.z, m = Math.sqrt(u * u + v * v + w * w), most = 0.985 * arm; if (m > most) { const q = most / m; v3.set(sh.x + u * q, sh.y + v * q, sh.z + w * q); } else if (l <= far) break;
  }
  tgt.lerp(v3, two);
}
/** Dicht an der eigenen Schulter klappte der Unterarm auf den Oberarm und schlüge dort um: Das Handziel (`tgt`) rückt nach vorn und außen */
function aside(sh: THREE.Vector3, sg: number, arm: number) {
  const x = tgt.x - sh.x, y = tgt.y - sh.y, z = tgt.z - sh.z, e2 = x * x + y * y + z * z, room = 0.52 * arm; if (e2 < room * room) { const k = room - Math.sqrt(e2); turned(0.5 * sg * k, -0.35 * k, 0.79 * k, v1); tgt.add(v1); }
  const u = tgt.x - sh.x, v = tgt.y - sh.y, w = tgt.z - sh.z, l = Math.sqrt(u * u + v * v + w * w), least = 0.46 * arm; if (l < least && l > 1e-4) { const k = least / l; tgt.set(sh.x + u * k, sh.y + v * k, sh.z + w * k); } // auch von hinten kommend bleibt der Ellbogen offen
}
/** Schulter, Arm, Hand und Waffe einer Seite. Rechts zuerst: Die linke Hand greift mit nach der Waffe. */
function solveArm(S: BoneState, P: Pose, b: Body, o: BipedOpts, right: boolean) {
  const arm = b.armU + b.armL;
  const o0 = right ? B.shR : B.shL, oh = right ? C.R : C.L, od = right ? C.dR : C.dL, sg = right ? -1 : 1; let two = right ? 0 : P[C.two]!;
  S.follow(o0); S.follow(o0 + 1);
  const hx = P[oh]!, hy = P[oh + 1]!, hz = P[oh + 2]!;
  // Schlüsselbein folgt der Hand
  const k0 = arm / 0.56, sh = S.p[o0 + 1]!; sh.add(turned(hx * 0.035 * k0, Math.max(0, hy + 0.35) * 0.07 * k0, hz * 0.06 * k0, v1)); turn(-hz * 0.12, -sg * hz * 0.18, sg * Math.max(0, hy + 0.3) * 0.28, q1); S.q[o0]!.multiply(q1);
  turned(hx * arm, hy * arm, hz * arm, tgt).add(sh);
  const aimed = right ? S.aimR : S.aimL, hull = right ? (o.empty?.R ? undefined : o.hull) : o.empty?.L || o.handL === 'up' || two > 0.001 ? undefined : o.hull; turned(P[od]!, P[od + 1]!, P[od + 2]!, aimed).normalize(); if (!Number.isFinite(aimed.x)) aimed.set(0, 0, 1);
  const give = right ? S.yieldR : S.yieldL; give.from(tgt, aimed);
  if (!right && o.hull?.board && two < 0.001) tgt.add(S.shove.shift);
  if (right && o.hull && P[C.two]! > 0.001 && (o.handL === 'grip' || o.grip2 !== 0)) meet(S, o, arm, sh, Math.min(1, P[C.two]!) * (1 - smoothstep(S.loose)), aimed);
  if (hull && right && o.reach) liftTip(aimed, tgt.y, o.reach); // erst der Boden, dann der Leib: umgekehrt drückte das Anheben der Spitze das andere Ende hinein
  if (hull) { // Griff aus dem Handgelenk: Die Faust steht quer zur Waffe in Armrichtung
    v1.copy(tgt).sub(sh); v1.addScaledVector(aimed, -v1.dot(aimed)).normalize().multiplyScalar(S.palm); v3.copy(tgt).add(v1); spare(S, hull, v3, aimed, right ? hull.tailR : hull.tailL, right ? hull.tipR : hull.tipL, right ? hull.wideR : hull.wideL, false); tgt.copy(v3).sub(v1);
    if (right && P[C.two]! > 0.001 && (o.handL === 'grip' || o.grip2 !== 0)) meet(S, o, arm, sh, 0.5 * Math.min(1, P[C.two]!) * (1 - smoothstep(S.loose)), aimed); // breite Klingen drückt der Leib weit fort: halb weicht die Waffe, halb reicht die zweite Hand
  }
  give.to(tgt, aimed, S.dt);
  if (two > 0.001) { // Griffpunkt an der Waffe
    const at = S.p[B.wpnR]!; v1.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!); S.hold2 = slide(o.grip2, sh.x - at.x, sh.y - at.y, sh.z - at.z, v1, 0.96 * arm + 0.6 * S.palm); v2.set(0, 0, S.hold2).applyQuaternion(S.q[B.wpnR]!).add(at); wrapShaft(S, sh, b);
    if (o.bulk && o.bulk.r > 0) { // Liegt der eigene Kopf auf dem Weg zum Schaft (Schwung über das Haupt), lässt die Hand los, hebt sich offen neben die Schulter und fasst beim Schlag wieder zu
      const k = o.bulk; v3.set(k.x, k.y, k.z).applyQuaternion(S.q[B.head]!).add(S.p[B.head]!); const x = v2.x - sh.x, y = v2.y - sh.y, z = v2.z - sh.z, t = clamp01(((v3.x - sh.x) * x + (v3.y - sh.y) * y + (v3.z - sh.z) * z) / Math.max(1e-6, x * x + y * y + z * z)), d = Math.hypot(sh.x + x * t - v3.x, sh.y + y * t - v3.y, sh.z + z * t - v3.z), goal = clamp01((1.3 * k.r - d) / (0.55 * k.r)), step = S.dt / 0.13; S.loose += Math.min(step, Math.max(-step, goal - S.loose)); const off = smoothstep(S.loose);
      if (off > 0) { tgt.lerp(turned(0.62 * arm, 0.3 * arm, 0.5 * arm, v1).add(sh), off * two); two *= 1 - off; }
    }
    tgt.lerp(v2, two);
  }
  // Dicht an der eigenen Schulter vorbei führt der Weg der Hand vorn und außen herum, sonst schlüge der ganze Arm um
  aside(sh, sg, arm);
  { // Läuft die Hand dicht an der Schulter vorbei, schwenkte der ganze Arm sonst in einem Bild herum; gemessen im Brustsystem, die Drehung des Leibs zählt nicht mit
    const x = tgt.x - sh.x, y = tgt.y - sh.y, z = tgt.z - sh.z, l = Math.sqrt(x * x + y * y + z * z), n = 1 / Math.max(1e-6, l); v1.set((M[0]! * x + M[3]! * y + M[6]! * z) * n, (M[1]! * x + M[4]! * y + M[7]! * z) * n, (M[2]! * x + M[5]! * y + M[8]! * z) * n);
    (right ? S.reachR : S.reachL).step(v1, S.dt); turned(v1.x * l, v1.y * l, v1.z * l, v2); tgt.copy(sh).add(v2);
  }
  const bulk = o.bulk; if (right && bulk && bulk.tail > 0.1) { // Stabende: Statt in den Boden zu stechen, hebt es die Hand
    turned(P[od]!, P[od + 1]!, P[od + 2]!, v1); const n = v1.length(), up = n > 1e-6 ? (bulk.tail * v1.y) / n + 0.02 - tgt.y : 0; if (up > -0.05) tgt.y += Math.min(0.5 * arm, up > 0.05 ? up : ((up + 0.05) * (up + 0.05)) / 0.2);
  }
  elbow(sh, sg); LIMB[0] = b.armU; LIMB[1] = b.armL; LIMB[2] = 0.03; twoBone(S, o0 + 1, o0 + 2, o0 + 3, tgt, pole, 1, right ? armRest.R : armRest.L);
  if (bulk && bulk.r > 0) { // Führt der Unterarm samt Hand durch den eigenen Kopf, weicht er zur Seite und nach vorn aus
    v3.set(bulk.x, bulk.y, bulk.z).applyQuaternion(S.q[B.head]!).add(S.p[B.head]!); const e = S.p[o0 + 2]!, h = S.p[o0 + 3]!;
    for (let k = 0; k < 2; k++) {
      const x = h.x - e.x, y = h.y - e.y, z = h.z - e.z, t = Math.min(1.3, Math.max(0, ((v3.x - e.x) * x + (v3.y - e.y) * y + (v3.z - e.z) * z) / Math.max(1e-6, x * x + y * y + z * z))), px = e.x + x * t - v3.x, py = e.y + y * t - v3.y, pz = e.z + z * t - v3.z, d = Math.sqrt(px * px + py * py + pz * pz), deep = bulk.r + bulk.fist * smoothstep((t - 0.6) / 0.4) - d; if (deep <= 0) break;
      turned(sg, 0, 0.7, v1); const f = 0.5 * bulk.r; let nx = px + v1.x * f, ny = py, nz = pz + v1.z * f; const l = 1 / Math.max(1e-6, Math.sqrt(nx * nx + ny * ny + nz * nz)); nx *= l; ny *= l; nz *= l; // Mitten durch den Kopf entscheidet die eigene Seite
      const go = deep * (0.35 + 0.75 * t) * (1 - 0.6 * two), out = (deep * (1.2 - t) * 3) / arm; tgt.x += nx * go; tgt.y += ny * go; tgt.z += nz * go; aside(sh, sg, arm); pole.x += nx * out; pole.y += ny * out; pole.z += nz * out; twoBone(S, o0 + 1, o0 + 2, o0 + 3, tgt, pole, 1, right ? armRest.R : armRest.L);
    }
  }
  // Hand: Waffenachse +Z entlang d, Knöchel (-Y) in Unterarmrichtung
  const mode = right ? o.handR : o.handL, hand = o0 + 3, wpn = o0 + 4; dir.copy(aimed); const turnOff = right ? S.swerveR : S.swerveL; if (hull) { if (right && o.reach) liftTip(dir, S.p[hand]!.y, o.reach); v3.copy(forearm(S, o0)); v3.addScaledVector(dir, -v3.dot(dir)).normalize().multiplyScalar(S.palm).add(S.p[hand]!); turnOff.from(v3, dir); spare(S, hull, v3, dir, right ? hull.tailR : hull.tailL, right ? hull.tipR : hull.tipL, right ? hull.wideR : hull.wideL, true); turnOff.to(v3, dir, S.dt); } if (right && o.reach) liftTip(dir, S.p[hand]!.y, o.reach); (right ? S.edgeR : S.edgeL).step(dir, S.dt);
  const empty = mode === 'grip' && (right ? o.empty?.R : o.empty?.L);
  if (empty && two < 0.001) { looseHand(S, o0); (right ? S.gripR : S.gripL).step(q2, S.dt, !right && S.loose > 0); (right ? S.giveR : S.giveL).identity(); S.q[hand]!.copy(q2).multiply(right ? armRest.R : armRest.L); S.follow(wpn); S.q[wpn]!.copy(q2); return; }
  if (mode === 'grip') { // Knöchel zeigen in Unterarmrichtung, leicht nach unten
    if (two >= 0.999) q2.copy(shaft); else { const h = S.p[hand]!, e = S.p[o0 + 2]!, x = h.x - e.x, y = h.y - e.y, z = h.z - e.z, l = 1 / Math.max(1e-6, Math.sqrt(x * x + y * y + z * z)); UP[0] = 0.35 * M[1]! - x * l; UP[1] = 0.35 * M[4]! - y * l; UP[2] = 0.35 * M[7]! - z * l; UP[3] = 0; UP[4] = 1; hold(q2); if (two > 0) { if (empty) looseHand(S, o0); q2.slerp(shaft, two); } }
    (right ? S.gripR : S.gripL).step(q2, S.dt, !right && S.loose > 0);
    S.q[hand]!.copy(q2); easeWrist(S, o0, right, two); S.q[hand]!.multiply(right ? armRest.R : armRest.L); S.follow(wpn); S.q[wpn]!.copy(q2);
  } else { S.q[hand]!.copy(S.q[o0 + 2]!); S.follow(wpn); UP[0] = 0.5 * M[1]!; UP[1] = 0.5 * M[4]! + 0.5; UP[2] = 0.5 * M[7]!; UP[3] = -1; UP[4] = 0; hold(S.q[wpn]!); if (!right && o.hull?.board && two < 0.001) shield(S, o.hull, o.hull.board); if (two > 0) { const k = smoothstep(two), w = S.q[B.wpnR]!; S.q[hand]!.slerp(q1.copy(w).multiply(armRest.L), k); S.q[wpn]!.slerp(w, k); } /* die offene Hand schließt sich stetig um den Schaft */ (right ? S.gripR : S.gripL).step(S.q[wpn]!, S.dt); }
}
const upright = new V(), across = new V();
/** Der Schild schont das vorgestellte Bein und den Leib: Er kippt unten nach vorn, und die Hand rückt mit; sie erfährt es erst im nächsten Bild, weil sie hier schon steht */
function shield(S: BoneState, h: Hull, b: Board) {
  const q = S.q[B.wpnL]!, p = S.p[B.wpnL]!, g = S.shove; v3.set(0, 0, b.z).applyQuaternion(q).add(p).sub(g.shift); upright.set(0, 1, 0).applyQuaternion(q); across.set(1, 0, 0).applyQuaternion(q); v2.copy(upright); g.turn.from(v3, upright); v1.copy(v3);
  spare(S, h, v3, upright, b.low, b.high, NARROW, false, across, b.half); g.turn.to(v3, upright, S.dt); g.shift.copy(v3).sub(v1); q.premultiply(q1.setFromUnitVectors(v2, upright));
}
const NARROW = new Float64Array(8);
/** Richtung des Unterarms nach `v1` */
function forearm(S: BoneState, o0: number) { return v1.copy(S.p[o0 + 3]!).sub(S.p[o0 + 2]!).normalize(); }
/** Leere Hand: Die Finger verlängern den Unterarm und hängen eine Spur nach unten; `dir` dreht nur den Daumen dorthin, wohin die Handlung ihn wünscht. */
function looseHand(S: BoneState, o0: number) {
  forearm(S, o0); v1.y -= 0.16; v1.normalize(); v2.set(0, 0, 1).applyQuaternion(S.q[o0 + 2]!).multiplyScalar(0.7); v3.copy(dir).addScaledVector(v1, -dir.dot(v1)); v2.add(v3); v2.addScaledVector(v1, -v2.dot(v1)); if (v2.lengthSq() < 1e-4) v2.set(M[2]!, M[5]!, M[8]!);
  dir.copy(v2).normalize(); UP[0] = -v1.x; UP[1] = -v1.y; UP[2] = -v1.z; UP[3] = 0; UP[4] = 1; hold(q2);
}
/** Weiter als ein Gelenk mag knickt die Hand sonst um den Griff ab: Ein Schaft liegt auch schräg in der Faust, darum gibt sie nach und die Waffe behält ihre Richtung. Fast umgeklappt wäre die Drehachse unbestimmt, dort gibt sie nicht nach. */
const BEND = 0.3, TILT = 0.75, GIVE = 0.05;
function easeWrist(S: BoneState, o0: number, right: boolean, two: number) {
  const q = S.q[o0 + 3]!, give = right ? S.giveR : S.giveL; forearm(S, o0); v2.set(0, -1, 0).applyQuaternion(q); const bend = v2.angleTo(v1); q3.identity();
  if (bend > BEND) { q1.setFromUnitVectors(v2, v1); q3.slerp(q1, (Math.min(TILT * (1 - 0.4 * two), (bend - BEND) * 0.8) * clamp01((2.6 - bend) / 0.9)) / bend); }
  give.slerp(q3, 1 - Math.exp(-S.dt / GIVE)); q.premultiply(give); // stetig: Bei schnellen Schwüngen folgt sie eine Spur später
}
/** Zweite Hand am Schaft: Sie dreht sich um ihn, bis die Knöchel vom Körper weg zeigen. Setzt `shaft` (Lage der Faust) und `v2` (Handgelenk dazu); `v2` ist beim Aufruf der Griffpunkt. */
function wrapShaft(S: BoneState, sh: THREE.Vector3, b: Body) {
  const w = S.q[B.wpnR]!; v3.set(sh.x - v2.x, sh.y - 0.6 * b.armU - v2.y, sh.z - v2.z).normalize().applyQuaternion(q1.copy(w).invert()); // vom Schaft zum Ellbogen, in der Lage der Waffe
  const x = v3.x, y = v3.y + 0.2, k = 1 - Math.exp(-S.dt / GIVE), r = S.wrap; r[0] = r[0]! + (x - r[0]!) * k; r[1] = r[1]! + (y - r[1]!) * k; const a = Math.atan2(-r[0]!, r[1]!) / 2; shaft.set(0, 0, Math.sin(a), Math.cos(a)).premultiply(w); v2.sub(v3.copy(S.fist2).applyQuaternion(shaft).applyQuaternion(S.giveL)); // Die Faustmitte liegt am Schaft, auch wenn das Handgelenk nachgibt
}
/** Lage einer Waffe: +Z entlang `dir`, +Y so nah wie möglich an (x, y, z); liegt beides aufeinander, gilt (0, ey, ez). Alles in `UP`: x, y, z, ez, ey */
function hold(out: THREE.Quaternion) {
  const x = UP[0]!, y = UP[1]!, z = UP[2]!, ez = UP[3]!, ey = UP[4]!, a = dir.x, b = dir.y, c = dir.z; let k = x * a + y * b + z * c, ux = x - a * k, uy = y - b * k, uz = z - c * k, l = ux * ux + uy * uy + uz * uz; if (l < 1e-5) { k = ey * b + ez * c; ux = -a * k; uy = ey - b * k; uz = ez - c * k; l = ux * ux + uy * uy + uz * uz; }
  l = 1 / Math.sqrt(l || 1); ux *= l; uy *= l; uz *= l; AX[0] = uy * c - uz * b; AX[1] = uz * a - ux * c; AX[2] = ux * b - uy * a; AX[3] = ux; AX[4] = uy; AX[5] = uz; AX[6] = a; AX[7] = b; AX[8] = c; basis(out);
}
function solveLeg(S: BoneState, P: Pose, b: Body, o: BipedOpts, right: boolean) {
  const LL = b.legU + b.legL, rest = S.rest;
  const o0 = right ? B.legR : B.legL, of = right ? C.fR : C.fL, sg = right ? -1 : 1; S.follow(o0);
  const yaw = P[of + 4]! + sg * o.toeOut, pitch = P[of + 3]!, sy = sin(yaw), cy = cos(yaw);
  tgt.copy(rest[o0 + 2]!); tgt.x += sg * o.wide * LL + P[of]! * LL; tgt.y += P[of + 1]! * LL + o.hover * 0.8; tgt.z += P[of + 2]! * LL;
  if (pitch > 0) { const h = (1 - cos(pitch)) * b.foot * 0.75; tgt.y += sin(pitch) * b.foot * 0.75; tgt.x += h * sy; tgt.z += h * cy; }
  if (!o.tuck) { // nie bis an die eigene Hüfte: So nah schlüge das Bein bei der kleinsten Bewegung um. Weich gedeckelt, tiefer unter der Hüfte, je weiter innen
    const h = S.p[o0]!, near = 0.46 * LL, r2 = ((tgt.x - h.x) ** 2 + (tgt.z - h.z) ** 2) / (near * near); if (r2 < 1) { const top = h.y - near * (1 - r2), soft = 0.12 * LL, d = tgt.y - top; if (d > -soft) tgt.y = d >= soft ? top : tgt.y - ((d + soft) * (d + soft)) / (4 * soft); }
  }
  pole.set(sy, 0.12, cy); if (o.digi) pole.set(-sy * 0.2, 0.1, -cy); else { const q = S.q[0]!, k = 0.4; pole.x += (2 * (q.x * q.z + q.y * q.w) - pole.x) * k; pole.y += (2 * (q.y * q.z - q.x * q.w) - pole.y) * k; pole.z += (1 - 2 * (q.x * q.x + q.y * q.y) - pole.z) * k; }
  // Knie nach vorn; hebt sich das Bein nach vorn, dreht sich diese Richtung mit nach oben, statt mit ihm zusammenzufallen
  const hp = S.p[o0]!, dx = tgt.x - hp.x, dy = tgt.y - hp.y, dz = tgt.z - hp.z, il = 1 / Math.max(1e-6, Math.sqrt(dx * dx + dy * dy + dz * dz)), k = ((pole.x * dx + pole.z * dz) * il) / Math.max(0.05, 1 - dy * il); pole.x -= dx * il * k; pole.y = (1 - dy * il) * k; pole.z -= dz * il * k;
  LIMB[0] = b.legU; LIMB[1] = b.legL; LIMB[2] = 0.035; twoBone(S, o0, o0 + 1, o0 + 2, tgt, pole, o.digi ? 1 : -1, I);
  turn(pitch, yaw, 0, S.q[o0 + 2]!); S.follow(o0 + 3); if (pitch > 0) S.q[o0 + 3]!.multiply(turn(-pitch * 0.85, 0, 0, q1));
}
/** Senkt das Becken so weit, dass beide Standbeine ihren Fuß mit gebeugtem Knie erreichen. Ohne das schweben weit stehende Füße oder rutschen nach. */
export function settleHips(S: BoneState, P: Pose, b: Body, o: BipedOpts, sag: Spring, dt: number) {
  const LL = b.legU + b.legL, r = S.rest, yaw = P[C.hipR + 1]!, cy = cos(yaw), sy = sin(yaw), top = LL * 0.965; let max = Infinity;
  for (let i = 0; i < 2; i++) { const R = i === 0, f = R ? C.fR : C.fL, l = R ? B.legR : B.legL, y = P[f + 1]!; if (y > 0.2) continue; const jx = r[l]!.x, p = Math.max(0, P[f + 3]!), dx = r[l + 2]!.x + ((R ? -o.wide : o.wide) + P[f]! - P[C.hip]!) * LL - jx * cy, dz = r[l + 2]!.z + (P[f + 2]! - P[C.hip + 2]!) * LL + jx * sy, d = dx * dx + dz * dz; max = Math.min(max, r[l + 2]!.y + y * LL + sin(p) * b.foot * 0.75 + Math.sqrt(Math.max(top * top * 0.16, top * top - d)) + y * LL * 2); }
  const now = r[0]!.y + P[C.hip + 1]! * LL, over = Math.min(0.5, now - max + 0.02), sink = sag.step(over <= 0 ? 0 : (over > 0.04 ? over - 0.02 : (over * over) / 0.08) / LL, 48, 1, dt); if (sink > 0) P[C.hip + 1]! -= sink; // gefedert: Das Becken fällt nicht in einem Bild
}
/** Kippt der Leib in die Rolle, zieht die Figur den vorderen Fuß an: Sonst drückte ihn die Drehung in den Boden, und `clearFloor` schleifte ihn unter ihr mit */
export function tuckFeet(S: BoneState, P: Pose, LL: number) {
  const p = P[C.root + 1]!; if (p <= 0 || p > 1.4) return; const sn = sin(p), cs = Math.max(0.35, cos(p)), pivot = P[C.root + 4]! * LL, up = P[C.root + 3]! * LL, near = smoothstep(p / 0.25);
  for (let i = 0; i < 2; i++) { const f = i ? C.fL : C.fR, toe = S.rest[i ? B.toeL : B.toeR]!, y = pivot + up + (toe.y + P[f + 1]! * LL - pivot) * cs - (toe.z + P[f + 2]! * LL) * sn, low = toe.y + 0.05 - y; if (low > 0) P[f + 1]! += Math.min(0.4, (low * near) / cs / LL); }
}
/** Hebt eine gedrehte Figur (Rolle, Sturz) so weit an, dass kein Körperteil im Boden steckt. */
export function clearFloor(S: BoneState, P: Pose, size: number) {
  if (Math.abs(P[C.root + 1]!) + Math.abs(P[C.root + 2]!) < 0.02) return; let up = 0; for (let k = 0; k < SOLID.length; k += 2) up = Math.max(up, SOLID[k + 1]! * size - S.p[SOLID[k]!]!.y); if (up > 0) for (let i = 0; i < S.n; i++) S.p[i]!.y += up;
}
/** Körperteil und Halbmesser */ const SOLID = [B.hips, 0.15, B.chest, 0.17, B.head, 0.1, B.armL, 0.1, B.armR, 0.1, B.foreL, 0.05, B.foreR, 0.05, B.shinL, 0.07, B.shinR, 0.07, B.footL, 0.05, B.footR, 0.05, B.toeL, 0.028, B.toeR, 0.028];
export function solveBiped(S: BoneState, P: Pose, b: Body, o: BipedOpts) {
  const LL = b.legU + b.legL, rest = S.rest;
  // Rumpf
  S.p[0]!.copy(rest[0]!); S.p[0]!.x += P[C.hip]! * LL; S.p[0]!.y += P[C.hip + 1]! * LL + o.hover; S.p[0]!.z += P[C.hip + 2]! * LL; euler(P, C.hipR, S.q[0]!);
  S.follow(B.spine); S.q[B.spine]!.multiply(euler(P, C.spine, q1)); S.follow(B.chest); S.q[B.chest]!.multiply(euler(P, C.chest, q1));
  S.follow(B.neck); S.q[B.neck]!.multiply(euler(P, C.head, q1, 0.45)); S.follow(B.head); S.q[B.head]!.multiply(euler(P, C.head, q1, 0.55));
  frame(S.q[B.chest]!); aim(); solveLeg(S, P, b, o, true); solveLeg(S, P, b, o, false); /* Beine zuerst: Die Waffen weichen ihnen aus */ solveArm(S, P, b, o, true); solveArm(S, P, b, o, false);
}
/** Dreht die ganze Figur (Rolle, Sturz, Wirbel). */
export function applyRoot(S: BoneState, P: Pose, LL: number, upTo: number) {
  const y = P[C.root]!, p = P[C.root + 1]!, r = P[C.root + 2]!, h = P[C.root + 3]! * LL; if (Math.abs(y) + Math.abs(p) + Math.abs(r) + Math.abs(h) < 1e-4) return;
  turn(p, y, r, qRoot); pivot.set(0, P[C.root + 4]! * LL, 0);
  for (let i = 0; i < upTo; i++) { S.p[i]!.sub(pivot).applyQuaternion(qRoot).add(pivot); S.p[i]!.y += h; S.q[i]!.premultiply(qRoot); }
}
