/** Bosse gegen echte Spielstände: Ausrüstung, Talente und Heiligtum stammen aus der Laufbahnsimulation von Paket D. */
import { afterEach, describe, expect, it } from 'vitest';
import './helpers';
import type { ClassId, CompanionId, DifficultyId, RegionId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { buildSetup } from '../src/meta/setup';
import { DIFFICULTY } from '../src/sim/world/director';
import { Regions } from '../src/sim/registry';
import { arenaWorld, drive } from './ai.bot';
import { career } from './meta.sim';

function trial(region: RegionId, cls: ClassId, comp: CompanionId, difficulty: DifficultyId, level: number) {
  const { p: prof, c } = career({ cls, seed: 3, runs: level >= 30 ? 90 : 60 /* Level 30 kommt im neuen Tempo rund doppelt so spät */, story: true, until: (x) => level < 30 && x.level >= level }), w = arenaWorld({ region, seed: 5, r: 17, difficulty }), p = w.addPlayer(structuredClone(buildSetup(prof, c))), mate = w.addCompanion(p.id, comp, c.level);
  const def = Regions.get(region), b = w.spawnEnemy(def.boss!, 40, 31, { level: def.level + DIFFICULTY[difficulty].level, roomId: 0 }); w.state.run.bossId = b.id; let t = 0, all = 0, own = 0;
  for (; t < 420 && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) { drive(w, p); w.step(); for (const e of w.drain()) if (e.type === 'hit') { const s = w.actor(e.srcId); if (s?.team === 'heroes') { all += e.amount; if (s.id === mate.id) own += e.amount; } } } return { won: b.dead, t, share: own / all };
}
describe('KI: Bosse gegen gewachsene Helden', () => {
  afterEach(() => usePace());
  const check = (r: RegionId, cls: ClassId, comp: CompanionId, d: DifficultyId, lvl: number) => {
    const f = trial(r, cls, comp, d, lvl); expect(f.won).toBe(true); expect(f.t).toBeGreaterThan(80); expect(f.t).toBeLessThan(300); expect(f.share, 'Anteil des Begleiters').toBeGreaterThan(0.18); expect(f.share).toBeLessThan(0.55);
  };
  it.each([['valtheris', 'guardian', 'c_arcanist', 'wanderer', 6], ['sanctum', 'soulcaller', 'c_guardian', 'wanderer', 11], ['ashlands', 'shade', 'c_healer', 'wanderer', 16], ['citadel', 'guardian', 'c_hunter', 'wanderer', 21], ['valtheris', 'shade', 'c_healer', 'veteran', 12], ['citadel', 'guardian', 'c_healer', 'nightmare', 30]] as [RegionId, ClassId, CompanionId, DifficultyId, number][])('%s: %s mit %s auf %s', check, 60000);
  // Neues Tempo: Level 16 erreicht man dort erst nach dem Endboss, darum die Aschelande auf 11. Dazu die Ankunft mit dem niedrigsten Level, mit dem sich ein Gebiet öffnet (REGION_FROM).
  it.each([['ashlands', 'shade', 'c_healer', 'wanderer', 11], ['citadel', 'guardian', 'c_healer', 'nightmare', 30], ['valtheris', 'arcanist', 'c_guardian', 'wanderer', 4], ['sanctum', 'shade', 'c_guardian', 'wanderer', 6], ['ashlands', 'arcanist', 'c_guardian', 'wanderer', 9], ['citadel', 'soulcaller', 'c_guardian', 'wanderer', 12]] as [RegionId, ClassId, CompanionId, DifficultyId, number][])('neues Tempo: %s: %s mit %s auf %s', (...row) => { usePace(true); check(...row); }, 60000);
});
