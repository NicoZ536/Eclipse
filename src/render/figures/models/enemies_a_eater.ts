/** Seelenfresser: schwebender, aufgedunsener Leib. Statt eines Kopfes ein leuchtender Schlund im Kranz heller Knochenfinger; hinter den Rippen treiben Seelen, über Rücken und rechte Schulter hängt ein Leichentuch. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, bone, cloth, glow, metal, skin } from '../parts/body';
import { capeChains, chainSkin } from '../parts/gear';
import { C } from '../anim/pose';
import { PI, VOID, bump, clamp01, clawHand, lerp, limb, profile, surface, tatter, type Surf } from './enemies_a_util';

/** Lage im Bauch und Größe der gefangenen Seelen */
const SOULS: [V3, number][] = [[[0.0, 0.0, 0.17], 0.105], [[0.1, 0.17, 0.12], 0.08], [[-0.11, 0.13, 0.15], 0.075]];
/** Knochenfinger: Winkel um den Schlund (0 = vorn unten), Länge */
const FINGERS: [number, number][] = [[0.35, 0.21], [1.15, 0.27], [2.0, 0.38], [2.85, 0.47], [3.7, 0.42], [4.55, 0.31], [5.45, 0.24]];

/** Hungerstoß: der Leib richtet sich auf, der Schlund bleibt dem Opfer zugewandt und reißt weit auf. */
const CLIPS: ClipSet = { roar: { k: [
  { u: 0.65, hip: [0, -0.1, -0.08], hipR: [0.1, 0, 0], spine: [0.16, 0, 0], chest: [0.2, 0, 0], head: [0.12, 0, 0], R: [-0.3, -0.3, 0.6], dR: [0.3, 0.2, 1], L: [0.3, -0.25, 0.6], dL: [-0.3, 0.2, 1], jaw: 0.3 },
  { u: 1.1, hip: [0, 0.06, 0.12], hipR: [0, 0, 0], spine: [-0.06, 0, 0], chest: [-0.08, 0, 0], head: [-0.04, 0, 0], R: [-0.82, -0.1, 0.25], dR: [-0.5, 0.7, 0.5], L: [0.82, 0, 0.25], dL: [0.5, 0.7, 0.5], jaw: 1 },
  { u: 1.95, hip: [0, 0.05, 0.1], hipR: [0.02, 0, 0], spine: [-0.04, 0, 0], chest: [-0.06, 0, 0], head: [-0.02, 0, 0], R: [-0.82, -0.14, 0.25], dR: [-0.5, 0.7, 0.5], L: [0.82, -0.04, 0.25], dL: [0.5, 0.7, 0.5], jaw: 1 },
] } };
/** weiche Rampe von a nach b */
const ramp = (x: number, a: number, b: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const BITE = new Set(['attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'leap', 'slam']), WIDE = new Set(['channel', 'cast', 'roar']);

export function soulEater(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.3, legL: 0.3, ankle: 0.08, hipW: 0.09, spine: 0.24, chest: 0.24, shW: 0.225, shH: 0.2, neckH: 0.17, neck: 0.1, armU: 0.42, armL: 0.44, head: 0.26 })), H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), by = H + 0.17;
  const tent = ([['ta', 0.12, 0.1, 0.62], ['tb', -0.13, 0.08, 0.5], ['tc', 0.0, -0.02, 0.82], ['td', 0.13, -0.12, 0.66]] as const).map(([n, x, z, l]) => { const pts: V3[] = [[x, H, z], [x * 1.35, H - l * 0.33, z * 1.5 - 0.02], [x * 1.1, H - l * 0.68, z * 1.4 - 0.06], [x * 1.6, H - l, z * 1.6 - 0.02]]; rig.chain(n, 'hips', pts, { stiff: 0.05, gravity: 3, drag: 2.2, collide: false }); return { n, pts, r: n === 'tc' ? 0.07 : 0.056 }; });
  const shroud = { y0: sh + 0.12, y1: H - 0.42, w0: 0.2, w1: 0.26, z0: -0.17, z1: -0.3, cols: 2, segs: 3, name: 'lt' }, ln = capeChains(rig, { ...shroud, stiff: 0.016, gravity: 20, drag: 8, pad: 0.12 });
  // Schlund: Ebene nach vorn oben geneigt, damit die Kamera hineinsieht
  const T = 0.72, ring = (a: number, r: number, y: number): V3 => { const z = Math.cos(a) * r; return [Math.sin(a) * r, hd[1] - 0.05 + y * Math.cos(T) - z * Math.sin(T), 0.03 + z * Math.cos(T) + y * Math.sin(T)]; };
  SOULS.forEach(([p], i) => rig.bone('x_s' + i, 'spine', [p[0], by + p[1], p[2]])); FINGERS.forEach(([a], i) => rig.bone('x_f' + i, 'head', ring(a, 0.18, 0.08)));
  const s = new Sculpt(rig, detail);
  const flesh: Paint = skin('#756b83', '#4f475f', { raw: true, noise: 0.35 }), belly: Paint = skin('#857a8c', '#625971', { raw: true, noise: 0.3 }), rib = bone('#e6dbbf', '#a99a80', { raw: true }), claw = bone('#eadfc4', '#8c7d72', { raw: true }), linen = cloth('#5c586c', '#423e54', { raw: true, noise: 0.35 }), linen2 = cloth('#6d6878', '#4b465c', { raw: true, noise: 0.35 }), iron = metal('#66626e', '#45424e', { raw: true });
  const soul = glow('#5fe3d0', 0.85), deep = glow('#1f6f78', 0.45), hot = glow('#c4fff2', 1);

  // Leib: unten schmal, praller Bauch, buckliger Rücken; vorn klafft die Bauchhöhle
  const P = profile([[H - 0.1, 0.07, 0.06, 0.07, 0], [H - 0.02, 0.17, 0.16, 0.15, 0.0], [H + 0.14, 0.275, 0.3, 0.2, 0.0], [H + 0.3, 0.265, 0.28, 0.215, 0], [H + 0.46, 0.215, 0.18, 0.225, -0.02], [sh, 0.2, 0.08, 0.21, -0.03], [sh + 0.09, 0.14, 0.03, 0.15, -0.03], [sh + 0.15, 0.1, 0.02, 0.12, -0.03]], 2.1);
  const OP = 0.98, y0 = H + 0.015, y1 = H + 0.42, open = (v: number) => OP * Math.sqrt(Math.max(0, 1 - Math.abs((v - 0.5) * 2) ** 2.6)), sag = (a: number, y: number) => 0.014 * Math.sin(y * 34 + Math.cos(a * 2) * 1.4) * bump(y, H + 0.34, 0.16) * (0.4 + 0.6 * Math.max(0, -Math.cos(a)));
  const wall: Surf = (u, v) => { const y = lerp(H - 0.1, sh + 0.06, v), a0 = y > y0 && y < y1 ? open((y - y0) / (y1 - y0)) : 0, a = lerp(a0, 2 * PI - a0, u); return P(a, y, sag(a, y)); };
  surface(s, wall, belly, { skin: ['hips', 'spine', 'chest'], nu: 18, nv: 16, from: [0, by, -0.02], hatch: 1.35, crease: 75, shade: (u, v) => { const y = lerp(H - 0.1, sh + 0.06, v), a = u * 2 * PI; return 0.98 + 16 * sag(a, y) + 0.12 * Math.cos(a * 9) * bump(v, 0.15, 0.15); } });
  surface(s, (u, v) => { const a = lerp(-OP - 0.1, OP + 0.1, u), y = lerp(y0 - 0.02, y1 + 0.02, v), q = P(a, y); return [q[0] * 0.96, y, q[2] * 0.96 - 0.24 * Math.cos(a * 1.35) * Math.sin(v * PI)]; }, deep, { skin: ['hips', 'spine'], nu: 8, nv: 6, from: [0, by, -0.6], noOcc: true, line: false });
  const lip: V3[] = []; for (let i = 0; i <= 20; i++) { const t = (i / 20) * 2 * PI, v = 0.5 + 0.5 * Math.cos(t); lip.push(P(Math.sign(Math.sin(t)) * open(v), lerp(y0, y1, v), 0.004)); } s.tube(lip, (t) => 0.022 + 0.005 * Math.sin(t * 60), flesh, { skin: ['hips', 'spine'], seg: 5, steps: 20, caps: false, hatch: 0 });
  s.both((sd) => { for (let i = 0; i < 3; i++) { const v = 0.8 - i * 0.28, a0 = open(v) + 0.42, e = sd > 0 && i === 1 ? 0.46 : 0.07; s.tube([0, 0.33, 0.66, 1].map((t) => P(lerp(a0, e, t), lerp(y0, y1, v) + 0.05 * (1 - t) - 0.05 * t * t, 0.014 + 0.02 * Math.sin(t * PI) + (t > 0.9 ? 0.012 : 0))), (t) => 0.029 * (1 - t * 0.5) * (1 + 0.12 * Math.sin(t * 9)), rib, { skin: ['hips', 'spine'], seg: 5, steps: 6, hatch: 0.2 }); } });
  // gefangene Seelen: Tropfen mit klagendem Gesicht
  SOULS.forEach(([p, r], i) => { const k = 'x_s' + i, o: V3 = [p[0], by + p[1], p[2]]; s.loft([[-1.7, 0.02, -0.5], [-1.1, 0.32, -0.25], [-0.45, 0.74, 0], [0.2, 0.96, 0], [0.75, 0.68, 0], [1.02, 0.06, 0]].map(([y, q, z]) => ({ p: [o[0] + 0.25 * r * Math.sin(y! * 2 + i), o[1] + y! * r, o[2] + z! * r] as V3, r: q! * r })), soul, { skin: k, seg: 7, flat: true, noOcc: true });
    for (const [x, y, w, l] of [[0.4, 0.3, 0.17, 0.3], [-0.3, 0.3, 0.17, 0.3], [0.05, -0.38, 0.17, 0.46]] as const) s.at([o[0] + x * r, o[1] + y * r, o[2] + r * 0.8], [0, 0, y > 0 ? Math.sign(x) * -0.55 : 0], r, () => s.ball([0, 0, 0], [w, l, 0.14], VOID, { skin: k, seg: 6, rows: 4, noOcc: true, line: false })); });

  // Schlund mit wulstigem Rand, Trichter und glühendem Kern
  const hk = ['chest', 'neck', 'head'];
  surface(s, (u, v) => { const a = u * 2 * PI, q = ring(a, lerp(0.155, 0.2, v) + 0.012 * Math.sin(a * 7) * v, lerp(-0.02, 0.12, v)), b = P(a, sh + 0.06), k = Math.min(1, v * 1.8); return [lerp(b[0], q[0], k), lerp(b[1], q[1], k), lerp(b[2], q[2], k)]; }, flesh, { skin: hk, nu: 16, nv: 4, from: [0, sh, 0], hatch: 0.1, shade: (u, v) => 0.95 + 0.35 * Math.sin(u * 2 * PI * 7) * v });
  const rim: V3[] = []; for (let i = 0; i <= 18; i++) rim.push(ring((i / 18) * 2 * PI, 0.196, 0.125)); s.tube(rim, (t) => 0.027 + 0.007 * Math.sin(t * PI * 14), belly, { skin: 'head', seg: 5, steps: 18, caps: false, hatch: 0 });
  surface(s, (u, v) => ring(u * 2 * PI, lerp(0.19, 0.012, v ** 0.8), 0.125 - 0.075 * v), { ...deep, c: '#2b8f92', c2: '#c9fff4', glow: 0.8 }, { skin: 'head', nu: 14, nv: 4, from: ring(0, 0, -0.6), noOcc: true, line: false });
  s.at(ring(0, 0, 0.07), [T, 0, 0], 1, () => s.ball([0.008, 0.02, -0.006], [0.085, 0.055, 0.075], hot, { skin: 'head', seg: 8, rows: 5, noOcc: true, line: false, crease: 18 }));
  FINGERS.forEach(([a, l], i) => s.horn([ring(a, 0.175, 0.06), ring(a, 0.265, 0.08 + l * 0.4), ring(a + 0.05, 0.255, 0.08 + l * 0.78), ring(a + 0.12, 0.165, 0.08 + l * 1.04)], 0.042, claw, { skin: 'x_f' + i, seg: 6, steps: 7, ribs: 0.12, taper: 1.9, hatch: 0.2 }));

  // dürre lange Arme; links eine Schelle mit gerissener Kette
  s.both((sd) => {
    const L = rig.body.armU, F = rig.body.armL;
    armFrame(s, () => limb(s, [[0.07, 0.075, -0.05], [0, 0.084], [-0.09, 0.062], [-L * 0.6, 0.039], [-L * 0.94, 0.038], [-L * 1.03, 0.047], [-L - F * 0.25, 0.044], [-L - F * 0.6, 0.029], [-L - F, 0.027]], flesh, { skin: ['shL', 'armL', 'foreL'], seg: 7, cord: 0.35, caps: 'start' }));
    clawHand(s, skin('#6a6177', '#d8cdb4', { raw: true }), { len: sd > 0 ? 0.26 : 0.33, r: 0.0185, k: sd > 0 ? 1.05 : 1.2, spread: 1.4, seg: 4 });
    if (sd > 0) armFrame(s, () => { s.loft([[L * 1.12, 0.05], [L * 1.13, 0.061], [L * 1.24, 0.058], [L * 1.25, 0.046]].map(([y, r]) => ({ p: [0, -y!, 0] as V3, r: r! })), iron, { skin: 'foreL', seg: 8, crease: 30 }); for (let i = 0; i < 3; i++) s.gem([0.066, -L * 1.27 - i * 0.055, 0], 0.017, 0.036, iron, { skin: 'foreL', seg: 4, waist: 0.4, noOcc: true }); });
  });
  // Rückgrat bricht durch die Haut, links davon ein Nest aus Seelenblasen
  for (let i = 0; i < 3; i++) { const y = sh + 0.09 - i * 0.15, q = P(PI, y), l = 0.16 - i * 0.025; s.horn([[0.01, y + 0.01, q[2] + 0.03], [0.0, y + 0.05, q[2] - l * 0.6], [0, y - l * 0.2, q[2] - l * 1.2]], 0.044, claw, { skin: ['spine', 'chest'], seg: 5, steps: 3, flat: 1.5 }); }
  for (const [a, y, r] of [[2.3, sh - 0.12, 0.07], [2.58, sh - 0.24, 0.052], [2.02, sh - 0.25, 0.045]] as const) s.ball(P(a, y, -0.01), r, soul, { skin: ['spine', 'chest'], seg: 8, rows: 5, noOcc: true });

  // Leichentuch über Rücken und rechter Schulter, Lumpen am Leib
  const hang: Surf = (u, v) => { const x = lerp(-1.05, 0.62, u), y = lerp(shroud.y0, shroud.y1, v); return [x * lerp(0.235, 0.27, v), y + 0.02 * (1 - v) * (1 - x * x), lerp(-0.2, shroud.z1 - 0.02, clamp01(v * 1.6)) + x * x * 0.13 * (1 - v)]; };
  tatter(s, linen, hang, { skin: chainSkin(rig, ln), n: 4, nv: 6, from: [0, sh, 0.2], seed: 14, min: 0.6, over: 0.32, p2: linen2, tip: 0.3 });
  s.right(() => armFrame(s, () => tatter(s, linen2, (u, v) => { const a = lerp(-2.6, 2.2, u), r = lerp(0.055, 0.125, v ** 0.6); return [Math.cos(a) * r - 0.05 * (1 - v), 0.11 - 0.32 * v ** 1.3, Math.sin(a) * r * 1.15]; }, { skin: ['shL', 'armL'], n: 4, nv: 3, from: [0, -0.1, 0], seed: 4, min: 0.62, over: 0.26, tip: 0.4 })));
  tatter(s, linen, (u, v) => { const a = u * 2 * PI + 0.4, q = P(a, H + 0.02 - v * 0.02, 0.012); return [q[0] * (1 + v * 0.15), H + 0.05 - v * 0.36, q[2] * (1 + v * 0.15)]; }, { skin: (x, _y, z, _u, v) => ['hips', 1 - v * 0.7, z > 0.02 ? (x > 0 ? 'ta0' : 'tb0') : x > 0 ? 'td0' : 'tc0', v * 0.7], n: 7, nv: 3, from: [0, H, 0], seed: 6, min: 0.5, tip: 0.45 });
  for (const t of tent) s.horn(t.pts, t.r, skin('#5d5470', '#4faea5', { raw: true }), { skin: chainSkin(rig, [t.n]), seg: 6, steps: 8, ribs: 0.09, taper: 1.35, hatch: 1.45 });

  // Seelen treiben im Käfig; die Finger spreizen sich beim Ausholen und schnappen beim Biss zusammen
  const ids = SOULS.map((_, i) => rig.id('x_s' + i)), fin = FINGERS.map((_, i) => rig.id('x_f' + i)), axes = FINGERS.map(([a]) => { const p = ring(a + PI / 2, 1, 0), o = ring(0, 0, 0); return new THREE.Vector3(p[0] - o[0], p[1] - o[1], p[2] - o[2]).normalize(); });
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), sp = rig.id('spine'), hdId = rig.id('head');
  const extra = (c: ExtraCtx) => {
    const pull = Math.max(0, c.P[C.jaw]!) + (c.clip === 'channel' && c.u > 0.8 && c.u < 2.2 ? 1 : 0);
    const open = WIDE.has(c.clip) ? ramp(c.u, 0.1, 1.05) * (1 - ramp(c.u, 2.1, 3)) : 0, gape = open * (0.5 + 0.08 * Math.sin(c.t * 14)) + (BITE.has(c.clip) ? 0.55 * ramp(c.u, 0, 0.9) - 1.1 * ramp(c.u, 1, 1.25) + 0.55 * ramp(c.u, 1.7, 3) : c.clip === 'death' ? 0.4 * ramp(c.u, 0, 0.3) : 0);
    if (open > 0) { const f = 1 + 0.2 * open, h = c.S.p[hdId]!; c.S.s[hdId]! *= f; for (const i of fin) { c.S.p[i]!.sub(h).multiplyScalar(f).add(h); c.S.s[i]! *= f; } } // Schlund bläht sich
    for (let i = 0; i < fin.length; i++) c.S.q[fin[i]!]!.multiply(q.setFromAxisAngle(axes[i]!, (gape + 0.07 * Math.sin(c.t * 1.9 + i * 1.3))));
    for (let i = 0; i < ids.length; i++) { const k = ids[i]!, w = c.t * (1.1 + i * 0.23) + i * 2; v.set(Math.sin(w) * 0.025, Math.cos(w * 0.8) * 0.03, Math.sin(w * 0.6) * 0.012 + pull * 0.03 * Math.abs(Math.sin(c.t * 9 + i))).applyQuaternion(c.S.q[sp]!); c.S.p[k]!.add(v); c.S.q[k]!.multiply(q.setFromAxisAngle(Z, Math.sin(w * 0.7) * 0.3)); c.S.s[k] = 1 + 0.06 * Math.sin(w * 1.7); }
  };
  return {
    key: 'soul_eater', geometry: s.finish(), rig, style: 'float', height: 1.95, extra, clips: CLIPS,
    stance: { hipR: [0.1, 0, 0], spine: [0.06, 0, 0.03], chest: [0.1, 0, 0.04], head: [-0.05, 0, -0.06], R: [-0.5, -0.5, 0.42], L: [0.52, -0.36, 0.5], dL: [0, 0.2, 1] },
    opts: { hover: 0.34 }, spirit: '#5fd8c8', tip: [0, 0, 0.25], bound: 2.6,
  };
}
