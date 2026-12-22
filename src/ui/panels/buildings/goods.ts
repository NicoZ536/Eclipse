/** Rechenhilfen für Listen von Gegenständen. Ohne DOM. */
import { RARITIES, type Rarity } from '../../../contracts/ids';
import type { AffixStat, ItemInstance } from '../../../contracts/meta';
import { affixDef, formatValue } from '../../../data/affixes';
import { isValuable } from '../hero/bag';

const rank = (r: Rarity) => RARITIES.indexOf(r);
/** Seltenes zuerst, dann nach Gegenstandslevel */
export const byWorth = (a: ItemInstance, b: ItemInstance) => rank(b.rarity) - rank(a.rarity) || b.itemLevel - a.itemLevel;
/** Kostbares, das eine Rückfrage verdient: dieselbe Regel wie im Inventar */
export const precious = (items: readonly ItemInstance[]) => items.filter(isValuable);
/** Kleinste Stufe von 0 bis `max`, die passt; passt keine, gilt die letzte. */
export function fitStep(max: number, fits: (step: number) => boolean): number { for (let n = 0; n < max; n++) if (fits(n)) return n; fits(max); return max; }
/** „A, B und 3 weitere“: Aufzählung, die sichtbar endet statt abzureißen */
export const someOf = (names: readonly string[], max: number): string => (names.length <= max + 1 ? names.join(', ') : `${names.slice(0, max).join(', ')} und ${names.length - max} weitere`);
/** Alle freien Gegenstände einer Seltenheit an- oder abwählen: Sind schon alle gewählt, werden sie abgewählt. `spare` lässt liegen, was der Held besser selbst trägt. */
export function toggleRarity(chosen: ReadonlySet<string>, items: readonly ItemInstance[], r: Rarity, spare: (i: ItemInstance) => boolean = () => false): Set<string> {
  const out = new Set(chosen), free = items.filter((i) => i.rarity === r && !i.locked && !spare(i)), all = free.every((i) => out.has(i.uid)); for (const i of free) if (all) out.delete(i.uid); else out.add(i.uid); return out;
}
/** Vorher und nachher; verschwindet der Unterschied im Runden, wird genauer angezeigt. */
export function fromTo(stat: AffixStat, a: number, b: number): [string, string] {
  const x = formatValue(stat, a), y = formatValue(stat, b); if (x !== y || a === b) return [x, y];
  const pct = affixDef(stat).format === 'percent', fine = (v: number) => (pct ? v * 100 : v).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (pct ? ' %' : ''); return [fine(a), fine(b)];
}
