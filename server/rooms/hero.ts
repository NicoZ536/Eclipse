import '../../src/sim/content';
import { BUILDING_IDS, DIFFICULTY_IDS, EXPEDITION_REGIONS } from '../../src/contracts/ids';
import type { ItemInstance, ProfileSave } from '../../src/contracts/meta';
import { traitsOf } from '../../src/data/traits';
import { checksum } from '../../src/meta/saving/envelope';
import { chapterView } from '../../src/meta/chapters';
import { buildSetup } from '../../src/meta/setup';
import type { Hero } from './backend';

/** Ein Stück mit genau diesen Werten; Schloss und Neu-Zeichen zählen nicht. */
export const gearMark = (i: ItemInstance): string => `${i.uid}:${checksum(JSON.stringify([i.baseId, i.slot, i.rarity, i.itemLevel, i.classId, i.weapon, i.base, i.affixes, i.legendary, i.setId, i.upgrade, traitsOf(i)]))}`;
/** Was ein Charakter aus seinem gespeicherten Stand in einen Raum mitbringt. */
export function heroOf(p: ProfileSave, characterId: string, rev: number): Hero | 'no_character' {
  const c = p.characters.find((x) => x.id === characterId); if (!c) return 'no_character';
  const setup = buildSetup(p, c); setup.story = setup.story?.filter((f) => /^[\w-]{1,48}$/.test(f)).slice(0, 400); // wie sanitizeSetup: Der Stand kommt vom Browser
  const worn = Object.values(c.equipment).filter((i) => !!i).map(gearMark);
  return { characterId, rev, setup, gear: { worn, all: [...worn, ...c.inventory.map(gearMark)] }, base: { buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, p.hub.buildings[b]])) as Hero['base']['buildings'], regions: EXPEDITION_REGIONS.filter((r) => p.story.unlockedRegions.includes(r)), difficulties: DIFFICULTY_IDS.filter((d) => p.story.unlockedDifficulties.includes(d)), quests: Object.fromEntries(p.story.unlockedRegions.flatMap((r) => { const l = chapterView(p, r)?.offers; return l?.length ? [[r, l.map((o) => o.spec)]] : []; })) } };
}
