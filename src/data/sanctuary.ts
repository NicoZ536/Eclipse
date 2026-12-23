/** Dauerhafte Verbesserungen des Heiligtums. Gelten für das ganze Profil. */
import type { ResourceId } from '../contracts/ids';
import type { StatBlock } from '../contracts/sim';
import { SANCTUARY_PACE } from './pace';
type Cost = Partial<Record<ResourceId, number>>;
export interface SanctuaryDef {
  id: string; name: string; icon: string; maxRank: number;
  /** Gebäudestufe, die der jeweilige Rang voraussetzt (Index = Rang - 1) */ building: number[];
  /** Gelübde: nur eines aus der Gruppe kann aktiv sein */ group?: 'vow';
  desc(rank: number): string; cost(rank: number): Cost;
  stats?(s: StatBlock, rank: number): void;
  /** Zuwachs je Rang für Dinge außerhalb des Wertblocks */ perk?: Partial<Record<Perk, number>>;
}
/** potions: Tränke, gold/xp/luck/keep: Anteil */
export type Perk = 'potions' | 'gold' | 'xp' | 'luck' | 'keep';

const REGIONAL: ResourceId[] = ['moonwood', 'valtherite', 'tidepearl', 'emberglass', 'voidcore'];
/** Kosten steigen je Rang; höhere Ränge verlangen Rohstoffe späterer Regionen. */
const curve = (essence: number, growth = 1.75) => (r: number): Cost => ({ essence: Math.round((essence * SANCTUARY_PACE.first * (growth * SANCTUARY_PACE.growth) ** (r - 1)) / 5) * 5, [REGIONAL[Math.min(4, r - 1)]!]: 6 + r * 4, ...(r >= 4 ? { shards: (r - 3) * 6 } : {}) });
const five = [0, 1, 1, 2, 3], three = [0, 1, 2];
const vow = (id: string, name: string, desc: string, stats: (s: StatBlock) => void): SanctuaryDef => ({ id, name, icon: id, maxRank: 1, building: [2], group: 'vow', desc: () => desc, cost: () => ({ essence: 260, shards: 12 }), stats });

export const SANCTUARY: readonly SanctuaryDef[] = [
  { id: 'sa_blood', name: 'Blut der Ahnen', icon: 'sa_blood', maxRank: 5, building: five, desc: (r) => `+${3 * r} % maximales Leben.`, cost: curve(35), stats: (s, r) => { s.maxHp *= 1 + 0.03 * r; } },
  { id: 'sa_might', name: 'Zorn der Ahnen', icon: 'sa_might', maxRank: 5, building: five, desc: (r) => `+${2 * r} % Kraft.`, cost: curve(45), stats: (s, r) => { s.power *= 1 + 0.02 * r; } },
  { id: 'sa_stone', name: 'Haut aus Stein', icon: 'sa_stone', maxRank: 5, building: five, desc: (r) => `+${4 * r} % Rüstung, +${r} % Widerstand.`, cost: curve(35), stats: (s, r) => { s.armor *= 1 + 0.04 * r; s.resist += 0.01 * r; } },
  { id: 'sa_flow', name: 'Stiller Strom', icon: 'sa_flow', maxRank: 3, building: three, desc: (r) => `+${5 * r} % Energieregeneration, +${r} % Abklingzeitverkürzung.`, cost: curve(50, 2), stats: (s, r) => { s.energyRegen *= 1 + 0.05 * r; s.cdr += 0.01 * r; } },
  { id: 'sa_breath', name: 'Langer Atem', icon: 'sa_breath', maxRank: 3, building: three, desc: (r) => `+${8 * r} Ausdauer.`, cost: curve(40, 2), stats: (s, r) => { s.maxStamina += 8 * r; } },
  { id: 'sa_flask', name: 'Geweihte Phiole', icon: 'sa_flask', maxRank: 2, building: [1, 3], desc: (r) => `Tränke je Expedition: +${r}.`, cost: (r) => ({ essence: r * 140, shards: r * 6, tidepearl: r * 10 }), perk: { potions: 1 } },
  { id: 'sa_coin', name: 'Totengroschen', icon: 'sa_coin', maxRank: 3, building: three, desc: (r) => `+${8 * r} % Gold aus Beute.`, cost: curve(40, 1.9), perk: { gold: 0.08 } },
  { id: 'sa_memory', name: 'Erinnerung der Toten', icon: 'sa_memory', maxRank: 3, building: three, desc: (r) => `+${5 * r} % Erfahrung.`, cost: curve(45, 1.9), perk: { xp: 0.05 } },
  { id: 'sa_omen', name: 'Gutes Omen', icon: 'sa_omen', maxRank: 3, building: three, desc: (r) => `+${8 * r} % Fundglück.`, cost: curve(60, 2), perk: { luck: 0.08 } },
  { id: 'sa_return', name: 'Faden der Heimkehr', icon: 'sa_return', maxRank: 3, building: three, desc: (r) => `Nach einer Niederlage behältst du ${6 * r} % mehr Vorräte.`, cost: curve(35, 1.8), perk: { keep: 0.06 } },
  vow('vow_blood', 'Gelübde des Blutes', '+10 % Kraft, aber −15 % Heilkraft.', (s) => { s.power *= 1.1; s.healPower *= 0.85; }),
  vow('vow_stone', 'Gelübde des Steins', '+14 % maximales Leben und Rüstung, aber −6 % Lauftempo.', (s) => { s.maxHp *= 1.14; s.armor *= 1.14; s.moveSpeed *= 0.94; }),
  vow('vow_silence', 'Gelübde der Stille', '+10 % Abklingzeitverkürzung, aber −8 % maximales Leben.', (s) => { s.cdr += 0.1; s.maxHp *= 0.92; }),
];
export const findSanctuary = (id: string): SanctuaryDef | undefined => SANCTUARY.find((s) => s.id === id);
export function sanctuaryPerk(ranks: Record<string, number>, perk: Perk): number { let v = 0; for (const s of SANCTUARY) v += (s.perk?.[perk] ?? 0) * (ranks[s.id] ?? 0); return v; }
