/** Fokusse des Seelenrufers: Galgenstab mit Rippenkäfig, Ahnenmaske auf Wirbelsäule, verfluchtes Buch. Rahmen wie parts/weapons (+Y Schaft, +X nach vorn). */
import type { V3 } from '../core/rig';
import { curve, type Paint, type Sculpt } from '../core/sculpt';
import { bone, glow, leather } from '../parts/body';
import { boneMask, ribCage } from './soulcaller_bone';
import { HOLLOW, PI, WOOD, trimMetal } from './soulcaller_parts';

/** Leuchten bleibt stets Seelentürkis, höhere Stufen brennen heller. */
export const soulGlow = (t: number) => ['#2fb7a6', '#3ccfbb', '#44e6cf', '#5aeed8', '#78f4e1', '#9df9ea'][t]!;
const ring = (s: Sculpt, y: number, r: number, p: Paint, sk: string) => s.loft([{ p: [0, y - 0.018, 0], r: r * 0.6 }, { p: [0, y - 0.01, 0], r }, { p: [0, y + 0.01, 0], r }, { p: [0, y + 0.018, 0], r: r * 0.6 }], p, { skin: sk, noOcc: true, seg: 7, caps: true });
/** Herabhängende Lumpenstreifen */
const rag = (s: Sculpt, p: V3, l: number, w: number, a: number, paint: Paint, sk: string) => s.at(p, [0, a, 0], 1, () => s.cloth((u, v) => [(u - 0.5) * 2 * w * (1 - v * 0.35) + 0.012 * Math.sin(v * 5), -v * l, 0.02 * Math.sin(v * 4 + u * 3)], paint, { skin: sk, noOcc: true, nu: 3, nv: 4, side: 1, wear: 0.3, thick: 0.006, shade: (u) => 0.8 + 0.4 * u }));

