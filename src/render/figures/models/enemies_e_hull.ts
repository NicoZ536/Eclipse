/** Angespülter Bootsrumpf: das halbe Beiboot liegt kieloben und gekippt auf dem Dollbord, vorn heil, hinten zerborsten, sodass die Spanten herausstehen. Steht still, erbebt bei Treffern und zerfällt am Ende in Planken. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Ring } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { C } from '../anim/pose';
import { euler } from '../anim/biped';
import { stone } from '../parts/body';
import { surface } from './enemies_a_util';
import { hash } from './bosses_b_parts';
import { DARK, PI, SEA, barnacle, clam, hawser, kelp, lerp, plank, ramp } from './enemies_e_bits';

const SAND = stone('#8c8570', '#a69e86', { raw: true, noise: 0.3 }), q0 = new THREE.Quaternion(), e = new THREE.Euler(), still = { swing: 0, swingR: 0, lean: 0, sway: 0, lift: 0, stride: 0, bob: 0, limp: 0 };
/** Schale im Bootsraum: t −1 Bruch … 1 Steven (längs X), q −1 … 1 von Dollbord zu Dollbord über den Kiel; Höhe über dem Dollbord */
function skin(t: number, q: number, g = 0): V3 {
  const w = 0.62 * Math.max(0.03, 1 - Math.max(0, t) ** 1.9) ** 0.72 + g, k = 0.98 - 0.36 * Math.max(0, t) ** 2.2 + g, a = Math.abs(q), rim = -0.02 - 0.16 * Math.max(0, t) ** 2; return [t * 1.2 + g * Math.max(0, t), rim + (k - rim) * (1 - a ** 2.5), Math.sign(q) * w * a ** 0.7];
}
const STRAKES = 5, BITS = STRAKES * 2;

