/** Legt Grundformen der Erweiterung an. Jede gibt nur ihre Mischung an; die Gesamtmenge der Werte ist für alle gleich und wächst leicht mit dem Fundort. */
import { ELEMENTS, type ClassId, type WeaponType } from '../../contracts/ids';
import type { AffixStat, ItemSlotType } from '../../contracts/meta';
import type { ArmorWeight, Gender, ItemBase } from './bases';
import type { ItemLook } from './looks/solids';
import { SOURCE_LEVEL, SOURCE_WORTH, type Source } from './sources';

export type Mix = Partial<Record<AffixStat, number>>;
export type Named = readonly [id: string, name: string, gender: Gender, from: Source, mix: Mix];
/** Was eine Einheit eines Werts kostet, gemessen am Nutzen im Vergleich */
const COST: Partial<Record<AffixStat, number>> = { armor: 0.8, maxHp: 0.85, resist: 0.9, moveSpeed: 1.4, lifesteal: 1.25, attackSpeed: 1.1, strength: 1.15, dexterity: 1.15, intelligence: 1.15, vitality: 1.05 };
/** Ringe tragen nur einen kleinen Grundwert, davon zwei zugleich: Kraft und Leben kosten hier, was sie im Vergleich wirklich bringen */
export const RING_COST: typeof COST = { ...COST, power: 1.9, maxHp: 1.8, vitality: 1.6, strength: 1.4, dexterity: 1.4, intelligence: 1.4 };
/** Auch an der Rüstung ist Angriff teuer: Sonst tauschte der neue Bestand Schutz gegen Schaden, statt eine Wahl zu sein (tests/meta.balance) */
const SUIT_COST: typeof COST = { ...COST, power: 1.9, strength: 1.7, dexterity: 1.7, intelligence: 1.7, critChance: 1.7, critDamage: 1.3, attackSpeed: 1.8, cdr: 1.2, ...Object.fromEntries(ELEMENTS.map((e) => [`elem_${e}`, 1.5])), maxHp: 0.7, vitality: 0.8, resist: 0.8 };
const cost = (m: Mix, c = COST): number => Object.entries(m).reduce((n, [s, k]) => n + k * (c[s as AffixStat] ?? 1), 0);
const round = (v: number) => Math.round(v * 1000) / 1000;
/** Bringt eine Mischung auf die Gesamtmenge `sum` */
export const weigh = (m: Mix, sum: number, c = COST): ItemBase['stats'] => { const f = sum / cost(m, c); return Object.entries(m).map(([stat, k]) => ({ stat: stat as AffixStat, k: round(k * f) })); };
/** Waffen nennen ihre Kraft; je weniger, desto mehr bleibt für den Rest */
export const weaponStats = (m: Mix, worth: number): ItemBase['stats'] => { const { power = 1, ...rest } = m; return [{ stat: 'power', k: round(power * worth) }, ...weigh(rest, (0.9 - (power - 0.95) * 1.9) * worth)]; };

/** Anteil Rüstung am Platz: hält die Gewichte auseinander. Etwas mehr als im ersten Bestand, weil dort fast jedes Teil auch Leben gibt */
const ARMOR: Record<ArmorWeight, number> = { heavy: 1.36, light: 1, cloth: 0.68 }, SUIT_SUM = 1.5;
/** Werte eines Rüstungsteils: `size` = Größe des Platzes mal Fundort */
export const suitStats = (weight: ArmorWeight, mix: Mix, size: number): ItemBase['stats'] => [{ stat: 'armor', k: round(ARMOR[weight] * size) }, ...weigh(mix, (SUIT_SUM - ARMOR[weight] * 0.8) * size, SUIT_COST)];

export interface BaseOpts { classId?: ClassId; weapon?: WeaponType; weight?: ArmorWeight; favors?: ClassId; unique?: string }
const memo = <T>(f: () => T): (() => T) => { let v: T | undefined; return () => (v ??= f()); };
export function base(slot: ItemSlotType, kind: string, [id, name, gender, from]: readonly [string, string, Gender, Source, ...unknown[]], stats: ItemBase['stats'], look: () => ItemLook, o: BaseOpts = {}): ItemBase {
  const minLevel = SOURCE_LEVEL[from]; return { id, name, gender, slot, tier: minLevel >= 21 ? 2 : minLevel >= 10 ? 1 : 0, minLevel, kind, classId: o.classId ?? null, weapon: o.weapon, weight: o.weight, stats, from, look: memo(look), ...(o.favors ? { favors: o.favors } : {}), ...(o.unique ? { unique: o.unique } : {}) };
}
export const worthOf = (from: Source): number => SOURCE_WORTH[from];
