/** Das Ertrunkene Orakel: schwebende Priesterin, Unterleib aus Tuchbahnen und Fangarmen, Augenkranz als Heiligenschein, kreisende Spiegelscherben. */
import * as THREE from 'three';
import type { ExtraCtx, FigureModel } from '../model';
import type { ClipSet } from '../anim/clips';
import type { Key } from '../anim/pose';
import { bipedRig, body, type Rig, type V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import { arm, bone, cloth, fist, foreFrame, glow, hairCap, headShape, leather, mantle, metal, neck, skin, torso } from '../parts/body';
import { chainSkin, pauldron } from '../parts/gear';
import { add, bell, lerp, phaseEase, ribbon, shag, surge, wisps } from './bosses_a_kit';

const PI = Math.PI;
const SKIN: Paint = skin('#aebdb6', '#7c958f'), LINEN: Paint = cloth('#b8b6a4', '#6f8583', { noise: 0.25 }), DEEP: Paint = cloth('#1f3b44', '#3c6468', { noise: 0.25 }), DUSK: Paint = cloth('#4a4560', '#6f6a86', { noise: 0.25 });
const BRONZE: Paint = metal('#48716a', '#2c4c4c', { noise: 0.4 }), GOLD: Paint = metal('#b89a5c', undefined, { noise: 0.25 }), HAIR: Paint = cloth('#171b2b', '#33405c', { noise: 0.3 }), HAIR2: Paint = cloth('#262d46', '#5c6a86', { noise: 0.3 });
const CORAL: Paint = leather('#a34a3e', '#e2a08a', { noise: 0.3 }), PEARL: Paint = bone('#f4f0e6', '#d9d9d6', { noise: 0.04, ao: false }), FLESH: Paint = leather('#5b4a62', '#a48fa0', { noise: 0.25 }), DARK: Paint = { c: '#0a0c12', noise: 0, ao: false }, KELP: Paint = cloth('#31473a', '#77885a', { noise: 0.35 });
const FACE: Paint = skin('#d3ddd4', '#a3b6ae', { ao: false });
const SEE = glow('#7cc6ff', 0.9), SEE2 = glow('#d6f0ff', 0.95);

/** Hüllform des Rocks: unten weit, nach hinten nachschleppend. v > 1 = längere Bahnen */
const ROBE_LEN = [0.8, 0.98, 0.86, 1.12, 1.2, 1.06, 0.9, 1.02];
const robeAt = (v: number, a: number, k = 1): V3 => { const b = 0.11 * Math.sin(Math.min(1, v) * PI), z = Math.cos(a); return [Math.sin(a) * (lerp(0.142, 0.36, v) + b) * k, lerp(1.16, 0.0, v), z * (lerp(0.112, 0.36, v) + b) * k - 0.16 * v * v]; };
const HALO: V3 = [0, 1.95, -0.23], TILT = -0.5, EYES = [0, 0.62, -0.62, 1.22, -1.22, 1.8, -1.8], SHARDS = 6;
/** Haarsträhnen: Ansatz und Verlauf wie in stiller Tiefe */
const LOCKS: V3[][] = [
  [[0.08, 1.88, -0.05], [0.24, 1.9, -0.16], [0.4, 1.84, -0.28], [0.52, 1.92, -0.4], [0.68, 1.88, -0.46]], [[-0.08, 1.88, -0.05], [-0.25, 1.86, -0.18], [-0.42, 1.92, -0.27], [-0.56, 1.86, -0.36], [-0.7, 1.96, -0.42]],
  [[0.07, 1.8, -0.08], [0.2, 1.68, -0.26], [0.32, 1.56, -0.36], [0.4, 1.38, -0.46], [0.54, 1.3, -0.52]], [[-0.07, 1.8, -0.08], [-0.19, 1.7, -0.26], [-0.3, 1.52, -0.38], [-0.44, 1.42, -0.44], [-0.5, 1.22, -0.54]],
  [[0.02, 1.84, -0.1], [0.05, 1.72, -0.3], [0.0, 1.56, -0.44], [0.08, 1.38, -0.54], [0.03, 1.18, -0.66]], [[0, 1.93, -0.06], [-0.05, 2.0, -0.24], [0.06, 2.0, -0.42], [0.0, 1.9, -0.58], [0.1, 1.86, -0.74]],
];
/** Fangarme aus dem Schoß: schlängeln sich zwischen den Bahnen hervor und rollen sich ein */
const ARMS4: V3[][] = [0.62, 2.05, 3.75, 5.35].map((a, i) => [0, 1, 2, 3, 4, 5].map((k): V3 => { const v = k / 5, sg = i % 2 ? 1 : -1, b = a + sg * (0.5 * Math.sin(v * 4.6) + 0.5 * v * v), r = 0.06 + 0.78 * v ** 1.15 - 0.2 * bell(v, 1, 0.2); return [Math.sin(b) * r, 1.02 - 1.12 * Math.sin(Math.min(1, v * 1.15) * PI * 0.5) + 0.34 * bell(v, 1, 0.2) * (0.6 + 0.2 * i), Math.cos(b) * r]; }));
const STOLE: V3[] = [[0, 1.2, 0.128], [0, 0.96, 0.2], [0, 0.7, 0.28], [0, 0.42, 0.34], [0, 0.18, 0.36]];

function rigOracle(): { rig: Rig; robe: string[] } {
  const rig = bipedRig(body({ hipW: 0.1, shW: 0.185, legU: 0.5, legL: 0.5, spine: 0.16, chest: 0.2, neckH: 0.24, neck: 0.12, head: 0.225, armU: 0.33, armL: 0.32 }));
  const robe: string[] = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, n = 'robe' + String.fromCharCode(97 + i); rig.chain(n, 'hips', [0, 1, 2, 3, 4].map((k) => robeAt((k / 4) * ROBE_LEN[i]!, a)), { stiff: 0.05, gravity: 2.2, drag: 3.2, pad: 0.02, radial: [Math.sin(a), 0, Math.cos(a)], ...(i ? { side: robe[i - 1]! } : {}) }); robe.push(n); }
  ARMS4.forEach((p, i) => rig.chain(`tent${i}_`, 'hips', p, { stiff: 0.07, gravity: 0.8, drag: 3.4, collide: false }));
  LOCKS.forEach((p, i) => rig.chain(`hair${i}_`, 'head', p, { stiff: 0.055, gravity: -0.5, drag: 4.2, collide: false }));
  rig.chain('stole', 'hips', STOLE, { stiff: 0.06, gravity: 3, drag: 3, collide: false });
  for (const [S, m] of [['L', 1], ['R', -1]] as const) { const f = rig.at('fore' + S), h = rig.at('hand' + S), c: V3 = [(f[0] + h[0]) / 2, (f[1] + h[1]) / 2, 0]; rig.chain(`slv${S}`, 'fore' + S, [[c[0], c[1], -0.02], [c[0] + m * 0.02, c[1] + 0.02, -0.2], [c[0] + m * 0.02, c[1] + 0.05, -0.38], [c[0], c[1] + 0.08, -0.56]], { stiff: 0.015, gravity: 5, drag: 3, collide: false }); }
  for (const m of [1, -1]) rig.chain(m > 0 ? 'veilL' : 'veilR', 'head', [[m * 0.02, 1.86, -0.12], [m * 0.1, 1.8, -0.32], [m * 0.13, 1.7, -0.5], [m * 0.22, 1.66, -0.7]], { stiff: 0.04, gravity: 0.2, drag: 3.6, collide: false });
  rig.bone('x_halo', 'chest', HALO); rig.bone('x_rays', 'x_halo', HALO); EYES.forEach((a, i) => rig.bone(`x_eye${i}`, 'x_halo', onHalo(a, 0.415, 0.02))); const h = rig.at('head'), H = rig.body.head; rig.bone('x_third', 'head', [0, h[1] + H * 0.83, h[2] + H * 0.5]);
  for (let i = 0; i < SHARDS; i++) rig.bone(`x_shard${i}`, 'chest', [0, 1.5, 0]); return { rig, robe };
}
/** Punkt auf dem gekippten Kranz: Winkel ab Scheitel, Radius, Abstand davor */
function onHalo(a: number, r: number, z = 0): V3 { const x = Math.sin(a) * r, y = Math.cos(a) * r, c = Math.cos(TILT), s = Math.sin(TILT); return [HALO[0] + x, HALO[1] + y * c - z * s, HALO[2] + y * s + z * c]; }

