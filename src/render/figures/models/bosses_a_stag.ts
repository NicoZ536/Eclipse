/** Der Hohle Hirsch: Schädel mit Seelenaugen, Geweih mit Moosfäden und Lichtern, offener Brustkorb aus Rippen und Wurzeln um einen fahlen Kern. */
import * as THREE from 'three';
import type { ExtraCtx, FigureModel } from '../model';
import type { ClipSet } from '../anim/clips';
import type { Key } from '../anim/pose';
import { quadRig, type QuadSpec } from '../anim/quad';
import type { Rig, V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Ring, type Skin } from '../core/sculpt';
import { bone, cloth, glow, leather } from '../parts/body';
import { add, bell, cross, lerp, phaseEase, ribbon, shag, surge, unit } from './bosses_a_kit';

const PI = Math.PI, DEBUG = true;
const SPEC: QuadSpec = { hipH: 1.24, shH: 1.33, len: 1.04, hipW: 0.15, shW: 0.165, front: [0.46, 0.44, 0.39], back: [0.42, 0.39, 0.39], neckAt: [0, 1.34, 0.6], neck: [0, 0.44, 0.24], headOff: [0, -0.03, 0.05], tail: [[0, 1.2, -0.7], [0, 1.12, -0.82], [0, 0.98, -0.88], [0, 0.82, -0.9]], tailOpt: { stiff: 0.1, gravity: 5 } };
const BONE: Paint = bone('#efe9d8', '#c9bfa6'), ANT: Paint = bone('#a39a86', '#f0e8d2', { noise: 0.3 }), DARK: Paint = { c: '#0b0c10', noise: 0, ao: false }, TOOTH: Paint = bone('#fbf5e4');
const FUR: Paint = cloth('#2f3634', '#23282b', { noise: 0.3 }), MOSS: Paint = cloth('#44573a', '#98a56c', { noise: 0.35 }), MOSS2: Paint = cloth('#27352f', '#5d7050', { noise: 0.35 });
const BARK: Paint = leather('#322f2b', '#4b463e', { noise: 0.5 }), WOOD: Paint = leather('#958a75', undefined, { noise: 0.3 }), BARK2: Paint = leather('#47423a', '#625a4d', { noise: 0.5 }), ROOT: Paint = leather('#5a4636', '#3a2f28', { noise: 0.35 });
const SOUL = glow('#9ff2d8', 0.85), SOUL2 = glow('#d9ffe9', 0.95), EYE = glow('#b6ffe4', 1);

const HEAD: V3 = [0, 1.78, 0.84];
/** Hauptstange und Sprossen eines Geweihs, relativ zum Kopfknochen (links); Sprossen: Ansatz auf der Stange, Stützpunkte, Stärke */
const BEAM: V3[] = [[0.055, 0.13, 0.03], [0.17, 0.25, -0.1], [0.37, 0.36, -0.2], [0.54, 0.54, -0.17], [0.6, 0.76, -0.04], [0.54, 0.93, 0.1]];
const TINES: { t: number; d: V3[]; r: number }[] = [
  { t: 0.08, d: [[0.05, 0.06, 0.12], [0.07, 0.17, 0.24], [0.05, 0.31, 0.29]], r: 0.026 }, { t: 0.27, d: [[-0.01, 0.12, 0.09], [-0.05, 0.26, 0.15], [-0.07, 0.42, 0.13]], r: 0.026 }, { t: 0.46, d: [[0.1, 0.05, -0.08], [0.2, 0.15, -0.12], [0.25, 0.3, -0.1]], r: 0.023 },
  { t: 0.58, d: [[-0.04, 0.12, 0.05], [-0.1, 0.27, 0.05], [-0.12, 0.43, 0.0]], r: 0.026 }, { t: 0.72, d: [[0.11, 0.07, 0.0], [0.2, 0.19, 0.02], [0.23, 0.34, 0.07]], r: 0.021 }, { t: 0.84, d: [[-0.07, 0.08, -0.06], [-0.13, 0.18, -0.09], [-0.15, 0.3, -0.07]], r: 0.018 },
];
/** Moosfäden: Ansatz relativ zum Kopf, Länge, mit Licht */
const THREADS: { n: string; p: V3; l: number; w: number }[] = [
  { n: 'mossa', p: [0.36, 0.34, -0.2], l: 0.52, w: 0.07 }, { n: 'mossb', p: [0.555, 0.56, -0.17], l: 0.4, w: 0.055 }, { n: 'mossc', p: [0.7, 0.62, -0.31], l: 0.28, w: 0.04 },
  { n: 'mossd', p: [-0.26, 0.28, -0.17], l: 0.36, w: 0.055 }, { n: 'mosse', p: [-0.53, 0.5, -0.2], l: 0.56, w: 0.07 }, { n: 'mossf', p: [-0.71, 0.76, -0.08], l: 0.3, w: 0.04 },
];
const RIBZ = [0.17, 0.07, -0.03, -0.13, -0.23], RIBK = [0.98, 1.06, 1.04, 0.95, 0.82], SOULS = 6;

function rigStag(): Rig {
  const r = quadRig(SPEC);
  for (const [i, x] of [0.09, 0.13, 0.1].entries()) for (const [S, m] of [['L', 1], ['R', -1]] as const) { // Mähnenbahnen seitlich am Hals
    const y = 1.72 - i * 0.16, z = 0.72 - i * 0.12, len = 0.44 + i * 0.07; r.chain(`mane${S}${i}_`, i < 1 ? 'neck2' : 'neck', [0, 1, 2, 3].map((k): V3 => [m * (x + 0.05 * Math.sin((k / 3) * 2) + i * 0.015), y - (k / 3) * len, z - (k / 3) * 0.04]), { stiff: 0.1, gravity: 5, drag: 3.5, collide: false });
  }
  r.chain('beard', 'neck', [[0, 1.6, 0.86], [0, 1.42, 0.86], [0, 1.24, 0.84], [0, 1.06, 0.8]], { stiff: 0.09, gravity: 6, drag: 3, collide: false });
  for (const t of THREADS) r.chain(t.n, 'head', [0, 1, 2].map((k): V3 => add(HEAD, [t.p[0], t.p[1] - (t.l * k) / 2, t.p[2]])), { stiff: 0.02, gravity: 7, drag: 1.6, collide: false });
  for (let i = 0; i < 5; i++) for (const [S, m] of [['L', 1], ['R', -1]] as const) r.bone(`x_rib${S}${i}`, 'spine', [m * 0.03, 1.3, RIBZ[i]!]);
  r.bone('x_core', 'spine', [0, 1.07, -0.03]); r.bone('x_tineL', 'head', add(HEAD, [0.56, 0.75, 0])); r.bone('x_tineR', 'head', add(HEAD, [-0.56, 0.7, 0]));
  for (let i = 0; i < SOULS; i++) r.bone(`x_soul${i}`, 'head', add(HEAD, [0, 0.5, -0.1])); return r;
}

