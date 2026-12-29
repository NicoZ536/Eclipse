/** Räume und Wellen zu dritt und zu viert: Obergrenze, verschlossene Tore, verstreute, getrennte, gefallene und gehende Helden. */
import { bars } from '../src/sim/world/shared';
import { describe, expect, it } from 'vitest';
import { run, setupFor, spec } from './helpers';
import type { ClassId, RegionId } from '../src/contracts/ids';
import type { Actor, MapRoom } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import { World } from '../src/sim/World';
import { knockDown } from '../src/sim/combat/downed';
import { PARTY, foeRoom, livingFoes, type PartySize } from '../src/sim/party';
import { nextRoom } from '../src/sim/world/director';
import { fightsOf, roomById, startFight } from '../src/sim/world/encounters';
import { isInside } from '../src/sim/world/rescue';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], REGIONS: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
/** Spielraum über der Obergrenze: Ein offener Kampf stellt immer vier Gegner. */ const SLACK = 4;
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const group = (n: number, region: RegionId, seed: number, empty = false) => { const w = new World(spec(region, seed)); if (empty) w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); const all = CLASSES.slice(0, n).map((c) => w.addPlayer(setupFor(c))); for (const h of all) h.hp = h.stats.maxHp = 1e8; return { w, all }; };
const kill = (w: World, a: Actor) => { a.statuses = []; w.damage(null, a, { amount: 1e9, flat: true, element: 'physical', secondary: true }); };
const slay = (w: World) => { for (const a of [...w.state.actors]) if (a.team === 'foes' && !a.dead) kill(w, a); };
const keyRoom = (w: World) => w.map.rooms.find((r) => r.tags.includes('key'))!;
const lost = (n: number) => Array.from({ length: n }, () => ({ id: 'lost' as const }));
const alive = (w: World, ids: number[]) => ids.map((id) => w.actor(id)).filter((a): a is Actor => !!a && !a.dead);
/** Gegner in `k` anderen Räumen, weit vom Schlüsselraum: geweckte Wellen und eine schlafende Wache */
function crowd(w: World, key: MapRoom, k = 3) { const rooms = w.map.rooms.filter((r) => ['combat', 'treasure', 'event'].includes(r.type)).sort((a, b) => Math.hypot(b.x - key.x, b.z - key.z) - Math.hypot(a.x - key.x, a.z - key.z)).slice(0, k); return rooms.map((r, i) => startFight(w, r.id, { kind: i ? 'arena' : 'guard', waves: [lost(9)] })); }

