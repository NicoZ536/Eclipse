/** Löst den Posenvektor in Knochenlagen auf: Rumpfkette vorwärts, Arme und Beine über Zweigelenk-IK. */
import { asideOf, flatState, layFlat } from './flat';
import type { Bulk, Empty, Hanging } from './bulk';
import * as THREE from 'three';
import { clamp01, smoothstep } from '../../../core/math';
import { ARM_OUT, B, type Body, type Rig } from '../core/rig';
import { C, type Pose } from './pose';
import { Grip, Heading, cos, sin, type Spring } from './motion';

const V = THREE.Vector3, Q = THREE.Quaternion;
const q1 = new Q(), q2 = new Q(), q3 = new Q(), shaft = new Q(), v1 = new V(), v2 = new V(), v3 = new V(), pole = new V(), tgt = new V(), dir = new V(), qRoot = new Q(), pivot = new V();

/** keine Drehung */ export const I = new Q();

/** größtes Drehtempo eines Arms um die Schulter (rad/s) */ const ARM_TURN = 45;
/** Knochenlagen im Modellraum einer Figur. */
export class BoneState {
  readonly p: THREE.Vector3[]; readonly q: THREE.Quaternion[]; readonly s: Float32Array; readonly rest: THREE.Vector3[]; readonly n: number; /** Ruhelage relativ zum Elternknochen */ private rel: Float64Array; /** Ruhelage am Stück, für `toMatrices` */ private rest0: Float64Array;
  /** Waffenrichtung im letzten Bild, dazu dessen Dauer */ readonly edgeR = new Heading(); readonly edgeL = new Heading(); readonly gripR = new Grip(); readonly gripL = new Grip(); /** so weit gibt das Handgelenk gerade nach */ /** so weit kommt die Waffe der zweiten Hand entgegen (Brustsystem) */ readonly draw = new THREE.Vector3(); readonly giveR = new THREE.Quaternion(); readonly giveL = new THREE.Quaternion(); /** Winkel, in dem die zweite Hand um den Schaft liegt */ wrap = NaN; /** Drehung, auf der sie gerade zugreift */ readonly round = new THREE.Quaternion(); /** Handgelenk bis Faustmitte */ readonly palm: number; /** Lage der Hand selbst, nachdem das Gelenk nachgegeben hat */ readonly palmR = new Grip(); readonly palmL = new Grip(); /** Seite, auf der der Ellbogen steht */ readonly elbowR = new Heading(32); readonly elbowL = new Heading(32); /** Achse, um die ein überdehntes Handgelenk zurückgeht */ readonly hingeR = new THREE.Vector3(1, 0, 0); readonly hingeL = new THREE.Vector3(1, 0, 0); /** … und um wie viel */ overR = 0; overL = 0; /** so weit weichen Hand und Waffe gerade dem eigenen Leib aus */ readonly offR = new THREE.Vector3(); readonly offL = new THREE.Vector3(); /** Spitze und Stabende am Boden */ readonly tipR = orbit(); readonly tipW = orbit(); readonly tailW = orbit(); /** Drehtempo dieses Ausweichens */ readonly swayR = new THREE.Vector3(NaN); readonly swayL = new THREE.Vector3(NaN); readonly dodgeR = new THREE.Quaternion(); readonly dodgeL = new THREE.Quaternion(); /** so weit hebt der Boden an, was sie hält */ readonly layR = new THREE.Quaternion(); readonly layL = new THREE.Quaternion(); /** … Vorstufe: zweimal geglättet setzt die Bewegung sanft ein */ readonly preR = new THREE.Quaternion(); readonly preL = new THREE.Quaternion(); /** Waffe am Boden */ readonly gripW = new Grip(); /** Richtung von der Schulter zur Hand */ readonly reachR = new Heading(ARM_TURN); readonly reachL = new Heading(ARM_TURN); /** so weit hat die zweite Hand den Schaft losgelassen 0..1 */ loose = 0; /** … weil der Kopf im Weg ist 0..1 */ aside = 0; /** steht die Figur, gilt der Boden für ihre Waffen */ floor = false; /** so tief darf eine steile Klinge im Boden stecken (m) */ stake = 0; /** … und so tief steckt sie höchstens schon */ sink = 0; /** sie wird gerade herausgezogen */ pull = false; /** Um die Berührung zählt allein das Ziel 0..1: Dann weicht die Waffe dem eigenen Leib nicht aus */ exact = 0; /** wo am Schaft sie gerade greift (m ab der rechten Hand) */ slid = NaN; dt = 1 / 60;
  constructor(readonly rig: Rig) { this.n = rig.names.length; this.rest0 = Float64Array.from(rig.pos); this.rest = Array.from({ length: this.n }, (_, i) => new V(rig.pos[i * 3]!, rig.pos[i * 3 + 1]!, rig.pos[i * 3 + 2]!)); this.p = this.rest.map((v) => v.clone()); this.q = this.rest.map(() => new Q()); this.s = new Float32Array(this.n).fill(1); this.palm = rig.names[B.wpnL] === 'wpnL' ? this.rest[B.wpnL]!.distanceTo(this.rest[B.handL]!) : 0.07; this.rel = Float64Array.from(rig.pos, (v, k) => { const a = rig.parent[(k / 3) | 0]!; return a < 0 ? v : v - rig.pos[a * 3 + (k % 3)]!; }); }
  /** Sperriges liegt flach am Boden */ readonly flatR = flatState(); readonly flatL = flatState();
  /** Alles, was an der Waffe rechts hängt, auch über mehrere Knochen */ private held?: readonly number[];
  get atWeapon(): readonly number[] { if (this.held) return this.held; const l: number[] = [], on = new Set<number>([B.wpnR]); for (let i = B.COUNT; i < this.n; i++) if (on.has(this.rig.parent[i]!)) { on.add(i); l.push(i); } return (this.held = l); }
  private heldL?: readonly number[]; get atLeft(): readonly number[] { if (this.heldL) return this.heldL; const l: number[] = [], on = new Set<number>([B.wpnL]); for (let i = B.COUNT; i < this.n; i++) if (on.has(this.rig.parent[i]!)) { on.add(i); l.push(i); } return (this.heldL = l); }
  /** Dreht die Waffe rechts (oder links) um ihren Griff, samt allem, was an ihr hängt */
  turnWeapon(by: THREE.Quaternion, right = true) { const w = right ? B.wpnR : B.wpnL, p = this.p[w]!; this.q[w]!.premultiply(by); for (const i of right ? this.atWeapon : this.atLeft) { this.p[i]!.sub(p).applyQuaternion(by).add(p); this.q[i]!.premultiply(by); } }
  /** starre Weitergabe vom Elternknochen */
  follow(i: number) {
    const a = this.rig.parent[i]!; if (a < 0) return; const q = this.q[a]!, p = this.p[a]!, s = this.s[a]!, r = this.rel, j = i * 3, x = r[j]! * s, y = r[j + 1]! * s, z = r[j + 2]! * s, qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); this.q[i]!.set(qx, qy, qz, qw); this.p[i]!.set(x + qw * tx + qy * tz - qz * ty + p.x, y + qw * ty + qz * tx - qx * tz + p.y, z + qw * tz + qx * ty - qy * tx + p.z); this.s[i] = s;
  }
  /** drei Zeilen je Knochen, siehe bonePalette.ts */
  toMatrices(out: Float32Array) {
    const { n, q: Q, p: P, s: size, rest0: rest } = this;
    for (let i = 0, o = 0, t = 0; i < n; i++, o += 12, t += 3) {
      const q = Q[i]!, p = P[i]!, s = size[i]!, x = q.x, y = q.y, z = q.z, w = q.w, X = 2 * s * x, Y = 2 * s * y, Z = 2 * s * z, xx = X * x, yy = Y * y, zz = Z * z, xy = X * y, xz = X * z, yz = Y * z, wx = X * w, wy = Y * w, wz = Z * w, u = rest[t]!, v = rest[t + 1]!, r = rest[t + 2]!;
      const a = s - yy - zz, b = xy + wz, c = xz - wy, d = xy - wz, f = s - xx - zz, g = yz + wx, h = xz + wy, k = yz - wx, l = s - xx - yy;
      out[o] = a; out[o + 1] = d; out[o + 2] = h; out[o + 3] = p.x - (a * u + d * v + h * r);
      out[o + 4] = b; out[o + 5] = f; out[o + 6] = k; out[o + 7] = p.y - (b * u + f * v + k * r);
      out[o + 8] = c; out[o + 9] = g; out[o + 10] = l; out[o + 11] = p.z - (c * u + g * v + l * r);
    }
  }
}
/** Zahlen reisen zwischen den Funktionen dieser Datei in festen Feldern: Als Argumente legt der Browser sie einzeln im Speicher ab, bei 30 Figuren einige tausend je Bild */
const E = new Float64Array(3), AX = new Float64Array(9), LQ = new Float64Array(6), UP = new Float64Array(5); /** Längen beider Glieder, Anteil der weichen Streckung und kleinster Abstand der Enden für `twoBone` */ export const LIMB = new Float64Array(4);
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
/** Knochen entlang `d` (-Y), Richtung quer dazu in der Beugeebene, beide in `LQ`, `d` von Länge 1; `k` = Seite der Beugung */
function limbQuat(k: number, restA: THREE.Quaternion, out: THREE.Quaternion) {
  const yx = -LQ[0]!, yy = -LQ[1]!, yz = -LQ[2]!; let zx = -LQ[3]! * k, zy = -LQ[4]! * k, zz = -LQ[5]! * k, t = zx * yx + zy * yy + zz * yz; zx -= yx * t; zy -= yy * t; zz -= yz * t; let l = zx * zx + zy * zy + zz * zz; if (l < 1e-9) { zx = -yx * yz; zy = -yy * yz; zz = 1 - yz * yz; l = zx * zx + zy * zy + zz * zz || 1; }
  t = 1 / Math.sqrt(l); zx *= t; zy *= t; zz *= t; AX[0] = yy * zz - yz * zy; AX[1] = yz * zx - yx * zz; AX[2] = yx * zy - yy * zx; AX[3] = yx; AX[4] = yy; AX[5] = yz; AX[6] = zx; AX[7] = zy; AX[8] = zz; basis(out); if (restA !== I) out.multiply(restA);
}
/** Zweigelenk-IK. `pole` zeigt in Richtung des Gelenks. Schreibt Lage von a, b, c. Vorher in `LIMB`: beide Längen und der Anteil, auf dem die Streckung ausläuft. */
export function twoBone(S: BoneState, a: number, b: number, c: number, target: THREE.Vector3, poleDir: THREE.Vector3, bendSign: 1 | -1, restA: THREE.Quaternion) {
  const la = LIMB[0]!, lb = LIMB[1]!, soft = LIMB[2]!, pa = S.p[a]!, ax = pa.x, ay = pa.y, az = pa.z; let dx = target.x - ax, dy = target.y - ay, dz = target.z - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > 1e-9) { dx /= d; dy /= d; dz /= d; } else { dx = dz = 0; dy = -1; }
  const mx = (la + lb) * 0.998, lim = mx * (1 - soft), low = Math.max(LIMB[3]!, Math.abs(la - lb) + 0.02); if (soft && d > lim) d = mx - (mx - lim) * Math.exp((lim - d) / (mx - lim)); else if (d > mx) d = mx; if (d < low) d = low; // weich in die Streckung: Knie und Ellbogen schnappen nie durch
  const t = poleDir.x * dx + poleDir.y * dy + poleDir.z * dz; let nx = poleDir.x - dx * t, ny = poleDir.y - dy * t, nz = poleDir.z - dz * t, l = nx * nx + ny * ny + nz * nz; if (l < 1e-6) { nx = ny = 0; nz = l = 1; } l = 1 / Math.sqrt(l); nx *= l; ny *= l; nz *= l;
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x)), ux = dx * x + nx * h, uy = dy * x + ny * h, uz = dz * x + nz * h, vx1 = dx * d - ux, vy1 = dy * d - uy, vz1 = dz * d - uz, iu = 1 / Math.sqrt(ux * ux + uy * uy + uz * uz), iv = 1 / Math.sqrt(vx1 * vx1 + vy1 * vy1 + vz1 * vz1);
  S.p[b]!.set(ax + ux, ay + uy, az + uz); S.p[c]!.set(ax + dx * d, ay + dy * d, az + dz * d);
  // Quer zum Glied in der Beugeebene: Aus der Polrichtung allein gerechnet kehrte sie sich um, sobald ein kürzeres Glied im gefalteten Bein über die Senkrechte kippt, und das Glied drehte sich in einem Bild um 180°
  const y = d - x; LQ[0] = ux * iu; LQ[1] = uy * iu; LQ[2] = uz * iu; LQ[3] = nx * x - dx * h; LQ[4] = ny * x - dy * h; LQ[5] = nz * x - dz * h; limbQuat(bendSign, restA, S.q[a]!); LQ[0] = vx1 * iv; LQ[1] = vy1 * iv; LQ[2] = vz1 * iv; LQ[3] = nx * y + dx * h; LQ[4] = ny * y + dy * h; LQ[5] = nz * y + dz * h; limbQuat(bendSign, restA, S.q[b]!);
}

