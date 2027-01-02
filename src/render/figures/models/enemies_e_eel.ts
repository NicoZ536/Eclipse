/** Prielaal: armdicker, alter Aal mit gebleichtem Schädeldach und einem Bruchstück Harpune im Rücken. Vorn richtet er sich auf wie eine Schlange, hinten zieht er den langen Leib in Schlingen nach. Hüfte, Rücken, Brust und Kopf führen die Pose, der Leib folgt als Schnur. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Ring, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { C, type Key, type Pose } from '../anim/pose';
import { leather, stone } from '../parts/body';
import { DARK, PI, SEA, barnacle, bump, clam, hawser, kelp, lerp, ramp } from './enemies_e_bits';

const RAW = { raw: true, noise: 0.4 };
const BACK = stone('#565e58', '#6a6e60', RAW), BELLY = stone('#c9c3a0', '#b3ae8f', { ...RAW, noise: 0.2 }), FIN = leather('#96997a', '#6c7463', RAW), GUM = stone('#8f7f86', '#7a6a72', RAW), SKULL = SEA.mask;
/** Glieder des Leibs, ihr Abstand, Länge hinter dem Kopf */ const N = 15, GAP = 0.21, LEN = (N - 1) * GAP;
/** Halbmesser entlang des Leibs, 0 Kopf … 1 Schwanz */ const girth = (t: number) => 0.15 + 0.035 * Math.sin(Math.min(1, t * 2.4) * PI) - 0.13 * Math.max(0, t - 0.3) ** 1.35 / 0.62;

