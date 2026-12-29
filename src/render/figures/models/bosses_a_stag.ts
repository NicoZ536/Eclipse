/** Der Hohle Hirsch: Schaufelkrone, Blättermantel über mächtigem Bug, offener Brustkorb als Laterne um einen fahlen Kern. */
import * as THREE from 'three';
import type { ExtraCtx, FigureModel } from '../model';
import { gesture } from './bosses_gesture';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import { quadRig, type QuadSpec } from '../anim/quad';
import type { Rig, V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Ring, type Skin } from '../core/sculpt';
import { bone, cloth, glow, leather } from '../parts/body';
import { BONE, COAT, CURTAINS, FUR, MOSS, MOSS2, SOUL, antlers, skull } from './bosses_a_crown';
import { STAG_DEATH, STAG_MOVES } from './bosses_a_stag_moves';
import { add, cross, leaves, lerp, phaseEase, ribbon, shag, surge, unit, vapor } from './bosses_a_kit';

const PI = Math.PI, TRUNK: Skin = ['hips', 'spine', 'chest'];
const SPEC: QuadSpec = { hipH: 1.16, shH: 1.36, len: 1.1, hipW: 0.2, shW: 0.25, front: [0.46, 0.44, 0.42], back: [0.4, 0.36, 0.36], neckAt: [0, 1.4, 0.68], neck: [0, 0.26, 0.4], headOff: [0, -0.03, 0.05], tail: [[0, 1.26, -0.88], [0, 1.16, -1.02], [0, 0.98, -1.09], [0, 0.76, -1.1]], tailOpt: { stiff: 0.1, gravity: 5 } };
const HEAD: V3 = [0, 1.66, 1.08];
const BARK: Paint = leather('#6a4c40', '#8f6c50', { noise: 0.3, raw: true }), BARK2: Paint = leather('#7d5d48', '#a58258', { noise: 0.3, raw: true }), WOOD: Paint = leather('#7f6e54', undefined, { noise: 0.3 }), ROOT: Paint = leather('#5e4438', '#866648', { noise: 0.3, raw: true }), THORN: Paint = leather('#7a4c44', '#f0dcae', { noise: 0.2, raw: true }), HOOF: Paint = leather('#4a3c46', '#7a6a62', { raw: true });
/** dunkles Moos unter den Blättern, damit zwischen ihnen kein brauner Fleck aufblitzt */
const UNDER = cloth('#4c6a45', '#6d7440', { noise: 0.1, stipple: true, raw: true });
/** Moos über 1,6 m Höhe, darunter stetig zu Ocker */
const tone = (y: number) => Math.min(1, Math.max(0, (1.5 - y) / 0.6));
const HEART = glow('#e6ffe9', 1), EMBER = glow('#83d8be', 0.62), LINING = glow('#4f9c86', 0.42), MIST = glow('#4fb39a', 0.6, '#a8ecd6');

/** Rumpfquerschnitte: z, Achshöhe, halbe Breite, Höhe über und unter der Achse */
const FORE = [[0.13, 1.25, 0.2, 0.24, 0.2], [0.21, 1.26, 0.31, 0.37, 0.3], [0.41, 1.28, 0.38, 0.44, 0.37], [0.62, 1.25, 0.33, 0.37, 0.36], [0.79, 1.2, 0.21, 0.24, 0.27], [0.88, 1.17, 0.08, 0.1, 0.11]] as const;
const HIND = [[-0.95, 1.1, 0.07, 0.08, 0.1], [-0.84, 1.1, 0.21, 0.2, 0.2], [-0.63, 1.1, 0.3, 0.27, 0.27], [-0.45, 1.12, 0.29, 0.26, 0.23], [-0.35, 1.14, 0.18, 0.2, 0.16]] as const;
/** Punkt auf der Rumpfhülle; a = 0 links außen, π/2 Rücken */
function hull(R: readonly (readonly number[])[], z: number, a: number, k = 1): V3 {
  let i = 0; while (i < R.length - 2 && z > R[i + 1]![0]!) i++; const p = R[i]!, q = R[i + 1]!, t = Math.min(1, Math.max(0, (z - p[0]!) / (q[0]! - p[0]!))), g = (n: number) => lerp(p[n]!, q[n]!, t), s = Math.sin(a);
  return [Math.cos(a) * g(2) * k, g(1) + s * (s > 0 ? g(3) : g(4)) * k, z];
}
/** Blattlage auf der Hülle: fällt um `dz` nach hinten und `da` um den Rumpf, liegt außen leicht ab */
function along(R: readonly (readonly number[])[], z: number, a: number, dz: number, da: number): [V3, V3, V3] { const b = hull(R, z, a, 1), z1 = Math.max(R[0]![0]!, z + dz), e = hull(R, z1, a > PI / 2 ? a - da : a + da, z1 < R[1]![0]! ? 1.6 : 1.1); return [b, [e[0] - b[0], e[1] - b[1] + 0.02, z + dz - z], [Math.cos(a), Math.sin(a) + 0.1, 0]]; }
const RIBZ = [0.08, -0.1, -0.28], RIBK = [1.04, 1.12, 0.96], CORE: V3 = [0, 1.25, -0.1];
/** Wurzeldornen der zweiten Phase: Knochen, Ort, Elternteil */
const THORNS: { n: string; at: V3; to: string }[] = [{ n: 'x_thornL', at: [0.2, 1.5, 0.34], to: 'chest' }, { n: 'x_thornR', at: [-0.24, 1.42, 0.42], to: 'chest' }, { n: 'x_thornB', at: [-0.1, 1.22, -0.62], to: 'hips' }];

