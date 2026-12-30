import type { Shape } from '../section';

/** Abschnitt `terrain`: geänderte Zellen je Szene (Kennung wie in `scene`). Eine Zelle ist `x,z` → Bodenart + 16 × Füllung; Füllung 0 = begehbar. */
export interface TerrainData { scenes: Record<string, Record<string, number>> }
export const cellOf = (ground: number, fill: number) => ground + fill * 16;
export const groundOf = (c: number) => c % 16; export const fillOf = (c: number) => Math.floor(c / 16);
export const at = (x: number, z: number) => `${x},${z}`;
/** So breit bleibt der Rand der Karte immer fest: Dahinter gibt es keinen Boden. */ export const RIM = 2;
export const inside = (m: { w: number; h: number }, x: number, z: number) => x >= RIM && z >= RIM && x < m.w - RIM && z < m.h - RIM;

export const shape: Shape<TerrainData> = {
  id: 'terrain', title: 'Gelände', empty: () => ({ scenes: {} }),
  check(raw) {
    const s = (raw as Partial<TerrainData> | null)?.scenes; if (typeof s !== 'object' || !s) throw new Error('Die Zellen fehlen.'); const out: TerrainData = { scenes: {} };
    for (const [key, cells] of Object.entries(s)) { const l: Record<string, number> = {}; for (const [k, v] of Object.entries(cells ?? {})) { if (!/^\d+,\d+$/.test(k) || !Number.isInteger(v) || v < 0 || fillOf(v) > 7) throw new Error(`Szene „${key}“: Die Zelle „${k}“ ist unlesbar.`); l[k] = v; } out.scenes[key] = l; } return out;
  },
  count: (d) => Object.values(d.scenes).reduce((n, c) => n + Object.keys(c).length, 0),
};
/** Zellen unter einem runden oder eckigen Pinsel */
export function brush(x: number, z: number, r: number, square = false): [number, number][] { const out: [number, number][] = [], a = Math.floor(x - r), b = Math.floor(x + r), c = Math.floor(z - r), d = Math.floor(z + r); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (square ? Math.max(Math.abs(i + 0.5 - x), Math.abs(j + 0.5 - z)) <= r : Math.hypot(i + 0.5 - x, j + 0.5 - z) <= Math.max(0.71, r)) out.push([i, j]); return out; }
/** Zusammenhängende Fläche gleicher Zellen ab einer Stelle, höchstens `max` Zellen */
export function region(w: number, h: number, x: number, z: number, code: (i: number) => number, max = 6000): [number, number][] { const start = z * w + x, want = code(start), seen = new Set([start]), out: [number, number][] = [], open = [start]; while (open.length && out.length < max) { const i = open.pop()!, cx = i % w, cz = (i - cx) / w; out.push([cx, cz]); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nx = cx + dx, nz = cz + dz, j = nz * w + nx; if (nx < 0 || nz < 0 || nx >= w || nz >= h || seen.has(j) || code(j) !== want) continue; seen.add(j); open.push(j); } } return out; }
