/** Händler: Corvins Auslage mit Preisschildern, dazu die Waage für alles, was du verkaufst. */
import { RARITIES, RARITY_COLOR, RARITY_NAME } from '../../contracts/ids';
import type { ItemInstance } from '../../contracts/meta';
import { buyMarketItem, canAfford, compareItem, equip, INVENTORY_CAP, marketOffers, marketRefreshCost, refreshMarket, sell, sellValue, type MarketOffer } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { nbsp, num, num1, SLOT_NAME } from '../core/format';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { byWorth, precious, someOf, toggleRarity } from './buildings/goods';
import { actBar, costLine } from './buildings/shared';
import { gauge, isBetter, NIL, verdictNotes } from './hero/better';
import { dissolve, flight } from './hero/feel';
import { rarityMark } from './hero/raritymark';
import { compareVerdict, fillCell, itemBody, itemCell, itemCompare, itemHead, itemKind, itemTitle, rarityStyle, traitChips } from './itemview';
import { awning, hoard, scalesBeam, scalesPan, scalesPost, stallBack, stallFront } from './stations/art/stall';
import { plateImg } from './stations/art/etch';
import { stationView, whenSeen, type Sheet, type StageView } from './stations/stage';
import { ware } from './wares';
import { wearSound } from '../core/gearSound';

