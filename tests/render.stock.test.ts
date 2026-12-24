/** Der gemeinsame Stapel der Interaktionsobjekte und die beschnittene Kontur: weniger Arbeit, dasselbe Bild. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { Interactable } from '../src/contracts/sim';
import { createWorldUniforms } from '../src/render/core/world';
import { buildField } from '../src/render/environment/field';
import { createInteractables } from '../src/render/environment/interactables';
import { createView } from '../src/render/environment/objects/kinds';
import { createMaterials } from '../src/render/environment/objects/materials';
import { Stock } from '../src/render/environment/objects/stock';
import { Occluders } from '../src/render/environment/occluders';
import { themeOf } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import { EYES, encode, keepFaces, seenFaces, upright } from '../src/render/geo/hidden';
import { propGeometry, propSeen, propTwin } from '../src/render/props';
import { SightCut } from '../src/render/sightCut';
import { generateLevel } from '../src/sim/world/generator';

const level = (regionId: 'frostcrown' | 'morningland' | 'woods') => generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } });
function stage(regionId: 'frostcrown' | 'morningland' | 'woods') {
  const map = level(regionId), mats = new Map<string, THREE.MeshLambertMaterial>(), root = new THREE.Group();
  const ctx = { root, map, field: buildField(map), theme: themeOf(map), q: { tier: 'medium', shadows: true, detail: 0.75, viewDistance: 60 }, u: createWorldUniforms(), occluders: new Occluders(), place() {}, light() {}, material: (o: object) => { const k = JSON.stringify(o); let m = mats.get(k); if (!m) mats.set(k, (m = new THREE.MeshLambertMaterial())); return m; } } as unknown as EnvCtx;
  return { map, root, ctx };
}
const cam = new THREE.PerspectiveCamera(35, 0.517, 1, 160);
/** Weltwerte mit nur einem Fenster */
const oneWindow = () => { const u = createWorldUniforms(); for (const b of u.uWinB.value) b.set(0, 0, 0, 0); return u; };
const seen = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
/** Netze, die sich selbst zeichnen; Effektflächen und Figuren zählen nicht */
const lone = (root: THREE.Object3D) => { const l: THREE.Mesh[] = []; root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.BatchedMesh).isBatchedMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh && (m.material as THREE.Material).type === 'MeshLambertMaterial' && m.layers.isEnabled(0) && seen(m)) l.push(m); }); return l; };
const stacks = (root: THREE.Object3D) => { const l: THREE.BatchedMesh[] = []; root.traverse((o) => { if ((o as THREE.BatchedMesh).isBatchedMesh) l.push(o as THREE.BatchedMesh); }); return l; };