export type HandMode = 'grip' | 'up';
export interface BipedOpts { handR: HandMode; handL: HandMode; /** Griffabstand der linken Hand entlang der Waffe */ grip2: number; /** Füße nach außen */ toeOut: number; /** Standbreite */ wide: number; /** Beine nach hinten geknickt */ digi: boolean; /** Kniet oder sitzt mit angezogenen Beinen (Film): Füße dürfen bis an die Hüfte */ tuck?: boolean; /** Kopf und Waffenende, denen die Arme ausweichen */ bulk?: Bulk; /** Hände, die nichts halten: Sie hängen locker am Unterarm, statt wie um einen Griff abzuknicken */ empty?: Empty; hover: number; /** Länge der Waffe rechts, verhindert Eintauchen in den Boden */ reach: number; /** So tief (m) darf die Waffe rechts in den Boden fahren, wenn sie steil hineingestoßen wird: Klinge oder Pfahl, der stecken bleibt */ stake?: number; /** Weiter Rock: sein Halbmesser an den Unterschenkeln (m). Stäbe weichen ihm aus, und benommen hängt kein Arm hinein. */ skirt?: number; /** Knochen, die frei an Kette oder Schnur hängen: Sie legen sich auf den Boden */ hang?: readonly string[] }
const armRest = { L: new Q(), R: new Q() };
for (const [k, s] of [['L', 1], ['R', -1]] as const) armRest[k].setFromAxisAngle(new V(0, 0, 1), s * ARM_OUT).invert();

/** Wie tief die Waffe bei dieser Neigung (Höhe ihrer Richtung) im Boden stecken darf */ const sunk = (S: BoneState, y: number) => (S.stake <= 0 ? 0 : S.floor ? Math.min(S.sink, S.stake * smoothstep(S.pull ? (-y - 0.8) / 0.12 : (-y - 0.72) / 0.18)) : y < -0.8 ? S.stake * smoothstep((-y - 0.8) / 0.12) : 0); /* aufrecht zählt die Richtung, die die Haltung will: Die schon angehobene Klinge wäre nie steil genug und fiele dann auf einmal durch */
/** Größtes Tempo, mit dem sie eindringt (m/s): Neigt sie sich nur schnell ins Lot, fiele die Spitze sonst in einem Bild um die ganze Tiefe */ const PIERCE = 14;
function pierce(S: BoneState, y: number) { if (S.stake <= 0) return; const to = y < -0.8 ? S.stake * smoothstep((-y - 0.8) / 0.12) : 0; S.pull = to < S.stake - 1e-4 && to <= S.sink; S.sink = to > S.sink ? Math.min(to, S.sink + PIERCE * S.dt) : to; }
/** Umlauf einer Spitze am Boden: Versatz ihrer Himmelsrichtung (rad), dessen Tempo, letzte Richtung */ interface Orbit { off: number; v: number; was: number }
const orbit = (): Orbit => ({ off: 0, v: 0, was: NaN }), /** größtes Drehtempo einer leeren Hand (rad/s): Kippt ihr Daumen auf die andere Seite, soll sie sich drehen und nicht umspringen */ IDLE_HAND = 22, /** so hart holt die Spitze auf (1/s) */ ROUND = 22, near1 = (x: number) => x - Math.PI * 2 * Math.round(x / (Math.PI * 2));
/**
 * Hebt eine Richtung so an, dass die Spitze über dem Boden bleibt. Läuft eine steile Waffe durch die Senkrechte, kippte die Spitze sonst in einem Bild von hinten nach vorn: Sie wandert stattdessen im Bogen über den Boden,
 * bei halber Drehung außen am Bein vorbei. `side`: Himmelsrichtung nach außen
 */
