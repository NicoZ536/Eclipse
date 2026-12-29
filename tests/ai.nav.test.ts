import { describe, expect, it } from 'vitest';
import './helpers';
import { arenaWorld, hero } from './ai.bot';
import { budget, cpuMs, run, world } from './helpers';
import { heading, Nav, navOf } from '../src/sim/ai/nav';
import { dist } from '../src/core/math';
import { integrate, resolveAt } from '../src/sim/movement';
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
  it.each(['sol_hook', 'storm_gull', 'sand_jackal', 'ice_hound', 'war_hound', 'soul_eater'] as const)('%s wartet nicht hinter der Ecke, bis man kommt', (id) => {
    for (const far of [5, 6, 7.5]) { const { w, p } = setup(40, 44), e = w.spawnEnemy(id, 38, 33); e.x = e.px = 43 - far; e.mem.alert = true; let seen = false;
      for (let i = 0; i < 60 * 12 && !seen; i++) { p.x = 43; p.z = 33; p.kx = p.kz = 0; p.hp = p.stats.maxHp; w.status(e, 'taunt', 1, { src: p }); w.step(); w.drain(); seen = e.x > 40.5; } expect(seen, `aus ${far} m`).toBe(true); }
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
  it.each([['citadel', 9002, 0.5, 178.4, 35.7, 182.5, 28.9], /* Nischen, deren Anschluss ans Netz drei Zellen weit weg liegt: Ohne die weitere Suche (ASTRAY) blieb man hier stehen */ ['citadel', 9001, 0.5, 119.2, 138.6, 120.2, 144.3], ['citadel', 9109, 0.5, 133.3, 96.9, 140.3, 95.3], ['citadel', 9203, 0.5, 173.1, 117.3, 171.4, 123.8], ['valtheris', 9009, 0.6, 45, 164, 51, 164], ['valtheris', 9012, 0.5, 90, 95, 90, 101], ['ashlands', 9009, 0.6, 34, 158, 40, 158], ['ashlands', 9011, 0.6, 61, 172, 61, 178], ['ashlands', 9010, 0.6, 18.5, 28.8, 17.4, 21.4]] as const)('pendelt nicht an engen Stellen: %s, Startwert %i', (region, seed, radius, x, z, tx, tz) => {
    const { w } = world({ region, seed, empty: true }), a = { id: 3, x, z, vx: 0, vz: 0, kx: 0, kz: 0, radius, mem: {} } as unknown as Actor; for (const g of w.state.gates) g.closed = false; let t = 0;
    for (; t < 60 * 20 && dist(a.x, a.z, tx, tz) > 1.4; t++) { w.state.tick++; const h = heading(w, a, tx, tz); if (typeof h === 'number') { a.vx = Math.sin(h) * 4; a.vz = Math.cos(h) * 4; } integrate(w.map, w.state.gates, a, 1 / 60); }
    expect(dist(a.x, a.z, tx, tz), `nach ${(t / 60).toFixed(1)} s`).toBeLessThan(1.5);
  });
  // Kammer, deren einziger Ausgang für mittlere Körper schmaler ist, als ihr Netz verlangt: Sie blieben drinnen stehen oder liefen gegen die Mauerecke
  it.each([0.5, 0.55] as const)('findet aus einer Kammer mit schmalem Ausgang heraus, Halbmesser %d', (radius) => {
    const w = arenaWorld({ r: 16 }), W = w.map.w; for (let z = 28; z <= 42; z++) for (let x = 32; x <= 46; x++) if (x === 32 || x === 46 || z === 28 || z >= 41) w.map.solid[z * W + x] = z >= 41 && (x === 38 || x === 39) ? 0 : 1;
    w.map = { ...w.map, props: [41.2, 42, 42.8].map((z) => ({ kind: 'rock' as const, x: 40.2, z, rot: 0, scale: 1, variant: 0, collide: 1 })) }; const n = navOf(w); expect(n.reachable(39, 35, 39, 50, radius), 'das eigene Netz endet an der Lücke').toBe(false);
    for (const [x, z] of [[39, 35], [34, 30], [44.5, 39.5], [33.6, 39.6]] as const) {
      const a = { id: 3, x, z, vx: 0, vz: 0, kx: 0, kz: 0, radius, mem: {} } as unknown as Actor; let t = 0;
      for (; t < 60 * 20 && dist(a.x, a.z, 39, 50) > 1.4; t++) { w.state.tick++; const h = heading(w, a, 39, 50); if (typeof h === 'number') { a.vx = Math.sin(h) * 4; a.vz = Math.cos(h) * 4; } else a.vx = a.vz = 0; integrate(w.map, w.state.gates, a, 1 / 60); } expect(dist(a.x, a.z, 39, 50), `von ${x}/${z}, steht bei ${a.x.toFixed(1)}/${a.z.toFixed(1)}`).toBeLessThan(1.5);
    }
  });
  // Alle Lücken einer Karte, durch die der Körper laut genauer Probe im 10-cm-Raster passt. Sackgassen zählen nicht.
  it.each([['woods', 9011], ['woods', 9025], ['valtheris', 9009], ['sanctum', 9001], ['citadel', 9010], ['ashlands', 9004]] as const)('kommt durch jede Lücke, die breit genug ist: %s, Startwert %i', (region, seed) => {
    const { w } = world({ region, seed, empty: true }), hung: string[] = []; let tried = 0; for (const g of w.state.gates) g.closed = false; const n = navOf(w);
    for (const radius of [0.5, 0.6]) {
      const off = (x: number, z: number) => { const p = resolveAt(w.map, w.state.gates, x, z, radius); return dist(p.x, p.z, x, z); }, free = (x: number, z: number) => off(x, z) < 0.01;
      const fits = (ax: number, az: number, bx: number, bz: number) => { const step = 0.1, N = 120, W = 2 * N + 1, seen = new Uint8Array(W * W), todo = [N * W + N]; seen[todo[0]!] = 1; for (const k of todo) { const i = k % W, x = ax + (i - N) * step, z = az + (((k / W) | 0) - N) * step; if (dist(x, z, bx, bz) < 1.3) return true; for (const j of [k + 1, k - 1, k + W, k - W]) { if (j < 0 || j >= W * W || seen[j] || Math.abs((j % W) - i) > 1) continue; seen[j] = 1; if (off(ax + ((j % W) - N) * step, az + (((j / W) | 0) - N) * step) < 0.02) todo.push(j); } } return false; };
      for (let z = 2; z < w.map.h - 2; z++) for (let x = 2; x < w.map.w - 2; x++) {
        if (!free(x, z)) continue; const ew = !free(x - 0.9, z) && !free(x + 0.9, z); if (!ew && (free(x, z - 0.9) || free(x, z + 0.9))) continue;
        const ax = ew ? x : x - 3, az = ew ? z - 3 : z, bx = ew ? x : x + 3, bz = ew ? z + 3 : z; if (!free(ax, az) || !free(bx, bz)) continue; w.state.tick++; navOf(w); /* je Takt rechnet das Netz nur wenige Felder */ if (n.pathLength(ax, az, bx, bz, radius) > 14) continue; tried++;
        const a = { id: 3, x: ax, z: az, vx: 0, vz: 0, kx: 0, kz: 0, radius, mem: {} } as unknown as Actor; let t = 0;
        for (; t < 60 * 20 && dist(a.x, a.z, bx, bz) > 1.8 /* Schlagweite */; t++) { w.state.tick++; const h = heading(w, a, bx, bz); if (typeof h === 'number') { a.vx = Math.sin(h) * 4; a.vz = Math.cos(h) * 4; } integrate(w.map, w.state.gates, a, 1 / 60); }
        if (t === 60 * 20 && fits(ax, az, bx, bz)) hung.push(`Radius ${radius}: ${ax},${az} → ${bx},${bz} hängt bei ${a.x.toFixed(1)},${a.z.toFixed(1)}`);
      }
    }
    expect(tried).toBeGreaterThan(20); expect(hung).toEqual([]);
  });
  it('bleibt mit 40 Akteuren unter 3 ms je Tick', () => {
    const w = arenaWorld({ r: 20 }), p = hero(w, 'guardian', 1); for (let i = 0; i < 38; i++) w.spawnEnemy((['lost', 'shadow_hunter', 'mist_witch', 'ruin_archer', 'cursed_knight'] as const)[i % 5]!, 30 + (i % 8) * 2.4, 26 + Math.floor(i / 8) * 3).mem.alert = true; w.addCompanion(p.id, 'c_arcanist', 1);
    p.stats.maxHp = p.hp = 1e6; run(w, 1); const c0 = process.cpuUsage(); run(w, 5); const c = process.cpuUsage(c0); expect((c.user + c.system) / 1000 / 300).toBeLessThan(budget(3));
  });
});
