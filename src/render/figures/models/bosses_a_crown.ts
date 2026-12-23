/** Kopf des Hohlen Hirsches: heller Schädel, breite Schaufelkrone, Moosvorhänge, Glutadern der dritten Phase. */
import type { V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Ring, type Skin } from '../core/sculpt';
import { bone, cloth, glow, leather } from '../parts/body';
import { add, bell, leaves, lerp, ribbon, shag, slab, vapor, type Station } from './bosses_a_kit';

const PI = Math.PI, SKULL = 1.85;
export const BONE: Paint = bone('#fff6de', '#d8c8a2', { raw: true }), DARK: Paint = { c: '#17131f', noise: 0, ao: false }, TOOTH: Paint = bone('#f0e7cf');
export const FUR: Paint = cloth('#8a6248', '#553c38', { noise: 0.3, stipple: true, raw: true }), MOSS: Paint = cloth('#55673a', '#8d8d4a', { noise: 0.3, stipple: true }), MOSS2: Paint = cloth('#3f6146', '#7f8f48', { noise: 0.25, stipple: true, raw: true }), GOLD: Paint = cloth('#8a7a3c', '#c79f54', { noise: 0.25 });
const ANT: Paint = bone('#a08660', '#f2e4be', { noise: 0.2, raw: true }), PALM: Paint = bone('#b0946a', '#e2d0a2', { noise: 0.2, raw: true }), BEAD: Paint = leather('#c9b98f');
/** Blätterkleid: ein ruhiger Verlauf von Moos (Rücken) nach Ocker (Brust, Säume) */
export const COAT: Paint = cloth('#67805a', '#cfa254', { noise: 0.1, stipple: true, raw: true });
export const SOUL = glow('#58b89e', 0.6), EYE = glow('#c4ffe8', 1), BLAZE = glow('#52c4a8', 0.72, '#a6f2dc');

