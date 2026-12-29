/** Bewohner an ihren echten Modellen: Köpfe in der Spielansicht, Umfang und Ruhegesten der Inselbewohner. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { qualityFor } from '../src/render/quality';
import { createNpcFigure, figureModel } from '../src/render/figures';
import { B } from '../src/render/figures/core/rig';
import type { RiggedFigure } from '../src/render/figures/figure';
import { npcFigure } from '../src/render/environment/objects/npc';
import '../src/render/environment'; // trägt die Figuren ein

const FOLK = ['swantje', 'onno'] as const, V = () => new THREE.Vector3(), tris = (id: string, detail: number) => (figureModel(id, null, detail).geometry.userData.body as number) / 3, body = (g: THREE.BufferGeometry) => g.userData.body as number;

describe('Vereinfachte Bewohner', () => {
  it('Gesichter behalten Brauen und Lippen, Nahtpunkte ihren Knochen', () => {
    for (const id of ['npc_veyra', 'npc_talla']) {
      const m = figureModel(id, null, 0.78), head = m.rig.id('head'), points = (g: THREE.BufferGeometry) => { const p = g.getAttribute('position'), c = g.getAttribute('color'), b = g.getAttribute('skinIndex'), x = g.index!, used = new Set<number>(); for (let i = 0; i < body(g); i++) if (b.getX(x.getX(i)) === head) used.add(x.getX(i)); return [...used].map((i) => [p.getX(i), p.getY(i), p.getZ(i), c.getX(i), c.getY(i), c.getZ(i)]); };
      const thin = points(m.geometry), lost = points(m.solid!).filter((a) => !thin.some((b) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) < 0.05 && Math.abs(a[3]! - b[3]!) + Math.abs(a[4]! - b[4]!) + Math.abs(a[5]! - b[5]!) < 0.15)); expect(lost.length, `${id}: Kopfpunkte ohne Entsprechung gleicher Farbe`).toBe(0);
      const bones = (g: THREE.BufferGeometry) => { const b = g.getAttribute('skinIndex'), s = new Set<number>(); for (let i = 0; i < b.count; i++) s.add(b.getX(i)); return s.size; }; expect(bones(m.geometry), id).toBe(bones(m.solid!));
    }
  });
});

describe('Bewohner der Inseln', () => {
  const live = (id: string) => { const f = createNpcFigure(id, qualityFor('high')); f.tick(1 / 60); return f as unknown as Pick<RiggedFigure, 'tick' | 'dispose'> & { S: { p: THREE.Vector3[] }; gesture: unknown; gestAt: number; time: number }; };
  it.each(FOLK)('%s: die Kennung findet die Figur, Umfang wie die übrigen Bewohner', (id) => { expect(npcFigure(id, qualityFor('low'))).not.toBeNull(); expect(figureModel('npc_' + id, null, 1).key).toBe('npc_' + id); expect(tris('npc_' + id, 1)).toBeLessThan(15000); expect(tris('npc_' + id, 0.78)).toBeLessThanOrEqual(10000); // Vorgabe für Bewohner; früher galt der Bauplan von Brannoc als Maß
    expect(tris('npc_' + id, 1)).toBeGreaterThan(4000); expect(figureModel('npc_' + id, null, 1).rig.names.length).toBeLessThan(128); });
  it.each(FOLK)('%s hat drei eigene Ruhegesten, sie laufen im Stand ab und führen zurück', (id) => {
    const rest = figureModel('npc_' + id, null, 1).rest!; expect(rest.length).toBeGreaterThanOrEqual(3); for (const m of rest) { expect(m.o!.dur!).toBeGreaterThan(2); expect(m.k.every((k) => k.u >= 0 && k.u <= 1)).toBe(true); }
    const f = live(id); f.gestAt = f.time; let n = 0; const low = V().setScalar(1e9), high = V().setScalar(-1e9); for (let i = 0; i < 500; i++) { f.tick(1 / 60); if (f.gesture) n++; for (const b of [B.head, B.handL, B.handR]) { const q = f.S.p[b]!; expect(Number.isFinite(q.x + q.y + q.z)).toBe(true); low.min(q); high.max(q); } } expect(n).toBeGreaterThan(60); f.dispose();
  });
});

describe('Dorfleute in Gewerbekleidung', () => {
  /** Punkte der angelegten Kleidung: alles, was der unbekleidete Leib derselben Person nicht hat */
  const worn = (id: string, plain: string) => { const at = (key: string) => { const p = figureModel(key, null, 1).geometry.getAttribute('position'); return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)] as const); }, name = (q: readonly number[]) => q.map((x) => x.toFixed(4)).join(), own = new Set(at(plain).map(name)); return at(id).filter((q) => !own.has(name(q))); };
  it.each([['npc_woodcutter_cellar', 'npc_woodcutter'], ['npc_woodcutter_cellar1', 'npc_woodcutter1'], ['npc_woodcutter_pilgrim2', 'npc_woodcutter2'], ['npc_woodcutter_scout', 'npc_woodcutter'], ['npc_kid_cellar', 'npc_kid']])('%s: Der Umhang hängt hinter den Armen, sie gehen nicht hindurch', (id, plain) => {
    const m = figureModel(id, null, 1), low = worn(id, plain).filter((q) => q[1] < m.rig.at('handL')[1] + 0.25 && q[1] > 0.2); expect(low.length, 'Punkte des Umhangs').toBeGreaterThan(20); expect(Math.max(...low.map((q) => q[2])), 'vorderster Punkt').toBeLessThan(0);
  });
  it.each([['npc_woodcutter_fisher', 'npc_woodcutter'], ['npc_woodcutter_fisher1', 'npc_woodcutter1'], ['npc_woodcutter_fisher2', 'npc_woodcutter2']])('%s: Das Seil liegt am Leib an, statt davor zu schweben', (id, plain) => {
    const mid = (l: (readonly number[])[], g: number) => Math.max(...l.filter((q) => q[1]! > 1.12 && q[1]! < 1.3 && Math.abs(q[0]!) < 0.12).map((q) => q[2]! * g)), p = figureModel(plain, null, 1).geometry.getAttribute('position'), trunk = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]), rope = worn(id, plain);
    for (const g of [1, -1]) { const gap = mid(rope, g) - mid(trunk, g); expect(gap, g > 0 ? 'vorn' : 'hinten').toBeGreaterThan(-0.02); expect(gap, g > 0 ? 'vorn' : 'hinten').toBeLessThan(0.05); }
  });
});
