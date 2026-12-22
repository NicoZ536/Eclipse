/** Rechte Spalte (auf dem Telefon Bodenblatt) des Inventars: Einzelansicht, Übersicht, Sammelauswahl. */
import type { EquipSlot, Rarity } from '../../../contracts/ids';
import { RARITIES, RARITY_COLOR, RARITY_NAME } from '../../../contracts/ids';
import type { ItemInstance } from '../../../contracts/meta';
import { canEquip, compareItem, describeItem, salvageValue, sellValue, statSheet, targetSlot } from '../../../meta/actions';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { SLOT_NAME, nbsp } from '../../core/format';
import { btn, iconBtn, segmented } from '../../core/widgets';
import { icon } from '../../icons/icon';
import { isBetter } from './better';
import { compareVerdict, itemBody, itemCompare, itemHead } from '../itemview';
import { yieldOf } from './bag';
import { costRow, rarityGem } from './parts';
import { rarityMark } from './raritymark';

export interface DetailHooks {
  equip(it: ItemInstance, slot?: EquipSlot): void; unequip(slot: EquipSlot): void; lock(it: ItemInstance): void; salvage(items: ItemInstance[]): void; sell(items: ItemInstance[]): void;
  ring(slot: EquipSlot): void; close(): void; /** Schnellauswahl bis zu dieser Seltenheit, null = Auswahl leeren */ pick(max: Rarity | null): void; showBetter(): void;
}
/** Lange Blöcke per Pfeiltaste und Gamepad erreichbar machen: Der Fokus rollt sie ins Bild. */
const reachable = (e: HTMLElement | null) => { if (e) e.tabIndex = 0; return e; };
const yieldBtn = (ui: Ui, label: string, glyph: string, gain: Child, fk: string, disabled: boolean, onclick: () => void) =>
  h('button.yield', { type: 'button', 'aria-label': label, title: label, disabled, 'data-fk': fk, onclick: () => { ui.click(); onclick(); } }, icon(glyph), h('span', h('b', label), gain));

/** Einzelner Gegenstand. `worn` = angelegt auf diesem Platz, `run` = Fund der laufenden Reise. */
export function itemDetail(ui: Ui, it: ItemInstance, o: { worn: EquipSlot | null; run: boolean; ring: EquipSlot | null }, on: DetailHooks): Child {
  const c = ui.app.character!, usable = canEquip(c, it), to = usable && !o.worn ? targetSlot(c, it, o.ring ?? undefined) : null, cmp = to ? compareItem(ui.app.profile, c, it, to) : null;
  const actions = o.run ? h('p.run-note', icon('flag'), 'Dieser Fund kommt nach der Expedition ins Gepäck.')
    : o.worn ? h('div.acts', btn(ui, 'Ablegen', () => on.unequip(o.worn!), { icon: 'bag', fk: 'act-main' }))
    : [h('div.acts', btn(ui, usable ? 'Anlegen' : 'Nicht deine Klasse', () => on.equip(it, to ?? undefined), { tone: 'primary', disabled: !usable, fk: 'act-main', sound: false })),
      h('div.yields', yieldBtn(ui, 'Zerlegen', 'salvage', costRow(salvageValue(it)), 'act-salvage', it.locked, () => on.salvage([it])), yieldBtn(ui, 'Verkaufen', 'gold', costRow({ gold: sellValue(it) }), 'act-sell', it.locked, () => on.sell([it])))];
  return [
    h('header.detail-head', itemHead(it), h('div.detail-tools', o.run ? null : iconBtn(ui, it.locked ? 'lock' : 'unlock', it.locked ? 'Entsperren' : 'Vor Zerlegen und Verkauf schützen', () => on.lock(it), it.locked ? 'on' : ''), iconBtn(ui, 'close', 'Auswahl schließen', on.close, 'sheet-close'))),
    h('div.detail-scroll.scroll', { 'data-keep': 'detail-' + it.uid, tabindex: '-1' },
      it.slot === 'ring' && to ? segmented(ui, (['ring1', 'ring2'] as const).map((s) => ({ id: s, label: `${SLOT_NAME[s]}${c.equipment[s] ? '' : ' (frei)'}` })), to as 'ring1' | 'ring2', (s) => on.ring(s), 'Vergleichen mit') : null,
      cmp ? compareVerdict(cmp) : null, itemBody(ui, it), to ? reachable(itemCompare(ui, it, { slot: to, table: true })) : null,
      o.run || o.worn ? null : h('div.worth', h('p', 'Zerlegt', costRow(salvageValue(it))), h('p', 'Verkauft', costRow({ gold: sellValue(it) })))),
    h('footer.detail-foot', actions),
  ];
}