/** Auge im Mandelrahmen, Blick +Z: geschlossenes Lid fest, offener Augapfel am eigenen Knochen */
function eye(s: Sculpt, p: V3, rot: V3, k: number, frame: Skin, open: string) {
  s.at(p, rot, k, () => {
    const rim: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2 * PI, c = Math.cos(a); rim.push([c * 0.098, Math.sin(a) * 0.05 * (1 - 0.25 * c * c), 0.0]); }
    s.tube(rim, (t) => 0.0105 + 0.004 * Math.sin(t * PI), GOLD, { skin: frame, seg: 4, steps: 11, caps: false, noOcc: true });
    s.ball([0, 0, -0.004], [0.088, 0.043, 0.02], BRONZE, { skin: frame, seg: 9, rows: 3, noOcc: true });
    s.tube([[-0.08, 0, 0.008], [-0.03, -0.017, 0.016], [0.03, -0.017, 0.016], [0.08, 0, 0.008]], 0.004, DARK, { skin: frame, seg: 4, steps: 5, noOcc: true, line: false });
    s.ball([0, 0, 0.004], [0.084, 0.041, 0.024], PEARL, { skin: open, seg: 9, rows: 4, noOcc: true });
    s.ball([0, 0, 0.018], [0.036, 0.037, 0.016], SEE, { skin: open, seg: 8, rows: 3, noOcc: true });
    s.ball([0, 0, 0.03], [0.009, 0.026, 0.008], DARK, { skin: open, seg: 5, rows: 3, noOcc: true, line: false });
  });
}
function halo(s: Sculpt) {
  const sk = 'x_halo', band = (r0: number, r1: number, z: number) => (u: number, v: number): V3 => onHalo(lerp(-2.2, 2.2, u), lerp(r1, r0, v), z);
  s.plate(band(0.375, 0.455, 0), GOLD, { skin: sk, nu: 20, nv: 1, trim: 0.16, side: 1, from: onHalo(0, 0.4, -1), thick: 0.012, trimPaint: metal('#d8c489'), inner: true, noOcc: true });
  s.plate(band(0.31, 0.335, 0.0), BRONZE, { skin: sk, nu: 14, nv: 1, trim: 0.2, from: onHalo(0, 0.4, -1), thick: 0.008, inner: true, noOcc: true });
  EYES.forEach((a, i) => eye(s, onHalo(a, 0.415, 0.02), [TILT, 0, -a], i ? 0.92 : 1.18, sk, `x_eye${i}`));
  for (let i = 0; i < 13; i++) { // Strahlen zwischen den Augen, außen wachsend mit der Phase
    const a = (i - 6) * 0.345, l = i % 2 ? 0.2 : 0.11, w = 0.017; if (i % 2 === 0 && i !== 0 && i !== 12 && i !== 6) s.horn([onHalo(a, 0.45), onHalo(a, 0.52), onHalo(a, 0.45 + l)], w, GOLD, { skin: 'x_rays', seg: 4, steps: 3, flat: 0.5, noOcc: true });
    else if (i % 2) { s.horn([onHalo(a, 0.45), onHalo(a + 0.03, 0.55), onHalo(a - 0.02, 0.45 + l)], w * 1.3, CORAL, { skin: 'x_rays', seg: 5, steps: 5, noOcc: true }); s.horn([onHalo(a + 0.02, 0.53), onHalo(a + 0.09, 0.58), onHalo(a + 0.1, 0.63)], w * 0.7, CORAL, { skin: 'x_rays', seg: 4, steps: 3, noOcc: true }); }
  }
  s.both(() => { const e = onHalo(2.2, 0.415); for (let i = 0; i < 4; i++) s.gem(add(e, [0.01 * i, -0.035 - i * 0.045, 0]), 0.018 - i * 0.002, 0.022, i === 3 ? SEE : PEARL, { skin: sk, seg: 6, noOcc: true }); });
}