function rigStag(): Rig {
  const r = quadRig(SPEC), free = { gravity: 5, drag: 3.2, collide: false };
  for (const [S, m] of [['L', 1], ['R', -1]] as const) {
    r.chain('drape' + S, 'chest', [[m * 0.37, 1.38, 0.38], [m * 0.44, 1.14, 0.38], [m * 0.46, 0.88, 0.34], [m * 0.45, 0.62, 0.28]], { hair: true, stiff: 0.1, ...free });
    r.chain('mane' + S, 'neck', [[m * 0.17, 1.56, 0.78], [m * 0.24, 1.36, 0.8], [m * 0.25, 1.14, 0.78], [m * 0.21, 0.92, 0.74]], { hair: true, stiff: 0.1, ...free });
    r.chain('loin' + S, 'hips', [[m * 0.27, 1.22, -0.58], [m * 0.34, 1.02, -0.62], [m * 0.35, 0.8, -0.66]], { stiff: 0.12, ...free });
  }
  r.chain('beard', 'neck2', [[0, 1.5, 0.98], [0.01, 1.3, 1.0], [0, 1.08, 0.97], [0.02, 0.84, 0.92]], { hair: true, stiff: 0.09, ...free });
  for (const t of CURTAINS) r.chain(t.n, 'head', [0, 1, 2].map((k): V3 => add(HEAD, [t.p[0], t.p[1] - (t.l * k) / 2, t.p[2]])), { stiff: 0.02, gravity: 7, drag: 1.6, collide: false });
  RIBZ.forEach((z, i) => { for (const [S, m] of [['L', 1], ['R', -1]] as const) r.bone(`x_rib${S}${i}`, 'spine', [m * 0.06, 0.84, z]); });
  r.bone('x_core', 'spine', CORE); r.bone('x_blaze', 'head', HEAD); r.bone('x_rent', 'chest', [0, 1.26, 0.45]); r.bone('x_rentB', 'hips', [0, 1.1, -0.62]);
  for (const t of THORNS) r.bone(t.n, t.to, t.at); MISTS.forEach((p, i) => r.bone(`x_mist${i}`, 'neck', p)); return r;
}
const MISTS: V3[] = [[0, 1.76, 0.86], [0.12, 1.74, 0.72], [-0.13, 1.72, 0.68]];

