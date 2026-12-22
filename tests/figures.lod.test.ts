import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { figureModel } from '../src/render/figures/index';

const area = (g: BufferGeometry, n: number) => { const p = g.getAttribute('position'), x = g.index!; let A = 0; for (let i = 0; i < n; i += 3) { const [a, b, c] = [x.getX(i), x.getX(i + 1), x.getX(i + 2)] as [number, number, number], e = [p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)] as const, f = [p.getX(c) - p.getX(a), p.getY(c) - p.getY(a), p.getZ(c) - p.getZ(a)] as const; A += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2; } return A; };
const body = (g: BufferGeometry) => g.userData.body as number;

describe('Vereinfachte Figurennetze', () => {
  for (const [id, detail] of [['ruin_archer', 0.65], ['lost', 0.65], ['thorn_beast', 0.65], ['c_guardian', 0.65], ['guardian', 0.78], ['fallen_guardian', 0.78]] as const) it(`${id}: weniger Dreiecke, gleiche Gestalt`, () => {
    const m = figureModel(id, null, detail), full = m.solid!, near = m.geometry, far = m.far!;
    expect(body(near)).toBeLessThan(body(full) * 0.9); expect(body(far)).toBeLessThan(body(near)); expect(near.index!.count - body(near)).toBeLessThan((full.index!.count - body(full)) * 0.8);
    expect(area(near, body(near))).toBeGreaterThan(area(full, body(full)) * 0.8); expect(area(far, body(far))).toBeGreaterThan(area(full, body(full)) * 0.68);
    for (const g of [near, far]) {
      const n = g.getAttribute('position').count, x = g.index!, hat = g.getAttribute('hatchDir'), w = g.getAttribute('skinWeight'); full.computeBoundingBox(); g.computeBoundingBox();
      for (let i = 0; i < x.count; i++) { expect(x.getX(i) < n).toBe(true); expect(hat.getZ(x.getX(i)) < -1).toBe(i >= body(g)); } // Hülle bleibt vom Körper getrennt
      for (let i = 0; i < n; i++) expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 2);
      expect(g.boundingBox!.min.distanceTo(full.boundingBox!.min)).toBeLessThan(0.12); expect(g.boundingBox!.max.distanceTo(full.boundingBox!.max)).toBeLessThan(0.12);
    }
  });
  it('hohe Stufe und Menüvorschau behalten das volle Netz', () => { const m = figureModel('lost', null, 1); expect(m.far).toBeUndefined(); expect(m.solid).toBeUndefined(); });
});