function face(s: Sculpt) {
  const h = s.rig.at('head'), H = s.rig.body.head, cy = h[1] + H * 0.5;
  const fn = headShape(s, { gaunt: 1, cheek: 1.3, nose: 0.9, jaw: 1.05, long: 1.1 }), nu = s.seg(22, 12), nv = s.seg(16, 9), part = s.begin({ skin: 'head', crease: 70 }), id: number[][] = [];
  for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i <= nu; i++) { const q = (i / nu - 0.5) * 2, u = 0.5 + 0.5 * Math.sign(q) * Math.abs(q) ** 1.35, v = Math.min(0.995, Math.max(0.005, j / nv)), x = Math.abs(u - 0.5) * 2; row.push(s.vert(fn(u, v), FACE, 'head', u, 1 - v, 1.12 - 0.5 * bell(x, 0.24, 0.07) * bell(v, 0.33, 0.1) - 0.3 * bell(x, 0, 0.1) * bell(v, 0.335, 0.012))); } id.push(row); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(part); neck(s, SKIN, 0.8);
  s.tube([[-H * 0.075, h[1] + H * 0.185, h[2] + H * 0.4], [0, h[1] + H * 0.178, h[2] + H * 0.45], [H * 0.075, h[1] + H * 0.185, h[2] + H * 0.4]], H * 0.017, { c: '#4a5470', noise: 0, ao: false }, { skin: 'head', seg: 4, steps: 4 });
  hairCap(s, HAIR, { r: 1.12, front: 0.05, back: 1.2 });
  // Augenbinde: zwei Tuchlagen, Knoten hinten
  for (const [y0, y1, r, p] of [[0.13, -0.055, 1, LINEN], [0.075, -0.03, 1.05, cloth('#d6d2bd', undefined, { noise: 0.25 })]] as const) s.cloth((u, v) => { const a = u * 2 * PI, f = Math.cos(a), q = 1 + 0.03 * Math.sin(v * 9 + a * 2); return [Math.sin(a) * 0.4 * H * r * q, cy + lerp(y0, y1, v) * H + 0.07 * H * (-f) * 0.5 + 0.012 * H * Math.sin(a * 5), h[2] + 0.012 + (f > 0 ? 0.475 : 0.5) * f * H * r * q]; }, p, { skin: 'head', nu: 18, nv: 3, from: [0, cy, h[2]], thick: 0.006, hatch: PI / 2, shade: (u, v) => 0.95 + 0.25 * Math.sin(v * 9 + u * 12) });
  s.both(() => { for (const [u, v1, w] of [[0.115, 0.2, 0.0068], [0.17, 0.3, 0.005]] as const) { const p = [0, 0.33, 0.66, 1].map((k): V3 => add(fn(0.5 + u * (1 - 0.2 * k), lerp(0.47, v1, k)), [0, 0, 0.001])); s.tube(p, (t) => w * (1 - 0.75 * t), DARK, { skin: 'head', seg: 4, steps: 6, noOcc: true, line: false }); } }); // Tintentränen
  eye(s, [0, h[1] + H * 0.83, h[2] + H * 0.5], [-0.42, 0, 0], 0.72, 'head', 'x_third');
  // Korallenkrone auf Stirnreif
  s.plate((u, v) => { const a = lerp(-2.4, 2.4, u); return [Math.sin(a) * 0.41 * H * (0.94 + 0.06 * v), h[1] + H * (0.98 - 0.1 * v), h[2] + Math.cos(a) * 0.42 * H * (0.94 + 0.06 * v)]; }, GOLD, { skin: 'head', nu: 12, nv: 1, trim: 0.2, from: [0, cy, h[2]], thick: 0.009, noOcc: true });
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.52, q = noise3(i * 1.7, 4.2, 1.1), l = (i === 4 ? 0.13 : 0.1 + 0.09 * (i % 2 ? 0.1 : 1) * (0.7 + q)), b: V3 = [Math.sin(a) * 0.38 * H, h[1] + H * 0.92, h[2] + Math.cos(a) * 0.38 * H], o: V3 = [Math.sin(a) * 0.85, 1, Math.cos(a) * 0.5 - 0.15], m = add(b, o, l * 0.5), e: V3 = add(add(b, o, l), [0.03 * (q - 0.5) * 2, 0, -0.02]);
    s.horn([b, add(m, [0.012 * (i % 2 ? 1 : -1), 0, 0]), e], 0.0125, CORAL, { skin: 'head', seg: 5, steps: 5, taper: 2, tip: 0.35, noOcc: true });
    for (const [t, d] of [[0.42, 1], [0.66, -1]] as const) { const c = curve([b, m, e], t); s.horn([c, add(c, [d * 0.03 * Math.cos(a) + o[0] * 0.03, 0.022, -d * 0.03 * Math.sin(a)]), add(c, [d * 0.038 * Math.cos(a) + o[0] * 0.04, 0.066, -d * 0.038 * Math.sin(a)])], 0.009, CORAL, { skin: 'head', seg: 4, steps: 3, taper: 2, tip: 0.35, noOcc: true }); }
  }
  LOCKS.forEach((p, i) => wisps(s, i % 2 ? [HAIR, HAIR2, HAIR] : [HAIR, HAIR, HAIR2], p, 0.052, 4, chainOf(s, `hair${i}_`), { spread: 1.6, seg: 5, steps: 6 }));
  for (const m of ['veilL', 'veilR'] as const) ribbon(s, m, LINEN, chainPts(s.rig, m), [0.3, 1, 0], (v) => 0.03 + 0.03 * v, [0, 1.8, 0], { nu: 3, nv: 7, wear: 0.16, folds: 1.4 });
}
const chainPts = (r: Rig, n: string): V3[] => { const c = r.chains.find((x) => x.name === n)!; return [...Array.from({ length: c.count }, (_, i) => r.at(n + i)), c.tip]; };
const chainOf = (s: Sculpt, n: string): Skin => { const f = chainSkin(s.rig, [n]) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; return (x, y, z, _u, v) => f(x, y, z, 0.5, v); };

