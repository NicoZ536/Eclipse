import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { frontFirst, Fronts } from '../src/render/environment/frontFirst';

const tris = (l: ArrayLike<number>, from = 0, count = l.length) => Array.from({ length: count / 3 }, (_, t) => [0, 1, 2].map((k) => l[from + t * 3 + k]!).join());
describe('Dinge mit offenem Fenster zeichnen von vorn nach hinten', () => {
  it('ordnet die Dreiecke, ohne eines zu verlieren oder umzudrehen, und lässt den Rest der Liste stehen', () => {
    const rng = new Rng(3), g = new THREE.SphereGeometry(2, 24, 16), p = g.attributes.position as THREE.BufferAttribute, list = g.index!.array, out = list.slice() as Uint16Array, dir = new THREE.Vector3(rng.range(-1, 1), 0.8, rng.range(-1, 1)).normalize(), from = 60, count = 900; frontFirst(p, list, from, count, dir, out);
    expect(tris(out, from, count).sort()).toEqual(tris(list, from, count).sort()); expect([...out.slice(0, from)]).toEqual([...list.slice(0, from)]); expect([...out.slice(from + count)]).toEqual([...list.slice(from + count)]);
    const depth = Array.from({ length: count / 3 }, (_, t) => [0, 1, 2].reduce((n, k) => n + new THREE.Vector3().fromBufferAttribute(p, out[from + t * 3 + k]!).dot(dir), 0)); for (let t = 1; t < depth.length; t++) expect(depth[t]!).toBeLessThanOrEqual(depth[t - 1]! + 12 / 1023 + 1e-4);
  });
  it('gibt jedem Ding seine Fassung, verwendet freie wieder und ordnet aus Sicht der Kamera', () => {
    const cam = new THREE.PerspectiveCamera(); cam.position.set(10, 14, 10); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); const geo = new THREE.BoxGeometry(1, 4, 1, 1, 8, 1), item = (turn: number) => ({ geo, matrix: new THREE.Matrix4().makeRotationY(turn) }), a = item(0), b = item(2), c = item(4), f = new Fronts<typeof a>();
    const A = f.of(a, [a, b], cam), B = f.of(b, [a, b], cam); expect(A).not.toBe(B); expect(A.attributes.position).toBe(geo.attributes.position); expect(f.of(a, [a, b], cam)).toBe(A); expect(f.of(c, [b, c], cam)).toBe(A); expect(f.of(b, [b, c], cam)).toBe(B);
    const eye = cam.getWorldDirection(new THREE.Vector3()).negate(), at = (g: THREE.BufferGeometry, m: THREE.Matrix4, t: number) => [0, 1, 2].reduce((n, k) => n + new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, g.index!.getX(t * 3 + k)).applyMatrix4(m).dot(eye), 0);
    for (const [g, m] of [[A, c.matrix], [B, b.matrix]] as const) expect(at(g, m, 0)).toBeGreaterThan(at(g, m, g.index!.count / 3 - 1)); let gone = 0; A.addEventListener('dispose', () => gone++); f.dispose(); expect(gone).toBe(1);
  });
});
