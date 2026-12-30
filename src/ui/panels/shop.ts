/** Laden aus dem Inhaltspaket in der Zuflucht: links wer verkauft, daneben die Waren, dazu das Blatt mit Preis und Knopf. */
import { RARITY_NAME, RESOURCE_NAME } from '../../contracts/ids';
import { ITEM_BASES } from '../../data/items';
import { npcById } from '../../data/npcs/book';
import { SHOPS } from '../../data/shops';
import { buyWare, shopRows, type ShopRow } from '../../meta/shops';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { nbsp } from '../core/format';
import { icon } from '../icons/icon';
import { actBar, costLine, purse } from './buildings/shared';
import { stallBack, stallFront } from './stations/art/stall';
import { plateImg } from './stations/art/etch';
import { listRow, sheetHead, stationView, type Sheet, type StageView } from './stations/stage';

const about = ({ ware }: ShopRow): string => {
  const many = ware.n > 1 ? `${ware.n} × ` : ''; if (ware.kind === 'resource') return `${many}${RESOURCE_NAME[ware.what ?? 'gold']}`;
  const base = ware.base ? ITEM_BASES.find((b) => b.id === ware.base)?.name : ''; return `${many}${base || 'Etwas, das zu dir passt'}${ware.rarity ? `, ${RARITY_NAME[ware.rarity]}` : ''}`;
};
const glyph = (r: ShopRow): string => (r.ware.kind === 'resource' ? r.ware.what ?? 'gold' : 'bag');
export function shopPanel(ui: Ui, id = ''): View {
  const { app } = ui, shop = SHOPS.get(id), rows = () => (shop ? shopRows(app.profile, shop) : []), keeper = shop?.keeper ? npcById(shop.keeper) : undefined;
  const list = () => { const l = rows(); return { cls: 'shop', list: l.length ? h('div.st-entries.scroll', { 'data-keep': 'wares' }, h('section', l.map((r) => listRow(ui, { id: `w${r.n}`, icon: glyph(r), title: r.ware.name, sub: about(r), cls: r.left === 0 ? 'owned' : '', mark: r.left === 0 ? h('small', 'Ausverkauft') : costLine(ui, r.ware.price), pick: (k) => view.pick(k) })))) : h('div.empty', icon('bag'), h('h3', 'Die Auslage ist leer'), h('p', 'Schau später noch einmal vorbei.')) }; };
  const sheet = (k: string | null): Sheet | null => {
    const r = rows().find((x) => `w${x.n}` === k); if (!r || !shop) return null; const out = r.left === 0;
    return { key: k!, head: sheetHead(h('span.rune.big', icon(glyph(r))), r.ware.name, about(r)), brief: h('p.bl-note', out ? 'Davon ist nichts mehr da.' : r.left !== null ? (r.left === 1 ? 'Davon gibt es nur noch eines.' : `Davon gibt es noch ${r.left}.`) : r.ware.kind === 'item' ? 'Kommt gleich in dein Gepäck.' : 'Kommt gleich zu deinen Vorräten.'),
      foot: actBar(ui, { label: out ? 'Ausverkauft' : 'Kaufen', icon: 'gold', cost: out ? null : r.ware.price, block: out ? 'Das ist ausverkauft.' : null, run: () => { if (ui.act(buyWare(id, r.n), undefined, 'ui_coin_pay').ok) view.redraw(); } }) };
  };
  const view: StageView = stationView(ui, { id: 'shop', title: shop?.name ?? 'Laden', icon: 'bag', name: keeper?.name ?? shop?.name ?? 'Laden', role: keeper?.role ?? '', said: nbsp(shop?.hello || 'Seht euch in Ruhe um.'), face: keeper ? `npc_${keeper.id}` : '', purse: () => purse(ui) },
    [{ id: 'wares', label: 'Waren', icon: 'bag', eager: true, draw: list, sheet, first: () => { const r = rows().find((x) => x.left !== 0); return r ? `w${r.n}` : null; } }], { back: () => plateImg('stall-back', stallBack), front: () => plateImg('stall-front', stallFront, 'front') });
  return view;
}
