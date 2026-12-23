/** Mehrfachauswahl im Gepäck für Zerlegen und Verkaufen. */
import { RARITIES, RARITY_COLOR, RARITY_NAME } from '../../../contracts/ids';
import type { ItemInstance, MetaAction } from '../../../contracts/meta';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { btn, empty } from '../../core/widgets';
import { itemCell } from '../itemview';
import { actBar, detail, split } from './shared';
import { isBetter } from '../hero/better';
import { byWorth, precious, someOf, toggleRarity } from './goods';

export interface BulkOpts {
  key: string; verb: string; icon: string; /** leere Einzelansicht */ idle: Child; preview(items: ItemInstance[]): Child; run(uids: string[]): MetaAction;
  /** Warnung in der Rückfrage, z. B. „Zerlegtes kehrt nicht zurück.“ */ warn: string; emptyText: string;
}
export function bulkPane(ui: Ui, redraw: () => void, o: BulkOpts): () => Child {
  let chosen = new Set<string>(); const better = (i: ItemInstance) => !!ui.app.character && isBetter(ui.app.profile, ui.app.character, i);
  const go = async (items: ItemInstance[]) => {
    // Wie im Inventar: Nachfragen, sobald Kostbares dabei ist oder mehr als ein Stück geht.
    const fine = [...new Set([...items.filter(better), ...precious(items)])], one = items.length === 1; if ((fine.length || !one) && !(await ui.confirm({ title: `${one ? items[0]!.name : items.length + ' Gegenstände'} ${o.verb.toLowerCase()}?`, text: `${fine.length && !one ? `Darunter ist etwas Wertvolles: ${someOf(fine.map((i) => i.name + (i.upgrade ? ` +${i.upgrade}` : '')), 3)}.\n` : ''}${o.warn}`, yes: o.verb, danger: fine.length > 0 }))) return;
    ui.act(o.run(items.map((i) => i.uid)), undefined, o.key === 'trade' ? 'trade' : 'ui_salvage');
  };
  return () => {
    const bag = [...(ui.app.character?.inventory ?? [])].sort(byWorth); chosen = new Set(bag.filter((i) => chosen.has(i.uid) && !i.locked).map((i) => i.uid)); const items = bag.filter((i) => chosen.has(i.uid));
    if (!bag.length) return empty('bag', 'Dein Gepäck ist leer', o.emptyText);
    const pick = (i: ItemInstance) => { if (i.locked) { ui.audio.ui('error'); return ui.toast('Dieser Gegenstand ist gesperrt. Entsperre ihn zuerst im Gepäck.'); } if (!chosen.delete(i.uid)) chosen.add(i.uid); ui.audio.ui('ui_pick'); redraw(); };
    const quick = RARITIES.filter((r) => bag.some((i) => i.rarity === r)).map((r) => { const free = bag.filter((i) => i.rarity === r && !i.locked && !better(i)), on = free.length > 0 && free.every((i) => chosen.has(i.uid)); return h('button.bl-chip.bl-rar', { type: 'button', style: `--r:${RARITY_COLOR[r]}`, 'aria-pressed': String(on), disabled: !free.length, 'data-fk': 'q-' + r, onclick: () => { ui.click(); chosen = toggleRarity(chosen, bag, r, better); redraw(); } }, h('span', RARITY_NAME[r]), h('b', free.length)); });
    return split([h('div.bl-quick', quick), h('div.bl-grid.scroll', { 'data-keep': o.key + '-bag' }, h('div.bl-cells', bag.map((i) => itemCell(ui, i, { selected: chosen.has(i.uid), fk: i.uid, onclick: () => pick(i) }))))],
      items.length ? detail(o.key, [h('h3.bl-count', items.length === 1 ? '1 Gegenstand gewählt' : `${items.length} Gegenstände gewählt`), h('ul.bl-names', items.map((i) => h('li', { style: `--r:${RARITY_COLOR[i.rarity]}` }, i.name + (i.upgrade ? ` +${i.upgrade}` : ''), better(i) ? h('small.good', ' stärker als deins') : null))), o.preview(items)],
        actBar(ui, { label: o.verb, icon: o.icon, danger: precious(items).length > 0, run: () => void go(items), note: btn(ui, 'Abwählen', () => { chosen.clear(); redraw(); }, { tone: 'ghost', cls: 'quiet', fk: 'clear' }) })) : o.idle);
  };
}