/** Borkenpanzer: gestaffelte, längs gefurchte Splitterplatten über einem Ellipsoidstück. Reihen von unten nach oben: [Höhenwinkel unten, oben, Anzahl]. */
function bark(s: Sculpt, c: V3, r: V3, az: [number, number], rows: [number, number, number][], sk: Skin, seed: number) {
  rows.forEach(([e0, e1, n], j) => {
    const step = (az[1] - az[0]) / n; for (let i = 0; i < n; i++) {
      const h = (k: number) => noise3(i * 3.7 + seed, j * 5.3, k * 2.9), a = az[0] + (i + 0.5 + (j % 2 ? 0.3 : -0.1)) * step, w = step * (0.62 + 0.2 * h(1)), drop = (h(2) - 0.35) * 0.4, k = 1 + 0.045 * j + 0.05 * (i % 2) + 0.03 * h(3);
      const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, tip = v * (1 - 0.42 * Math.abs(x - 0.5 * (h(4) - 0.5)) ** 1.4), e = lerp(e1, e0 - drop, tip), f = k * (1 + 0.1 * tip * tip), az_ = a + x * w * (1 - 0.35 * v * v) * (1 + 0.25 * Math.max(0, e)); return [c[0] + Math.sin(az_) * Math.cos(e) * r[0] * f, c[1] + Math.sin(e) * r[1] * f, c[2] + Math.cos(az_) * Math.cos(e) * r[2] * f]; };
      s.plate(fn, i % 3 === 1 ? BARK2 : BARK, { skin: sk, trimPaint: WOOD, nu: 3, nv: 2, trim: 0.09, from: c, thick: 0.016, raise: 0.002, hatch: 0.1 + 0.2 * (h(5) - 0.5), crease: 24, ridge: (u) => 0.012 * Math.abs(Math.sin(u * 8 + i)) });
    }
  });
}
/** Kleine Seelenflamme: Tropfen mit gebogener Fahne */
function flame(s: Sculpt, p: V3, k: number, sk: Skin, lean = 1) { s.tube([add(p, [0, -0.05 * k, 0]), add(p, [0.012 * k * lean, 0.03 * k, 0]), add(p, [-0.012 * k * lean, 0.11 * k, -0.02 * k]), add(p, [0.02 * k * lean, 0.2 * k, -0.045 * k])], (t) => 0.036 * k * Math.sin(Math.min(1, t * 1.6 + 0.06) * PI * 0.5) * (1 - t) ** 0.8 * 1.35 + 0.001, SOUL, { skin: sk, seg: 6, steps: 8, noOcc: true }); }
/** Konsolenpilz: Kappe, heller Rand, dunkle Lamellen; ragt in Richtung `yaw` heraus */
function fungus(s: Sculpt, p: V3, yaw: number, k: number, sk: Skin, tilt = 0.1) {
  s.at(p, [tilt, yaw, 0], k, () => {
    const cap: Paint = leather('#9a4f2c', '#d9a066'), rim: Paint = bone('#efe3c4'), f = (a: number) => 1 + 0.07 * Math.sin(a * 5 + p[2] * 40);
    s.loft([{ p: [0, -0.012, 0.03], r: [0.05, 0.045], f }, { p: [0, -0.004, 0.04], r: [0.098, 0.088], f }, { p: [0, 0.014, 0.04], r: [0.104, 0.094], f }, { p: [0, 0.022, 0.038], r: [0.09, 0.08], f }], rim, { skin: sk, seg: 9, flat: true, caps: 'start', noOcc: true });
    s.loft([{ p: [0, 0.016, 0.038], r: [0.086, 0.077], f }, { p: [0, 0.036, 0.03], r: [0.074, 0.064], f }, { p: [0, 0.052, 0.018], r: [0.042, 0.036] }, { p: [0, 0.056, 0.01], r: [0.008, 0.008] }], cap, { skin: sk, seg: 9, flat: true, noOcc: true, caps: 'end' });
  });
}

