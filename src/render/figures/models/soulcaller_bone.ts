/** Knochenwerk des Seelenrufers: Maske, Rippenfächer, Wirbelsäule, Seelenlichter, Rippenkäfig. */
import type { V3 } from '../core/rig';
import { type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { glow } from '../parts/body';
import { HOLLOW, PI, lerp } from './soulcaller_parts';

// ---------------------------------------------------------------- Maske
/** Stationen der Maske von Scheitel bis Kinn: Höhe, halbe Breite, Tiefe der Mitte, Rücksprung der Seiten. */
const MASK: [number, number, number, number][] = [
  [0.17, 0.034, -0.012, 0.03], [0.142, 0.072, 0.03, 0.062], [0.085, 0.094, 0.062, 0.088], [0.035, 0.098, 0.074, 0.092],
  [-0.015, 0.09, 0.066, 0.082], [-0.065, 0.082, 0.07, 0.082], [-0.115, 0.058, 0.064, 0.056], [-0.17, 0.04, 0.052, 0.036], [-0.225, 0.017, 0.034, 0.014],
];
const maskAt = (v: number): [number, number, number, number] => {
  const f = Math.min(MASK.length - 1.001, Math.max(0, v * (MASK.length - 1))), i = Math.floor(f), k = f - i, q = k * k * (3 - 2 * k), a = MASK[i]!, b = MASK[i + 1]!;
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], q), lerp(a[2], b[2], q), lerp(a[3], b[3], q)];
};
export interface MaskOpt { /** Augen und Risse */ eyes: Paint; /** Größe der Augenlichter */ eyeK?: number; /** Bruchkante rechts unten */ broken?: boolean; /** leuchtende Risse */ veins?: Paint; /** gröber unterteilt (Totem) */ coarse?: boolean }
/** Lange Knochenmaske mit tiefen Höhlen und Zahnschlitzen, Blick +Z, Ursprung zwischen den Augen. */
export function boneMask(s: Sculpt, p: V3, k: number, rot: V3, paint: Paint, sk: Skin, o: MaskOpt) {
  s.at(p, rot, k, () => {
    const fn = (u: number, v: number): V3 => {
      const x = u * 2 - 1, cut = o.broken ? 1 - 0.2 * Math.max(0, -x) ** 0.6 * (v > 0.5 ? (v - 0.5) * 2 : 0) : 1, [y, w, z, side] = maskAt(v * cut), brow = 0.016 * Math.exp(-(((y - 0.045) / 0.02) ** 2)) * (1 - x * x);
      const sock = 0.036 * Math.exp(-(((Math.abs(x) - 0.48) / 0.24) ** 2) - ((y - 0.004) / 0.032) ** 2), nose = 0.016 * Math.exp(-((x / 0.16) ** 2)) * (y < 0.03 && y > -0.075 ? 1 : 0.2);
      return [Math.sin(x * 1.45) * w, y, z - side * (1 - Math.cos(x * 1.45)) * 1.25 + brow + nose - sock];
    };
    s.cloth(fn, paint, { skin: sk, nu: o.coarse ? 11 : 13, nv: o.coarse ? 12 : 16, from: [0, 0, -0.1], thick: 0.014, crease: 46, noOcc: true, hatch: PI / 2, shade: (u, v) => { const x = Math.abs(u * 2 - 1), y = maskAt(v)[0]; return 1.32 - 0.7 * Math.exp(-(((x - 0.48) / 0.24) ** 2) - ((y - 0.004) / 0.03) ** 2) - 0.25 * x * x; } });
    for (const x of [1, -1]) {
      s.ball([x * 0.047, 0.003, 0.044], [0.036, 0.031, 0.022], HOLLOW, { skin: sk, seg: 9, rows: 5, noOcc: true });
      const e = o.eyeK ?? 1; s.ball([x * 0.045, 0.0, 0.063], [0.014 * e, 0.013 * e, 0.008 * e], o.eyes, { skin: sk, seg: 6, rows: 3, noOcc: true, line: false });
      s.tube([[x * 0.011, -0.052, 0.082], [x * 0.015, -0.082, 0.077]], (v) => 0.007 * (0.55 + 0.45 * v), HOLLOW, { skin: sk, seg: 5, steps: 2, noOcc: true, line: false });
    }
    // Zahnschlitze, zum Kinn hin kürzer
    for (let i = -2; i <= 2; i++) { const x = i * 0.015, y = -0.108 - Math.abs(i) * 0.002; s.tube([[x, y, 0.071 - Math.abs(i) * 0.005], [x * 0.86, y - 0.05 + Math.abs(i) * 0.011, 0.062 - Math.abs(i) * 0.006]], 0.0036, HOLLOW, { skin: sk, seg: 4, steps: 1, noOcc: true, line: false }); }
    s.crack(fn, [[0.3, 0.36], [0.26, 0.28], [0.34, 0.2], [0.28, 0.1]], 0.006, o.veins ?? HOLLOW, { skin: sk, from: [0, 0, -0.1], lift: 0.004 });
    if (o.veins) s.crack(fn, [[0.72, 0.56], [0.76, 0.64], [0.7, 0.72]], 0.006, o.veins, { skin: sk, from: [0, 0, -0.1], lift: 0.004 });
  });
}

