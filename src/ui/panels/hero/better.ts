/** Lohnt sich der Wechsel? Reine Logik ohne DOM. */
import type { CharacterSave, ItemInstance, ProfileSave } from '../../../contracts/meta';
import { canEquip, compareItem, type ItemCompare } from '../../../meta/actions';

/** Unterhalb dieser Veränderung in Prozent zeigt der Vergleich ±0. */
export const NIL = 0.05;
/** Spürbarer Gewinn, der einen Verlust auf der anderen Seite mindestens vierfach aufwiegt. */
export const isGain = (v: Pick<ItemCompare, 'damage' | 'toughness'>): boolean => { const hi = Math.max(v.damage, v.toughness), lo = Math.min(v.damage, v.toughness); return hi >= NIL && (lo > -NIL || -lo * 4 <= hi); };
const wearKey = (i: ItemInstance) => `${i.uid}+${i.upgrade}~${i.rerolls ?? 0}`;
/** up = stärker als das Getragene · effect = Zahlen allein sagen es nicht: Eine besondere Wirkung käme dazu oder ginge verloren */
export type Verdict = 'up' | 'effect' | null;
const verdicts = new WeakMap<ItemInstance, { key: string; verdict: Verdict }>();
/** Lohnt sich ein Blick? Dieselbe Rechnung wie in der Gegenüberstellung, damit Pfeil und Zahlen nie auseinanderlaufen; je Ausrüstungsstand gemerkt. */
export function judge(p: ProfileSave, c: CharacterSave, it: ItemInstance): Verdict {
  if (!canEquip(c, it)) return null;
  const key = [wearKey(it), c.id, c.level, ...Object.values(c.equipment).map((i) => (i ? wearKey(i) : '')), JSON.stringify([c.attributes, c.talents, c.loadout, p.hub.sanctuary])].join('|'), known = verdicts.get(it); if (known?.key === key) return known.verdict;
  const verdict = verdictOf(it, compareItem(p, c, it)); verdicts.set(it, { key, verdict }); return verdict;
}
/** Ab so vielen Stufen Unterschied sind Prägungen ein Grund, nachzusehen: etwa episch statt ungewöhnlich */
const TELLING = 4;
/** Gewinnen die Zahlen nur knapp gegen deutlich stärkere Prägungen, oder verlieren sie knapp, obwohl das Stück deutlich stärker geprägt ist? */
const traitsWeigh = (v: ItemCompare, gain: boolean): boolean => (gain ? v.traitShift <= -TELLING && Math.max(v.damage, v.toughness) < 5 : v.traitShift >= TELLING && Math.min(v.damage, v.toughness) > -6);
/** Wer eine legendäre Wirkung oder einen Set-Bonus hergäbe, bekommt keinen Pfeil: Das muss er selbst abwägen. */
export function verdictOf(it: ItemInstance, cmp: ItemCompare | null): Verdict {
  if (!cmp || cmp.current?.uid === it.uid) return null; if (!cmp.current) return 'up';
  const gain = isGain(cmp), loses = !!cmp.current.legendary || !!cmp.current.setId; return (cmp.effectChange && (loses ? gain || !!it.legendary : !gain)) || traitsWeigh(cmp, gain) ? 'effect' : gain ? 'up' : null;
}
export const isBetter = (p: ProfileSave, c: CharacterSave, it: ItemInstance): boolean => judge(p, c, it) === 'up';
/** Was die beiden Zahlen nicht sagen: andere Kampfweise, besondere Wirkung kommt oder geht. */
export function verdictNotes(it: ItemInstance, cmp: ItemCompare): string[] {
  const out: string[] = [], cur = cmp.current; if (cmp.styleChange) out.push(cur ? 'Andere Waffenart: Deine Angriffe ändern sich.' : 'Bringt eigene Angriffe mit.');
  if (cur?.legendary && cur.legendary.id !== it.legendary?.id) out.push(`Du verlierst die Wirkung von ${cur.name}.`); else if (it.legendary && cur?.legendary?.id !== it.legendary.id) out.push('Bringt eine besondere Wirkung mit.'); else if (cmp.effectChange) out.push('Ein Set-Bonus ändert sich.');
  if (cur && Math.abs(cmp.traitShift) >= TELLING) out.push(`${cmp.traitShift > 0 ? 'Stärker' : 'Schwächer'} geprägt als ${cur.name}. Das zählt in den Prozenten nicht mit.`); return out;
}
