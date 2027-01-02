/** Gelände: Wo feine und grobe Kacheln aneinanderstoßen, bleibt keine Ritze, durch die beim Gehen der leere Grund blitzt. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { RegionId } from '../src/contracts/ids';
import { buildField } from '../src/render/environment/field';
import { TERRAIN, terrainSteps } from '../src/render/environment/ground';
import { finishSteps } from '../src/render/figures/core/tables';
import { generateLevel } from '../src/sim/world/generator';

/** Kantenzug einer Kachel auf der Linie x = c (axis 0) oder z = c (axis 1), obere Punkte, nach Lage sortiert */
const edge = (t: { attrs: Record<string, { array: ArrayLike<number> }> }, axis: 0 | 1, c: number, from: number) => { const P = t.attrs.position!.array, m = new Map<number, number>(); for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + axis * 2]! - c) < 1e-4) { const k = P[i + 2 - axis * 2]!; if (k >= from && k <= from + TERRAIN) m.set(k, Math.max(m.get(k) ?? -1e9, P[i + 1]!)); } return [...m].sort((a, b) => a[0] - b[0]); };
const height = (l: [number, number][], t: number) => { for (let i = 1; i < l.length; i++) if (t <= l[i]![0] + 1e-6) { const [a, b] = [l[i - 1]!, l[i]!], k = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return NaN; };

describe('Gelände in Kacheln', () => {
  for (const regionId of ['woods', 'undercity', 'mistsea', 'valtheris'] as RegionId[]) it(`${regionId}: Nachbarn verschiedener Feinheit liegen Kante auf Kante, mit Lasche darunter`, () => {
    const map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), at = new Map<string, ReturnType<typeof tiles>[number]>(); function tiles() { return finishSteps(terrainSteps(map, buildField(map), 1.25)); }
    const corner = (t: ReturnType<typeof tiles>[number]) => { const P = t.attrs.position!.array; return [P[0]!, P[2]!] as const; }; for (const t of tiles()) at.set(corner(t).join(), t); let seams = 0, off = 0, bare = 0, turned = 0, deep = 0, high = 1;
    for (const t of at.values()) { const [x, z] = corner(t); for (const axis of [0, 1] as const) {
      const o = at.get(axis ? `${x},${z + TERRAIN}` : `${x + TERRAIN},${z}`); if (!o) continue; const c = (axis ? z : x) + TERRAIN, from = axis ? x : z, a = edge(t, axis, c, from), b = edge(o, axis, c, from); if (a.length === b.length) continue; seams++;
      for (const [k] of [...a, ...b]) off = Math.max(off, Math.abs(height(a, k) - height(b, k)));
      const first = a.length > b.length, fine = first ? t : o, P = fine.attrs.position!.array, out = first ? 1 : -1, I = fine.index, laps = new Set<number>();
      // Die Lasche liegt jenseits der Kante knapp unter dem groben Nachbarn: Nur dort deckt sie im Bild die Ritze
      for (let i = 0; i < P.length; i += 3) { const d = (P[i + axis * 2]! - c) * out; if (d > 0.1 && d < 0.5) { laps.add(i / 3); } } if (laps.size < Math.max(a.length, b.length)) bare++;
      const coarse = first ? o : t, Q = coarse.attrs.position!.array, J = coarse.index; for (const v of laps) { const x = P[v * 3]!, z = P[v * 3 + 2]!; let y = NaN; for (let i = 0; i < J.length; i += 3) { const [p, q, r] = [J[i]! * 3, J[i + 1]! * 3, J[i + 2]! * 3] as const, D = (Q[q]! - Q[p]!) * (Q[r + 2]! - Q[p + 2]!) - (Q[r]! - Q[p]!) * (Q[q + 2]! - Q[p + 2]!); if (!D) continue; const g = ((x - Q[p]!) * (Q[r + 2]! - Q[p + 2]!) - (Q[r]! - Q[p]!) * (z - Q[p + 2]!)) / D, h = ((Q[q]! - Q[p]!) * (z - Q[p + 2]!) - (x - Q[p]!) * (Q[q + 2]! - Q[p + 2]!)) / D; if (g > -1e-6 && h > -1e-6 && g + h < 1 + 1e-6) { y = Q[p + 1]! * (1 - g - h) + Q[q + 1]! * g + Q[r + 1]! * h; break; } } if (y === y) { const under = y - P[v * 3 + 1]!; deep = Math.max(deep, under); high = Math.min(high, under); } }
      for (let i = 0; i < I.length; i += 3) { const [p, q, r] = [I[i]! * 3, I[i + 1]! * 3, I[i + 2]! * 3] as const; if ([p, q, r].some((k) => laps.has(k / 3)) && (P[q + 2]! - P[p + 2]!) * (P[r]! - P[p]!) - (P[q]! - P[p]!) * (P[r + 2]! - P[p + 2]!) <= 0) turned++; }
    } }
    expect(seams).toBeGreaterThan(3); expect(off).toBeLessThan(1e-4); expect(bare).toBe(0); expect(turned).toBe(0); expect(high).toBeGreaterThan(0); expect(deep).toBeLessThan(0.3);
  });
});