/** Nichts gewählt: Blick auf die Ausrüstung, Sets und offene Verbesserungen. */
export function overview(ui: Ui, slot: EquipSlot | null, fitting: number, on: DetailHooks): Child {
  const c = ui.app.character!;
  if (slot) return h('div.detail-empty', h('h3', SLOT_NAME[slot]), h('p', 'Hier ist noch nichts angelegt.'), h('p.dim', fitting ? `${fitting === 1 ? 'Ein Gegenstand passt' : `${fitting} Gegenstände passen`} auf diesen Platz.` : 'In deinem Gepäck ist nichts Passendes. Sieh beim Schmied oder beim Händler nach.'));
  const better = c.inventory.filter((i) => isBetter(ui.app.profile, c, i)).length, groups = statSheet(ui.app.profile, c), rows = groups.flatMap((g) => g.rows).filter((r) => ['damage', 'toughness', 'maxHp', 'critChance', 'attackSpeed', 'armor'].includes(r.id));
  const sets = new Map(Object.values(c.equipment).filter((i) => i?.setId).map((i) => [i!.setId!, describeItem(i!, c).set!]));
  return h('div.detail-empty.scroll', { 'data-keep': 'overview' }, h('h3', 'Deine Ausrüstung'),
    better ? h('div.better-note', icon('arrow'), h('span', better === 1 ? 'Ein Fund im Gepäck ist stärker als das, was du trägst.' : `${better} Funde sind stärker als das, was du trägst.`), btn(ui, 'Ansehen', on.showBetter, { tone: 'quiet', fk: 'better' })) : null,
    h('dl.mini-stats', rows.map((r) => [h('dt', r.label), h('dd', r.text)])),
    [...sets.values()].map((s) => h('div.item-set', h('h4', s.name, h('small', `${s.worn} von ${s.total}`)), h('ul.set-bonus', s.bonuses.map((b) => h('li', { class: b.active ? 'on' : '' }, h('b', b.count), h('span', nbsp(b.text))))))),
    h('p.dim.how', `Wähle einen Gegenstand zum Vergleichen. ${{ touch: 'Zweimal antippen', mouse: 'Ein Doppelklick', gamepad: 'Noch einmal bestätigen' }[ui.input.device ?? 'mouse']} legt ihn an.`));
}

/** Sammelauswahl mit Ertrag. */
export function multiDetail(ui: Ui, items: ItemInstance[], on: DetailHooks): Child {
  const y = yieldOf(items), n = items.length;
  return [
    h('div.multi-sum.scroll', { 'data-keep': 'multi' }, h('header.multi-head', h('h3', n ? `${n} ausgewählt` : 'Nichts ausgewählt'), n ? btn(ui, 'Leeren', () => on.pick(null), { tone: 'ghost', cls: 'quiet', fk: 'multi-clear' }) : null),
      h('div.quick', h('span', 'Alle bis'), h('div.gems', RARITIES.map((r) => rarityGem(ui, r, false, `Alle bis ${RARITY_NAME[r]} auswählen`, () => on.pick(r))))),
      h('ul.rar-count', RARITIES.map((r) => [r, items.filter((i) => i.rarity === r).length] as const).filter(([, k]) => k).map(([r, k]) => h('li', { style: `--r:${RARITY_COLOR[r]}` }, h('i.rgem', rarityMark(r)), h('b', k), RARITY_NAME[r]))),
      n ? null : h('p.dim', 'Wähle einzelne Gegenstände oder alle bis zu einer Seltenheit. Gesperrte Gegenstände sind sicher.')),
    h('footer.detail-foot', h('div.yields', yieldBtn(ui, 'Zerlegen', 'salvage', n ? costRow(y.salvage) : null, 'multi-salvage', !n, () => on.salvage(items)), yieldBtn(ui, 'Verkaufen', 'gold', n ? costRow({ gold: y.gold }) : null, 'multi-sell', !n, () => on.sell(items)))),
  ];
}
