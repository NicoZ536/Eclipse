/** Was beim Laufen ein einzelnes Bild aufhielt (docs/befunde/opt15-p26.md): verteilt oder vorgezogen, mit demselben Ergebnis wie am Stück. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { createWorldUniforms } from '../src/render/core/world';
import { Fronts } from '../src/render/environment/frontFirst';
import { letGo, ownList, type Home } from '../src/render/geo/home';
import { SightCut, pilesOf } from '../src/render/sightCut';
import { World } from '../src/sim/World';
import { flood } from '../src/sim/world/gen/walk';
import { isFree } from '../src/sim/movement';
import { prepareTerrain, spotInside } from '../src/sim/world/rescue';
import { turns } from '../src/core/turns';
import { setupFor, spec } from './helpers';

const eye = () => { const c = new THREE.PerspectiveCamera(40, 2, 0.1, 100); c.position.set(8, 12, 8); c.lookAt(0, 1, 0); c.updateMatrixWorld(true); c.matrixWorldInverse.copy(c.matrixWorld).invert(); return c; };
const corners = (g: THREE.BufferGeometry, from = 0, n = g.index!.count) => Array.from({ length: n }, (_, i) => new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, g.index!.getX(from + i)).toArray().join());
const triangles = (l: string[]) => Array.from({ length: l.length / 3 }, (_, t) => l.slice(t * 3, t * 3 + 3).join('|')).sort();
/** Modell in einem Stapel, hinter einem anderen */
function shelved(): { g: THREE.BufferGeometry; home: Home; batch: THREE.BatchedMesh } {
  const other = new THREE.SphereGeometry(1, 12, 8), g = new THREE.CylinderGeometry(1, 1.4, 6, 20, 12), batch = new THREE.BatchedMesh(2, 2000, 8000, new THREE.MeshBasicMaterial()); batch.addGeometry(other); const id = batch.addGeometry(g);
  return { g, batch, home: { attributes: batch.geometry.attributes, first: (batch.getGeometryRangeAt(id) as unknown as { vertexStart: number }).vertexStart } };
}

describe('Sichtfenster gehen auf, ohne das Bild anzuhalten', () => {
  it('eine eigene Liste auf den Punkten des Stapels zeigt dieselben Dreiecke und lässt ihm seine Puffer', () => {
    const { g, home, batch } = shelved(); expect(home.first).toBeGreaterThan(0); const cam = eye(), item = { geo: g, matrix: new THREE.Matrix4(), home }, f = new Fronts<typeof item>(), out = f.of(item, [item], cam);
    expect(out.attributes.position).toBe(batch.geometry.attributes.position); expect(triangles(corners(out))).toEqual(triangles(corners(g))); let had = -1; out.addEventListener('dispose', () => (had = Object.keys(out.attributes).length)); f.dispose(); expect(had).toBe(0); expect(batch.geometry.attributes.position).toBeDefined();
    const own = ownList(g, { ...home, first: 70000 }, 3); expect(own.index.array).toBeInstanceOf(Uint32Array); letGo(own.geo); expect(Object.keys(own.geo.attributes)).toEqual([]);
  });
  it('geordnet wird je Bild nur ein Teil, der Rest zeichnet solange ungeordnet dasselbe', () => {
    const geo = new THREE.SphereGeometry(2, 48, 32), cam = eye(), items = [0, 1, 2].map((n) => ({ geo, matrix: new THREE.Matrix4().makeRotationY(n) })), f = new Fronts<(typeof items)[0]>(), plain = corners(geo); let frames = 0, left = 3;
    while (left && frames++ < 9) { f.begin(); const now = items.map((i) => f.of(i, items, cam)); for (const g of now) expect(triangles(corners(g))).toEqual(triangles(plain)); const sorted = now.filter((g) => corners(g).join() !== plain.join()).length; expect(sorted).toBe(3 - left + 1); left = 3 - sorted; }
    expect(frames).toBe(3);
  });
  it('noch nicht Vermessenes gilt als getroffen und zeichnet seine Kontur ganz; danach gilt dieselbe Auswahl wie am Stück', () => {
    const u = createWorldUniforms(), cam = eye(), { g, home } = shelved(), big = new THREE.TorusKnotGeometry(1.5, 0.4, 160, 16), at = new THREE.Matrix4(); u.uWinA.value[0]!.set(0, 0, 9, 9); u.uWinB.value[0]!.set(0.7, 0.7, -4, 1);
    const calm = new SightCut(u), eager = new SightCut(u); calm.patient = true; eager.begin(); const want = eager.of(big, at, cam); expect(pilesOf(big).n).toBeGreaterThan(100);
    calm.begin(); expect(calm.touches(big, at, cam)).toBe(true); expect(calm.sure).toBe(false); const whole = calm.of(big, at, cam)!; expect(whole.drawRange.count).toBe(big.index!.count); expect(triangles(corners(whole))).toEqual(triangles(corners(big)));
    for (let n = 0; n < 400; n++) { turns.next(); calm.ahead([]); } calm.begin(); expect(calm.touches(big, at, cam)).toBe(eager.touches(big, at, cam)); expect(calm.sure).toBe(true); const then = calm.of(big, at, cam); expect(then && corners(then, 0, then.drawRange.count)).toEqual(want && corners(want, 0, want.drawRange.count));
    calm.begin(); calm.of(g, at, cam, home); for (let n = 0; n < 400; n++) { turns.next(); calm.ahead([]); }
    calm.begin(); eager.begin(); const a = calm.of(g, at, cam, home), b = eager.of(g, at, cam); expect(a && corners(a, 0, a.drawRange.count)).toEqual(b && corners(b, 0, b.drawRange.count)); calm.clear(); eager.clear();
  });
});