function trunk(s: Sculpt) {
  const mus = (a: number, v: number) => 1 - 0.3 * Math.max(0, Math.sin(a * 3 + v * 7)) ** 3 - 0.18 * Math.max(0, Math.sin(a)), ring = (q: readonly number[]): Ring => ({ p: [0, q[1]!, q[0]!], r: [q[2]!, q[4]!], back: q[3]!, n: 2.2 });
  s.loft(FORE.map(ring), UNDER, { skin: TRUNK, seg: 14, caps: 'end', crease: 55, shade: mus }); s.loft(HIND.map(ring), UNDER, { skin: TRUNK, seg: 14, caps: 'start', crease: 55, shade: mus });
  // Stirnwände der Höhle werfen den Schein des Kerns zurück
  s.ball([0, 1.22, 0.15], [0.2, 0.24, 0.05], LINING, { skin: TRUNK, seg: 10, rows: 5, noOcc: true, line: false }); s.ball([0, 1.18, -0.36], [0.19, 0.2, 0.045], LINING, { skin: TRUNK, seg: 10, rows: 5, noOcc: true, line: false });
  // Rückgrat: über dem Kern herausgebrochen, zwei Stümpfe mit Dornfortsätzen
  for (const [back, n] of [[[[0, 1.34, -0.72], [0, 1.4, -0.5], [0.01, 1.47, -0.36]], 3], [[[0, 1.62, 0.3], [-0.01, 1.61, 0.16], [0.02, 1.56, 0.05]], 1]] as [V3[], number][]) {
    s.horn(back, 0.08, BONE, { skin: TRUNK, seg: 7, steps: 8, ribs: 0.12, tip: 0.6 });
    for (let i = 0; i < n; i++) { const b = curve(back, 0.15 + i * 0.33); s.horn([b, add(b, [0, 0.11, 0]), add(b, [0.03 * (i % 2 ? 1 : -1), 0.2, -0.06])], 0.05, BONE, { skin: TRUNK, seg: 5, steps: 3, flat: 1.6 }); }
  }
  // Rippen wachsen aus dem Brustbein und umgreifen den Kern wie Finger, oben offen; je Seite eine gebrochen
  s.both((sd) => RIBZ.forEach((z, i) => {
    const k = RIBK[i]!, cut = sd < 0 ? i === 2 : i === 1, lean = 0.05 * (i - 1), pts: V3[] = [[0.05, 0.83, z], [0.24 * k, 0.88, z], [0.36 * k, 1.07, z - 0.01], [0.375 * k, 1.3, z - 0.02], [0.28 * k, 1.5, z - 0.02 - lean], [0.13, 1.61 + 0.03 * i, z - 0.01 - lean * 2]];
    s.tube(cut ? pts.slice(0, 5) : pts, (t) => (cut ? 0.064 - 0.035 * t ** 4 : 0.068 * (1 - 0.7 * t ** 2.2)), BONE, { skin: `x_ribL${i}`, seg: 6, steps: cut ? 9 : 11, flat: 0.72, crease: 45 });
  }));
  for (let j = 0; j < 3; j++) { const p: V3[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = t * 6 + j * 2.1; p.push([Math.cos(a) * 0.055, 0.82 + 0.1 * t * t + Math.sin(a) * 0.04, lerp(0.4, -0.52, t)]); } s.tube(p, (t) => 0.034 - 0.008 * t, ROOT, { skin: TRUNK, seg: 5, steps: 12, crease: 50 }); } // Brustbein aus Wurzeln
  // Kern: eine große fahle Glut, von dunklen Wurzelfingern gehalten
  s.ball(CORE, [0.23, 0.26, 0.2], EMBER, { skin: 'x_core', seg: 12, rows: 8, noOcc: true }); s.ball(add(CORE, [0, 0.07, 0]), [0.19, 0.225, 0.165], HEART, { skin: 'x_core', seg: 11, rows: 7, noOcc: true, line: false });
  for (let j = 0; j < 6; j++) { // jede zweite Wurzel greift über den Scheitel
    const a = (j / 6) * 2 * PI + 0.25, x = Math.sin(a), z = Math.cos(a), h = 0.08 * noise3(j * 3.1, 1.7, 4.4), P: V3[] = [[x * 0.05, 0.84, CORE[2] + z * 0.05], [x * 0.22, 1.0, CORE[2] + z * 0.18], [x * 0.262, 1.2 + h, CORE[2] + z * 0.23], [x * 0.2 + 0.05 * z, 1.4 + h, CORE[2] + z * 0.17]]; if (j % 2) P.push([x * 0.06 + 0.07 * z, 1.55, CORE[2] + z * 0.05]);
    s.horn(P, 0.045, ROOT, { skin: 'x_core', seg: 5, steps: 8, taper: 2.2, noOcc: true });
  }
  for (const [x, z, l] of [[0.05, 0.1, 0.24], [-0.06, -0.12, 0.3], [0.03, -0.34, 0.2], [-0.02, 0.3, 0.17]] as const) s.horn([[x, 0.8, z], [x * 1.4, 0.8 - l * 0.5, z + 0.03], [x * 0.6, 0.8 - l, z - 0.03]], 0.024, ROOT, { skin: TRUNK, seg: 4, steps: 4, noOcc: true });
}

