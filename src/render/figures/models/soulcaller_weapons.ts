/** Fokusse des Seelenrufers: Seelenstab, Kopf-Totem, verfluchtes Buch. Rahmen wie parts/weapons (+Y Schaft, +X nach vorn). */
import type { V3 } from '../core/rig';
import { curve, type Paint, type Sculpt } from '../core/sculpt';
import { bone, glow, leather } from '../parts/body';
import { TIER_GLOW } from '../parts/weapons';
import { HOLLOW, PI, WOOD, feather, lantern, lerp, skullCap, trimMetal } from './soulcaller_parts';

export const soulGlow = (t: number) => (t < 2 ? '#4fd6c6' : TIER_GLOW[t]!);
/** Stab mit gekrümmtem Knochenhaken, daran die Seelenlaterne. Liefert die Höhe der Laterne als Spitze. */
export function soulstaff(s: Sculpt, sk: string, t: number, plume: Paint): number {
  const tr = trimMetal(t), bn = bone(), core = glow(soulGlow(t), 0.75 + t * 0.05), top = 0.62, o = { skin: sk, noOcc: true };
  const shaft: V3[] = [[0.0, -1.0, 0], [0.014, -0.6, 0.006], [-0.008, -0.2, 0], [0.006, 0.2, -0.004], [0, top, 0]];
  s.tube(shaft, (v) => 0.0165 + 0.004 * Math.sin(v * 23) + 0.005 * v, WOOD, { ...o, seg: 6, steps: 16 });
  s.tube([[0, -0.1, 0], [0, 0.1, 0]], (v) => 0.023 + 0.003 * Math.sin(v * 30), leather('#4a382c', '#6a5442'), { ...o, seg: 7, steps: 8 });
  for (const y of [-0.98, -0.13, 0.13, 0.46]) s.loft([{ p: [0, y - 0.016, 0], r: 0.018 }, { p: [0, y - 0.01, 0], r: 0.031 }, { p: [0, y + 0.01, 0], r: 0.031 }, { p: [0, y + 0.016, 0], r: 0.018 }], y > 0.4 ? bn : tr, { ...o, seg: 7, caps: true });
  // Haken: großer Rippenbogen nach vorn, Gegensprosse nach hinten
  const hook: V3[] = [[-0.01, top - 0.04, 0], [-0.1, top + 0.13, 0], [-0.05, top + 0.31, 0], [0.1, top + 0.36, 0], [0.2, top + 0.27, 0]]; s.horn(hook, 0.034, bn, { ...o, seg: 7, steps: 12, tip: 0.22, ribs: 0.04, taper: 1.6 });
  s.horn([[0, top - 0.05, 0], [0.07, top + 0.06, 0.0], [0.115, top + 0.17, 0]], 0.022, bn, { ...o, seg: 5 });
  if (t >= 1) s.horn([curve(hook, 0.32), [-0.17, top + 0.24, 0], [-0.2, top + 0.36, 0]], 0.018, bn, { ...o, seg: 5 }); if (t >= 3) { s.horn([curve(hook, 0.55), [-0.07, top + 0.42, 0], [-0.03, top + 0.52, 0]], 0.018, bn, { ...o, seg: 5 }); s.horn([curve(hook, 0.72), [0.12, top + 0.44, 0], [0.18, top + 0.5, 0]], 0.015, bn, { ...o, seg: 5 }); }
  // Tierschädel an der Gabel, Laterne am Haken
  s.at([0.03, top - 0.04, 0], [0, PI / 2, 0], 0.42, () => skullCap(s, [0, 0, 0], bn, core, { skin: sk, pitch: 0.7, mini: true }));
  s.tube([[0.195, top + 0.275, 0], [0.2, top + 0.235, 0]], 0.005, tr, { ...o, seg: 4, steps: 1 }); lantern(s, [0.2, top + 0.24, 0], tr, core, sk, 1.25 + t * 0.05, { cage: t >= 3 ? 'metal' : 'bone' });
  for (const [z, a, l] of [[0.03, 0.5, 0.2], [-0.03, -0.4, 0.24], [0.0, 0.05, 0.17]] as const) feather(s, [-0.02, top - 0.07, z], a - 0.5, 1.35, l, 0.026, plume, sk);
  if (t >= 5) for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; s.gem([0.2 + Math.cos(a) * 0.12, top + 0.12 + 0.02 * i, Math.sin(a) * 0.12], 0.012, 0.03, core, { ...o, seg: 5 }); }
  return top + 0.12;
}
/** Kurzes geschnitztes Totem: zwei gestapelte Köpfe, Hörner, Federkrone. Gesicht zeigt nach +X. */
export function totem(s: Sculpt, sk: string, t: number, plume: Paint, paintCol: Paint): number {
  const tr = trimMetal(t), bn = bone(), eye = glow(soulGlow(t), 0.8 + t * 0.03), o = { skin: sk, noOcc: true }, dk = leather('#4a3a2c', '#5c4936', { noise: 0.4 });
  s.tube([[0, -0.2, 0], [0, 0.12, 0]], (v) => 0.021 + 0.004 * Math.sin(v * 26), leather('#4a382c', '#6a5442'), { ...o, seg: 7, steps: 8 }); s.gem([0, -0.23, 0], 0.03, 0.045, bn, o);
  s.at([0, 0.13, 0], [0, PI / 2, 0], 1.12, () => {
    const face = (y: number, w: number, h: number, bird: boolean) => {
      s.loft([{ p: [0, y, 0], r: [w * 0.7, w * 0.7], n: 3.4 }, { p: [0, y + h * 0.08, 0], r: [w * 0.95, w * 0.92], n: 3.6 }, { p: [0, y + h * 0.5, 0], r: [w * 0.92, w * 0.84], n: 3.6 }, { p: [0, y + h * 0.62, 0.004], r: [w * 1.12, w * 1.05], n: 3.6 }, { p: [0, y + h * 0.9, 0], r: [w * 1.04, w * 0.96], n: 3.4 }, { p: [0, y + h, 0], r: [w * 0.78, w * 0.76], n: 3 }], bird ? WOOD : dk, { ...o, seg: 14, caps: true, crease: 30, flat: true, hatch: 0.1 });
      for (const x of [1, -1]) { s.at([x * w * 0.46, y + h * 0.5, w * 0.84], [0, 0, x * -0.28], 1, () => { s.ball([0, 0, 0], [w * 0.3, h * 0.13, w * 0.12], HOLLOW, { ...o, seg: 7, rows: 3 }); s.ball([0, 0, w * 0.1], [w * 0.17, h * 0.08, w * 0.06], eye, { ...o, seg: 6, rows: 3, line: false }); });
        s.horn([[x * w * 0.04, y + h * 0.58, w * 1.06], [x * w * 0.6, y + h * 0.7, w * 1.02], [x * w * 1.16, y + h * 0.82, w * 0.55]], w * 0.17, bird ? bn : paintCol, { ...o, seg: 5, steps: 3 }); s.tube([[x * w * 0.8, y + h * 0.36, w * 0.8], [x * w * 0.98, y + h * 0.2, w * 0.4]], w * 0.12, paintCol, { ...o, seg: 5, steps: 2 }); }
      if (bird) s.horn([[0, y + h * 0.5, w * 0.7], [0, y + h * 0.46, w * 1.5], [0, y + h * 0.2, w * 1.72]], w * 0.36, bn, { ...o, seg: 6, steps: 4 });
      else { s.ball([0, y + h * 0.2, w * 0.8], [w * 0.62, h * 0.13, w * 0.2], HOLLOW, { ...o, seg: 8, rows: 3 }); for (let i = 0; i < 5; i++) { const x = (i - 2) * w * 0.23; s.horn([[x, y + h * 0.31, w * 0.96], [x, y + h * 0.15, w * 1.02]], w * 0.12, bn, { ...o, seg: 4, steps: 1 }); } s.horn([[0, y + h * 0.56, w * 0.86], [0, y + h * 0.44, w * 1.2], [0, y + h * 0.36, w * 0.9]], w * 0.2, dk, { ...o, seg: 5, steps: 3, tip: 0.6 }); }
    };
    face(0, 0.078, 0.2, false); s.loft([{ p: [0, 0.195, 0], r: 0.05 }, { p: [0, 0.2, 0], r: 0.082 }, { p: [0, 0.222, 0], r: 0.082 }, { p: [0, 0.226, 0], r: 0.05 }], tr, { ...o, seg: 10, flat: true, crease: 25 }); face(0.222, 0.088, 0.21, true);
    for (const x of [1, -1]) s.horn([[x * 0.07, 0.39, 0], [x * 0.16, 0.41, 0.0], [x * (0.19 + t * 0.006), 0.5 + t * 0.012, 0.03]], 0.025, bn, { ...o, seg: 6, steps: 6, ribs: 0.05 });
    for (let i = 0; i < 5 + Math.min(4, t); i++) { const n = 5 + Math.min(4, t), a = lerp(-1.1, 1.1, i / (n - 1)); feather(s, [Math.sin(a) * 0.05, 0.42, -0.03], PI, -PI / 2 + 0.35, 0.2 - Math.abs(a) * 0.045, 0.024, i % 2 ? plume : paintCol, sk, { roll: a * 0.75 }); }
    for (const [a, l] of [[2.5, 0.17], [PI, 0.21], [-2.5, 0.16]] as const) feather(s, [Math.sin(a) * 0.07, 0.205, Math.cos(a) * 0.075], a, 1.25, l, 0.03, a === PI ? paintCol : plume, sk);
    if (t >= 3) for (const x of [1, -1]) s.gem([x * 0.09, 0.21, 0.02], 0.016, 0.03, eye, o);
  }); return 0.62;
}
/** Aufgeschlagenes Buch: Einband, gewölbte Seitenblöcke, leuchtende Zeilen. Ursprung = Buchrücken, Leser steht bei −Z. */
export function cursedBook(s: Sculpt, sk: string, t: number): void {
  const col = soulGlow(t), tr = trimMetal(t), line = glow(col, 0.95), page = { ...glow('#efe6cc', 0.28), noise: 0.05 }, W = 0.19, HH = 0.15, cover = leather('#5a3f4c', '#3f2c3c'), bn = bone();
  const sheet = (x: number, u: number, v: number, lift: number): V3 => [x * (0.006 + u * W * (1 - lift * 0.35)), 0.012 + 0.05 * Math.sin(Math.min(1, u * 1.15) * PI * 0.92) * (1 + lift) + lift * 0.05 * u, (v - 0.5) * HH * 2 * 0.94];
  for (const x of [1, -1]) {
    s.plate((u, v) => [x * (0.004 + u * (W + 0.018)), -0.012 + 0.02 * u * u, (v - 0.5) * HH * 2.12], cover, { skin: sk, noOcc: true, trimPaint: tr, nu: 3, nv: 3, trim: 0.09, from: [0, 0.4, 0], thick: 0.012, inner: true });
    s.cloth((u, v) => sheet(x, u, v, 0), bone('#d9cfb4', '#b8a985'), { skin: sk, noOcc: true, nu: 5, nv: 3, from: [0, -0.4, 0], thick: 0.02 });
    s.cloth((u, v) => { const p = sheet(x, u * 0.97, 0.03 + v * 0.94, 0); return [p[0], p[1] + 0.008, p[2]]; }, page, { skin: sk, noOcc: true, nu: 6, nv: 3, from: [0, -0.4, 0], thick: 0.006, line: false });
    const m = (u: number) => (x > 0 ? 1 - u : u), f = (u: number, v: number) => sheet(x, m(u), v, 0); // Umlauf so, dass die Zeilen nach oben zeigen
    for (let i = 0; i < 5; i++) { const v = 0.18 + i * 0.16; s.crack(f, [[m(0.16), v], [m(0.5), v + 0.012], [m(i % 2 ? 0.86 : 0.68), v]], 0.01, line, { skin: sk, side: 1, lift: 0.018 }); }
    // lose Seite hebt sich
    s.cloth((u, v) => { const p = sheet(x, u, v, 0.8 + x * 0.35); return [p[0] * 0.8, p[1] + 0.02 * u, p[2] * 0.94]; }, bone('#e2d9c0', '#c4b48f'), { skin: sk, noOcc: true, nu: 5, nv: 2, from: [0, -0.4, 0], thick: 0.004 });
  }
  s.tube([[0, -0.018, -HH * 1.08], [0, -0.018, HH * 1.08]], 0.016, tr, { skin: sk, noOcc: true, seg: 6, steps: 2 }); for (const z of [-0.09, 0, 0.09]) s.horn([[0, -0.03, z], [0.0, -0.055, z]], 0.018, bn, { skin: sk, noOcc: true, seg: 4, steps: 1 });
}
