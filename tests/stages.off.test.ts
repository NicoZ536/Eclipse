/** Ausgeschaltete Etappen kommen im Spiel nicht vor: kein Ort, kein Gespräch, kein Ziel, kein verschlossener Punkt auf der Karte. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), FROST_READY: false, DOORS_READY: false, HUNTS_READY: false, LIGHT_READY: false, CHAIN_READY: false }));
import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { HUB_NPCS } from '../src/data/npcs';
import { REGION_GATE } from '../src/data/regions';
import { SPECIALS } from '../src/data/specials';
import { newProfile } from '../src/meta/profile';
import { updateUnlocks } from '../src/meta/run';
import { generateLevel } from '../src/sim/world/generator';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';
import { PLACES } from '../src/ui/panels/buildings/realm';

const HINT = /Frostkrone|Winterburg|\bEdda\b|Halvar|vereiste|Laterne|Jagdbrett|Hauptm(a|ä)nn|Hauptleute|Kettenglied/i;
describe('Etappen ausgeschaltet', () => {
  it('Karte, Freischaltung und Archiv kennen die Frostkrone nicht', () => {
    expect(EXPEDITION_REGIONS).not.toContain('frostcrown'); expect(PLACES).not.toContain('frostcrown'); expect(REGION_GATE).not.toHaveProperty('frostcrown'); expect(SPECIALS.some((s) => s.needs === 'frost_nurse')).toBe(false);
    const p = newProfile(); p.story.unlockedRegions = [...EXPEDITION_REGIONS]; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'] as const) p.story.bosses[b] = 'eclipse'; updateUnlocks(p, 30); expect(p.story.unlockedRegions).not.toContain('frostcrown');
    expect(bestiary(p, true).filter((b) => HINT.test(b.def.name) || /warden|frost|rime|ice_hound|glacier|^cap_|^sol_|war_hound/.test(b.def.id)).map((b) => b.def.id)).toEqual([]); expect(loreGroups(p).some((g) => g.region === 'frostcrown' || HINT.test(g.name))).toBe(false);
  });
  it('niemand spricht davon, kein Ziel verlangt es', () => {
    for (const n of HUB_NPCS) for (const t of n.talks) expect(/frost|doors|^talk_hunt/.test(t.id), t.id).toBe(false); for (const n of HUB_NPCS) for (const l of n.idle) expect(HINT.test(l.text), l.text).toBe(false); expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]);
  });
  it('in den alten Gebieten steht keine Tür', () => { for (const regionId of EXPEDITION_REGIONS) for (const seed of [3, 11, 27]) { const m = generateLevel({ regionId, seed, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }); expect(m.interactables.some((i) => i.kind === 'ice_door')).toBe(false); expect(m.rooms.some((r) => r.tags.includes('annex'))).toBe(false); } });
});