/** Blättermantel über Bug und Hals, Moossattel und Borke auf der Kruppe */
function coat(s: Sculpt) {
  const n = s.rig.at('neck'), m = s.rig.at('neck2'), h = s.rig.at('head'), path: V3[] = [[0, 1.3, 0.5], add(n, [0, -0.03, 0]), m, add(h, [0, 0, -0.04])], nk: Skin = ['chest', 'neck', 'neck2', 'head'];
  s.loft([{ p: path[0]!, r: [0.26, 0.28] }, { p: path[1]!, r: [0.23, 0.25] }, { p: path[2]!, r: [0.16, 0.19] }, { p: path[3]!, r: [0.11, 0.125] }], MOSS2, { skin: nk, seg: 10, crease: 55, caps: true, hatch: 0.1 });
  // Bug: Reihen vom unteren Rand zum Widerrist, große Büschel, unten Ocker, oben Moos
  s.both((sd) => { for (const [j, [a, k, fall]] of ([[-0.18, 5, 0.55], [0.24, 5, 0.6], [0.66, 5, 0.6], [1.12, 4, 0.5]] as const).entries()) leaves(s, COAT, k, (q) => along(FORE, Math.max(0.24, lerp(0.86, 0.2, q)), a, -0.27, -fall), { skin: TRUNK, w: 0.17, seed: j * 3 + sd, tone }); });
  leaves(s, COAT, 7, (q) => along(FORE, lerp(0.8, 0.28, q), PI / 2 + (Math.round(q * 7) % 2 ? 0.22 : -0.22), -0.3, 0), { skin: TRUNK, w: 0.2, seed: 5, tone }); // Widerrist
  // Halskragen in vier Lagen, von der Brust zum Genick
  for (let i = 0; i < 4; i++) { const t = 0.36 + i * 0.19, c = curve(path, t), ax = unit(add(curve(path, t + 0.03), curve(path, t - 0.03), -1)), up = cross(ax, [1, 0, 0]), r = lerp(0.245, 0.12, i / 3), len = lerp(0.36, 0.2, i / 3); leaves(s, COAT, 8 - i, (q) => { const a = q * 2 * PI, o = add([Math.cos(a), 0, 0], up, Math.sin(a) * 1.1); return [add(c, o, r), [o[0] * len * 0.3 - ax[0] * len * 0.5, o[1] * len * 0.2 - len * 0.6, o[2] * len * 0.2 - ax[2] * len * 0.5], o]; }, { skin: nk, w: 0.14, seed: i + 20, tone }); }
  shag(s, MOSS, 7, (q) => add(h, [lerp(-0.12, 0.12, q), 0.15 - 0.07 * (2 * q - 1) ** 2, -0.1]), (q) => [(q - 0.5) * 0.1, -0.12, -0.2], () => [0, 0.6, -1], { skin: 'head', seed: 31, puff: 0.04 }); // Schopf
  // Bahnen: Schulterbehang, Mähne, Lende, Bart, Schweif – jeweils mit Blattspitzen
  const pts = (nm: string): V3[] => { const c = s.rig.chains.find((x) => x.name === nm)!; return [...Array.from({ length: c.count }, (_, i) => s.rig.at(nm + i)), c.tip]; };
  const drop = (nm: string, side: V3, w: number, from: V3, out: V3, seed: number, o: { nu?: number; rows?: number } = {}) => {
    const P = pts(nm), c = s.rig.chains.find((x) => x.name === nm)!, L = Math.hypot(...add(P[P.length - 1]!, P[0]!, -1)), y0 = P[0]![1], y1 = P[P.length - 1]![1];
    const sk: Skin = (_x, y) => { const r = Math.min(c.count - 1, Math.max(0, ((y0 - y) / (y0 - y1)) * c.count - 0.5)), a = Math.floor(r), k = r - a; return k > 0 && a + 1 < c.count ? [nm + a, 1 - k, nm + (a + 1), k] : [nm + a, 1]; };
    ribbon(s, nm, COAT, P, side, (v) => w * (0.72 + 0.4 * Math.sin(v * 2.5)) * (1 - 0.5 * v), from, { nu: o.nu ?? 7, nv: 7, wear: 0.34, folds: 1.3, skin: sk }); const N = o.rows ?? 3;
    for (let j = 0; j < N; j++) leaves(s, COAT, 3, (q) => { const v = 0.12 + (j / N) * 0.8, x = (q - 0.5) * 1.75 * w * (1 - 0.35 * v); return [add(add(curve(P, v), unit(side), x), unit(out), 0.035), [0, -L * 0.32, 0], out]; }, { skin: sk, w: w * 0.46, seed: seed + j, tone });
  };
  for (const [S, k] of [['L', 1], ['R', -1]] as const) { drop('drape' + S, [0.05 * k, 0, 1], 0.24, [0, 1, 0.35], [k, 0.25, 0], 40 + k, { nu: 8 }); drop('mane' + S, [0.55 * k, 0, 0.8], 0.17, [0, 1.2, 0.5], [k, 0.2, 0.5], 50 + k); drop('loin' + S, [0, 0, 1], 0.17, [0, 1, -0.6], [k, 0.25, 0], 60 + k, { rows: 2 }); }
  drop('beard', [1, 0, 0], 0.16, [0, 1.2, 0.5], [0, 0.2, 1], 70); drop('tail', [1, 0, 0], 0.13, [0, 1, -0.5], [0, 0.3, -1], 77);
  // Moossattel und Fellränder der Höhle
  for (const [z, len, j] of [[-0.4, 0.24, 0], [-0.56, 0.3, 1], [-0.74, 0.28, 2]] as const) leaves(s, COAT, 6, (q) => along(HIND, z, lerp(0.35, PI - 0.35, q), -len, 0), { skin: TRUNK, w: 0.115, seed: 80 + j, tone });
  s.both(() => { for (const [a, j] of [[-0.05, 0], [0.34, 1]] as const) leaves(s, COAT, 4, (q) => along(HIND, lerp(-0.42, -0.84, q), a, -0.12, -0.75), { skin: () => ['backLU', 0.4, 'hips', 0.6], w: 0.125, seed: 90 + j, tone }); }); // Keulen
  const edge = (R: readonly (readonly number[])[], z: number, dz: number, p: Paint, seed: number, len: number) => shag(s, p, 13, (q) => hull(R, z, -q * 2 * PI, 1.01), (q) => [Math.cos(q * 2 * PI) * 0.03, Math.sin(q * 2 * PI) * 0.03 - len * 0.3, dz * len], (q) => [Math.cos(q * 2 * PI), -Math.sin(q * 2 * PI), 0], { skin: TRUNK, seed, puff: 0.02 });
  edge(FORE, 0.24, -1, MOSS2, 11, 0.13); edge(HIND, -0.42, 1, FUR, 14, 0.12);
}