function liftTip(d: THREE.Vector3, y: number, len: number, o: Orbit, dt: number, side: number) {
  const lim = clampY((0.03 - y) / len), raw = Math.hypot(d.x, d.z); let part = 0;
  if (d.y < lim) { let h = raw; if (h < 0.05) { d.z += 0.05; h = Math.hypot(d.x, d.z); } const flat = Math.sqrt(1 - lim * lim); part = clamp01(1 - raw / Math.max(1e-6, flat)); d.set((d.x * flat) / h, lim, (d.z * flat) / h); }
  const now = Math.atan2(d.x, d.z), turn = o.was === o.was ? near1(now - o.was) : 0; o.was = now;
  if (part > 0) { o.off = near1(o.off - turn * part); if (Math.abs(o.off) > 2.1 && Math.cos(now + o.off / 2 - side) < 0) o.off -= Math.sign(o.off) * Math.PI * 2; } // außen herum statt durch das Bein
  if (Math.abs(o.off) < 1e-5 && Math.abs(o.v) < 1e-4) { o.off = o.v = 0; return; }
  const e = Math.exp(-ROUND * dt), j = o.v + ROUND * o.off; o.off = (o.off + j * dt) * e; o.v = (o.v - ROUND * j * dt) * e; const cs = Math.cos(o.off), sn = Math.sin(o.off), x = d.x; d.x = x * cs + d.z * sn; d.z = d.z * cs - x * sn;
}
/** Nach unten bis genau senkrecht: Eine engere Grenze kippte eine Klinge, die frei nach unten zeigt, von einem Bild zum nächsten auf die andere Seite */ const clampY = (v: number) => Math.min(0.98, Math.max(-1, v));
/** rechts vom Leib (Himmelsrichtung) */ const outer = (S: BoneState) => { const h = S.p[B.handR]!, c = S.p[B.hips]!; return Math.atan2(h.x - c.x, h.z - c.z); };
/** Dasselbe nach der Gesamtdrehung (Sturz): dreht den Waffenknochen um den Griff. */
export function groundWeapon(S: BoneState, reach: number, tail = 0, lie = 0, /** Hände hebt gleich `layHands` */ arms = false, /** Die zweite Hand hat schon zugegriffen: Die Waffe darf ihr nicht mehr davonwandern */ held = false) {
  const q = S.q[B.wpnR]!, p = S.p[B.wpnR]!; if (p.y < 0.06 && !arms) { const up = 0.06 - p.y; p.y += up; S.p[B.handR]!.y += up; for (const i of S.atWeapon) S.p[i]!.y += up; }
  const deep = sunk(S, 2 * (q.y * q.z - q.x * q.w)); if (deep) lie = -deep; q2.copy(q); const out = outer(S); v1.set(0, 0, 1).applyQuaternion(q); v2.copy(v1); if (held) S.tipW.was = S.tailW.was = NaN; liftTip(v2, p.y - lie + 0.01, reach, S.tipW, S.dt, out); q2.premultiply(q1.setFromUnitVectors(v1, v2));
  if (tail > 0.1) { v1.set(0, 0, -1).applyQuaternion(q2); v2.copy(v1); liftTip(v2, p.y + 0.01, tail, S.tailW, S.dt, out); q2.premultiply(q1.setFromUnitVectors(v1, v2)); } // liegt die Waffe, liegt auch ihr hinteres Ende
  S.gripW.step(q2, S.dt); if (Math.abs(q2.dot(q)) > 1 - 1e-12) return; // Zeigt die Waffe steil nach unten, kippte sie am Boden sonst in einem Bild zur anderen Seite
  S.turnWeapon(q1.copy(q).invert().premultiply(q2)); q.copy(q2);
}

/** Zeit (s), in der sich Gehaltenes auf den Boden legt */ const LAY = 0.016;
/** Ab dieser Tiefe (m) gilt das Auspendeln in `layHands` als gescheitert */ const FAILED = 0.004;
/** Zeit (s), in der sich ein Stab flach hinrollt */ const ROLL_OVER = 0.05, /** und in der er neben den Leib gleitet */ SWING_ASIDE = 0.05;
const down = new Q(), palm = new V(), raised = new Q(), tipped = new Q();
/** Höhe des tiefsten Endes in der Lage `q` */ const depth = (E: Float64Array, q: THREE.Quaternion, grip: number) => { let y = Infinity; for (let i = 0; i < E.length; i += 3) y = Math.min(y, grip + v3.set(E[i]!, E[i + 1]!, E[i + 2]!).applyQuaternion(q).y); return y; };
const lain = { a: new Q(), f: new Q(), e: new V(), h: new V() }, ref = { a: new Q(), f: new Q() };
/**
 * Hebt eine Hand samt dem, was sie hält, um `low`; der Ellbogen bleibt auf seiner Seite.
 * `keep`: Der Arm liegt schon (lie.ts). Neu gelöst drehte sich der Unterarm schon bei einem Millimeter um sich selbst; darum gilt nur der Unterschied zwischen der Lösung ohne und mit Anheben.
 */
