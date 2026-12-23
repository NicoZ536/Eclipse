/** Beschleunigte Rechnungen gegen ihre ausgeschriebene Fassung: Dieselbe Welt muss bitgenau dasselbe ergeben. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { Gate, LevelMap } from '../src/contracts/sim';
import type { RegionId } from '../src/contracts/ids';
import { LocalSession } from '../src/app/LocalSession';
import { Rng } from '../src/core/rng';
import { World } from '../src/sim/World';
import { Nav, navOf } from '../src/sim/ai/nav';
import { allBodies, bodiesNear, bodyAt, bodyDist, GIANT, lintelsOf } from '../src/sim/colliders';
import { resolveCircle, solidAt } from '../src/sim/movement';
import { setupFor, spec } from './helpers';

const REGIONS: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'], clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Kollision ohne Vorauswahl über Quadrate */
function plain(map: LevelMap, gates: Gate[], x: number, z: number, r: number) {
  let hit = false;
  for (let it = 0; it < 4; it++) {
    const ox = x, oz = z, x0 = Math.floor(x - r), x1 = Math.floor(x + r), z0 = Math.floor(z - r), z1 = Math.floor(z + r);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      if (!solidAt(map, cx + 0.5, cz + 0.5)) continue; const nx = clamp(x, cx, cx + 1), nz = clamp(z, cz, cz + 1), dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz); if (d >= r) continue; hit = true;
      if (d > 1e-5) { x = nx + (dx / d) * r; z = nz + (dz / d) * r; continue; }
      const edge = (a: number, b: number, v: number) => (solidAt(map, cx + a + 0.5, cz + b + 0.5) ? v + 10 : v), l = edge(-1, 0, x - cx), ri = edge(1, 0, cx + 1 - x), t = edge(0, -1, z - cz), b = edge(0, 1, cz + 1 - z), m = Math.min(l, ri, t, b);
      if (m === l) x = cx - r; else if (m === ri) x = cx + 1 + r; else if (m === t) z = cz - r; else z = cz + 1 + r;
    }
    for (const b of [...bodiesNear(map, x, z), ...(r >= GIANT ? lintelsOf(map) : [])]) { const t = bodyAt(b, x, z), px = b.x + b.dx * t, pz = b.z + b.dz * t, dx = x - px, dz = z - pz, rr = r + b.r, d = Math.hypot(dx, dz); if (d < rr) { hit = true; const k = d > 1e-4 ? rr / d : 0; x = k ? px + dx * k : px + rr; z = k ? pz + dz * k : pz; } }
    for (const g of gates) if (g.closed) { const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z, al = clamp(dx * ux + dz * uz, -g.len / 2, g.len / 2), nx = g.x + ux * al, nz = g.z + uz * al, ex = x - nx, ez = z - nz, d = Math.hypot(ex, ez), rr = r + 0.3; if (d < rr) { hit = true; const k = d > 1e-4 ? rr / d : 1; x = nx + ex * k; z = nz + ez * k; } }
    if (x === ox && z === oz) break;
  }
  return { x, z, hit };
}

describe('Kollision', () => {
  it.each(REGIONS)('%s: Kreis landet bitgenau an derselben Stelle wie ohne Vorauswahl', (region) => {
    const w = new World(spec(region, 5)), { map } = w, gates = w.state.gates.map((g) => ({ ...g, closed: true })), rng = new Rng(3), bodies = allBodies(map); let hits = 0;
    for (let i = 0; i < 6000; i++) {
      const near = i % 2 && bodies.length ? rng.pick(bodies) : i % 5 === 0 && gates.length ? rng.pick(gates) : null, x = near ? near.x + rng.range(-2, 2) : rng.range(-2, map.w + 2), z = near ? near.z + rng.range(-2, 2) : rng.range(-2, map.h + 2), r = rng.pick([0.2, 0.45, 0.69, 1.3]);
      const a = resolveCircle(map, gates, x, z, r), b = plain(map, gates, x, z, r); if (b.hit) hits++; if (!Object.is(a.x, b.x) || !Object.is(a.z, b.z) || a.hit !== b.hit) expect(a).toEqual(b);
    }
    expect(hits).toBeGreaterThan(500);
  });
  it('das Raster liefert jeden Körper, der einen Akteur berühren kann, auch am Kartenrand', () => {
    const { map } = new World(spec('valtheris', 5)), all = allBodies(map), rng = new Rng(9);
    for (let i = 0; i < 3000; i++) { const x = rng.range(-3, map.w + 3), z = rng.range(-3, map.h + 3), near = bodiesNear(map, x, z); for (const b of all) if (bodyDist(b, x, z) < 1.4) expect(near).toContain(b); }
    expect(bodiesNear(map, -500, 9000)).toEqual([]);
  });
});

describe('Flussfelder', () => {
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
  it.each(REGIONS)('%s: kein Schritt verkürzt ein fertiges Feld, und jede Zelle hat einen Vorgänger', (region) => {
    const w = new World(spec(region, 5)), n = navOf(w) as any as { field(x: number, z: number, cls: number, key: number): any; clear: Float32Array; slim: Float32Array; wide: Float32Array; jam: Uint8Array; jamMid: Uint8Array; w: number; h: number }, { spawn } = w.map;
    for (const cls of [0, 1, 2, 3]) {
      (n as any).built = 0; const f = n.field(spawn.x, spawn.z, cls, 0), need = [0.45, 0.72, 1.3, 0.25][cls]!, room = cls === 1 ? n.wide : cls === 0 ? n.slim : n.clear, lax = cls === 1 ? 1 : 2, jam = cls === 3 ? null : cls === 1 ? n.jamMid : n.jam;
      const open = (i: number) => room[i]! >= need || (n.clear[i]! >= 0.25 && Math.abs((i % n.w) - f.gx) <= lax && Math.abs(Math.floor(i / n.w) - f.gz) <= lax); let reached = 0;
      for (let i = 0; i < f.cost.length; i++) {
        const c = f.cost[i]; if (c === 65535 || i === f.goal) continue; reached++; const x = i % n.w, z = (i / n.w) | 0; let best = Infinity;
        for (let d = 0; d < 8; d++) { const nx = x - DX[d]!, nz = z - DZ[d]!; if (nx < 0 || nz < 0 || nx >= n.w || nz >= n.h) continue; const j = nz * n.w + nx; if (f.cost[j] >= 900 || (jam && jam[j]! & (1 << d)) || !open(i) || (d > 3 && !(open(nz * n.w + x) && open(z * n.w + nx)))) continue; best = Math.min(best, f.cost[j] + (d > 3 ? 14 : 10)); }
        if (cls !== 1 && best !== c) expect(`${x},${z}: ${c}`).toBe(`${x},${z}: ${best}`); if (cls === 1 && best < c) expect(c).toBe(best);
      }
      expect(reached).toBeGreaterThan(cls === 2 ? 20 : 200);
    }
  });
});

it('LocalSession bringt das Wegenetz mit: Der erste gezeigte Schritt rechnet es nicht mehr', () => {
  const s = new LocalSession(spec('woods', 5), setupFor(), null), P = Nav.prototype as any, real = P.computeBase; let n = 0; P.computeBase = function () { n++; return real.call(this); };
  try { s.update(1 / 60 + 1e-6, { seq: 0, mx: 0, mz: 0, aimX: 0, aimZ: 0, buttons: 0, targetId: 0 } as any); navOf(s.world); expect(n).toBe(0); } finally { P.computeBase = real; }
});
