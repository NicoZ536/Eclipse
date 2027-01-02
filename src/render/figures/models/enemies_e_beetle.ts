/** Glaskäfer: hüfthoch, der Rücken zwei geschliffene Schalen aus trübem Glas in Messing gefasst, vorn auf dem Schild drei Prismen. Fängt sich der Strahl darin, glühen Adern und Prismen auf; danach stehen die Schalen offen und der weiche Leib liegt bloß. Sechs Beine im Dreitakt, jeder Fuß bleibt in der Welt stehen, bis er an der Reihe ist. */
import { turning } from '../anim/turning';
import * as THREE from 'three';
import { Q4, quadRig, type QuadSpec } from '../anim/quad';
import { C, type Key } from '../anim/pose';
import type { V3 } from '../core/rig';
import { Sculpt, mix3, type Paint, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { metal } from '../parts/body';
import { surface } from './enemies_a_util';
import { pointAt } from './captains_b_kit';
import { PI, VOID, W, bump, has, hide, lerp, ramp, raw, scene, soft, store, type Surf } from './desert_kit';
const angle = turning();

/** Der Gang der Vierbeiner trägt nur den Leib, seine Beine sind nicht zu sehen */
const Q: QuadSpec = { hipH: 0.5, shH: 0.5, len: 0.8, hipW: 0.2, shW: 0.2, front: [0.2, 0.2, 0.1], back: [0.2, 0.2, 0.1], neckAt: [0, 0.47, 0.42], neck: [0, -0.01, 0.12], headOff: [0, -0.03, 0.08] };
const CHIT = metal('#4b3f47', '#352c35', { ...raw, metal: 0.4 }), CHITL = metal('#7a6562', '#58484c', { ...raw, metal: 0.45 }), CORE: Paint = { c: '#eec98a', c2: '#d79a68', raw: true, noise: 0.12, stipple: true, glow: 0.3, ao: false }, COREL: Paint = { c: '#fbe6b4', raw: true, noise: 0.05, glow: 0.5, ao: false }, GAUZE: Paint = { c: '#cfe6da', c2: '#8fb8ae', raw: true, noise: 0.05, glow: 0.12, ao: false };
/** Mitte und Halbmesser der Glaskuppel */ const DC: V3 = [0, 0.43, -0.17], DR: V3 = [0.47, 0.47, 0.62];
/** Schalenhälfte (links): u von der Mittelnaht zum Rand, v von vorn nach hinten */
const dome = (k = 1): Surf => (u, v) => { const b = lerp(0.03, 1, v) * PI * 0.97, r = Math.sin(b) ** 0.72, a = lerp(0.03, 1.62, u); return [DC[0] + Math.sin(a) * DR[0] * r * k, DC[1] + Math.cos(a) * DR[1] * r * k * (1 - 0.12 * bump(v, 0.8, 0.3)), DC[2] + Math.cos(b) * DR[2] * k]; };
const LEGS: { n: string; at: V3; foot: V3; host: 'chest' | 'spine' | 'hips'; up: number; low: number }[] = [
  { n: '0', at: [0.2, 0.36, 0.26], foot: [0.55, 0, 0.6], host: 'chest', up: 0.36, low: 0.52 }, { n: '1', at: [0.25, 0.36, 0.0], foot: [0.8, 0, 0.04], host: 'spine', up: 0.4, low: 0.56 }, { n: '2', at: [0.22, 0.36, -0.28], foot: [0.68, 0, -0.62], host: 'hips', up: 0.42, low: 0.62 }];

const LOW: Partial<Key> = { hip: [0, -0.24, 0], chest: [0.02, 0, 0] };
/** Zangen auf, der ganze Panzer schiebt sich zurück, dann kracht er vor und die Zangen schlagen zusammen */
const pinch: Key[] = [
  { u: 0.4, hip: [0, 0.12, -0.12], hipR: [-0.1, 0, 0], chest: [-0.06, 0.1, 0], head: [-0.1, 0.1, 0], jaw: 0.7 }, { u: 0.86, hip: [0, 0.2, -0.4], hipR: [-0.24, 0, 0], chest: [-0.1, 0.06, 0], head: [-0.16, 0, 0], jaw: 1.35 },
  { u: 1.0, hip: [0, -0.06, 0.5], hipR: [0.08, 0, 0], chest: [0.05, 0, 0], head: [0.04, 0, 0], jaw: 1.3 }, { u: 1.07, hip: [0, -0.14, 0.62], hipR: [0.12, 0, 0], chest: [0.06, 0, 0], head: [0.06, 0, 0], jaw: -0.12 },
  { u: 1.34, hip: [0.03, -0.1, 0.58], hipR: [0.08, 0.06, 0.05], chest: [-0.1, 0.16, 0], head: [-0.1, 0.12, 0.14], jaw: -0.1 }, { u: 1.6, hip: [-0.02, -0.1, 0.42], hipR: [0.04, -0.05, -0.04], chest: [-0.06, -0.12, 0], head: [-0.06, -0.1, -0.1], jaw: -0.05 }, { u: 2.2, hip: [0, 0, 0.12], jaw: 0.35 },
];
const rush: Key[] = [
  { u: 0.4, hip: [0, -0.1, -0.2], hipR: [0.12, 0, 0], chest: [0.12, 0, 0], head: [0.2, 0, 0], jaw: 0.1 }, { u: 0.62, hip: [0, -0.02, -0.3], hipR: [0.06, 0.06, 0] }, { u: 0.86, hip: [0, -0.22, -0.42], hipR: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0.3, 0, 0], jaw: 0 },
  { u: 1.1, hip: [0, -0.18, 0.24], hipR: [0.26, 0, 0], chest: [0.16, 0, 0], head: [0.34, 0, 0], jaw: -0.05 }, { u: 1.9, hip: [0, -0.18, 0.26], hipR: [0.26, 0, 0], chest: [0.16, 0, 0], head: [0.32, 0, 0], jaw: -0.05 }, { u: 2.12, hip: [0, 0.1, -0.1], hipR: [-0.14, 0, 0], chest: [-0.05, 0, 0], head: [-0.1, 0, 0], jaw: 0.6 }, { u: 2.5, hip: [0, -0.06, 0], jaw: 0.2 },
];
/** Licht brechen: stemmt sich in den Sand, hebt den Schild dem Licht entgegen und zittert, bis es bricht */
const prism: Key[] = [
  { u: 0.3, hip: [0, 0.22, -0.06], hipR: [-0.16, 0, 0], chest: [-0.06, 0, 0], head: [-0.1, 0, 0], jaw: 0.4 }, { u: 0.92, hip: [0, 0.34, -0.12], hipR: [-0.3, 0, 0], chest: [-0.1, 0, 0], head: [-0.16, 0, 0], jaw: 0.9 },
  { u: 1.05, hip: [0, -0.3, 0.02], hipR: [0.14, 0, 0], chest: [0.1, 0, 0], head: [0.24, 0, 0], jaw: 0.1 }, { u: 1.5, hip: [0, -0.34, 0], hipR: [0.1, 0, 0], head: [0.2, 0, 0], jaw: 0.2 }, { u: 2, ...LOW, head: [0.16, 0, 0], jaw: 0.3 },
];