describe('Stapel der Interaktionsobjekte', () => {
  it('zeichnet auch die Objekte der neuen Gebiete in höchstens zwei Aufrufen samt einem für die Schatten', () => {
    for (const id of ['woods', 'frostcrown', 'morningland'] as const) {
      const { map, root, ctx } = stage(id), mod = createInteractables(ctx), s = { alpha: 1, state: { interactables: map.interactables, actors: [], mood: { danger: 0, eclipse: 0, arena: 0 } } } as unknown as GameSession; let many = 0;
      for (const r of map.rooms) { mod.update!(0.016, new THREE.Vector3(r.x, 0, r.z), s, cam); many = Math.max(many, map.interactables.filter((i) => Math.hypot(i.x - r.x, i.z - r.z) < 40).length); expect(lone(root).map((m) => m.geometry.uuid), `${id}: Raum ${r.type}`).toEqual([]); }
      expect(many).toBeGreaterThan(8); expect(stacks(root).length).toBeLessThanOrEqual(3); expect(stacks(root).filter((b) => b.castShadow)).toHaveLength(1);
      mod.dispose(); expect(stacks(root), `${id}: Stapel bleibt liegen`).toEqual([]);
    }
  }, 120000);
  it('übernimmt Lage, Leuchten, Schimmer, Wuchs und Tonwert je Teil, nimmt Verstecktes heraus und gibt Plätze zurück', () => {
    const { ctx, root } = stage('woods'), M = createMaterials(ctx), v = createView(ctx, M, { id: 1, kind: 'lever', x: 30, z: 20, rot: 0.4, radius: 1, state: 0, prompt: 'x', hold: 0, roomId: 0, progress: 0, data: {} } as Interactable)!, stock = new Stock(ctx, root); stock.learn(v.parts, v.spare); stock.open(); root.add(v.root); stock.add(v.parts);
    const pull = () => { root.updateMatrixWorld(true); stock.pull(cam); }, K = new THREE.Vector4(), A = new THREE.Matrix4(); pull(); expect(stock.stat).toEqual({ batched: v.parts.length, single: 0, dark: v.parts.length });
    const low = stacks(root).find((b) => !b.castShadow)!, p = v.parts[1]!; p.solid.k.set(0.4, 0.5, 0.8, 0.9); p.mesh.position.y = 3; pull(); low.getMatrixAt(2, A); expect(new THREE.Vector3().setFromMatrixPosition(A).y).toBeCloseTo(p.mesh.matrixWorld.elements[13]!, 4); low.getColorAt(2, K as never); expect(K.x).toBeCloseTo(0.4); expect(K.y % 2).toBeCloseTo(0.5); expect(K.z).toBeCloseTo(0.8); expect(K.w).toBeCloseTo(0.9);
    v.root.visible = false; pull(); expect(stock.stat).toMatchObject({ batched: 0, dark: 0 }); v.root.visible = true; pull(); expect(low.instanceCount).toBe(v.parts.length + 1); stock.remove(v.parts); expect(stock.stat).toEqual({ batched: 0, single: 0, dark: 0 }); stock.dispose(); M.dispose();
  });
  it('mit offenem Sichtfenster zeichnet sich ein Teil selbst, sein Schatten bleibt im Stapel; danach kehrt es zurück', () => {
    const { ctx, root } = stage('morningland'), M = createMaterials(ctx), v = createView(ctx, M, { id: 1, kind: 'sun_cloth', x: 30, z: 20, rot: 0, radius: 1, state: 0, prompt: 'x', hold: 0, roomId: 0, progress: 0, data: {} } as Interactable)!, stock = new Stock(ctx, root); stock.learn(v.parts, v.spare); stock.open(); root.add(v.root); stock.add(v.parts); const pull = () => { root.updateMatrixWorld(true); stock.pull(cam); }; pull();
    const q = v.parts.find((p) => p.mesh.visible && p.solid.window)!, before = stock.stat; expect(q.mesh.layers.isEnabled(0)).toBe(false); q.mesh.material = q.solid.window!; pull(); expect(q.mesh.layers.isEnabled(0)).toBe(true); expect(q.mesh.castShadow).toBe(false); expect(stock.stat).toEqual({ ...before, batched: before.batched - 1, single: 1 }); q.mesh.material = q.solid.mat; pull(); expect(stock.stat).toEqual(before); stock.dispose(); M.dispose();
  });
  it('das Schattenmodell hat dieselben Flächen mit weniger Punkten', () => {
    const { ctx } = stage('frostcrown');
    for (const [k, n] of [['i_firebowl', 0], ['i_chest', 2], ['i_shrine', 0]] as const) {
      const g = propGeometry(k, n, ctx.theme), t = propTwin(g, true), sum = (q: THREE.BufferGeometry) => { const T = new THREE.Triangle(); let a = 0; for (let i = 0; i < q.index!.count; i += 3) { T.setFromAttributeAndIndices(q.attributes.position as THREE.BufferAttribute, q.index!.getX(i), q.index!.getX(i + 1), q.index!.getX(i + 2)); a += T.getArea(); } return a; };
      expect(sum(t) / sum(g), k).toBeCloseTo(1, 5); expect(t.attributes.position!.count).toBeLessThan(g.attributes.position!.count); expect(Object.keys(t.attributes)).toEqual(['position']); expect(sum(propTwin(g)), 'aufrecht höchstens weniger').toBeLessThanOrEqual(sum(t) + 1e-6);
    }
  });
});

describe('Verdeckte Flächen', () => {
  /** zwei Kisten übereinander, dazwischen ein Brett, das von oben niemand sieht */
  const pile = () => { const parts = [new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.BoxGeometry(1, 1, 1).translate(0, 1.5, 0), new THREE.BoxGeometry(0.4, 0.4, 0.4).translate(0, 1, 0)], pos: number[] = [], ix: number[] = []; for (const p of parts) { const o = pos.length / 3; pos.push(...(p.attributes.position!.array as Float32Array)); ix.push(...Array.from(p.index!.array, (v) => v + o)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); return g; };
  it('erkennt das Innere und lässt alles stehen, was von irgendwo oben zu sehen ist', () => {
    const g = pile(), seen = seenFaces(g, EYES, 12, 128); expect(seen.slice(24)).toEqual(new Uint8Array(12)); for (const [box, y] of [[0, 'Seiten'], [12, 'Seiten']] as const) { for (const t of [0, 1, 2, 3, 8, 9, 10, 11]) expect(seen[box + t], `${y} ${box + t}`).toBe(1); } expect([seen[16], seen[17]]).toEqual([1, 1]); expect([seen[6], seen[7]], 'Boden').toEqual([0, 0]);
    const k = keepFaces(g, encode(seen)); expect(k.index!.count / 3).toBe(seen.reduce((a, b) => a + b, 0)); expect(k.attributes.position!.count).toBeLessThan(g.attributes.position!.count); expect(k.boundingBox!.max.y).toBeCloseTo(2);
  });
  it('was sich im Shader bewegt, bleibt ganz und verdeckt nichts', () => { const g = pile(), n = g.attributes.position!.count, mat = new Float32Array(n * 4); for (let i = 0; i < 48; i++) mat[i * 4 + 1] = 0.5; g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); const seen = seenFaces(g, EYES, 8, 96); expect(seen.slice(0, 24).every((v) => v === 1)).toBe(true); expect([seen[28], seen[29]], 'das Brett liegt frei').toEqual([1, 1]); });
  it('die Liste passt zu den Modellen: Die meisten Einträge der Frostkrone greifen, und gekippt zählt sie nicht', () => {
    const { ctx } = stage('frostcrown'), hits = (['i_secret', 'i_chest', 'i_firebowl', 'i_blood', 'i_stall'] as const).filter((k) => { const g = propGeometry(k, k === 'i_secret' ? 1 : 0, ctx.theme), s = propSeen(g); return s !== g && s.index!.count < g.index!.count; }); expect(hits.length, `nach geänderten Modellen: node src/render/dev/verdeckt.mjs (${hits})`).toBeGreaterThanOrEqual(3);
    expect(upright(new THREE.Matrix4().makeRotationY(2).elements)).toBe(true); expect(upright(new THREE.Matrix4().makeRotationX(0.4).elements)).toBe(false); expect(upright(new THREE.Matrix4().makeScale(1.4, 0.7, 1.4).elements)).toBe(true);
  });
});