function skull(s: Sculpt) {
  const h = s.rig.at('head'), sk = 'head', K = 1.22;
  s.at(add(h, [0, 0.02, 0]), [0.42, 0, 0], K, () => {
    const R = (z: number, y: number, w: number, up: number, dn: number, f?: (a: number) => number): Ring => ({ p: [0, y, z], r: [w, dn], back: up, n: 2.3, ...(f ? { f } : {}) });
    // Hirn- und Gesichtsschädel; oben (sin < 0) eine flache Rinne, seitlich eingezogene Wangen
    const dish = (k: number) => (a: number) => 1 - k * bell(Math.sin(a), 0.25, 0.4) * Math.abs(Math.cos(a));
    s.loft([R(-0.12, 0.01, 0.045, 0.035, 0.04), R(-0.08, 0.02, 0.08, 0.06, 0.065), R(-0.01, 0.03, 0.09, 0.08, 0.07), R(0.06, 0.03, 0.094, 0.082, 0.07), R(0.12, 0.022, 0.084, 0.07, 0.066, dish(0.12)), R(0.19, 0.01, 0.062, 0.056, 0.06, dish(0.2)), R(0.28, 0, 0.046, 0.044, 0.05, dish(0.2)), R(0.37, -0.006, 0.04, 0.03, 0.04), R(0.43, -0.012, 0.034, 0.018, 0.03), R(0.455, -0.016, 0.016, 0.008, 0.016)],
      BONE, { skin: sk, seg: 14, caps: true, crease: 48, shade: (a, v) => 1.05 - 0.35 * bell(Math.sin(a), 0.5, 0.45) - 0.3 * bell(v, 0.62, 0.05) * Math.max(0, Math.sin(a)) });
    // Nasenbeine als eigene Platte, dahinter die Stirnplatte mit Naht
    s.plate((u, v) => { const x = (u - 0.5) * 2, z = lerp(0.17, 0.335 - 0.03 * Math.abs(x), v), w = lerp(0.034, 0.02, v); return [x * w, lerp(0.072, 0.037, v) - x * x * 0.012, z]; }, BONE, { skin: sk, nu: 4, nv: 3, trim: 0.14, from: [0, 0, 0.25], thick: 0.006, raise: 0.003, trimPaint: bone('#f2ead2'), ridge: (u) => -0.006 * bell(u, 0.5, 0.08) });
    s.plate((u, v) => { const x = (u - 0.5) * 2, z = lerp(-0.07, 0.15, v); return [x * lerp(0.05, 0.062, Math.sin(v * PI)), lerp(0.09, 0.086, v) + 0.026 * Math.sin(v * PI) - x * x * 0.024, z]; }, BONE, { skin: sk, nu: 5, nv: 4, trim: 0.1, from: [0, 0, 0.04], thick: 0.007, raise: 0.003, trimPaint: bone('#f2ead2'), ridge: (u, v) => -0.007 * bell(u, 0.5 + 0.06 * Math.sin(v * 14), 0.07) });
    s.loft([R(0.335, 0.026, 0.012, 0.01, 0.01), R(0.365, 0.02, 0.024, 0.014, 0.012), R(0.41, 0.004, 0.02, 0.011, 0.012), R(0.43, -0.004, 0.006, 0.006, 0.006)], DARK, { skin: sk, seg: 8, caps: true, noOcc: true, line: false }); // Nasenöffnung
    s.both(() => {
      const e: V3 = [0.082, 0.04, 0.1]; // Augenhöhle: dunkel, Knochenring, Seelenlicht mit Fahne
      s.ball(e, [0.03, 0.038, 0.044], DARK, { skin: sk, seg: 9, rows: 6, noOcc: true });
      const ring: V3[] = []; for (let i = 0; i <= 9; i++) { const a = (i / 9) * 2 * PI; ring.push([e[0] + 0.018 - 0.01 * Math.abs(Math.sin(a)), e[1] + 0.04 * Math.sin(a), e[2] + 0.047 * Math.cos(a)]); }
      s.tube(ring, 0.0125, BONE, { skin: sk, seg: 6, steps: 12, caps: false, noOcc: true });
      s.ball([e[0] + 0.024, e[1], e[2] + 0.002], [0.016, 0.022, 0.025], EYE, { skin: sk, seg: 8, rows: 5, noOcc: true });
      s.horn([[e[0] + 0.03, e[1] + 0.005, e[2] - 0.005], [e[0] + 0.055, e[1] + 0.04, e[2] - 0.055], [e[0] + 0.05, e[1] + 0.1, e[2] - 0.12]], 0.013, EYE, { skin: sk, seg: 5, noOcc: true, flat: 0.6 });
      s.tube([[0.07, -0.022, 0.2], [0.098, -0.012, 0.13], [0.106, -0.006, 0.05], [0.088, 0.0, -0.03]], (t) => 0.013 + 0.005 * Math.sin(t * PI), BONE, { skin: sk, seg: 6, steps: 7, flat: 1.5 }); // Jochbogen
      s.tube([[0.03, 0.1, 0.02], [0.05, 0.13, 0.005], [0.062, 0.152, -0.01]], (t) => 0.03 - 0.004 * t, BONE, { skin: sk, seg: 8, steps: 3 }); // Rosenstock
      for (let i = 0; i < 5; i++) { const z = 0.13 + i * 0.032; s.horn([[0.05 - i * 0.003, -0.04, z], [0.052 - i * 0.003, -0.062, z + 0.002], [0.049 - i * 0.003, -0.08, z + 0.004]], 0.0125, TOOTH, { skin: sk, seg: 4, steps: 2, noOcc: true, taper: 3, tip: 0.5 }); }
      s.horn([[0.026, -0.03, 0.4], [0.032, -0.06, 0.42], [0.028, -0.095, 0.41]], 0.012, TOOTH, { skin: sk, seg: 5, steps: 3, noOcc: true });
      // zerfetztes Ohr
      s.cloth((u, v) => { const w = 0.045 * Math.sin(Math.min(1, v * 1.1 + 0.12) * PI); return [0.085 + v * 0.17, 0.045 + v * 0.03 + (u - 0.5) * w * 1.4 - 0.02 * v * v, -0.06 - v * 0.09 - 0.03 * (1 - (2 * u - 1) ** 2) * (1 - v)]; }, FUR, { skin: sk, nu: 4, nv: 5, side: -1, thick: 0.01, wear: 0.12 });
      // Unterkiefer
      s.tube([[0.074, -0.01, -0.01], [0.07, -0.085, 0.02], [0.05, -0.1, 0.13], [0.03, -0.088, 0.27], [0.018, -0.08, 0.38]], (t) => 0.021 - 0.011 * t, BONE, { skin: 'jaw', seg: 6, steps: 9, flat: 0.7 });
      for (let i = 0; i < 4; i++) s.horn([[0.048 - i * 0.005, -0.092 + i * 0.002, 0.14 + i * 0.035], [0.049 - i * 0.005, -0.074, 0.142 + i * 0.035], [0.047 - i * 0.005, -0.06, 0.144 + i * 0.035]], 0.011, TOOTH, { skin: 'jaw', seg: 4, steps: 2, noOcc: true });
    });
    s.ball([0, -0.078, 0.385], [0.024, 0.014, 0.025], BONE, { skin: 'jaw', seg: 7, rows: 4 });
    s.tube([[0.02, 0.118, -0.01], [0.034, 0.104, 0.05], [0.022, 0.092, 0.085], [0.04, 0.08, 0.13]], (t) => 0.0045 * (1 - 0.6 * t), DARK, { skin: sk, seg: 4, steps: 6, noOcc: true, line: false }); // Sprung in der Stirn
  });
}
function antlers(s: Sculpt) {
  s.both((sd) => {
    const h = s.rig.at('head'), sk = 'head', k = sd > 0 ? 1 : 0.95, B = BEAM.map((p) => add(h, [p[0], p[1] * k, p[2] * (sd > 0 ? 1 : 1.12)]));
    s.tube(B, (t) => (0.036 - 0.026 * t) * (1 + 0.1 * Math.sin(t * 60)), ANT, { skin: sk, seg: 8, steps: 20, crease: 28 });
    s.loft([{ p: add(B[0]!, [-0.012, -0.012, 0.01]), r: 0.036 }, { p: B[0]!, r: 0.052, f: (a) => 1 + 0.12 * Math.sin(a * 7) }, { p: add(B[0]!, [0.012, 0.012, -0.01]), r: 0.05, f: (a) => 1 + 0.12 * Math.sin(a * 7) }, { p: add(B[0]!, [0.022, 0.022, -0.02]), r: 0.034 }], BONE, { skin: sk, seg: 12, crease: 30 }); // Rose
    TINES.forEach((t, i) => {
      const a = curve(B, t.t), stub = sd < 0 && i === 3, pts: V3[] = [a, ...t.d.map((d) => add(a, d, sd < 0 ? 0.92 + 0.12 * Math.sin(i * 2.3) : 1))];
      if (stub) { s.horn([a, add(a, t.d[0]!, 0.7), add(a, t.d[1]!, 0.62)], t.r, ANT, { skin: sk, seg: 6, steps: 4, tip: 0.6 }); return; } // abgebrochene Sprosse
      s.horn(pts, t.r, ANT, { skin: sk, seg: 6, steps: 8, taper: 1.5, ribs: 0.04 });
      if (i === 1 || i === 3) { const b = curve(pts, 0.55); s.horn([b, add(b, [0.05, 0.05, 0.03]), add(b, [0.075, 0.14, 0.05])], t.r * 0.55, ANT, { skin: sk, seg: 5, steps: 4 }); }
    });
    // Mooskissen auf den Stangen
    for (const [t, l] of [[0.3, 0.1], [0.5, 0.14], [0.68, 0.09]] as const) shag(s, MOSS, 4, (q) => add(curve(B, t + (q - 0.5) * 0.17), [0, 0.022, 0]), () => [0.0, -l, 0], () => [sd * 0.2, 0.1, 1], { skin: sk, seed: t * 20 + sd, puff: 0.035 });
    for (const i of [2, 4]) { const T = TINES[i]!, a = curve(B, T.t); flame(s, add(a, T.d[2]!, sd < 0 ? 0.92 + 0.12 * Math.sin(i * 2.3) : 1), 0.8, 'x_tineL', sd); }
    flame(s, B[5]!, 1.1, 'x_tineL', -sd);
  });
  for (const t of THREADS) { // Moosfäden mit Seelenlicht
    const r = s.rig, c = r.chains.find((x) => x.name === t.n)!, p: V3[] = [r.at(t.n + '0'), r.at(t.n + '1'), c.tip], end = add(c.tip, [0, -0.01, 0]);
    const sk: Skin = (_x, y) => { const k = Math.min(1, Math.max(0, ((p[0]![1] - y) / t.l) * 2 - 0.5)); return [t.n + '0', 1 - k, t.n + '1', k]; };
    s.tube(p, 0.006, MOSS2, { skin: sk, seg: 4, steps: 4, caps: false, noOcc: true });
    for (let i = 2; i >= 0; i--) { const v = i * 0.27, c0 = curve(p, v), w = t.w * (0.75 - i * 0.17), l = t.l * (0.5 - i * 0.07); shag(s, i % 2 ? MOSS2 : MOSS, 3, (q) => add(c0, [Math.cos(q * 2 * PI) * w * 0.35, 0, Math.sin(q * 2 * PI) * w * 0.35]), () => [0, -l, 0], (q) => [Math.cos(q * 2 * PI), 0, Math.sin(q * 2 * PI)], { skin: sk, seed: i * 3 + t.l * 20, puff: w * 0.7, short: 0.6 }); }
    s.gem(end, 0.024, 0.036, SOUL2, { skin: t.n + '1', noOcc: true, seg: 6 });
    s.horn([add(end, [0, 0.03, 0]), add(end, [0.03, 0.0, 0]), add(end, [0.0, -0.05, 0])], 0.006, ROOT, { skin: t.n + '1', seg: 4, noOcc: true }); s.horn([add(end, [0, 0.03, 0]), add(end, [-0.03, 0.0, 0]), add(end, [0.0, -0.05, 0])], 0.006, ROOT, { skin: t.n + '1', seg: 4, noOcc: true });
  }
}

