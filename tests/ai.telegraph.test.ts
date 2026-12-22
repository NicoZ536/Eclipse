/** Stilvorgabe: Gefülltes Rot am Boden heißt gegnerischer Angriff und füllt sich ehrlich bis zum Einschlag. */
import { describe, expect, it } from 'vitest';
import type { EnemyId, RegionId } from '../src/contracts/ids';
import { arenaWorld, drive, hero } from './ai.bot';
import { Regions } from '../src/sim/registry';

/** kürzeste Vorwarnung je Flächenart aller schädlichen Gegnerzonen eines Kampfes */
function warnings(region: RegionId, foes: EnemyId[], sec: number) {
  const w = arenaWorld({ region, seed: 5, r: 17 }), level = Regions.get(region).level, p = hero(w, 'guardian', level), c = w.addCompanion(p.id, 'c_hunter', level), seen = new Set<number>(), min = new Map<string, number>(); for (const h of [p, c]) h.stats.maxHp = h.hp = 1e7;
  const e = foes.map((id, i) => w.spawnEnemy(id, 38 + i * 2, 30, { level, elite: i ? [] : foes.length > 1 ? ['defiler', 'frostbound', 'stormcharged'] : [] }));
  for (let i = 0; i < sec * 60; i++) { drive(w, p); w.step(); w.drain(); for (const a of e) if (a.boss && i % 900 === 899) a.hp = Math.min(a.hp, a.stats.maxHp * (i < 1800 ? 0.6 : 0.33)); else if (!a.boss && !a.dead) a.hp = a.stats.maxHp; else if (a.boss && a.boss.phase === 3) a.hp = Math.max(a.hp, a.stats.maxHp * 0.3);
    for (const z of w.state.zones) { if (seen.has(z.id)) continue; seen.add(z.id); if (z.mem.spec && z.team === 'foes') min.set(z.look, Math.min(min.get(z.look) ?? 9, z.arm)); } }
  return min;
}
describe('KI: ehrliche Vorwarnung', () => {
  it.each(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as RegionId[])('%s: Boss und Gegner kündigen jede schädliche Fläche an', (r) => {
    for (const m of [warnings(r, [Regions.get(r).boss!], 75), warnings(r, Regions.get(r).enemies.map((x) => x.id), 30)]) { expect(m.size).toBeGreaterThan(0); for (const [look, arm] of m) expect(arm, look).toBeGreaterThanOrEqual(0.45); }
  });
});