describe('Kontur im Sichtfenster', () => {
  it('lässt kein Dreieck weg, das ein Fenster berührt, und die meisten anderen schon', () => {
    const { ctx } = stage('woods'), u = oneWindow(), cut = new SightCut(u), eye = new THREE.PerspectiveCamera(35, 0.517, 1, 160); let kept = 0, all = 0, hits = 0;
    for (const [n, [kind, x, z]] of ([['tree_giant', 1.2, 1.4], ['i_shrine', 0.6, 0.9], ['tree_twisted', -2, 2]] as const).entries()) {
      const g = propGeometry(kind, 0, ctx.theme);
      const m = new THREE.Matrix4().makeRotationY(n).setPosition(20 + x, 0, 20 + z); eye.position.set(20 + 12.8, 25.8, 20 + 12.8); eye.lookAt(20, 0.7, 20); eye.updateMatrixWorld();
      const c = new THREE.Vector3(20, 0.9, 20).applyMatrix4(eye.matrixWorldInverse), d = -c.z; u.uWinA.value[0]!.set(c.x / d, c.y / d, d / 2.1, d / 2.6); u.uWinB.value[0]!.set(Math.SQRT1_2, Math.SQRT1_2, 40 * Math.SQRT1_2 + 0.14, 1);
      cut.begin(); const out = cut.of(g, m, eye), has = new Set<string>(), P = new THREE.Vector3(), V = new THREE.Vector3(), ix = g.index!; if (out) for (let i = 0; i < out.drawRange.count; i += 3) has.add([0, 1, 2].map((k) => out.index!.getX(i + k)).join());
      for (let i = 0; i < ix.count; i += 3) { const v = [0, 1, 2].map((k) => ix.getX(i + k)); let hit = false; for (const [a, b] of [[1, 0], [0, 1], [0, 0], [1 / 3, 1 / 3]] as const) { P.set(0, 0, 0); [a, b, 1 - a - b].forEach((q, k) => P.addScaledVector(V.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, v[k]!), q)); P.applyMatrix4(m); const s = (P.x + P.z) * Math.SQRT1_2 - u.uWinB.value[0]!.z + 0.5 * Math.max(0, P.y - 1); V.copy(P).applyMatrix4(eye.matrixWorldInverse); const e = Math.min(1 - Math.hypot((V.x / -V.z - c.x / d) * (d / 2.1), (V.y / -V.z - c.y / d) * (d / 2.6)), s * 4); if (e >= -0.25) hit = true; } if (hit) { hits++; expect(has.has(v.join())).toBe(true); } }
      kept += has.size; all += ix.count / 3;
    } expect(hits).toBeGreaterThan(100); expect(kept).toBeLessThan(all * 0.8);
  });
  it('zwei gleiche Dinge bekommen eigene Ausschnitte, und mit dem Modell verschwinden sie', () => {
    const { ctx } = stage('woods'), u = oneWindow(), cut = new SightCut(u), g = propGeometry('i_shrine', 0, ctx.theme).clone(), eye = new THREE.PerspectiveCamera(35, 1, 1, 160); eye.position.set(0, 20, 14); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(); const d = eye.position.length(); u.uWinA.value[0]!.set(0, 0, d / 2.5, d / 2.5); u.uWinB.value[0]!.set(0, 1, -2, 1);
    cut.begin(); const a = cut.of(g, new THREE.Matrix4(), eye)!, b = cut.of(g, new THREE.Matrix4().setPosition(0.8, 0, 0), eye)!; expect(a).not.toBe(b); expect(a.attributes.position).toBe(g.attributes.position); expect(cut.of(g, new THREE.Matrix4().setPosition(30, 0, 0), eye)).toBeNull(); let gone = 0; a.addEventListener('dispose', () => gone++); b.addEventListener('dispose', () => gone++); g.dispose(); expect(gone).toBe(2); expect(Object.keys(a.attributes), 'die Punkte gehören dem Modell').toEqual([]);
  });
});
