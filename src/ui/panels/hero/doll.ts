import type { EquipSlot } from '../../../contracts/ids';
import { EQUIP_SLOTS } from '../../../contracts/ids';
import { statSheet } from '../../../meta/actions';
import { Classes } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { SLOT_NAME, num } from '../../core/format';
import { engraved, icon } from '../../icons/icon';
import { itemCell } from '../itemview';
import { heroFigure, ownCloak } from './figure';

/** Angriff und Zähigkeit, wie sie die Figur zeigt: Aus zwei Ständen wird die Veränderung nach dem Umziehen. */
export interface Marks { damage: number; toughness: number }
const TOTAL = (t: string) => Number(t.replace(/\./g, ''));
export function marksOf(ui: Ui): Marks { const rows = statSheet(ui.app.profile, ui.app.character!).flatMap((g) => g.rows), v = (id: string) => TOTAL(rows.find((r) => r.id === id)?.text ?? '0'); return { damage: v('damage'), toughness: v('toughness') }; }
/** Segen wirken nur auf der Reise; die Zahlen hier zeigen die Ausrüstung allein. */
export const blessed = (ui: Ui): boolean => { const s = ui.app.session; return !!s && s.state.run.phase !== 'hub' && !!s.state.run.boons[s.localId]?.length; };
export interface DollOpts { /** Stand vor dem letzten Umziehen */ was?: Marks | null; /** eine Zelle ziehbar machen */ dress?(cell: HTMLElement, s: EquipSlot): void }
/** Ausrüstungspuppe: zehn Plätze um die gestochene Figur des Helden. */
export function doll(ui: Ui, active: EquipSlot | null, pick: (s: EquipSlot, e: MouseEvent) => void, o: DollOpts = {}): HTMLElement {
  const c = ui.app.character!, cls = Classes.get(c.classId), rows = statSheet(ui.app.profile, c).flatMap((g) => g.rows), val = (id: string) => rows.find((r) => r.id === id);
  const place = (s: EquipSlot) => {
    const it = c.equipment[s];
    const cell = it ? itemCell(ui, it, { equipped: true, selected: active === s, fk: 'slot-' + s, onclick: (e) => pick(s, e) })
      : h<HTMLButtonElement>('button.cell.vacant', { type: 'button', class: active === s ? 'sel' : '', 'aria-label': `${SLOT_NAME[s]}, leer`, title: SLOT_NAME[s], 'data-fk': 'slot-' + s, onclick: (e: MouseEvent) => pick(s, e) }, engraved(s));
    cell.style.gridArea = s; cell.dataset.drop = s; if (it) o.dress?.(cell, s); return cell;
  };
  const stat = (id: string, label: string, glyph: string) => { const r = val(id); const by = o.was && r ? TOTAL(r.text) - o.was[id as keyof Marks] : 0; return r ? h('div.doll-stat', { class: 'at-' + id, title: r.hint }, icon(glyph), h('small', label), h('b', r.text), by ? h('i.moved', { class: by > 0 ? 'good' : 'bad' }, `${by > 0 ? '+' : '−'}${num(Math.abs(by))}`) : null) : null; };
  return h('div.doll', { style: `--c:${cls.color}` },
    h('p.doll-name', h('b', c.name), h('span', `Level ${c.level}`, h('i', ` · ${cls.name.replace(/^(Der|Die) /, '')}`)), blessed(ui) ? h('em', 'Werte ohne Segen') : null),
    h('div.doll-slots', h('div.doll-figure', heroFigure(c.classId, c.equipment.weapon?.weapon ?? cls.weapons[0]!.type, cls.color, ownCloak(ui.app, c))), EQUIP_SLOTS.map(place), stat('damage', 'Angriff', 'physical'), stat('toughness', 'Zähigkeit', 'guardian')));
}