export function boatHull(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.5 })), hull = rig.bone('x_rumpf', 'hips', [0, 0, 0]), base = rig.bone('x_boden', 'hips', [0, 0, 0]), bits = Array.from({ length: BITS }, (_, i) => { const p = place(skin(0, (i < STRAKES ? 1 : -1) * ((i % STRAKES) + 0.5) / STRAKES)); return rig.bone('x_planke' + i, 'x_rumpf', p); }), keel = rig.bone('x_kiel', 'x_rumpf', place(skin(0, 0))), s = new Sculpt(rig, detail);
  s.at([0, 0.2, 0], TILT, 1, () => { ribs(s); shell(s); growth(s); });
  // angewehter Sand und Tang rings um den Dollbord
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + 0.3 * hash(i), x = Math.cos(a) * (1.02 + 0.1 * hash(i + 3)), z = Math.sin(a) * (0.58 + 0.08 * hash(i + 5)), r = 0.2 + 0.09 * hash(i + 8); s.loft([[0, 1], [0.35, 0.8], [0.6, 0.4], [0.68, 0.04]].map(([y, k]) => ({ p: [x * (1 - 0.06 * y!), y! * r * 0.62, z * (1 - 0.1 * y!)] as V3, r: [r * k! * 1.3, r * k!] as [number, number] })), SAND, { skin: 'x_boden', seg: 7, flat: true, crease: 55, noOcc: true }); }
  for (const [x, z, a, l, p] of [[0.5, 0.66, 0.4, 0.42, SEA.kelp], [-0.35, 0.7, 2.3, 0.36, SEA.kelpD], [-0.9, -0.5, 3.6, 0.4, SEA.kelp], [0.86, -0.42, 5.4, 0.3, SEA.kelpD]] as [number, number, number, number, Paint][]) kelp(s, [[x, 0.12, z], [x + Math.cos(a) * l * 0.5, 0.05, z + Math.sin(a) * l * 0.5], [x + Math.cos(a + 0.5) * l, 0.025, z + Math.sin(a + 0.5) * l]], 0.07, p, 'x_boden');
  const DIR = bits.map((_, i): V3 => { const m = i < STRAKES ? 1 : -1; return [(hash(i) - 0.5) * 1.6, 1.4 + 1.2 * hash(i + 4), m * (0.8 + 1.1 * hash(i + 9))]; });
  const extra = (c: ExtraCtx) => {
    const S = c.S, dead = c.clip === 'death', t = dead ? c.u * 1.5 : 0; for (const i of [hull, base]) { S.p[i]!.copy(S.rest[i]!); S.q[i]!.identity(); S.s[i] = 1; } if (c.clip === 'spawn') { const k = ramp(c.u, 0, 1); S.p[hull]!.y -= 1.2 * (1 - k); S.s[base] = Math.max(0.05, k); }
    if (!dead) { euler(c.P, C.chest, q0, 0.36); S.q[hull]!.copy(q0); S.p[hull]!.y += 0.03 * Math.min(1, Math.abs(c.P[C.chest]!) * 4); }
    // Getroffen bis zum Bruch: die Planken springen ab, der Kiel sackt zu Boden
    const fall = (i: number, d: V3, n: number, floor: number) => { S.follow(i); if (!dead) return; const r = S.rest[i]!, tt = Math.min(t, 1.1), y = Math.max(floor, r.y + d[1] * 1.9 * tt - 5.2 * tt * tt), g = Math.min(tt, (d[1] * 1.9 + Math.sqrt((d[1] * 1.9) ** 2 + 20.8 * Math.max(0, r.y - floor))) / 10.4); S.p[i]!.set(r.x + d[0] * g, y, r.z + d[2] * g); S.q[i]!.setFromEuler(e.set(d[2] * g * 2.2, d[0] * g * 1.6, -d[0] * g * 1.2 + 0.1 * n)); };
    bits.forEach((b, i) => fall(b, DIR[i]!, hash(i) - 0.5, 0.05)); fall(keel, [0.1, 0.1, -0.15], 0.4, 0.3);
  };
  const none = (dur: number) => ({ k: [{ u: 0 }, { u: 1 }], o: { phased: false, dur } });
  return { key: 'boat_hull', geometry: s.finish(), rig, style: 'sword', height: 1.35, bound: 2, gait: still, extra, clips: { death: { k: [{ u: 0 }, { u: 1 }], o: { phased: false, dur: 1.5, fix: true, hold: true } }, spawn: none(0.7) }, rest: [], decay: [1.6, 0.9], dissolve: '#b9cfc0', opts: { hover: 0.001 }, stance: { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], fR: [0, 0, 0], fL: [0, 0, 0] } };
}
/** Schräglage: auf die hintere Kante gekippt, der Bruch steht höher */ const TILT: V3 = [-0.2, 0.0, -0.07], tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT[0], TILT[1], TILT[2], 'YXZ'));
const place = (p: V3): V3 => { const v = new THREE.Vector3(...p).applyQuaternion(tq); return [v.x, v.y + 0.2, v.z]; };
/** Planken: je Seite fünf Gänge, am Bruch verschieden lang; ein Gang ist weit abgerissen, dahinter gähnt es dunkel */
function shell(s: Sculpt) {
  const from: V3 = [0, 0.3, 0]; surface(s, (u, v) => skin(lerp(-0.86, 0.97, v), lerp(-0.99, 0.99, u), -0.05), DARK, { skin: 'x_kiel', nu: 14, nv: 6, from, noOcc: true, line: false }); surface(s, (u, v) => skin(lerp(-0.86, 0.97, v), lerp(-0.99, 0.99, u), -0.055), SEA.woodD, { skin: 'x_kiel', nu: 14, nv: 6, from, flip: true, noOcc: true, line: false });
  const ends = [[-0.98, -0.72, -1.06, -0.8, -1.0], [-0.84, -1.04, -0.7, -0.94, -0.78]], tone: Paint[][] = [[SEA.woodL, SEA.wood, SEA.woodL, SEA.wood, SEA.paint], [SEA.wood, SEA.woodL, SEA.wood, SEA.woodL, SEA.paint]];
  for (const [j, m] of [1, -1].entries()) for (let i = 0; i < STRAKES; i++) {
    const a = 0.045 + (i * 0.955) / STRAKES, b = a + 1.12 / STRAKES, spans: [number, number][] = j === 0 && i === 3 ? [[-0.36, 0.985]] : [[ends[j]![i]!, 0.985]];
    for (const [t0, t1] of spans) s.plate((u, v) => { const t = lerp(t0, t1, u) + (u < 0.02 || (t1 < 0.9 && u > 0.98) ? 0.05 * (hash(i * 3 + Math.round(v * 2) + j) - 0.5) : 0); return skin(t, m * lerp(a, Math.min(1.03, b), v), 0.004 + 0.034 * v + 0.014 * noise3(u * 6, i, j)); }, tone[j]![i]!, { skin: 'x_planke' + (j * STRAKES + i), trimPaint: i === 4 ? SEA.woodD : tone[j]![i] === SEA.woodL ? SEA.wood : SEA.woodL, nu: Math.max(3, Math.round(9 * (t1 - t0) / 2)), nv: 1, trim: 0.05, from, thick: 0.03, raise: 0.002, inner: true, crease: 32, hatch: 0 });
  }
  s.loft([-0.94, -0.5, 0, 0.5, 0.8, 0.95, 1.0].map((t, i): Ring => { const p = skin(t, 0, 0.055); return { p: [p[0], p[1] - (i > 4 ? 0.02 : 0), 0], r: [0.05, 0.075], n: 4 }; }), SEA.woodD, { skin: 'x_kiel', seg: 8, caps: true, crease: 28, hatch: 0 });
  s.loft([[1.17, 0.62], [1.28, 0.46], [1.32, 0.3], [1.29, 0.02], [1.24, -0.16]].map(([x, y]): Ring => ({ p: [x!, y!, 0], r: [0.055, 0.08], n: 4 })), SEA.wood, { skin: 'x_kiel', seg: 8, caps: true, crease: 28, hatch: 0 }); // Steven
}
/** Spanten: innen, am Bruch ragen drei frei heraus */
function ribs(s: Sculpt) {
  for (const [t, a, b, g] of [[-1.08, -0.62, 1.03, -0.03], [-0.86, -1.03, 1.03, -0.02], [-0.98, -1.03, -0.2, -0.04]] as const) s.loft(Array.from({ length: 9 }, (_, i): Ring => ({ p: skin(t, lerp(a, b, i / 8), g), r: [0.045, 0.055], n: 4 })), SEA.woodD, { skin: 'x_kiel', seg: 6, caps: true, crease: 28, hatch: 0 });
  plank(s, [-0.86, 0.12, -0.5], [-0.9, 0.18, 0.54], 0.09, 0.03, SEA.wood, 'x_kiel'); plank(s, [-0.9, 0.62, -0.1], [-1.5, 0.84, -0.2], 0.075, 0.026, SEA.woodL, 'x_kiel', { end: 0.3 }); plank(s, [-0.9, 0.3, 0.42], [-1.36, 0.22, 0.62], 0.07, 0.024, SEA.wood, 'x_kiel', { end: 0.2 });
}
function growth(s: Sculpt) {
  const at = (t: number, q: number) => skin(t, q, 0.045), bit = (q: number) => 'x_planke' + ((q > 0 ? 0 : STRAKES) + Math.min(STRAKES - 1, Math.floor(Math.abs(q) * STRAKES)));
  for (const [t, q, r] of [[0.42, 0.5, 0.085], [0.52, 0.42, 0.06], [0.36, 0.38, 0.05], [-0.2, 0.3, 0.075], [-0.12, 0.36, 0.05], [0.1, -0.5, 0.08], [0.2, -0.42, 0.055], [-0.55, -0.6, 0.07], [0.72, 0.8, 0.07]] as const) barnacle(s, at(t, q), [0.2 * t, 1 - Math.abs(q) * 0.6, q * 1.3], r, bit(q));
  for (const [t, q, r, p] of [[-0.52, 0.52, 0.15, SEA.shell], [-0.38, 0.66, 0.12, SEA.mussel], [0.62, 0.62, 0.13, SEA.mussel], [-0.3, -0.7, 0.14, SEA.shell]] as [number, number, number, Paint][]) { const c = at(t, q); clam(s, [c[0], c[1] - r * 0.4, c[2]], [q > 0 ? -0.6 : 0.6, q > 0 ? 0.2 : PI - 0.2, 0.4], r, bit(q), p); }
  for (const [t, q, p] of [[0.05, 0.12, SEA.kelp], [0.74, -0.2, SEA.kelpD], [-0.7, 0.1, SEA.kelpD]] as [number, number, Paint][]) { const m = q > 0 ? 1 : -1; kelp(s, [at(t, q), skin(t + 0.03, q + 0.3 * m, 0.08), skin(t - 0.02, q + 0.55 * m, 0.09), skin(t + 0.02, q + 0.78 * m, 0.1)], 0.075, p, bit(q)); }
  hawser(s, [[1.31, 0.42, 0.06], [1.2, 0.2, 0.3], [1.02, -0.02, 0.5], [0.76, -0.16, 0.72], [0.5, -0.15, 0.8]], 0.03, SEA.rope, 'x_kiel', 12, 5); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [1.34 + Math.sin(a) * 0.02, 0.44 + Math.cos(a) * 0.085, Math.sin(a) * 0.085]; }), 0.024, SEA.iron, { skin: 'x_kiel', seg: 5, steps: 9, caps: false, noOcc: true });
}
