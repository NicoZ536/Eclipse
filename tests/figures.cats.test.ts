/** Kuschel und Gizmo: heile Modelle, richtige Größenverhältnisse, jede Haltung und Handlung ohne Sprünge und mit den Füßen auf dem Boden. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { moodOf, type CatAct, type CatPose } from '../src/render/figures/models/cats_mood';
import { TAIL } from '../src/render/figures/models/cats_skin';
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
  it.each(CATS)('%s: Kopf und Ohren behalten in jeder Haltung und Handlung ihre Größe', (id) => {
    const { a, m, f } = cat(id), { S } = f as unknown as Posed, model = figureModel(id, null, 1), g = model.solid ?? model.geometry, rig = model.rig, at = g.getAttribute('position'), ix = g.getAttribute('skinIndex'), wt = g.getAttribute('skinWeight'), index = g.index!, faces = g.userData.body as number, v = new THREE.Vector3();
    const main = (i: number) => { let best = 0; for (let k = 1; k < 4; k++) if (wt.getComponent(i, k) > wt.getComponent(i, best)) best = k; return ix.getComponent(i, best); };
    const rest = (i: number) => new THREE.Vector3().fromBufferAttribute(at, i), scales = (f as unknown as { S: { s: number[] } }).S.s;
    const posed = (i: number) => { const o = new THREE.Vector3(); for (let k = 0; k < 4; k++) { const b = ix.getComponent(i, k), w = wt.getComponent(i, k); if (w > 0) o.addScaledVector(v.fromBufferAttribute(at, i).sub(new THREE.Vector3(rig.pos[b * 3], rig.pos[b * 3 + 1], rig.pos[b * 3 + 2])).multiplyScalar(scales[b] ?? 1).applyQuaternion(S.q[b]!).add(S.p[b]!), w); } return o; };
    const skin = (list: number[], where: (i: number) => THREE.Vector3) => { let sum = 0; for (const t of list) { const o = where(index.getX(t)); sum += where(index.getX(t + 1)).sub(o).cross(where(index.getX(t + 2)).sub(o)).length() / 2; } return sum; };
    for (const bone of ['x_earL', 'x_earR', 'head']) {
      const list: number[] = []; for (let t = 0; t < faces; t += 3) if (main(index.getX(t)) === rig.id(bone)) list.push(t); expect(list.length, bone).toBeGreaterThan(50); const whole = skin(list, rest);
      const check = (name: string) => { const r = skin(list, posed) / whole; expect(r, `${bone} bei ${name}`).toBeGreaterThan(0.9); expect(r, `${bone} bei ${name}`).toBeLessThan(1.1); };
      const go = (name: string) => { for (let i = 0; i < 180; i++) { f.update(a, 1 / 60, null as never); if (i % 20 === 19) check(name); } };
      for (const p of POSES) { m.pose = p; go(p); } m.pose = 'sit'; for (const x of ACTS) { m.act = x; go(x || 'ruhig'); } m.act = ''; m.pet = 1; go('gestreichelt'); m.pet = 0;
    }
  }, 60_000);
  it.each(CATS)('%s: jede Pfote ruht auf dem Boden, keine schwebt oder steckt darin', (id) => {
    const model = figureModel(id, null, 0.8), g = model.geometry, rig = model.rig, at = g.getAttribute('position'), ix = g.getAttribute('skinIndex'), wt = g.getAttribute('skinWeight'), paws = ['x_handL', 'x_handR', 'x_toeL', 'x_toeR'].map((n) => ({ n, b: rig.id(n), points: [] as number[] }));
    for (let i = 0; i < at.count; i++) for (const p of paws) for (let k = 0; k < 4; k++) if (ix.getComponent(i, k) === p.b && wt.getComponent(i, k) > 0.5) p.points.push(i);
    const v = new THREE.Vector3(), o = new THREE.Vector3(), low = (S: Posed['S'], points: number[]) => { let y = 9; for (const i of points) { o.set(0, 0, 0); for (let k = 0; k < 4; k++) { const b = ix.getComponent(i, k), w = wt.getComponent(i, k); if (w > 0) o.addScaledVector(v.set(at.getX(i) - rig.pos[b * 3]!, at.getY(i) - rig.pos[b * 3 + 1]!, at.getZ(i) - rig.pos[b * 3 + 2]!).applyQuaternion(S.q[b]!).add(S.p[b]!), w); } y = Math.min(y, o.y); } return y; };
    for (const pose of ['stand', 'sit', 'crouch', 'loaf', 'sphinx', 'arch', 'long', 'stretch', 'side', 'curl'] as const) {
      const { a, m, f } = cat(id), S = (f as unknown as Posed).S; m.pose = pose; for (let i = 0; i < 300; i++) f.update(a, 1 / 60, null as never);
      // Seitlich und eingerollt liegen Pfoten auch aufeinander; ab und zu setzt er im Sitzen eine um, deshalb zählt der tiefste Stand einer Sekunde
      const least = paws.map(() => 9); for (let i = 0; i < 60; i++) { f.update(a, 1 / 60, null as never); if (i % 6 === 0) paws.forEach((p, n) => { least[n] = Math.min(least[n]!, low(S, p.points)); }); }
      paws.forEach((p, n) => { expect(p.points.length, p.n).toBeGreaterThan(20); expect(least[n], `${pose} ${p.n} steckt im Boden`).toBeGreaterThan(-0.004); if (pose !== 'side' && pose !== 'curl') expect(least[n], `${pose} ${p.n} schwebt`).toBeLessThan(0.004); });
    }
  }, 60_000);
  it.each(CATS)('%s: der Schwanz sitzt fest am Leib und sinkt in keiner Haltung in den Boden', (id) => {
    const { a, m, f } = cat(id), { S, root } = f as unknown as Posed, { geometry: g, rig } = figureModel(id, null, 0.8), at = g.getAttribute('position'), ix = g.getAttribute('skinIndex'), wt = g.getAttribute('skinWeight'), first = rig.id('x_tail0'), last = first + TAIL - 1, v = new THREE.Vector3(), o = new THREE.Vector3(), tail: number[] = [];
    const share = (i: number, a0: number, a1: number) => { let on = 0; for (let k = 0; k < 4; k++) if (ix.getComponent(i, k) >= a0 && ix.getComponent(i, k) <= a1) on += wt.getComponent(i, k); return on; }, posed = (i: number) => { o.set(0, 0, 0); for (let k = 0; k < 4; k++) { const b = ix.getComponent(i, k), x = wt.getComponent(i, k); if (x > 0) o.addScaledVector(v.fromBufferAttribute(at, i).sub(new THREE.Vector3(...rig.pos.slice(b * 3, b * 3 + 3) as [number, number, number])).applyQuaternion(S.q[b]!).add(S.p[b]!), x); } return o; };
    for (let i = 0; i < at.count; i++) if (share(i, first, last) > 0.5) tail.push(i); expect(tail.length).toBeGreaterThan(100);
    // Die Wurzel gehört zur Haut des Leibs: Es gibt Punkte, die Becken und erstes Glied gemeinsam führen, rundherum
    const seam = []; for (let i = 0; i < at.count; i++) if (share(i, first, first) > 0.2 && share(i, rig.id('hips'), rig.id('hips')) > 0.2) seam.push(i); expect(seam.length).toBeGreaterThan(8);
    root.updateMatrixWorld(true); for (const p of POSES) { m.pose = p; for (let i = 0; i < 260; i++) f.update(a, 1 / 60, null as never); let low = 9; for (const i of tail) low = Math.min(low, posed(i).y); expect(low, `${p}: tiefster Punkt des Schwanzes`).toBeGreaterThan(-0.004); }
  }, 60_000);
  it('Schwanz beim Laufen: Sieht er jemanden, steht er hoch, bei Gizmo kippt nur die Spitze von ihm aus nach rechts unten; sonst hängt er entspannt', () => {
    const look = (id: (typeof CATS)[number], glad: number, pace: number) => { const { a, m, f } = cat(id), { S } = f as unknown as Posed, first = figureModel(id, null, 0.8).rig.id('x_tail0'), n = TAIL, end = new THREE.Vector3(); m.pose = 'stand'; m.glad = glad; for (let i = 0; i < 240; i++) { a.z += pace / 60; a.pz = a.z; f.root.position.set(a.x, 0, a.z); f.update(a, 1 / 60, null as never); } const root = S.p[first]!, last = S.p[first + n - 1]!, high = Math.max(...Array.from({ length: n }, (_, i) => S.p[first + i]!.y)); end.set(0, 0, -1).applyQuaternion(S.q[first + n - 1]!); return { up: high - root.y, right: root.x - last.x, tip: end.y }; };
    const g = look('npc_cat_gizmo', 1, 0.8), k = look('npc_cat_kuschel', 1, 0.8); expect(g.up).toBeGreaterThan(0.15); expect(g.right, 'nach rechts').toBeGreaterThan(0.03); expect(g.tip, 'Spitze zeigt nach unten').toBeLessThan(-0.7); expect(k.up).toBeGreaterThan(0.17); expect(k.tip, 'Kuschel ohne Knick').toBeGreaterThan(-0.2); expect(Math.abs(k.right)).toBeLessThan(0.09);
    for (const id of CATS) { expect(look(id, 0, 0.8).up, `${id} sieht niemanden`).toBeLessThan(0.03); expect(look(id, 1, 0).up, `${id} steht nur da`).toBeLessThan(0.03); }
  }, 60_000);
  it('die Schwänze haben Gewicht: Nach dem Anhalten schwingen sie nach und kommen zur Ruhe, auch bei 20 Bildern je Sekunde', () => {
    const film = (id: string, fps: number, spin: number) => { const { a, m, f } = cat(id), { S } = f as unknown as Posed, tip = figureModel(id, null, 0.8).rig.id('x_tail0') + TAIL - 1, dt = 1 / fps; m.pose = 'stand'; let turn = 0;
      const go = (s: number, w: number, v: number) => { let sum = 0, most = 0; for (let i = 0; i < s * fps; i++) { turn += w * dt; a.x += Math.sin(turn) * v * dt; a.z += Math.cos(turn) * v * dt; f.root.position.set(a.x, 0, a.z); f.root.rotation.y = turn; f.update(a, dt, null as never); const p = S.p[tip]!; if (!Number.isFinite(p.x + p.y + p.z) || p.length() > 0.8) throw new Error(`${id} ${fps}: Schwanz fliegt davon`); sum += p.x; most = Math.max(most, Math.abs(p.x)); } return { mean: sum / (s * fps), most }; };
      go(2, 0, 0.8); /* sechs Wendungen aus verschiedenen Schritten heraus */ let turned = 0; for (let i = 0; i < 6; i++) { go(0.7 + i * 0.13, 0, 0.8); turned += go(0.8, spin, 0.4).mean / 6; } go(3, 0, 0); return { turned, still: go(1, 0, 0).most }; };
    // Links- und Rechtsdrehung im Vergleich: So hebt sich das Wiegen im Gang heraus
    for (const id of CATS) for (const fps of [120, 60, 20]) { const l = film(id, fps, 3), r = film(id, fps, -3); expect(Math.abs(l.turned - r.turned), `${id} ${fps}: zieht beim Drehen hinterher`).toBeGreaterThan(0.015); for (const x of [l, r]) expect(x.still, `${id} ${fps}: kommt zur Ruhe`).toBeLessThan(0.08); }
  }, 60_000);
});
