/** Orakel und Karhaz zu dritt und zu viert: Getrennte, Gehende und Abgesprengte mitten in jeder Mechanik. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { dist } from '../src/core/math';
import { currentOrder } from '../src/sim/ai/orders';
import { knockDown } from '../src/sim/combat/downed';
import { crossTide, drown, gapFor, mirrors, surge } from '../src/sim/ai/bosses/drowned_oracle';
import { arenaWorld, hero } from './ai.bot';
import { input, run } from './helpers';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], CX = 40, CZ = 35, SEEDS = [1, 2, 3, 4, 5, 6];
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const walk = (w: World, h: Actor, q: { x: number; z: number } | undefined, near = 0.3) => { const k = q ? dist(q.x, q.z, h.x, h.z) : 0; input(w, h.id, q && k > near ? { mx: (q.x - h.x) / k, mz: (q.z - h.z) / k } : {}); };
const nearest = (w: World, h: Actor) => [...(currentOrder(w)?.points ?? [])].sort((p, q) => dist(p.x, p.z, h.x, h.z) - dist(q.x, q.z, h.x, h.z))[0];
const until = (w: World, sec: number, ok: () => boolean, each?: () => void) => { for (let i = 0; i < sec * 60 && !ok(); i++) { each?.(); w.step(); w.drain(); } return ok(); };
/** Verbindung weg: Figur steht still und ist unverwundbar, wie es der Netz-Host hält. */
const cut = (w: World, h: Actor) => { h.mem.absent = true; w.status(h, 'invulnerable', 0.8); input(w, h.id, {}); };
function lair(id: 'drowned_oracle' | 'ash_tyrant', n: number, seed: number, o: { phase?: number; r?: number; tough?: boolean } = {}) {
  const ash = id === 'ash_tyrant', level = ash ? 16 : 11, w = arenaWorld({ region: ash ? 'ashlands' : 'sanctum', seed, r: o.r ?? 17 }), hs = CLASSES.slice(0, n).map((c) => hero(w, c, level)), b = w.spawnEnemy(id, CX, CZ - 4, { level }); w.state.run.bossId = b.id;
  if (o.tough) for (const h of hs) h.stats.maxHp = h.hp = 1e6; const heal = () => { for (const h of hs) if (!h.downed) h.hp = h.stats.maxHp; }; run(w, 3);
  for (let k = 2; k <= (o.phase ?? 1); k++) { heal(); b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); until(w, 3.4, () => false, heal); } heal(); return { w, hs, b, heal };
}
/** Verstreut die Helden zufällig; Zufall aus der Welt, damit der Startwert alles bestimmt. */
const scatter = (w: World, hs: Actor[], r = 16) => hs.forEach((h) => { const an = w.rng.range(0, 6.283), d = Math.sqrt(w.rng.next()) * r; put(h, CX + Math.sin(an) * d, CZ + Math.cos(an) * d); });

describe('Ertrunkenes Orakel zu zweit', () => {
  it('Ertränkte Stille: ein getrennter Partner verdirbt dem anderen den Bruch nicht', () => {
    for (const seed of SEEDS) {
      const { w, hs, b } = lair('drowned_oracle', 2, seed, { tough: true }); scatter(w, hs); drown(w, b); put(hs[1]!, CX, CZ + 1);
      for (let t = 0; t < 3.75 * 60; t++) { b.mem.next = 1e9; cut(w, hs[1]!); if (t > 20) walk(w, hs[0]!, nearest(w, hs[0]!)); w.step(); w.drain(); }
      expect(b.action?.id, `Startwert ${seed}`).toBe('stagger');
    }
  });
});

