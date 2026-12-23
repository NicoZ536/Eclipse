/** Lohn der ersten Mission. Wer sie überspringt, bekommt dasselbe. */
import type { ClassId, ResourceId } from '../../contracts/ids';
import type { ItemInstance } from '../../contracts/meta';
import { Rng, hashString } from '../../core/rng';
import { Classes } from '../../sim/registry';
import { generateItem } from '../items';
import { pace } from '../pace';
import { findTrait } from '../traits';

/** Die erste Prägung, die jemand sieht, versteht jeder sofort: Der erste Treffer gegen jeden Gegner ist stärker. */
const FIRST_TRAIT = { id: 'tr_opener', value: findTrait('tr_opener')!.tiers[0]! };
/** Waffe aus der Truhe im Rasthaus: für jede Klasse fest, von derselben Art wie die Startwaffe und spürbar besser */
export function foundWeapon(classId: ClassId): ItemInstance {
  const it = generateItem(new Rng(hashString(`strasse_${classId}`)), { itemLevel: 4, classId, slot: 'weapon', weapon: Classes.get(classId).weapons[0]!.type, rarity: 'uncommon' }); it.uid = foundId(classId); it.isNew = true; it.traits = [{ ...FIRST_TRAIT }]; return it;
}
export const foundId = (classId: ClassId) => `strasse_${classId}`;
/** Reicht für das erste Verstärken an der Schmiede und ein Stück des ersten Ausbaus. */
export const PROLOG_RESOURCES: Partial<Record<ResourceId, number>> = { get gold() { return pace().prolog.gold; }, get essence() { return pace().prolog.essence; }, moonwood: 12 };
export const PROLOG_LEVEL = 2;