function raiseHand(S: BoneState, b: Body, right: boolean, low: number, keep = false) {
  const o0 = right ? B.armR : B.armL, h = S.p[o0 + 2]!, w = S.p[o0 + 3]!;
  const a = S.p[o0]!, e = S.p[o0 + 1]!; v3.copy(h).sub(a); const t = (v1.copy(e).sub(a).dot(v3) / Math.max(1e-6, v3.lengthSq())); pole.copy(e).sub(a).addScaledVector(v3, -t); if (pole.lengthSq() < 1e-6) pole.set(0, 1, 0); pole.normalize(); if (pole.y < 0) pole.y *= 0.5;
  v1.copy(h).sub(e).normalize(); palm.copy(h); tgt.copy(h); tgt.y += low; v2.copy(v1); const bent = down; LIMB[0] = b.armU; LIMB[1] = b.armL; LIMB[2] = 0.03; LIMB[3] = 0.32 * (b.armU + b.armL); const rest = right ? armRest.R : armRest.L, qa = S.q[o0]!, qf = S.q[o0 + 1]!;
  if (keep) { lain.a.copy(qa); lain.f.copy(qf); lain.e.copy(e); lain.h.copy(h); tgt.y -= low; twoBone(S, o0, o0 + 1, o0 + 2, tgt, pole, 1, rest); ref.a.copy(qa).invert(); ref.f.copy(qf).invert(); tgt.y += low; }
  twoBone(S, o0, o0 + 1, o0 + 2, tgt, pole, 1, rest); LIMB[3] = 0;
  if (keep) { ref.a.premultiply(qa); ref.f.premultiply(qf); qa.copy(ref.a).multiply(lain.a); qf.copy(ref.f).multiply(lain.f); lain.h.sub(lain.e).applyQuaternion(ref.f); e.copy(lain.e).sub(a).applyQuaternion(ref.a).add(a); h.copy(e).add(lain.h); }
  palm.subVectors(h, palm); w.add(palm); for (const i of right ? S.atWeapon : S.atLeft) S.p[i]!.add(palm);
  bent.setFromUnitVectors(v2, v1.copy(h).sub(e).normalize()); S.q[o0 + 2]!.premultiply(bent); S.turnWeapon(bent, right); v1.copy(w).sub(h); v2.copy(v1).applyQuaternion(bent).sub(v1); w.add(v2); for (const i of right ? S.atWeapon : S.atLeft) S.p[i]!.add(v2); // die Hand geht mit dem Unterarm
}
/** Nach der Gesamtdrehung (Sturz, Rolle): Keine Hand steckt im Boden, der Arm beugt sich darüber. `loose`: Die Bewegung ist kein Schlag; dann liegt auch auf dem Boden, was sie hält, mit seiner ganzen Form statt nur mit der Spitze. */
export function layHands(S: BoneState, b: Body, bulk: Bulk, size: number, loose: boolean, /** gefallen: Sperriges darf flach rollen und die Hand anheben */ fallen = false) {
  for (let k = 0; k < 2; k++) {
    const right = k === 0, o0 = right ? B.armR : B.armL, h = S.p[o0 + 2]!, w = S.p[o0 + 3]!, low = 0.045 * size - Math.min(h.y, w.y);
    if (low > 0) raiseHand(S, b, right, low, fallen);
    const E = right ? bulk.ends.R : bulk.ends.L; if (!E.length || !bulk.body) continue; const q = S.q[o0 + 3]!, flat = right ? S.flatR : S.flatL;
    if (right && fallen && bulk.folk && bulk.spanR![0]! < -0.35) { // Ein Stab gleitet schon im Fallen neben den Leib
      if (S.p[B.chest]!.y < 1.05 * size && flat.calm < 0.6) { const goal = asideOf(q, w, bulk.spanR!, bulk.body, S.p, flat.goal); flat.calm = goal === flat.goal ? flat.calm + S.dt : 0; flat.goal = goal; }
      const t = 1 - Math.exp(-S.dt / SWING_ASIDE); flat.first += (flat.goal - flat.first) * t; flat.away += (flat.first - flat.away) * t; if (Math.abs(flat.away) > 1e-6) S.turnWeapon(q1.setFromAxisAngle(v3.set(0, 1, 0), flat.away), true);
    } else flat.goal = flat.first = flat.away = flat.calm = 0;
    down.copy(q); let held = -1; const span = right ? bulk.spanR! : bulk.spanL!, up = v3.set(0, 0, 1).applyQuaternion(q).y, lvl = right ? 0.015 - sunk(S, up) : 0.015; const clear = w.y + Math.min(up * span[0]!, up * span[1]!) - span[2]! >= lvl + (fallen && right && bulk.folk ? 0.08 : 0); if (!fallen || !loose) flat.on = false; if (loose && (flat.on || !clear)) for (let pass = 0; pass < 10; pass++) { /* Hebt sich ein Ende, senkt sich oft ein anderes: mehrere Durchgänge */
      let y = lvl, x = -1; for (let i = 0; i < E.length; i += 3) { v3.set(E[i]!, E[i + 1]!, E[i + 2]!).applyQuaternion(down); if (w.y + v3.y < y - 1e-4) { y = w.y + v3.y; x = i; v2.copy(v3); } }
      if (x < 0 || y >= lvl - 1e-4) break; const l = v2.length(), was = held; held = x;
      if (was >= 0 && was !== x) { // Liegt schon ein Ende auf, rollt der Gegenstand darüber ab: Ein Sensenblatt legt sich flach, ohne dass das Stielende wieder eintaucht
        v3.set(E[was]!, E[was + 1]!, E[was + 2]!).applyQuaternion(down).normalize(); const rise = v3.z * v2.x - v3.x * v2.z; if (Math.abs(rise) > 0.15 * l) { down.premultiply(q1.setFromAxisAngle(v3, Math.sign(rise) * Math.min(0.6, (lvl + 0.002 - y) / Math.abs(rise)))); continue; }
      }
      if (Math.hypot(v2.x, v2.z) < 1e-3) v2.x += 0.01 * l; const want = Math.min(0.98, (lvl + 0.002 - w.y) / l), by = Math.asin(want) - Math.asin(Math.max(-1, Math.min(1, v2.y / l))); if (by <= 0) break; down.premultiply(q1.setFromAxisAngle(v3.set(-v2.z, 0, v2.x).normalize(), by));
    }
    if (fallen && bulk.folk && !flat.on && ((held >= 0 && span[0]! < -0.35) /* lang nach beiden Seiten: ein Stab */ || depth(right ? bulk.hull!(true) : E, down, w.y) < lvl - (held >= 0 ? FAILED : 0.02) || (!right && depth(bulk.hull!(false), down, w.y) < lvl - 0.08) /* Buchecke, die unter den groben Endpunkten fehlt */)) { flat.on = true; flat.roll = NaN; flat.w = flat.pre = 0; }
    if (flat.on) { // Kopf und Ende wippen sich fest: flach hinrollen, notfalls mit höherem Griff
      const H = bulk.hull!(right), k = 1 - Math.exp(-S.dt / ROLL_OVER); flat.pre += (1 - flat.pre) * k; flat.w += (flat.pre - flat.w) * k; /* was einmal liegt, bleibt liegen */ tipped.copy(down); down.copy(q); const lift = layFlat(down, H, w.y, lvl, flat) * flat.w; if (lift > 1e-5) { raised.copy(down); raiseHand(S, b, right, lift, true); down.copy(raised); layFlat(down, H, w.y, lvl, flat); } down.slerp(tipped, 1 - flat.w);
    }
    const lay = right ? S.layR : S.layL; q3.copy(q).invert().premultiply(down); { const pre = right ? S.preR : S.preL, k = 1 - Math.exp(-S.dt / LAY); pre.slerp(q3, k); lay.slerp(pre, k); } if (lay.w > 0.999999) continue; S.turnWeapon(lay, right);
    // Die Hand dreht mit, so weit das Gelenk mag
    const H = S.q[o0 + 2]!; palm.copy(w).sub(h).applyQuaternion(q2.copy(H).invert()); H.premultiply(lay).multiply(q2.copy(right ? armRest.R : armRest.L).invert()); v1.copy(h).sub(S.p[o0 + 1]!).normalize(); keepWrist(S, H, right); H.multiply(right ? armRest.R : armRest.L); palm.applyQuaternion(H).add(h).sub(w); w.add(palm); for (const i of right ? S.atWeapon : S.atLeft) S.p[i]!.add(palm);
    if (flat.on) { // Mit der Hand sank der Griff: noch einmal auflegen, ohne weiter zu rollen
      const H = bulk.hull!(right); for (let pass = 0; pass < 2; pass++) {
        raised.copy(q); let off = layFlat(raised, H, w.y, lvl, flat, false); if (!off) off = -Math.min(Math.max(0, depth(H, raised, w.y) - lvl), Math.max(0, Math.min(h.y, w.y) - 0.045 * size)); // zu tief: heben; schwebt er: die Hand sinkt nach
        off *= flat.w; if (Math.abs(off) > 1e-5) raiseHand(S, b, right, off, true); S.turnWeapon(q3.copy(q).invert().premultiply(raised.slerp(q, 1 - flat.w)), right);
      }
    }
  }
}
/** Hängendes (Anker, Angelhaken) bleibt auf dem Boden liegen; `list` aus `hanging` in bulk.ts */
export function layHanging(S: BoneState, list: readonly Hanging[]) {
  for (const { bone, points } of list) { const q = S.q[bone]!, p = S.p[bone]!; let low = 0.01; for (let i = 0; i < points.length; i += 3) low = Math.min(low, p.y + v1.set(points[i]!, points[i + 1]!, points[i + 2]!).applyQuaternion(q).y); if (low < 0.01) p.y += 0.01 - low; }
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
/** Schulter, Arm, Hand und Waffe einer Seite. Rechts zuerst: Die linke Hand greift mit nach der Waffe. */
function solveArm(S: BoneState, P: Pose, b: Body, o: BipedOpts, right: boolean) {
  const arm = b.armU + b.armL;
  const o0 = right ? B.shR : B.shL, oh = right ? C.R : C.L, od = right ? C.dR : C.dL, sg = right ? -1 : 1; let two = right ? 0 : P[C.two]!;
  S.follow(o0); S.follow(o0 + 1); LIMB[3] = 0.32 * arm;
  const hx = P[oh]!, hy = P[oh + 1]!, hz = P[oh + 2]!;
  // Schlüsselbein folgt der Hand
  const k0 = arm / 0.56, sh = S.p[o0 + 1]!; sh.add(turned(hx * 0.035 * k0, Math.max(0, hy + 0.35) * 0.07 * k0, hz * 0.06 * k0, v1)); turn(-hz * 0.12, -sg * hz * 0.18, sg * Math.max(0, hy + 0.3) * 0.28, q1); S.q[o0]!.multiply(q1);
  turned(hx * arm, hy * arm, hz * arm, tgt).add(sh);
  if (right && o.bulk && P[C.two]! > 0.001) { meet(S, P, arm, o); if (o.bulk.folk) tgt.add(turned(S.draw.x, S.draw.y, S.draw.z, v1).multiplyScalar(P[C.two]!)); } else if (right) S.draw.set(0, 0, 0); // beidhändig: Die Waffe kommt so weit zur Mitte, dass die andere Hand sie erreicht
  if (two > 0.001) { // Griffpunkt an der Waffe
    const gap = slide(S, sh, arm, o); at.copy(v2);
    if (o.bulk?.folk) { // Was der Hand nach der wirklichen Lage des Schafts noch fehlt, holt die Waffe in den nächsten Bildern auf; reicht sie bequem hin, geht die Waffe zurück auf ihren Weg
      const x = sh.x - at.x, y = sh.y - at.y, z = sh.z - at.z, d = Math.max(1e-6, Math.sqrt(x * x + y * y + z * z)), want = gap + 0.03 * arm; if (want > 0) { const k = (want * (1 - Math.exp(-S.dt / DRAW)) * two) / d; S.draw.x += (M[0]! * x + M[3]! * y + M[6]! * z) * k; S.draw.y += (M[1]! * x + M[4]! * y + M[7]! * z) * k; S.draw.z += (M[2]! * x + M[5]! * y + M[8]! * z) * k; S.draw.clampLength(0, 0.6 * arm); } else S.draw.multiplyScalar(Math.exp((want * S.dt) / (0.1 * arm * 0.05)));
    }
    if (o.bulk && o.bulk.r > 0) { // Liegt der eigene Kopf auf dem Weg zum Schaft (Schwung über das Haupt) oder reicht der Arm nicht hin, lässt die Hand los (Helden, Begleiter und Bewohner führen den Ellbogen um den Kopf und bleiben dran), hebt sich offen neben die Schulter (sonst bleibt sie davor in Bereitschaft) und fasst beim Schlag wieder zu
      const k = o.bulk; v3.set(k.x, k.y, k.z).applyQuaternion(S.q[B.head]!).add(S.p[B.head]!); const x = v2.x - sh.x, y = v2.y - sh.y, z = v2.z - sh.z, t = clamp01(((v3.x - sh.x) * x + (v3.y - sh.y) * y + (v3.z - sh.z) * z) / Math.max(1e-6, x * x + y * y + z * z)), d = Math.hypot(sh.x + x * t - v3.x, sh.y + y * t - v3.y, sh.z + z * t - v3.z), block = clamp01((1.3 * k.r - d) / (0.55 * k.r)) * smoothstep((0.9 - t) / 0.25) * (k.folk ? 0 : 1), miss = clamp01(k.folk ? (gap / arm - 0.1) / 0.25 : (gap / arm - 0.02) / 0.1), step = S.dt / 0.13; S.loose += Math.min(step, Math.max((k.folk ? -1 : -0.4) * step, Math.max(block, miss) - S.loose)); /* lässt schnell los und greift in Ruhe wieder zu: sonst zuckt sie an der Grenze ihrer Reichweite */ S.aside += (block - S.aside) * (1 - Math.exp(-S.dt / 0.08)); const off = smoothstep(S.loose), up = S.aside;
      if (off > 0) { tgt.lerp(turned((0.5 + 0.12 * up) * arm, (0.8 * up - 0.5) * arm, 0.5 * arm, v1).add(sh), off * two); two *= 1 - off; }
    }
    // Erst greift der Arm nach dem Schaft; wo dabei der Ellbogen liegt, bestimmt, wie sich die Hand um ihn dreht
    free.copy(tgt); tgt.copy(at); elbow(sh, sg); LIMB[0] = b.armU; LIMB[1] = b.armL; LIMB[2] = 0.03; twoBone(S, o0 + 1, o0 + 2, o0 + 3, tgt, pole, 1, armRest.L); wrapShaft(S, S.p[o0 + 2]!, o.handL === 'up'); tgt.copy(free).lerp(at, two);
  }
  // Dicht an der eigenen Schulter vorbei führt der Weg der Hand vorn und außen herum, sonst schlüge der ganze Arm um
  const ex = tgt.x - sh.x, ey = tgt.y - sh.y, ez = tgt.z - sh.z, e2 = ex * ex + ey * ey + ez * ez, room = 0.52 * arm; if (e2 < room * room) { const k = (room - Math.sqrt(e2)) * (1 - two); turned(0.5 * sg * k, -0.35 * k, 0.79 * k, v1); tgt.add(v1); }
  if (o.bulk?.body && two < 0.999) handOut(S, o.bulk, right, right ? 1 : 1 - two);
  { // Läuft die Hand dicht an der Schulter vorbei, schwenkte der ganze Arm sonst in einem Bild herum; gemessen im Brustsystem, die Drehung des Leibs zählt nicht mit
    const x = tgt.x - sh.x, y = tgt.y - sh.y, z = tgt.z - sh.z, r = Math.sqrt(x * x + y * y + z * z), n = 1 / Math.max(1e-6, r), l = r > 0.4 * arm ? r : (0.32 + 0.08 * Math.exp((r / arm - 0.4) / 0.08)) * arm; /* weiter als 140° beugt sich kein Ellbogen */ v1.set((M[0]! * x + M[3]! * y + M[6]! * z) * n, (M[1]! * x + M[4]! * y + M[7]! * z) * n, (M[2]! * x + M[5]! * y + M[8]! * z) * n);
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
      const go = deep * (0.35 + 0.75 * t) * (1 - two), out = (deep * (1.2 - t) * 3) / arm; tgt.x += nx * go; tgt.y += ny * go; tgt.z += nz * go; pole.x += nx * out; pole.y += ny * out; pole.z += nz * out; twoBone(S, o0 + 1, o0 + 2, o0 + 3, tgt, pole, 1, right ? armRest.R : armRest.L);
    }
  }
  { // Auch der Ellbogen schwenkt nur so schnell, wie ein Arm es kann: Dicht hinter dem Kopf spränge er sonst von einer Seite zur anderen
    const a = S.p[o0 + 1]!, e = S.p[o0 + 2]!, h = S.p[o0 + 3]!; v3.copy(h).sub(a); v1.copy(e).sub(a).addScaledVector(v3, -v2.copy(e).sub(a).dot(v3) / Math.max(1e-6, v3.lengthSq())); const l = v1.length();
    if (l > 0.02 * arm) { const x = v1.x / l, y = v1.y / l, z = v1.z / l; v1.set(M[0]! * x + M[3]! * y + M[6]! * z, M[1]! * x + M[4]! * y + M[7]! * z, M[2]! * x + M[5]! * y + M[8]! * z); v2.copy(v1); (right ? S.elbowR : S.elbowL).step(v1, S.dt); if (v1.dot(v2) < 0.99999) { pole.copy(turned(v1.x, v1.y, v1.z, v3)); tgt.copy(h); twoBone(S, o0 + 1, o0 + 2, o0 + 3, tgt, pole, 1, right ? armRest.R : armRest.L); } }
  }
  // Hand: Waffenachse +Z entlang d, Knöchel (-Y) in Unterarmrichtung
  const mode = right ? o.handR : o.handL, hand = o0 + 3, wpn = o0 + 4; turned(P[od]!, P[od + 1]!, P[od + 2]!, dir).normalize(); if (!Number.isFinite(dir.x)) dir.set(0, 0, 1); if (right) pierce(S, dir.y); if (right && o.reach) liftTip(dir, S.p[hand]!.y + sunk(S, dir.y), o.reach, S.tipR, S.dt, outer(S)); (right ? S.edgeR : S.edgeL).step(dir, S.dt);
  const empty = mode === 'grip' && (right ? o.empty?.R : o.empty?.L);
  if (empty && two < 0.001) { looseHand(S, o0); (right ? S.gripR : S.gripL).step(q2, S.dt, IDLE_HAND + 38 * S.exact); /* zum Schlag hin holt sie stetig auf */ (right ? S.giveR : S.giveL).identity(); forearm(S, o0); keepWrist(S, q2, right); (right ? S.palmR : S.palmL).step(q2, S.dt); S.q[hand]!.copy(q2).multiply(right ? armRest.R : armRest.L); S.follow(wpn); S.q[wpn]!.copy(q2); return; }
  if (mode === 'grip') { // Knöchel zeigen in Unterarmrichtung, leicht nach unten
    if (two >= 0.999) q2.copy(shaft); else { const h = S.p[hand]!, e = S.p[o0 + 2]!, x = h.x - e.x, y = h.y - e.y, z = h.z - e.z, l = 1 / Math.max(1e-6, Math.sqrt(x * x + y * y + z * z)); UP[0] = 0.35 * M[1]! - x * l; UP[1] = 0.35 * M[4]! - y * l; UP[2] = 0.35 * M[7]! - z * l; UP[3] = 0; UP[4] = 1; hold(q2); if (two > 0) { if (empty) looseHand(S, o0); if (o.bulk?.folk) q2.slerp(shaft, two); else reachRound(S, two); } } if (!right && (two < 0.001 || two >= 0.999)) S.round.identity();
    if (two < 0.99) weaponOut(S, o, o0, right, q2, (1 - two) * (1 - S.exact));
    (right ? S.gripR : S.gripL).step(q2, S.dt, !right && S.loose > 0 ? 40 : 0);
    S.q[hand]!.copy(q2); easeWrist(S, o0, right, two); S.q[hand]!.multiply(right ? armRest.R : armRest.L); S.follow(wpn); S.q[wpn]!.copy(q2);
  } else { S.q[hand]!.copy(S.q[o0 + 2]!); S.follow(wpn); UP[0] = 0.5 * M[1]!; UP[1] = 0.5 * M[4]! + 0.5; UP[2] = 0.5 * M[7]!; UP[3] = -1; UP[4] = 0; hold(S.q[wpn]!); if (two > 0) { const k = smoothstep(two), w = S.q[B.wpnR]!; S.q[hand]!.slerp(q1.copy(w).multiply(armRest.L), k); S.q[wpn]!.slerp(w, k); } /* die offene Hand schließt sich stetig um den Schaft */ if (two < 0.99) weaponOut(S, o, o0, right, S.q[wpn]!, (1 - two) * (1 - S.exact)); (right ? S.gripR : S.gripL).step(S.q[wpn]!, S.dt); }
}
/** Ergebnis von `inside`: Richtung hinaus und Stelle auf der Strecke 0..1 */ const OUT = new Float64Array(4);
/**
 * Wie tief die Strecke von (x, y, z) um (dx, dy, dz) weiter in der Kapsel von a nach b steckt; 0 = gar nicht. Rechnet den kürzesten Abstand zweier Strecken.
 */