describe.each([3, 4])('Ertrunkenes Orakel zu %i', (n) => {
  it('Ertränkte Stille: ein Getrennter außerhalb der Blasen verdirbt den anderen den Bruch nicht', () => {
    for (const seed of SEEDS) for (const gone of [1, n - 1]) {
      const { w, hs, b } = lair('drowned_oracle', n, seed, { tough: true }); scatter(w, hs); drown(w, b); hs.slice(0, gone).forEach((h, i) => { put(h, CX + i, CZ + 1); cut(w, h); });
      for (let t = 0; t < 3.75 * 60; t++) { b.mem.next = 1e9; for (const h of hs) if (h.mem.absent) cut(w, h); else if (t > 20) walk(w, h, nearest(w, h)); w.step(); w.drain(); }
      expect(b.action?.id, `Startwert ${seed}, getrennt ${gone}`).toBe('stagger');
    }
  });
  it('Ertränkte Stille: ein Getrennter in einer Blase bricht den Zauber nicht für die, die draußen stehen', () => {
    for (const seed of SEEDS) { const { w, hs, b } = lair('drowned_oracle', n, seed, { tough: true }); drown(w, b); const p = currentOrder(w)!.points[0]!; for (let t = 0; t < 3.75 * 60; t++) { b.mem.next = 1e9; hs.forEach((h, i) => { if (!i) { put(h, p.x, p.z); cut(w, h); } else put(h, CX + i - 2, CZ + 2); }); w.step(); w.drain(); } expect(b.action?.id).not.toBe('stagger'); for (const h of hs.slice(1)) expect(h.hp).toBeLessThan(h.stats.maxHp * 0.7); }
  });
  it('Ertränkte Stille: eine einzige Blase fasst die ganze Gruppe', () => {
    for (const seed of SEEDS) { const { w, hs, b } = lair('drowned_oracle', n, seed, { tough: true }); drown(w, b); const p = currentOrder(w)!.points[0]!; hs.forEach((h, i) => put(h, p.x + (i % 2 ? 3 : -3), p.z + (i > 1 ? 3 : -3))); for (let t = 0; t < 3.75 * 60; t++) { b.mem.next = 1e9; for (const h of hs) walk(w, h, p); w.step(); w.drain(); } expect(b.action?.id).toBe('stagger'); for (const h of hs) expect(h.hp).toBeGreaterThan(h.stats.maxHp * 0.95); }
  });
  it('Flutwelle: die Gasse richtet sich nach den Anwesenden, nicht nach dem Getrennten am Rand', () => {
    for (const seed of SEEDS) { const { w, hs, b } = lair('drowned_oracle', n, seed); hs.forEach((h, i) => put(h, CX + (i ? 7 + i * 0.6 : -16), CZ)); hs[0]!.mem.absent = true; const mid = hs.slice(1).reduce((s, h) => s + h.x - CX, 0) / (n - 1); expect(gapFor(w, b, 0, 0), `Startwert ${seed}`).toBeCloseTo(mid, 5); }
  });
  it.each([11, 14, 17])('Flutwelle, Arena %i m: auch der Abgesprengte gegenüber der Gruppe erreicht zu Fuß die Gasse', (r) => {
    for (const seed of SEEDS) for (const cross of [false, true]) {
      const { w, hs, b } = lair('drowned_oracle', n, seed, { r, tough: true }), d = w.rng.range(0, 6.283), R = r + 1; b.mem.next = 1e9;
      hs.forEach((h, i) => { h.stats.moveSpeed = 5; const side = (i ? 1 : -1) * (r - 0.8) * 0.8, al = -(r - 0.8) * 0.55 + i * 0.5; put(h, CX + Math.cos(d) * side + Math.sin(d) * al, CZ - Math.sin(d) * side + Math.cos(d) * al); });
      if (cross) crossTide(w, b, d); else surge(w, b, d); const tides = (b.mem.tides as { d: number; g: number; v: number; t0: number; from: number; to: number }[]).map((t) => ({ ...t })); let hits = 0;
      for (let t = 0; t < 60 * 10; t++) {
        const now = w.state.time; hs.forEach((h, i) => { // jeder geht in die nächste Gasse, die er noch vor sich hat, und stellt sich dort versetzt auf
          const at = (q: { d: number }) => ({ side: (h.x - CX) * Math.cos(q.d) - (h.z - CZ) * Math.sin(q.d), along: (h.x - CX) * Math.sin(q.d) + (h.z - CZ) * Math.cos(q.d) }), q = tides.find((k) => at(k).along > k.v * (now - k.t0) - R - 1.3); if (!q || t < 20) { input(w, h.id, {}); return; }
          const lim = Math.sqrt((r - 1) ** 2 - q.g * q.g), al = Math.max(-lim, Math.min(lim, Math.max(q.from * R + i * 0.95, Math.min(q.to * R - i * 0.95, at(q).along)))); walk(w, h, { x: CX + Math.sin(q.d) * al + Math.cos(q.d) * q.g, z: CZ + Math.cos(q.d) * al - Math.sin(q.d) * q.g });
        }); w.step(); hits += w.drain().filter((e) => e.type === 'hit' && !e.dot && hs.some((h) => h.id === e.dstId)).length;
      }
      expect(hits, `Startwert ${seed}, ${cross ? 'Gegenflut' : 'einzeln'}`).toBe(0);
    }
  });
  it('Spiegelbilder: so viele, wie die Anwesenden tragen', () => { for (const seed of SEEDS) { const { w, hs, b } = lair('drowned_oracle', n, seed); hs[0]!.mem.absent = true; mirrors(w, b); expect(b.mem.images).toHaveLength(3); hs[1]!.mem.absent = true; b.mem.images = []; mirrors(w, b); expect(b.mem.images).toHaveLength(n === 4 ? 3 : 2); } });
  it('Tränen: über die Würfe hinweg gelten jedem gleich viele, in jeder Phase', () => {
    for (const seed of [1, 2, 3]) for (const phase of [1, 2, 3]) {
      const { w, hs, b, heal } = lair('drowned_oracle', n, seed, { phase }), got = new Map(hs.map((h) => [h.id, 0])), seen = new Set<number>();
      until(w, 25, () => false, () => { heal(); b.mem.ev_omen = 1e9; if (!b.action && !b.mem.queue.length) b.mem.queue = ['do_tears']; for (const p of w.state.projectiles) if (p.look === 'oracle_tear' && !seen.has(p.id)) { seen.add(p.id); got.set(p.targetId, (got.get(p.targetId) ?? 0) + 1); } });
      const l = [...got.values()]; expect(l).toHaveLength(n); expect(Math.min(...l)).toBeGreaterThan(3); expect(Math.max(...l) - Math.min(...l), `Startwert ${seed}, Phase ${phase}: ${l}`).toBeLessThanOrEqual(1);
    }
  });
  it('Blick: wer dem sicheren Raum folgt, bleibt unberührt, wer stehen bleibt, nicht', () => {
    for (const seed of SEEDS) for (const stay of [false, true]) { const { w, hs, b, heal } = lair('drowned_oracle', n, seed, { phase: 3, tough: true }); expect(until(w, 9, () => b.action?.id === 'do_gaze', () => { heal(); b.mem.next = 1e9; })).toBe(true); w.state.zones = w.state.zones.filter((z) => z.look === 'gaze_beam'); w.state.projectiles = []; let hits = 0; for (let t = 0; t < 60 * 20 && b.action?.id === 'do_gaze'; t++) { for (const h of hs) if (stay) input(w, h.id, {}); else walk(w, h, nearest(w, h), 0.35); w.step(); hits += w.drain().filter((e) => e.type === 'hit' && !e.dot && hs.some((h) => h.id === e.dstId)).length; } if (stay) expect(hits).toBeGreaterThan(n); else expect(hits, `Startwert ${seed}`).toBeLessThanOrEqual(1); }
  });
});

