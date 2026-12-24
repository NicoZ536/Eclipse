/** Grenzen der Werte einer Figur. Eigene Datei, damit der Kampf nicht die ganze Eingangsprüfung samt Gegenständen mitbringt. */
import type { StatBlock } from '../contracts/sim';
import { clamp } from '../core/math';

/** Erlaubter Bereich je Wert: weit über allem, was Ausrüstung hergibt, aber endlich und ohne Division durch null. */
export const RANGE: Record<Exclude<keyof StatBlock, 'elem'>, [number, number]> = {
  maxHp: [1, 1e9], maxEnergy: [1, 1e6], maxStamina: [1, 1e6], hpRegen: [-1e6, 1e6], energyRegen: [-1e6, 1e6], staminaRegen: [-1e6, 1e6], power: [0, 1e9], armor: [-1e6, 1e6],
  critChance: [-10, 10], critDamage: [0, 100], attackSpeed: [0.1, 10], moveSpeed: [0, 60], cdr: [-10, 10], healPower: [0, 100], lifesteal: [0, 10], resist: [-10, 1],
};
/** Hält auch das Ergebnis der Effekte im Rahmen. */
export function boundStats(s: StatBlock) { for (const k in RANGE) { const key = k as keyof typeof RANGE, [lo, hi] = RANGE[key]; if (!(s[key] >= lo && s[key] <= hi)) s[key] = Number.isNaN(s[key]) ? lo : clamp(s[key], lo, hi); } }
