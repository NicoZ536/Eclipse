/** Modellbau in Schritten: gleiches Ergebnis wie am Stück, jederzeit abkürzbar, Vorbau und Hochladen verteilt über die Bilder. */
import './packs.all'; // bewusst ohne ./modelle.dateien: Geprüft wird der Bau der Baupläne in Schritten; Körper aus Dateien entstehen in imported.ts, und ihre Schritte prüft tests/modelle.laden.test.ts
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import { createWorldUniforms } from '../src/render/core/world';
import { figureModel, figureModelSteps } from '../src/render/figures';
import { shadowGeometry } from '../src/render/figures/core/shadow';
import { hypot3, KeyTable } from '../src/render/figures/core/tables';
import type { RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { FigureStage } from '../src/render/stage';
import { Uploads } from '../src/render/warm';
import { Regions } from '../src/sim/registry';
import { setupFor, world } from './helpers';

const same = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => { expect(a.userData.body).toBe(b.userData.body); expect(Buffer.from(a.index!.array.buffer).equals(Buffer.from(b.index!.array.buffer))).toBe(true); for (const k in b.attributes) { const p = a.getAttribute(k).array, q = b.getAttribute(k).array; expect(p.length, k).toBe(q.length); expect(Buffer.from(p.buffer, p.byteOffset, p.byteLength).equals(Buffer.from(q.buffer, q.byteOffset, q.byteLength)), k).toBe(true); } };

describe('Rechenhilfen', () => {
  it('hypot3 trifft Math.hypot auf das Bit', () => { let s = 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5; for (let i = 0; i < 2e5; i++) { const k = 10 ** (rnd() * 16), x = rnd() * k, y = i % 7 ? rnd() * k : 0, z = i % 3 ? rnd() : Math.fround(rnd()); if (hypot3(x, y, z) !== Math.hypot(x, y, z)) throw new Error(`${x} ${y} ${z}`); } expect(hypot3(0, 0, 0)).toBe(0); expect(hypot3(NaN, 1, 1)).toBeNaN(); });
  it('Zahlentabelle zählt neue Schlüssel fort und vergisst beim Leeren', () => { const t = new KeyTable(1000), m = new Map<number, number>(); for (let i = 0; i < 3000; i++) { const k = ((i * 7919) % 1000) * 4294967296; if (!m.has(k)) m.set(k, m.size); expect(t.id(k)).toBe(m.get(k)); } expect(t.size).toBe(m.size); t.clear(); expect(t.size).toBe(0); expect(t.id(5)).toBe(0); expect(t.id(2 ** 52)).toBe(1); expect(t.id(5)).toBe(0); });
});
describe('Bau in Schritten', () => {
  for (const id of ['lost', 'thorn_beast', 'eclipse_heart', 'spirit_guard']) it(`${id}: Schritt für Schritt wie am Stück`, () => {
    const g = figureModelSteps(id, null, 0.65 + 1e-9); let n = 0, r = g.next(); while (!r.done) { n++; r = g.next(); } const a = r.value, b = figureModel(id, null, 0.65); expect(n).toBeGreaterThan(40);
    same(a.geometry, b.geometry); if (b.far) { same(a.far!, b.far); same(a.solid!, b.solid!); }
  });
  it('wird ein halb gebautes Modell gebraucht, ist es sofort fertig und bleibt dasselbe', () => {
    const g = figureModelSteps('mist_witch', null, 0.65 + 2e-9); for (let i = 0; i < 30; i++) expect(g.next().done).toBe(false); const m = figureModel('mist_witch', null, 0.65 + 2e-9); expect(m.far!.index!.count).toBeGreaterThan(300); const r = g.next(); expect(r.done).toBe(true); expect(r.value).toBe(m); same(m.geometry, figureModel('mist_witch', null, 0.65).geometry);
  });
  it('das Schattennetz trägt nur seine eigenen Punkte und bleibt dicht an der Vorlage', () => {
    for (const id of ['lost', 'thorn_beast', 'npc_brannoc']) {
      const m = figureModel(id, null, 0.65), full = m.solid!, own = shadowGeometry(full, m.height), P = full.getAttribute('position'), Q = own.getAttribute('position'), used = new Set(own.index!.array); expect(used.size, id).toBe(Q.count); expect(Q.count, id).toBeLessThan(P.count * 0.2);
      // Jeder Punkt liegt an der alten Oberfläche (gemessen zum nächsten ihrer Punkte), und der Umriss schrumpft nicht: Höhe und Breite bleiben auf wenige Zentimeter gleich
      const near = (i: number) => { let d = Infinity; for (let v = 0; v < P.count; v++) d = Math.min(d, Math.hypot(P.getX(v) - Q.getX(i), P.getY(v) - Q.getY(i), P.getZ(v) - Q.getZ(i))); return d; }; for (let i = 0; i < Q.count; i += 7) expect(near(i), `${id} Punkt ${i}`).toBeLessThan(0.12);
      const body = new THREE.Box3(), cast = new THREE.Box3().setFromBufferAttribute(Q as THREE.BufferAttribute), V = new THREE.Vector3(); for (let i = 0; i < (full.userData.body as number); i++) body.expandByPoint(V.fromBufferAttribute(P, full.index!.getX(i))); for (const k of ['x', 'y', 'z'] as const) { expect(Math.abs(cast.max[k] - body.max[k]), `${id} ${k}`).toBeLessThan(0.08); expect(Math.abs(cast.min[k] - body.min[k]), `${id} ${k}`).toBeLessThan(0.08); }
      // Knochen und Gewichte gehören zusammen
      const W = own.getAttribute('skinWeight'); for (let i = 0; i < W.count; i++) expect(W.getX(i) + W.getY(i) + W.getZ(i) + W.getW(i)).toBeCloseTo(1, 1);
    }
  });
});
describe('Vorbau und Hochladen', () => {
  const run = (heroes: number) => {
    const { w, p } = world({ empty: true }); for (const c of (['shade', 'arcanist', 'soulcaller'] as const).slice(0, heroes - 1)) w.addPlayer(setupFor(c)); const q = qualityFor('medium'), scene = new THREE.Scene(), stage = new FigureStage(scene, createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1 } as unknown as GameSession;
    const sent: THREE.BufferGeometry[] = [], step = (n: number) => { for (let i = 0; i < n; i++) { w.state.tick++; stage.sync(s, 1 / 30); for (const o of scene.children) if (o instanceof THREE.SkinnedMesh) sent.push(o.geometry); } }; return { w, p, stage, scene, sent, step };
  };
  it('nach wenigen Sekunden stehen alle Gegner des Gebiets samt Schatten- und Gruppennetz auf der Grafikkarte, je Bild höchstens ein Netz', () => {
    const t = run(4); t.stage.preload('woods'); let n = 0; do { const before = t.sent.length; t.step(1); expect(t.sent.length - before).toBeLessThanOrEqual(1); } while (++n < 5000 && (t.stage as unknown as { queue: unknown }).queue); t.step(60);
    expect(new Set(t.sent).size).toBe(t.sent.length); expect(t.scene.children.some((o) => o instanceof THREE.SkinnedMesh)).toBe(false); const r = Regions.get('woods');
    for (const id of [...r.enemies.map((e) => e.id), r.boss!]) { const m = figureModel(id, null, id === r.boss ? 0.78 : 0.65); for (const g of [m.geometry, m.far!, shadowGeometry(m.solid!, m.height)]) expect(t.sent, id).toContain(g); expect(t.sent.length).toBeGreaterThan(r.enemies.length * 4); }
    const a = t.w.spawnEnemy(r.enemies[0]!.id, t.p.x + 2, t.p.z, { level: 5, roomId: -1 }); t.step(1); expect(t.sent).toContain((t.stage.figs.get(a.id) as RiggedFigure).model.geometry);
  });
  it('der Träger zeichnet genau ein Dreieck und gibt das Netz unverändert zurück', () => {
    const scene = new THREE.Scene(), u = new Uploads(scene), g = figureModel('lost', null, 0.65).geometry; u.add(g); u.add(g); expect(u.next()).toBe(true); const c = scene.children[0] as THREE.SkinnedMesh; expect(c.geometry).toBe(g); c.onBeforeRender(null!, null!, null!, g, null!, null!); expect(g.drawRange.count).toBe(3); c.onAfterRender(null!, null!, null!, g, null!, null!); expect(g.drawRange.count).toBe(Infinity); expect(c.castShadow).toBe(false); expect(u.next()).toBe(false); expect(scene.children).toHaveLength(0);
  });
});