export function skull(s: Sculpt) {
  const h = s.rig.at('head'), sk = 'head', K = SKULL;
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
      s.ball([e[0] + 0.022, e[1], e[2] + 0.002], [0.014, 0.018, 0.021], EYE, { skin: sk, seg: 8, rows: 5, noOcc: true });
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
/** Linke Stange relativ zum Kopfknochen: runder Stiel, der sich zur breiten Schaufel weitet. */
const BEAM: Station[] = [
  { p: [0.08, 0.17, 0.06], side: [0, 0, 1], w: 0.062, t: 0.062 }, { p: [0.2, 0.3, -0.03], side: [0, 0, 1], w: 0.056, t: 0.055 }, { p: [0.4, 0.38, -0.11], side: [-0.1, 0, 1], w: 0.068, t: 0.05 }, { p: [0.6, 0.47, -0.13], side: [-0.2, 0.05, 1], w: 0.12, t: 0.045 },
  { p: [0.8, 0.62, -0.09], side: [-0.3, 0.1, 1], w: 0.19, t: 0.038 }, { p: [0.97, 0.84, -0.01], side: [-0.35, 0.05, 1], w: 0.165, t: 0.032 }, { p: [1.05, 1.06, 0.07], side: [-0.35, 0, 1], w: 0.09, t: 0.026 },
];
/** Sprossen: Lage auf der Stange, Versatz quer (−1 hinten … 1 vorn), Verlauf ab Ansatz, Stärke */
const TINES: { t: number; x: number; d: V3[]; r: number }[] = [
  { t: 0.1, x: 0.4, d: [[0.05, 0.05, 0.18], [0.06, 0.15, 0.36], [0.02, 0.33, 0.46]], r: 0.042 }, { t: 0.33, x: 0.5, d: [[0.02, 0.1, 0.14], [0.03, 0.25, 0.24], [0, 0.42, 0.26]], r: 0.036 },
  { t: 0.56, x: 0.7, d: [[0.03, 0.07, 0.17], [0.04, 0.2, 0.3], [0.0, 0.38, 0.36]], r: 0.042 }, { t: 0.72, x: 0.8, d: [[0.05, 0.1, 0.16], [0.08, 0.25, 0.25], [0.05, 0.44, 0.26]], r: 0.042 }, { t: 0.88, x: 0.7, d: [[0.03, 0.13, 0.12], [0.02, 0.28, 0.17], [-0.05, 0.44, 0.16]], r: 0.036 },
  { t: 0.58, x: -0.7, d: [[0.09, 0.03, -0.16], [0.18, 0.12, -0.27], [0.24, 0.28, -0.3]], r: 0.038 }, { t: 0.78, x: -0.75, d: [[0.13, 0.08, -0.11], [0.24, 0.21, -0.17], [0.28, 0.4, -0.17]], r: 0.04 }, { t: 0.98, x: -0.2, d: [[0.03, 0.12, 0.0], [0.03, 0.26, 0.02], [-0.05, 0.42, 0.04]], r: 0.036 },
];
const along = (B: Station[], t: number, x: number): V3 => { const p = curve(B.map((q) => q.p), t), i = Math.min(B.length - 2, Math.floor(t * (B.length - 1))), k = t * (B.length - 1) - i, a = B[i]!, b = B[i + 1]!, w = lerp(a.w, b.w, k), l = Math.hypot(...a.side); return add(p, a.side, (x * w) / l); };
/** Vorhänge aus Moos: Kette, Ansatz relativ zum Kopf, Länge, Breite. Rechts hängt der lange an der gebrochenen Schaufel. */
export const CURTAINS: { n: string; p: V3; l: number; w: number }[] = [{ n: 'mossa', p: [0.56, 0.44, -0.2], l: 0.36, w: 0.1 }, { n: 'mossb', p: [-0.8, 0.55, -0.16], l: 0.42, w: 0.13 }, { n: 'mossc', p: [0.98, 0.76, -0.1], l: 0.3, w: 0.08 }];

export function antlers(s: Sculpt) {
  const h = s.rig.at('head'), sk = 'head';
  s.both((sd) => {
    const L = sd > 0, B0 = BEAM.map((q, i): Station => ({ ...q, p: add(h, L ? q.p : [q.p[0] * 0.97, q.p[1] * 0.95, q.p[2] - 0.02 * i]) }));
    // rechts ist die Schaufel weggebrochen: letzte Station fehlt, Splitter an der Bruchkante
    const B = L ? B0 : [...B0.slice(0, 5), { ...B0[5]!, w: 0.13 }];
    slab(s, B, PALM, { skin: sk, seg: 10, crease: 38, shade: (a, v) => 1.02 + 0.16 * Math.sin(Math.cos(a) * 9) * Math.min(1, v * 2) });
    s.loft([{ p: add(B[0]!.p, [-0.03, -0.035, 0]), r: 0.05 }, { p: add(B[0]!.p, [-0.008, -0.01, 0]), r: 0.088, f: (a) => 1 + 0.12 * Math.sin(a * 6) }, { p: add(B[0]!.p, [0.018, 0.02, -0.01]), r: 0.084, f: (a) => 1 + 0.12 * Math.sin(a * 6) }, { p: add(B[0]!.p, [0.04, 0.045, -0.02]), r: 0.055 }], BONE, { skin: sk, seg: 12, crease: 30 }); // Rose
    const end = L ? 1 : 0.84;
    TINES.forEach((q, i) => {
      if (q.t > end) return; const a = along(B0, q.t, q.x), k = L ? 1 : 0.88 + 0.2 * Math.sin(i * 2.3), pts: V3[] = [add(a, q.d[0]!, -0.25), a, ...q.d.map((d) => add(a, d, k))], cut = !L && i === 2;
      s.horn(cut ? pts.slice(0, 4) : pts, q.r * 1.45, ANT, { skin: sk, seg: 6, steps: 7, taper: 1.8, flat: 0.8, ...(cut ? { tip: 0.55 } : {}) });
      if (i > 1) { const c = along(B0, Math.max(0.36, q.t - 0.3), q.x * 0.35), m = along(B0, q.t - 0.1, q.x * 0.62); s.tube([add(c, [-0.005, 0.02, 0]), add(m, [-0.012, 0.018, 0]), add(a, q.d[0]!, 0.25)], (t) => 0.02 + 0.014 * t, ANT, { skin: sk, seg: 5, steps: 4, caps: false, noOcc: true }); } // Rippen der Schaufel laufen in die Sprossen aus
      if (cut) return; // Glut der dritten Phase: schmale, dunkle Hülle mit Tuscherand um die Sprossenspitze, damit das Herz am hellsten bleibt
      const g = [0.36, 0.55, 0.78, 1].map((t, j) => add(curve(pts, t), [-0.004, 0.008, 0.008], 1.4 - j * 0.4)); vapor(s, g.slice(1), q.r * 1.15, BLAZE, 'x_blaze', { steps: 6, flat: 0.9, peak: 0.4, line: true });
    });
    if (!L) for (const x of [-0.75, -0.2, 0.45]) { const b = along(B, 1, x); s.horn([add(b, [-0.05, -0.06, 0]), add(b, [0.02, 0.03, 0]), add(b, [0.05, 0.11 + 0.05 * x, 0.02 * x])], 0.04, ANT, { skin: sk, seg: 4, steps: 3, flat: 0.5 }); }
    // Glutadern über der Schaufel
    for (const [x0, x1] of [[0.1, 0.6], [-0.1, -0.5]] as const) { const pts = [0.08, 0.3, 0.55, 0.78, 0.95].filter((t) => t <= end + 0.1).map((t) => add(along(B0, Math.min(end, t), lerp(0, x0 + x1, t)), [-0.018, 0.034, 0])); vapor(s, pts, 0.034, BLAZE, 'x_blaze', { seg: 4, steps: 9, flat: 1, line: true }); }
    // Moospolster, wo die Stange in die Schaufel übergeht
    for (const [t, l, r] of [[0.42, 0.13, 0.1], [0.62, 0.16, 0.16]] as const) shag(s, t > 0.5 ? MOSS2 : MOSS, 4, (q) => add(along(B0, t + (q - 0.5) * 0.22, -0.2), [0, 0.045, 0]), () => [0.02, -l * 0.4, -r], () => [0, 1, 0.2], { skin: sk, seed: t * 20 + sd, puff: 0.03, back: true });
  });
  for (const c of CURTAINS) {
    const def = s.rig.chains.find((x) => x.name === c.n)!, pts: V3[] = [s.rig.at(c.n + '0'), s.rig.at(c.n + '1'), def.tip], sk: Skin = (_x, y) => { const k = Math.min(1, Math.max(0, ((pts[0]![1] - y) / c.l) * 2 - 0.5)); return [c.n + '0', 1 - k, c.n + '1', k]; };
    ribbon(s, c.n, COAT, pts, [0.4, 0, 1], (v) => c.w * (0.75 + 0.4 * Math.sin(v * 2.4)) * (1 - 0.6 * v), [0, pts[1]![1], pts[1]![2]], { nu: 6, nv: 6, wear: 0.4, folds: 1.5, skin: sk });
    for (let j = 0; j < 3; j++) leaves(s, COAT, 3, (q) => { const v = 0.05 + j * 0.25, x = (q - 0.5) * 1.7 * c.w; return [add(curve(pts, v), [0.4 * x + Math.sign(c.p[0]) * 0.03, 0, x]), [0, -c.l * 0.3, 0], [Math.sign(c.p[0]), 0.2, q - 0.5]]; }, { skin: sk, w: c.w * 0.42, seed: j + c.l * 9, v: 0.1 + j * 0.28, spread: 0.5 });
    s.gem(add(def.tip, [0, -0.02, 0]), 0.026, 0.045, BEAD, { skin: c.n + '1', noOcc: true, seg: 5 });
  }
}