function bust(s: Sculpt) {
  torso(s, SKIN, { chest: 0.95, waist: 0.82, hip: 0.92, depth: 0.95, gaunt: 0.7, bust: 0.55 });
  s.both(() => { arm(s, SKIN, { r: 0.8, muscle: 0.95 }); fist(s, SKIN, { size: 0.98, open: 1, claw: leather('#2b3a44'), clawLen: 0.035 }); });
  // nasses Untergewand, eng gerafft
  const fold = (u: number, v: number) => Math.sin(u * 44 + v * 9) * 0.5 + Math.sin(u * 23 - v * 5) * 0.5;
  s.cloth(mantle(1.49, 1.1, (v, a) => { const k = 1 + 0.02 * fold(a / 6.28, v), w = lerp(0.158, 0.146, v) * (1 - 0.17 * bell(v, 0.62, 0.3)); return [w * k, lerp(0.128, 0.118, v) * (1 - 0.14 * bell(v, 0.62, 0.3)) * k * (1 + 0.16 * bell(v, 0.12, 0.2) * Math.max(0, Math.cos(a)))]; }, 0, 2 * PI, [0, 0]), LINEN, { skin: ['chest', 'spine', 'hips'], nu: 26, nv: 6, from: [0, 1.3, 0], thick: 0.008, shade: (u, v) => 0.95 + 0.28 * fold(u, v), wear: 0.03 });
  // zerbrochener Harnisch: rechts ganz, links ausgebrochen; schuppige Bauchlamellen
  const form = (sg: number, a0: number, a1: number, y0: number, y1: number, rag: number) => (u: number, v: number): V3 => { const j = rag ? rag * (noise3(v * 6, 2.3, a1 * 3) - 0.35) * u ** 3 : 0, a = lerp(a0, a1 + j, u), y = lerp(y0 - 0.07 * bell(a, 0, 0.45), y1 - 0.05 * bell(a, 0, 0.5), v), t = (y - 1.16) / 0.42, ch = bell(t, 0.62, 0.26); return [Math.sin(a) * lerp(0.142, 0.186, Math.min(1, Math.max(0, t * 1.5))) * (t > 0.85 ? 1 - (t - 0.85) * 0.8 : 1), y, sg * Math.cos(a) ** 0.8 * (0.116 + 0.05 * ch)]; };
  const tr = { trimPaint: GOLD, from: [0, 1.4, 0] as V3, thick: 0.013 }, cs: Skin = ['chest', 'spine'];
  s.plate(form(1, -1.42, 0.34, 1.555, 1.31, 0.5), BRONZE, { skin: cs, ...tr, nu: 8, nv: 5, trim: 0.08, ridge: (u, v) => 0.012 * bell(u, 0.8, 0.06) + 0.006 * Math.sin(v * 12 + u * 6) ** 2 });
  s.plate(form(1, 1.42, 0.92, 1.5, 1.36, -0.35), BRONZE, { skin: cs, ...tr, nu: 4, nv: 3, trim: 0.14 });
  s.plate(form(-1, -1.42, 1.42, 1.555, 1.3, 0), BRONZE, { skin: cs, ...tr, nu: 8, nv: 4, trim: 0.075, ridge: (u) => 0.014 * bell(u, 0.5, 0.05) });
  for (let i = 0; i < 3; i++) s.plate((u, v) => { const a = lerp(-1.6, [1.45, 0.75, 1.2][i]!, u), y = 1.315 - i * 0.052 - v * 0.066 - 0.025 * bell(a, 0, 0.5), k = 1 + v * 0.05 - i * 0.012; return [Math.sin(a) * 0.138 * k, y, Math.cos(a) * 0.118 * k]; }, BRONZE, { skin: ['spine', 'hips'], ...tr, nu: 8, nv: 1, trim: 0.14, thick: 0.01 });
  s.crack(form(1, -1.42, 0.34, 1.555, 1.31, 0), [[0.42, 0.12], [0.48, 0.3], [0.44, 0.45], [0.56, 0.6], [0.53, 0.8]], 0.005, SEE, { skin: cs, from: [0, 1.4, 0], lift: 0.024 });
  // Schultern: links Muschelplatte mit Korallen, rechts Tang
  pauldron(s, BRONZE, { trim: GOLD, size: 1.02, layers: 3, flare: 0.35 });
  for (const [x, y, z, l] of [[0.2, 1.64, 0.02, 0.17], [0.25, 1.62, -0.05, 0.12], [0.16, 1.65, -0.06, 0.13]] as const) { const b: V3 = [x, y, z], m = add(b, [0.03, l * 0.55, -0.015]), e = add(b, [0.05, l, -0.01]); s.horn([b, m, e], 0.016, CORAL, { skin: 'shL', seg: 5, steps: 4, taper: 2, tip: 0.35 }); for (const d of [1, -1]) s.horn([m, add(m, [d * 0.03, 0.02, 0.015 * d]), add(m, [d * 0.036, 0.062, 0.02 * d])], 0.011, CORAL, { skin: 'shL', seg: 4, steps: 3, taper: 2, tip: 0.35, noOcc: true }); }
  s.right(() => { pauldron(s, BRONZE, { trim: GOLD, size: 0.84, layers: 2, flare: 0.15 }); });
  for (let i = 1; i >= 0; i--) shag(s, i ? KELP : DEEP, 7, (q) => [lerp(-0.07, -0.26, Math.sin(q * PI)), 1.63 - 0.08 * Math.sin(q * PI) + i * 0.0, lerp(0.12, -0.14, q)], (q) => [-0.05 * Math.sin(q * PI), -0.2 - 0.1 * i, 0.03 * Math.cos(q * PI)], (q) => [-0.6 * Math.sin(q * PI), 0.3, Math.cos(q * PI)], { skin: ['chest', 'shR', 'armR'], seed: 5 + i, puff: 0.03 });
  // Halskragen und Perlenschnüre
  s.plate((u, v) => { const a = lerp(0, 2 * PI, u); return [Math.sin(a) * lerp(0.064, 0.15, v), lerp(1.655, 1.575, v) - 0.045 * v * Math.max(0, Math.cos(a)), -0.012 + Math.cos(a) * lerp(0.066, 0.128, v)]; }, GOLD, { skin: ['chest', 'neck'], nu: 16, nv: 2, trim: 0.14, closedU: true, from: [0, 1.6, 0], thick: 0.01, trimPaint: metal('#d8c489'), ridge: (u) => 0.006 * Math.abs(Math.sin(u * 50)) });
  const strand = (a: V3, b: V3, sag: number, n: number, sk: Skin, z = 0.05) => { for (let i = 0; i <= n; i++) { const t = i / n, m = Math.sin(t * PI); s.gem([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * m, lerp(a[2], b[2], t) + z * m], 0.0135 * (0.75 + 0.5 * m), 0.0145 * (0.75 + 0.5 * m), PEARL, { skin: sk, seg: 5, waist: 0.3, noOcc: true }); } };
  strand([-0.13, 1.535, 0.12], [0.14, 1.55, 0.11], 0.12, 9, cs, 0.075); strand([-0.145, 1.52, 0.11], [0.15, 1.54, 0.1], 0.21, 11, cs, 0.075);
  // Arme: links Perlenwicklung, rechts Bronzeschiene
  foreFrame(s, () => { for (let i = 0; i < 9; i++) { const a = i * 1.25, y = -0.05 - i * 0.026; s.gem([Math.cos(a) * 0.045, y, Math.sin(a) * 0.045], 0.013, 0.013, PEARL, { skin: 'foreL', seg: 5, waist: 0.3, noOcc: true }); } });
  s.right(() => foreFrame(s, () => { for (let j = 0; j < 2; j++) s.plate((u, v) => { const a = lerp(-2.6, 2.6, u), r = lerp(0.056, 0.046, v) * (1 + 0.1 * (1 - v)); return [Math.cos(a) * r, -0.05 - j * 0.11 - v * 0.13, Math.sin(a) * r]; }, BRONZE, { skin: 'foreL', trimPaint: GOLD, nu: 7, nv: 2, trim: 0.13, from: [0, -0.15, 0], thick: 0.008 }); }));
  // weite Ärmel, am Unterarm gerafft
  for (const S of ['L', 'R'] as const) { const f = s.rig.at('fore' + S), h = s.rig.at('hand' + S), d: V3 = [h[0] - f[0], h[1] - f[1], 0], P = chainPts(s.rig, 'slv' + S), inX = S === 'L' ? -1 : 1; ribbon(s, 'slv' + S, S === 'L' ? LINEN : DUSK, P, d, (v) => 0.135 + 0.03 * Math.sin(v * PI) - 0.02 * v, [P[1]![0] + inX, P[1]![1], P[1]![2]], { nu: 7, nv: 7, wear: 0.42, folds: 1.8, hem: S === 'L' ? DUSK : DEEP }); }
}

