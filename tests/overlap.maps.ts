/** Alle Karten des Spiels für die Messung: Gebiete, Zuflucht je Ausbau und Kapitel, erste Mission, jeder Auftrag an jedem Schauplatz, vereiste Türen, früher Morgen. */
import '../src/sim/content';
import { DOOR_IDS, EXPEDITION_REGIONS, type BuildingId, type RegionId } from '../src/contracts/ids';
import type { MapSpec, QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { HUNT_QUESTS } from '../src/data/hunts/quests';
import { DOORS } from '../src/data/doors';
import { siteOf } from '../src/sim/world/gen/sites';
import { SECTIONS } from '../src/sim/world/gen/sections';

export interface Case { group: string; name: string; spec: MapSpec }
const HOUSES: BuildingId[] = ['smithy', 'archive', 'sanctuary', 'market', 'training', 'portal'];
const base = (regionId: RegionId, seed: number, level = 0): MapSpec => ({ regionId, seed, difficulty: 'wanderer', buildings: Object.fromEntries(HOUSES.map((b) => [b, level])) as MapSpec['buildings'] });
export const regionCases = (seeds: readonly number[], regions: readonly RegionId[] = EXPEDITION_REGIONS): Case[] => regions.flatMap((r) => seeds.map((s) => ({ group: r, name: `${r} ${s}`, spec: base(r, s) })));
/** Ausbau aller Gebäude, abgeschlossene Kapitel; 5 = Tageslicht */
export const hubCases = (): Case[] => [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [2, 4], [3, 4], [0, 5], [1, 5], [2, 5], [3, 5]].map(([l, life]) => ({ group: 'hub', name: `Zuflucht ${l}/${life}`, spec: { ...base('hub', 7, l), life, ...(life === 5 ? { dawn: true as const } : {}) } }));
export const prologCases = (): Case[] => [11, 1, 2].map((s) => ({ group: 'prolog', name: `erste Mission ${s}`, spec: { ...base('woods', s), scene: 'prolog' as const } }));
/** Jeder Auftrag an jedem seiner Schauplätze; eigene Abschnitte (`q_…`) kommen von selbst dazu */
export const questCases = (seed = 7): Case[] => [...Object.values(CHAPTERS).flatMap((c) => questsOf(c!)), ...HUNT_QUESTS].flatMap((q) => [...new Set([...q.sites, ...SECTIONS.filter((s) => s.id === `q_${q.id}`).map((s) => s.id)])].flatMap((site): Case[] => {
  const s = siteOf(site); return s ? [{ group: `auftrag ${s.region}`, name: `${q.id}@${site}`, spec: { ...base(s.region, seed), quest: { id: q.id, kind: q.kind, step: q.kind === 'boss' ? 'boss' : 'free', stage: 1, level: 5, site, ...(q.foe ? { foe: q.foe } : {}) } as QuestSpec } }] : [];
}));
export const doorCases = (seed = 3): Case[] => DOOR_IDS.map((id) => ({ group: 'türen', name: `Tür ${id}`, spec: { ...base(DOORS[id].region, seed), door: { id } } as MapSpec }));
export const earlyCases = (seed = 5): Case[] => (['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const).map((r) => ({ group: 'früher Morgen', name: `${r} früh`, spec: { ...base(r, seed), early: true } }));
export const allCases = (): Case[] => [...hubCases(), ...prologCases(), ...regionCases([101, 202, 303, 404, 505, 606]), ...doorCases(), ...earlyCases(), ...questCases()];
