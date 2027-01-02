/** Gelände: Wo feine und grobe Kacheln aneinanderstoßen, bleibt keine Ritze, durch die beim Gehen der leere Grund blitzt. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { RegionId } from '../src/contracts/ids';
import { buildField } from '../src/render/environment/field';
import { TERRAIN, terrainSteps } from '../src/render/environment/ground';
import { finishSteps } from '../src/render/figures/core/tables';
import { generateLevel } from '../src/sim/world/generator';

/** Kantenzug einer Kachel auf der Linie x = c (axis 0) oder z = c (axis 1), obere Punkte, nach Lage sortiert */
const edge = (t: { attrs: Record<string, { array: ArrayLike<number> }> }, axis: 0 | 1, c: number) => { const P = t.attrs.position!.array, m = new Map<number, number>(); for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + axis * 2]! - c) < 1e-4) { const k = P[i + 2 - axis * 2]!; m.set(k, Math.max(m.get(k) ?? -1e9, P[i + 1]!)); } return [...m].sort((a, b) => a[0] - b[0]); };
const height = (l: [number, number][], t: number) => { for (let i = 1; i < l.length; i++) if (t <= l[i]![0] + 1e-6) { const [a, b] = [l[i - 1]!, l[i]!], k = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return NaN; };

describe('Gelände in Kacheln', () => {
  for (const regionId of ['woods', 'undercity', 'mistsea', 'valtheris'] as RegionId[]) it(`${regionId}: Nachbarn verschiedener Feinheit liegen Kante auf Kante, mit Schürze darunter`, () => {
    const map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), at = new Map<string, ReturnType<typeof tiles>[number]>(); function tiles() { return finishSteps(terrainSteps(map, buildField(map), 1.25)); }
    const corner = (t: ReturnType<typeof tiles>[number]) => { const P = t.attrs.position!.array; return [P[0]!, P[2]!] as const; }; for (const t of tiles()) at.set(corner(t).join(), t); let seams = 0, off = 0, bare = 0;
    for (const t of at.values()) { const [x, z] = corner(t); for (const axis of [0, 1] as const) {
      const o = at.get(axis ? `${x},${z + TERRAIN}` : `${x + TERRAIN},${z}`); if (!o) continue; const c = (axis ? z : x) + TERRAIN, a = edge(t, axis, c), b = edge(o, axis, c); if (a.length === b.length) continue; seams++;
      for (const [k] of [...a, ...b]) off = Math.max(off, Math.abs(height(a, k) - height(b, k)));
      const fine = a.length > b.length ? t : o, P = fine.attrs.position!.array; let low = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + axis * 2]! - c) < 1e-4 && P[i + 1]! < height(a, P[i + 2 - axis * 2]!) - 0.3) low++; if (low < Math.max(a.length, b.length)) bare++;
    } }
    expect(seams).toBeGreaterThan(3); expect(off).toBeLessThan(1e-4); expect(bare).toBe(0);
  });
});
