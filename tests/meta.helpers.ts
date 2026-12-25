import '../src/sim/content';
import type { ClassId, DifficultyId, RegionId } from '../src/contracts/ids';
import { RESOURCE_IDS, SMITH_IDS } from '../src/contracts/ids';
import type { CharacterSave, MetaAction, ProfileSave } from '../src/contracts/meta';
import type { RunPlayerLoot, RunState } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import { type GenerateOpts, generateItem } from '../src/data/items';
import { newCharacter, newProfile } from '../src/meta/profile';
import { seedMeta } from '../src/meta/common';

export function hero(o: { cls?: ClassId; level?: number; rich?: boolean; hub?: number } = {}): { p: ProfileSave; c: CharacterSave; act: (a: MetaAction) => ReturnType<MetaAction> } {
  seedMeta(1234); const p = newProfile(), c = newCharacter('Test', o.cls ?? 'guardian'); p.characters.push(c); p.activeCharacter = c.id;
  if (o.level) { c.level = o.level; c.attributePoints = (o.level - 1) * 3; c.talentPoints = o.level - 1; }
  if (o.rich) for (const r of RESOURCE_IDS) p.resources[r] = 1_000_000;
  if (o.hub) for (const b in p.hub.buildings) p.hub.buildings[b as 'smithy'] = o.hub;
  return { p, c, act: (a) => a(p, c) };
}
let n = 1;
export const item = (o: Partial<GenerateOpts> = {}) => generateItem(new Rng(n++ * 7919), { itemLevel: 10, classId: 'guardian', ...o });
export const runState = (o: { region?: RegionId; difficulty?: DifficultyId; cleared?: number; time?: number; secrets?: number } = {}): RunState => ({
  phase: 'victory', regionId: o.region ?? 'woods', difficulty: o.difficulty ?? 'wanderer', seed: 1, time: o.time ?? 720, endT: 3, objective: '', goal: null, discovered: [], cleared: Array.from({ length: o.cleared ?? 0 }, (_, i) => i), enemiesLeft: 0, loot: {}, boons: {}, bossId: 0, secrets: o.secrets ?? 0,
});
export const loot = (o: Partial<RunPlayerLoot> = {}): RunPlayerLoot => ({ xp: 0, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0, ...o });

/** Das Kapitel der Kette ist gespielt; ohne `won` stehen die Siege über beide Schmiede noch aus */
export function chainDone(p: ProfileSave, won = true) { (p.story.chapters ??= {}).skychain = { stage: 5, free: 0, have: 0, fails: 0, n: 12, log: [] }; if (won) for (const s of SMITH_IDS) p.story.flags[`boss_${s}`] = 1; }
