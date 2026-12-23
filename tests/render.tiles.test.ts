import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Sieve } from '../src/render/environment/sieve';
import { TileSheet, type Tile } from '../src/render/environment/tileSheet';

const N = 12, SIZE = 6;
/** Zwei Dreiecke je Kachel, jede zweite wirft Schatten */
const tiles = (): Tile[] => Array.from({ length: N * N }, (_, i) => { const x = (i % N) * SIZE, z = Math.floor(i / N) * SIZE; return { attrs: { position: new THREE.BufferAttribute(new Float32Array([x, 0, z, x + SIZE, 0, z, x + SIZE, 0, z + SIZE, x, 0, z + SIZE]), 3) }, index: [0, 2, 1, 0, 3, 2], cast: i % 2 === 0 }; });
const view = (x: number, z: number) => { const c = new THREE.PerspectiveCamera(30, 0.52, 1, 80); c.position.set(x + 14, 20, z + 14); c.lookAt(x, 0, z); c.updateMatrixWorld(); return c; };
/** Eckpunktnummern, die gerade gezeichnet würden */
const drawn = (s: TileSheet) => { const g = s.mesh.geometry; return new Set(Array.from(g.index!.array.slice(0, g.drawRange.count))); };
const frustum = (c: THREE.Camera) => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));

describe('Kachelblatt', () => {
  it('zeigt vor der ersten Prüfung alles, danach jede Kachel im Bild und kaum mehr', () => {
    const { sheet } = TileSheet.join(tiles(), new THREE.MeshBasicMaterial())!; expect(drawn(sheet).size).toBe(N * N * 4);
    for (const [x, z] of [[20, 20], [50, 30], [36, 60], [20, 20]] as const) {
      const c = view(x, z), f = frustum(c), v = drawn((sheet.look(c), sheet)); let need = 0;
      tiles().forEach((t, i) => { const b = new THREE.Box3().setFromBufferAttribute(t.attrs.position!), has = v.has(i * 4); expect([1, 2, 3].every((k) => v.has(i * 4 + k) === has)).toBe(true); if (f.intersectsBox(b)) { need++; expect(has).toBe(true); } });
      expect(need).toBeGreaterThan(3); expect(v.size / 4).toBeLessThan(N * N * 0.6);
    }
  });
  it('lädt nur bei geänderter Auswahl neu und verschwindet, wenn nichts im Bild ist', () => {
    const { sheet } = TileSheet.join(tiles(), new THREE.MeshBasicMaterial())!, index = sheet.mesh.geometry.index!; sheet.look(view(20, 20)); const n = index.version; sheet.look(view(20, 20)); sheet.look(view(20.001, 20)); expect(index.version).toBe(n);
    sheet.look(view(500, 500)); expect(sheet.mesh.visible).toBe(false); sheet.look(view(20, 20)); expect(sheet.mesh.visible).toBe(true);
  });
  it('teilt die Eckpunkte mit dem Schattenblatt, das nur Schattenwerfer enthält', () => {
    const mat = new THREE.MeshBasicMaterial(), { sheet, casts } = TileSheet.join(tiles(), mat, mat)!; expect(casts!.mesh.geometry.attributes.position).toBe(sheet.mesh.geometry.attributes.position);
    for (const v of drawn(casts!)) expect(Math.floor(v / 4) % 2).toBe(0); casts!.pick((p) => p.x < SIZE); expect(drawn(casts!).size).toBe(N * 4);
  });
});

describe('Sieb', () => {
  it('trifft dieselbe Auswahl wie eine Prüfung aller Dinge, auch nach Wechseln der Reichweite', () => {
    const n = 300, box = new THREE.BoxGeometry(1, 1, 1), mesh = new THREE.BatchedMesh(n, 24, 36, new THREE.MeshBasicMaterial()), g = mesh.addGeometry(box), s = new Sieve(mesh, n), at: THREE.Vector3[] = [], near = new Array<boolean>(n).fill(false), out = new Array<boolean>(n).fill(false);
    for (let i = 0; i < n; i++) { const p = new THREE.Vector3((i * 37) % 70, (i % 5) * 0.4, (i * 53) % 71); at.push(p); mesh.setMatrixAt(mesh.addInstance(g), new THREE.Matrix4().makeTranslation(p)); s.add(i, g); }
    box.computeBoundingSphere(); const r = box.boundingSphere!.radius;
    for (let k = 0; k < 12; k++) {
      for (let i = k; i < n; i += 5) s.reach(i, (near[i] = !near[i])); for (let i = k; i < n; i += 11) s.lift(i, (out[i] = !out[i])); const c = view(15 + k * 4, 40 - k * 2), f = frustum(c); s.look(c);
      for (let i = 0; i < n; i++) expect(mesh.getVisibleAt(i)).toBe(near[i]! && !out[i]! && f.intersectsSphere(new THREE.Sphere(at[i], r)));
    }
  });
});
