/**
 * Alle Spielstand-Aktionen der UI. Signaturen sind Vertrag zwischen UI und „Fortschritt & Beute“.
 * Jede Funktion liefert eine MetaAction, die Profil/Charakter ändert oder mit { ok:false, message } ablehnt.
 */
import type { AttributeId, CharacterSave, ItemInstance, MetaAction, ProfileSave, RunSummary } from '../contracts/meta';
import type { BuildingId, EquipSlot, RegionId, DifficultyId, ResourceId, WeaponType, Rarity } from '../contracts/ids';
import type { RunPlayerLoot, RunState } from '../contracts/sim';
const todo: MetaAction = () => ({ ok: false, message: 'Noch nicht verfügbar' });
export type Cost = Partial<Record<ResourceId, number>>;
// Ausrüstung
export const equip = (_uid: string, _slot?: EquipSlot): MetaAction => todo;
export const unequip = (_slot: EquipSlot): MetaAction => todo;
export const toggleLock = (_uid: string): MetaAction => todo;
export const markSeen = (_uid: string): MetaAction => todo;
export const salvage = (_uids: string[]): MetaAction => todo;
export const sell = (_uids: string[]): MetaAction => todo;
// Charakter
export const spendAttribute = (_id: AttributeId, _n: number): MetaAction => todo;
export const learnTalent = (_id: string): MetaAction => todo;
export const resetTalents = (): MetaAction => todo;
export const setAbility = (_slot: 0 | 1 | 2 | 3, _abilityId: string): MetaAction => todo;
export const setUltimate = (_id: string): MetaAction => todo;
export const setSpecial = (_id: string | null): MetaAction => todo;
// Basis
export const upgradeBuilding = (_id: BuildingId): MetaAction => todo;
export const upgradeItem = (_uid: string): MetaAction => todo;
export const rerollAffix = (_uid: string, _index: number): MetaAction => todo;
export const craftItem = (_o: { slot: ItemInstance['slot']; weapon?: WeaponType; rarity: Rarity }): MetaAction => todo;
export const buyMarketItem = (_index: number): MetaAction => todo;
export const refreshMarket = (): MetaAction => todo;
export const buySanctuary = (_id: string): MetaAction => todo;
export const unlockAbility = (_id: string): MetaAction => todo;
export const exchange = (_from: ResourceId, _to: ResourceId, _amount: number): MetaAction => todo;
// Kosten/Vorschau für die UI (null = Maximum erreicht oder unmöglich)
export const buildingCost = (_p: ProfileSave, _id: BuildingId): Cost | null => null;
export const itemUpgradeCost = (_p: ProfileSave, _it: ItemInstance): Cost | null => null;
export const rerollCost = (_p: ProfileSave, _it: ItemInstance): Cost | null => null;
export const craftCost = (_p: ProfileSave, _r: Rarity): Cost | null => null;
export const sellValue = (_it: ItemInstance): number => 0;
export const salvageValue = (_it: ItemInstance): Cost => ({});
export const canAfford = (p: ProfileSave, c: Cost): boolean => Object.entries(c).every(([k, v]) => p.resources[k as ResourceId] >= (v ?? 0));
export const xpForLevel = (level: number): number => Math.round(80 * Math.pow(level, 1.55));
// Lauf
/** Verrechnet einen beendeten Lauf mit dem Spielstand und liefert die Abrechnung für den Ergebnisbildschirm. */
export function applyRunResult(p: ProfileSave, c: CharacterSave, run: RunState, loot: RunPlayerLoot, victory: boolean): RunSummary {
  const kept: Cost = {}, lost: Cost = {}; for (const k in loot.resources) { const v = loot.resources[k as ResourceId]!, keep = victory ? v : Math.floor(v * 0.5); kept[k as ResourceId] = keep; lost[k as ResourceId] = v - keep; p.resources[k as ResourceId] += keep; }
  c.xp += loot.xp; return { victory, regionId: run.regionId, difficulty: run.difficulty, time: run.time, kills: loot.kills, damage: loot.damage, secrets: run.secrets, xpGained: loot.xp, levelsGained: 0, kept, lost, itemsKept: loot.items, itemsLost: 0, unlocked: [] };
}
export const canEnter = (p: ProfileSave, r: RegionId, d: DifficultyId): boolean => p.story.unlockedRegions.includes(r) && p.story.unlockedDifficulties.includes(d);
