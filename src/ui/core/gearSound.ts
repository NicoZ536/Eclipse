/** Welcher Klang zu einem Ausrüstungsstück gehört: nach Stoff, nicht nach Wert. */
import { weaponKin } from '../../contracts/ids';
import type { UiSound } from '../../contracts/app';
import type { ItemInstance } from '../../contracts/meta';
import { findBase } from '../../data/items/bases';

const OFFHAND: Record<string, UiSound> = { shield: 'ui_wear_plate', horn: 'ui_wear_shaft', vials: 'ui_wear_trinket', cloak: 'ui_wear_soft', tome: 'ui_wear_soft', ward: 'ui_wear_trinket', lantern: 'ui_wear_plate', charm: 'ui_wear_trinket' };
const WEAPON: Record<string, UiSound> = { hammer: 'ui_wear_shaft', staff: 'ui_wear_shaft', soulstaff: 'ui_wear_shaft', totem: 'ui_wear_shaft', runefocus: 'ui_wear_trinket', crystal: 'ui_wear_trinket', cursedbook: 'ui_wear_soft' };
export function wearSound(it: Pick<ItemInstance, 'slot' | 'weapon' | 'baseId'>): UiSound {
  if (it.slot === 'weapon') return WEAPON[weaponKin(it.weapon ?? '')] ?? 'ui_wear_blade'; if (it.slot === 'offhand') return OFFHAND[/^o_(.+)_\d$/.exec(it.baseId)?.[1] ?? ''] ?? 'ui_wear_plate';
  if (it.slot === 'amulet' || it.slot === 'ring') return 'ui_wear_trinket'; return findBase(it.baseId)?.weight === 'heavy' ? 'ui_wear_plate' : 'ui_wear_soft';
}