/** Konsolenpilz: fahle Kappe mit hellem Rand, ragt in Richtung `yaw` heraus */
function fungus(s: Sculpt, p: V3, yaw: number, k: number, sk: Skin, tilt = 0.1) {
  s.at(p, [tilt, yaw, 0], k, () => { const f = (a: number) => 1 + 0.07 * Math.sin(a * 5 + p[2] * 40), rim: Paint = bone('#efe3c4', '#d8c79c'), cap: Paint = leather('#8a7550', '#c4ad7c');
    s.loft([{ p: [0, -0.012, 0.03], r: [0.05, 0.045], f }, { p: [0, -0.002, 0.04], r: [0.104, 0.094], f }, { p: [0, 0.022, 0.038], r: [0.092, 0.082], f }], rim, { skin: sk, seg: 9, flat: true, caps: 'start', noOcc: true });
    s.loft([{ p: [0, 0.016, 0.038], r: [0.088, 0.078], f }, { p: [0, 0.042, 0.028], r: [0.07, 0.06], f }, { p: [0, 0.058, 0.012], r: [0.01, 0.01] }], cap, { skin: sk, seg: 9, flat: true, noOcc: true, caps: 'end' }); });
}

function legs(s: Sculpt) {
  s.both((sd) => { for (const front of [true, false]) {
    const n = front ? 'frontL' : 'backL', a = s.rig.at(n + 'U'), L = front ? SPEC.front : SPEC.back, y = (d: number) => a[1] - d, J1 = L[0], J2 = L[0] + L[1], J3 = J2 + L[2], z = a[2], x = a[0];
    const P: number[][] = front // Tiefe, x-Versatz, z-Versatz, quer, längs
      ? [[-0.05, -0.07, 0.02, 0.08, 0.14], [0.1, -0.01, 0.01, 0.135, 0.22], [0.27, 0.01, 0, 0.125, 0.18], [J1 - 0.04, 0.01, -0.01, 0.098, 0.125], [J1 + 0.07, 0, 0, 0.09, 0.11], [J1 + 0.25, 0, 0, 0.066, 0.078], [J2 - 0.03, 0, 0.006, 0.076, 0.088], [J2 + 0.1, 0, 0, 0.056, 0.064], [J3 - 0.15, 0, 0, 0.06, 0.068], [J3 - 0.05, 0, 0.012, 0.07, 0.076]]
      : [[-0.03, -0.07, 0, 0.09, 0.16], [0.1, -0.01, -0.01, 0.15, 0.25], [0.24, 0, 0, 0.14, 0.21], [J1 - 0.03, 0, 0.012, 0.1, 0.14], [J1 + 0.1, 0, -0.004, 0.078, 0.105], [J1 + 0.24, 0, -0.01, 0.062, 0.08], [J2 - 0.02, 0, -0.01, 0.07, 0.092], [J2 + 0.1, 0, 0, 0.054, 0.064], [J3 - 0.13, 0, 0, 0.058, 0.066], [J3 - 0.05, 0, 0.012, 0.068, 0.074]];
    s.loft(P.map(([d, dx, dz, rx, rz]): Ring => ({ p: [x + dx!, y(d!), z + dz!], r: [rx!, rz!], n: 2.3 })), FUR, { skin: [n + 'U', n + 'M', n + 'F'], seg: 10, crease: 55, flat: true, caps: true, shade: (q, v) => 1.02 - 0.32 * Math.max(0, Math.sin(q * 3 + 1 + v * 2)) ** 2 - 0.12 * v });
    const low: Skin = n + 'F', mid: Skin = n + 'M', knee: Skin = [n + 'U', n + 'M'];
    for (let j = 0; j < 2; j++) { const p: V3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6, q = t * 4.4 + j * 3.1 + (sd > 0 ? 0 : 1), f = 1 + 0.5 * t ** 3; p.push([x + Math.cos(q) * 0.068 * f, y(lerp(J2 + 0.01, J3 - 0.02, t)), z + Math.sin(q) * 0.076 * f]); } s.tube(p, (t) => 0.018 + 0.008 * t, j ? ROOT : BARK2, { skin: low, seg: 5, steps: 8, noOcc: true }); } // Wurzeln um das Röhrbein
    for (let j = 1; j >= 0; j--) s.plate((u, v) => { const q = lerp(-1.6, 1.6, u), t = lerp(J1 - 0.03 + j * 0.15, J1 + 0.2 + j * 0.15, v), r = lerp(0.112, 0.082, (t - J1) / 0.38) * (1 + 0.16 * v); return [x + Math.sin(q) * r * 0.95, y(t) + 0.05 * Math.abs(u - 0.5) * 2 + 0.014 * Math.sin(u * 17), z + 0.002 + Math.cos(q) * r * 1.2]; }, j ? BARK : BARK2, { skin: mid, trimPaint: WOOD, nu: 5, nv: 2, trim: 0.1, from: [x, y(J1 + 0.2), z], thick: 0.018, hatch: 0.1, ridge: (u) => 0.01 * Math.abs(Math.sin(u * 11)) });
    const cuff = (d: number, r: number, len: number, sk: Skin, p: Paint, seed: number, k: number) => shag(s, p, k, (q) => { const g = q * 2 * PI; return [x + Math.cos(g) * r, y(d), z + Math.sin(g) * r * 1.2]; }, (q) => { const g = q * 2 * PI; return [Math.cos(g) * len * 0.32, -len, Math.sin(g) * len * 0.32]; }, (q) => [Math.cos(q * 2 * PI), 0, Math.sin(q * 2 * PI)], { skin: sk, seed, puff: 0.02 });
    cuff(J3 - 0.16, 0.066, 0.12, low, MOSS2, 21, 6); cuff(J1 - 0.12, front ? 0.112 : 0.125, 0.2, knee, MOSS2, 23, 7);
    const f = y(J3); s.both2(() => s.loft([{ p: [x + 0.034, f + 0.12, z + 0.014], r: [0.034, 0.058] }, { p: [x + 0.042, f + 0.06, z + 0.04], r: [0.042, 0.082] }, { p: [x + 0.046, f - 0.002, z + 0.062], r: [0.047, 0.1], n: 2.4 }], HOOF, { skin: low, seg: 8, flat: true, caps: true, crease: 35 }), x);
  } });
  fungus(s, [0.33, 1.27, -0.6], 1.5, 1.6, 'hips', 0.15); fungus(s, [0.32, 1.15, -0.72], 2, 1.2, 'hips'); fungus(s, [0.29, 1.33, -0.46], 1.5, 1.05, 'hips', 0.2);
  // toter Schössling rechts auf der Kruppe
  const tw: V3[] = [[-0.12, 1.3, -0.52], [-0.22, 1.52, -0.62], [-0.2, 1.72, -0.8], [-0.34, 1.9, -0.95]]; s.horn(tw, 0.05, BARK, { skin: 'hips', seg: 6, steps: 8, ribs: 0.05 }); s.horn([curve(tw, 0.42), [-0.34, 1.68, -0.62], [-0.44, 1.84, -0.6]], 0.03, BARK, { skin: 'hips', seg: 5, steps: 5 }); s.horn([curve(tw, 0.62), [-0.1, 1.84, -0.86], [-0.08, 1.98, -0.98]], 0.026, BARK, { skin: 'hips', seg: 5, steps: 5 });
}