function depths(s: Sculpt, names: string[]) {
  // Fangarme, zuerst, darüber die Bahnen
  ARMS4.forEach((p, i) => {
    const n = `tent${i}_`, sk = chainOf(s, n); s.tube(p, (t) => 0.068 * (1 - t) ** 0.7 + 0.007, FLESH, { skin: sk, seg: 7, steps: 14, crease: 60 });
    for (let k = 0; k < 7; k++) { const t = 0.42 + k * 0.075, c = curve(p, t), r = 0.068 * (1 - t) ** 0.7 + 0.007, w = Math.hypot(c[0], c[2]) || 1, out: V3 = [c[0] / w, 0, c[2] / w], q = [out[2], 0.2, -out[0]] as V3, c2 = add(add(c, out, r * 0.72), q, r * 0.35 * (k % 2 ? 1 : -1)); s.ball(c2, r * 0.42, PEARL, { skin: (x, y, z) => (sk as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(x, y, z, 0.5, t), seg: 5, rows: 3, noOcc: true }); }
  });
  const closed = chainSkin(s.rig, names, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
  // lange Bahnen, an jeder Kette eine, abwechselnd gefärbt
  names.forEach((n, i) => {
    const a = (i / names.length) * 2 * PI, pts = [0.12, 0.35, 0.6, 0.8, 1].map((v) => robeAt(v * ROBE_LEN[i]!, a, 0.92 + 0.07 * (i % 2))), w0 = [0.15, 0.13, 0.17, 0.12][i % 4]!;
    ribbon(s, n, [DEEP, LINEN, DUSK][i % 3]!, pts, [Math.cos(a), 0, -Math.sin(a)], (v) => w0 * (0.7 + 0.9 * Math.sin(Math.min(1, v * 1.1) * PI * 0.75)) * (1 - 0.62 * v), [0, 0.5, 0], { nu: 5, nv: 9, wear: 0.34, folds: 1.5, curl: 0.3, skin: (x, y, z, _u, v) => closed(x, y, z, i / names.length, lerp(0.12, 1, v)) });
  });
  // Überrock in zwei zerfetzten Lagen
  const fold = (u: number, v: number) => Math.sin(u * 2 * PI * 9 + v) * 0.6 + Math.sin(u * 2 * PI * 5 + 1.3) * 0.4;
  for (const [v1, k, p, wr, hem] of [[0.55, 1.13, DEEP, 0.45, undefined], [0.3, 1.24, LINEN, 0.34, DUSK]] as const) s.cloth((u, v) => { return robeAt(v * v1, u * 2 * PI, lerp(1.03, k, Math.min(1, v * 2)) * (1 + 0.08 * v * fold(u, v))); }, p, { skin: (x, y, z, u, v) => closed(x, y, z, u, v * v1), nu: 26, nv: 5, from: [0, 0.9, 0], wear: wr, thick: 0.01, crease: 70, shade: (u, v) => 0.98 + 0.32 * fold(u, v) * (0.4 + v), ...(hem ? { hem } : {}) });
  // Stola mit Auge
  ribbon(s, 'stole', LINEN, STOLE.map((p) => add(p, [0, 0, 0.03])), [1, 0, 0], (v) => 0.062 + 0.035 * v, [0, 0.7, 0], { nu: 5, nv: 10, wear: 0.14, folds: 0.5, curl: 0.1, edge: GOLD, hem: GOLD });
  const at = curve(STOLE, 0.56); s.at(add(at, [0, 0, 0.045]), [0.18, 0, 0], 0.72, () => { const r: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2 * PI; r.push([Math.cos(a) * 0.09, Math.sin(a) * 0.048, 0]); } s.tube(r, 0.008, GOLD, { skin: ['stole1', 'stole2'], seg: 4, steps: 12, caps: false, noOcc: true }); s.ball([0, 0, 0.0], [0.032, 0.036, 0.012], GOLD, { skin: ['stole1', 'stole2'], seg: 8, rows: 3, noOcc: true }); });
  // Hüftgürtel aus Muschelplatten
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.39; s.plate((u, v) => { const x = u * 2 - 1, b = a + x * 0.36 * (0.55 + 0.45 * Math.sin(v * 2.4 + 0.4)), r = 1.05 + 0.14 * v; return [Math.sin(b) * 0.15 * r, 1.185 - v * 0.115 * (1 - 0.32 * x * x), Math.cos(b) * 0.121 * r]; }, i % 2 ? BRONZE : GOLD, { skin: 'hips', trimPaint: i % 2 ? GOLD : BRONZE, nu: 3, nv: 1, trim: 0.12, from: [0, 1.15, 0], thick: 0.009, ridge: (u) => 0.004 * Math.abs(Math.sin(u * 13)) }); }
  s.gem([0, 1.15, 0.165], 0.026, 0.036, SEE, { skin: 'hips', noOcc: true });
}
/** Spiegelscherben: unregelmäßige Platte mit leuchtender Bruchkante, dazu eine Wasserperle */
function shards(s: Sculpt) {
  for (let i = 0; i < SHARDS; i++) {
    const n = `x_shard${i}`, c = s.rig.at(n), sk = n, k = [1.15, 0.8, 1, 0.9, 1.1, 0.85][i]!, f = (a: number) => 0.55 + 0.85 * noise3(Math.cos(a) * 1.4 + i * 3.1, Math.sin(a) * 1.4, i * 2.7), g = (m: number, z: number) => ({ p: add(c, [0, 0, z]), r: [0.082 * k * m, 0.135 * k * m] as [number, number], f });
    s.loft([g(1.13, -0.008), g(1.17, 0), g(1.13, 0.008)], SEE, { skin: sk, seg: 7, caps: true, noOcc: true, crease: 20 }); for (const z of [1, -1]) { // beidseitig flach geschliffen, Schliff außermittig
      const o: V3 = [0.02 * k * (i % 2 ? 1 : -1), 0.03 * k, 0.017 * z], base = g(1, 0.007 * z), top = { ...g(0.42, 0), p: add(c, o) }; s.loft([base, top], metal('#eef2f4', '#7f9ab0', { noise: 0.05, ao: false }), { skin: sk, seg: 7, caps: 'end', noOcc: true, crease: 6, hatch: 0.5 + i, shade: (a) => 0.8 + 0.4 * Math.sin(a * 1.5 + i) ** 2 });
      s.tube([add(c, [o[0], o[1], 0.0185 * z]), add(c, [o[0] - 0.02 * k, -0.03 * k, 0.0165 * z]), add(c, [0.015 * k, -0.075 * k, 0.012 * z])], (t) => 0.0035 * (1 - 0.7 * t), DARK, { skin: sk, seg: 3, steps: 3, noOcc: true, line: false }); // Sprung
    }
    s.ball(add(c, [0.11 * k, -0.13 * k, 0.03]), 0.026 * (1.4 - 0.3 * k), PEARL, { skin: sk, seg: 8, rows: 5, noOcc: true });
  }
}

