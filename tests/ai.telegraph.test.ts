/** Stilvorgabe: Gefülltes Rot am Boden heißt gegnerischer Angriff und füllt sich ehrlich bis zum Einschlag. */
import { describe, expect, it } from 'vitest';
import type { EnemyId, RegionId } from '../src/contracts/ids';
import { arenaWorld, drive, hero } from './ai.bot';
import { Abilities, Regions } from '../src/sim/registry';
import { tryCast, updateActions } from '../src/sim/combat/actions';
import { moveActors } from '../src/sim/movement';
import { shapeHits } from '../src/sim/combat/actions';

/** kürzeste Vorwarnung je Flächenart aller schädlichen Gegnerzonen eines Kampfes */
function warnings(region: RegionId, foes: EnemyId[], sec: number) {
  const w = arenaWorld({ region, seed: 5, r: 17 }), level = Regions.get(region).level, p = hero(w, 'guardian', level), c = w.addCompanion(p.id, 'c_hunter', level), seen = new Set<number>(), min = new Map<string, number>(), hard = new Map<string, number>(); for (const h of [p, c]) h.stats.maxHp = h.hp = 1e7;
  const e = foes.map((id, i) => w.spawnEnemy(id, 38 + i * 2, 30, { level, elite: i ? [] : foes.length > 1 ? ['defiler', 'frostbound', 'stormcharged'] : [] }));
  for (let i = 0; i < sec * 60; i++) { drive(w, p); w.step(); w.drain(); for (const a of e) if (a.boss && i % 900 === 899) a.hp = Math.min(a.hp, a.stats.maxHp * (i < 1800 ? 0.6 : 0.33)); else if (!a.boss && !a.dead) a.hp = a.stats.maxHp; else if (a.boss && a.boss.phase === 3) a.hp = Math.max(a.hp, a.stats.maxHp * 0.3);
    for (const z of w.state.zones) { if (seen.has(z.id)) continue; seen.add(z.id); if (z.mem.spec && z.team === 'foes') { min.set(z.look, Math.min(min.get(z.look) ?? 9, z.arm)); if (z.mem.spec.heavy) { // schwere Flächen, die nicht schon die Warnfläche des Angriffs zeigt
      const s = w.actor(z.ownerId), d = s?.action ? Abilities.find(s.action.id) : undefined, warn = d?.telegraph ?? d?.hits?.[0]?.shape, o = z.shape.k === 'rect' ? (z.shape.offset ?? 0) + z.shape.l / 2 : 0; if (!(s && warn && shapeHits(warn, s.x, s.z, s.action!.aim, z.x + Math.sin(z.rot) * o, z.z + Math.cos(z.rot) * o, 0.3))) hard.set(z.look, Math.min(hard.get(z.look) ?? 9, z.arm)); } } } }
  return { min, hard };
}
describe('KI: ehrliche Vorwarnung', () => {
  it.each([['thorn_beast', 'tb_charge'], ['ember_fiend', 'ef_dash'], ['fallen_guardian', 'fg_shadowrush']] as [EnemyId, string][])('%s trifft beim Sturm nie hinter der Warnfläche, auch unterkühlt', (id, ability) => {
    const shape = Abilities.get(ability).telegraph as { l: number }; for (const chill of [false, true]) { const w = arenaWorld({ seed: 2, r: 17 }), p = hero(w, 'guardian', 1); p.stats.maxHp = p.hp = 1e7; const a = w.spawnEnemy(id, 40, 24, { level: 1 });
      for (let extra = 0.1; extra < 2.6; extra += 0.4) { a.x = 40; a.z = 21; a.facing = 0; a.vx = a.vz = a.kx = a.kz = 0; a.action = null; a.cooldowns = {}; a.statuses = []; if (chill) w.status(a, 'chill', 5); p.x = 40; p.z = 21 + shape.l + p.radius + extra; p.kx = p.kz = 0; const h = p.hp; expect(tryCast(w, a, ability, 40, 60, 0)).toBe(true); for (let i = 0; i < 130; i++) { updateActions(w, 1 / 60); moveActors(w, 1 / 60); w.grid.rebuild(w.state.actors); w.state.tick++; w.state.time += 1 / 60; a.intent.cast = null; } expect(p.hp, `${ability} ${extra.toFixed(1)} m dahinter`).toBe(h); } }
  });
  it('zielt nicht auf unsichtbare Spieler (Sturmgeladen, Schattenfelder, Echos)', () => {
    for (const [id, region, elite] of [['drowned', 'sanctum', ['stormcharged']], ['fallen_guardian', 'valtheris', []], ['eclipse_heart', 'citadel', []]] as [EnemyId, RegionId, ['stormcharged']][]) { const w = arenaWorld({ region, seed: 3, r: 17 }), p = hero(w, 'guardian', 6), c = w.addCompanion(p.id, 'c_guardian', 6), e = w.spawnEnemy(id, 40, 32, { level: 1, elite }), seen = new Set<number>(); let on = 0; for (const h of [p, c]) h.stats.maxHp = h.hp = 1e7; p.x = 50; p.z = 44;
      for (let i = 0; i < 60 * 25; i++) { w.status(p, 'invisible', 1); p.x = 50; p.z = 44; if (i === 300 && e.boss) e.hp = e.stats.maxHp * 0.6; if (e.boss) e.hp = Math.max(e.hp, e.stats.maxHp * 0.4); else e.hp = e.stats.maxHp; w.step(); w.drain(); for (const z of w.state.zones) if (!seen.has(z.id)) { seen.add(z.id); if (z.team === 'foes' && z.mem.spec && z.shape.k === 'circle' && z.shape.r < 4 && Math.hypot(z.x - 50, z.z - 44) < 0.3) on++; } } expect(on, id).toBeLessThanOrEqual(0); }
  });
  it.each(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as RegionId[])('%s: Boss und Gegner kündigen jede schädliche Fläche an', (r) => {
    for (const m of [warnings(r, [Regions.get(r).boss!], 75), warnings(r, Regions.get(r).enemies.map((x) => x.id), 30)]) { expect(m.min.size).toBeGreaterThan(0); for (const [look, arm] of m.min) expect(arm, look).toBeGreaterThanOrEqual(0.45); for (const [look, arm] of m.hard) expect(arm, `schwer: ${look}`).toBeGreaterThanOrEqual(0.79); }
  });
});
