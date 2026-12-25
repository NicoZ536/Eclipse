/** Herzen über dem gestreichelten Kater. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import { createHearts, heartAt } from '../src/render/fx/hearts';
import type { FxKit } from '../src/render/fx/types';

const stand = (regionId = 'hub') => {
  const scene = new THREE.Scene(), cat = (id: number, x: number) => ({ id, kind: 'cat', x, z: 0, data: { cat: id === 1 ? 'kuschel' : 'gizmo', pose: 'sit', pat: [] as number[] } }), k = cat(1, 0), g = cat(2, 5), fx = createHearts({ ctx: { scene, heightAt: () => 0 } } as unknown as FxKit), s = { map: { regionId }, state: { interactables: [k, g] } } as unknown as GameSession, mesh = scene.children[0] as THREE.Mesh, buf = () => (mesh.geometry.getAttribute('aPos') as THREE.InterleavedBufferAttribute);
  return { k, g, fx, mesh, buf, go: (sec: number) => { for (let i = 0; i < sec * 60; i++) fx.update!(1 / 60, s, new THREE.PerspectiveCamera()); } };
};
describe('Herzen', () => {
  it('steigen nur über dem Kater auf, der gestreichelt wird, und verblassen danach', () => {
    const x = stand(); x.go(3); expect([x.fx.count, x.mesh.visible]).toEqual([0, false]); x.k.data.pat = [7]; x.go(4); expect(x.fx.count).toBeGreaterThanOrEqual(3); expect(x.fx.count).toBeLessThanOrEqual(6); expect(x.mesh.visible).toBe(true);
    const b = x.buf(), high: number[] = []; for (let i = 0; i < x.fx.count; i++) { expect(Math.hypot(b.getX(i), b.getZ(i))).toBeLessThan(0.45); high.push(b.getY(i)); } expect(Math.min(...high)).toBeGreaterThan(0.6); expect(Math.max(...high)).toBeLessThan(1.7); x.k.data.pat = []; x.go(3); expect([x.fx.count, x.mesh.visible]).toEqual([0, false]);
  });
  it('gehören in die Zuflucht, und ein Ortswechsel räumt sie weg', () => { const y = stand('woods'); y.k.data.pat = [7]; y.go(2); expect(y.fx.count).toBe(0); const x = stand(); x.g.data.pat = [7]; x.go(2); expect(x.fx.count).toBeGreaterThan(0); x.fx.reset!(); expect([x.fx.count, x.mesh.visible]).toEqual([0, false]); });
  it('jedes springt sanft auf und geht weich aus', () => { expect(heartAt(0, 2)).toMatchObject({ size: 0, alpha: 0 }); expect(heartAt(0.6, 2)).toEqual({ size: 1, alpha: 1 }); expect(heartAt(1.9, 2).alpha).toBeLessThan(0.2); expect(heartAt(2, 2).alpha).toBe(0); for (let t = 0; t < 2; t += 0.01) expect(heartAt(t, 2).size).toBeLessThan(1.25); });
});
