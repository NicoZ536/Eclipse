import './packs.all';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { warmDraw } from '../src/render/core/warm';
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
  it('hält die Grafikkarte mit Teilstücken auf demselben Stand wie die ganze Liste, auch wenn Hochladen ausfällt', () => {
    const { sheet } = TileSheet.join(tiles().map((t) => ({ ...t, split: 2 })), new THREE.MeshBasicMaterial())!, g = sheet.mesh.geometry, index = g.index!, card = new Uint32Array(index.array.length); let sent = 0, whole = 0, seen = index.version - 1;
    // wie Three.js: nur Gemeldetes hinüber, danach ist die Meldung verbraucht
    const upload = () => { if (index.version === seen) return; seen = index.version; for (const r of index.updateRanges) { card.set(index.array.slice(r.start, r.start + r.count), r.start); sent += r.count; } index.clearUpdateRanges(); whole += g.drawRange.count; };
    upload(); for (let k = 0; k < 240; k++) { const jump = k % 40 === 39; sheet.look(jump ? view(500, 500) : view(12 + (k % 60) * 0.9, 20 + Math.sin(k / 9) * 18)); if (k % 7 === 3) continue; upload(); const n = g.drawRange.count; expect(card.slice(0, n), `Bild ${k}`).toEqual(Uint32Array.from(index.array.slice(0, n))); }
    expect(sent).toBeLessThan(whole);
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
  it('lässt im Schattenstapel nur weg, was weder selbst noch mit seinem Schatten ins Bild fällt', () => {
    const n = 200, box = new THREE.BoxGeometry(1, 2, 1), mesh = new THREE.BatchedMesh(n, 24, 36, new THREE.MeshBasicMaterial()), g = mesh.addGeometry(box), s = new Sieve(mesh, n, true), at: THREE.Vector3[] = [], cam = view(20, 20), f = frustum(cam);
    const lamp = new THREE.OrthographicCamera(-30, 30, 30, -30, 1, 90), dir = new THREE.Vector3(0.6, -0.8, 0).normalize(); lamp.position.set(20, 0, 20).addScaledVector(dir, -40); lamp.up.set(-1, 0, -1); lamp.lookAt(20, 0, 20); lamp.updateMatrixWorld();
    for (let i = 0; i < n; i++) { const p = new THREE.Vector3((i * 37) % 60 - 10, 1, (i * 53) % 61 - 10); at.push(p); mesh.setMatrixAt(mesh.addInstance(g), new THREE.Matrix4().makeTranslation(p)); s.add(i, g); s.reach(i, true); }
    mesh.onBeforeShadow({} as never, null as never, cam, lamp, mesh.geometry, mesh.material as THREE.Material, null as never); const r = box.boundingSphere?.radius ?? Math.sqrt(1.5), light = frustum(lamp); let kept = 0, all = 0;
    for (let i = 0; i < n; i++) {
      const lit = light.intersectsSphere(new THREE.Sphere(at[i], r)), shown = mesh.getVisibleAt(i); if (shown) kept++; if (lit) all++; if (!lit) { expect(shown).toBe(false); continue; }
      let hits = false; for (let d = 0; d <= 4; d += 0.25) hits ||= f.intersectsSphere(new THREE.Sphere(at[i]!.clone().addScaledVector(dir, d), r)); if (hits) expect(shown).toBe(true); // bis zum Boden abgelaufen
    }
    expect(kept).toBeGreaterThan(5); expect(kept).toBeLessThan(all);
  });
  it('misst stehende Dinge genau aus: nichts fehlt, was einen Punkt im Bild hat, und schiefe, lange Dinge außerhalb fallen weg', () => {
    const n = 260, rod = new THREE.BoxGeometry(0.4, 9, 0.4).translate(0, 4.5, 0), make = (still: boolean) => { const m = new THREE.BatchedMesh(n, 24, 36, new THREE.MeshBasicMaterial()), g = m.addGeometry(rod), s = new Sieve(m, n, false, still); for (let i = 0; i < n; i++) { m.setMatrixAt(m.addInstance(g), new THREE.Matrix4().compose(new THREE.Vector3((i * 37) % 71 - 15, 0, (i * 53) % 73 - 15), new THREE.Quaternion().setFromEuler(new THREE.Euler((i % 5) * 0.3, i, 0)), new THREE.Vector3(1, 1 + (i % 3) * 0.4, 1))); s.add(i, g); s.reach(i, true); } return { m, s }; };
    const a = make(true), b = make(false), M = new THREE.Matrix4(), V = new THREE.Vector3(), p = rod.attributes.position!; let less = 0;
    for (let q = 0; q < 40; q++) {
      const c = view(20 + q * 0.4, 20 + Math.sin(q) * 2); if (q % 9 === 4) { c.rotateZ(0.03); c.updateMatrixWorld(); } /* Beben */ a.s.look(c); b.s.look(c); const f = frustum(c);
      for (let i = 0; i < n; i++) { const on = a.m.getVisibleAt(i); if (on) expect(b.m.getVisibleAt(i)).toBe(true); else if (b.m.getVisibleAt(i)) less++; if (on) continue; a.m.getMatrixAt(i, M); for (let v = 0; v < p.count; v++) expect(f.containsPoint(V.fromBufferAttribute(p, v).applyMatrix4(M))).toBe(false); }
    } expect(less).toBeGreaterThan(200);
  });
  it('das Vorwärmen lässt nichts unsichtbar zurück, was vor der Kamera steht', () => {
    const mesh = new THREE.BatchedMesh(3, 24, 36, new THREE.MeshBasicMaterial()), g = mesh.addGeometry(new THREE.BoxGeometry(2, 4, 2)), s = new Sieve(mesh, 3), scene = new THREE.Scene(); scene.add(mesh);
    [[20, 20], [21, 22], [400, 400]].forEach(([x, z], i) => { mesh.setMatrixAt(mesh.addInstance(g), new THREE.Matrix4().makeTranslation(x!, 2, z!)); s.add(i, g); s.reach(i, true); });
    let at = view(20, 20); const seen: boolean[] = [], gl = { shadowMap: {}, getRenderTarget: () => null, setRenderTarget() {}, render: () => { seen.push(mesh.getVisibleAt(0)); s.look(at); } } as unknown as THREE.WebGLRenderer, shown = () => [0, 1, 2].map((i) => mesh.getVisibleAt(i));
    warmDraw(gl, scene, at, null); expect(seen).toEqual([true]); s.look(at); expect(shown()).toEqual([true, true, false]);
    at = view(400, 400); s.look(at); warmDraw(gl, scene, at, null); s.look(at); expect(shown()).toEqual([false, false, true]);
  });
});
