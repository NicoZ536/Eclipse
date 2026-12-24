/** Kuschel und Gizmo: heile Modelle, richtige Größenverhältnisse, jede Haltung und Handlung ohne Sprünge und mit den Füßen auf dem Boden. */
import './packs.all';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { moodOf, type CatAct, type CatPose } from '../src/render/figures/models/cats_mood';
import { qualityFor } from '../src/render/quality';

const CATS = ['npc_cat_kuschel', 'npc_cat_gizmo'] as const, POSES: CatPose[] = ['sit', 'loaf', 'sphinx', 'stand', 'side', 'curl', 'belly', 'stretch', 'arch', 'crouch'], ACTS: CatAct[] = ['', 'wash', 'mate', 'bib', 'scratch', 'yawn', 'knead', 'rub', 'sniff', 'shake', 'blink', 'meow'];
const box = (id: string) => { const g = figureModel(id, null, 1).geometry; g.computeBoundingBox(); return g.boundingBox!; };
const cat = (id: string) => { const a = { ...IDLE_ACTOR, id: 7, kind: 'npc', defId: id, npc: id, hp: 100, stats: { maxHp: 100 }, x: 0, z: 0, mem: {} } as unknown as Actor; return { a, m: moodOf(a), f: createFigure(a, qualityFor('high')) }; };
function bones(f: { root: THREE.Object3D }) { let s: THREE.SkinnedMesh | undefined; f.root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) s ??= o as THREE.SkinnedMesh; }); f.root.updateMatrixWorld(true); return s!.skeleton.bones.map((b) => b.getWorldPosition(new THREE.Vector3())); }

describe('Kuschel und Gizmo', () => {
  it.each(CATS)('%s: gültige Flächen, im Spiel nicht zu viele', (id) => {
    const g = figureModel(id, null, 0.8).geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), w = g.getAttribute('skinWeight'); expect((g.userData.body as number) / 3).toBeLessThan(9000);
    for (let i = 0; i < p.count; i++) { if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i) + n.getX(i) + n.getY(i) + n.getZ(i))) throw new Error(`Punkt ${i}`); if (Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) > 0.01) throw new Error(`Gewicht ${i}`); }
  });
  it('Kuschel ist größer, Gizmo massiger', () => { const [k, g] = CATS.map((id) => box(id)), high = (b: THREE.Box3) => b.max.y - b.min.y, wide = (b: THREE.Box3) => (b.max.x - b.min.x) / (b.max.y - b.min.y); expect(high(k!)).toBeGreaterThan(high(g!)); expect(wide(g!)).toBeGreaterThan(wide(k!)); });
  it.each(CATS)('%s: jede Haltung und Handlung bleibt heil und springt nicht', (id) => {
    const { a, m, f } = cat(id); for (let i = 0; i < 30; i++) f.update(a, 1 / 60, null as never); let was = bones(f), worst = 0, at = '', low = 9;
    const go = (name: string, n: number) => { for (let i = 0; i < n; i++) { f.update(a, 1 / 60, null as never); const now = bones(f); now.forEach((v, j) => { if (!Number.isFinite(v.x + v.y + v.z) || v.length() > 3) throw new Error(`${name}: Knochen ${j}`); const d = v.distanceTo(was[j]!); if (d > worst) { worst = d; at = `${name} ${j}`; } low = Math.min(low, v.y); }); was = now; } };
    for (const p of POSES) { m.pose = p; go(p, 75); } m.pose = 'sit'; for (const x of ACTS) { m.act = x; go(x || 'ruhig', 60); } m.act = ''; m.pet = 1; go('gestreichelt', 90); m.pet = 0; go('danach', 60);
    expect(worst, at).toBeLessThan(0.16); expect(low).toBeGreaterThan(-0.12);
  }, 60_000);
});
