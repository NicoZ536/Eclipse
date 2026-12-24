/** Hafen: Boot ausbauen, Mahlzeit bestellen, alte Spielstände. Im Lauf wirkt beides, danach ist aufgegessen. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), SEA_READY: true }));
import '../src/sim/content';
import { BOAT_STEPS, MEALS } from '../src/data/harbor';
import { harborView, orderMeal, upgradeBoat } from '../src/meta/harbor';
import { applyRunResult } from '../src/meta/actions';
import { newProfile } from '../src/meta/profile';
import { SAVE_VERSION } from '../src/contracts/meta';
import { exportText, importText } from '../src/meta/saving/envelope';
import { buildSetup } from '../src/meta/setup';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { hero, loot, runState } from './meta.helpers';
import { run, spec } from './helpers';

const rich = () => { const { p, c } = hero({ rich: true }); p.story.flags.boss_fleet_captain = 1; Object.assign(p.resources, { gold: 50000, essence: 5000, seaamber: 500 }); return { p, c }; };
/** Lauf im Nebelmeer mit dem, was dieser Spielstand mitbringt */
const embark = ({ p, c }: ReturnType<typeof rich>) => { const s = spec('mistsea', 7), w = new World(s, generateLevel(s)), a = w.addPlayer(buildSetup(p, c)); run(w, 1.5); return { w, a, boat: w.state.interactables.find((i) => i.kind === 'boat')! }; };

describe('Hafen', () => {
  it('ist erst nach dem Sieg über Runa offen', () => { const { p, c } = hero({ rich: true }); expect(upgradeBoat()(p, c).ok).toBe(false); expect(orderMeal('soup')(p, c).ok).toBe(false); });
  it('baut das Boot in drei Schritten aus, jeder kostet und zählt genau einmal', () => {
    const { p, c } = rich(); for (let n = 0; n < BOAT_STEPS.length; n++) { const v = harborView(p), amber = p.resources.seaamber; expect(v.level).toBe(n); expect(upgradeBoat()(p, c).ok).toBe(true); expect(p.resources.seaamber).toBe(amber - (v.cost!.seaamber ?? 0)); }
    expect(harborView(p)).toMatchObject({ level: 3, cost: null }); expect(upgradeBoat()(p, c).ok).toBe(false);
  });
  it('nimmt nichts, wenn etwas fehlt', () => { const { p, c } = rich(); p.resources.seaamber = 0; const gold = p.resources.gold; expect(upgradeBoat()(p, c).ok).toBe(false); expect(p.resources.gold).toBe(gold); expect(harborView(p).level).toBe(0); });
  it('eine Mahlzeit ersetzt die andere und ist nach dem Lauf aufgegessen', () => {
    const { p, c } = rich(); for (const m of MEALS) { expect(orderMeal(m.id)(p, c).ok).toBe(true); expect(harborView(p).meal?.id).toBe(m.id); expect(orderMeal(m.id)(p, c).ok).toBe(false); } expect(orderMeal('kuchen')(p, c).ok).toBe(false);
    applyRunResult(p, c, runState(), loot(), true); expect(harborView(p).meal).toBeNull();
  });
  it('im Lauf fährt das ausgebaute Boot', () => { const r = rich(); for (let i = 0; i < 3; i++) upgradeBoat()(r.p, r.c); expect(embark(r).boat.data.level).toBe(3); expect(embark(rich()).boat.data.level ?? 0).toBe(0); });
  it('jede Mahlzeit wirkt beim Helden, auch in alten Gebieten, und nur einmal', () => {
    for (const region of ['mistsea', 'woods'] as const) { const go = (meal?: string) => { const r = rich(); if (meal) expect(orderMeal(meal)(r.p, r.c).ok).toBe(true); const s = spec(region, 7), w = new World(s, generateLevel(s)), a = w.addPlayer(buildSetup(r.p, r.c)); run(w, 3); return a; }, bare = go();
      expect(go('soup').stats.maxHp / bare.stats.maxHp, region).toBeCloseTo(1.08, 2); expect(go('herring').stats.power / bare.stats.power, region).toBeCloseTo(1.06, 2); expect(go('bread').potions, region).toBe(bare.potions + 2); }
  });
});
describe('Spielstände', () => {
  it('ein alter Stand ohne Nebelmeer lädt unverändert und kennt null Bernstein', () => {
    const p = newProfile(), old = JSON.parse(JSON.stringify({ ...p, version: SAVE_VERSION })); delete old.resources.seaamber; const got = importText(JSON.stringify(old)).profile; expect(got.resources.seaamber).toBe(0); expect(got.story.flags).toEqual(p.story.flags); expect(got.story.unlockedRegions).toEqual(p.story.unlockedRegions);
  });
  it('Fortschritt aus dem Nebelmeer übersteht Sichern und Laden', () => { const { p, c } = rich(); upgradeBoat()(p, c); orderMeal('soup')(p, c); p.story.bosses.fleet_captain = 'veteran'; const q = importText(exportText(p)).profile; expect(harborView(q)).toEqual(harborView(p)); expect(q.resources.seaamber).toBe(p.resources.seaamber); expect(q.story.bosses.fleet_captain).toBe('veteran'); });
});