function trunk(s: Sculpt) {
  const R = (z: number, y: number, w: number, up: number, dn: number): Ring => ({ p: [0, y, z], r: [w, dn], back: up, n: 2.2 }), sk = ['hips', 'spine', 'chest'];
  // Muskelstränge: tiefe Furchen quer zum Lauf
  const mus = (a: number, v: number) => 1 - 0.3 * Math.max(0, Math.sin(a * 3 + v * 7)) ** 3 - 0.18 * Math.max(0, Math.sin(a));
  s.loft([R(0.2, 1.14, 0.12, 0.17, 0.17), R(0.26, 1.12, 0.185, 0.21, 0.23), R(0.44, 1.1, 0.215, 0.25, 0.27), R(0.6, 1.12, 0.175, 0.22, 0.24), R(0.7, 1.17, 0.1, 0.14, 0.15)], FUR, { skin: sk, seg: 14, caps: 'end', crease: 55, shade: mus });
  s.loft([R(-0.74, 1.13, 0.07, 0.08, 0.1), R(-0.66, 1.1, 0.155, 0.15, 0.17), R(-0.5, 1.09, 0.195, 0.17, 0.19), R(-0.34, 1.11, 0.16, 0.16, 0.14), R(-0.28, 1.13, 0.11, 0.14, 0.1)], FUR, { skin: sk, seg: 14, caps: 'start', crease: 55, shade: mus });
  // dunkle Stirnseiten der Höhle
  s.ball([0, 1.12, 0.21], [0.13, 0.17, 0.05], DARK, { skin: sk, seg: 10, rows: 5, noOcc: true, line: false }); s.ball([0, 1.13, -0.285], [0.11, 0.12, 0.04], DARK, { skin: sk, seg: 10, rows: 5, noOcc: true, line: false });
  // Rückgrat mit Dornfortsätzen
  s.tube([[0, 1.27, -0.42], [0, 1.29, -0.2], [0, 1.315, 0.02], [0, 1.34, 0.3]], (t) => 0.034 + 0.008 * Math.sin(t * 44), BONE, { skin: sk, seg: 7, steps: 18, crease: 30 });
  for (let i = 0; i < 11; i++) { const z = -0.62 + i * 0.105, y = 1.27 + 0.075 * ((z + 0.6) / 1.1) + (z > 0.25 ? 0.02 : 0), l = 0.075 + 0.05 * bell(z, 0.35, 0.25); s.horn([[0, y, z + 0.02], [0, y + l * 0.6, z], [0.008 * (i % 2 ? 1 : -1), y + l, z - 0.05]], 0.024, BONE, { skin: sk, seg: 5, steps: 3, flat: 1.6 }); }
  // Rippen: jede am eigenen Knochen, öffnen sich mit der Phase
  s.both((sd) => {
    for (let i = 0; i < 5; i++) {
      const k = RIBK[i]!, z = RIBZ[i]!, broken = sd < 0 ? i === 1 : i === 3, pts: V3[] = [[0.02, 1.305, z], [0.13 * k, 1.31, z - 0.01], [0.228 * k, 1.2, z - 0.025], [0.245 * k, 1.04, z - 0.03], [0.17 * k, 0.89, z], [0.05, 0.85 + 0.02 * i, z + 0.03]], cut = broken ? pts.slice(0, 4) : pts;
      s.tube(cut, (t) => (broken ? 0.021 - 0.012 * t * t : 0.019 + 0.006 * Math.sin(t * PI) - 0.008 * t), BONE, { skin: `x_ribL${i}`, seg: 6, steps: broken ? 7 : 10, flat: 1.45, crease: 45 });
      s.tube(cut.map((p) => [p[0] * 0.9, lerp(1.08, p[1], 0.9), p[2]] as V3).slice(1, -1), (t) => 0.01 * Math.sin(Math.max(0.05, t) * PI) + 0.002, SOUL, { skin: `x_ribL${i}`, seg: 4, steps: 6, noOcc: true }); // Widerschein innen
    }
  });
  // Brustbein aus verflochtenen Wurzeln
  for (let j = 0; j < 3; j++) { const p: V3[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = t * 7 + j * 2.1; p.push([Math.cos(a) * 0.034, 0.845 + 0.1 * t * t + Math.sin(a) * 0.026, lerp(0.42, -0.42, t)]); } s.tube(p, (t) => 0.022 - 0.006 * t, ROOT, { skin: sk, seg: 5, steps: 13, crease: 50 }); }
  // Kern in Wurzelkorb
  const c = s.rig.at('x_core');
  s.gem(c, 0.1, 0.15, SOUL2, { skin: 'x_core', seg: 7, noOcc: true }); s.gem(add(c, [0.085, 0.03, 0.05]), 0.05, 0.11, SOUL, { skin: 'x_core', seg: 6, rot: [0.4, 0, -0.55], noOcc: true }); s.gem(add(c, [-0.085, 0.03, -0.05]), 0.05, 0.11, SOUL, { skin: 'x_core', seg: 6, rot: [-0.4, 0, 0.55], noOcc: true });
  for (let j = 0; j < 5; j++) { const a = (j / 5) * 2 * PI + 0.3, x = Math.sin(a), z = Math.cos(a); s.tube([[x * 0.02, 1.29, -0.03 + z * 0.06], [x * 0.11, 1.2, -0.03 + z * 0.12], [x * 0.125, 1.06, -0.03 + z * 0.135], [x * 0.05, 0.94, -0.03 + z * 0.08], [x * 0.02, 0.87, -0.03 + z * 0.04]], (t) => 0.009 + 0.006 * Math.abs(t - 0.5) * 2, ROOT, { skin: 'spine', seg: 5, steps: 8, noOcc: true }); }
}
/** Moos und Fell in Kränzen um Hals, Bug und Lenden */
function pelt(s: Sculpt) {
  const n = s.rig.at('neck'), m = s.rig.at('neck2'), h = s.rig.at('head'), path: V3[] = [[0, 1.16, 0.44], add(n, [0, -0.02, -0.02]), m, add(h, [0, -0.03, -0.06])];
  s.loft([{ p: path[0]!, r: [0.13, 0.17] }, { p: path[1]!, r: [0.13, 0.17] }, { p: path[2]!, r: [0.09, 0.115] }, { p: path[3]!, r: [0.068, 0.08] }], MOSS2, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 10, crease: 55, caps: true, hatch: 0.1 });
  const sk: Skin = ['chest', 'neck', 'neck2'];
  for (let i = 0; i < 6; i++) { // vom Bug zum Genick, untere Lagen zuerst
    const t = 0.24 + i * 0.152, c = curve(path, t), ax = unit(add(curve(path, t + 0.03), curve(path, t - 0.03), -1)), side: V3 = [1, 0, 0], up = cross(ax, side), r = lerp(0.175, 0.078, (i / 5) ** 0.8), len = lerp(0.3, 0.15, i / 5);
    const ring = (q: number): V3 => { const a = q * 2 * PI; return add([Math.cos(a) * 1.0, 0, 0], up, Math.sin(a) * 1.3); };
    shag(s, i % 2 ? MOSS2 : MOSS, 13 - i, (q) => add(c, ring(q), r), (q) => { const o = ring(q); return [o[0] * len * 0.45 - ax[0] * len * 0.6, o[1] * len * 0.2 - len * 0.62, o[2] * len * 0.25 - ax[2] * len * 0.55]; }, ring, { skin: sk, seed: i + 2, puff: 0.03 });
  }
  shag(s, MOSS2, 7, (q) => add(h, [lerp(-0.085, 0.085, q), 0.1 - 0.06 * (2 * q - 1) ** 2, -0.1 - 0.02 * Math.sin(q * PI)]), (q) => [(q - 0.5) * 0.08, -0.12, -0.11], () => [0, 0.5, -1], { skin: 'head', seed: 31, puff: 0.03 }); // Schopf am Hinterhaupt
  // Bahnen an Ketten
  for (const S of ['L', 'R'] as const) for (let i = 2; i >= 0; i--) { const nm = `mane${S}${i}_`, c = s.rig.chains.find((x) => x.name === nm)!, p = [0, 1, 2].map((k) => s.rig.at(nm + k)).concat([c.tip]) as V3[]; ribbon(s, nm, i % 2 ? MOSS : MOSS2, p, [S === 'L' ? 0.25 : -0.25, 0, 1], (v) => (0.09 + i * 0.012) * (0.45 + 0.9 * Math.sin(v * 2.6)) * (1 - 0.6 * v), [0, p[1]![1], p[1]![2]], { nu: 5, nv: 7, wear: 0.24, folds: 1.3 }); }
  const bc = s.rig.chains.find((x) => x.name === 'beard')!, bp = [0, 1, 2].map((k) => s.rig.at('beard' + k)).concat([bc.tip]) as V3[]; ribbon(s, 'beard', MOSS, bp, [1, 0, 0], (v) => 0.11 * (0.5 + 0.8 * Math.sin(v * 2.6)) * (1 - 0.65 * v), [0, 1.3, 0.5], { nu: 6, nv: 8, wear: 0.22, folds: 1.4 });
  // Fellkanten an der Höhle, Lende, Kruppe
  const edge = (z: number, y: number, w: number, hh: number, dz: number, p: Paint, seed: number, len: number) => shag(s, p, 13, (q) => { const a = q * 2 * PI; return [Math.cos(a) * w, y - Math.sin(a) * hh, z]; }, (q) => { const a = q * 2 * PI; return [Math.cos(a) * 0.02, -Math.sin(a) * 0.02 - len * 0.3, dz * len]; }, (q) => { const a = q * 2 * PI; return [Math.cos(a), -Math.sin(a), 0]; }, { skin: ['hips', 'spine', 'chest'], seed, puff: 0.02 });
  edge(0.27, 1.12, 0.19, 0.222, -1, MOSS2, 11, 0.15); edge(-0.36, 1.11, 0.168, 0.155, 1, MOSS2, 14, 0.12); edge(-0.5, 1.09, 0.2, 0.182, 1, FUR, 17, 0.14);
  const tc = s.rig.chains.find((x) => x.name === 'tail')!, tp = [0, 1, 2].map((k) => s.rig.at('tail' + k)).concat([tc.tip]) as V3[]; ribbon(s, 'tail', MOSS, tp, [1, 0, 0], (v) => 0.055 + 0.05 * Math.sin(v * PI) - 0.04 * v, [0, 1, -0.5], { nu: 5, nv: 7, wear: 0.24, folds: 1.3 });
}