/** Verborgene Teile der späteren Phasen: Wurzeldornen, Risse, Nebelmähne */
function wounds(s: Sculpt) {
  const spike = (n: string, b: V3, d: V3, l0: number, r0: number) => { const l = l0 * 1.3, r = r0 * 1.5, u = unit(d), e = add(b, u, l); s.horn([add(b, u, -0.06), add(b, u, l * 0.4), add(add(b, u, l * 0.75), [0, 0.03, -0.05]), add(e, [0, -0.04, -0.14])], r, THORN, { skin: n, seg: 5, steps: 6, taper: 1.5, flat: 0.8, noOcc: true }); };
  for (const [d, l, o] of [[[0.75, 0.75, 0.1], 0.62, [0, 0, 0]], [[0.35, 1, -0.3], 0.5, [-0.06, 0.05, -0.1]], [[1, 0.35, -0.1], 0.46, [0.1, -0.12, 0.06]]] as [V3, number, V3][]) spike('x_thornL', add(THORNS[0]!.at, o), d, l, 0.06);
  for (const [d, l, o] of [[[-0.9, 0.55, 0.15], 0.5, [0, 0, 0]], [[-0.5, 1, -0.1], 0.44, [0.06, 0.08, -0.12]]] as [V3, number, V3][]) spike('x_thornR', add(THORNS[1]!.at, o), d, l, 0.052);
  for (const [d, l, o] of [[[0.7, 0.8, -0.3], 0.5, [0.2, 0.05, 0]], [[-0.1, 1, -0.6], 0.42, [0.08, 0.06, -0.14]], [[-0.85, 0.35, -0.4], 0.4, [-0.14, -0.04, -0.06]]] as [V3, number, V3][]) spike('x_thornB', add(THORNS[2]!.at, o), d, l, 0.05);
  // Risse: gezackte Glutbänder, in Ruhe unter der Haut (Knochen verkleinert)
  const rent = (sk: string, p: V3[], w: number) => s.tube(p, (t) => w * Math.sin(Math.min(1, t * 1.1 + 0.04) * PI) + 0.003, SOUL, { skin: sk, seg: 4, steps: 8, flat: 0.6, noOcc: true });
  const SLIM = 0.75; // Der Leib der Modelldatei ist schmaler als der gezeichnete: Die Risse liegen sonst daneben in der Luft
  s.both((sd) => { rent('x_rent', [hull(FORE, 0.24, 0.9, SLIM * 1.06), hull(FORE, 0.36, 0.55, SLIM * 1.16), hull(FORE, 0.4, 0.2, SLIM * 1.1), hull(FORE, 0.54, -0.1, SLIM * 1.17), hull(FORE, 0.58, -0.45, SLIM * 1.1)], 0.07); rent('x_rentB', [hull(HIND, -0.44, 0.95, SLIM * 1.1), hull(HIND, -0.54, 0.6, SLIM * 1.2), hull(HIND, -0.56, 0.3, SLIM * 1.14), hull(HIND, -0.7, 0.05, SLIM * 1.2)], 0.062 + 0.006 * sd); });
  MISTS.forEach((b, i) => { for (let j = 0; j < (i ? 2 : 1); j++) { const sd = i === 0 ? 0.6 : i % 2 ? 1 : -1, x = sd * (0.12 + 0.07 * j), l = 0.5 + 0.11 * ((i * 2 + j) % 3); vapor(s, [add(b, [sd * 0.02, -0.08, 0.05]), add(b, [x * 0.7, 0.16, -l * 0.15]), add(b, [x * 1.7, 0.26 + 0.05 * j, -l * 0.5]), add(b, [x * 1.2, 0.42, -l * 0.7]), add(b, [x * 1.9, 0.56 + 0.07 * j, -l * 0.95])], 0.085, MIST, `x_mist${i}`, { steps: 9, seg: 5, flat: 0.6, peak: 0.25, line: true }); } });
}

