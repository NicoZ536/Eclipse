/** Kuschel und Gizmo: heile Modelle, richtige Größenverhältnisse, jede Haltung und Handlung ohne Sprünge und mit den Füßen auf dem Boden. */
import './packs.all';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { moodOf, type CatAct, type CatPose } from '../src/render/figures/models/cats_mood';
import { CAT } from '../src/render/figures/models/cats_pose';
import { qualityFor } from '../src/render/quality';

const CATS = ['npc_cat_kuschel', 'npc_cat_gizmo'] as const, POSES: CatPose[] = ['sit', 'loaf', 'sphinx', 'stand', 'side', 'curl', 'belly', 'stretch', 'arch', 'crouch'], ACTS: CatAct[] = ['', 'wash', 'mate', 'bib', 'scratch', 'yawn', 'knead', 'rub', 'sniff', 'shake', 'blink', 'meow'];
const box = (id: string) => { const g = figureModel(id, null, 1).geometry; g.computeBoundingBox(); return g.boundingBox!; };
const cat = (id: string) => { const a = { ...IDLE_ACTOR, id: 7, kind: 'npc', defId: id, npc: id, hp: 100, stats: { maxHp: 100 }, x: 0, z: 0, mem: {} } as unknown as Actor; return { a, m: moodOf(a), f: createFigure(a, qualityFor('high')) }; };
type Posed = { S: { p: THREE.Vector3[]; q: THREE.Quaternion[] }; root: THREE.Object3D };
/** Knochenlagen im Spiel, m. Figuren haben keine Szenenknoten; ihre Lage steht im Knochenzustand. */
const bones = (f: unknown) => { const { S, root } = f as Posed; root.updateMatrixWorld(true); return S.p.map((v) => v.clone().applyMatrix4(root.matrixWorld)); };

describe('Kuschel und Gizmo', () => {
  it.each(CATS)('%s: gültige Flächen, im Spiel nicht zu viele', (id) => {
    const g = figureModel(id, null, 0.8).geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), w = g.getAttribute('skinWeight'); expect((g.userData.body as number) / 3).toBeLessThan(9000);
    for (let i = 0; i < p.count; i++) { if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i) + n.getX(i) + n.getY(i) + n.getZ(i))) throw new Error(`Punkt ${i}`); if (Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) > 0.01) throw new Error(`Gewicht ${i}`); }
  });
  it('Kuschel ist größer, Gizmo massiger', () => { const [k, g] = CATS.map((id) => box(id)), size = (id: string) => figureModel(id, null, 1).size ?? 1, high = (b: THREE.Box3) => b.max.y - b.min.y, wide = (b: THREE.Box3) => (b.max.x - b.min.x) / (b.max.y - b.min.y); expect(high(k!) * size(CATS[0])).toBeGreaterThan(high(g!) * size(CATS[1]) * 1.05); expect(wide(g!)).toBeGreaterThan(wide(k!)); });
  it.each(CATS)('%s: jede Haltung und Handlung bleibt heil und springt nicht', (id) => {
    const { a, m, f } = cat(id); for (let i = 0; i < 30; i++) f.update(a, 1 / 60, null as never); let was = bones(f), worst = 0, at = '', low = 9;
    const go = (name: string, n: number) => { for (let i = 0; i < n; i++) { f.update(a, 1 / 60, null as never); const now = bones(f); now.forEach((v, j) => { if (!Number.isFinite(v.x + v.y + v.z) || v.length() > 3) throw new Error(`${name}: Knochen ${j}`); const d = v.distanceTo(was[j]!); if (d > worst) { worst = d; at = `${name} ${j}`; } low = Math.min(low, v.y); }); was = now; } };
    for (const p of POSES) { m.pose = p; go(p, 75); } m.pose = 'sit'; for (const x of ACTS) { m.act = x; go(x || 'ruhig', 60); } m.act = ''; m.pet = 1; go('gestreichelt', 90); m.pet = 0; go('danach', 60);
    expect(worst, at).toBeLessThan(0.16); expect(low).toBeGreaterThan(-0.12);
  }, 60_000);
  it.each(CATS)('%s: der Schwanz sitzt fest am Leib und sinkt in keiner Haltung in den Boden', (id) => {
    const { a, m, f } = cat(id), { S, root } = f as unknown as Posed, { geometry: g, rig } = figureModel(id, null, 0.8), at = g.getAttribute('position'), ix = g.getAttribute('skinIndex'), wt = g.getAttribute('skinWeight'), first = rig.id('x_tail0'), last = first + CAT.tail.n - 1, v = new THREE.Vector3(), o = new THREE.Vector3(), tail: number[] = [];
    const share = (i: number, a0: number, a1: number) => { let on = 0; for (let k = 0; k < 4; k++) if (ix.getComponent(i, k) >= a0 && ix.getComponent(i, k) <= a1) on += wt.getComponent(i, k); return on; }, posed = (i: number) => { o.set(0, 0, 0); for (let k = 0; k < 4; k++) { const b = ix.getComponent(i, k), x = wt.getComponent(i, k); if (x > 0) o.addScaledVector(v.fromBufferAttribute(at, i).sub(new THREE.Vector3(...rig.pos.slice(b * 3, b * 3 + 3) as [number, number, number])).applyQuaternion(S.q[b]!).add(S.p[b]!), x); } return o; };
    for (let i = 0; i < at.count; i++) if (share(i, first, last) > 0.5) tail.push(i); expect(tail.length).toBeGreaterThan(100);
    // Die Wurzel gehört zur Haut des Leibs: Es gibt Punkte, die Becken und erstes Glied gemeinsam führen, rundherum
    const seam = []; for (let i = 0; i < at.count; i++) if (share(i, first, first) > 0.2 && share(i, rig.id('hips'), rig.id('hips')) > 0.2) seam.push(i); expect(seam.length).toBeGreaterThan(8);
    root.updateMatrixWorld(true); for (const p of POSES) { m.pose = p; for (let i = 0; i < 260; i++) f.update(a, 1 / 60, null as never); let low = 9; for (const i of tail) low = Math.min(low, posed(i).y); expect(low, `${p}: tiefster Punkt des Schwanzes`).toBeGreaterThan(-0.004); }
  }, 60_000);
});