function legs(s: Sculpt) {
  s.both((sd) => { for (const front of [true, false]) {
    const n = front ? 'frontL' : 'backL', a = s.rig.at(n + 'U'), L = front ? SPEC.front : SPEC.back, y = (d: number) => a[1] - d, J1 = L[0], J2 = L[0] + L[1], J3 = J2 + L[2], z = a[2], x = a[0];
    const P: [number, number, number, number, number][] = front // Tiefe, x-Versatz, z-Versatz, quer, längs
      ? [[-0.05, -0.05, 0.02, 0.05, 0.1], [0.08, -0.01, 0.01, 0.08, 0.15], [0.24, 0, 0.0, 0.078, 0.125], [J1 - 0.05, 0, -0.012, 0.056, 0.08], [J1 + 0.05, 0, -0.006, 0.05, 0.066], [J1 + 0.24, 0, 0, 0.033, 0.042], [J2 - 0.04, 0, 0.006, 0.042, 0.05], [J2 + 0.03, 0, 0.004, 0.036, 0.042], [J2 + 0.12, 0, 0, 0.025, 0.032], [J3 - 0.12, 0, 0, 0.025, 0.031], [J3 - 0.075, 0, -0.004, 0.036, 0.043], [J3 - 0.03, 0, 0.012, 0.031, 0.036]]
      : [[-0.03, -0.05, 0.0, 0.05, 0.1], [0.08, -0.008, -0.01, 0.092, 0.175], [0.22, 0, 0, 0.09, 0.155], [J1 - 0.05, 0, 0.012, 0.064, 0.1], [J1 + 0.08, 0, -0.004, 0.048, 0.07], [J1 + 0.24, 0, -0.01, 0.031, 0.045], [J2 - 0.03, 0, -0.012, 0.036, 0.055], [J2 + 0.05, 0, -0.002, 0.031, 0.042], [J2 + 0.14, 0, 0, 0.025, 0.032], [J3 - 0.12, 0, 0, 0.025, 0.031], [J3 - 0.075, 0, -0.004, 0.036, 0.043], [J3 - 0.03, 0, 0.012, 0.031, 0.036]];
    s.loft(P.map(([d, dx, dz, rx, rz]): Ring => ({ p: [x + dx, y(d), z + dz], r: [rx, rz], n: 2.2 })), FUR, { skin: [n + 'U', n + 'M', n + 'F'], seg: 10, crease: 55, flat: true, caps: true, shade: (q, v) => 1.02 - 0.32 * Math.max(0, Math.sin(q * 3 + 1 + v * 2)) ** 2 - 0.12 * v });
    const low: Skin = n + 'F', mid: Skin = n + 'M';
    // Wurzelgeflecht um Unterarm und Röhrbein
    for (let j = 0; j < 2; j++) { const p: V3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6, q = t * 5 + j * 3.1 + (sd > 0 ? 0 : 1); p.push([x + Math.cos(q) * lerp(0.034, 0.028, t), y(lerp(J2 + 0.02, J3 - 0.09, t)), z + Math.sin(q) * lerp(0.042, 0.034, t)]); } s.tube(p, 0.0095, j ? ROOT : WOOD, { skin: low, seg: 5, steps: 9, noOcc: true }); }
    // Borkenschiene vorn am Unterschenkel, zwei Lagen
    for (let j = 1; j >= 0; j--) s.plate((u, v) => { const q = lerp(-1.5, 1.5, u), t = lerp(J1 + 0.05 + j * 0.13, J1 + 0.23 + j * 0.13, v), r = lerp(0.068, 0.05, (t - J1) / 0.38) * (1 + 0.14 * v); return [x + Math.sin(q) * r * 0.95, y(t) + 0.03 * Math.abs(u - 0.5) * 2 + 0.012 * Math.sin(u * 17), z + 0.002 + Math.cos(q) * r * 1.2]; }, BARK, { skin: mid, trimPaint: WOOD, nu: 5, nv: 2, trim: 0.1, from: [x, y(J1 + 0.2), z], thick: 0.01, hatch: 0.1, ridge: (u) => 0.007 * Math.abs(Math.sin(u * 11)) });
    // Zotteln über Gelenk und Huf
    const cuff = (d: number, r: number, len: number, sk: Skin, p: Paint, seed: number, k: number) => shag(s, p, k, (q) => { const g = q * 2 * PI; return [x + Math.cos(g) * r, y(d), z + Math.sin(g) * r * 1.2]; }, (q) => { const g = q * 2 * PI; return [Math.cos(g) * len * 0.32, -len, Math.sin(g) * len * 0.32]; }, (q) => [Math.cos(q * 2 * PI), 0, Math.sin(q * 2 * PI)], { skin: sk, seed, puff: 0.012 });
    cuff(J3 - 0.12, 0.033, 0.07, low, MOSS2, 21, 6); cuff(J1 - 0.09, front ? 0.066 : 0.078, 0.15, [n + 'U', n + 'M'], FUR, 23, 8);
    const f = y(J3); s.both2(() => s.loft([{ p: [x + 0.019, f + 0.085, z + 0.012], r: [0.018, 0.034] }, { p: [x + 0.022, f + 0.045, z + 0.026], r: [0.022, 0.046] }, { p: [x + 0.023, f - 0.002, z + 0.042], r: [0.024, 0.058], n: 2.4 }], leather('#1f1d1f', '#3a3532'), { skin: low, seg: 8, flat: true, caps: true, crease: 35 }), x);
  } });
}
/** Borkenpanzer, Pilze, Zweige; links schwerer als rechts */
function growth(s: Sculpt) {
  const fl: Skin = () => ['frontLU', 0.45, 'chest', 0.55], bl: Skin = () => ['backLU', 0.5, 'hips', 0.5];
  s.both((sd) => {
    const L = sd > 0;
    bark(s, [0.075, 1.1, 0.43], [L ? 0.19 : 0.175, 0.26, L ? 0.22 : 0.2], [0.25, 2.85], L ? [[-0.75, 0.0, 4], [-0.2, 0.62, 4], [0.38, 1.35, 4]] : [[-0.6, 0.1, 3], [0.0, 1.2, 4]], fl, 3 + sd);
    bark(s, [0.07, 1.06, -0.52], [0.175, 0.23, 0.2], [0.3, 3.0], L ? [[-0.6, 0.15, 3], [0.0, 1.2, 4]] : [[-0.65, 0.05, 4], [-0.1, 0.65, 4], [0.4, 1.3, 3]], bl, 12 + sd);
  });
  // Pilzkonsolen: Gruppe an der linken Schulter, einzelne an Kruppe und rechts
  const cl: Skin = 'chest', hp: Skin = 'hips';
  fungus(s, [0.235, 1.3, 0.42], 1.4, 1.15, cl, 0.12); fungus(s, [0.255, 1.21, 0.32], 1.9, 0.85, cl); fungus(s, [0.19, 1.37, 0.32], 1.7, 0.7, cl, 0.2); fungus(s, [-0.17, 1.3, -0.5], -1.5, 1.05, hp, 0.15); fungus(s, [-0.19, 1.22, -0.6], -2, 0.75, hp); fungus(s, [0.15, 1.27, -0.6], 1.9, 0.7, hp, 0.15); fungus(s, [-0.2, 1.3, 0.36], -1.6, 0.7, cl, 0.1);
  // toter Zweig aus der linken Schulter
  const tw: V3[] = [[0.13, 1.36, 0.36], [0.2, 1.5, 0.28], [0.25, 1.62, 0.14], [0.35, 1.72, 0.02]]; s.horn(tw, 0.026, ROOT, { skin: cl, seg: 6, steps: 8, ribs: 0.05 });
  s.horn([curve(tw, 0.4), [0.17, 1.62, 0.2], [0.13, 1.72, 0.12]], 0.014, ROOT, { skin: cl, seg: 5, steps: 5 }); s.horn([curve(tw, 0.65), [0.33, 1.63, 0.16], [0.42, 1.66, 0.17]], 0.012, ROOT, { skin: cl, seg: 5, steps: 5 });
}