describe('Aschefürst in der Gruppe', () => {
  const forging = (n: number, seed: number) => { const l = lair('ash_tyrant', n, seed, { phase: 2 }); expect(until(l.w, 15, () => l.b.action?.id === 'at_forge' && l.b.shield > 0, l.heal)).toBe(true); return l; };
  it.each([[4, 3], [4, 2], [3, 2]])('Weißglut: gehen Helden von %i auf %i, trägt jeder Verbliebene so viel Schild wie zuvor', (from, to) => {
    for (const seed of SEEDS) for (const cutFirst of [false, true]) {
      const { w, hs, b } = forging(from, seed), each = b.shield / from; if (cutFirst) { for (const h of hs.slice(to)) h.mem.absent = true; run(w, 0.05); expect(b.shield / to / each).toBeCloseTo(1, 2); }
      for (const h of hs.slice(to)) w.playerLeft(h.id); run(w, 0.05); expect(b.shield / to / each, `Startwert ${seed}, ${cutFirst ? 'erst getrennt' : 'sofort'}`).toBeCloseTo(1, 2); expect(b.action?.id).toBe('at_forge');
    }
  });
  it('Weißglut: kehrt einer zurück, wächst der Schild nicht wieder', () => { for (const n of [3, 4]) { const { w, hs, b } = forging(n, 2); hs[1]!.mem.absent = true; run(w, 0.05); const left = b.shield; hs[1]!.mem.absent = false; run(w, 0.05); expect(b.shield).toBeLessThanOrEqual(left); expect(b.shield).toBeGreaterThan(0); } });
  it('Weißglut: nach Rückkehr und Abgang wächst der Schild auch dann nicht, wenn noch einer fällt', () => {
    for (const seed of SEEDS) {
      const { w, hs, b } = lair('ash_tyrant', 4, seed, { phase: 2 }), away = hs.slice(2); expect(until(w, 15, () => b.action?.id === 'at_forge' && b.shield > 0, () => { for (const h of away) cut(w, h); })).toBe(true);
      const share = () => b.shield / b.stats.maxHp, start = share(); for (const h of away) h.mem.absent = false; run(w, 0.05); w.playerLeft(hs[3]!.id); run(w, 0.05); const left = share(); knockDown(w, hs[1]!); run(w, 0.05);
      expect(share(), `Startwert ${seed}`).toBeLessThanOrEqual(left + 1e-6); expect(left).toBeGreaterThan(0); expect(start).toBeGreaterThan(0);
    }
  });
  it('Weißglut: sind alle getrennt, bricht der Schild nicht von selbst', () => {
    for (const n of [3, 4]) for (const seed of SEEDS) { const { w, hs, b } = lair('ash_tyrant', n, seed, { phase: 2 }), off = () => { for (const h of hs) cut(w, h); }; expect(until(w, 20, () => b.action?.id === 'at_forge', off)).toBe(true); expect(until(w, 12, () => b.action?.id !== 'at_forge', off)).toBe(true); expect(b.action?.id, `zu ${n}, Startwert ${seed}`).not.toBe('stagger'); }
  });
  it('Esse: verschlingt alle Gerufenen, und vorher ruft er keine neuen', () => {
    for (const n of [3, 4]) for (const seed of SEEDS) { const { w, b, heal } = lair('ash_tyrant', n, seed, { phase: 3, tough: true }), fiends = () => w.state.actors.filter((a) => a.ownerId === b.id && !a.dead).length; b.mem.ev_flood = 1e9; b.action = null; b.mem.queue = ['at_call']; expect(until(w, 8, () => fiends() > 0, heal)).toBe(true); expect(fiends()).toBe(n - 1); b.mem.ev_flood = w.state.time + 6; expect(until(w, 25, () => !!b.mem.flood, () => { heal(); if (b.action?.phase === 'windup') expect(b.action.id).not.toBe('at_call'); })).toBe(true); expect(fiends()).toBe(0); }
  });
  it.each([0, 1])('Esse, Art %i: verstreut, mit Getrenntem und mit einem, der mittendrin geht, bleibt jeder heil', (kind) => {
    for (const n of [3, 4]) for (const seed of SEEDS) {
      const { w, hs, b, heal } = lair('ash_tyrant', n, seed, { phase: 3 }); b.mem.floods = kind - 1; expect(until(w, 14, () => !!b.mem.flood, heal)).toBe(true); expect(b.mem.flood.kind).toBe(kind); w.state.zones = []; w.state.projectiles = []; scatter(w, hs); hs[1]!.mem.absent = true; const lost = hs.map(() => 0), at = w.state.time;
      while (b.mem.flood && w.state.time - at < 12) { b.action = null; b.mem.next = 1e9; heal(); if (hs[0]!.mem.gone === undefined && w.state.time - at > 4) { hs[0]!.mem.gone = true; w.playerLeft(hs[0]!.id); } hs.forEach((h) => { if (!w.actor(h.id)) return; if (h.mem.absent) cut(w, h); else walk(w, h, nearest(w, h)); }); w.step(); w.drain(); hs.forEach((h, k) => { lost[k]! += (h.stats.maxHp - h.hp) / h.stats.maxHp; }); }
      expect(b.mem.flood).toBeNull(); expect(currentOrder(w)).toBeNull(); expect(Math.max(...lost), `zu ${n}, Startwert ${seed}`).toBeLessThan(0.3);
    }
  });
});
