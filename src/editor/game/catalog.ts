import type { DifficultyId, RegionId } from '../../contracts/ids';
import type { QuestSpec } from '../../contracts/sim';
import { DIFFICULTY_IDS, EXPEDITION_REGIONS } from '../../contracts/ids';
import { CHAPTERS, questsOf } from '../../data/chapters';
import { OWN_OFFERS } from '../../data/chapters/own';
import { HUNT_QUESTS } from '../../data/hunts/quests';
import { questAt } from '../../meta/chapters';
import { siteOf } from '../../sim/world/gen/sites';
import { Classes, Companions, Enemies, Regions, Summons } from '../../sim/registry';

export interface QuestEntry { id: string; name: string; kind: string; region: RegionId; spec: QuestSpec }
/** Was es im Spiel zur Auswahl gibt, unabhängig vom Fortschritt des Wanderers. */
export interface Catalog { regions: { id: RegionId; name: string }[]; difficulties: { id: DifficultyId; name: string }[]; quests: QuestEntry[]; classes: { id: string; name: string }[]; enemies: { id: string; name: string }[]; companions: { id: string; name: string }[]; summons: { id: string; name: string }[] }
const GRADES: Record<DifficultyId, string> = { wanderer: 'Wanderer', veteran: 'Veteran', nightmare: 'Albtraum', eclipse: 'Eclipse' };
const names = <T extends { id: string; name: string }>(l: readonly T[]) => l.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'de'));

export function createCatalog(): Catalog {
  const quests: QuestEntry[] = []; for (const c of Object.values(CHAPTERS)) for (const t of questsOf(c)) { const q = questAt(t.id); if (q) quests.push({ id: t.id, name: t.name, kind: t.kind, ...q }); }
  for (const [id, o] of OWN_OFFERS) if (!quests.some((x) => x.id === id)) quests.push({ id, name: o.text.name, kind: o.text.kind, ...questAt(id)! });
  for (const t of HUNT_QUESTS) { const site = t.sites[0]!, region = siteOf(site)?.region; if (region) quests.push({ id: t.id, name: t.name, kind: t.kind, region, spec: { id: t.id, kind: t.kind, step: 'free', stage: 0, level: Regions.get(region).level, site, ...(t.foe ? { foe: t.foe } : {}) } }); }
  return { regions: EXPEDITION_REGIONS.map((id) => ({ id, name: Regions.get(id).name })), difficulties: DIFFICULTY_IDS.map((id) => ({ id, name: GRADES[id] })), quests, classes: names(Classes.all()), enemies: names(Enemies.all()), companions: names(Companions.all()), summons: names(Summons.all()) };
}