const RIB_L = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), W = new THREE.Vector3();
function live(c: ExtraCtx) {
  const S = c.S, r = c.rig, k = phaseEase(S, c.phase, c.dt), act = c.clip === 'roar' || c.clip === 'castUp' || c.clip === 'summon' || c.clip === 'channel' || c.clip === 'cast' ? surge(c.u) : 0, dead = c.clip === 'death' ? Math.min(1, c.u * 1.6) : 0, br = Math.sin(c.t * 1.9);
  for (let i = 0; i < 5; i++) { const open = (0.02 + 0.03 * br + k * (0.42 - Math.abs(i - 2) * 0.05) + act * 0.3) * (1 - dead) - dead * 0.12; for (const [n, m] of RIBS[i]!) { const q = r.id(n); S.q[q]!.multiply(RIB_L.setFromAxisAngle(Z, m * open)); } }
  const live_ = 1 - dead; let i = r.id('x_core'); S.s[i] = (1 + k * 0.35 + 0.06 * Math.sin(c.t * 3.2) + act * 0.35) * (0.15 + 0.85 * live_);
  const tip = Math.max(0.001, (Math.min(1, k * 1.4) * (0.9 + 0.12 * Math.sin(c.t * 7)) + act * 0.3) * live_); for (const n of TIPS) { i = r.id(n); S.s[i] = tip; if (tip < 0.02) S.p[i]!.copy(S.p[2]!); } // Verborgenes im Rumpf parken, sonst bleibt ein Tuschepunkt
  for (let j = 0; j < SOULS; j++) { // Seelenlichter kreisen durchs Geweih
    i = r.id(SOUL_N[j]!); const on = j < 3 ? 1 : Math.min(1, Math.max(0, k * 6 - (j - 3) * 1.4)), a = c.t * (0.5 + 0.08 * j) * (1 + k * 0.5) + (j * 2 * PI) / SOULS, rad = 0.42 + 0.14 * Math.sin(j * 2.4 + c.t * 0.7) + act * 0.2;
    W.set(Math.cos(a) * rad * 1.25, 0.1 + 0.22 * Math.sin(j * 1.7 + c.t * 0.9), Math.sin(a) * rad * 0.8); S.p[i]!.add(W); S.s[i] = Math.max(0.001, on * (0.9 + 0.15 * Math.sin(c.t * 4 + j)) * live_); if (S.s[i]! < 0.02) S.p[i]!.copy(S.p[2]!);
  }
}
const TIPS = ['x_tineL', 'x_tineR'], RIBS = [0, 1, 2, 3, 4].map((i) => [[`x_ribL${i}`, 1], [`x_ribR${i}`, -1]] as const), SOUL_N = Array.from({ length: SOULS }, (_, i) => `x_soul${i}`);

