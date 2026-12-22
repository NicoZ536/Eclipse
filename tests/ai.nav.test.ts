import { describe, expect, it } from 'vitest';
import './helpers';
import { arenaWorld, hero } from './ai.bot';
import { run, world } from './helpers';
import { navOf } from '../src/sim/ai/nav';
import { dist } from '../src/core/math';
import type { World } from '../src/sim/World';

/** Trennwand bei x = 40 mit Durchgang [z0, z1) */
const wall = (w: World, z0: number, z1: number) => { for (let z = 0; z < w.map.h; z++) if (z < z0 || z >= z1) w.map.solid[z * w.map.w + 40] = 1; };
const setup = (z0: number, z1: number) => { const w = arenaWorld({ r: 16 }); wall(w, z0, z1); w.map.spawn = { x: 46, z: 35, facing: 0 }; return { w, p: hero(w, 'guardian', 1) }; };

describe('KI: Wegfindung', () => {
  it('führt Gegner um eine Mauer herum zum Helden', () => {
    const { w, p } = setup(45, 49), e = w.spawnEnemy('lost', 32, 30); e.mem.alert = true; let reached = false;
    for (let i = 0; i < 60 * 14 && !reached; i++) { w.step(); w.drain(); p.hp = p.stats.maxHp; reached = dist(e.x, e.z, p.x, p.z) < 6 && e.x > 41; } expect(reached).toBe(true);
  });
  it('schickt große Gegner nicht durch zu enge Lücken', () => { const { w } = setup(34, 35), n = navOf(w); expect(n.pathLength(32, 30, 46, 35, 1.3)).toBe(Infinity); expect(n.pathLength(32, 30, 46, 35, 0.4)).toBeLessThan(30); });
  it('beachtet geschlossene Tore und bemerkt das Öffnen', () => {
    const { w } = setup(33, 37); w.state.gates.push({ id: 999, x: 40.5, z: 35, rot: Math.PI / 2, len: 5, closed: true, look: 'portcullis' }); w.step(); expect(navOf(w).pathLength(34, 35, 46, 35, 0.45)).toBe(Infinity);
    w.state.gates[0]!.closed = false; w.step(); expect(navOf(w).pathLength(34, 35, 46, 35, 0.45)).toBeLessThan(16);
  });
  it('teilt Flussfelder: viele Gegner lösen wenige Berechnungen aus', () => {
    const { w, p } = setup(45, 49); for (let i = 0; i < 30; i++) w.spawnEnemy('lost', 30 + (i % 6), 28 + Math.floor(i / 6)).mem.alert = true;
    for (let i = 0; i < 180; i++) { p.hp = p.stats.maxHp; w.step(); w.drain(); } expect(navOf(w).rebuilds).toBeLessThan(60);
  });
  it('erreicht auf erzeugten Karten jeden Kampfraum', () => {
    for (const seed of [1, 7, 99]) { const { w, p } = world({ seed, empty: true }), n = navOf(w); for (const r of w.map.rooms) { const s = w.freeSpot(r.x, r.z, 0.5); let x = p.x, z = p.z, steps = 0; while (dist(x, z, s.x, s.z) > 1 && steps++ < 400) { const g = w.map.rooms.filter((q) => q.id <= r.id && q.x > x + 2)[0] ?? s, wp = n.waypoint(x, z, g === s ? s.x : g.x, g === s ? s.z : g.z, 0.45); if (!wp) break; const d = Math.max(0.01, dist(x, z, wp.x, wp.z)), k = Math.min(1, 2 / d); x += (wp.x - x) * k; z += (wp.z - z) * k; w.state.tick++; n.sync(w); } expect(dist(x, z, s.x, s.z), `Raum ${r.id}, Startwert ${seed}`).toBeLessThan(2.5); } }
  });
  it('bleibt mit 40 Akteuren unter 3 ms je Tick', () => {
    const w = arenaWorld({ r: 20 }), p = hero(w, 'guardian', 1); for (let i = 0; i < 38; i++) w.spawnEnemy((['lost', 'shadow_hunter', 'mist_witch', 'ruin_archer', 'cursed_knight'] as const)[i % 5]!, 30 + (i % 8) * 2.4, 26 + Math.floor(i / 8) * 3).mem.alert = true; w.addCompanion(p.id, 'c_arcanist', 1);
    p.stats.maxHp = p.hp = 1e6; run(w, 1); const t0 = performance.now(); run(w, 5); expect((performance.now() - t0) / 300).toBeLessThan(3);
  });
});
