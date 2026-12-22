/** Das Ertrunkene Orakel: schwebende Riesin, deren Augenkranz mit der Perle in der Mitte selbst ein großes Auge bildet; Rock, Haar und Flossen wie unter Wasser. */
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import type { ExtraCtx, FigureModel } from '../model';
import type { ClipSet } from '../anim/clips';
import type { Key } from '../anim/pose';
import { bipedRig, body, type Rig, type V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import { arm, bone, cloth, fist, foreFrame, hairCap, headShape, leather, mantle, neck, skin, torso } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { BRASS, BRONZE, CHALK, CORAL, DARK, EYES, FACETS, PETROL, TILT, crown, fins, halo, haloBones, shards } from './bosses_a_halo';
import { add, bell, lerp, phaseEase, ribbon, shag, surge, wisps } from './bosses_a_kit';

const PI = Math.PI;
const SKIN: Paint = skin('#a5b6ae', '#7c958f'), FACE: Paint = bone('#eee3c8', '#d8cbab', { ao: false, noise: 0.04, raw: true }), BLIND: Paint = cloth('#24384a', '#3b5a68', { raw: true, noise: 0.2 }), HAIR: Paint = cloth('#243243', '#4f7080', { noise: 0.3 }), HAIR2: Paint = cloth('#33475a', '#7492a0', { noise: 0.3 }), KELP: Paint = cloth('#38503f', '#7d8a5c', { noise: 0.35, stipple: true });
/** Spiegelbild: Geister kehren Tonwerte um, darum helles Haar (durchsichtig) und mittlerer Gesichtston */
const MIST_HAIR: Paint = cloth('#b4c4c8', '#dfe6e2', { noise: 0.2 }), MIST_FACE: Paint = bone('#a3aea6', '#7d8c8c', { ao: false, noise: 0.04, raw: true });
const FLESH: Paint = leather('#4b6970', '#a3b3a8', { noise: 0.25 }), SHELL: Paint = bone('#d9d3c0', '#a8b8ae'), CUP: Paint = bone('#dcc2b4', '#c4a496'), HEM: Paint = cloth('#8fa79c', '#b9c2b0');

/** Hüllform des Rocks: eng an der Hüfte, unten weit, nach hinten als Schleppe. v > 1 = längere Bahnen */
const ROBE_LEN = [0.86, 0.94, 0.98, 1.12, 1.26, 1.14, 0.96, 0.9];
const robeAt = (v: number, a: number, k = 1): V3 => { const b = 0.07 * Math.sin(Math.min(1, v) * PI) + 0.1 * v ** 3, z = Math.cos(a); return [Math.sin(a) * (lerp(0.15, 0.5, v) + b) * k, lerp(1.17, 0.02, v), z * (lerp(0.12, 0.44, v) + b) * k - 0.24 * v * v]; };
/** Haar: schwere Strähnen, die über Schultern und Rücken fallen und nur an den Spitzen treiben */
const LOCKS: V3[][] = [
  [[0.11, 1.9, -0.05], [0.25, 1.78, -0.15], [0.31, 1.55, -0.2], [0.36, 1.3, -0.24], [0.48, 1.08, -0.3]], [[-0.11, 1.9, -0.05], [-0.23, 1.76, -0.16], [-0.31, 1.54, -0.24], [-0.38, 1.32, -0.28], [-0.4, 1.02, -0.4]],
  [[0.06, 1.88, -0.13], [0.14, 1.67, -0.29], [0.2, 1.42, -0.34], [0.21, 1.16, -0.42], [0.31, 0.92, -0.52]], [[-0.06, 1.88, -0.13], [-0.13, 1.64, -0.29], [-0.16, 1.38, -0.36], [-0.26, 1.12, -0.42], [-0.2, 0.84, -0.56]], [[0, 1.92, -0.15], [0.02, 1.7, -0.33], [-0.03, 1.44, -0.41], [0.05, 1.14, -0.47], [-0.03, 0.8, -0.62]],
];
/** Fangarme aus dem Schoß, ungleich verteilt: Winkel, Reichweite, Höhe der Spitze, Drehsinn. Sie winden sich quer unter dem Saum hinaus und rollen sich hoch ein – keiner steht wie ein Bein. */
const REACH: V3[][] = ([[1.2, 1.0, 0.62, 1], [2.6, 0.92, 0.3, -1], [4.1, 1.08, 0.42, 1], [5.4, 0.86, 0.85, -1]] as const).map(([a, len, tip, sg]) => [0, 1, 2, 3, 4, 5, 6].map((k): V3 => { const v = k / 6, b = a + sg * 1.35 * v ** 1.6, r = 0.08 + len * Math.sin(v * 2.1) / (1 + 0.25 * v); return [Math.sin(b) * r, 0.92 - 0.76 * Math.sin(v * 1.9) + tip * v ** 2.2 * 0.8, Math.cos(b) * r - 0.05]; }));
const STOLE: V3[] = [[0, 1.2, 0.135], [0, 0.95, 0.22], [0.01, 0.68, 0.29], [0.02, 0.4, 0.34], [0.03, 0.12, 0.35]];

function rigOracle(lite: boolean): { rig: Rig; robe: string[]; tents: number } {
  const rig = bipedRig(body({ hipW: 0.1, shW: 0.2, legU: 0.5, legL: 0.5, spine: 0.16, chest: 0.21, neckH: 0.25, neck: 0.13, head: 0.3, armU: 0.36, armL: 0.35 }));
  const robe: string[] = [], tents = lite ? 2 : 4;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, n = 'robe' + String.fromCharCode(97 + i); rig.chain(n, 'hips', [0, 1, 2, 3, 4].map((k) => robeAt((k / 4) * ROBE_LEN[i]!, a)), { stiff: 0.08, gravity: 6, drag: 3.2, pad: 0.02, radial: [Math.sin(a), 0, Math.cos(a)], ...(i ? { side: robe[i - 1]! } : {}) }); robe.push(n); }
  for (let i = 0; i < tents; i++) rig.chain(`tent${i}_`, 'hips', REACH[i]!, { stiff: 0.07, gravity: 0.8, drag: 3.4, collide: false });
  LOCKS.forEach((p, i) => rig.chain(`hair${i}_`, 'head', p, { stiff: 0.04, gravity: 5, drag: 3.4, collide: false }));
  rig.chain('stole', 'hips', STOLE, { stiff: 0.06, gravity: 3, drag: 3, collide: false });
  for (const [S, m] of [['L', 1], ['R', -1]] as const) { const f = rig.at('fore' + S), h = rig.at('hand' + S), c: V3 = [(f[0] + h[0]) / 2, (f[1] + h[1]) / 2, 0]; rig.chain(`slv${S}`, 'fore' + S, [[c[0], c[1], -0.02], [c[0] + m * 0.03, c[1] + 0.02, -0.26], [c[0] + m * 0.03, c[1] + 0.05, -0.5], [c[0], c[1] + 0.08, -0.76]], { stiff: 0.012, gravity: 24, drag: 3, collide: false }); }
  haloBones(rig); if (!lite) for (let i = 0; i < FACETS; i++) rig.bone(`x_shard${i}`, 'chest', [0, 1.5, 0]); return { rig, robe, tents };
}
const chainPts = (r: Rig, n: string): V3[] => { const c = r.chains.find((x) => x.name === n)!; return [...Array.from({ length: c.count }, (_, i) => r.at(n + i)), c.tip]; };
type SkinFn = (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
const chainOf = (s: Sculpt, n: string): SkinFn => { const f = chainSkin(s.rig, [n]) as SkinFn; return (x, y, z, _u, v) => f(x, y, z, 0.5, v); };

function face(s: Sculpt, lite: boolean) {
  const h = s.rig.at('head'), H = s.rig.body.head, cy = h[1] + H * 0.5, fn = headShape(s, { gaunt: 1, cheek: 1.3, nose: 0.9, jaw: 1.05, long: 1.12 });
  s.later(() => {
    const nu = s.seg(22, 12), nv = s.seg(16, 9), part = s.begin({ skin: 'head', crease: 70 }), id: number[][] = [];
    for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i <= nu; i++) { const q = (i / nu - 0.5) * 2, u = 0.5 + 0.5 * Math.sign(q) * Math.abs(q) ** 1.35, v = Math.min(0.995, Math.max(0.005, j / nv)), x = Math.abs(u - 0.5) * 2; row.push(s.vert(fn(u, v), lite ? MIST_FACE : FACE, 'head', u, 1 - v, 1.4 - 0.4 * bell(x, 0, 0.1) * bell(v, 0.335, 0.012))); } id.push(row); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(part);
  });
  neck(s, SKIN, 0.85);
  s.tube([[-H * 0.08, h[1] + H * 0.185, h[2] + H * 0.4], [0, h[1] + H * 0.178, h[2] + H * 0.455], [H * 0.08, h[1] + H * 0.185, h[2] + H * 0.4]], H * 0.02, { c: '#4d5f70', noise: 0, ao: false }, { skin: 'head', seg: 4, steps: 4 });
  hairCap(s, HAIR, { r: 1.12, front: 0.02, back: 1.2 });
  // schmale dunkle Augenbinde teilt die helle Kalkmaske; eine einzige Tintenspur läuft links darunter hervor
  s.cloth((u, v) => { const a = u * 2 * PI, f = Math.cos(a), q = 1.03 + 0.02 * Math.sin(v * 7 + a * 2); return [Math.sin(a) * 0.4 * H * q, cy + lerp(0.135, 0.0, v) * H - 0.035 * H * f, h[2] + 0.012 + (f > 0 ? 0.485 : 0.5) * f * H * q]; }, BLIND, { skin: 'head', nu: 18, nv: 2, from: [0, cy, h[2]], thick: 0.008, hatch: PI / 2, shade: (u, v) => 1 + 0.25 * Math.sin(v * 9 + u * 12) });
  s.tube([0, 0.33, 0.66, 1].map((k): V3 => add(fn(0.5 + 0.12 * (1 - 0.2 * k), lerp(0.46, 0.2, k)), [0, 0, 0.002])), (t) => 0.01 * (1 - 0.75 * t), DARK, { skin: 'head', seg: 4, steps: 6, noOcc: true });
}
function bust(s: Sculpt, lite: boolean) {
  torso(s, SKIN, { chest: 0.95, waist: 0.8, hip: 0.95, depth: 0.95, gaunt: 0.7, bust: 0.55 }); s.both(() => { arm(s, SKIN, { r: 0.88, muscle: 0.95 }); fist(s, SKIN, { size: 1.18, open: 1, claw: leather('#3a4a52', '#6b7d80'), clawLen: 0.05 }); });
  // nasses Untergewand, darüber ein einziger Brustharnisch, links ausgebrochen
  const fold = (u: number, v: number) => Math.sin(u * 44 + v * 9) * 0.5 + Math.sin(u * 23 - v * 5) * 0.5;
  s.cloth(mantle(1.52, 1.1, (v, a) => { const k = 1 + 0.02 * fold(a / 6.28, v), w = lerp(0.168, 0.15, v) * (1 - 0.18 * bell(v, 0.62, 0.3)); return [w * k, lerp(0.132, 0.12, v) * (1 - 0.14 * bell(v, 0.62, 0.3)) * k * (1 + 0.16 * bell(v, 0.12, 0.2) * Math.max(0, Math.cos(a)))]; }, 0, 2 * PI, [0, 0]), CHALK, { skin: ['chest', 'spine', 'hips'], nu: 22, nv: 6, from: [0, 1.3, 0], thick: 0.008, shade: (u, v) => 0.95 + 0.28 * fold(u, v), wear: 0.03 });
  const form = (sg: number, a0: number, a1: number, y0: number, y1: number, rag: number) => (u: number, v: number): V3 => { const a = lerp(a0, a1 + (rag ? rag * (noise3(v * 6, 2.3, a1 * 3) - 0.35) * u ** 3 : 0), u), y = lerp(y0 - 0.07 * bell(a, 0, 0.45), y1 - 0.09 * bell(a, 0, 0.5), v), t = (y - 1.18) / 0.43, ch = bell(t, 0.62, 0.26); return [Math.sin(a) * lerp(0.148, 0.198, Math.min(1, Math.max(0, t * 1.5))) * (t > 0.85 ? 1 - (t - 0.85) * 0.8 : 1), y, sg * Math.cos(a) ** 0.8 * (0.122 + 0.052 * ch)]; }, tr = { trimPaint: BRASS, from: [0, 1.4, 0] as V3, thick: 0.016 }, cs: Skin = ['chest', 'spine'];
  s.plate(form(1, -1.42, 0.5, 1.6, 1.28, 0.5), BRONZE, { skin: cs, ...tr, nu: 8, nv: 5, trim: 0.08, ridge: (u, v) => 0.012 * bell(u, 0.74, 0.06) + 0.006 * Math.sin(v * 9 + u * 5) ** 2 }); s.plate(form(-1, -1.42, 1.42, 1.6, 1.28, 0), BRONZE, { skin: cs, ...tr, nu: 7, nv: 4, trim: 0.075, ridge: (u) => 0.014 * bell(u, 0.5, 0.05) });
  s.plate((u, v) => { const a = u * 2 * PI; return [Math.sin(a) * lerp(0.07, 0.155, v), lerp(1.665, 1.6, v) - 0.07 * v * Math.max(0, Math.cos(a)), -0.012 + Math.cos(a) * lerp(0.07, 0.13, v)]; }, BRASS, { skin: ['chest', 'neck'], nu: 14, nv: 2, trim: 0.14, closedU: true, from: [0, 1.65, 0], thick: 0.012, ridge: (u) => 0.008 * Math.abs(Math.sin(u * 40)) });
  // linke Schulter: Kammmuschel, fächert sich hoch auf; rechts hängender Tang
  const A = s.rig.at('armL'), shell = (y: number, R: number, x0: number, drop: number) => (u: number, v: number): V3 => { const a = lerp(-1.45, 1.45, u), r = R * lerp(0.08, 1, v) * (1 + 0.05 * v * Math.cos(a * 15)); return [x0 + r * Math.cos(a) * 0.95, y + 0.05 * Math.sin(v * 2.6) - drop * r * r + 0.03 * v ** 4, r * Math.sin(a) * 0.72 - 0.01]; }, ribs = (u: number, v: number) => 0.016 * v * (0.5 + 0.5 * Math.cos((u - 0.5) * 2.9 * 15));
  s.plate(shell(A[1] + 0.02, 0.31, A[0] - 0.08, 2.1), BRONZE, { skin: ['chest', 'shL', 'armL'], trimPaint: BRASS, nu: 14, nv: 3, trim: 0.06, from: [A[0] - 0.05, A[1] - 0.3, 0], thick: 0.016, inner: true }); s.plate(shell(A[1] + 0.075, 0.3, A[0] - 0.12, 1.3), SHELL, { skin: ['chest', 'shL'], trimPaint: CORAL, nu: 20, nv: 4, trim: 0.05, from: [A[0] - 0.05, A[1] - 0.3, 0], thick: 0.02, ridge: ribs, inner: true, crease: 30, hatch: 0.05 });
  for (let i = lite ? 1 : 2; i >= 0; i--) shag(s, [PETROL, KELP, KELP][i]!, 7, (q) => [lerp(-0.05, -0.29, Math.sin(q * PI)), 1.7 - 0.09 * Math.sin(q * PI) + 0.012 * i, lerp(0.14, -0.17, q)], (q) => [-0.07 * Math.sin(q * PI), -0.16 - 0.13 * i, 0.04 * Math.cos(q * PI)], (q) => [-0.7 * Math.sin(q * PI), 0.3, Math.cos(q * PI)], { skin: ['chest', 'shR', 'armR'], seed: 5 + i, puff: 0.04, back: true });
  s.right(() => foreFrame(s, () => s.plate((u, v) => { const a = lerp(-2.6, 2.6, u), r = lerp(0.064, 0.05, v); return [Math.cos(a) * r, -0.06 - v * 0.22, Math.sin(a) * r]; }, BRONZE, { skin: 'foreL', trimPaint: BRASS, nu: 7, nv: 2, trim: 0.13, from: [0, -0.15, 0], thick: 0.012 }))); // Schiene nur rechts
  for (const S of ['L', 'R'] as const) { const f = s.rig.at('fore' + S), h = s.rig.at('hand' + S), P = chainPts(s.rig, 'slv' + S), inX = S === 'L' ? -1 : 1; ribbon(s, 'slv' + S, S === 'L' ? CHALK : PETROL, P, [h[0] - f[0], h[1] - f[1], 0], (v) => 0.17 + 0.07 * Math.sin(v * PI) - 0.03 * v, [P[1]![0] + inX, P[1]![1], P[1]![2]], { nu: 7, nv: 7, wear: 0.36, folds: 1.7, hem: S === 'L' ? PETROL : HEM }); } // Schleierärmel
}