export function marketPanel(ui: Ui, arg?: string): View {
  const { app } = ui, offers = () => marketOffers(app.profile, app.character!), at = (pick: string | null): MarketOffer | undefined => (pick === null ? undefined : offers()[+pick]);
  const inBag = (uid: string) => app.character!.inventory.find((i) => i.uid === uid), worn = (uid: string) => Object.values(app.character!.equipment).some((i) => i?.uid === uid);

  // ---- Auslage
  /** Ein Stück am Haken. Unter dem Bild steht, was es dir bringt, daran hängt das Preisschild. */
  const good = (o: MarketOffer, i: number) => {
    const it = o.item, g = gauge(app.profile, app.character!, it), poor = app.profile.resources.gold < o.price, delta = (glyph: string, v: number, name: string) => { const n = Math.abs(v) < NIL ? 0 : v; return h('b', { class: n > 0 ? 'good' : n < 0 ? 'bad' : '', title: name }, icon(glyph), n ? `${n > 0 ? '+' : '−'}${Math.abs(n) < 9.5 ? num1(Math.abs(n)) : num(Math.round(Math.abs(n)))}\u00a0%` : '±0'); };
    return h('button.stall-good', { type: 'button', 'data-pick': i, 'data-fk': 'ware' + i, class: `q-${it.rarity}${o.sold ? ' sold' : ''}`, style: rarityStyle(it), 'aria-pressed': 'false', 'aria-label': `${itemTitle(it)}, ${RARITY_NAME[it.rarity]}, ${o.sold ? 'verkauft' : `${num(o.price)} Gold`}`, onclick: () => { ui.click(); view.pick(String(i)); } },
      h('span.stall-hook', ware(it), rarityMark(it.rarity), g?.verdict === 'up' && !o.sold ? h('i.stall-up', icon('arrow')) : null, h('span.stall-tag', { class: poor && !o.sold ? 'lack' : '' }, o.sold ? 'Verkauft' : [icon('gold'), num(o.price)])),
      h('span.stall-name', h('b', itemTitle(it)), h('small', it.slot === 'weapon' || it.slot === 'offhand' ? itemKind(it) : SLOT_NAME[it.slot])), h('span.stall-gain', g ? [delta('physical', g.damage, 'Schaden'), delta('guardian', g.toughness, 'Schutz')] : h('b', worn(it.uid) ? 'angelegt' : 'nicht für dich')));
  };
  const stall = () => {
    const p = app.profile, refresh = marketRefreshCost(p), l = offers();
    return { cls: 'stall', list: [plateImg('awning', awning, 'stall-awning'), h('div.stall-shelf.scroll', { 'data-keep': 'wares' }, l.map(good))],
      foot: h('footer.st-foot', h('p', h('b', 'Nichts dabei?'), ' Nach jeder Expedition gibt es neue Ware.'), costLine(ui, refresh), btn(ui, 'Neue Ware', () => { if (ui.act(refreshMarket(), undefined, 'ui_coin_pay').ok) { view.pick(null); view.redraw(); } }, { icon: 'refresh', disabled: !canAfford(p, refresh), fk: 'refresh', sound: false, cls: 'quiet' })) };
  };
  /** Das Beste, das bezahlbar und stärker ist als das Getragene */
  const tip = (): number => { const p = app.profile, c = app.character!, l = offers().map((o, i) => ({ o, i, g: o.sold || o.price > p.resources.gold ? null : gauge(p, c, o.item) })).filter((x) => x.g?.verdict === 'up'); return l.sort((a, b) => b.g!.damage + b.g!.toughness - a.g!.damage - a.g!.toughness)[0]?.i ?? -1; };
  const step = (by: 1 | -1) => { const n = offers().length; view.pick(String(((+(view.picked ?? 0) + by) % n + n) % n)); };
  const offer = (pick: string | null): Sheet | null => {
    const o = at(pick), c = app.character!; if (!o) return null; const it = o.item, cmp = o.sold ? null : compareItem(app.profile, c, it), cur = cmp?.current, notes = cmp ? verdictNotes(it, cmp) : [];
    const buy = () => { const cell = view.el.querySelector(`[data-fk="ware${pick}"] .stall-hook`), fly = flight(ui, cell); if (ui.act(buyMarketItem(+pick!), undefined, 'ui_coin_pay').ok) fly(view.el.querySelector('.bl-purse')); };
    return { key: it.uid, head: itemHead(it), step, brief: [cmp ? h('div.versus', h('p', cur ? ['Statt ', h('b', { style: rarityStyle(cur) }, itemTitle(cur))] : `Platz „${SLOT_NAME[cmp.slot]}“ ist noch frei`), compareVerdict(cmp)) : null, notes.length ? h('p.quick-note', notes.join(' ')) : null, ui.phone && ui.portrait ? traitChips(ui, it) : null],
      more: [itemBody(ui, it), cmp ? itemCompare(ui, it, { table: true }) : null],
      foot: o.sold && inBag(it.uid) ? h('footer.bl-act', h('p.bl-note', 'Liegt jetzt in deinem Gepäck.'), btn(ui, 'Anlegen', () => { if (ui.act(equip(it.uid), undefined, wearSound(it)).ok) view.redraw(); }, { tone: 'primary', icon: 'bag', fk: 'wear', sound: false }))
        : actBar(ui, { label: o.sold ? 'Verkauft' : 'Kaufen', icon: 'gold', cost: o.sold ? null : { gold: o.price }, block: o.sold ? (worn(it.uid) ? 'Du trägst ihn schon.' : 'Das ist schon verkauft.') : c.inventory.length >= INVENTORY_CAP ? 'Dein Gepäck ist voll.' : null, run: buy }) };
  };

  // ---- Waage
  let chosen = new Set<string>(), stop = () => {}, tilt = 0; const better = (i: ItemInstance) => isBetter(app.profile, app.character!, i), bag = () => [...app.character!.inventory].sort(byWorth), picked = () => bag().filter((i) => chosen.has(i.uid));
  const mark = () => { for (const e of view.el.querySelectorAll<HTMLElement>('.stall-bag .cell')) e.classList.toggle('sel', chosen.has(e.dataset.fk!)); for (const e of view.el.querySelectorAll<HTMLElement>('.fo-quick .bl-chip')) { const free = loose(e.dataset.rarity!); e.setAttribute('aria-pressed', String(free.length > 0 && free.every((i) => chosen.has(i.uid)))); } };
  const loose = (r: string) => app.character!.inventory.filter((i) => i.rarity === r && !i.locked && !better(i));
  const weigh = () => { mark(); view.pick(null); };
  const toss = (i: ItemInstance) => () => { if (i.locked) { ui.audio.ui('error'); return ui.toast('Dieser Gegenstand ist gesperrt. Entsperre ihn zuerst im Gepäck.'); } if (!chosen.delete(i.uid)) chosen.add(i.uid); ui.audio.ui('ui_pick'); weigh(); };
  const trade = () => {
    const all = bag(); chosen = new Set(all.filter((i) => chosen.has(i.uid) && !i.locked).map((i) => i.uid)); stop();
    if (!all.length) return { cls: 'trade', list: h('div.empty', icon('bag'), h('h3', 'Dein Gepäck ist leer'), h('p', 'Corvin kauft alles, was du von draußen mitbringst.')) };
    const cells = all.map((i) => itemCell(ui, i, { selected: chosen.has(i.uid), fk: i.uid, gauged: true, later: true, onclick: toss(i) })), box = h('div.stall-bag.scroll', { 'data-keep': 'trade' }, h('div.stall-cells', cells)); cells.slice(0, 24).forEach(fillCell); stop = whenSeen(box, cells, fillCell);
    const quick = RARITIES.filter((r) => all.some((i) => i.rarity === r)).map((r) => h('button.bl-chip.bl-rar', { type: 'button', style: `--r:${RARITY_COLOR[r]}`, 'data-rarity': r, 'aria-label': `Alles ${RARITY_NAME[r]} auswählen`, disabled: !loose(r).length, 'data-fk': 'q-' + r, onclick: () => { ui.click(); chosen = toggleRarity(chosen, all, r, better); weigh(); } }, h('span', RARITY_NAME[r]), h('b', loose(r).length)));
    queueMicrotask(mark); return { cls: 'trade', list: [h('div.fo-grades.fo-quick', { role: 'group', 'aria-label': 'Nach Seltenheit auswählen' }, quick), box] };
  };
  const go = async (items: ItemInstance[]) => {
    // Wie im Gepäck: Nachfragen, sobald Kostbares dabei ist oder mehr als ein Stück geht.
    const fine = [...new Set([...items.filter(better), ...precious(items)])], one = items.length === 1, gold = items.reduce((s, i) => s + sellValue(i), 0);
    if ((fine.length || !one) && !(await ui.confirm({ title: `${one ? items[0]!.name : items.length + ' Gegenstände'} verkaufen?`, text: `${fine.length && !one ? `Darunter ist etwas Wertvolles: ${someOf(fine.map(itemTitle), 3)}.\n` : ''}Du erhältst ${num(gold)}\u00a0Gold. Verkauftes bekommst du nicht zurück.`, yes: 'Verkaufen', danger: fine.length > 0 }))) return;
    const gone = [...view.el.querySelectorAll('.stall-bag .cell.sel')], box = view.el.querySelector('.stall-bag'); dissolve(ui, gone, box); ui.act(sell(items.map((i) => i.uid)), undefined, 'trade');
  };
  const scales = (): Sheet | null => {
    if (!app.character!.inventory.length) return null; const items = picked(), n = items.length, gold = items.reduce((s, i) => s + sellValue(i), 0), was = tilt, dear = items.filter(better); tilt = n ? Math.max(-5, 5 - n * 0.4) : 0;
    const coins = gold ? Math.min(25, Math.max(1, Math.round(Math.sqrt(gold) / 2.6))) : 0, pan = (side: 'left' | 'right', load: Child) => h('div.scale-pan', { class: side, style: `--from:${side === 'left' ? was : -was}px;--to:${side === 'left' ? tilt : -tilt}px` }, plateImg('pan', scalesPan), h('div.scale-load', load));
    const show = items.slice(0, 5); return { key: 'scale', fixed: true,
      head: h('div.scale', { role: 'img', 'aria-label': n ? `${n} Gegenstände auf der Waage, Corvin zahlt ${num(gold)} Gold` : 'Die Waage ist leer' }, plateImg('post', scalesPost, 'scale-post'), h('div.scale-beam', { style: `--from:${was * 0.7}deg;--to:${tilt * 0.7}deg` }, plateImg('beam', scalesBeam)), pan('left', show.map((i) => h('span.scale-item', { style: rarityStyle(i) }, ware(i)))), pan('right', coins ? plateImg('hoard' + coins, () => hoard(coins)) : null)),
      brief: n ? [h('p.scale-sum', h('span', n === 1 ? '1 Gegenstand' : `${n} Gegenstände`), h('b', icon('gold'), `+${num(gold)}`)), h('p.scale-names', nbsp(someOf(items.map(itemTitle), ui.phone ? 1 : 8))), dear.length ? h('p.scale-warn', icon('warn'), dear.length === 1 ? `${dear[0]!.name} ist stärker als das, was du trägst.` : `${dear.length} davon sind stärker als das, was du trägst.`) : null] : h('p.scale-idle', h('b', '„Zeig mal her! Ich zahle dir ganz genau, was es mir wert ist.“'), h('span', 'Tippe an, was auf die Waage soll. Gesperrtes ist sicher.')),
      foot: h('footer.bl-act', btn(ui, 'Leeren', () => { chosen.clear(); weigh(); }, { tone: 'ghost', cls: 'quiet', fk: 'clear', disabled: !n }), btn(ui, 'Verkaufen', () => void go(picked()), { tone: precious(items).length ? 'danger' : 'primary', icon: 'gold', fk: 'act', disabled: !n, sound: false })) };
  };
  const view: StageView = stationView(ui, 'market', [
    { id: 'buy', label: 'Kaufen', icon: 'market', hint: 'Der grüne Pfeil heißt: besser als das, was du trägst.', draw: stall, sheet: offer, first: () => { const l = offers(), i = tip(); return l.length ? String(i >= 0 ? i : Math.max(0, l.findIndex((o) => !o.sold))) : null; },
      choice: () => { const o = offers()[tip()]; return { label: 'Ausrüstung kaufen', text: 'Nach jeder Expedition gibt es neue Ware.', good: !!o, note: o ? `${itemTitle(o.item)}, besser als deins: ${num(o.price)} Gold` : null }; } },
    { id: 'sell', label: 'Verkaufen', icon: 'gold', hint: 'Tippe an, was weg soll. Die Waage zeigt, was du dafür bekommst.', draw: trade, sheet: scales,
      choice: () => { const l = app.character!.inventory.filter((i) => !i.locked && !better(i) && !precious([i]).length), n = l.length, gold = l.reduce((s, i) => s + sellValue(i), 0); return { label: 'Funde verkaufen', text: 'Corvin zahlt dir sofort Gold.', good: n >= 10, note: n ? `${n === 1 ? '1 Fund ist' : `${n} Funde sind`} schwächer als deine Ausrüstung: ${num(gold)} Gold` : null }; } },
  ], { start: arg, purpose: 'Hier kaufst und verkaufst du Ausrüstung.', back: () => plateImg('stall-back', stallBack), front: () => plateImg('stall-front', stallFront, 'front'), dispose: () => stop() });
  return view;
}