export function creekEel(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.3, legL: 0.3, ankle: 0, hipH: 0.34, hipW: 0.06, spine: 0.24, chest: 0.22, neckH: 0.18, neck: 0.1, shW: 0.1, shH: 0.1, armU: 0.12, armL: 0.12, head: 0.24 })), hd = rig.at('head'), seg = Array.from({ length: N }, (_, i) => rig.bone('x_leib' + i, 'hips', [0, 1.6, -i * GAP])), jaw = rig.bone('x_kiefer', 'head', [0, hd[1] - 0.01, hd[2] + 0.02]);
  const s = new Sculpt(rig, detail), sk: Skin = (_x, _y, z) => { const f = Math.min(N - 1.001, Math.max(0, -z / GAP)), i = Math.floor(f), k = f - i, w = k * k * (3 - 2 * k); return ['x_leib' + i, 1 - w, 'x_leib' + (i + 1), w]; };
  trunk(s, sk); head(s); s.keep(() => harpoon(s, sk)); s.plug(() => s.ball([0, 1.6, -0.03], [0.14, 0.16, 0.07], BELLY, { skin: 'x_leib0', seg: 9, rows: 6 })); // die Kugel schließt den Hals unter dem Schädel
  // Füllung, wo die abgetrennte Schlinge ansetzte: unten Bauch, oben Rücken. Ganz in Bauchfarbe stand sie als heller Fleck hinter der Harpune
  for (const [paint, y, rx, ry] of [[BELLY, 1.525, 0.115, 0.105], [BACK, 1.6, 0.13, 0.145]] as const) s.plug(() => s.loft([-0.12, -0.3, -0.5, -0.7, -0.9, -1.15].map((z, i) => ({ p: [0.01, y, z] as V3, r: [i ? rx : rx * 0.8, i ? ry : ry * 0.85] as [number, number] })), paint, { skin: sk, seg: 9, caps: true, crease: 70 }));
  const path = new Trail(seg), jw = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  return {
    key: 'creek_eel', geometry: s.finish({ aoReach: 0.3, ground: 0 }), rig, style: 'claw', height: 1.25, bound: 3.6, dissolve: '#b9d3bf', tip: [0, 0, 0.4], opts: { reach: 0, wide: 0 }, gait: { swing: 0, swingR: 0, lean: 0.2, sway: 0.4, bob: 0.2, stride: 1.4, lift: 0 }, rest: [],
    stance: { hip: [0, 0, 0.1], hipR: [0.5, 0, 0], spine: [-0.5, 0, 0], chest: [0.35, 0, 0], head: [0.1, 0, 0], R: [-0.2, -0.8, 0], L: [0.2, -0.8, 0], fR: [0, 0, 0], fL: [0, 0, 0], jaw: 0.12 },
    clips: { attack1: { k: bite, o: { strike: true, heft: 0.4 } }, leap: { k: plunge, o: { blend: 0.14, fullBody: true } }, spawn: { k: burst, o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01 } }, hit: { k: flinch, o: { phased: false, dur: 0.35, blend: 0.03 } }, stagger: { k: reel, o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 } }, death: { k: die, o: { phased: false, dur: 1.3, hold: true, fullBody: true, blend: 0.06 } } },
    moves: { ee_burst: { k: burstUp, o: { blend: 0.01, fullBody: true } }, ee_dive: { k: plunge, o: { blend: 0.14, fullBody: true } } },
    // Im Kriechen legt er sich flach und der Hals pendelt mit den Schlingen
    life: (c) => { const P = c.P, k = c.clip ? 0 : Math.min(1, c.speed * 3), w = Math.sin(path.beat(c)); P[C.hipR]! += 0.42 * k; P[C.spine]! += 0.2 * k; P[C.head]! -= 0.5 * k; P[C.hip + 1]! -= 0.12 * k; for (const [i, a] of [[C.hipR + 1, 0.16], [C.chest + 1, -0.14], [C.head + 1, -0.1]] as const) P[i]! += a * w * (0.25 + 0.75 * k) * (c.clip ? 0.2 : 1); P[C.jaw]! += c.clip ? 0 : 0.1 * Math.max(0, Math.sin(c.t * 1.9)); },
    extra: (c) => { const S = c.S, P = c.P; path.lay(c, P); S.q[jaw]!.multiply(jw.setFromAxisAngle(X, 0.95 * Math.max(0, P[C.jaw]!))); S.p[B.wpnR]!.copy(S.p[B.head]!); S.q[B.wpnR]!.copy(S.q[B.head]!); },
  };
}
/**
 * Der Leib hinter dem Kopf: vorn eine Kurve durch Kopf, Brust und Hüfte bis zum Boden, dahinter eine Schnur, bei der jedes Glied dem vorigen folgt. Gerechnet wird in einer Ebene, die sich mit der Figur weder dreht
 * noch bewegt: So bleiben die Schlingen beim Wenden liegen. Drehung und Weg liest sie aus der Blickrichtung der Kamera und dem Tempo.
 */
