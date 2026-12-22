/** Lohnt sich der Wechsel? Reine Logik ohne DOM. */
import type { CharacterSave, ItemInstance, ProfileSave } from '../../../contracts/meta';
import { canEquip, compareItem, type ItemCompare } from '../../../meta/actions';

/** Unterhalb dieser Veränderung in Prozent zeigt der Vergleich ±0. */
export const NIL = 0.05;
/** Spürbarer Gewinn, der einen Verlust auf der anderen Seite mindestens vierfach aufwiegt. */
export const isGain = (v: Pick<ItemCompare, 'damage' | 'toughness'>): boolean => { const hi = Math.max(v.damage, v.toughness), lo = Math.min(v.damage, v.toughness); return hi >= NIL && (lo > -NIL || -lo * 4 <= hi); };
const wearKey = (i: ItemInstance) => `${i.uid}+${i.upgrade}~${i.rerolls ?? 0}`;
const verdicts = new WeakMap<ItemInstance, { key: string; better: boolean }>();
/** Stärker als das Getragene? Dieselbe Rechnung wie in der Gegenüberstellung, damit Pfeil und Zahlen nie auseinanderlaufen; je Ausrüstungsstand gemerkt. */
export function isBetter(p: ProfileSave, c: CharacterSave, it: ItemInstance): boolean {
  if (!canEquip(c, it)) return false;
  const key = [wearKey(it), c.id, c.level, ...Object.values(c.equipment).map((i) => (i ? wearKey(i) : '')), JSON.stringify([c.attributes, c.talents, c.loadout, p.hub.sanctuary])].join('|'), known = verdicts.get(it); if (known?.key === key) return known.better;
  const cmp = compareItem(p, c, it), better = !!cmp && cmp.current?.uid !== it.uid && (!cmp.current || isGain(cmp)); verdicts.set(it, { key, better }); return better;
}