describe('Obergrenze bei verstreuten Helden', () => {
  it.each([3, 4] as const)('zu %i: auch mehrere geweckte Räume zusammen bleiben unter der Grenze', (n) => {
    for (const region of REGIONS) for (const seed of [1, 2]) { const { w } = group(n, region, seed, true); expect(crowd(w, keyRoom(w), 5)).toHaveLength(5); expect(livingFoes(w), `${region} ${seed}`).toBeLessThanOrEqual(PARTY[n].maxFoes + SLACK); for (let i = 0; i < 40; i++) { const a = w.state.actors.find((q) => q.team === 'foes' && !q.dead); if (a && i % 3 === 0) kill(w, a); w.step(); expect(livingFoes(w)).toBeLessThanOrEqual(PARTY[n].maxFoes + SLACK); } }
  });
  it.each([3, 4] as const)('zu %i: hinter verschlossenen Toren steht die ganze Welle, die übrigen Räume warten und enden danach', (n) => {
    for (const region of REGIONS) for (const seed of [3, 4]) {
      const info = `${region} ${seed}`, { w, all } = group(n, region, seed, true), k = keyRoom(w), others = crowd(w, k), f = startFight(w, k.id, { kind: 'key', lock: true, waves: [lost(8), lost(8)] }), hurt = alive(w, others[1]!.ids)[0]!; hurt.hp *= 0.5;
      put(all.at(-1)!, k.x, k.z); run(w, 0.1); expect(f.locked, info).toBe(true); expect(alive(w, f.ids), info).toHaveLength(8); expect(livingFoes(w), info).toBeLessThanOrEqual(PARTY[n].maxFoes);
      for (const o of others) { expect(alive(w, o.ids), info).toHaveLength(0); expect(o.waiting, info).toHaveLength(9); }
      for (let i = 0; i < 40 && !f.done; i++) { slay(w); run(w, 0.1); } expect(f.done, info).toBe(true); expect(w.state.gates.some((g) => bars(g, k.id) && g.closed), info).toBe(false);
      run(w, 0.1); expect(livingFoes(w), info).toBeGreaterThan(8); expect(alive(w, others.flatMap((o) => o.ids)).filter((a) => a.hp < a.stats.maxHp * 0.6).length + others.flatMap((o) => o.waiting).filter((q) => (q.hp ?? 1) < 0.6).length, info).toBe(1); // wer verletzt zurücktrat, kommt verletzt wieder
      const post = roomById(w, others[0]!.roomId)!; put(all[0]!, post.x, post.z); // jemand geht zur schlafenden Wache
      for (let i = 0; i < 80 && others.some((o) => !o.done); i++) { slay(w); run(w, 0.1); } expect(others.every((o) => o.done), info).toBe(true); expect(livingFoes(w), info).toBe(0);
    }
  });
  it('der Boss kann Helfer rufen, auch wenn draußen noch Räume wach sind; nach ihm geht es dort weiter', () => {
    for (const region of REGIONS) for (const n of [3, 4]) { const { w, all } = group(n, region, 5, true), r = w.map.rooms.find((q) => q.type === 'boss')!, others = crowd(w, r); delete w.mem.spawned[r.id]; for (const g of w.state.gates) if (bars(g, r.id)) g.closed = false; put(all[0]!, r.x, r.z + 4); for (let i = 0; i < 27 * 60 && !w.state.run.bossId; i++) { for (const h of all) h.hp = h.stats.maxHp; w.step(); } run(w, 0.1); expect(w.state.run.bossId, region).toBeGreaterThan(0); expect(all.every((h) => isInside(w, r.id, h)), region).toBe(true); expect(foeRoom(w), region).toBeGreaterThanOrEqual(12); expect(others.every((o) => !o.done), region).toBe(true); kill(w, w.actor(w.state.run.bossId)!); run(w, 0.2); if (w.state.run.bossDown) expect(alive(w, others.flatMap((o) => o.ids)).length, region).toBeGreaterThan(8); }
  });
  it('zu zweit bleiben die Gegner anderer Räume stehen, wo sie sind', () => { const { w, all } = group(2, 'woods', 3, true), k = keyRoom(w), others = crowd(w, k, 2), ids = others.map((o) => [...o.ids]); startFight(w, k.id, { kind: 'key', lock: true, waves: [lost(3)] }); put(all[0]!, k.x, k.z); run(w, 0.1); expect(others.map((o) => o.ids)).toEqual(ids); expect(alive(w, ids.flat())).toHaveLength(18); });
});

describe('Wegweiser', () => {
  it('folgt keinem Getrennten, solange noch jemand anderes steht', () => {
    for (const region of REGIONS) for (const n of [3, 4]) {
      const { w, all } = group(n, region, 2, true), keys = w.map.rooms.filter((r) => r.tags.includes('key')), start = w.map.rooms.find((r) => r.type === 'start')!, k = keys[0]!; for (const h of all) put(h, start.x, start.z); const gone = all[1]!; put(gone, k.x, k.z); gone.mem.absent = true; run(w, 0.6);
      const next = nextRoom(w, start.id, keys.map((r) => r.id))!; expect(w.state.run.goal, region).toEqual({ x: next.x, z: next.z }); for (const h of all) if (h !== gone) knockDown(w, h); w.clearStatus(gone, 'invulnerable'); run(w, 0.6); expect(w.state.run.goal, region).not.toBeNull();
    }
  });
});