class Trail {
  private mem = new WeakMap<object, { x: Float64Array; z: Float64Array; yaw: number; beat: number }>();
  private p = Array.from({ length: N }, () => new THREE.Vector3()); private t = new THREE.Vector3(); private x = new THREE.Vector3(); private y = new THREE.Vector3(); private m = new THREE.Matrix4(); private a = new THREE.Vector3(); private b = new THREE.Vector3();
  constructor(private ids: number[]) {}
  private of(c: ExtraCtx) { let m = this.mem.get(c.S); if (!m) { m = { x: new Float64Array(N), z: new Float64Array(N), yaw: NaN, beat: c.t }; for (let i = 0; i < N; i++) m.z[i] = -i * GAP; this.mem.set(c.S, m); } return m; }
  beat(c: ExtraCtx) { return this.of(c).beat; }
  lay(c: ExtraCtx, P: Pose) {
    const S = c.S, m = this.of(c), p = this.p, yaw = -Math.atan2(c.view.x, c.view.z), h = c.speed * 5 * c.dt, dt = Math.min(0.05, c.dt); m.beat += dt * (1.3 + 11 * c.speed);
    // Kopf bis Boden: Hermite-Bogen, der am Hals der Kopfrichtung folgt und flach nach hinten ausläuft
    const head = S.p[B.head]!, hq = S.q[B.head]!, hip = S.p[B.hips]!, chest = S.p[B.chest]!, up = P[C.fL]!; this.a.set(0, 0.0, -1).applyQuaternion(hq); this.b.copy(chest).lerp(hip, 0.5); let d = 0, i = 1; p[0]!.copy(head).addScaledVector(this.a, 0.02);
    const G = this.t.set(hip.x * 0.4, 0.17, hip.z - 0.34 + 0.3 * up), Q = this.x, prev = this.y.copy(p[0]!), K = 60, col = up > 0.5;
    for (let k = 1; k <= K && i < N; k++) { const t = k / K, u = 1 - t; Q.set(0, 0, 0).addScaledVector(p[0]!, u * u * u).addScaledVector(this.a.set(0, col ? -1 : -0.35, col ? -0.05 : -0.9).applyQuaternion(hq).multiplyScalar(0.28).add(p[0]!), 3 * u * u * t).addScaledVector(this.b, 3 * u * t * t).addScaledVector(G, t * t * t); const way = Q.distanceTo(prev); while (i < N && d + way >= i * GAP) p[i]!.copy(prev).lerp(Q, (i++ * GAP - d) / way); d += way; prev.copy(Q); }
    // Die Schnur setzt dort an, wo der Bogen aufhört, auch mitten in einem Glied: Sonst spränge der ganze Leib um ein Glied, sobald der Hals eines mehr oder weniger fasst
    const first = i, over = d / GAP, gx = G.x, gz = G.z, gy = G.y;
    // Schnur: Weltlage der hinteren Glieder relativ zum Fußpunkt, gedreht mit der Wendung, geschoben um den Weg
    if (Number.isNaN(m.yaw)) m.yaw = yaw; let turn = yaw - m.yaw; m.yaw = yaw; if (turn > PI) turn -= 2 * PI; if (turn < -PI) turn += 2 * PI; if (Math.abs(turn) > 1.2) turn = 0; const cs = Math.cos(-turn), sn = Math.sin(-turn);
    let px = gx, pz = gz, dx = 0, dz = -1; const amp = (0.1 + 0.08 * Math.min(1, c.speed * 3)) * (1 - 0.8 * up), dead = c.clip === 'death' ? Math.min(1, c.u * 1.3) : 0;
    for (let j = first; j < N; j++) {
      let x = m.x[j]! * cs + m.z[j]! * sn, z = -m.x[j]! * sn + m.z[j]! * cs - h; let vx = x - px, vz = z - pz, l = Math.hypot(vx, vz) || 1e-6; vx /= l; vz /= l; const s = j - over, part = j === first ? Math.min(1, s) : 1; if (part < 1) { vx = dx + (vx - dx) * part; vz = dz + (vz - dz) * part; l = Math.hypot(vx, vz) || 1e-6; vx /= l; vz /= l; } const dot = vx * dx + vz * dz; if (dot < 0.86) { const cr = Math.sign(dx * vz - dz * vx) || 1, a = 0.53 * cr; vx = dx * Math.cos(a) - dz * Math.sin(a); vz = dx * Math.sin(a) + dz * Math.cos(a); }
      x = px + vx * GAP * part; z = pz + vz * GAP * part; m.x[j] = x; m.z[j] = z; const f = s / N, w = Math.sin(m.beat - j * 0.75) * amp * (0.5 + 1.8 * f) + dead * 0.16 * Math.sin(j * 1.1), q = Math.max(0, 1 - s / 3), r = girth(j / (N - 1)); p[j]!.set(x - vz * w, lerp(r * 0.96, gy, q * q), z + vx * w); px = x; pz = z; dx = vx; dz = vz;
    }
    for (let j = 1; j < first; j++) { m.x[j] = p[j]!.x; m.z[j] = p[j]!.z; }
    // Ausrichtung: Rücken nach oben, im aufgerichteten Teil nach hinten
    const yy = this.y; for (let j = 0; j < N; j++) { const o = this.ids[j]!, z = this.t.copy(p[Math.max(0, j - 1)]!).sub(p[Math.min(N - 1, j + 1)]!).normalize(), x = this.x; if (!j) x.set(1, 0, 0).applyQuaternion(hq); else if (z.y < 0.8) { x.set(z.z, 0, -z.x); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); this.a.set(1, 0, 0).applyQuaternion(hq); x.normalize().lerp(this.a, Math.max(0, 0.7 - j * 0.15)); } x.addScaledVector(z, -x.dot(z)).normalize(); yy.crossVectors(z, x); if (dead) { const a = dead * 2.4 * ramp(j / N, 0, 0.5); x.multiplyScalar(Math.cos(a)).addScaledVector(yy, Math.sin(a)); yy.crossVectors(z, x); } S.q[o]!.setFromRotationMatrix(this.m.makeBasis(x, yy, z)); S.p[o]!.copy(p[j]!); S.s[o] = 1; }
  }
}
/** Aufgerichtet als Säule: fL[0] = 1 */
const pillar = { fL: [1, 0, 0] }, flat = { fL: [0, 0, 0] };
/** Zuschnappen: der Hals legt sich in ein S, dann schnellt der Kopf vor, beißt zu und reißt */
const bite: Key[] = [
  { u: 0.5, hip: [0, 0.1, -0.1], hipR: [0.1, 0.1, 0], spine: [-0.5, 0.1, 0], chest: [0.5, 0.1, 0], head: [0.2, 0.1, 0], jaw: 0.3 }, { u: 0.86, hip: [0, 0.16, -0.3], hipR: [-0.2, 0.15, 0], spine: [-0.5, 0.15, 0], chest: [0.7, 0.12, 0], head: [0.1, 0.1, 0], jaw: 1.1 },
  { u: 1.04, hip: [0, -0.04, 0.9], hipR: [0.9, 0, 0], spine: [0.1, 0, 0], chest: [0.1, 0, 0], head: [-0.9, 0, 0], jaw: 1.15 }, { u: 1.12, jaw: 0.02 }, { u: 1.36, hip: [0, -0.04, 0.8], hipR: [0.86, 0.1, 0], chest: [0.1, 0.3, 0.2], head: [-0.7, 0.35, 0.6], jaw: 0 }, { u: 1.62, hip: [0, 0, 0.6], hipR: [0.8, -0.05, 0], chest: [0.1, -0.2, -0.2], head: [-0.6, -0.25, -0.5], jaw: 0 }, { u: 2.1, hip: [0, 0, 0.3], jaw: 0.2 },
];
/** Abtauchen: bäumt sich auf, knickt über und fährt kopfüber hinab; die Tiefe gibt die Simulation vor */
const plunge: Key[] = [
  { u: 0.5, hip: [0, 0.4, 0], hipR: [0.05, 0, 0], spine: [-0.25, 0, 0], chest: [0.1, 0, 0], head: [0.1, 0, 0], jaw: 0.3 }, { u: 0.85, hip: [0, 0.8, 0.1], hipR: [0.2, 0, 0], spine: [0.3, 0, 0], chest: [0.6, 0, 0], head: [0.7, 0, 0], jaw: 0.1 }, { u: 1.05, hip: [0, 0.8, 0.5], hipR: [0.9, 0, 0], spine: [0.7, 0, 0], chest: [0.7, 0, 0], head: [0.5, 0, 0], jaw: 0 }, { u: 1.4, hip: [0, 0.7, 0.7], hipR: [1.5, 0, 0], spine: [0.7, 0, 0], chest: [0.5, 0, 0], head: [0.3, 0, 0] }, { u: 2, hip: [0, 0.2, 0.7], hipR: [1.6, 0, 0], spine: [0.7, 0, 0], chest: [0.4, 0, 0], head: [0.2, 0, 0] },
];
/** Hervorschießen: steht unten als Säule mit weit offenem Maul bereit, schießt senkrecht heraus und fällt mit vollem Gewicht nach vorn */
const burstUp: Key[] = [
  { u: 0, hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.7, 0, 0], jaw: 0.4, ...pillar }, { u: 0.9, hip: [0, -0.2, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.8, 0, 0], jaw: 0.6, ...pillar }, { u: 1.3, hip: [0, 0.6, 0], hipR: [0, 0, 0], spine: [-0.06, 0, 0], chest: [-0.06, 0, 0], head: [-1.0, 0, 0], jaw: 1.2, ...pillar },
  { u: 1.95, hip: [0, 1.9, 0], hipR: [0, 0, 0], spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [-0.9, 0, 0], jaw: 1.25, ...pillar }, { u: 2.2, hip: [0, 1.35, 0.1], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.4, 0, 0], head: [0, 0, 0], jaw: 0.1, fL: [0.6, 0, 0] }, { u: 2.48, hip: [0, -0.1, 0.5], hipR: [1, 0, 0], spine: [0.2, 0, 0], chest: [0.1, 0, 0], head: [-0.9, 0, 0], jaw: 0.4, ...flat }, { u: 2.62, hip: [0, -0.14, 0.45], hipR: [0.96, 0, 0], head: [-0.8, 0.1, 0.1] },
];
const burst: Key[] = [
  { u: 0, hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.8, 0, 0], jaw: 0.5, ...pillar, root: [0, 0, 0, -3, 0] }, { u: 0.4, hip: [0, 1.2, 0], hipR: [0, 0, 0], spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [-0.9, 0, 0], jaw: 1.2, ...pillar, root: [0, 0, 0, 0, 0] }, { u: 0.55, hip: [0, 1.2, 0.1], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.4, 0, 0], head: [0, 0, 0], fL: [0.6, 0, 0] }, { u: 0.75, hip: [0, -0.1, 0.4], hipR: [0.9, 0, 0], spine: [0.1, 0, 0], head: [-0.8, 0, 0], jaw: 0.3, ...flat, root: [0, 0, 0, 0, 0] },
];
const flinch: Key[] = [{ u: 0.2, hip: [0.1, 0, -0.2], hipR: [0, 0.3, 0.2], spine: [-0.5, 0.2, 0.1], chest: [0.2, 0.3, 0.2], head: [-0.2, 0.3, 0.3], jaw: 0.9 }];
const reel: Key[] = [{ u: 0.12, hip: [0.1, 0.2, -0.3], hipR: [-0.3, 0.2, 0.2], spine: [-0.5, 0.2, 0.1], chest: [0, 0.2, 0.2], head: [-0.5, 0.3, 0.3], jaw: 1.2 }, { u: 0.4, hip: [0, -0.2, 0.5], hipR: [1.1, 0.2, 0], spine: [0.1, 0.1, 0], chest: [0.1, 0.2, 0], head: [-0.7, 0.2, 0.3], jaw: 0.6 }, { u: 0.8, hip: [0, -0.2, 0.45], hipR: [1.08, -0.2, 0], chest: [0.1, -0.2, 0], head: [-0.7, -0.2, -0.3], jaw: 0.4 }];
const die: Key[] = [{ u: 0.12, hip: [0, 0.5, -0.1], hipR: [-0.2, 0.1, 0], spine: [-0.3, 0.1, 0], chest: [0, 0, 0], head: [-0.6, 0, 0], jaw: 1.2 }, { u: 0.4, hip: [0, -0.2, 0.6], hipR: [1.2, 0.3, 0.2], spine: [0.2, 0.2, 0], chest: [0.1, 0.2, 0.3], head: [-0.9, 0.2, 0.9], jaw: 0.7 }, { u: 0.52, hip: [0, -0.12, 0.6], head: [-0.9, 0.2, 1.1] }, { u: 1, hip: [0, -0.26, 0.6], hipR: [1.26, 0.35, 0.3], spine: [0.2, 0.2, 0], chest: [0.1, 0.25, 0.4], head: [-0.9, 0.2, 1.3], jaw: 0.6 }];

