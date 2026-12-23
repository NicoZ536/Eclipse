/** Händler: Angebote mit Vergleich, Verkauf, neue Ware. */
import type { ItemInstance } from '../../contracts/meta';
import { buyMarketItem, compareItem, equip, INVENTORY_CAP, marketOffers, marketRefreshCost, refreshMarket, sell, sellValue, canAfford, type MarketOffer } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { num, num1 } from '../core/format';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { actBar, buildingView, costLine, detail, hush, split, yields, type BuildingView } from './buildings/shared';
import { bulkPane } from './buildings/bulk';
import { compareVerdict, itemBody, itemCell, itemHead, itemKind, itemTitle, rarityStyle } from './itemview';
import { wearSound } from '../core/gearSound';

export function marketPanel(ui: Ui, arg?: string): View {
  const { app } = ui; let picked = -1; /** zuletzt Gekauftes: liegt im Gepäck und lässt sich gleich anlegen */ const bought = (uid: string) => app.character?.inventory.find((i) => i.uid === uid);
  /** Kurzurteil gegen das Getragene */
  const verdict = (it: ItemInstance) => {
    const c = app.character, cmp = c && compareItem(app.profile, c, it); if (!cmp) return h('small.bad', 'Nicht für dich');
    const part = (v: number, name: string) => (Math.abs(v) < 0.5 ? null : h('span', { class: v > 0 ? 'good' : 'bad' }, `${v > 0 ? '+' : '−'}${num1(Math.abs(v))} % ${name}`)), rows = [part(cmp.damage, 'Schaden'), part(cmp.toughness, 'Zähigkeit')];
    return h('small', rows.some(Boolean) ? rows : cmp.current ? 'So gut wie deines' : 'Platz ist frei');
  };
  const stall = () => {
    const p = app.profile, c = app.character!, offers = marketOffers(p, c); if (picked >= offers.length) picked = -1; const o: MarketOffer | undefined = offers[picked], refresh = marketRefreshCost(p);
    const list = [h('div.bl-grid.scroll', { 'data-keep': 'wares' }, h('div.bl-wares', offers.map((x, i) => h('div.bl-ware', { class: `${x.sold ? 'sold' : ''}${i === picked ? ' sel' : ''}`, style: rarityStyle(x.item) }, itemCell(ui, x.item, { selected: false, fk: 'cell' + i, onclick: () => { ui.click(); picked = i; view.redraw(); } }),
      h('button.bl-ware-text', { type: 'button', 'aria-pressed': String(i === picked), 'data-fk': 'ware' + i, onclick: () => { ui.click(); picked = i; view.redraw(); } }, h('b', itemTitle(x.item)), h('small.dim', itemKind(x.item)), x.sold ? h('small.sold-mark', 'Verkauft') : verdict(x.item)), x.sold ? null : h('span.bl-price', { class: p.resources.gold < x.price ? 'lack' : '' }, icon('gold'), num(x.price)))))),
      h('div.bl-refresh', h('p.dim.small', 'Nach jeder Expedition gibt es neue Ware.'), costLine(ui, refresh), btn(ui, 'Neue Ware', () => { if (ui.act(refreshMarket(), undefined, 'ui_coin_pay').ok) { picked = -1; view.redraw(); } }, { icon: 'refresh', disabled: !canAfford(p, refresh), fk: 'refresh', sound: false, cls: 'quiet' }))];
    if (!o) return split(list, hush('market', 'Greif zu, bevor es ein anderer tut.', 'Wähle einen Gegenstand, um ihn mit deinem zu vergleichen.'), 'market');
    const cmp = o.sold ? null : compareItem(p, c, o.item);
    return split(list, detail('ware-' + o.item.uid, [itemHead(o.item), itemBody(ui, o.item, { compare: !!cmp?.current }), cmp && !cmp.current ? [h('p.bl-note', 'Dafür hast du noch einen Platz frei.'), compareVerdict(cmp)] : null], o.sold && bought(o.item.uid) ? h('footer.bl-act', h('p.bl-note', 'Liegt jetzt in deinem Gepäck.'), btn(ui, 'Anlegen', () => { if (ui.act(equip(o.item.uid), undefined, wearSound(o.item)).ok) view.redraw(); }, { tone: 'primary', icon: 'bag', fk: 'wear', sound: false })) : actBar(ui, { label: o.sold ? 'Verkauft' : 'Kaufen', icon: 'gold', cost: o.sold ? null : { gold: o.price }, block: o.sold ? Object.values(c.equipment).some((i) => i?.uid === o.item.uid) ? 'Du trägst ihn schon' : 'Das ist schon verkauft' : c.inventory.length >= INVENTORY_CAP ? 'Dein Gepäck ist voll' : null, run: () => { ui.act(buyMarketItem(picked), undefined, 'ui_coin_pay'); } })), 'market');
  };
  const trade = bulkPane(ui, () => view.redraw(), {
    key: 'trade', verb: 'Verkaufen', icon: 'gold', run: sell, emptyText: 'Du hast gerade nichts zu verkaufen. Corvin kauft alles, was du von draußen mitbringst.', warn: 'Verkauftes bekommst du nicht zurück.',
    idle: hush('market', 'Zeig mal her! Ich zahle dir ganz genau, was es mir wert ist.', 'Wähle, was du loswerden willst. Gesperrte Gegenstände sind sicher.'),
    preview: (items) => [h('h4', 'Corvin bietet'), yields({ gold: items.reduce((s, i) => s + sellValue(i), 0) })],
  });
  const view: BuildingView = buildingView(ui, 'market', [{ id: 'buy', label: 'Angebote', icon: 'market', draw: stall }, { id: 'sell', label: 'Verkaufen', icon: 'gold', draw: trade }], { start: arg });
  return view;
}
