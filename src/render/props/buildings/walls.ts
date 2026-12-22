import type { Kit } from '../kit';
import { beam, post, standard, type Emblem, type Pal } from './parts';
import { clad, plane } from './surface';

/** Hof aus unregelmäßigen Bodenplatten; je Stufe vollständiger */
export function yard(k: Kit, pal: Pal, v: number, hx: number, hz: number, hole = [0.42, 0.2, 0, 0][v]!) {
  const n = k.r.int(1, 99), miss = (u: number, w: number) => (Math.abs(u) > hx * 0.8 && Math.abs(w - hz) > hz * 0.72) || (hole > 0 && Math.abs(Math.sin(u * 12.9 + w * 78.2 + n) * 43758.5) % 1 < hole);
  clad(k, plane([0, -0.02, hz], [1, 0, 0], [0, 0, -1]), v > 2 ? pal.trim : pal.stoneB, { u: [-hx, hx], v: [0, hz * 2], rows: v > 2 ? 5 : 4, len: 1.05, depth: v > 2 ? 0.12 : 0.08, bevel: 0.07, jitter: v ? 0.025 : 0.05, hole: miss });
}
/** Fachwerkwand entlang x: Steinsockel, Ständer, Riegel, Streben, Bretter/Putz mit Lücken bei Verfall */
export function frameWall(k: Kit, pal: Pal, v: number, x0: number, x1: number, z: number, h: number, base = 0.4) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.95)), W = (x1 - x0) / n, d = 0.16, th = 0.1;
  clad(k, plane([x0, 0, z + d / 2], [1, 0, 0], [0, 1, 0]), pal.stoneB, { u: [0, x1 - x0], v: [0, base], rows: 1, len: 0.6, thick: d, depth: 0.05 });
  for (let i = 0; i <= n; i++) post(k, x0 + i * W, z, base, v || i % 2 === 0 ? h : h * 0.6, 0.18, pal.wood, v ? 0 : k.rnd(-0.06, 0.06));
  beam(k, [x0 - 0.15, h, z], [x1 + 0.15, h - (v ? 0 : 0.18), z], 0.2, 0.2, pal.wood); if (v) beam(k, [x0, h * 0.62, z], [x1, h * 0.62, z], 0.12, 0.13, pal.wood);
  for (let i = 0; i < n; i++) {
    const a = x0 + i * W + 0.09, b = a + W - 0.18; if (v >= 2) { k.block(b - a, h - base, th, (a + b) / 2, base, z, { ...pal.canvas, c: '#ddd0b0', lo: '#9c8e70' }, { bevel: 0 }); beam(k, [a, base + 0.05, z], [b, h * 0.6, z], 0.1, 0.17, pal.woodD); }
    else for (let q = 0; q < 3; q++) { if (!v && k.r.chance(0.5)) continue; const t = (b - a) / 3, hh = (h - base) * (v ? k.rnd(0.93, 1) : k.rnd(0.35, 0.95)); k.block(t - 0.02, hh, 0.06, a + t * (q + 0.5), base, z + k.rnd(-0.02, 0.02), pal.plank, { bevel: 0, rz: k.rnd(-0.03, 0.03) }); }
  }
}
/** freistehende Standarten: [x, z, Drehung] */
export function bannerRow(k: Kit, at: [number, number, number][], h: number, c: string, sign: Emblem | null, pal: Pal, torn = false) { for (const [x, z, ry] of at) standard(k, x, z, h, ry, c, sign, pal, { torn }); }