function depths(s: Sculpt, names: string[], tents: number) {
  for (let i = 0; i < tents; i++) {
    const p = REACH[i]!, sk = chainOf(s, `tent${i}_`), R = (t: number) => 0.088 * (1 - t) ** 0.75 + 0.008; s.tube(p, R, FLESH, { skin: sk, seg: 7, steps: 15, crease: 60 });
    for (let k = 0; k < 5; k++) { const t = 0.42 + k * 0.11, c = curve(p, t), w = Math.hypot(c[0], c[2]) || 1, out: V3 = [c[0] / w, 0.25, c[2] / w]; s.ball(add(c, out, R(t) * 0.8), R(t) * 0.5, CUP, { skin: (x, y, z) => sk(x, y, z, 0.5, t), seg: 5, rows: 3, noOcc: true }); }
  }
  const closed = chainSkin(s.rig, names, true) as SkinFn, fold = (u: number, v: number) => Math.sin(u * 2 * PI * 9 + v) * 0.6 + Math.sin(u * 2 * PI * 5 + 1.3) * 0.4;
  // ein großer Petrolrock mit tief zerrissenem Saum
  const end = (u: number) => { const f = u * 8, i = Math.floor(f) % 8, k = f - Math.floor(f); return lerp(ROBE_LEN[i]!, ROBE_LEN[(i + 1) % 8]!, k); };
  s.cloth((u, v) => robeAt(v * 0.93 * end(u), u * 2 * PI, 1 + 0.09 * v * fold(u, v)), PETROL, { skin: (x, y, z, u, v) => closed(x, y, z, u % 1, v * 0.93), nu: 34, nv: 9, from: [0, 0.7, 0], wear: 0.3, thick: 0.012, crease: 70, hem: HEM, hemW: 0.05, shade: (u, v) => 0.98 + 0.34 * fold(u, v) * (0.35 + v) });
  // helle Kalkbahnen darüber: zwei als Schleppe, je eine seitlich, ungleich lang
  for (const [i, w, L, p] of [[4, 0.15, 1, CHALK], [3, 0.12, 0.92, HEM], [6, 0.11, 0.8, CHALK], [1, 0.1, 0.62, CHALK]] as const) { const a = (i / 8) * 2 * PI, pts = [0.02, 0.3, 0.55, 0.8, 1].map((v) => robeAt(v * ROBE_LEN[i]! * L, a, 1.09)); ribbon(s, names[i]!, p, pts, [Math.cos(a), 0, -Math.sin(a)], (v) => w * (0.62 + 0.75 * Math.sin(Math.min(1, v * 1.1) * PI * 0.7)) * (1 - 0.35 * v), [0, 0.5, 0], { nu: 5, nv: 9, wear: 0.26, folds: 1.3, curl: 0.2, skin: (x, y, z, _u, v) => closed(x, y, z, i / 8, lerp(0.02, L, v)) }); }
  ribbon(s, 'stole', CHALK, STOLE.map((p) => add(p, [0, 0, 0.035])), [1, 0, 0], (v) => 0.085 + 0.05 * v, [0, 0.7, 0], { nu: 6, nv: 10, wear: 0.2, folds: 0.6, curl: 0.12, edge: BRASS, hem: PETROL });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.52; s.plate((u, v) => { const x = u * 2 - 1, b = a + x * 0.5 * (0.55 + 0.45 * Math.sin(v * 2.4 + 0.4)), r = 1.07 + 0.16 * v; return [Math.sin(b) * 0.155 * r, 1.2 - v * 0.14 * (1 - 0.32 * x * x), Math.cos(b) * 0.126 * r]; }, i % 2 ? BRONZE : SHELL, { skin: 'hips', trimPaint: BRASS, nu: 4, nv: 1, trim: 0.12, from: [0, 1.15, 0], thick: 0.012, ridge: (u) => 0.005 * Math.abs(Math.sin(u * 13)) }); } // Muschelgürtel
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), W = new THREE.Vector3(), AX = new THREE.Vector3(), Q = new THREE.Quaternion(), NONE = new THREE.Quaternion(), UP = new THREE.Vector3(), M = new THREE.Matrix4(), SH = Array.from({ length: FACETS }, (_, i) => `x_shard${i}`), EY = EYES.map((_, i) => `x_eye${i}`), CALLS = new Set(['roar', 'shout', 'castUp', 'summon', 'channel']), FLOODS = new Set(['slam', 'castGround']), THROWS = new Set(['cast', 'castGround', 'throw', 'heavy']);
/** im Rumpf parken, sonst bleibt ein Tuschepunkt */
const hide = (c: ExtraCtx, i: number) => { if (c.S.s[i]! < 0.03) { c.S.s[i] = 0.001; c.S.p[i]!.copy(c.S.p[2]!); } };
const ramp = (k: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
function live(c: ExtraCtx) {
  const S = c.S, r = c.rig, k = phaseEase(S, c.phase, c.dt), magic = CALLS.has(c.clip) ? surge(c.u) : 0, throwing = THROWS.has(c.clip) ? surge(c.u) : 0, flood = FLOODS.has(c.clip) ? surge(c.u) : 0, dead = c.clip === 'death' ? Math.min(1, c.u * 1.4) : 0;
  // der Kranz dreht sich stets dem Betrachter zu: von jeder Seite ein Auge
  let i = r.id('x_halo'); S.s[i] = (1 + 0.1 * k + 0.08 * magic) * (1 - 0.3 * dead); S.q[i]!.slerp(NONE, 0.75 * (1 - dead)).multiply(Q.setFromAxisAngle(Y, Math.atan2(c.view.x, c.view.z) * (1 - dead))).multiply(Q.setFromAxisAngle(X, -0.12 * k)).slerp(S.q[2]!, dead).multiply(Q.setFromAxisAngle(AX.set(0, Math.sin(-TILT), Math.cos(TILT)), Math.sin(c.t * 0.45) * 0.09 * (1 + k) + dead * 0.7)); S.p[i]!.y += 0.02 * Math.sin(c.t * 1.3) - 0.3 * dead + 0.1 * flood;
  if (flood) { W.set(c.view.x, 0, c.view.z).normalize(); S.p[i]!.addScaledVector(W, -0.2 * flood); } // beim Flutschlag weicht der Kranz hinter den Kopf zurück und gibt das Gesicht frei
  i = r.id('x_rays'); S.follow(i); S.s[i] = S.s[i]! * (0.9 + 0.22 * k + 0.08 * magic);
  EY.forEach((n, j) => { i = r.id(n); S.follow(i); const want = j < 3 ? 1 : j < 5 ? ramp(k, 0.15, 0.4) : ramp(k, 0.65, 0.9), blink = Math.sin(c.t * 0.83 + j * 2.1) > 0.985 ? 0.2 : 1; S.s[i] = S.s[i]! * Math.max(want, magic) * blink * (1 - dead); hide(c, i); });
  i = r.id('x_pearl'); S.follow(i); S.s[i] = (1 + 0.1 * k + 0.22 * Math.max(magic, throwing) + 0.02 * Math.sin(c.t * 2.4)) * (1 - 0.6 * dead); if (!dead) { W.copy(c.view).normalize(); AX.crossVectors(Y, W).normalize(); S.q[i]!.setFromRotationMatrix(M.makeBasis(AX, UP.crossVectors(W, AX), W)); }
  // Flossen: eingefaltet wie ein Umhang, je Phase und beim Wirken weiter gespreizt
  const span = Math.min(1.12, 0.5 * ramp(k, 0.1, 0.45) + 0.5 * ramp(k, 0.6, 0.95) + 0.35 * magic + 0.55 * flood), beat = Math.sin(c.t * 1.6) * (0.05 + 0.05 * span) + c.speed * 0.12;
  for (const [n, m] of [['x_finL', 1], ['x_finR', -1]] as const) { i = r.id(n); S.s[i] = (0.6 + 0.52 * span) * (1 - 0.35 * dead); S.q[i]!.multiply(Q.setFromAxisAngle(Y, m * (0.95 - 0.95 * span + beat))).multiply(Q.setFromAxisAngle(Z, m * (-0.8 + 0.8 * span - 0.4 * dead + beat * 0.6))); }
  if (r.has('x_shard0')) SH.forEach((n, j) => { // zwei, vier, sechs Scherben kreisen; beim Wirken fächern sie auf bzw. schießen nach vorn
    i = r.id(n); const on = j < 2 ? 1 : j < 4 ? ramp(k, 0.1 + j * 0.05, 0.4) : ramp(k, 0.4 + j * 0.05, 0.9), a = c.t * (0.4 + 0.35 * k) + (j * PI) + (j >> 1) * 1.05, rad = 1.0 + 0.12 * k + 0.2 * magic + 0.4 * flood + 0.05 * Math.sin(c.t + j * 2);
    W.set(Math.sin(a) * rad, -0.3 + 0.2 * Math.sin(j * 2.1 + c.t * 0.8) + 0.3 * magic, Math.cos(a) * rad); if (throwing) { AX.set((j % 2 ? 1 : -1) * (0.16 + 0.09 * (j >> 1)), 0.16 * Math.cos(j * 2.4), 0.95); W.lerp(AX, throwing * 0.8); }
    const p = S.p[i]!; p.add(W.applyQuaternion(S.q[0]!)); if (dead) p.y += (0.05 - p.y) * dead * dead; S.q[i]!.multiply(Q.setFromAxisAngle(Y, a + 0.35 * Math.sin(c.t * 0.7 + j))).multiply(Q.setFromAxisAngle(X, -0.5 + 0.3 * Math.sin(c.t * 0.9 + j * 1.3) - dead)).multiply(Q.setFromAxisAngle(Z, 0.5 * Math.sin(j * 2.7) + 0.2 * Math.sin(c.t + j))); S.s[i] = on; hide(c, i);
  });
}

/** Tod: bäumt sich auf, sinkt in die eigenen Bahnen und kippt zurück */
const death: Key[] = [
  { u: 0.14, hip: [0, 0.06, -0.05], hipR: [-0.1, 0, 0], spine: [-0.2, 0, 0], chest: [-0.35, 0, 0], head: [-0.45, 0, 0], R: [-0.75, 0.3, 0.1], L: [0.75, 0.35, 0.1], root: [0, 0, 0, 0, 0] },
  { u: 0.5, hip: [0, -0.62, 0], hipR: [0.25, 0.1, 0], spine: [0.3, 0, 0.08], chest: [0.25, 0, 0.05], head: [0.45, 0, 0.1], R: [-0.4, -0.7, 0.45], L: [0.45, -0.6, 0.5], root: [0, 0, 0, 0, 0] },
  { u: 1, hip: [0, -1.08, 0.05], hipR: [0.5, 0.25, 0.25], spine: [0.45, 0.1, 0.2], chest: [0.35, 0.05, 0.2], head: [0.5, 0.3, 0.3], R: [-0.55, -0.55, 0.62], L: [0.6, -0.45, 0.62], root: [0.15, 0, 0, 0, 0] },
];
/** Flutschlag: aufrecht und weit offen statt gebückt. Die Arme steigen als Schale über den Kranz und fallen seitlich am Leib vorbei, so bleiben Maske und Harnisch aus der Spielkamera frei. */
const slam: Key[] = [
  { u: 0.6, hip: [0, 0.08, -0.06], hipR: [-0.06, 0.05, 0], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [-0.4, 0, 0], R: [-0.66, 0.68, 0.1], dR: [-0.3, 0.9, 0.3], L: [0.62, 0.74, 0.12], dL: [0.3, 0.9, 0.3] },
  { u: 0.9, hip: [0, 0.12, -0.08], hipR: [-0.08, 0.05, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.4, 0, 0], R: [-0.6, 0.78, 0], dR: [-0.2, 0.95, 0], L: [0.54, 0.84, 0], dL: [0.2, 0.95, 0] },
  { u: 1.14, hip: [0, -0.06, 0.06], hipR: [0.04, 0.05, 0], spine: [0.03, 0, 0], chest: [0.05, 0, 0], head: [-0.46, 0, 0], R: [-0.88, 0.04, 0.44], dR: [-0.5, -0.1, 0.9], L: [0.84, 0.1, 0.5], dL: [0.5, -0.1, 0.9] },
  { u: 1.38, hip: [0, -0.16, 0.08], hipR: [0.06, 0.05, 0], spine: [0.05, 0, 0], chest: [0.07, 0, 0], head: [-0.5, 0, 0], R: [-0.86, -0.42, 0.24], dR: [-0.5, -0.5, 0.7], L: [0.84, -0.36, 0.34], dL: [0.5, -0.5, 0.7] },
  { u: 2.2, hip: [0, -0.14, 0.06], hipR: [0.05, 0.05, 0], spine: [0.05, 0, 0], chest: [0.06, 0, 0], head: [-0.5, 0, 0], R: [-0.84, -0.44, 0.26], dR: [-0.5, -0.45, 0.75], L: [0.82, -0.38, 0.36], dL: [0.5, -0.45, 0.75] },
];
const CLIPS: ClipSet = { slam: { k: slam }, castGround: { k: slam }, death: { o: { phased: false, dur: 1.6, hold: true, fullBody: true, blend: 0.08 }, k: death } };

function build(detail: number, lite: boolean): FigureModel {
  const { rig, robe, tents } = rigOracle(lite), s = new Sculpt(rig, detail);
  depths(s, robe, tents); bust(s, lite); face(s, lite);
  LOCKS.forEach((p, i) => wisps(s, lite ? [MIST_HAIR] : i % 2 ? [HAIR, HAIR2] : [HAIR2, HAIR, HAIR], p, 0.056, lite ? 3 : 5, chainOf(s, `hair${i}_`), { spread: 1.5, seg: 4, steps: 7 }));
  crown(s, lite); halo(s, lite); fins(s, lite); if (!lite) shards(s);
  return { key: 'drowned_oracle', geometry: s.finish(), rig, style: 'float', height: 2.5, size: 0.95, bound: 2.8, extra: live, clips: CLIPS, wind: 1.2, dissolve: '#7cc6ff', capsules: [{ a: 0, b: 2, r: 0.11 }, { a: 2, b: 3, r: 0.11 }],
    stance: { hipR: [0.06, 0.12, 0], spine: [0.02, 0.02, 0.03], chest: [-0.04, 0.04, 0.02], head: [-0.44, -0.06, -0.05], R: [-0.52, -0.42, 0.56], L: [0.56, -0.06, 0.62] }, opts: { hover: 0.36, handR: 'up', handL: 'up' }, tip: [0, 0, 0.12] };
}
export const drownedOracle = (_l: FigureLook, detail: number): FigureModel => build(detail, false);
/** Spiegelbild: blasse, durchscheinende Kopie ohne Scherben, mit weniger Fangarmen */
export const mirrorImage = (_l: FigureLook, detail: number): FigureModel => ({ ...build(detail * 0.58, true), key: 'mirror_image', ghost: true, spirit: '#8db4ce' });