/** Leib entlang −z in Höhe 1,6: Rücken dunkel, Bauch hell, darüber ein durchgehender Flossensaum */
function trunk(s: Sculpt, sk: Skin) {
  const Y = 1.6, n = 26, ring = (i: number, k: number, dy: number, w = 1): Ring => { const t = i / n, r = girth(t); return { p: [0, Y + dy * r, -t * LEN], r: [r * 0.92 * k * w, r * k] }; };
  s.loft(Array.from({ length: n + 1 }, (_, i) => ring(i, 1, 0)), BACK, { skin: sk, seg: 10, caps: true, crease: 70, hatch: 1.4, shade: (_a, v) => 1 - 0.14 * Math.sin(v * 90) }); s.loft(Array.from({ length: n + 1 }, (_, i) => ring(i, 0.9, -0.2, 0.92)), BELLY, { skin: sk, seg: 9, caps: true, crease: 70, hatch: 1.4, line: false });
  // helle Flecken an den Flanken, unregelmäßig
  for (let i = 0; i < 13; i++) { const t = 0.05 + i * 0.066, r = girth(t), m = i % 2 ? 1 : -1, a = m * (0.75 + 0.3 * Math.sin(i * 2.7)); s.at([Math.sin(a) * r * 0.85, Y + Math.cos(a) * r * 0.93, -t * LEN], [0, 0, -a], 1, () => s.ball([0, 0, 0], [r * 0.34, 0.012, r * (0.5 + 0.2 * Math.sin(i * 1.7))], FIN, { skin: sk, seg: 7, rows: 3, noOcc: true, line: false })); }
  const fin = (t: number) => (0.05 + 0.13 * Math.sin(Math.min(1, t * 1.15) * PI) ** 0.6) * (1 + 0.16 * Math.sin(t * 60)); s.cloth((u, v) => { const t = lerp(0.12, 1.02, u), r = girth(Math.min(1, t)); return [0.012 * Math.sin(u * 40) * v, Y + r * 0.9 + v * fin(u), -t * LEN - v * 0.09]; }, FIN, { skin: sk, nu: 26, nv: 2, side: 1, thick: 0.02, wear: 0.24, hatch: 0, inner: 0.9, crease: 40, shade: (u, v) => 0.8 + 0.3 * v + 0.14 * Math.sin(u * 150) });
  s.cloth((u, v) => { const t = lerp(0.5, 1.02, u), r = girth(Math.min(1, t)); return [0, Y - r * 0.9 - v * 0.11 * Math.sin((0.1 + 0.85 * u) * PI), -t * LEN - v * 0.06]; }, FIN, { skin: sk, nu: 12, nv: 1, side: 1, thick: 0.018, wear: 0.2, hatch: 0, inner: 0.9 });
  for (const [t, a, r] of [[0.33, 0.7, 0.055], [0.37, 0.4, 0.04], [0.62, -0.7, 0.04]] as const) { const g = girth(t); barnacle(s, [Math.sin(a) * g * 0.88, Y + Math.cos(a) * g * 0.95, -t * LEN], [Math.sin(a), Math.cos(a), 0], r, sk); } for (const [t, a, r] of [[0.46, 0.5, 0.1], [0.5, 0.95, 0.08]] as const) { const g = girth(t); clam(s, [Math.sin(a) * g * 0.8, Y + Math.cos(a) * g * 0.86, -t * LEN], [-0.9, a, 0.3], r, sk, SEA.mussel); }
  s.both((sd) => { const o = { skin: 'x_leib1' } as const; s.cloth((u, v) => [0.13 + v * 0.17, Y - 0.05 - 0.1 * v + 0.03 * Math.sin(u * 7), -0.16 - u * (0.1 + 0.1 * v) - v * (sd > 0 ? 0.12 : 0.07)], FIN, { ...o, nu: 4, nv: 3, side: -1, thick: 0.018, wear: 0.22, hatch: 0, inner: 0.9 }); });
}
/** Kopf: langes Maul mit Fangzähnen, blankes Schädeldach, Barteln, tote helle Augen */
function head(s: Sculpt) {
  const h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], o = { skin: 'head' } as const, J = { skin: 'x_kiefer' } as const;
  s.loft([{ p: P(0, 0.0, -0.24), r: [0.135, 0.13] }, { p: P(0, 0.02, -0.15), r: [0.17, 0.155] }, { p: P(0, 0.02, -0.06), r: [0.165, 0.145] }, { p: P(0, 0.035, 0.05), r: [0.155, 0.115] }, { p: P(0, 0.03, 0.2), r: [0.115, 0.075] }, { p: P(0, 0.025, 0.36), r: [0.085, 0.055] }, { p: P(0, 0.02, 0.44), r: [0.045, 0.03] }], BACK, { ...o, seg: 10, caps: true, crease: 60, hatch: 1.4 });
  // Schädeldach: am Hinterhaupt breit und gezackt, über den Augen eingezogen, die Schnauze schmal; Naht längs, Bruch auf der rechten Seite
  const cap = (u: number, v: number): V3 => { const a = lerp(-1.3, 1.3, u), q = Math.abs(a), z = lerp(-0.2 + 0.07 * Math.sin(q * 5), 0.43, v), t = Math.max(0, (z + 0.2) / 0.63), w = lerp(0.172, 0.066, t ** 1.1) + 0.016 * bump(z, 0.19, 0.05), e = lerp(0.15, 0.064, t ** 0.9), eye = bump(q, 1.02, 0.3) * bump(z, 0.085, 0.065), brow = bump(q, 0.72, 0.2) * bump(z, 0.1, 0.08); return P(Math.sin(a) * w * (1.05 - 0.32 * eye + 0.12 * brow), 0.022 + Math.cos(a) * (e + 0.01) + 0.03 * brow - 0.012 * bump(a, 0, 0.12) - 0.045 * bump(z, 0.16, 0.05) * Math.cos(a), z); };
  s.plate(cap, SKULL, { ...o, nu: 12, nv: 9, trim: 0.03, from: P(0, 0, 0.1), thick: 0.016, raise: 0.002, crease: 38, hatch: 0.1 }); s.crack(cap, [[0.72, 0.02], [0.66, 0.16], [0.72, 0.28], [0.64, 0.42]], 0.014, DARK, { ...o, from: P(0, 0, 0.1), lift: 0.022 });
  for (const m of [1, -1]) s.ball(P(m * 0.028, 0.092, 0.37), [0.014, 0.012, 0.03], DARK, { ...o, seg: 5, rows: 3, noOcc: true, line: false });
  s.loft([{ p: P(0, -0.03, -0.02), r: [0.11, 0.02] }, { p: P(0, -0.015, 0.2), r: [0.09, 0.02] }, { p: P(0, -0.01, 0.38), r: [0.05, 0.014] }], GUM, { ...o, seg: 8, caps: true, noOcc: true });
  s.loft([{ p: P(0, -0.08, -0.12), r: [0.12, 0.07] }, { p: P(0, -0.075, 0.04), r: [0.13, 0.052] }, { p: P(0, -0.06, 0.2), r: [0.1, 0.04] }, { p: P(0, -0.045, 0.38), r: [0.07, 0.034] }, { p: P(0, -0.035, 0.46), r: [0.03, 0.02] }], BELLY, { ...J, seg: 9, caps: true, crease: 55, hatch: 1.3 }); s.loft([{ p: P(0, -0.035, 0.0), r: [0.1, 0.014] }, { p: P(0, -0.022, 0.2), r: [0.078, 0.014] }, { p: P(0, -0.014, 0.4), r: [0.045, 0.01] }], DARK, { ...J, seg: 8, caps: true, noOcc: true, line: false });
  s.both((sd) => {
    s.at(P(0.128, 0.085, 0.085), [-0.3, 1.05, 0], 1, () => { s.ball([0, 0, 0], [0.056, 0.042, 0.026], DARK, { ...o, seg: 7, rows: 4, noOcc: true, line: false }); s.ball([0, 0.002, 0.018], [0.02, 0.022, 0.016], SEA.eye, { ...o, seg: 6, rows: 4, noOcc: true, line: false }); });
    for (let i = 0; i < 5; i++) { if (sd < 0 && i === 3) continue; const z = 0.4 - i * 0.08, x = lerp(0.055, 0.115, i / 4), l = [0.1, 0.075, 0.09, 0.06, 0.055][i]!; s.horn([P(x, 0.0, z), P(x * 1.06, -l * 0.6, z + 0.012), P(x * 0.95, -l, z - 0.005)], 0.017, SEA.shell, { ...o, seg: 4, steps: 2, noOcc: true }); }
    for (let i = 0; i < 4; i++) { const z = 0.41 - i * 0.09, x = lerp(0.045, 0.1, i / 3), l = [0.11, 0.07, 0.08, 0.055][i]!; s.horn([P(x, -0.035, z), P(x * 1.15, -0.035 + l * 0.6, z + 0.016), P(x * 1.05, -0.035 + l, z)], 0.016, SEA.shell, { ...J, seg: 4, steps: 2, noOcc: true }); }
    s.horn([P(0.06, -0.09, 0.32), P(0.1, -0.17, 0.36), P(0.11, -0.27, 0.3)], 0.017, GUM, { ...J, seg: 4, steps: 3, noOcc: true }); s.cloth((u, v) => P(0.13 + 0.03 * v, 0.03 - 0.13 * u - 0.04 * v, -0.08 - v * 0.17 + 0.03 * Math.sin(u * 9)), FIN, { ...o, nu: 4, nv: 2, side: 1, thick: 0.02, wear: 0.2, hatch: 0, inner: 0.9 });
  });
  kelp(s, [P(-0.05, 0.16, -0.06), P(-0.2, 0.12, -0.14), P(-0.26, -0.04, -0.22), P(-0.25, -0.2, -0.24)], 0.036, SEA.kelp, 'head');
}
/** Abgebrochene Harpune schräg im Rücken, Tau um den Schaft */
function harpoon(s: Sculpt, sk: Skin) {
  const b: V3 = [0.05, 1.6 + 0.12, -0.62], at = (l: number): V3 => [b[0] + 0.3 * l, b[1] + 0.86 * l, b[2] - 0.42 * l], k = 'x_leib3'; void sk; s.tube([at(-0.06), at(0.24), at(0.5)], 0.026, SEA.wood, { skin: k, seg: 6, steps: 3, hatch: 0, noOcc: true }); for (const [x, l] of [[0.014, 0.11], [-0.012, 0.06]] as const) { const p = at(0.49), q = at(0.49 + l); s.horn([[p[0] + x, p[1], p[2]], [(p[0] + q[0]) / 2 + x, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [q[0] + x * 1.6, q[1], q[2]]], 0.02, SEA.woodL, { skin: k, seg: 4, steps: 2, noOcc: true }); }
  s.loft([-0.02, 0.0, 0.08, 0.1].map((l, i) => ({ p: at(0.06 + l), r: i % 3 ? 0.045 : 0.03 })), SEA.iron, { skin: k, seg: 7, crease: 30, noOcc: true }); hawser(s, [at(0.26), [0.18, 1.86, -0.74], [0.2, 1.7, -0.86], [0.17, 1.56, -1.02]], 0.02, SEA.rope, (_x, _y, z) => (z > -0.8 ? [k, 1] : ['x_leib4', 1]), 8, 5);
}
