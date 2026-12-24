/** Nur die Frostkrone ist an: Von den vereisten Türen ist nichts zu sehen, weder auf Karten noch in Gesprächen, am Portal oder in den Zielen. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), FROST_READY: true, DOORS_READY: false, HUNTS_READY: false }));
import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { HUB_NPCS } from '../src/data/npcs';
import { doorFor, doorsAt } from '../src/meta/doors';
import { newProfile } from '../src/meta/profile';
import { Statuses } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { bestiary } from '../src/ui/panels/buildings/library';

const HINT = /vereist\w* Tür|zugefroren\w* Tür|\bJorid\b|Jagdbrett|Wärter hinter/i, buildings = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 };
describe('Türen ausgeschaltet', () => {
  it('keine Karte hat eine Tür, auch keine Auftragskarte, und niemand wählt eine aus', () => {
    for (const regionId of EXPEDITION_REGIONS) for (const seed of [2, 4, 11]) { expect(doorFor([['boss_frost_nurse']], regionId, seed)).toEqual({}); expect(doorFor([[]], regionId, seed, true)).toEqual({}); expect(generateLevel({ regionId, seed, difficulty: 'wanderer', buildings }).interactables.some((i) => i.kind === 'ice_door')).toBe(false); }
    expect(doorsAt({ boss_frost_nurse: 1 }, 'woods')).toBeNull(); expect(Statuses.all().some((s) => s.id === 'breathless'), 'Atemnot stünde sonst im Handbuch').toBe(false);
  });
  it('niemand spricht davon, kein Ziel verlangt es, das Archiv kennt keinen Wärter', () => {
    for (const n of HUB_NPCS) { expect(n.talks.filter((t) => /doors/.test(t.id)).map((t) => t.id)).toEqual([]); expect(n.idle.filter((l) => HINT.test(l.text)).map((l) => l.text)).toEqual([]); } expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]);
    const p = newProfile(); p.story.unlockedRegions = [...EXPEDITION_REGIONS]; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse'] as const) p.story.bosses[b] = 'eclipse'; expect(bestiary(p, true).filter((b) => /(mill|lodge|archive|belfry|bath|boat|forge|kiln)_warden/.test(b.def.id)).map((b) => b.def.id)).toEqual([]);
  });
});
