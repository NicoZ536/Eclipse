import type { EquipSlot } from '../../../contracts/ids';
import { EQUIP_SLOTS } from '../../../contracts/ids';
import { statSheet } from '../../../meta/actions';
import { Classes } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { SLOT_NAME } from '../../core/format';
import { engraved } from '../../icons/icon';
import { itemCell } from '../itemview';
import { heroFigure } from './figure';

/** Ausrüstungspuppe: zehn Plätze um die gestochene Figur des Helden. */
export function doll(ui: Ui, active: EquipSlot | null, pick: (s: EquipSlot, e: MouseEvent) => void): HTMLElement {
  const c = ui.app.character!, cls = Classes.get(c.classId), rows = statSheet(ui.app.profile, c).flatMap((g) => g.rows), val = (id: string) => rows.find((r) => r.id === id);
  const place = (s: EquipSlot) => {
    const it = c.equipment[s];
    const cell = it ? itemCell(ui, it, { equipped: true, selected: active === s, fk: 'slot-' + s, onclick: (e) => pick(s, e) })
      : h<HTMLButtonElement>('button.cell.vacant', { type: 'button', class: active === s ? 'sel' : '', 'aria-label': `${SLOT_NAME[s]}, leer`, title: SLOT_NAME[s], 'data-fk': 'slot-' + s, onclick: (e: MouseEvent) => pick(s, e) }, engraved(s));
    cell.style.gridArea = s; return cell;
  };
  const stat = (id: string, label: string) => { const r = val(id); return r ? h('div', { title: r.hint }, h('small', label), h('b', r.text)) : null; };
  return h('div.doll', { style: `--c:${cls.color}` },
    h('div.doll-slots', h('div.doll-figure', heroFigure(c.classId, c.equipment.weapon?.weapon ?? cls.weapons[0]!.type, cls.color, c.tint)), EQUIP_SLOTS.map(place)),
    h('div.doll-foot', h('p.doll-name', h('b', c.name), h('span', `Level ${c.level}`, h('i', ` · ${cls.name.replace(/^(Der|Die) /, '')}`))), h('div.doll-stats', stat('damage', 'Angriff'), stat('toughness', 'Zähigkeit'))));
}
