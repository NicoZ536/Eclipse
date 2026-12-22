/** Ganze Expeditionen auf echten Karten: Bot plus Begleiter vom Start bis zum Boss. */
import { describe, expect, it } from 'vitest';
import { BTN } from '../src/contracts/sim';
import type { ClassId, CompanionId, RegionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Regions } from '../src/sim/registry';
import { navOf } from '../src/sim/ai/nav';
import { dist } from '../src/core/math';
import { spec } from './helpers';
import { drive, hero } from './ai.bot';

function expedition(region: RegionId, cls: ClassId, comp: CompanionId, seed: number) {
  const w = new World(spec(region, seed)), level = Regions.get(region).level + 1, p = hero(w, cls, level, 1.25), c = w.addCompanion(p.id, comp, level); let far = 0, t = 0;
  for (; t < 900 && w.state.run.phase === 'active'; t += 1 / 60) {
    if (w.state.actors.some((e) => e.team === 'foes' && !e.dead && e.mem.alert && dist(e.x, e.z, p.x, p.z) < 16)) drive(w, p);
    else { const g = w.state.run.goal, inp = { seq: 0, mx: 0, mz: 0, aimX: p.x, aimZ: p.z, buttons: 0, targetId: 0 }, n = navOf(w); if (g) {
      const wp = n.waypoint(p.x, p.z, g.x, g.z, p.radius) ?? w.state.gates.filter((q) => q.look === 'veil').map((q) => n.waypoint(p.x, p.z, q.x, q.z, p.radius)).find((q) => q) /* lange Brücken übersteigen die Suchweite: erst zum Tor */ ?? w.map.rooms.map((r) => ({ r, d: dist(r.x, r.z, g.x, g.z) })).sort((a, b) => a.d - b.d).map(({ r }) => n.waypoint(p.x, p.z, r.x, r.z, p.radius)).find((q) => q);
      if (wp) { const d = dist(p.x, p.z, wp.x, wp.z) || 1; inp.mx = (wp.x - p.x) / d; inp.mz = (wp.z - p.z) / d; } if (dist(p.x, p.z, g.x, g.z) < 7 && w.state.tick % 120 < 100) inp.buttons |= BTN.interact; } w.inputs.set(p.id, inp); }
    w.step(); w.drain(); if (w.isAlive(c) && w.isAlive(p) && dist(c.x, c.z, p.x, p.z) > 26) far++;
  }
  return { phase: w.state.run.phase, t, far: far / 60 };
}
describe('KI: Expedition mit Begleiter', () => {
  it.each([['woods', 'guardian', 'c_healer', 1], ['valtheris', 'soulcaller', 'c_guardian', 2], ['sanctum', 'shade', 'c_healer', 3], ['ashlands', 'guardian', 'c_healer', 1], ['citadel', 'soulcaller', 'c_hunter', 2]] as [RegionId, ClassId, CompanionId, number][])('%s ist mit %s und %s solo zu schaffen', (r, cls, comp, seed) => { const e = expedition(r, cls, comp, seed); expect(e.phase).toBe('victory'); expect(e.t).toBeGreaterThan(120); expect(e.far).toBeLessThan(3); }, 60000);
});
