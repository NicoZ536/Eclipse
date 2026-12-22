import '../../src/sim/content';
import { BUILDING_IDS, DIFFICULTY_IDS, EXPEDITION_REGIONS } from '../../src/contracts/ids';
import type { ProfileSave } from '../../src/contracts/meta';
import { buildSetup } from '../../src/meta/setup';
import type { Hero } from './backend';

/** Was ein Charakter aus seinem gespeicherten Stand in einen Raum mitbringt. */
export function heroOf(p: ProfileSave, characterId: string, rev: number): Hero | 'no_character' {
  const c = p.characters.find((x) => x.id === characterId); if (!c) return 'no_character';
  const setup = buildSetup(p, c); setup.story = setup.story?.filter((f) => /^[\w-]{1,48}$/.test(f)).slice(0, 400); // wie sanitizeSetup: Der Stand kommt vom Browser
  return { characterId, rev, setup, base: { buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, p.hub.buildings[b]])) as Hero['base']['buildings'], regions: EXPEDITION_REGIONS.filter((r) => p.story.unlockedRegions.includes(r)), difficulties: DIFFICULTY_IDS.filter((d) => p.story.unlockedDifficulties.includes(d)) } };
}
