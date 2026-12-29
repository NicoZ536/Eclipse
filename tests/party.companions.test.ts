/** Gegner und Begleiter in Gruppen ab drei, und der Begleiter als Ersatz, wenn nur einer übrig bleibt. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import { COMPANION_IDS, type ClassId, type RegionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Regions } from '../src/sim/registry';
import { PARTY } from '../src/sim/party';
import { dist } from '../src/core/math';
import { knockDown } from '../src/sim/combat/downed';
import { fightsOf } from '../src/sim/world/encounters';
import { isInside } from '../src/sim/world/rescue';
import { placeSeals } from '../src/sim/ai/bosses/seals';
import { arenaWorld, drive, hero } from './ai.bot';
import { bestMs, budget, run, spec } from './helpers';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], REGIONS: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const tough = (l: Actor[]) => { for (const h of l) h.stats.maxHp = h.hp = 1e6; };
const companions = (w: World) => w.state.actors.filter((a) => a.kind === 'companion');
/** n Helden und `foes` zähe Gegner der Region in der Arena */
function brawl(n: number, seed: number, foes: number) {
  const region = REGIONS[seed % 5]!, w = arenaWorld({ region, seed }), level = Regions.get(region).level, all = CLASSES.slice(0, n).map((c) => hero(w, c, level)), pool = Regions.get(region).enemies.map((e) => e.id);
  return { w, all, foes: Array.from({ length: foes }, (_, i) => w.spawnEnemy(pool[(i + seed) % pool.length]!, 40 + Math.sin(i) * 8, 35 + Math.cos(i) * 8, { level, roomId: 0 })) };
}

describe('Gegner vor drei und vier Helden', () => {
  it.each([3, 4])('zu %i: Steht nur noch einer, kommen auch Ritter hinter Koloss und Schwarm an die Reihe', (n) => {
    const late: number[] = []; for (let seed = 1; seed <= 20; seed++) {
      const w = arenaWorld({ seed }), all = CLASSES.slice(0, n).map((c) => hero(w, c, 6)); for (const h of all.slice(1)) h.mem.absent = true; const foes = (['colossus', 'cursed_knight', 'cursed_knight', 'lost', 'lost', 'lost', 'lost'] as const).map((id, i) => w.spawnEnemy(id, 40 + Math.sin(i) * 6, 35 + Math.cos(i) * 6, { level: 6 })), last = new Map(foes.map((f) => [f.id, 0])), idle = new Map(last); tough(w.state.actors);
      for (let t = 0; t < 40 * 60; t++) { w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.phase === 'windup') last.set(e.actorId, t); for (const f of foes) idle.set(f.id, Math.max(idle.get(f.id)!, t - last.get(f.id)!)); } late.push(Math.max(...idle.values()) / 60);
    } expect(Math.max(...late), late.map((v) => v.toFixed(0)).join(' ')).toBeLessThan(25);
  });
  it('Spott hält auch in der Gruppe, aber nicht für einen Getrennten', () => {
    for (let seed = 1; seed <= 6; seed++) { const { w, all, foes } = brawl(4, seed, 8); tough(all); run(w, 2); for (const f of foes) w.status(f, 'taunt', 9, { src: all[0]! }); run(w, 2.5); expect(foes.every((f) => f.mem.target === all[0]!.id || !!f.action), `${seed}`).toBe(true); expect(foes.filter((f) => f.mem.target === all[0]!.id).length).toBeGreaterThan(5); all[0]!.mem.absent = true; run(w, 0.05); expect(foes.filter((f) => !f.action && f.mem.target === all[0]!.id), `${seed}`).toHaveLength(0); }
  });
  it('18 Gegner, vier Helden und ihre Beschworenen bleiben im Zeitrahmen', () => {
    const { w, all } = brawl(4, 3, 18); tough(w.state.actors); for (const h of all) for (let k = 0; k < 2; k++) w.spawnSummon(k ? 'lost_soul' : 'spirit_guard', h, h.x, h.z, 60); run(w, 2); let k = 0;
    const ms = bestMs(5, () => { for (let i = 0; i < 60; i++) { all.forEach((h, j) => drive(w, h, { seed: j })); w.step(); w.drain(); k++; } }) / 60; expect(k).toBe(300); expect(ms).toBeLessThan(budget(3));
  });
  it('Beschworene folgen je ihrem Rufer, auch wenn einer geht', () => {
    const w = arenaWorld({ seed: 2, r: 17 }), all = CLASSES.map((c) => hero(w, c, 5)); all.forEach((h, k) => put(h, k % 2 ? 50 : 30, k > 1 ? 42 : 28)); const own = all.map((h) => w.spawnSummon('lost_soul', h, 40, 35, 60)); run(w, 6); own.forEach((s, k) => expect(dist(s.x, s.z, all[k]!.x, all[k]!.z)).toBeLessThan(4));
    w.playerLeft(all[3]!.id); run(w, 2); expect(own.every((s) => Number.isFinite(s.x + s.z))).toBe(true); own.slice(0, 3).forEach((s, k) => expect(dist(s.x, s.z, all[k]!.x, all[k]!.z)).toBeLessThan(4));
  });
});

