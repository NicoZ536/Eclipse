/** Rechenhilfen für Listen von Gegenständen. Ohne DOM. */
import { RARITIES, type Rarity } from '../../../contracts/ids';
import type { AffixStat, ItemInstance } from '../../../contracts/meta';
import { affixDef, formatValue } from '../../../data/affixes';

const rank = (r: Rarity) => RARITIES.indexOf(r);
/** Seltenes zuerst, dann nach Gegenstandslevel */
export const byWorth = (a: ItemInstance, b: ItemInstance) => rank(b.rarity) - rank(a.rarity) || b.itemLevel - a.itemLevel;
/** Kostbares, das eine Rückfrage verdient */
export const precious = (items: readonly ItemInstance[]) => items.filter((i) => rank(i.rarity) >= rank('epic'));
/** Alle freien Gegenstände einer Seltenheit an- oder abwählen: Sind schon alle gewählt, werden sie abgewählt. */
export function toggleRarity(chosen: ReadonlySet<string>, items: readonly ItemInstance[], r: Rarity): Set<string> {
  const out = new Set(chosen), free = items.filter((i) => i.rarity === r && !i.locked), all = free.every((i) => out.has(i.uid)); for (const i of free) if (all) out.delete(i.uid); else out.add(i.uid); return out;
}
/** Vorher und nachher; verschwindet der Unterschied im Runden, wird genauer angezeigt. */
export function fromTo(stat: AffixStat, a: number, b: number): [string, string] {
  const x = formatValue(stat, a), y = formatValue(stat, b); if (x !== y || a === b) return [x, y];
  const pct = affixDef(stat).format === 'percent', fine = (v: number) => (pct ? v * 100 : v).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (pct ? ' %' : ''); return [fine(a), fine(b)];
}