const TURN = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), PARTS = { bloom: THORNS.map((t) => t.n), mist: MISTS.map((_, i) => `x_mist${i}`), ribs: RIBZ.map((_, i) => [[`x_ribL${i}`, 1], [`x_ribR${i}`, -1]] as const) };
/** Verborgenes im Rumpf parken, sonst bleibt ein Tuschepunkt */
function show(c: ExtraCtx, n: string, k: number) { const i = c.rig.id(n); c.S.s[i] = Math.max(0.001, k); if (k < 0.02) c.S.p[i]!.copy(c.S.p[2]!); return i; }
const step = (k: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Aufbrechen beim Phasenwechsel: Teil `i` schießt nacheinander heraus, schwingt über und bleibt */
export const erupt = (t: number, i: number, from = 0.86, gap = 0.2) => { const x = (t - from - i * gap) / 0.16; return x <= 0 ? 0 : x < 1 ? 1.22 * x * (2 - x) : 1 + 0.22 * Math.exp(-(x - 1) * 1.1) * Math.cos((x - 1) * 2.4); };
const CALLS = new Set(['hs_call', 'hs_mistrun', 'intro', 'phase', 'hs_roots']);
function live(c: ExtraCtx) {
  const S = c.S, r = c.rig, turn = c.act === 'phase', act = c.act === 'intro' || turn ? step(c.u, 0.24, 0.34) * (1 - step(c.u, 0.76, 0.95)) : CALLS.has(c.act) ? surge(c.u) : 0, dead = c.clip === 'death' ? Math.min(1, c.u * 1.3) : 0, on = 1 - dead, br = Math.sin(c.t * 1.55), k = phaseEase(S, c.phase, c.dt), p2 = c.phase < 2 ? 0 : turn && c.phase === 2 ? step(c.at, 0.7, 1.3) : 1, p3 = c.phase < 3 ? 0 : turn ? step(c.at, 0.8, 1.5) : 1, fresh = turn && c.phase === 2; void k;
  PARTS.ribs.forEach((pair, i) => { const open = (0.02 + 0.02 * br + p2 * (0.34 + 0.05 * i) + p3 * 0.34 + act * 0.2) * on - dead * 0.12; for (const [n, m] of pair) { const q = r.id(n); S.q[q]!.multiply(TURN.setFromAxisAngle(Z, -m * open)).multiply(TURN.setFromAxisAngle(X, (1 - i) * open * 0.25)); } });
  S.s[r.id('x_core')] = (1 + p2 * 0.1 + p3 * 0.16 + 0.09 * Math.sin(c.t * 2.6) * (0.6 + 0.4 * Math.sin(c.t * 1.3)) + act * 0.22) * (0.25 + 0.75 * on);
  PARTS.bloom.forEach((n, i) => show(c, n, (fresh ? erupt(c.at, i) : p2) * (1 + 0.15 * p3 + 0.12 * act)));
  show(c, 'x_blaze', Math.max(p3, act) * on > 0.6 ? 1 + 0.004 * Math.sin(c.t * 7) : 0); // Glut sitzt nur in voller Größe auf dem Geweih
  for (const n of ['x_rent', 'x_rentB']) S.s[r.id(n)] = lerp(0.8, 1, p3 * on);
  PARTS.mist.forEach((n, i) => { const q = show(c, n, p3 * on * (0.95 + 0.12 * Math.sin(c.t * 2.3 + i))); S.q[q]!.multiply(TURN.setFromAxisAngle(X, 0.16 * Math.sin(c.t * 1.7 + i * 1.3) - c.speed * 0.25)).multiply(TURN.setFromAxisAngle(Z, 0.2 * Math.sin(c.t * 1.3 + i * 2.1))); });
}

const CLIPS: ClipSet = { death: { o: { phased: false, dur: 2.7, fix: true, hold: true, fullBody: true, blend: 0.06 }, k: STAG_DEATH } };
/** Lebenszeichen: tiefes Atmen, Gewicht wandert, das Haupt wittert reihum und schnaubt; Ohrzucken als kurzer Ruck */
function life(c: ExtraCtx) {
  if (c.clip === 'death') return; const p = c.P, t = c.t, q = (c.clip ? 0.25 : 1) * (1 - Math.min(1, c.speed * 1.6)), br = Math.sin(t * 1.55), sway = Math.sin(t * 0.62), slow = Math.sin(t * 0.41), sniff = Math.max(0, Math.sin(t * 0.47 + 1.3)) ** 6, twitch = Math.max(0, Math.sin(t * 1.13)) ** 40;
  p[C.hip + 1]! += 0.022 * br * q; p[C.spine]! -= 0.05 * br * q; p[C.hip]! += 0.055 * sway * q; p[C.hipR + 2]! += 0.05 * sway * q; p[C.hipR + 1]! += 0.05 * slow * q; p[C.chest]! += (0.075 * Math.sin(t * 1.55 - 0.7) + 0.2 * sniff) * q;
  p[C.chest + 1]! += 0.14 * slow * q; p[C.head + 1]! += (0.12 * Math.sin(t * 0.83) + 0.1 * twitch) * q; p[C.head]! += (0.05 * Math.sin(t * 1.55 - 1.2) + 0.12 * sniff + 0.05 * sniff * Math.sin(t * 16)) * q; p[C.head + 2]! += (0.07 * sway + 0.22 * twitch) * q; p[C.jaw]! += (0.12 + 0.12 * br) * q;
  const lift = Math.max(0, Math.sin(t * 0.62 + 0.6)) ** 10 * q; p[C.fR + 1]! += 0.16 * lift; p[C.fR + 2]! += 0.06 * lift; // ein Vorderhuf setzt um
  if (c.phase === 2) { const w = c.clip ? 0 : 1; p[C.hip + 1]! -= 0.07 * w; p[C.chest]! += 0.26 * w; p[C.head]! -= 0.1 * w; p[C.chest + 1]! += 0.26 * Math.sin(t * 1.9) * w; p[C.spine + 1]! -= 0.08 * Math.sin(t * 1.9 - 1) * w; p[C.head + 1]! -= 0.2 * Math.sin(t * 1.9 - 0.8) * w; } // Nebel: tief, der Hals pendelt wie eine Schlange
  else if (c.phase > 2) { const w = c.clip ? 0 : 1, s = (t * 0.55) % 1, j = Math.exp(-s * 9) * Math.min(1, s * 22) * w, v = Math.floor(t * 0.55) % 2 ? 1 : -1; p[C.hip + 1]! -= (0.05 + 0.03 * br) * w; p[C.hipR + 2]! += 0.07 * w; p[C.chest]! += (0.34 + 0.1 * br) * w - 0.5 * j; p[C.head + 2]! += 0.16 * w + 0.5 * v * j; p[C.chest + 1]! += 0.4 * v * j; p[C.jaw]! += 0.35 * w + 0.6 * j; p[C.fR + 1]! += (0.05 + 0.02 * Math.sin(t * 31)) * q; } // Splitter: schont den rechten Lauf, Krämpfe werfen das Haupt herum
  const g = gesture(c, 4.6, 1.5), w = g.u * Math.PI * 2; // abwechselnd: Geweih schütteln, Boden scharren
  if (g.n % 2) { p[C.head + 2]! += 0.34 * Math.sin(w * 3) * g.k; p[C.head + 1]! += 0.22 * Math.sin(w * 3 + 0.7) * g.k; p[C.chest + 1]! += 0.09 * Math.sin(w * 3 - 0.6) * g.k; p[C.head]! += 0.16 * g.k; p[C.chest]! += 0.1 * g.k; }
  else { const h = Math.max(0, Math.sin(w * 2)); p[C.fR + 1]! += 0.42 * h * g.k; p[C.fR + 2]! += 0.34 * Math.cos(w * 2) * g.k; p[C.chest]! += 0.24 * g.k; p[C.head]! += 0.2 * g.k; p[C.hip]! -= 0.05 * g.k; }
  const down = p[C.hipR]! + 1.6 * p[C.spine]! + p[C.chest]! + p[C.head]!; if (down > TUCK) p[C.head]! -= (down - TUCK) * 0.85;
}
/** So weit (rad, von der Kruppe bis zum Haupt zusammen) neigt sich der Schädel: Dann steht das Gesicht senkrecht und das Geweih weist nach vorn. Weiter eingerollt tauchte die Schnauze ins Brustfell */
const TUCK = 0.8;

export function hollowStag(_l: unknown, detail: number): FigureModel {
  const rig = rigStag(), s = new Sculpt(rig, detail); for (const part of [trunk, coat, legs, skull, antlers]) part(s);
  s.keep(() => wounds(s));
  return { key: 'hollow_stag', geometry: s.finish(), rig, style: 'claw', quad: { spec: SPEC, gallop: 1, heavy: 0.8, fold: 0.66 }, stance: { hip: [0, -0.075, 0], chest: [0.02, 0, 0], head: [0.02, 0, 0] }, clips: CLIPS, moves: STAG_MOVES, life, extra: live, tip: [0, 0.4, 0.6], height: 2.5, size: 1.12, bound: 2.8, wind: 1.4, dissolve: '#7fe8cc', decay: [2.1, 1.6] };
}