describe('Der erste Takt eines Kampfes', () => {
  it('sucht die nächste freie Stelle wie durch Sortieren aller Zellen', () => {
    const w = new World(spec('woods', 5)), { wide, reach } = prepareTerrain(w.map), rng = new Rng(8), W = w.map.w * 2; expect(wide.length).toBe(reach.length); w.addPlayer(setupFor('guardian')); let far = 0;
    for (const room of w.map.rooms.slice(0, 6)) for (let k = 0; k < 6; k++) {
      const near = { x: room.x + rng.range(-6, 6), z: room.z + rng.range(-6, 6) }, r = rng.range(0.4, 1.1), got = spotInside(w, room.id, near, r), area = (w.mem.interiors as Record<number, Uint8Array>)[room.id]!, all: { x: number; z: number; d: number }[] = [];
      for (let i = 0; i < area.length; i++) if (area[i]) { const x = ((i % W) + 0.5) / 2, z = (Math.floor(i / W) + 0.5) / 2; if (Math.abs(x - near.x) <= 31 && Math.abs(z - near.z) <= 31) all.push({ x, z, d: Math.hypot(x - near.x, z - near.z) }); }
      const best = Math.min(...all.filter((p) => isFree(w, p.x, p.z, r)).map((p) => p.d)); expect(Math.hypot(got.x - near.x, got.z - near.z)).toBeCloseTo(best, 9); if (best > 1) far++;
    } expect(far).toBeGreaterThan(0);
  });
  it('füllt eine Fläche auch dann richtig, wenn der gemeinsame Stapel von vorher noch voll steht', () => {
    const rng = new Rng(4); for (let n = 0; n < 12; n++) {
      const w = 12 + n, h = 9, W = w * 2, mask = Uint8Array.from({ length: W * h * 2 }, () => (rng.next() < 0.35 ? 1 : 0)), s = Math.floor(h) * W + w; mask[s] = 0; const got = flood(mask, w, w / 2, h / 2), want = new Uint8Array(mask.length), todo = [Math.floor((h / 2) * 2) * W + Math.floor((w / 2) * 2)]; if (mask[todo[0]!]) continue;
      want[todo[0]!] = 1; while (todo.length) { const i = todo.shift()!; for (const d of [1, -1, W, -W]) { const j = i + d; if (j >= 0 && j < mask.length && !want[j] && !mask[j]) { want[j] = 1; todo.push(j); } } } expect([...got]).toEqual([...want]);
    }
  });
});