/** Brüllen: hoch aufgerichtet, Geweih in den Nacken, ein Vorderlauf scharrt */
const roar: Key[] = [
  { u: 0.6, hip: [0, -0.17, -0.06], hipR: [0.08, 0, 0], chest: [0.42, 0, 0], head: [0.4, 0, 0], jaw: 0.1, fR: [0, 0, 0.1] },
  { u: 1.1, hip: [0, -0.03, 0.0], hipR: [-0.14, 0, 0], spine: [-0.06, 0, 0], chest: [-0.3, 0, 0], head: [-0.3, 0, 0], jaw: 1.2, fR: [-0.02, 0.16, 0.2], fL: [0.04, 0, 0.06] },
  { u: 1.95, hip: [0, -0.03, 0.0], hipR: [-0.12, 0, 0], spine: [-0.06, 0, 0], chest: [-0.26, 0.1, 0], head: [-0.26, 0.1, 0.05], jaw: 1.2, fR: [-0.02, 0.02, 0.26], fL: [0.04, 0, 0.06] },
];
/** Tod: bricht in die Knie, sinkt auf die Seite, das Geweih stützt sich in den Boden */
const death: Key[] = [
  { u: 0.1, hip: [0, 0, -0.08], hipR: [-0.12, 0, 0.08], chest: [-0.45, 0.2, 0], head: [-0.35, 0, 0], jaw: 1.2, root: [0, 0, 0, 0, 0] },
  { u: 0.42, hip: [0, -0.42, 0], hipR: [0.2, 0, 0.1], chest: [0.3, -0.1, 0], head: [0.25, 0, 0], jaw: 0.5, fR: [-0.14, 0, 0.2], fL: [0.14, 0, 0.28], dR: [-0.08, 0, 0.2], dL: [0.08, 0, 0.26], root: [0, 0, 0.12, 0, 0] },
  { u: 0.7, hip: [0, -0.66, 0], hipR: [0.06, 0, 0.05], chest: [0.35, 0.35, 0.1], head: [0.3, 0.2, 0.15], jaw: 0.3, fR: [-0.2, 0.08, 0.3], fL: [0.2, 0.08, 0.36], dR: [-0.14, 0.05, 0.3], dL: [0.14, 0.05, 0.36], root: [0.05, 0, 0.42, 0, 0] },
  { u: 1, hip: [0, -0.68, 0], hipR: [0.04, 0, 0.05], spine: [0.05, 0.1, 0], chest: [0.62, 0.45, -0.25], head: [0.4, 0.3, -0.3], jaw: 0.8, fR: [-0.2, 0.08, 0.32], fL: [0.22, 0.1, 0.4], dR: [-0.14, 0.05, 0.32], dL: [0.16, 0.05, 0.38], root: [0.08, 0, 0.5, -0.02, 0] },
];
const CLIPS: ClipSet = { death: { o: { phased: false, dur: 1.4, hold: true, fullBody: true, blend: 0.06 }, k: death }, roar: { k: roar }, shout: { k: roar }, summon: { k: roar } };

export function hollowStag(_l: unknown, detail: number): FigureModel {
  const rig = rigStag(), s = new Sculpt(rig, detail); for (const f of [trunk, pelt, legs, growth, skull, antlers]) { const n = s.triangles; f(s); if (DEBUG) console.log(f.name, s.triangles - n); }
  for (let i = 0; i < SOULS; i++) { const p = rig.at(`x_soul${i}`), sk = `x_soul${i}`, k = 0.85 + 0.3 * (i % 2); flame(s, p, 0.85 * k, sk, i % 2 ? 1 : -1); }
  return { key: 'hollow_stag', geometry: s.finish(), rig, style: 'claw', quad: { spec: SPEC, gallop: 1, heavy: 0.5 }, stance: { hip: [0, -0.095, 0], chest: [0.04, 0, 0], head: [0.06, 0, 0] }, clips: CLIPS, extra: live, tip: [0, 0.3, 0.4], height: 2.5, bound: 2.4, wind: 1.4, dissolve: '#7fe8cc' };
}