const Y = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(), Q = new THREE.Quaternion(), W = new THREE.Vector3(), SH_N = Array.from({ length: SHARDS }, (_, i) => `x_shard${i}`), EY_N = EYES.map((_, i) => `x_eye${i}`);
const hide = (c: ExtraCtx, i: number) => { if (c.S.s[i]! < 0.03) { c.S.s[i] = 0.001; c.S.p[i]!.copy(c.S.p[2]!); } }; // im Rumpf parken, sonst bleibt ein Tuschepunkt
function live(c: ExtraCtx) {
  const S = c.S, r = c.rig, k = phaseEase(S, c.phase, c.dt), magic = c.clip === 'roar' || c.clip === 'shout' || c.clip === 'castUp' || c.clip === 'summon' || c.clip === 'channel' ? surge(c.u) : 0, throwing = c.clip === 'cast' || c.clip === 'castGround' ? surge(c.u) : 0, dead = c.clip === 'death' ? Math.min(1, c.u * 1.4) : 0;
  let i = r.id('x_halo'); S.s[i] = (1 + 0.16 * k + 0.12 * magic) * (1 - 0.35 * dead); S.q[i]!.multiply(Q.setFromAxisAngle(AX.set(0, Math.sin(-TILT), Math.cos(TILT)), Math.sin(c.t * 0.45) * 0.09 * (1 + k))); S.p[i]!.y += 0.015 * Math.sin(c.t * 1.3) - 0.3 * dead;
  i = r.id('x_rays'); S.follow(i); S.s[i] = S.s[i]! * (0.86 + 0.24 * k + 0.1 * magic);
  EY_N.forEach((n, j) => { i = r.id(n); S.follow(i); const want = j < 3 ? 1 : Math.min(1, Math.max(0, k * 4.4 - (j - 3) * 0.75)), blink = Math.sin(c.t * 0.83 + j * 2.1) > 0.985 ? 0.2 : 1; S.s[i] = S.s[i]! * Math.max(want, magic) * blink * (1 - dead); hide(c, i); });
  i = r.id('x_third'); S.s[i] = (1 + 0.12 * k + 0.25 * Math.max(magic, throwing)) * (1 - dead); hide(c, i);
  SH_N.forEach((n, j) => { // vier Scherben zu Beginn, sechs am Ende; beim Wirken fächern sie auf bzw. schießen nach vorn
    i = r.id(n); const on = j < 4 ? 1 : Math.min(1, Math.max(0, k * 3 - (j - 4))), a = c.t * (0.55 + 0.45 * k) + (j / SHARDS) * 2 * PI, rad = 0.66 + 0.2 * k + 0.22 * magic + 0.05 * Math.sin(c.t + j * 2);
    W.set(Math.sin(a) * rad, -0.12 + 0.24 * Math.sin(j * 2.1 + c.t * 0.8) + 0.25 * magic, Math.cos(a) * rad); if (throwing) { AX.set((j % 2 ? 1 : -1) * (0.16 + 0.09 * (j >> 1)), 0.16 * Math.cos(j * 2.4), 0.85); W.lerp(AX, throwing * 0.8); }
    const p = S.p[i]!; p.add(W.applyQuaternion(S.q[0]!)); if (dead) p.y += (0.05 - p.y) * dead * dead; S.q[i]!.multiply(Q.setFromAxisAngle(Y, a + 0.35 * Math.sin(c.t * 0.7 + j))).multiply(Q.setFromAxisAngle(AX.set(1, 0, 0), -0.5 + 0.35 * Math.sin(c.t * 0.9 + j * 1.3) - dead)).multiply(Q.setFromAxisAngle(AX.set(0, 0, 1), 0.5 * Math.sin(j * 2.7) + 0.2 * Math.sin(c.t + j)));
    S.s[i] = on; hide(c, i);
  });
}

