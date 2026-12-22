/** Gemeinsame Darstellung von Gegenständen: Zelle, Kopf, Werte, Vergleich, Kurzinfo. Alle Zahlen kommen aus meta/actions. */
import type { EquipSlot } from '../../contracts/ids';
import { RARITIES, RARITY_COLOR, RARITY_NAME } from '../../contracts/ids';
import type { CharacterSave, ItemInstance } from '../../contracts/meta';
import { affixDef, formatValue } from '../../data/affixes';
import { canEquip, compareItem, describeItem, itemScore, legendaryText, targetSlot, type ItemCompare, type ItemLine } from '../../meta/actions';
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { itemIcon, num1, SLOT_NAME } from '../core/format';
import { attachTip } from '../core/tip';
import { engraved, icon } from '../icons/icon';
import { tie } from './hero/tree';

export interface CellOpts { selected?: boolean; equipped?: boolean; onclick?: (e: MouseEvent) => void; fk?: string }
export interface BodyOpts { /** Vergleich mit dem Getragenen anhängen */ compare?: boolean; /** Vergleichsplatz, z. B. ring2 */ slot?: EquipSlot; /** gekürzt für Kurzinfos */ brief?: boolean; /** nur die Gegenüberstellung, ohne Kurzurteil */ table?: boolean }

export const rarityRank = (it: Pick<ItemInstance, 'rarity'>): number => RARITIES.indexOf(it.rarity);
export const rarityStyle = (it: Pick<ItemInstance, 'rarity'>): string => `--r:${RARITY_COLOR[it.rarity]}`;
export const itemTitle = (it: ItemInstance): string => it.name + (it.upgrade ? ` +${it.upgrade}` : '');
/** Liegt der Gegenstand nach grober Wertung über dem, den er ersetzen würde? */
export function isBetter(c: CharacterSave, it: ItemInstance): boolean {
  if (!canEquip(c, it)) return false; const to = targetSlot(c, it); if (!to) return false; const worn = c.equipment[to];
  return worn?.uid !== it.uid && (!worn || itemScore(c, it) > itemScore(c, worn));
}

/** Gegenstandszelle mit Seltenheitsfarbe, Schmiedestufe und Marken. Kurzinfo bei Maus und Tastaturfokus. */
export function itemCell(ui: Ui, it: ItemInstance, o: CellOpts = {}): HTMLButtonElement {
  const c = ui.app.character, label = [itemTitle(it), RARITY_NAME[it.rarity], SLOT_NAME[it.slot], o.equipped ? 'angelegt' : '', it.locked ? 'gesperrt' : '', it.isNew ? 'neu' : ''].filter(Boolean).join(', ');
  const cell = h<HTMLButtonElement>('button.cell.it', {
    type: 'button', style: rarityStyle(it), 'aria-label': label, 'data-fk': o.fk, onclick: o.onclick,
    class: [rarityRank(it) >= 4 ? 'fine' : '', o.selected ? 'sel' : '', o.equipped ? 'worn' : '', it.isNew ? 'new' : '', it.locked ? 'locked' : '', c && !canEquip(c, it) ? 'off' : ''].join(' '),
  }, engraved(itemIcon(it)), h('i.c-new'), h('i.c-lock', icon('lock')), it.setId ? h('i.c-set') : null, it.upgrade ? h('b.c-up', `+${it.upgrade}`) : null, c && !o.equipped && isBetter(c, it) ? h('i.c-better', icon('arrow')) : null);
  attachTip(ui, cell, () => itemTip(ui, it), !o.onclick); return cell;
}

/** Kopf: Zelle, Name, Art, Gegenstandslevel. */
export function itemHead(it: ItemInstance): HTMLElement {
  const d = describeItem(it);
  return h('div.item-head', { style: rarityStyle(it) }, h('span.cell.big.it', { class: rarityRank(it) >= 4 ? 'fine' : '' }, engraved(itemIcon(it)), it.upgrade ? h('b.c-up', `+${it.upgrade}`) : null),
    h('div.item-name', h('h3', itemTitle(it)), h('p', h('span.rar', d.rarityName), ` · ${d.kind}`), h('p.dim', `Gegenstandslevel ${it.itemLevel}${d.className ? ' · ' + d.className.replace(/^(Der|Die) /, '') : ''}`)));
}

const lineValue = (l: ItemLine) => l.text.slice(0, l.text.length - affixDef(l.stat).label.length).trim();
const affixLine = (l: ItemLine, brief?: boolean) => h('li', { class: (l.quality ?? 0) >= 0.95 ? 'peak' : '' }, h('b', lineValue(l)), h('span', affixDef(l.stat).label),
  l.quality === undefined ? null : h('i.roll', { style: `--q:${l.quality.toFixed(3)}`, title: `Möglich: ${l.range}` }, h('i')), l.range && !brief ? h('small', l.range) : null);

