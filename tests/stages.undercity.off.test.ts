/** Unterstadt noch nicht freigeschaltet: Von Gebiet, Bossen, Funden und Gängen ist nirgends etwas zu sehen. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), UNDERCITY_READY: false }));
import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { HUB_NPCS } from '../src/data/npcs';
import { ITEM_BASES } from '../src/data/items';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { tunnelsFrom } from '../src/data/tunnels';
import { REGION_GATE } from '../src/data/regions';
import { newProfile } from '../src/meta/profile';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';
import { PLACES } from '../src/ui/panels/buildings/realm';

const HINT = /Unterstadt|Osric|Wenzel|Glockenmessing|Kellertür|Stollengräber/;
describe('Unterstadt ausgeschaltet', () => {
  it('keine Reise, kein Gang und kein Fund von dort', () => {
    expect(EXPEDITION_REGIONS).not.toContain('undercity'); expect(PLACES).not.toContain('undercity'); expect(REGION_GATE).not.toHaveProperty('undercity'); for (const r of EXPEDITION_REGIONS) expect(tunnelsFrom(r)).toEqual([]);
    expect(ITEM_BASES.filter((b) => b.from === 'undercity' || b.from === 'councilman')).toEqual([]); expect(LEGENDARIES.filter((l) => l.from === 'undercity' || l.from === 'councilman')).toEqual([]);
  });
  it('niemand spricht davon, kein Ziel und kein Eintrag im Archiv nennt sie', () => {
    expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]); for (const n of HUB_NPCS) expect(HINT.test(JSON.stringify(n.talks)), n.id).toBe(false);
    expect(bestiary(newProfile(), true).filter((b) => HINT.test(`${b.def.name} ${b.def.desc}`)).map((b) => b.def.id)).toEqual([]); expect(loreGroups(newProfile()).some((g) => g.region === 'undercity' || HINT.test(g.name))).toBe(false);
  });
});
