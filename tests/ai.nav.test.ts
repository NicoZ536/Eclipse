import { describe, expect, it } from 'vitest';
import './helpers';
import { arenaWorld, hero } from './ai.bot';
import { budget, cpuMs, run, world } from './helpers';
import { heading, Nav, navOf } from '../src/sim/ai/nav';
import { dist } from '../src/core/math';
import { integrate } from '../src/sim/movement';
import type { Actor } from '../src/contracts/sim';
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
  it('schickt Riesen um niedrige Bögen herum, kleinere Gegner hindurch', () => {
    const arch = (scale: number, kind: 'arch' | 'arch_broken' = 'arch') => { const w = arenaWorld({ r: 16 }); w.map = { ...w.map, props: [{ kind, x: 40, z: 35.5, rot: Math.PI / 2, scale, variant: 0, collide: 0.5 * scale }] }; return w; };
    const walk = (w: World, radius: number) => { const n = new Nav(w.map), a = { x: 33, z: 35.5, vx: 0, vz: 0, kx: 0, kz: 0, radius }; let side = 0; w.state.tick++; n.sync(w);
      for (let i = 0; i < 900 && dist(a.x, a.z, 47, 35.5) > 0.5; i++) { const p = n.waypoint(a.x, a.z, 47, 35.5, radius)!, d = dist(a.x, a.z, p.x, p.z) || 1; a.vx = ((p.x - a.x) / d) * 3; a.vz = ((p.z - a.z) / d) * 3; integrate(w.map, [], a, 1 / 60); if (Math.abs(a.x - 40) < 0.1) side = Math.abs(a.z - 35.5); } expect(dist(a.x, a.z, 47, 35.5), `Halbmesser ${radius}`).toBeLessThan(0.6); return side; };
    for (const scale of [1.2, 1.3]) { expect(walk(arch(scale), 1.3)).toBeGreaterThan(2); expect(walk(arch(scale), 0.45)).toBeLessThan(1); expect(walk(arch(scale), 0.69)).toBeLessThan(1); }
    expect(walk(arch(1.5), 1.3)).toBeLessThan(1); expect(walk(arch(1.4, 'arch_broken'), 1.3)).toBeLessThan(1);
    // Auch geradeaus geschoben kommt er nicht unter den Scheitel
    const w = arch(1.3), a = { x: 38, z: 35.5, vx: 4, vz: 0, kx: 0, kz: 0, radius: 1.3 }; for (let i = 0; i < 240; i++) { a.vx = 4; integrate(w.map, [], a, 1 / 60); } expect(a.x).toBeLessThan(39);
  });
  it('beachtet geschlossene Tore und bemerkt das Öffnen', () => {
    const { w } = setup(33, 37); w.state.gates.push({ id: 999, x: 40.5, z: 35, rot: Math.PI / 2, len: 5, closed: true, look: 'portcullis' }); w.step(); expect(navOf(w).pathLength(34, 35, 46, 35, 0.45)).toBe(Infinity);
    w.state.gates[0]!.closed = false; w.step(); expect(navOf(w).pathLength(34, 35, 46, 35, 0.45)).toBeLessThan(16);
  });
  it('lässt mittlere Gegner durch zwei Meter breite Türen, nicht durch ein Meter breite', () => { const n = navOf(setup(34, 36).w), m = navOf(setup(34, 35).w); expect(n.pathLength(32, 30, 46, 35, 0.6)).toBeLessThan(30); expect(m.pathLength(32, 30, 46, 35, 0.6)).toBe(Infinity); });
  it('sucht den Umweg, statt gegen eine nahe Wand zu drücken', () => { const { w } = setup(45, 49), p = navOf(w).waypoint(39.3, 35.5, 44, 35.5, 0.45)!; expect(p.x).toBeLessThan(40); expect(p.z).toBeGreaterThan(36); });
  it('verkeilt sich nicht zwischen Requisiten', () => {
    let stuck = 0; const w = arenaWorld({ r: 16 }), clean = w.map; for (let s = 0; s < 40; s++) { w.map = { ...clean, props: [] }; for (let i = 0; i < 70; i++) w.map.props.push({ kind: 'rock', x: w.rng.range(28, 52), z: w.rng.range(24, 46), rot: 0, scale: 1, variant: 0, collide: w.rng.range(0.3, 0.8) }); const n = new Nav(w.map); w.state.tick++; n.sync(w); const from = w.freeSpot(30, 30, 0.45), to = w.freeSpot(50, 42, 0.45); if (n.pathLength(from.x, from.z, to.x, to.z, 0.45) === Infinity) continue;
      const a = { ...from, vx: 0, vz: 0, kx: 0, kz: 0, radius: 0.45 }; for (let i = 0; i < 900 && dist(a.x, a.z, to.x, to.z) > 1; i++) { const p = n.waypoint(a.x, a.z, to.x, to.z, 0.45); if (p) { const d = dist(a.x, a.z, p.x, p.z) || 1; a.vx = ((p.x - a.x) / d) * 5; a.vz = ((p.z - a.z) / d) * 5; } integrate(w.map, [], a, 1 / 60); } if (dist(a.x, a.z, to.x, to.z) > 1) stuck++; } expect(stuck).toBeLessThanOrEqual(1);
  });
  it('teilt Flussfelder: viele Gegner lösen wenige Berechnungen aus', () => {
    const { w, p } = setup(45, 49); for (let i = 0; i < 30; i++) w.spawnEnemy('lost', 30 + (i % 6), 28 + Math.floor(i / 6)).mem.alert = true;
    for (let i = 0; i < 180; i++) { p.hp = p.stats.maxHp; w.step(); w.drain(); } expect(navOf(w).rebuilds).toBeLessThan(60);
  });
  it('führt auf erzeugten Karten durch jede offene Raumverbindung', () => {
    for (const seed of [1, 7, 99]) {
      const { w } = world({ seed, empty: true }), n = navOf(w), open = w.map.rooms.filter((r) => r.type !== 'secret' && r.type !== 'boss');
      const seen = new Set([open[0]!.id]), todo = [open[0]!];
      for (const a of todo) for (const b of open.filter((r) => a.links.includes(r.id) && !seen.has(r.id))) {
        const s = w.freeSpot(b.x, b.z, 0.5); let { x, z } = w.freeSpot(a.x, a.z, 0.5);
        for (let i = 0; i < 400 && dist(x, z, s.x, s.z) > 1; i++) { const wp = n.waypoint(x, z, s.x, s.z, 0.45); if (!wp) break; const k = Math.min(1, 1 / Math.max(0.01, dist(x, z, wp.x, wp.z))); x += (wp.x - x) * k; z += (wp.z - z) * k; w.state.tick++; n.sync(w); }
        expect(dist(x, z, s.x, s.z), `Raum ${a.id} → ${b.id}, Startwert ${seed}`).toBeLessThan(2.5); seen.add(b.id); todo.push(b);
      }
      expect(seen.size, `Startwert ${seed}`).toBe(open.length);
    }
  });
  // Echte Bewegung mit Kollision auf Karten, auf denen früher jemand hängen blieb: Helden an Baumstämmen, mittlere Gegner in Spalten neben Kisten und Felsen
  it.each([['woods', 7], ['woods', 1], ['valtheris', 2], ['sanctum', 1], ['ashlands', 5], ['citadel', 6]] as const)('bleibt zwischen Requisiten nirgends hängen: %s, Startwert %i', (region, seed) => {
    const { w } = world({ region, seed, empty: true }), n = navOf(w), rooms = w.map.rooms.filter((r) => r.type !== 'secret'), stuck: string[] = []; for (const g of w.state.gates) g.closed = false; n.reach = 400;
    for (const radius of [0.45, 0.69]) for (const [i, a] of rooms.entries()) for (const step of [1, 4]) {
      const b = rooms[(i + step) % rooms.length]!, from = w.freeSpot(a.x, a.z, radius), to = w.freeSpot(b.x, b.z, radius), p = { ...from, vx: 0, vz: 0, kx: 0, kz: 0, radius }; let lx = p.x, lz = p.z;
      for (let t = 1; dist(p.x, p.z, to.x, to.z) > 1; t++) {
        w.state.tick++; n.sync(w); const q = n.waypoint(p.x, p.z, to.x, to.z, radius); if (q) { const d = dist(p.x, p.z, q.x, q.z) || 1, v = Math.min(5, d * 60); p.vx = ((q.x - p.x) / d) * v; p.vz = ((q.z - p.z) / d) * v; } integrate(w.map, w.state.gates, p, 1 / 60);
        if (t % 60 === 0) { if (dist(p.x, p.z, lx, lz) < 0.15 || t > 3600) { stuck.push(`Radius ${radius}, Raum ${a.id} → ${b.id} bei ${p.x.toFixed(1)},${p.z.toFixed(1)}`); break; } lx = p.x; lz = p.z; }
      }
    }
    expect(stuck).toEqual([]);
  });
  // Stellen, an denen das Zellnetz mehr verspricht, als der Körper kann: Dort pendelten Gegner, ohne je anzukommen
  it.each([['citadel', 9002, 0.5, 178.4, 35.7, 182.5, 28.9], ['woods', 9005, 0.6, 110.1, 21.7, 110.5, 18.5], ['valtheris', 9007, 0.6, 83.1, 89.2, 87.7, 90.7], ['ashlands', 9009, 0.5, 120.3, 132.8, 114, 142], ['ashlands', 9010, 0.6, 18.5, 28.8, 17.4, 21.4]] as const)('pendelt nicht an engen Stellen: %s, Startwert %i', (region, seed, radius, x, z, tx, tz) => {
    const { w } = world({ region, seed, empty: true }), a = { id: 3, x, z, vx: 0, vz: 0, kx: 0, kz: 0, radius, mem: {} } as unknown as Actor; for (const g of w.state.gates) g.closed = false; let t = 0;
    for (; t < 60 * 20 && dist(a.x, a.z, tx, tz) > 1.4; t++) { w.state.tick++; const h = heading(w, a, tx, tz); if (typeof h === 'number') { a.vx = Math.sin(h) * 4; a.vz = Math.cos(h) * 4; } integrate(w.map, w.state.gates, a, 1 / 60); }
    expect(dist(a.x, a.z, tx, tz), `nach ${(t / 60).toFixed(1)} s`).toBeLessThan(1.5);
  });
  it('bleibt mit 40 Akteuren unter 3 ms je Tick', () => {
    const w = arenaWorld({ r: 20 }), p = hero(w, 'guardian', 1); for (let i = 0; i < 38; i++) w.spawnEnemy((['lost', 'shadow_hunter', 'mist_witch', 'ruin_archer', 'cursed_knight'] as const)[i % 5]!, 30 + (i % 8) * 2.4, 26 + Math.floor(i / 8) * 3).mem.alert = true; w.addCompanion(p.id, 'c_arcanist', 1);
    p.stats.maxHp = p.hp = 1e6; run(w, 1); const c0 = process.cpuUsage(); run(w, 5); const c = process.cpuUsage(c0); expect((c.user + c.system) / 1000 / 300).toBeLessThan(budget(3));
  });
});