/** Ein Lauf, in dem ständig jemand springt, fällt, verblutet, die Verbindung verliert, wiederkommt oder geht. Schaden kommt vom Test. */
function turmoil(region: RegionId, seed: number, n: number) {
  const { w } = group(n, region, seed), r = new Rng(seed * 77 + n), info = `${region} ${seed}/${n}`, shut = new Map<number, number>(), outside = new Map<number, number>();
  for (let i = 0; i < 60 * 400 && w.state.run.phase === 'active' && !w.state.run.bossDown; i++) {
    const all = w.players, here = all.filter((p) => w.isAlive(p) && !p.mem.absent), locked = fightsOf(w).find((f) => f.locked), at = locked?.roomId ?? (w.mem.bossLock as number | undefined);
    if (r.chance(1 / 40)) {
      const p = r.pick(all), k = r.int(0, 9), spare = here.some((q) => q !== p), room = r.pick(w.map.rooms);
      if (k < 2 && spare && w.isAlive(p)) { knockDown(w, p); if (k) p.bleedout = 0.01; } else if (k === 2 && (p.mem.absent || spare)) p.mem.absent = !p.mem.absent; else if (k === 3 && spare && all.length > 1 && r.chance(0.05)) w.playerLeft(p.id, 'c_healer');
      else if (k > 3 && at === undefined && here.includes(p) && room.type !== 'secret' && !w.state.gates.some((g) => g.closed && bars(g, room.id))) { const q = w.freeSpot(room.x + r.range(-0.7, 0.7) * room.r, room.z + r.range(-0.7, 0.7) * room.r, 0.5); put(p, q.x, q.z); }
    }
    if (i % 900 === 0 && at === undefined && here[0]) { const open = w.map.rooms.filter((q) => q.tags.includes('key') && !w.state.run.cleared.includes(q.id)), t = open.length ? r.pick(open) : w.map.rooms.find((q) => q.type === 'boss')!; if (!open.length) expect(w.state.gates.some((g) => g.closed && bars(g, t.id)), `${info}: Bosstor`).toBe(false); put(here[0], t.x, t.z + 2); }
    for (const p of w.players) { if (w.isAlive(p)) { p.hp = p.stats.maxHp; if (p.mem.absent) w.status(p, 'invulnerable', 0.8); } }
    if (r.chance(1 / 45) && here.length) { const foes = w.state.actors.filter((a) => a.team === 'foes' && !a.dead && (at === undefined ? here.some((p) => Math.hypot(p.x - a.x, p.z - a.z) < 25) : isInside(w, at!, a))); if (foes.length) { const f = r.pick(foes); if (f.boss) w.damage(null, f, { amount: f.stats.maxHp * 0.03, flat: true, element: 'physical', secondary: true }); else kill(w, f); } }
    w.step(); w.drain(); const size = w.players.length as PartySize, now = fightsOf(w); if (size > 2) expect(livingFoes(w), `${info} t${w.state.time.toFixed(1)}`).toBeLessThanOrEqual(PARTY[size].maxFoes + SLACK);
    for (const g of w.state.gates) if (g.closed && g.look !== 'hidden' && !w.mem.keepGate[g.id] && w.map.rooms.every((o) => o.type !== 'boss' || !bars(g, o.id))) expect(now.some((f) => f.locked && bars(g, f.roomId)), `${info}: Tor zu ohne Kampf`).toBe(true);
    const inside = now.find((f) => f.locked)?.roomId ?? (w.state.run.bossDown ? undefined : (w.mem.bossLock as number | undefined)); if (inside !== undefined) { shut.set(inside, (shut.get(inside) ?? 0) + 1); expect(shut.get(inside)! / 60, `${info}: Raum ${inside} bleibt zu`).toBeLessThan(120); }
    for (const p of w.players) { const o = inside !== undefined && !p.dead && !isInside(w, inside!, p) ? (outside.get(p.id) ?? 0) + 1 : 0; outside.set(p.id, o); expect(o / 60, `${info}: ${p.defId} ausgesperrt`).toBeLessThan(2.2); expect(Number.isFinite(p.x + p.z + p.hp), info).toBe(true); }
  }
  return w;
}
describe('Kein Raum bleibt zu, niemand bleibt draußen', () => {
  it.each(REGIONS.flatMap((r, i) => [[r, 100 + i, 3], [r, 105 + i, 4]] as [RegionId, number, number][]))('%s, Startwert %i zu %i: springen, fallen, getrennt, zurück, fort', (region, seed, n) => {
    const w = turmoil(region, seed, n); expect(w.state.run.bossDown || w.state.run.phase === 'failed', `${w.state.time} ${w.state.run.objective}`).toBe(true); expect(w.mem.keysLeft).toBe(0);
  });
});