/** Werte, legendäre Wirkung und Set. Mit `compare` folgt der Vergleich zum Getragenen. */
export function itemBody(ui: Ui, it: ItemInstance, o: BodyOpts = {}): HTMLElement {
  const c = ui.app.character, d = describeItem(it, c), s = d.set;
  return h('div.item-body', { style: rarityStyle(it) },
    d.usable ? null : h('p.item-warn', icon('warn'), `Nur für ${d.className?.replace(/^(Der|Die) /, '') ?? 'andere Klassen'}`),
    h('ul.item-lines.base', d.base.map((l) => h('li', h('b', lineValue(l)), h('span', affixDef(l.stat).label)))),
    d.affixes.length ? h('ul.item-lines', { class: o.brief ? 'brief' : '' }, d.affixes.map((l) => affixLine(l, o.brief))) : null,
    d.legendary ? h('p.item-legend', icon('eclipse'), h('span', tie(d.legendary))) : null,
    s ? h('div.item-set', h('h4', s.name, h('small', `${s.worn} von ${s.total}`)),
      o.brief ? null : h('ul.set-pieces', s.pieces.map((p) => h('li', { class: p.worn ? 'on' : '' }, p.name))),
      h('ul.set-bonus', s.bonuses.map((b) => h('li', { class: b.active ? 'on' : '' }, h('b', b.count), h('span', tie(b.text))))), o.brief ? null : h('p.set-lore', s.lore)) : null,
    o.compare ? itemCompare(ui, it, o) : null);
}

const shift = (label: string, v: number, glyph: string) => h('div.shift', { class: Math.abs(v) < 0.05 ? '' : v > 0 ? 'good' : 'bad' }, icon(glyph), h('span', h('b', `${Math.abs(v) < 0.05 ? '±0' : (v > 0 ? '+' : '−') + num1(Math.abs(v))} %`), h('small', label)));
/** Veränderung von Schaden und Zähigkeit in Prozent – die Kurzantwort auf „Lohnt es sich?“. */
export const compareVerdict = (cmp: ItemCompare): HTMLElement => h('div.verdict', shift('Schaden', cmp.damage, 'physical'), shift('Zähigkeit', cmp.toughness, 'guardian'));
/** Gegenüberstellung mit dem getragenen Stück; null, wenn nicht tragbar oder bereits angelegt. */
export function itemCompare(ui: Ui, it: ItemInstance, o: BodyOpts = {}): HTMLElement | null {
  const c = ui.app.character, cmp = c && compareItem(ui.app.profile, c, it, o.slot); if (!cmp || cmp.current?.uid === it.uid) return null;
  const cur = cmp.current, all = cmp.rows.filter((r) => Math.abs(r.diff) > 1e-6), rows = o.brief && all.length > 7 ? all.slice(0, 6) : all, lost = cur?.legendary && cur.legendary.id !== it.legendary?.id ? legendaryText(cur.legendary) : '';
  const side = (x: ItemInstance | null, cap: string) => h('div', { style: x ? rarityStyle(x) : '' }, h('small', cap), h('b', x ? itemTitle(x) : 'Leerer Platz'));
  return h('div.item-cmp', o.brief ? h('p.cmp-cap', cur ? h('span', 'Statt ', h('b', { style: rarityStyle(cur) }, itemTitle(cur))) : `${SLOT_NAME[cmp.slot]} ist noch frei`) : h('div.cmp-heads', side(cur, `${SLOT_NAME[cmp.slot]}, angelegt`), side(it, 'Ausgewählt')),
    o.table ? null : compareVerdict(cmp),
    rows.length ? h('ul.cmp-rows', rows.map((r): Child => h('li', { class: r.diff > 0 ? 'good' : 'bad' }, h('span', r.label), o.brief ? null : h('small', `${r.from ? formatValue(r.stat, r.from) : '–'}  →  ${r.to ? formatValue(r.stat, r.to) : '–'}`), h('b', `${r.diff > 0 ? '+' : '−'}${formatValue(r.stat, Math.abs(r.diff))}`)))) : h('p.dim', 'Gleiche Werte.'),
    all.length > rows.length ? h('p.dim', `und ${all.length - rows.length} weitere Werte`) : null,
    lost ? h('p.cmp-lost', h('b', 'Verloren geht: '), lost) : cmp.effectChange && !it.legendary ? h('p.cmp-lost', 'Ein Set-Bonus ändert sich.') : null);
}

/** Kurzinfo für schwebende Hinweise. */
export function itemTip(ui: Ui, it: ItemInstance): HTMLElement {
  const cmp = itemCompare(ui, it, { brief: true });
  return h('div.item-tip', { class: cmp ? 'two' : '' }, h('div', itemHead(it), itemBody(ui, it, { brief: true })), cmp);
}
/** Art in Worten, z. B. „Großschwert“ oder „Schwere Rüstung“. */
export const itemKind = (it: ItemInstance): string => describeItem(it).kind;