function inside(a: THREE.Vector3, b: THREE.Vector3, r: number, x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, wx = x - a.x, wy = y - a.y, wz = z - a.z, dd = dx * dx + dy * dy + dz * dz, ee = ex * ex + ey * ey + ez * ez || 1e-9, de = dx * ex + dy * ey + dz * ez, dw = dx * wx + dy * wy + dz * wz, ew = ex * wx + ey * wy + ez * wz, D = dd * ee - de * de;
  let s = D > 1e-9 ? clamp01((de * ew - ee * dw) / D) : 0; let t = clamp01((de * s + ew) / ee); s = dd > 1e-9 ? clamp01((de * t - dw) / dd) : 0; t = clamp01((de * s + ew) / ee);
  const ox = wx + dx * s - ex * t, oy = wy + dy * s - ey * t, oz = wz + dz * s - ez * t, d2 = ox * ox + oy * oy + oz * oz; if (d2 >= r * r) return 0;
  const d = Math.sqrt(d2) || 1e-6; OUT[0] = ox / d; OUT[1] = oy / d; OUT[2] = oz / d; OUT[3] = s; return r - d;
}
/** Springt die günstigste Ausweichlage von einem Bild zum nächsten um mehr als FLIP (rad), hält die Waffe ihre Seite, und die alte Lage klingt in STICK (s) ab: Sonst zitterte sie mitten vor dem Leib hin und her. Nur rechts: Kniend hielte es das Gefäß der Linken in der Brust fest */ const FLIP = 0.85, STICK = 0.03;
/** So schnell weicht eine Hand oder Waffe dem Leib aus (s): stetig, damit nichts springt */ const YIELD = 0.03;
/** Liegt eine Kugel (Mitte, Halbmesser) sicher außerhalb der Kapsel? Billiger Vortest, am Ergebnis ändert er nichts */
const clear = (a: THREE.Vector3, b: THREE.Vector3, r: number, x: number, y: number, z: number, size: number) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, mx = x - (a.x + b.x) / 2, my = y - (a.y + b.y) / 2, mz = z - (a.z + b.z) / 2, d2 = mx * mx + my * my + mz * mz, far = r + size, l2 = (dx * dx + dy * dy + dz * dz) / 4; /* (√l2 + far)² ≤ 2·(l2 + far²) */ return d2 > 2 * (l2 + far * far); };
/** Eine Hand (`tgt`) legt sich an Rumpf und Beine an, statt darin zu verschwinden */
function handOut(S: BoneState, bulk: Bulk, right: boolean, k: number) {
  const body = bulk.body!, was = right ? S.offR : S.offL; let x = tgt.x, y = tgt.y, z = tgt.z; const grow = 0.35 * S.palm; for (let i = 0; i < body.length; i += 3) { const a = S.p[body[i]!]!, b = S.p[body[i + 1]!]!, r = body[i + 2]! + grow; if (clear(a, b, r, x, y, z, 0)) continue; const deep = inside(a, b, r, x, y, z, 0, 0, 0) * k; if (deep > 0) { x += OUT[0]! * deep; y += OUT[1]! * deep; z += OUT[2]! * deep; } }
  const f = 1 - Math.exp(-S.dt / YIELD); was.x += (x - tgt.x - was.x) * f; was.y += (y - tgt.y - was.y) * f; was.z += (z - tgt.z - was.z) * f; tgt.add(was);
}
const head = new V(), fix = new Q(), now = new Q();
/** Was eine Hand hält (`q` = Lage am Griff), dreht sich um den Griff, bis es weder in Rumpf und Beinen noch im Kopf steckt */
function weaponOut(S: BoneState, o: BipedOpts, o0: number, right: boolean, q: THREE.Quaternion, k: number) {
  const bulk = o.bulk, body = bulk?.body; if (!body) return; if (bulk.folk) k = Math.max(k, right ? 1 : k); const E = right ? bulk.ends.R : bulk.ends.L; if (!E.length) return; const span = right ? bulk.spanR! : bulk.spanL!, h = S.p[o0 + 3]!, e = S.p[o0 + 2]!, l = S.palm / Math.max(1e-6, h.distanceTo(e)), gx = h.x + (h.x - e.x) * l, gy = h.y + (h.y - e.y) * l, gz = h.z + (h.z - e.z) * l;
  head.set(bulk.x, bulk.y, bulk.z).applyQuaternion(S.q[B.head]!).add(S.p[B.head]!); fix.identity(); let again = !!bulk.folk && right && S.dodgeR.w < 0.9999; now.copy(q).premultiply(fix);
  /** Fand die Suche die andere Seite des Leibs, beginnt sie einmal neu, von der letzten Lage aus */ const flipped = () => { if (!again) return false; again = false; if (fix.angleTo(S.dodgeR) < FLIP) return false; fix.identity().slerp(S.dodgeR, 1 - Math.min(1, S.dt / STICK)); now.copy(q).premultiply(fix); return true; };
  for (let pass = 0; pass < 4; pass++) {
    let worst = 0.004, rx = 0, ry = 0, rz = 0, nx = 0, ny = 0, nz = 0;
    // Grobe Vorprüfung: Nur an Körperteilen, denen die umhüllende Kapsel der Waffe nahe kommt, zählen ihre Ecken einzeln
    let near = 0, low = false; { v3.set(0, 0, 1).applyQuaternion(now); low = gy + Math.min(v3.y * span[0]!, v3.y * span[1]!) - span[2]! < 0.01; const lo = span[0]!, long = span[1]! - lo, x = gx + v3.x * lo, y = gy + v3.y * lo, z = gz + v3.z * lo, dx = v3.x * long, dy = v3.y * long, dz = v3.z * long; for (let c = -3, bit = 1; c < body.length; c += 3, bit <<= 1) if (c < 0 ? bulk.r > 0 && inside(head, head, bulk.r * (bulk.folk ? 1.2 : 0.85) + span[2]!, x, y, z, dx, dy, dz) > 0 : !clear(S.p[body[c]!]!, S.p[body[c + 1]!]!, body[c + 2]! + 0.015 + span[2]!, x + dx / 2, y + dy / 2, z + dz / 2, long / 2) && inside(S.p[body[c]!]!, S.p[body[c + 1]!]!, body[c + 2]! + 0.015 + span[2]!, x, y, z, dx, dy, dz) > 0) near |= bit; }
    if (near) for (let i = 0; i < E.length; i += 3) {
      v3.set(E[i]!, E[i + 1]!, E[i + 2]!); const from = Math.min(0.9, (1.7 * S.palm) / v3.length()), to = 1 - from; v3.applyQuaternion(now); const x = v3.x * from, y = v3.y * from, z = v3.z * from, dx = v3.x * to, dy = v3.y * to, dz = v3.z * to; // die Faust selbst liegt am Leib an
      for (let c = -3, bit = 1; c < body.length; c += 3, bit <<= 1) { if (!(near & bit)) continue;
        const deep = c < 0 ? (bulk.r > 0 ? inside(head, head, bulk.r * (bulk.folk ? 1.2 : 0.85), gx + x, gy + y, gz + z, dx, dy, dz) : 0) : inside(S.p[body[c]!]!, S.p[body[c + 1]!]!, body[c + 2]! + 0.015, gx + x, gy + y, gz + z, dx, dy, dz);
        if (deep > worst) { worst = deep; const t = OUT[3]!; rx = x + dx * t; ry = y + dy * t; rz = z + dz * t; nx = OUT[0]!; ny = OUT[1]!; nz = OUT[2]!; }
      }
    }
    // Auch der Boden gibt nicht nach: Eine lange Stange stößt auf, statt in ihm zu verschwinden
    if (S.floor && low) for (let i = 0, lie = right ? sunk(S, v3.set(0, 0, 1).applyQuaternion(q).y) : 0; i < E.length; i += 3) { v3.set(E[i]!, E[i + 1]!, E[i + 2]!).applyQuaternion(now); const deep = 0.01 - lie - gy - v3.y; if (deep > worst) { worst = deep; rx = v3.x; ry = v3.y; rz = v3.z; nx = 0; ny = 1; nz = 0; } }
    if (worst <= 0.004) { if (!flipped()) break; pass = -1; continue; } const r2 = rx * rx + ry * ry + rz * rz, ax = ry * nz - rz * ny, ay = rz * nx - rx * nz, az = rx * ny - ry * nx, s2 = ax * ax + ay * ay + az * az, s = Math.sqrt(s2); if (s < 1e-4) { if (!flipped()) break; pass = -1; continue; }
    q1.setFromAxisAngle(v3.set(ax / s, ay / s, az / s), Math.min(0.6, (worst * 1.05 * s) / Math.max(s2, 0.15 * r2))); now.premultiply(q1); fix.premultiply(q1); if (pass === 3 && flipped()) pass = -1;
  }
  const give = right ? S.dodgeR : S.dodgeL; if (k < 1) fix.slerp(I, 1 - k); glide(give, right ? S.swayR : S.swayL, fix, S.dt, bulk.folk ? 130 : EASE); q.premultiply(give);
  const under = -0.1 - gy - (right ? sunk(S, -1) : 0); if (S.floor) for (let pass = 0; pass < 2; pass++) { // Der Boden gibt auch der Feder nur eine Handbreit nach, eine steckende Klinge darf so tief, wie sie steckt
    let low = under, x = 0, z = 0, r = 0; for (let i = 0; i < E.length; i += 3) { v3.set(E[i]!, E[i + 1]!, E[i + 2]!).applyQuaternion(q); if (v3.y < low) { low = v3.y; x = v3.x; z = v3.z; r = Math.hypot(x, z); } }
    if (r < 0.1) break; q.premultiply(q1.setFromAxisAngle(v3.set(-z / r, 0, x / r), Math.min(0.3, (under - low) / r)));
  }
}
/** So hart zieht die Feder, mit der eine Waffe dem Leib ausweicht (1/s) */ const EASE = 50;
/** Führt `q` dem Ziel nach, kritisch gedämpft: läuft weich an und aus. Wechselt die günstigere Seite des Leibs, schwingt die Waffe hinüber, statt im ersten Bild den halben Weg zu springen. `v`: Drehtempo (rad/s) */
export function glide(q: THREE.Quaternion, v: THREE.Vector3, to: THREE.Quaternion, dt: number, ease = EASE) {
  if (v.x !== v.x) { q.copy(to); v.set(0, 0, 0); return; } // erstes Bild
  q3.copy(to).invert().premultiply(q); if (q3.w < 0) q3.set(-q3.x, -q3.y, -q3.z, -q3.w); const l = Math.sqrt(q3.x * q3.x + q3.y * q3.y + q3.z * q3.z), k = l > 1e-7 ? (2 * Math.atan2(l, q3.w)) / l : 2, e = Math.exp(-ease * dt);
  const x = q3.x * k, y = q3.y * k, z = q3.z * k, jx = v.x + ease * x, jy = v.y + ease * y, jz = v.z + ease * z; v.set((v.x - ease * jx * dt) * e, (v.y - ease * jy * dt) * e, (v.z - ease * jz * dt) * e);
  v3.set((x + jx * dt) * e, (y + jy * dt) * e, (z + jz * dt) * e); const a = v3.length(); q.copy(to); if (a > 1e-7) q.premultiply(q3.setFromAxisAngle(v3.multiplyScalar(1 / a), a));
}
/** Richtung des Unterarms nach `v1` */
function forearm(S: BoneState, o0: number) { return v1.copy(S.p[o0 + 3]!).sub(S.p[o0 + 2]!).normalize(); }
/** Dreht `q2` zum Anteil `k` in den Griff `shaft`. Liegen beide fast gegenüber, wechselte der kürzere Weg von Bild zu Bild und mit ihm die Seite der Hand: Sie bleibt auf dem Weg, den sie eingeschlagen hat */
function reachRound(S: BoneState, k: number) {
  const r = q3.copy(q2).invert().multiply(shaft), m = S.round; if (r.x * m.x + r.y * m.y + r.z * m.z + r.w * m.w < 0) r.set(-r.x, -r.y, -r.z, -r.w); m.copy(r);
  const l = Math.sqrt(r.x * r.x + r.y * r.y + r.z * r.z); let a = Math.atan2(l, r.w); if (a > 1.85) { a -= Math.PI; m.set(-r.x, -r.y, -r.z, -r.w); } /* mehr als ein Stück über die Hälfte greift keine Hand herum */ if (l > 1e-6) q2.multiply(q1.setFromAxisAngle(v3.set(r.x / l, r.y / l, r.z / l), 2 * a * k));
}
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
  keepWrist(S, q, right); (right ? S.palmR : S.palmL).step(q, S.dt);
}
/** Größte Beugung des Handgelenks (rad) */ const WRIST = 1.35;
/** Eilt der Arm im Schwung der Hand davon, knickt das Gelenk trotzdem nie weiter als bei einem Menschen. `v1` = Richtung des Unterarms */
function keepWrist(S: BoneState, q: THREE.Quaternion, right: boolean) {
  v2.set(0, -1, 0).applyQuaternion(q); const bend = v2.angleTo(v1), was = right ? S.overR : S.overL, step = 45 * S.dt, over = Math.min(was + step, Math.max(was - step, bend - WRIST, 0)); if (right) S.overR = over; else S.overL = over; if (over <= 0) return; // stetig, auch wenn die Waffe die Hand plötzlich herumreißt
  const a = right ? S.hingeR : S.hingeL; v3.crossVectors(v2, v1); a.multiplyScalar(0.12).add(v3); a.addScaledVector(v2, -a.dot(v2)).normalize(); // fast umgeklappt wäre die Achse unbestimmt: Dann gilt die aus dem letzten Bild weiter
  q.premultiply(q3.setFromAxisAngle(a, over));
}
const at = new V(), free = new V(), axis = new V(), left = new V();
/**
 * Beidhändig geführte Waffe: Die Handlagen stehen in Armlängen; wer breite Schultern und kurze Arme hat, käme mit der zweiten Hand nicht an den Schaft. Dann rückt die rechte Hand (`tgt`) ihr das fehlende Stück entgegen.
 */