// ---------------------------------------------------------------- Rippenfächer
/** Eine Rippe: Winkel ab oben (Richtung +X), Länge, optional abgebrochen. */
export interface FanRib { a: number; l: number; cut?: number }
/** Fächerstufen links/rechts; rechts stets weniger und mit Bruch. */
export const FAN: { L: FanRib[]; R: FanRib[] }[] = [
  { L: [{ a: 0.62, l: 0.56 }, { a: 1.4, l: 0.54 }], R: [{ a: 0.95, l: 0.44, cut: 0.6 }] },
  { L: [{ a: 0.55, l: 0.64 }, { a: 1.15, l: 0.66 }, { a: 1.78, l: 0.46 }], R: [{ a: 0.7, l: 0.5, cut: 0.62 }, { a: 1.42, l: 0.5 }] },
  { L: [{ a: 0.42, l: 0.72 }, { a: 1.0, l: 0.78 }, { a: 1.62, l: 0.6 }], R: [{ a: 0.6, l: 0.56, cut: 0.6 }, { a: 1.25, l: 0.6 }] },
  { L: [{ a: 0.38, l: 0.78 }, { a: 0.9, l: 0.86 }, { a: 1.42, l: 0.76 }, { a: 1.98, l: 0.52 }], R: [{ a: 0.5, l: 0.66 }, { a: 1.08, l: 0.62, cut: 0.6 }, { a: 1.66, l: 0.54 }] },
  { L: [{ a: 0.34, l: 0.84 }, { a: 0.86, l: 0.94 }, { a: 1.38, l: 0.86 }, { a: 1.94, l: 0.6 }], R: [{ a: 0.46, l: 0.74 }, { a: 1.0, l: 0.74 }, { a: 1.55, l: 0.62, cut: 0.62 }] },
  { L: [{ a: 0.3, l: 0.9 }, { a: 0.8, l: 1.02 }, { a: 1.32, l: 0.96 }, { a: 1.88, l: 0.7 }], R: [{ a: 0.42, l: 0.82 }, { a: 0.96, l: 0.84 }, { a: 1.5, l: 0.72 }, { a: 2.05, l: 0.46, cut: 0.7 }] },
];
/** Zeichnet eine Fächerhälfte (+X) am Knochen `sk`, Ursprung = Ansatz am Rückgrat. Jede Rippe schwingt nach hinten aus und krümmt sich nach vorn oben. */
export function fanHalf(s: Sculpt, ribs: FanRib[], sk: string, bn: Paint, o: { bind?: Paint; /** schmaler Leuchtring */ ring?: Paint; tip?: Paint; r?: number }) {
  ribs.forEach((q, i) => {
    const at = (t: number, bend: number, z: number): V3 => { const a = q.a + bend, l = q.l * t; return [0.015 + Math.sin(a) * l, 0.05 - i * 0.055 + Math.cos(a) * l, z]; }, r = (o.r ?? 0.04) * (0.75 + q.l * 0.4);
    const pts: V3[] = [at(0, 0, 0.03), at(0.22, 0.34, -0.05), at(0.55, 0.26, -0.085), at(0.84, 0.06, -0.03), at(1, -0.16, 0.09)], c = q.cut, line = c ? pts.slice(0, 3).concat([at(c + 0.08, 0.2, -0.075)]) : pts;
    s.horn(line, r, bn, { skin: sk, seg: 6, steps: c ? 6 : 10, flat: 0.72, taper: c ? 3 : 2.1, tip: c ? 0.5 : 0.08, ribs: 0.035, noOcc: true });
    if (o.bind && i % 2 === 0) { const a = at(0.2, 0.33, -0.046), b = at(0.3, 0.33, -0.062); s.tube([a, b], r * 1.18, o.bind, { skin: sk, seg: 6, steps: 1, noOcc: true }); }
    if (o.ring && !c) for (const v of [0.4, 0.46]) s.tube([at(v, 0.31, -0.072), at(v + 0.022, 0.305, -0.075)], r * 1.02, o.ring, { skin: sk, seg: 6, steps: 1, noOcc: true, line: false });
    if (o.tip && !c) s.horn([at(0.86, 0.04, -0.022), at(0.95, -0.08, 0.04), at(1.04, -0.2, 0.12)], r * 0.62, o.tip, { skin: sk, seg: 5, steps: 3, noOcc: true });
  });
}
/** Dornfortsätze den gebeugten Rücken hinab, dazu Knochenschild als Ansatz des Fächers. */
export function spineRidge(s: Sculpt, bn: Paint, n: number, y0: number, z0: number) {
  const sk: Skin = ['chest', 'spine', 'hips'];
  s.loft([{ p: [0, y0 + 0.1, z0 + 0.05], r: [0.02, 0.016] }, { p: [0, y0 + 0.07, z0 + 0.01], r: [0.055, 0.03] }, { p: [0, y0 - 0.02, z0 - 0.01], r: [0.075, 0.036], f: (a) => 1 + 0.14 * Math.cos(a * 2) }, { p: [0, y0 - 0.11, z0 + 0.0], r: [0.045, 0.03] }, { p: [0, y0 - 0.16, z0 + 0.02], r: [0.014, 0.014] }], bn, { skin: 'chest', seg: 9, caps: true, crease: 45 });
  for (let i = 0; i < n; i++) { const y = y0 - 0.16 - i * 0.075, z = z0 - 0.034 + 0.01 * i; s.horn([[0, y + 0.02, z + 0.04], [0, y + 0.012, z - 0.012], [0, y - 0.03, z - 0.05]], 0.036 - i * 0.003, bn, { skin: sk, seg: 5, steps: 3, flat: 1.2 }); }
}