/** Tod: bäumt sich auf, sinkt in die eigenen Bahnen und kippt zurück */
const death: Key[] = [
  { u: 0.14, hip: [0, 0.06, -0.05], hipR: [-0.1, 0, 0], spine: [-0.2, 0, 0], chest: [-0.35, 0, 0], head: [-0.45, 0, 0], R: [-0.75, 0.3, 0.1], L: [0.75, 0.35, 0.1], root: [0, 0, 0, 0, 0] },
  { u: 0.5, hip: [0, -0.62, 0], hipR: [0.25, 0.1, 0], spine: [0.3, 0, 0.08], chest: [0.25, 0, 0.05], head: [0.45, 0, 0.1], R: [-0.4, -0.7, 0.45], L: [0.45, -0.6, 0.5], root: [0, 0, 0, 0, 0] },
  { u: 1, hip: [0, -1.12, 0.05], hipR: [0.5, 0.25, 0.25], spine: [0.45, 0.1, 0.2], chest: [0.35, 0.05, 0.2], head: [0.5, 0.3, 0.3], R: [-0.55, -0.55, 0.62], L: [0.6, -0.45, 0.62], root: [0.15, 0, 0, 0, 0] },
];
const CLIPS: ClipSet = { death: { o: { phased: false, dur: 1.6, hold: true, fullBody: true, blend: 0.08 }, k: death } };

export function drownedOracle(_l: unknown, detail: number): FigureModel {
  const { rig, robe } = rigOracle(), s = new Sculpt(rig, detail);
  for (const f of [() => depths(s, robe), () => bust(s), () => face(s), () => halo(s), () => shards(s)]) { const n = s.triangles; f(); console.log(f.toString().slice(6, 20), s.triangles - n); }
  return { key: 'drowned_oracle', geometry: s.finish(), rig, style: 'float', height: 2.35, bound: 2.4, extra: live, clips: CLIPS, wind: 2.2, dissolve: '#7cc6ff', capsules: [{ a: 0, b: 2, r: 0.11 }, { a: 2, b: 3, r: 0.11 }],
    stance: { hipR: [0.06, 0.12, 0], spine: [0.02, 0.02, 0.03], chest: [-0.04, 0.04, 0.02], head: [0.08, -0.06, -0.06], R: [-0.66, -0.52, 0.36], L: [0.5, -0.1, 0.66] }, opts: { hover: 0.36, handR: 'up', handL: 'up' }, tip: [0, 0, 0.12] };
}