/** Krummer Schaft, oben zum Galgen gebogen; am Haken hängt die Seele im Rippenkäfig. */
export function soulstaff(s: Sculpt, sk: string, t: number, cloth: Paint): number {
  const tr = trimMetal(t), bn = bone('#f2e6c4', '#b8a680'), core = glow(soulGlow(t), 0.85 + t * 0.03, '#b8fff2'), top = 0.5, o = { skin: sk, noOcc: true };
  s.tube([[0.0, -1.0, 0], [0.024, -0.6, 0.008], [-0.014, -0.2, 0], [0.01, 0.2, -0.006], [-0.012, top, 0]], (v) => 0.02 + 0.004 * Math.sin(v * 23) + 0.006 * v, WOOD, { ...o, seg: 6, steps: 16 });
  s.tube([[-0.006, -0.12, 0], [0, 0.12, 0]], (v) => 0.028 + 0.003 * Math.sin(v * 30), leather('#4a4038', '#6a5e50'), { ...o, seg: 7, steps: 8 });
  for (const y of [-0.96, 0.42]) ring(s, y, 0.036, tr, sk);
  // Galgen: ein einziger großer Rippenbogen, Dorn als Gegengewicht
  const R = 0.22 + t * 0.012, hook: V3[] = [[-0.01, top - 0.08, 0], [-0.1, top + 0.13, 0], [-0.05, top + 0.13 + R, 0], [0.13, top + 0.17 + R, 0], [0.13 + R * 0.75, top + 0.06 + R, 0]];
  s.horn(hook, 0.056, bn, { ...o, seg: 7, steps: 12, tip: 0.24, ribs: 0.04, taper: 1.8, flat: 0.8 });
  s.horn([curve(hook, 0.3), [-0.2, top + 0.24, 0], [-0.24, top + 0.4, 0]], 0.026, bn, { ...o, seg: 5 });
  if (t >= 2) s.horn([curve(hook, 0.52), [-0.09, top + 0.32 + R, 0], [-0.04, top + 0.46 + R, 0]], 0.024, bn, { ...o, seg: 5 });
  if (t >= 4) s.horn([curve(hook, 0.74), [0.14, top + 0.3 + R, 0], [0.22, top + 0.4 + R, 0]], 0.02, bn, { ...o, seg: 5 });
  if (t >= 3) for (const v of [0.24, 0.62]) { const q = curve(hook, v); s.tube([[q[0] - 0.012, q[1] - 0.012, 0], [q[0] + 0.012, q[1] + 0.012, 0]], 0.046, tr, { ...o, seg: 7, steps: 1 }); }
  ribCage(s, [hook[4]![0], hook[4]![1] + 0.01, 0], 1.12 + t * 0.05, bn, tr, core, sk, t >= 3 ? 6 : 5);
  rag(s, [-0.02, top - 0.06, 0.03], 0.36, 0.04, 0.6, cloth, sk); rag(s, [-0.03, top - 0.05, -0.02], 0.26, 0.032, 2.4, cloth, sk);
  return top + 0.12;
}
/** Kurzes Totem: Wirbelsäule als Griff, große Ahnenmaske (Blick +X, in den Nacken gelegt, damit die Kamera ins Gesicht sieht), dahinter wenige schwere Hörner. */
export function totem(s: Sculpt, sk: string, t: number, cloth: Paint): number {
  const tr = trimMetal(t), bn = bone('#ded2b2', '#9d8d6e'), old = bone('#b9ab8b', '#7f7052'), eye = glow(soulGlow(t), 0.95), o = { skin: sk, noOcc: true };
  s.tube([[0, -0.24, 0], [0.012, 0, 0], [0, 0.3, 0]], (v) => 0.021 + 0.004 * Math.sin(v * 26), leather('#4a4038', '#6a5e50'), { ...o, seg: 7, steps: 9 });
  for (let i = 0; i < 3; i++) s.horn([[0, 0.14 + i * 0.06, 0], [-0.04, 0.15 + i * 0.06, 0], [-0.075, 0.13 + i * 0.06, 0]], 0.03, old, { ...o, seg: 5, steps: 3 });
  s.gem([0, -0.27, 0], 0.034, 0.05, tr, o); ring(s, 0.12, 0.04, tr, sk);
  s.at([0, 0.4, 0], [-0.92, PI / 2, 0], 1, () => { // Kopfrahmen: +Z = Blick, +Y = Scheitel
    boneMask(s, [0, 0.05, 0.02], 1.3, [0, 0, 0], bn, sk, { eyes: eye, eyeK: 1.75, coarse: true, broken: t < 2, ...(t >= 3 ? { veins: eye } : {}) });
    s.loft([{ p: [0, -0.16, -0.02], r: [0.045, 0.03] }, { p: [0, -0.04, -0.03], r: [0.095, 0.06] }, { p: [0, 0.12, -0.03], r: [0.105, 0.075] }, { p: [0, 0.23, -0.02], r: [0.06, 0.04] }], WOOD, { ...o, seg: 9, caps: true, flat: true });
    // drei bis vier dicke Hörner, eines davon kurz abgebrochen
    const k = 1 + t * 0.05, h = (a: number, l: number, r: number, tip = 0.08) => { const x = Math.sin(a), y = Math.cos(a), b = [0.095 * x, 0.12 + 0.1 * y] as const; s.horn([[b[0] * 0.7, b[1] - 0.02 * y, -0.05], [b[0] + x * l * 0.5, b[1] + y * l * 0.42, -0.1], [b[0] + x * l * 0.8, b[1] + y * l * 0.9 + l * 0.1, -0.06], [b[0] + x * l * 0.72, b[1] + y * l + l * 0.3, 0.01]], r, old, { ...o, seg: 6, steps: 6, ribs: 0.05, taper: 2, tip }); };
    h(-0.75, 0.26 * k, 0.042); h(0.7, 0.31 * k, 0.046); h(1.75, 0.2 * k, 0.034); if (t >= 3) h(-1.75, 0.15 * k, 0.036, 0.45);
  });
  rag(s, [-0.03, 0.27, 0.07], 0.32, 0.04, 0.5, cloth, sk); rag(s, [-0.03, 0.27, -0.07], 0.24, 0.036, 2.7, cloth, sk);
  return 0.66;
}
/** Aufgeschlagenes Buch mit Rippenspangen: gewölbte Seitenblöcke, leuchtende Zeilen. Ursprung = Buchrücken, Leser steht bei −Z. */
export function cursedBook(s: Sculpt, sk: string, t: number): void {
  const tr = trimMetal(t), line = glow(soulGlow(t), 0.95), W = 0.21, HH = 0.165, cover = leather('#3f3a44', '#2c2832'), bn = bone('#f2e6c4', '#b8a680'), o = { skin: sk, noOcc: true }, page: Paint = { ...bone('#e6dcc2', '#cdbf9c'), ao: false };
  const sheet = (x: number, u: number, v: number, lift: number): V3 => [x * (0.006 + u * W * (1 - lift * 0.35)), 0.012 + 0.05 * Math.sin(Math.min(1, u * 1.15) * PI * 0.92) * (1 + lift) + lift * 0.05 * u, (v - 0.5) * HH * 2 * 0.94];
  for (const x of [1, -1]) {
    s.plate((u, v) => [x * (0.004 + u * (W + 0.018)), -0.012 + 0.02 * u * u, (v - 0.5) * HH * 2.12], cover, { ...o, trimPaint: tr, nu: 3, nv: 3, trim: 0.09, from: [0, 0.4, 0], thick: 0.012, inner: true });
    s.cloth((u, v) => sheet(x, u, v, 0), page, { ...o, nu: 6, nv: 3, from: [0, -0.4, 0], thick: 0.022, shade: () => 1.25 });
    const m = (u: number) => (x > 0 ? 1 - u : u), f = (u: number, v: number) => sheet(x, m(u), v, 0); // Umlauf so, dass die Zeilen nach oben zeigen
    if (x > 0) for (let i = 0; i < 4; i++) { const v = 0.2 + i * 0.2; s.crack(f, [[m(0.16), v], [m(0.5), v + 0.012], [m(i % 2 ? 0.86 : 0.66), v]], 0.014, line, { skin: sk, side: 1, lift: 0.01 }); }
    else { const g: [number, number][] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * 5.4; g.push([m(0.5 + 0.27 * Math.sin(a)), 0.5 + 0.27 * Math.cos(a)]); } s.crack(f, g, 0.016, line, { skin: sk, side: 1, lift: 0.01 }); s.crack(f, [[m(0.5), 0.36], [m(0.52), 0.5], [m(0.5), 0.66]], 0.03, HOLLOW, { skin: sk, side: 1, lift: 0.009 }); }
    if (x < 0) s.cloth((u, v) => { const p = sheet(x, u, v, 0.7); return [p[0] * 0.5, p[1] + 0.05 * u, p[2] * 0.92]; }, page, { ...o, nu: 4, nv: 2, from: [0, -0.4, 0], thick: 0.004 }); // lose Seite
    for (const z of [-0.1, 0.03]) s.horn([[0, -0.035, z], [x * 0.13, -0.045, z], [x * (W + 0.03), -0.01, z], [x * (W + 0.02), 0.045, z]], 0.017, bn, { ...o, seg: 5, steps: 6, flat: 0.8 }); // Spangen greifen um den Einband
  }
  s.tube([[0, -0.022, -HH * 1.1], [0, -0.022, HH * 1.1]], 0.02, bn, { ...o, seg: 6, steps: 2 }); if (t >= 3) for (const z of [1, -1]) s.gem([0, -0.02, z * HH * 1.16], 0.018, 0.03, line, o);
}
/** Krummer Knochendolch für die rechte Hand beim Buch */
export function boneWand(s: Sculpt, sk: string, t: number): number {
  const o = { skin: sk, noOcc: true }, bn = bone('#f2e6c4', '#b8a680'); s.tube([[0, -0.1, 0], [0.004, 0.09, 0]], (v) => 0.02 + 0.003 * Math.sin(v * 24), leather('#4a4038', '#6a5e50'), { ...o, seg: 6, steps: 6 });
  s.horn([[0, 0.08, 0], [-0.03, 0.22, 0], [0.0, 0.36, 0], [0.07, 0.47, 0]], 0.03, bn, { ...o, seg: 6, steps: 8, flat: 0.55, taper: 2 }); s.horn([[-0.01, 0.12, 0], [0.07, 0.15, 0], [0.11, 0.22, 0]], 0.018, bn, { ...o, seg: 5 }); s.gem([0, 0.1, 0], 0.03, 0.03, glow(soulGlow(t), 0.9), o); return 0.46;
}