// ---------------------------------------------------------------- Seelenlichter
/** Schwebendes Seelenlicht: runder Kern mit drei nachziehenden Zungen, ohne Tuscherand (reines Licht). Ursprung = Kern. */
export function soulLight(s: Sculpt, sk: string, k: number, c: string, bend: number) {
  const core = glow('#c9fff4', 1), fire = glow(c, 0.9, '#a5fbee'), o = { skin: sk, noOcc: true, line: false };
  s.at(s.rig.at(sk), [0, 0, 0], k, () => {
    s.ball([0, 0, 0], 0.04, core, { ...o, seg: 8, rows: 6 });
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, x = Math.sin(a), z = Math.cos(a), l = [0.21, 0.14, 0.17][i]!; s.horn([[x * 0.026, -0.052, z * 0.026], [x * 0.062, -0.01, z * 0.062], [x * 0.05 + bend * 0.02, l * 0.45, z * 0.05], [x * 0.02 + bend * 0.07, l, z * 0.02]], 0.036, fire, { ...o, seg: 5, steps: 5, taper: 1.5, flat: 0.8 }); }
  });
}
/** Hängender Käfig aus gebogenen Rippen um eine Seelenflamme. Ursprung = Aufhängung, Höhe ≈ 0,3·k. */
export function ribCage(s: Sculpt, p: V3, k: number, bn: Paint, ring: Paint, core: Paint, sk: Skin, n = 5) {
  s.at(p, [0, 0, 0], k, () => {
    const o = { skin: sk, noOcc: true }; s.tube([[0, 0.01, 0], [0, -0.055, 0]], 0.007, ring, { ...o, seg: 4, steps: 1 });
    s.loft([{ p: [0, -0.04, 0], r: 0.012 }, { p: [0, -0.055, 0], r: 0.034 }, { p: [0, -0.075, 0], r: 0.03 }], ring, { ...o, seg: 7, caps: true, flat: true, crease: 25 });
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + 0.3, x = Math.sin(a), z = Math.cos(a), l = i === 1 ? 0.19 : 0.25; s.horn([[x * 0.022, -0.062, z * 0.022], [x * 0.088, -0.11, z * 0.088], [x * 0.085, -0.62 * l - 0.03, z * 0.085], [x * 0.02, -0.06 - l, z * 0.02]], 0.0145, bn, { ...o, seg: 5, steps: 6, taper: 2.6, tip: 0.3 }); }
    s.loft([{ p: [0, -0.255, 0], r: 0.008 }, { p: [0, -0.235, 0], r: 0.036 }, { p: [0, -0.195, 0], r: 0.05 }, { p: [0, -0.15, 0], r: 0.033 }, { p: [0.008, -0.085, 0], r: 0.004 }], core, { ...o, seg: 8, flat: true, crease: 80 });
  });
}
