/** Rastert kolorierte Motive ohne Browser und misst, wie verschieden zwei davon in einer kleinen Zelle aussehen. */
import type { P2 } from '../src/data/items/looks/solids';
import { INK } from '../src/ui/icons/engraving';
import type { Patch } from '../src/ui/icons/ware';

/** Kantenlänge der Zelle in Bildpunkten */
export const CELL = 60;
export interface Raster { rgb: Uint8Array; on: Uint8Array }
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
function fill(r: Raster, l: readonly P2[], hole: readonly P2[] | undefined, c: string, more: readonly (readonly P2[])[] = []) {
  const [R, G, B] = rgb(c), k = CELL / 96, rings = hole ? [l, hole, ...more] : [l];
  for (let y = 0; y < CELL; y++) {
    const v = (y + 0.5) / k, cut: number[] = []; for (const ring of rings) for (let i = 0; i < ring.length; i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!; if (p[1] <= v !== q[1] <= v) cut.push((p[0] + ((v - p[1]) / (q[1] - p[1])) * (q[0] - p[0])) * k); } cut.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cut.length; i += 2) for (let x = Math.max(0, Math.ceil(cut[i]! - 0.5)); x < CELL && x + 0.5 < cut[i + 1]!; x++) { const o = y * CELL + x; r.on[o] = 1; r.rgb[o * 3] = R; r.rgb[o * 3 + 1] = G; r.rgb[o * 3 + 2] = B; }
  }
}
export function raster(l: readonly Patch[]): Raster { const r = { rgb: new Uint8Array(CELL * CELL * 3), on: new Uint8Array(CELL * CELL) }; for (const p of l) { fill(r, p.pts, p.hole, p.light, p.more); if (!p.hole && p.dark.length > 2) fill(r, p.dark, undefined, p.shade); } void INK; return r; }
/** Anteil der belegten Fläche, die sich deutlich unterscheidet: 0 = gleich, 1 = nichts gemeinsam */
export function apart(a: Raster, b: Raster): number { let all = 0, d = 0; for (let i = 0; i < a.on.length; i++) { if (!a.on[i] && !b.on[i]) continue; all++; if (a.on[i] !== b.on[i]) { d++; continue; } const o = i * 3; d += Math.min(1, (Math.abs(a.rgb[o]! - b.rgb[o]!) + Math.abs(a.rgb[o + 1]! - b.rgb[o + 1]!) + Math.abs(a.rgb[o + 2]! - b.rgb[o + 2]!)) / 160); } return d / Math.max(1, all); }
/** dasselbe nur nach Umriss und Hell-Dunkel, ohne Farbe: So unterscheidet, wer Farben schlecht sieht */
export function shapeApart(a: Raster, b: Raster): number { let all = 0, d = 0; const v = (r: Raster, i: number) => (r.rgb[i * 3]! * 3 + r.rgb[i * 3 + 1]! * 6 + r.rgb[i * 3 + 2]!) / 10; for (let i = 0; i < a.on.length; i++) { if (!a.on[i] && !b.on[i]) continue; all++; d += a.on[i] !== b.on[i] ? 1 : Math.min(1, Math.abs(v(a, i) - v(b, i)) / 80); } return d / Math.max(1, all); }
