/** Was die Schmiede bringt, bevor bezahlt wird. Reine Logik ohne DOM. */
import { classKin } from '../../../contracts/ids';
import type { EquipSlot, WeaponType } from '../../../contracts/ids';
import { EQUIP_SLOTS } from '../../../contracts/ids';
import type { AffixStat, CharacterSave, ItemInstance, ProfileSave } from '../../../contracts/meta';
import { AFFIXES, affixDef, formatValue } from '../../../data/affixes';
import { affixRange, basePool, type ItemBase } from '../../../data/items';
import { findTrait, traitAmount, traitRange, TRAITS } from '../../../data/traits';
import { canEquip, compareItem, craftLevel, describeItem, slotsFor, traitLines } from '../../../meta/actions';
import { craftSources } from '../../../meta/hub';
import { fromTo } from '../buildings/goods';

/** Eine Zeile „vorher → nachher“ */ export interface Step { label: string; from: string; to: string }
/** Alle Werte, die eine Schmiedestufe anhebt */
export function steps(it: ItemInstance): Step[] {
  const now = describeItem(it), next = describeItem({ ...it, upgrade: it.upgrade + 1 }), sum = new Map<AffixStat, [number, number]>(); /* Grundwert und Eigenschaft derselben Art stehen als eine Zeile */
  for (const k of ['base', 'affixes'] as const) now[k].forEach((l, i) => { const s = sum.get(l.stat) ?? [0, 0]; sum.set(l.stat, [s[0] + l.value, s[1] + next[k][i]!.value]); });
  return [...[...sum].map(([stat, [a, b]]) => { const [from, to] = fromTo(stat, a, b); return { label: affixDef(stat).label, from, to }; }),
    ...now.traits.map((t, i) => { const def = findTrait(t.id)!, fine = { ...def, digits: Math.max(def.digits, 1) as 1 | 2 }; return { label: t.name, from: traitAmount(fine, t.value), to: traitAmount(fine, next.traits[i]!.value) }; })];
}
/** Gewinn der nächsten Stufe in Prozent, gerechnet am Helden, der das Stück trägt; null = kann er nicht tragen */
export function gain(p: ProfileSave, c: CharacterSave, it: ItemInstance): { damage: number; toughness: number } | null {
  if (!canEquip(c, it)) return null; const slot: EquipSlot = EQUIP_SLOTS.find((s) => c.equipment[s]?.uid === it.uid) ?? slotsFor(it)[0]!;
  const cmp = compareItem(p, { ...c, equipment: { ...c.equipment, [slot]: it } }, { ...it, upgrade: it.upgrade + 1 }, slot); return cmp && { damage: cmp.damage, toughness: cmp.toughness };
}
/** Was beim Umschmieden an die Stelle treten kann: erst die Eigenschaften, dahinter die Prägungen gezählt wie im Fenster. Dieselben Listen, aus denen gewürfelt wird. */
export function outcomes(it: ItemInstance, index: number): { name: string; range: string }[] {
  if (index < it.affixes.length) { const has = new Set(it.affixes.map((a) => a.stat)); return AFFIXES.filter((a) => a.slots.includes(it.slot) && !has.has(a.stat)).map((a) => { const [lo, hi] = affixRange(a.stat, it.itemLevel, it.rarity), x = formatValue(a.stat, lo), y = formatValue(a.stat, hi); return { name: a.label, range: x === y ? x : `${x} bis ${y}` }; }); }
  const has = new Set(traitLines(it).map((t) => t.id)), cls = it.classId; return TRAITS.filter((d) => !has.has(d.id) && traitRange(d, it.rarity) && (d.slots[it.slot] ?? 0) * (cls ? d.classes?.[cls] ?? 1 : 1) > 0).map((d) => { const [lo, hi] = traitRange(d, it.rarity)!, x = traitAmount(d, lo), y = traitAmount(d, hi); return { name: d.name, range: x === y ? x : `${x} bis ${y}` }; });
}
/** Was aus dem Rohling werden kann, das Übliche für die Klasse zuerst. Dieselbe Auswahl, aus der gewürfelt wird; Namen kommen je Seltenheit noch dazu. */
export function forms(p: ProfileSave, c: CharacterSave, slot: ItemInstance['slot'], weapon?: WeaponType): ItemBase[] {
  const weight = { guardian: 'heavy', shade: 'light', arcanist: 'cloth', soulcaller: 'cloth' }[classKin(c.classId)], sort = (b: ItemBase) => (b.weight && b.weight !== weight ? 2 : 0) + (b.from ? 1 : 0);
  return basePool(slot, { itemLevel: craftLevel(p, c), classId: c.classId, weapon, at: craftSources(p) }).sort((a, b) => sort(a) - sort(b));
}