function meet(S: BoneState, P: Pose, arm: number, o: BipedOpts) {
  axis.copy(turned(P[C.dR]!, P[C.dR + 1]!, P[C.dR + 2]!, v1)); if (axis.lengthSq() < 1e-6) return; axis.normalize(); S.follow(B.shL); S.follow(B.armL); left.copy(S.p[B.armL]!); const e = S.p[B.armR]!, l = 1 / Math.max(1e-6, tgt.distanceTo(e));
  v1.copy(tgt).sub(e).multiplyScalar(l * S.palm).add(tgt); const c = (left.x - v1.x) * axis.x + (left.y - v1.y) * axis.y + (left.z - v1.z) * axis.z, s = hold2(o, arm, S.palm, c), far = 0.86 * arm + 0.8 * S.palm; v1.addScaledVector(axis, s).sub(left); const d = v1.length(), gap = d - far;
  if (gap <= 0) return; v1.multiplyScalar(-(Math.min(gap, 0.45 * arm) * (1 - smoothstep((gap / arm - 0.7) / 0.3)) * P[C.two]!) / d); // zu weit weg (einarmiger Stoß): Dann bleibt der Schlag, wie er ist, und die Hand lässt los
  const back = -(v1.x * M[2]! + v1.y * M[5]! + v1.z * M[8]!), most = 0.1 * arm; if (back > most) v1.addScaledVector(axis.set(M[2]!, M[5]!, M[8]!), back - most); tgt.add(v1); // zur Mitte ja, an den Leib heran kaum: Das nähme dem Schlag die Reichweite
}
/** Griffstelle der zweiten Hand entlang der Waffe, die `c` (Fußpunkt der Schulter auf dem Schaft) am nächsten liegt, in den Grenzen des Schafts */
function hold2(o: BipedOpts, arm: number, palm: number, c: number) { const side = o.grip2 < 0 ? -1 : 1, lo = Math.min(Math.abs(o.grip2), 0.18 * arm + palm * 0.3), hi = Math.max(Math.abs(o.grip2), side < 0 ? o.bulk!.tail - 0.05 : o.reach * 0.6); return side * Math.min(hi, Math.max(lo, side * c)); }
/** So schnell kommt die Waffe der zweiten Hand entgegen (s) */ const DRAW = 0.07;
/** Wo die zweite Hand den Schaft fasst (nach `v2`): am gewohnten Platz; liegt der außer Reichweite oder dicht an der Schulter, gleitet sie am Schaft entlang dorthin, wo der Arm bequem ankommt. Liefert, wie viel dann noch fehlt (m) */
function slide(S: BoneState, sh: THREE.Vector3, arm: number, o: BipedOpts) {
  const w = S.p[B.wpnR]!, side = o.grip2 < 0 ? -1 : 1; v3.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!); const x = sh.x - w.x, y = sh.y - w.y, z = sh.z - w.z, c = x * v3.x + y * v3.y + z * v3.z, h2 = Math.max(0, x * x + y * y + z * z - c * c), far = 0.93 * arm + 0.8 * S.palm, near = 0.42 * arm; let s = o.grip2;
  if (o.bulk) {
    const lo = Math.min(Math.abs(o.grip2), 0.18 * arm + 0.02), hi = Math.max(Math.abs(o.grip2), side < 0 ? o.bulk.tail - 0.05 : o.reach * 0.6), in2 = near * near - h2, out = Math.sqrt(Math.max(0, far * far - h2)); if (in2 > 0 && Math.abs(s - c) < Math.sqrt(in2)) s = c + side * Math.sqrt(in2);
    s = Math.min(c + out, Math.max(c - out, s)); s = side * Math.min(hi, Math.max(lo, side * s)); S.slid = Number.isNaN(S.slid) ? s : S.slid + (s - S.slid) * (1 - Math.exp(-S.dt / 0.04)); s = S.slid;
  }
  v2.copy(w).addScaledVector(v3, s); return Math.sqrt(h2 + (s - c) * (s - c)) - far;
}
/** Zweite Hand am Schaft: Sie dreht sich um ihn, bis der Unterarm (Ellbogen `e`) in die Hand läuft. Setzt `shaft` (Lage der Faust) und macht aus dem Griffpunkt `at` das Handgelenk dazu. */
function wrapShaft(S: BoneState, e: THREE.Vector3, up: boolean) {
  const w = S.q[B.wpnR]!; v3.copy(e).sub(at).normalize().applyQuaternion(q1.copy(w).invert()); // vom Schaft zum Ellbogen, in der Lage der Waffe
  const goal = Math.atan2(-v3.x, v3.y + 0.06); if (Number.isNaN(S.wrap)) S.wrap = goal; let d = goal - S.wrap; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; const most = 22 * S.dt; S.wrap += Math.min(most, Math.max(-most, d * (1 - Math.exp(-S.dt / GIVE)))); const a = S.wrap / 2; /* als Winkel: Wechselt der Ellbogen die Seite, wandert die Hand um den Schaft herum, statt umzuschlagen */ shaft.set(0, 0, Math.sin(a), Math.cos(a)).premultiply(w);
  if (up) q1.copy(w).multiply(armRest.L); else q1.copy(shaft).premultiply(S.giveL).multiply(armRest.L); at.sub(v3.copy(S.rest[B.wpnL]!).sub(S.rest[B.handL]!).applyQuaternion(q1)); // wo die Faustmitte in dieser Hand wirklich liegt, sagt das Modell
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
  LIMB[3] = 0;
  if (!o.tuck) { // nie bis an die eigene Hüfte: So nah schlüge das Bein bei der kleinsten Bewegung um. Weich gedeckelt, tiefer unter der Hüfte, je weiter innen
    const h = S.p[o0]!, near = 0.46 * LL, r2 = ((tgt.x - h.x) ** 2 + (tgt.z - h.z) ** 2) / (near * near); if (r2 < 1) { const top = h.y - near * (1 - r2), soft = 0.12 * LL, d = tgt.y - top; if (d > -soft) { const toe = rest[o0 + 3]!, heel = rest[o0 + 2]!, p = Math.max(0, pitch), floor = heel.y + (toe.y - heel.y) * (1 - cos(p)) + (toe.z - heel.z) * sin(p); tgt.y = Math.max(Math.min(tgt.y, floor), d >= soft ? top : tgt.y - ((d + soft) * (d + soft)) / (4 * soft)); /* aber nie so tief, dass beim Knien die Zehen im Boden stecken */ } }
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
/** Winkel, der weich in eine Grenze läuft: bis `a` unverändert, nie über `top` */
const upTo = (x: number, a: number, top: number) => { const d = Math.abs(x) - a; return d <= 0 ? x : Math.sign(x) * (top - (top - a) * Math.exp(-d / (top - a))); };
/**
 * Was Wirbelsäule und Hals hergeben. Schläge schreiben Drehungen von Hüfte, Bauch, Brust und Blick einzeln vor, und Anlauf, Zielen und Trägheit kommen dazu: Zusammen standen Köpfe bis zu 147° und Brustkörbe 94° verdreht.
 * Der Hals gibt nach und verliert das Ziel aus dem Blick; was der Rumpf nicht schafft, übernimmt die Hüfte, damit Hände und Waffe bleiben, wo der Schlag sie braucht.
 */
function limits(P: Pose) {
  const twist = P[C.spine + 1]! + P[C.chest + 1]!, kept = upTo(twist, 0.75, 1.05); if (kept !== twist) { const over = twist - kept, k = kept / twist; P[C.spine + 1]! *= k; P[C.chest + 1]! *= k; P[C.hipR + 1]! += over; }
  P[C.head]! = upTo(P[C.head]!, 0.7, 1.05); P[C.head + 1]! = upTo(P[C.head + 1]!, 0.9, 1.3); P[C.head + 2]! = upTo(P[C.head + 2]!, 0.5, 0.8);
}
export function solveBiped(S: BoneState, P: Pose, b: Body, o: BipedOpts) {
  limits(P);
  const LL = b.legU + b.legL, rest = S.rest;
  // Rumpf
  S.p[0]!.copy(rest[0]!); S.p[0]!.x += P[C.hip]! * LL; S.p[0]!.y += P[C.hip + 1]! * LL + o.hover; S.p[0]!.z += P[C.hip + 2]! * LL; euler(P, C.hipR, S.q[0]!);
  S.follow(B.spine); S.q[B.spine]!.multiply(euler(P, C.spine, q1)); S.follow(B.chest); S.q[B.chest]!.multiply(euler(P, C.chest, q1));
  S.follow(B.neck); S.q[B.neck]!.multiply(euler(P, C.head, q1, 0.45)); S.follow(B.head); S.q[B.head]!.multiply(euler(P, C.head, q1, 0.55));
  solveLeg(S, P, b, o, true); solveLeg(S, P, b, o, false); /* zuerst: Hände und Waffen weichen ihnen aus */ frame(S.q[B.chest]!); aim(); solveArm(S, P, b, o, true); solveArm(S, P, b, o, false);
}
/** Dreht die ganze Figur (Rolle, Sturz, Wirbel). */
export function applyRoot(S: BoneState, P: Pose, LL: number, upTo: number) {
  const y = P[C.root]!, p = P[C.root + 1]!, r = P[C.root + 2]!, h = P[C.root + 3]! * LL; if (Math.abs(y) + Math.abs(p) + Math.abs(r) + Math.abs(h) < 1e-4) return;
  turn(p, y, r, qRoot); pivot.set(0, P[C.root + 4]! * LL, 0);
  for (let i = 0; i < upTo; i++) { S.p[i]!.sub(pivot).applyQuaternion(qRoot).add(pivot); S.p[i]!.y += h; S.q[i]!.premultiply(qRoot); }
}