describe('Begleiter neben mehreren Helden', () => {
  it('folgt seinem Besitzer; ist der getrennt, tot oder fort, dem nächsten, der da ist', () => {
    for (const how of ['absent', 'dead', 'gone'] as const) for (const id of COMPANION_IDS) {
      const w = arenaWorld({ seed: 3, r: 17 }), all = CLASSES.map((c) => hero(w, c, 5)), c = w.addCompanion(all[2]!.id, id, 5), at = [[30, 28], [50, 28], [50, 43], [42, 43]]; all.forEach((h, k) => put(h, at[k]![0]!, at[k]![1]!)); run(w, 5); expect(dist(c.x, c.z, 50, 43), `${how} ${id}`).toBeLessThan(5);
      if (how === 'gone') w.playerLeft(all[2]!.id, 'c_healer'); else all[2]!.mem.absent = how === 'absent'; if (how === 'dead') all[2]!.dead = true; run(w, 5); expect(dist(c.x, c.z, 42, 43), `${how} ${id}`).toBeLessThan(5); expect(companions(w)).toHaveLength(1);
    }
  });
});

describe('Begleiter als Ersatz für die Gruppe', () => {
  it('mitten in der Siegelmechanik übernimmt er sofort ein Siegel', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const w = arenaWorld({ seed, r: 17 }), all = CLASSES.map((c) => hero(w, c, 6)), b = w.spawnEnemy('fallen_guardian', 40, 31, { level: 6 }); w.state.run.bossId = b.id; tough(all); run(w, 3); b.stats.power = 0.01; b.mem.next = 1e9; placeSeals(w, b, [{ x: 32, z: 35 }, { x: 48, z: 35 }], 1, 30); const s = all[seed % 4]!; put(s, 32, 35);
      for (const h of all) if (h !== s) w.playerLeft(h.id, COMPANION_IDS[seed % 4]); expect(companions(w)).toHaveLength(1); for (let i = 0; i < 4.5 * 60; i++) { b.mem.next = 1e9; w.step(); } expect(dist(companions(w)[0]!.x, companions(w)[0]!.z, 48, 35), `${seed}`).toBeLessThan(2.1);
    }
  });
  it('kommt auch gegen Gegner für vier beim gefallenen Letzten an, statt vor lauter Ausweichen nie zu helfen', () => {
    const lost: number[] = []; for (let seed = 1; seed <= 32; seed++) {
      const w = arenaWorld({ seed }), all = CLASSES.map((c) => hero(w, c, 6, 1.6)), s = all[seed % 4]!; (['cursed_knight', 'ruin_archer', 'ruin_archer', 'ruin_archer'] as const).forEach((id, i) => { w.spawnEnemy(id, 40 + Math.sin(i * 1.3) * 7, 35 + Math.cos(i * 1.3) * 7, { level: 6 }).mem.alert = true; }); run(w, 1 + (seed % 5) * 0.4);
      for (const h of all) if (h !== s) w.playerLeft(h.id, COMPANION_IDS[(seed >> 2) % 4]); knockDown(w, s); expect(companions(w)).toHaveLength(1); run(w, 0.05); tough(companions(w)); // er selbst hält durch: Es geht nur ums Ankommen
      for (let t = 0; t < 46 * 60 && s.downed && !s.dead; t++) w.step(); if (!w.isAlive(s)) lost.push(seed);
    } expect(lost).toEqual([]);
  });
  it.each(['fight', 'down', 'door'] as const)('im verschlossenen Siegelraum (%s): genau einer kommt, drinnen, und der Kampf geht zu Ende', (when) => {
    for (let seed = 1; seed <= 10; seed++) {
      const region = REGIONS[seed % 5]!, level = Regions.get(region).level, w = new World(spec(region, seed)), all = CLASSES.slice(0, 3 + (seed % 2)).map((c) => hero(w, c, level)), k = w.map.rooms.find((r) => r.tags.includes('key'))!, s = all[seed % all.length]!; tough(all); all.forEach((h, i) => { if (when !== 'door' || h !== s) { const p = w.freeSpot(k.x + i, k.z, 0.45); put(h, p.x, p.z); } });
      if (when === 'door') for (let i = 0; i < 27 * 60 && !fightsOf(w).some((f) => f.locked); i++) w.step(); /* er fehlt: Nach der Frist beginnt es ohne ihn, und er wird geholt */ else run(w, 1 + seed * 0.2); if (when === 'down') knockDown(w, s); for (const h of all) if (h !== s) w.playerLeft(h.id, COMPANION_IDS[seed % 4]); expect(companions(w), `${seed}`).toHaveLength(1); const c = companions(w)[0]!; run(w, 3); expect(isInside(w, k.id, c), `${region} ${seed}`).toBe(true); expect(isInside(w, k.id, s), `${region} ${seed}`).toBe(true);
      const open = () => fightsOf(w).some((f) => f.roomId === k.id); for (let i = 0; i < 80 && open(); i++) { for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) { a.statuses = []; w.damage(null, a, { amount: 1e9, flat: true, element: 'physical' }); } run(w, 0.2); } expect(open(), `${region} ${seed}`).toBe(false); expect(w.state.gates.some((g) => g.roomId === k.id && g.closed)).toBe(false); run(w, 6); for (let i = 0; i < 12 && !w.isAlive(s); i++) run(w, 0.5); /* brennt es am Gefallenen noch, wartet der Begleiter am Rand, bis es erlischt */ expect(w.isAlive(s), `${region} ${seed}`).toBe(true); expect(companions(w)).toHaveLength(1);
    }
  });
  it('ein angeschlagen geweckter Boss gewinnt kein Leben, wenn jemand geht', () => {
    for (const hurt of [false, true]) { const w = arenaWorld({ r: 17 }), all = CLASSES.map((c) => hero(w, c, 6)), b = w.spawnEnemy('fallen_guardian', 40, 31, { level: 6 }); if (hurt) b.hp *= 0.95; w.state.run.bossId = b.id; tough(all); run(w, 3); let max = b.stats.maxHp; for (const to of [3, 2, 1] as const) { const from = (to + 1) as 2 | 3 | 4, share = b.hp / b.stats.maxHp; w.playerLeft(all[to]!.id, 'c_healer'); expect(b.stats.maxHp / max, `${hurt} ${to}`).toBeCloseTo((PARTY[to].foeHp / PARTY[from].foeHp) * (hurt ? 1 : PARTY[to].bossHp / PARTY[from].bossHp), 2); expect(b.hp / b.stats.maxHp).toBeCloseTo(share, 3); max = b.stats.maxHp; } }
  });
});
