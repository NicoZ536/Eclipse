import type { AffixStat, CharacterSave, ItemInstance } from '../../contracts/meta';
import type { EquipSlot } from '../../contracts/ids';
import { RARITY_COLOR, RARITY_NAME } from '../../contracts/ids';
import { LEGENDARIES } from '../../data/legendaryIds';
import { Classes } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { affixValue, itemIcon, SLOT_NAME, slotsFor, statName, WEAPON_NAME } from '../core/format';
import { icon } from '../icons/icon';

export const totals = (it: ItemInstance | null | undefined) => { const m = new Map<AffixStat, number>(); if (it) for (const x of [...it.base, ...it.affixes]) m.set(x.stat, (m.get(x.stat) ?? 0) + x.value); return m; };
export const legendaryText = (it: ItemInstance) => { const l = it.legendary && LEGENDARIES.find((x) => x.id === it.legendary!.id); return l ? l.text.replace('{v}', String(Math.round(it.legendary!.value))) : null; };
/** Platz, gegen den verglichen wird: bei Ringen der freie bzw. schwächere. */
export function compareSlot(c: CharacterSave, it: ItemInstance): EquipSlot {
  const s = slotsFor(it.slot); if (s.length === 1) return s[0]!; const a = c.equipment[s[0]!], b = c.equipment[s[1]!];
  return !a ? s[0]! : !b ? s[1]! : a.itemLevel <= b.itemLevel ? s[0]! : s[1]!;
}
export const usable = (c: CharacterSave, it: ItemInstance) => !it.classId || it.classId === c.classId;
/** Unterschiede beim Anlegen, größte Relevanz zuerst nach fester Wertreihenfolge. */
export function diffStats(next: ItemInstance, prev: ItemInstance | null | undefined) {
  const a = totals(next), b = totals(prev), out: { stat: AffixStat; d: number }[] = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) { const d = (a.get(k) ?? 0) - (b.get(k) ?? 0); if (Math.abs(d) > 1e-6) out.push({ stat: k, d }); }
  return out;
}
export const itemKind = (it: ItemInstance) => (it.weapon ? WEAPON_NAME[it.weapon] : SLOT_NAME[it.slot]);
export function itemHead(it: ItemInstance): Child {
  return h('div.item-head', { style: `--r:${RARITY_COLOR[it.rarity]}` }, h('span.cell.big', icon(itemIcon(it))), h('div', h('h3', it.name + (it.upgrade ? ` +${it.upgrade}` : '')), h('p.small', h('span.rar', RARITY_NAME[it.rarity]), ` · ${itemKind(it)}`), h('p.small.dim', `Gegenstandsstufe ${it.itemLevel}${it.classId ? ' · ' + Classes.get(it.classId).name.replace(/^Der /, '') : ''}`)));
}
export function itemStats(it: ItemInstance): Child {
  const text = legendaryText(it);
  return [h('ul.stat-lines', it.base.map((x) => h('li.base', h('b', affixValue(x.stat, x.value, false)), statName(x.stat))), it.affixes.map((x) => h('li', h('b', affixValue(x.stat, x.value)), statName(x.stat)))), text ? h('p.legend', { style: `--r:${RARITY_COLOR[it.rarity]}` }, icon('eclipse'), h('span', text)) : null];
}
export function itemDiff(it: ItemInstance, prev: ItemInstance | null | undefined): Child {
  const d = diffStats(it, prev); if (!d.length) return h('p.small.dim', 'Keine Veränderung.');
  return h('ul.diff', d.map((x) => h('li', { class: x.d > 0 ? 'good' : 'bad' }, h('b', affixValue(x.stat, x.d)), statName(x.stat))));
}
export function itemTip(ui: Ui, it: ItemInstance): HTMLElement {
  const c = ui.app.character, prev = c ? c.equipment[compareSlot(c, it)] : null;
  return h('div.item-tip', itemHead(it), itemStats(it), c && usable(c, it) && prev?.uid !== it.uid ? h('div.tip-cmp', h('small.dim', prev ? `Gegen ${prev.name}` : 'Platz ist frei'), itemDiff(it, prev)) : null);
}