export function glassBeetle(detail: number): FigureModel {
  const rig = quadRig(Q), hd = rig.at('head'), shell = [1, -1].map((g, i) => rig.bone('x_schale' + i, 'spine', [g * 0.04, 0.82, 0.24])), vein = [0, 1].map((i) => rig.bone('x_ader' + i, 'x_schale' + i, rig.at('x_schale' + i))), wing = [1, -1].map((g, i) => rig.bone('x_fluegel' + i, 'spine', [g * 0.08, 0.68, 0.16])), jaw = [1, -1].map((g, i) => rig.bone('x_zange' + i, 'head', [g * 0.09, hd[1] - 0.03, hd[2] + 0.1])), horn = [1, -1].map((g, i) => rig.bone('x_fuehler' + i, 'head', [g * 0.06, hd[1] + 0.07, hd[2] + 0.06]));
  const PR = [[0, 0.76, 0.42, 0], [0.17, 0.7, 0.36, 0.6], [-0.17, 0.7, 0.36, -0.6]] as const, pr = PR.map((p, i) => rig.bone('x_prisma' + i, 'chest', [p[0], p[1], p[2]])), core = rig.bone('x_kern', 'spine', [0, 0.45, -0.15]);
  const legs = LEGS.flatMap((l, k) => [1, -1].map((g) => { const m: V3 = [l.at[0] * g, l.at[1], l.at[2]], a = rig.bone(`x_ober${k}${g > 0 ? 'L' : 'R'}`, l.host, m), b = rig.bone(`x_unter${k}${g > 0 ? 'L' : 'R'}`, l.host, [m[0], m[1] - l.up, m[2]]); return { ...l, g, k, a, b, group: (k + (g > 0 ? 0 : 1)) % 2 }; }));
  const s = new Sculpt(rig, detail), TR: Skin = ['hips', 'spine', 'chest'], mid: V3 = [0, 0.42, -0.1];

  // Leib unter dem Glas: weiche Ringe, in der Mitte ein warmer Kern
  s.loft([[-0.74, 0.05, 0.05, 0.36], [-0.66, 0.2, 0.15, 0.39], [-0.5, 0.3, 0.22, 0.42], [-0.28, 0.34, 0.25, 0.44], [-0.04, 0.34, 0.25, 0.44], [0.18, 0.29, 0.21, 0.43], [0.32, 0.22, 0.17, 0.42]].map(([z, x, y, h]) => ({ p: [0, h!, z!] as V3, r: [x!, y!] as [number, number], f: (a: number) => 1 + 0.05 * Math.cos(a * 2) })), CORE, { skin: TR, seg: 12, caps: true, crease: 50, hatch: 1.5, shade: (_a, v) => 0.9 + 0.22 * Math.cos(v * 40) });
  for (const [z, r] of [[-0.42, 0.2], [-0.2, 0.225], [0.02, 0.215]] as const) s.tube([-0.9, -0.45, 0, 0.45, 0.9].map((a): V3 => [Math.sin(a) * 0.35, 0.44 + Math.cos(a) * r * 1.2, z]), 0.017, W.boneD, { skin: TR, seg: 4, steps: 6, noOcc: true });
  s.keep(() => s.ball([0, 0.5, -0.15], [0.17, 0.21, 0.24], COREL, { skin: 'x_kern', seg: 9, rows: 6, noOcc: true, line: false }));
  s.loft([[-0.6, 0.12, 0.05, 0.28], [-0.4, 0.25, 0.1, 0.26], [0, 0.28, 0.12, 0.26], [0.34, 0.2, 0.1, 0.28], [0.44, 0.1, 0.06, 0.3]].map(([z, x, y, h]) => ({ p: [0, h!, z!] as V3, r: [x!, y!] as [number, number] })), CHIT, { skin: TR, seg: 10, caps: true, crease: 40, hatch: 1.4 }); // Bauchschild

  // Glasschalen: große Schliffflächen in drei Tönen, Messingrand, Mittelnaht mit Krallen
  for (const [i, g] of [[0, 1], [1, -1]] as const) {
    const k = 'x_schale' + i, f = dome(), m = (fn: Surf): Surf => (u, v) => { const p = fn(u, v); return [p[0] * g, p[1], p[2]]; }, O = m(f), from: V3 = [0, 0.42, -0.15];
    const N = 3, M = 5; for (let a = 0; a < N; a++) for (let b = 0; b < M; b++) { // Facetten: jede ein eigenes, leicht gewölbtes Feld
      const q = (a * 3 + b * 5 + i * 2) % 7, p = q === 0 ? W.glassL : q % 3 === 1 ? W.glassD : W.glass, u0 = a / N, u1 = (a + 1) / N, v0 = b / M, v1 = (b + 1) / M, c = O((u0 + u1) / 2, (v0 + v1) / 2), out = [c[0] - from[0], c[1] - from[1], c[2] - from[2]], l = Math.hypot(...out), A = O(u0, v0), B = O(u1, v0), D = O(u1, v1), E = O(u0, v1), lift = 0.028;
      surface(s, (u, v) => { const r = mix3(mix3(A, B, u), mix3(E, D, u), v), h = lift * (1 - Math.max(Math.abs(u * 2 - 1), Math.abs(v * 2 - 1)) ** 3); return [r[0] + (out[0]! / l) * h, r[1] + (out[1]! / l) * h, r[2] + (out[2]! / l) * h]; }, p, { skin: k, nu: 2 / Math.min(1, s.detail), nv: 2 / Math.min(1, s.detail), min: 2, from, crease: 18, hatch: 0.35 + q * 0.3, shade: (u, v) => 1.06 - 0.3 * u * v }); }
    s.cloth(m(dome(0.955)), W.glassD, { skin: k, nu: 4, nv: 5, from, thick: 0.012, crease: 60, hatch: 0.6, inner: 0.9 });
    const rim = (pts: V3[], r: number, p: Paint, n: number) => s.tube(pts, r, p, { skin: k, seg: 5, steps: n, crease: 40 }), T = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
    rim(T.map((v) => m(dome(1.02))(1, v)), 0.03, W.brass, 10); rim(T.map((v) => m(dome(1.03))(0.02, v)), 0.024, W.brass, 9); for (const v of [0.4, 0.8]) rim([0, 0.25, 0.5, 0.75, 1].map((u) => m(dome(1.035))(u, v)), 0.013, W.brassD, 6); for (const u of [0.333, 0.667]) rim(T.slice(1, 10).map((v) => m(dome(1.035))(u, v)), 0.012, W.brassD, 9);
    for (const v of [0.2, 0.4, 0.6, 0.8]) { const e = m(dome(1.05))(1, v); s.ball(e, 0.036, W.brassL, { skin: k, seg: 6, rows: 4, noOcc: true }); }
    // glühende Adern und Sprünge, nur zu sehen, wenn sich Licht fängt
    for (const l of [[[0.12, 0.2], [0.3, 0.34], [0.24, 0.5], [0.44, 0.66], [0.4, 0.86]], [[0.5, 0.12], [0.62, 0.3], [0.56, 0.44], [0.8, 0.62]], [[0.9, 0.3], [0.8, 0.46], [0.9, 0.6]]] as [number, number][][]) { const c = m(dome(1.05)); s.tube(l.map(([u, v]) => c(u, v)), (t) => 0.02 * Math.sin(PI * (0.08 + 0.84 * t)), W.sun, { skin: 'x_ader' + i, seg: 4, steps: 7, noOcc: true, line: false }); }
    s.cloth((u, v) => { const w = 0.05 + 0.3 * Math.sin(Math.min(1, v * 1.1) * PI * 0.62) * (1 - 0.5 * v ** 4); return [g * (0.08 + v * 0.3 + (u - 0.2) * w), 0.7 + 0.04 * Math.sin(v * 3), 0.16 - v * 0.95 + 0.05 * u]; }, GAUZE, { skin: 'x_fluegel' + i, nu: 4, nv: 7, side: 1, thick: 0.006, noOcc: true, hatch: 0.7, crease: 60, edge: W.brassD, edgeW: 0.06, shade: (u, v) => 1 + 0.25 * Math.sin(v * 20) * u });
  }
  // Halsschild mit den drei Prismen, davor der Kopf
  s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), z = lerp(0.12, 0.54, v), r = lerp(0.36, 0.22, v ** 1.5); return [Math.sin(a) * r * 1.05, 0.38 + Math.cos(a) * r * (0.98 - 0.12 * v), z - 0.05 * Math.abs(Math.sin(a)) ** 3]; }, CHITL, { skin: ['chest', 'spine'], trimPaint: W.brass, nu: 8, nv: 3, trim: 0.09, from: [0, 0.36, 0.3], thick: 0.026, crease: 26, inner: true, hatch: 1.2, ridge: (u) => 0.03 * bump(u, 0.5, 0.07) });
  PR.forEach(([x, y, z, a], i) => { s.loft([[-0.05, 0.05], [0.0, 0.074], [0.03, 0.062]].map(([d, r]) => ({ p: [x, y + d!, z] as V3, r: r! })), W.brass, { skin: 'chest', seg: 8, flat: true, crease: 30 }); s.at([x, y + 0.1, z], [0.5, a, 0], 1, () => { const o = { noOcc: true, crease: 8, seg: 3 }; s.loft([[-0.1, 0.05], [-0.06, 0.066], [0.12, 0.056], [0.18, 0.006]].map(([d, r]) => ({ p: [0, d!, 0] as V3, r: r! })), W.glassL, { ...o, skin: 'chest', caps: true }); s.loft([[-0.11, 0.06], [-0.06, 0.078], [0.13, 0.068], [0.21, 0.006]].map(([d, r]) => ({ p: [0, d!, 0] as V3, r: r! })), i ? W.tq : W.hot, { ...o, skin: 'x_prisma' + i, caps: true, line: false }); }); });
  s.loft([[-0.06, 0.12, 0.11], [0.02, 0.17, 0.13], [0.1, 0.15, 0.11], [0.17, 0.08, 0.06]].map(([z, x, y]) => ({ p: [0, hd[1], hd[2] + z!] as V3, r: [x!, y!] as [number, number], n: 2.4 })), CHIT, { skin: 'head', seg: 10, caps: true, crease: 34 });
  s.plate((u, v) => { const a = lerp(-1.1, 1.1, u); return [Math.sin(a) * lerp(0.15, 0.09, v), hd[1] + Math.cos(a) * lerp(0.13, 0.07, v), hd[2] + lerp(-0.04, 0.17, v)]; }, W.bone, { skin: 'head', nu: 4, nv: 2, trim: 0.12, trimPaint: W.boneD, from: [hd[0], hd[1] - 0.05, hd[2]], thick: 0.02, crease: 24 }); // heller Lesepunkt
  s.both(() => { s.ball([0.145, hd[1] + 0.05, hd[2] + 0.06], [0.036, 0.042, 0.046], W.tq, { skin: 'head', seg: 7, rows: 5, noOcc: true }); });
  s.keep(() => {
    for (const [i, g] of [[0, 1], [1, -1]] as const) { const k = 'x_zange' + i, y = hd[1] - 0.03, z = hd[2] + 0.1, big = g > 0 ? 1.1 : 0.94; s.horn([[g * 0.09, y, z - 0.02], [g * (0.09 + 0.17 * big), y - 0.01, z + 0.12 * big], [g * (0.09 + 0.12 * big), y - 0.02, z + 0.3 * big], [g * 0.02, y - 0.02, z + 0.4 * big]], 0.055, CHITL, { skin: k, seg: 6, steps: 7, taper: 1.9, flat: 0.8, crease: 30 }); for (const t of [0.13, 0.24]) s.horn([[g * (0.2 - t * 0.12), y - 0.01, z + t], [g * (0.1 - t * 0.12), y - 0.02, z + t + 0.045]], 0.024, W.bone, { skin: k, seg: 4, steps: 1, noOcc: true }); s.ball([g * 0.09, y, z], 0.05, W.brass, { skin: k, seg: 7, rows: 4 });
      const f = 'x_fuehler' + i; s.tube([[g * 0.06, hd[1] + 0.07, hd[2] + 0.06], [g * 0.14, hd[1] + 0.22, hd[2] + 0.2], [g * 0.24, hd[1] + 0.27, hd[2] + 0.4], [g * 0.3, hd[1] + 0.22, hd[2] + 0.54]], (t) => 0.014 - 0.006 * t, CHIT, { skin: f, seg: 4, steps: 6, noOcc: true }); s.ball([g * 0.3, hd[1] + 0.22, hd[2] + 0.55], 0.024, W.brassL, { skin: f, seg: 5, rows: 3, noOcc: true }); }
  });
  // Beine: gepanzerter Schenkel, Messinggelenk, dünne Schiene mit Dornen; jedes Netz hängt nach −Y
  s.keep(() => {
    for (const l of legs) { const A = rig.at(rig.names[l.a]!), B = rig.at(rig.names[l.b]!), ka = rig.names[l.a]!, kb = rig.names[l.b]!, w = l.k === 2 ? 1.12 : 1; s.ball(A, 0.07 * w, W.brassD, { skin: ka, seg: 7, rows: 4 }); s.loft([[0, 0.05], [0.14, 0.07], [0.3, 0.075], [0.75, 0.056], [0.96, 0.036]].map(([t, r]) => ({ p: [A[0], A[1] - t! * l.up, A[2]] as V3, r: [r! * 0.8 * w, r! * w] as [number, number], n: 2.6 })), CHITL, { skin: ka, seg: 7, caps: true, crease: 30, hatch: 0.1 }); s.ball(B, 0.052 * w, W.brass, { skin: kb, seg: 7, rows: 4 });
      s.loft([[0, 0.036], [0.12, 0.046], [0.7, 0.026], [0.95, 0.016], [1.0, 0.004]].map(([t, r]) => ({ p: [B[0], B[1] - t! * l.low, B[2]] as V3, r: r! * w })), CHIT, { skin: kb, seg: 6, caps: true, crease: 30, hatch: 0.1 }); for (const t of [0.35, 0.55, 0.74]) s.horn([[B[0], B[1] - t * l.low, B[2]], [B[0], B[1] - (t + 0.07) * l.low, B[2] - 0.085]], 0.02, W.brassD, { skin: kb, seg: 4, steps: 1, noOcc: true }); }
  });

  // Bauchschale: schließt die Ansätze der Beine, die am Modell aus der Datei wegfallen
  s.plug(() => s.loft([[-0.42, 0.2, 0.05], [-0.25, 0.31, 0.1], [0, 0.32, 0.12], [0.2, 0.25, 0.11], [0.3, 0.14, 0.07]].map(([z, x, y]) => ({ p: [0, 0.33, z!] as V3, r: [x!, y!] as [number, number] })), CHIT, { skin: ['spine', 'chest', 'hips'], seg: 12, caps: true, crease: 50 }));

  // Hinterleib unter den Flügeldecken: Durch den Spalt am Rand sähe man sonst hindurch
  s.plug(() => s.loft([[-0.66, 0.64, 0.2, 0.12], [-0.56, 0.67, 0.31, 0.23], [-0.38, 0.63, 0.36, 0.25], [-0.18, 0.57, 0.35, 0.22], [-0.02, 0.48, 0.27, 0.16], [0.08, 0.42, 0.16, 0.08]].map(([z, y, w, h]) => ({ p: [0, y!, z!] as V3, r: [w!, h!] as [number, number] })), CHIT, { skin: ['hips', 'spine', 'chest'], seg: 12, caps: true, crease: 50, line: false }));

  const K = soft(), mem = store(() => legs.map((l) => ({ x: NaN, z: 0, y: 0, fx: 0, fz: 0, t: 1, d: 0.16, g: l.group }))), hip = new THREE.Vector3(), foot = new THREE.Vector3(), knee = new THREE.Vector3(), out = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), seen = store(() => ({ x: NaN, z: 0, vx: 0, vz: 0 }));
  const step = (c: ExtraCtx) => {
    const S = c.S, r = c.root!, m = mem(c.S), k = r.scale.x || 1, sn = Math.sin(r.rotation.y), cs = Math.cos(r.rotation.y), v = seen(S), px = r.position.x, pz = r.position.z, dt = Math.max(1e-4, c.dt); if (Number.isNaN(v.x) || Math.hypot(px - v.x, pz - v.z) > 3) { v.x = px; v.z = pz; for (const f of m) f.x = NaN; } const wx = (px - v.x) / dt / k, wz = (pz - v.z) / dt / k, a = 1 - Math.exp(-14 * dt); v.x = px; v.z = pz; v.vx += (wx * cs - wz * sn - v.vx) * a; v.vz += (wx * sn + wz * cs - v.vz) * a; const sp = Math.min(6, Math.hypot(v.vx, v.vz));
    const busy = [false, false]; for (const f of m) if (f.t < 1) busy[f.g] = true; let worst = [0, 0];
    legs.forEach((l, i) => { const f = m[i]!, hx = l.foot[0] * l.g, hz = l.foot[2]; if (Number.isNaN(f.x)) { f.x = px + (hx * cs + hz * sn) * k; f.z = pz + (-hx * sn + hz * cs) * k; f.t = 1; } const dx = (f.x - px) / k, dz = (f.z - pz) / k, mx = dx * cs - dz * sn, mz = dx * sn + dz * cs; f.fx = mx; f.fz = mz; if (f.t >= 1) worst[f.g] = Math.max(worst[f.g]!, Math.hypot(mx - hx, mz - hz)); });
    const lim = 0.1 + 0.03 * sp; let go = -1; if (!busy[0] && !busy[1] && Math.max(worst[0]!, worst[1]!) > lim) go = worst[0]! > worst[1]! ? 0 : 1; else for (const g of [0, 1]) if (!busy[g] && busy[1 - g] && worst[g]! > lim * 2.6 && m.every((f) => f.g === g || f.t > 0.7)) go = g;
    legs.forEach((l, i) => { const f = m[i]!; if (f.g === go && f.t >= 1) { f.t = 0; f.d = Math.max(0.07, 0.17 - 0.022 * sp); } if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.d); const lead = f.d * 0.9 + 0.04, tx = l.foot[0] * l.g + v.vx * lead, tz = l.foot[2] + v.vz * lead, h = f.t * f.t * (3 - 2 * f.t), w = 1 - Math.pow(1 - h, 1.6); f.fx = lerp(f.fx, tx, w); f.fz = lerp(f.fz, tz, w); f.y = Math.sin(PI * h) * (0.1 + 0.02 * sp); f.x = px + (f.fx * cs + f.fz * sn) * k; f.z = pz + (-f.fx * sn + f.fz * cs) * k; } else f.y = 0; });
    const dead = c.clip === 'death' ? ramp(c.u, 0.3, 0.75) : 0, up = c.clip && c.clip !== 'death' ? Math.max(0, c.P[C.hipR]! * -1.4) : 0;
    legs.forEach((l, i) => { const f = m[i]!; hip.copy(S.p[l.a]!); foot.set(f.fx, f.y, f.fz); if (l.k === 0 && c.clip === 'attack1') foot.y += up * 0.5; if (dead) { const w = 0.05 * Math.sin(c.t * 9 + i * 2) * (1 - dead); out.set(l.g * 0.16, -0.36 + w, 0.1 * (1 - l.k)).applyQuaternion(S.q[Q4.spine]!).add(hip); foot.lerp(out, dead); }
      dir.copy(foot).sub(hip); let d = dir.length(); const most = (l.up + l.low) * 0.985; if (d > most) { dir.multiplyScalar(most / d); foot.copy(hip).add(dir); d = most; } dir.divideScalar(d || 1); const x = Math.min(l.up, Math.max(-l.up, (l.up * l.up - l.low * l.low + d * d) / (2 * d))), h = Math.sqrt(Math.max(0, l.up * l.up - x * x)); out.set(l.g * 0.5, 1, 0.12 * (1 - l.k)); if (dead) out.applyQuaternion(q.identity().slerp(S.q[Q4.spine]!, dead)); out.addScaledVector(dir, -out.dot(dir)).normalize(); knee.copy(hip).addScaledVector(dir, x).addScaledVector(out, h);
      pointAt(S, l.a, knee); S.p[l.b]!.copy(knee); pointAt(S, l.b, foot); S.s[l.a] = S.s[l.b] = 1; });
  };
  return {
    key: 'glass_beetle', geometry: s.finish({ aoReach: 0.35 }), rig, style: 'claw', height: 1.05, bound: 1.7, tip: [0, -0.04, 0.46], quad: { spec: Q, gallop: 0, heavy: 0.5 }, dissolve: '#a8e6d6', wind: 0,
    stance: { hip: [0, 0, 0], hipR: [0, 0, 0], chest: [0, 0, 0], head: [0.04, 0, 0], jaw: 0.3, fR: [0, 0, 0], fL: [0, 0, 0], dR: [0, 0, 0], dL: [0, 0, 0] },
    clips: { attack1: { k: pinch, o: { strike: true, heft: 0.7, swing: 0.12 } }, dash: { k: rush, o: { run: true, blend: 0.12 } }, cast: { k: prism, o: { fullBody: true, blend: 0.14, add: (p, t, u) => { const k = ramp(u, 0.3, 0.9) * (1 - ramp(u, 1, 1.06)); p[C.hipR + 2]! += 0.03 * Math.sin(t * 58) * k; p[C.hip]! += 0.02 * Math.sin(t * 49) * k; p[C.head]! += 0.05 * Math.sin(t * 63) * k; } } },
      roar: { k: prism, o: { fullBody: true } },
      // Auftritt: wühlt sich mit dem Kopf voran aus dem Sand und lässt den Panzer klirren
      spawn: scene(0.95, [{ u: 0, hip: [0, -0.8, -0.1], hipR: [-0.5, 0, 0], head: [-0.2, 0, 0], jaw: 1.2 }, { u: 0.36, hip: [0, -0.2, 0], hipR: [-0.42, 0.08, 0.1], head: [-0.3, 0, 0], jaw: 1 }, { u: 0.58, hip: [0, -0.24, 0.04], hipR: [0.12, -0.05, -0.1], head: [0.2, 0, 0], jaw: 0.1 }, { u: 0.75, hip: [0, 0.04, 0], hipR: [0, 0, 0], jaw: 0.7 }], { blend: 0.01 }),
      stagger: scene(1.1, [{ u: 0.12, hip: [0.1, 0.16, -0.26], hipR: [-0.2, 0.12, 0.2], chest: [-0.1, 0.1, 0], head: [-0.2, 0.2, 0.2], jaw: 1.2 }, { u: 0.4, hip: [0.04, -0.4, -0.12], hipR: [0.1, 0.05, -0.08], chest: [0.05, 0, 0], head: [0.3, 0, 0.1], jaw: 0.5 }, { u: 0.75, hip: [0, -0.36, -0.06], hipR: [0.06, 0, 0.04], head: [0.26, 0, -0.1], jaw: 0.7 }]),
      // Er kippt auf den Rücken, die Beine ziehen sich zusammen
      death: scene(1.3, [{ u: 0.12, hip: [0, 0.2, -0.16], hipR: [-0.3, 0, 0.1], head: [-0.3, 0, 0], jaw: 1.3, root: [0, 0, 0, 0, 0] }, { u: 0.4, hip: [0, 0.1, 0], hipR: [-0.1, 0, 0.1], jaw: 1, root: [0.15, 0, 1.6, 0.16, 0.9] }, { u: 0.62, hip: [0, 0, 0], hipR: [0.05, 0, 0], jaw: 0.6, root: [0.24, 0, PI * 1.05, 0.06, 0.9] }, { u: 0.8, root: [0.26, 0, PI * 0.96, 0.05, 0.9], jaw: 0.4 }, { u: 1, root: [0.27, 0, PI * 1.02, 0.04, 0.9], hipR: [0, 0, 0], jaw: 0.3 }, { u: 1.3, root: [0.27, 0, PI, 0.04, 0.9], jaw: 0.25 }], { fix: true, hold: true }) },
    sense: (a, s) => { for (const z of s.state.zones) if (z.followId === a.id && z.look === 'shell_open') return Math.max(0, 1 - z.t / (z.life || 4)); return -1; },
    life: (c) => { const o = K(c, 'sag', c.sig > 0 && c.sig <= 1 ? 1 : 0, 6), d = has(c, 'dazzled') && o < 0.5 && !c.clip ? 1 : 0; c.P[C.hip + 1]! -= 0.26 * o * (c.clip ? 0.3 : 1); c.P[C.head]! += 0.16 * o; c.P[C.hipR + 2]! += 0.02 * Math.sin(c.t * 9) * o; c.P[C.jaw]! += 0.08 * Math.sin(c.t * 2.3) + 0.1 * d; },
    extra: (c) => {
      const S = c.S, cast = c.clip === 'cast', open = K(c, 'open', c.clip === 'death' ? 0.35 : c.sig > 0 && c.sig <= 1 ? (c.sig < 0.1 ? 0.4 : 1) : cast && c.u > 1.08 ? 0.6 : 0, 13, 5), hot = K(c, 'hot', cast ? ramp(c.u, 0.05, 0.9) * (1 - ramp(c.u, 1.15, 1.8)) : 0, 24, 9), flutter = open * (0.05 * Math.sin(c.t * 31) + 0.04 * Math.sin(c.t * 3.1));
      for (const i of [0, 1]) { const g = i ? -1 : 1, id = shell[i]!; S.q[id]!.multiply(q.setFromEuler(e.set(0.78 * open + flutter * 0.4, -g * 0.5 * open, g * (0.24 * open + flutter)))); S.follow(vein[i]!); if (hot < 0.03) hide(c, vein[i]!, Q4.spine); else S.s[vein[i]!] = 1 + 0.004 * Math.sin(c.t * 40); if (open < 0.08) hide(c, wing[i]!, Q4.spine); else { S.s[wing[i]!] = Math.min(1, open * 1.1); S.q[wing[i]!]!.multiply(q.setFromEuler(e.set(0.34 * open, -g * 0.75 * open, g * (0.1 * open + 0.16 * open * Math.sin(c.t * 44 + i))))); }
        S.q[jaw[i]!]!.multiply(q.setFromEuler(e.set(0, g * (c.P[C.jaw]! * 0.62 - 0.16), 0))); S.q[horn[i]!]!.multiply(q.setFromEuler(e.set(0.14 * Math.sin(c.t * 2.1 + i * 1.9), g * 0.2 * Math.sin(c.t * 1.3 + i), 0))); }
      for (const i of [0, 1, 2]) if (hot < 0.05) hide(c, pr[i]!, 2); else S.s[pr[i]!] = Math.min(1.12, hot * 1.15) * (1 + 0.05 * Math.sin(c.t * 47 + i));
      S.s[core] = 0.9 + 0.16 * open + 0.05 * Math.sin(angle(c, 'kern', open > 0.4 ? 7 : 2.4)); if (c.root) step(c);
    },
  };
}
