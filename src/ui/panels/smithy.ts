/** Schmiede: Verstärken, Herstellen, Zerlegen, Eigenschaften ersetzen. Im Blatt steht der Amboss, auf dem gearbeitet wird; Preis und Ergebnis sind zu sehen, bevor der Hammer fällt. */
import type { UiSound } from '../../contracts/app';
import { EQUIP_SLOTS, RARITIES, RARITY_COLOR, RARITY_NAME, type Rarity, type WeaponType } from '../../contracts/ids';
import type { ItemInstance, ItemSlotType } from '../../contracts/meta';
import { ITEM_SLOT_TYPES, MAX_UPGRADE, RARITY_DEF } from '../../data/items';
import { TIER_NAME, TRAIT_COUNT, traitTier } from '../../data/traits';
import { canAfford, canEquip, commissionCost, commissionPiece, commissions, compareItem, craftCost, craftItem, craftLevel, describeItem, equip, INVENTORY_CAP, itemUpgradeCost, maxCraftRarity, maxUpgrade, rerollAffix, rerollCost, rerollTrait, salvage, salvageValue, upgradeItem, weaponName, type Cost } from '../../meta/actions';
import { addCost, findItem } from '../../meta/common';
import { craftWeapons } from '../../meta/hub';
import type { Ui, View } from '../core/ctx';
import { h, setClass, type Child } from '../core/dom';
import { nbsp, num1, SLOT_NAME } from '../core/format';
import { btn, empty } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { wearSound } from '../core/gearSound';
import { byWorth, precious, someOf, toggleRarity } from './buildings/goods';
import { listed } from './buildings/lack';
import { actBar, toWorks, yields } from './buildings/shared';
import { forms, gain, outcomes, steps } from './forge/gain';
import { anvilFront, hearthScene } from './forge/scene';
import { forgeStage, type Shown } from './forge/stage';
import { isBetter } from './hero/better';
import { dissolve } from './hero/feel';
import { compareVerdict, fillCell, itemBody, itemCell, itemKind, itemTitle } from './itemview';
import { plateImg } from './stations/art/etch';
import { ware } from './wares';
import { stationView, whenSeen, type Sheet, type StageView } from './stations/stage';

const rank = (r: Rarity) => RARITIES.indexOf(r);

/** Je seltener das neue Stück, desto festlicher */ const forgedSound = (r: Rarity): UiSound => (rank(r) >= rank('legendary') ? 'ui_forge_legend' : r === 'epic' ? 'ui_forge_epic' : r === 'rare' ? 'ui_forge_rare' : 'ui_craft');
/** Lange Wörter brechen auf schmalen Kacheln an der Fuge statt irgendwo */
const folded = (name: string) => name.replace(/(?<=\p{L}{4})(hammer|klingen|fokus|schuhe|schwert|panzer|haube)(?!\p{L})/gu, '\u00ad$1');
/** Was der Hammer bewirkt, zeigt das Blatt selbst; ein Hinweis darüber (leerer Text) entfällt. */
export function smithyPanel(ui: Ui, arg?: string): View {
  const { app } = ui, stage = forgeStage(ui), hero = () => app.character!, find = (uid: string | null) => (uid ? findItem(hero(), uid) : null), better = (i: ItemInstance) => isBetter(app.profile, hero(), i);
  const worn = () => EQUIP_SLOTS.map((s) => hero().equipment[s]).filter((i): i is ItemInstance => !!i);
  let picked: string | null = null, line = 0, struck: { uid: string; old: string } | null = null, slot: ItemSlotType = 'weapon', weapon: WeaponType | null = null, rarity: Rarity | null = null, made: string | null = null, ordered: { set: string; slot: ItemSlotType } | null = null, chosen = new Set<string>();
  /** Blatt neu, die Liste bleibt stehen */ const refresh = () => view.pick(null);
  /** Erst nach dem Neuaufbau bewegen, sonst beendet er die Bewegung sofort */ const then = (move: () => void) => requestAnimationFrame(move);
  const on = (s: Shown) => { stage.show(s); return stage.el; };

  // ---- Regal: Zellen bleiben über jeden Neuaufbau stehen, ein Tipp ändert nur Marken
  let cells = new Map<string, HTMLButtonElement>(), gear = '', stop = () => {};
  const mark = (is: (uid: string) => boolean) => { for (const e of cells.values()) { const sel = is(e.dataset.uid!); setClass(e, 'sel', sel); e.setAttribute('aria-pressed', String(sel)); } };
  const shelf = (keep: string, groups: [string | null, ItemInstance[], boolean][], tap: (i: ItemInstance) => void): HTMLElement => {
    const now = keep + worn().map((i) => i.uid + i.upgrade + (i.rerolls ?? 0)).join(); if (now !== gear) { cells.clear(); gear = now; } // andere Ausrüstung, andere Pfeile
    const next = new Map<string, HTMLButtonElement>(), cell = (i: ItemInstance, equipped: boolean) => { const key = `${i.uid}+${i.upgrade}~${i.rerolls ?? 0}${i.locked}`; let e = cells.get(key); if (!e) { e = itemCell(ui, i, { equipped, fk: i.uid, later: true, onclick: () => { const it = find(i.uid)?.item; if (it) tap(it); } }); e.dataset.uid = i.uid; } next.set(key, e); return e; };
    const box = h('div.fo-shelf.scroll', { 'data-keep': keep }, groups.filter(([, l]) => l.length).map(([cap, l, eq]) => [cap ? h('h4', cap) : null, h('div.fo-cells', l.map((i) => cell(i, eq)))])); cells = next; stop(); const all = [...cells.values()]; all.slice(0, 40).forEach(fillCell); stop = whenSeen(box, all, fillCell); return box;
  };
  const titled = (it: ItemInstance): Shown => ({ title: itemTitle(it), sub: [h('span.rar', RARITY_NAME[it.rarity]), ` · ${itemKind(it)} · Level\u00a0${it.itemLevel}`], rarity: it.rarity, piece: it });
  /** Das gewählte Stück oder das naheliegende: die Waffe, sonst das erste, das sich bearbeiten lässt */
  const current = (fits: (i: ItemInstance) => boolean) => { const at = find(picked)?.item; if (at && fits(at)) return at; const w = hero().equipment.weapon, it = (w && fits(w) ? w : null) ?? worn().find(fits) ?? hero().inventory.filter(fits).sort(byWorth)[0] ?? null; picked = it?.uid ?? null; return it; };
  const rack = (keep: string, fits: (i: ItemInstance) => boolean) => { const list = shelf(keep, [['Getragen', worn().filter(fits), true], ['Gepäck', hero().inventory.filter(fits).sort(byWorth), false]], (i) => { ui.click(); picked = i.uid; line = 0; struck = null; refresh(); }); return cells.size ? list : empty('smithy', 'Nichts zu tun', 'Du hast nichts dabei, was sich bearbeiten lässt.'); };

  /** Fehlt eine Ausbaustufe, führt der Knopf dorthin */ const more = (why: string) => toWorks(ui, why, () => view);

  // ---- Verstärken
  const whole = () => true, afford = (i: ItemInstance) => { const cost = itemUpgradeCost(app.profile, i); return !!cost && canAfford(app.profile, cost); };
  /** Was sich zuerst lohnt: die Waffe, sonst das am wenigsten verstärkte Stück am Leib */
  const ripe = () => { const w = hero().equipment.weapon; return w && afford(w) ? w : worn().filter(afford).sort((a, b) => a.upgrade - b.upgrade)[0] ?? null; };
  /** In einem Satz, was die nächste Stufe bringt */
  const promise = (g: { damage: number; toughness: number } | null) => { if (!g) return 'Deine Klasse kann es nicht tragen.'; const l = [g.damage >= 0.05 ? ['Du machst damit ', h('b.good', `${num1(g.damage)}\u00a0% mehr Schaden`)] : null, g.toughness >= 0.05 ? [g.damage >= 0.05 ? ' und hältst ' : 'Du hältst damit ', h('b.good', `${num1(g.toughness)}\u00a0% mehr aus`)] : null].filter(Boolean); return l.length ? [l, '.'] : 'Die Werte unten steigen ein wenig.'; };
  const forge = (): Sheet | null => {
    const it = current(whole); mark((u) => u === picked); if (!it) return null;
    const p = app.profile, cost = itemUpgradeCost(p, it), cap = maxUpgrade(p), full = it.upgrade >= MAX_UPGRADE, g = full ? null : gain(p, hero(), it), rows = full ? [] : steps(it), row = (s: (typeof rows)[number]) => h('li', h('span', s.label), h('small', s.from), h('i', '→'), h('b', s.to));
    return { key: 'forge-' + it.uid, fixed: true, head: on({ ...titled(it), notches: { n: it.upgrade, cap, max: MAX_UPGRADE, next: !!cost } }),
      brief: full ? h('p.fo-say', 'Besser wird dieses Stück nicht mehr.') : [h('p.fo-gain', h('b.fo-step', `+${it.upgrade}`, icon('arrow'), `+${it.upgrade + 1}`), h('span', promise(g))), h('ul.fo-steps', rows.slice(0, 3).map(row))],
      more: full || rows.length < 3 ? null : [h('ul.fo-steps', rows.slice(3).map(row)), describeItem(it).legendary ? h('p.fo-say', 'Legendäre Wirkungen und Set-Boni bleiben unverändert.') : null],
      foot: actBar(ui, { label: 'Verstärken', icon: 'hammer', cost, block: full ? 'Dieses Stück ist fertig verstärkt.' : cost ? null : `Mehr als +${cap} schafft diese Schmiede noch nicht.`, way: full ? null : more(`ab Schmiede Stufe ${app.profile.hub.buildings.smithy + 1}`), run: () => { /* jede Kerbe klingt eine Spur höher */ const n = it.upgrade + 1; if (ui.act(upgradeItem(it.uid), '', n >= MAX_UPGRADE ? 'ui_forge_full' : 'ui_enhance', n / MAX_UPGRADE).ok) { view.redraw(); then(stage.strike); } } }) };
  };

  // ---- Eigenschaft ersetzen
  const lined = (i: ItemInstance) => i.affixes.length > 0;
  const rework = (): Sheet | null => {
    const it = current(lined); mark((u) => u === picked); if (!it) return null;
    const p = app.profile, cost = rerollCost(p, it), { affixes, traits } = describeItem(it), all: { title: string; note: string; roll?: number }[] = [...affixes.map((l) => ({ title: l.text, note: `möglich ${l.range}`, roll: l.quality ?? 1 })), ...traits.map((t) => ({ title: `${t.name} ${t.tier}`, note: t.text }))]; line = Math.min(line, all.length - 1);
    const mine = struck?.uid === it.uid ? struck : null, odds = outcomes(it, line), trait = line >= affixes.length;
    const row = (x: (typeof all)[number], i: number) => { const now = i === line, was = now && mine; return h('button.fo-line', { type: 'button', role: 'radio', 'aria-checked': String(now), 'data-fk': 'afx' + i, class: was ? 'fresh' : '', onclick: () => { ui.click(); line = i; struck = null; refresh(); } }, h('i.dot'), h('span', h('b', x.title), was ? h('small', 'vorher ', h('s', mine!.old)) : null, was && x.roll !== undefined ? null : h('small', nbsp(x.note))), x.roll === undefined ? null : h('i.roll', { style: `--q:${x.roll.toFixed(3)}` }, h('i'))); };
    return { key: 'rework-' + it.uid, fixed: true, head: on({ ...titled(it), notches: { n: it.upgrade, cap: MAX_UPGRADE, max: MAX_UPGRADE, next: false } }),
      brief: h('div.fo-lines', { role: 'radiogroup', 'aria-label': 'Was soll ersetzt werden?' }, all.map(row)),
      more: h('div.fo-odds', h('h4', odds.length ? `Dafür kommt zufällig eine von ${odds.length} ${trait ? 'Prägungen' : 'Eigenschaften'}` : 'Dafür gibt es keinen Ersatz'), h('ul', odds.map((o) => h('li', o.name, h('small', o.range)))), h('p.fo-say', it.rerolls ? `Hier wurde schon ${it.rerolls === 1 ? 'einmal' : it.rerolls + '-mal'} etwas ersetzt. Jeder weitere Versuch kostet mehr.` : trait ? 'Eine Prägung behält ihre Stufe.' : 'Jeder weitere Versuch am selben Stück kostet mehr.')),
      foot: actBar(ui, { label: 'Ersetzen', icon: 'refresh', cost, block: !cost ? 'Das geht erst ab Schmiede Stufe 1.' : odds.length ? null : 'Dafür gibt es keinen Ersatz.', way: more('ab Schmiede Stufe 1'), run: () => { const own = line - affixes.length, old = affixes[line]?.text ?? traits[own]!.name; if (ui.act(own < 0 ? rerollAffix(it.uid, line) : rerollTrait(it.uid, own), '', 'ui_reforge').ok) { struck = { uid: it.uid, old }; view.redraw(); then(stage.blaze); } } }) };
  };

  // ---- Herstellen
  /** Erster leerer Platz, für den auch nichts im Gepäck liegt */
  const gap = (): ItemSlotType | null => ITEM_SLOT_TYPES.find((s) => !(s === 'ring' ? hero().equipment.ring1 : hero().equipment[s]) && !hero().inventory.some((i) => i.slot === s && canEquip(hero(), i))) ?? null;
  const plan = () => { const c = hero(), p = app.profile, kinds = craftWeapons(c), best = maxCraftRarity(p), own = c.equipment.weapon?.weapon; return { c, p, kinds, best, w: weapon && kinds.includes(weapon) ? weapon : own && kinds.includes(own) ? own : kinds[0]!, r: rarity && rank(rarity) <= rank(best) ? rarity : best }; };
  /** Was der Schmied auf Bestellung fertigt, je Set eine Reihe */ const orders = () => commissions(app.profile, hero()), wanted = (all = orders()) => all.find((o) => o.set.id === ordered?.set && o.slot === ordered.slot) ?? null;
  const moulds = (): Child => {
    const { c, kinds, best, w, r } = plan(), all = orders(), on = wanted(all), sets = [...new Set(all.map((o) => o.set))], set = (fn: () => void) => () => { ui.click(); fn(); made = null; view.redraw(); };
    const kind = (id: string, is: boolean, glyph: string, label: string, fn: () => void, off = false) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(is && !off), 'data-fk': id, onclick: set(fn) }, engraved(glyph), h('span', folded(label)));
    return h('div.fo-shelf.scroll', { 'data-keep': 'craft' }, h('h4', 'Was soll es werden?'), h('div.fo-forms', { role: 'radiogroup', 'aria-label': 'Platz' }, ITEM_SLOT_TYPES.map((s) => kind('slot-' + s, s === slot, s === 'weapon' ? w : s, SLOT_NAME[s], () => { slot = s; ordered = null; }, !!on))),
      on ? null : slot === 'weapon' ? [h('h4', 'Waffenart'), h('div.fo-forms.wide', { role: 'radiogroup', 'aria-label': 'Waffenart' }, kinds.map((k) => kind('wp-' + k, k === w, k, weaponName(c.classId, k), () => { weapon = k; })))] : null,
      on ? null : [h('h4', 'Seltenheit'), h('div.fo-grades', { role: 'radiogroup', 'aria-label': 'Seltenheit' }, RARITIES.filter((x) => rank(x) <= rank(best)).map((x) => h('button.bl-chip.bl-rar', { type: 'button', role: 'radio', 'aria-checked': String(x === r), 'data-fk': 'rar-' + x, style: `--r:${RARITY_COLOR[x]}`, onclick: set(() => { rarity = x; }) }, h('span', RARITY_NAME[x])))), rank(best) < rank('legendary') ? h('p.st-later', icon('lock'), h('span', 'Seltenere Stücke gelingen, wenn du die Schmiede ausbaust.')) : null],
      sets.map((s) => [h('h4', `Auf Bestellung: ${s.name}`), h('div.fo-forms.wide', { role: 'radiogroup', 'aria-label': s.name }, all.filter((o) => o.set === s).map((o) => kind(`set-${s.id}-${o.slot}`, o === on, o.slot, o.name, () => { ordered = { set: s.id, slot: o.slot }; })))]));
  };
  const craft = (): Sheet | null => {
    const { c, p, w, r } = plan(), fresh = find(made)?.item;
    if (fresh) {
      const cmp = compareItem(p, c, fresh); return { key: 'made-' + fresh.uid, fixed: true, head: on(titled(fresh)), brief: cmp && cmp.current?.uid !== fresh.uid ? compareVerdict(cmp) : null, more: itemBody(ui, fresh, { compare: true }),
        // Unter dem Finger, der eben „Schmieden“ traf, liegt das Harmlose. Eigene Kennungen, damit auch der Fokus nicht auf „Anlegen“ springt.
        foot: h('footer.bl-act', canEquip(c, fresh) ? btn(ui, 'Anlegen', () => { if (ui.act(equip(fresh.uid), undefined, wearSound(fresh)).ok) { made = null; view.redraw(); } }, { tone: 'primary', icon: 'check', fk: 'made-equip', sound: false }) : h('span'), btn(ui, 'Weiter', () => { made = null; view.redraw(); }, { icon: 'smithy', fk: 'made-next' })) };
    }
    const order = wanted(); if (order) {
      const cost = commissionCost(p), shown = { slot: order.slot, baseId: order.baseId ?? forms(p, c, order.slot)[0]!.id, setId: order.set.id };
      return { key: `order-${order.set.id}-${order.slot}`, fixed: true, head: on({ title: order.name, sub: [h('span.rar', RARITY_NAME.legendary), ` · ${order.set.name}`], rarity: 'legendary', piece: shown, raw: true }),
        brief: h('ul.fo-facts', h('li', icon('empower'), h('span', 'Werte für ', h('b', `Level\u00a0${craftLevel(p, c)}`))), h('li', icon('star'), order.own === null ? 'Dieses Teil fehlt dir noch' : h('span', 'Deines hat ', h('b', `Level\u00a0${order.own}`))), h('li', icon('rune'), 'Eigenschaften, die zu dir passen')),
        more: h('ul.set-bonus', order.set.bonuses.map((b) => h('li', h('b', b.count), h('span', nbsp(b.text))))),
        foot: actBar(ui, { label: 'Fertigen lassen', icon: 'smithy', cost, block: !cost ? 'Das geht erst ab Schmiede Stufe 2.' : c.inventory.length >= INVENTORY_CAP ? 'Dein Gepäck ist voll.' : null, way: more('ab Schmiede Stufe 1'), run: () => { const had = new Set(c.inventory.map((i) => i.uid)); if (ui.act(commissionPiece({ set: order.set.id, slot: order.slot }), '', 'ui_craft').ok) { made = hero().inventory.find((i) => !had.has(i.uid))?.uid ?? null; ordered = null; view.redraw(); then(stage.strike); } } }) };
    }
    const level = craftLevel(p, c), arm = slot === 'weapon' ? w : undefined, could = forms(p, c, slot, arm), form = could[0], [a0, a1] = RARITY_DEF[r].affixes, [m0, m1] = TRAIT_COUNT[r], span = (a: number, b: number) => (a === b ? String(a) : `${a} bis ${b}`);
    return { key: 'craft', fixed: true, head: on({ title: arm ? weaponName(c.classId, arm) : SLOT_NAME[slot], sub: [h('span.rar', RARITY_NAME[r]), ' · entsteht erst noch'], rarity: r, piece: form ? { slot, weapon: arm, baseId: form.id } : null, raw: true }),
      brief: h('ul.fo-facts', h('li', icon('empower'), h('span', 'Werte für ', h('b', `Level\u00a0${level}`))), h('li', icon('star'), a1 ? h('span', h('b', span(a0, a1)), a1 === 1 ? ' Eigenschaft' : ' Eigenschaften') : 'Keine Eigenschaften'), m1 ? h('li', icon('rune'), h('span', h('b', span(m0, m1)), ` ${m1 === 1 ? 'Prägung' : 'Prägungen'} der Stufe ${TIER_NAME[traitTier(r)]}`)) : null, rank(r) >= rank('legendary') ? h('li', icon('eclipse'), 'Legendäre Wirkung oder Teil eines Sets') : null),
      more: could.length > 1 ? h('div.fo-could', h('h4', `Eine von ${could.length} Formen`), h('ul', could.map((b) => h('li', h('span', ware({ slot, weapon: arm, baseId: b.id })), b.name)))) : null,
      foot: actBar(ui, { label: 'Herstellen', icon: 'smithy', cost: craftCost(p, r), block: c.inventory.length >= INVENTORY_CAP ? 'Dein Gepäck ist voll.' : null, run: () => { const had = new Set(c.inventory.map((i) => i.uid)); if (ui.act(craftItem({ slot, weapon: arm, rarity: r }), '', forgedSound(r)).ok) { made = hero().inventory.find((i) => !had.has(i.uid))?.uid ?? null; view.redraw(); then(stage.strike); } } }) };
  };

  // ---- Zerlegen
  const bag = () => [...hero().inventory].sort(byWorth), loose = (r: Rarity) => hero().inventory.filter((i) => i.rarity === r && !i.locked && !better(i));
  const melt = async (items: ItemInstance[]) => {
    // Wie im Gepäck: Nachfragen, sobald Kostbares dabei ist oder mehr als ein Stück geht.
    const fine = [...new Set([...items.filter(better), ...precious(items)])], one = items.length === 1;
    if ((fine.length || !one) && !(await ui.confirm({ title: one ? `${items[0]!.name} zerlegen?` : `${items.length} Gegenstände zerlegen?`, text: `${fine.length && !one ? `Darunter ist etwas Wertvolles: ${someOf(fine.map(itemTitle), 3)}.\n` : ''}Zerlegte Gegenstände sind endgültig weg.`, yes: 'Zerlegen', danger: fine.length > 0 }))) return;
    dissolve(ui, [...cells.values()].filter((e) => chosen.has(e.dataset.uid!)), view.el.querySelector('.fo-shelf')); const sink = stage.melt(); if (ui.act(salvage(items.map((i) => i.uid)), undefined, 'ui_forge_melt').ok) then(sink);
  };
  const heap = () => {
    const all = bag(); if (!all.length) return { list: empty('bag', 'Dein Gepäck ist leer', 'Was du trägst, wird nicht zerlegt. Bring von draußen etwas anderes mit.') };
    const list = shelf('scrap', [[null, all, false]], (i) => { if (i.locked) { ui.audio.ui('error'); return ui.toast('Dieser Gegenstand ist gesperrt. Entsperre ihn zuerst im Gepäck.'); } const out = chosen.delete(i.uid); if (!out) chosen.add(i.uid); ui.audio.ui(out ? 'ui_pot_out' : 'ui_pot_in'); refresh(); });
    return { list: [h('div.fo-grades.fo-quick', { role: 'group', 'aria-label': 'Nach Seltenheit auswählen' }, RARITIES.filter((r) => all.some((i) => i.rarity === r)).map((r) => h('button.bl-chip.bl-rar', { type: 'button', style: `--r:${RARITY_COLOR[r]}`, 'data-rarity': r, 'aria-label': `Alles ${RARITY_NAME[r]} auswählen`, disabled: !loose(r).length, 'data-fk': 'q-' + r, onclick: () => { const n = chosen.size; chosen = toggleRarity(chosen, bag(), r, better); ui.audio.ui(chosen.size < n ? 'ui_pot_out' : 'ui_pot_in'); refresh(); } }, h('span', RARITY_NAME[r]), h('b', loose(r).length)))), list] };
  };
  const scrap = (): Sheet | null => {
    const all = bag(); chosen = new Set(all.filter((i) => chosen.has(i.uid) && !i.locked).map((i) => i.uid)); mark((u) => chosen.has(u)); for (const e of view.el.querySelectorAll<HTMLElement>('.fo-quick .bl-chip')) { const free = loose(e.dataset.rarity as Rarity); e.setAttribute('aria-pressed', String(free.length > 0 && free.every((i) => chosen.has(i.uid)))); }
    if (!all.length) return null; const items = all.filter((i) => chosen.has(i.uid)), n = items.length, one = n === 1 ? items[0]! : null, strong = items.filter(better);
    return { key: 'scrap', fixed: true,
      head: on({ title: one ? itemTitle(one) : n ? `${n} Gegenstände` : 'Was soll weg?', sub: one ? [h('span.rar', RARITY_NAME[one.rarity]), ` · ${itemKind(one)}`] : n ? someOf(items.map((i) => i.name), 1) : 'Wähle aus, was weg soll.', rarity: one?.rarity, pot: items }),
      brief: n ? [h('div.fo-yield', h('small', 'Du erhältst'), yields(items.reduce<Cost>((s, i) => addCost(s, salvageValue(i)), {}))), strong.length ? h('p.fo-say.warn', icon('warn'), strong.length === 1 ? `${strong[0]!.name} ist stärker als das, was du trägst.` : `${strong.length} davon sind stärker als das, was du trägst.`) : null] : h('p.fo-say', 'Oben wählst du eine ganze Seltenheit auf einmal. Gesperrtes und Stärkeres als deins bleibt dabei liegen.'),
      more: n > 1 ? h('ul.fo-names', items.map((i) => h('li', { style: `--r:${RARITY_COLOR[i.rarity]}` }, itemTitle(i)))) : null,
      foot: h('footer.bl-act', btn(ui, 'Leeren', () => { chosen.clear(); ui.audio.ui('ui_pot_out'); refresh(); }, { tone: 'ghost', cls: 'quiet', fk: 'clear', disabled: !n, sound: false }), btn(ui, 'Zerlegen', () => void melt(items), { tone: precious(items).length ? 'danger' : 'primary', icon: 'salvage', fk: 'act', disabled: !n, sound: false })) };
  };

  const weak = () => hero().inventory.filter((i) => !i.locked && !better(i) && !precious([i]).length).length, title = (i: ItemInstance) => itemTitle({ ...i, upgrade: 0 });
  const view: StageView = stationView(ui, 'smithy', [
    { id: 'forge', label: 'Verstärken', icon: 'hammer', hint: 'Wähle ein Stück aus. Der goldene Knopf macht es stärker.', draw: () => ({ cls: 'forge', list: rack('forge', whole) }), sheet: forge, take: () => { picked = ripe()?.uid ?? picked; },
      choice: () => { const it = ripe(); return { label: 'Ausrüstung verstärken', text: 'Mach Waffe und Rüstung besser.', good: !!it, note: it ? `${title(it)} auf +${it.upgrade + 1}: ${listed(itemUpgradeCost(app.profile, it)!)}` : null }; } },
    { id: 'craft', label: 'Herstellen', icon: 'smithy', draw: () => ({ cls: 'craft', list: moulds() }), sheet: craft, take: () => { slot = gap() ?? slot; },
      choice: () => { const s = gap(), cost = s && craftCost(app.profile, maxCraftRarity(app.profile)); return { label: 'Neues herstellen', text: 'Lass dir ein Stück nach Wunsch schmieden.', good: !!cost && canAfford(app.profile, cost), note: s ? `Der Platz „${SLOT_NAME[s]}“ ist noch leer.` : null }; } },
    { id: 'scrap', label: 'Zerlegen', icon: 'salvage', draw: () => ({ cls: 'scrap', ...heap() }), sheet: scrap,
      choice: () => { const n = weak(); return { label: 'Altes zerlegen', text: 'Mach aus Funden Material zum Verstärken.', good: n >= 10, note: n ? `${n === 1 ? '1 Fund ist' : `${n} Funde sind`} schwächer als deine Ausrüstung.` : null }; } },
    { id: 'rework', label: 'Eigenschaft ersetzen', icon: 'refresh', hint: 'Wähle die Zeile, die dir nicht gefällt. Der Rest bleibt, wie er ist.', draw: () => ({ cls: 'rework', list: rack('rework', lined) }), sheet: rework,
      choice: () => ({ label: 'Eigenschaft ersetzen', text: 'Tausche eine Eigenschaft gegen eine zufällige neue.', shut: app.profile.hub.buildings.smithy ? null : 'Schmiede Stufe 1' }) },
  ], { start: arg, purpose: 'Hier wird deine Ausrüstung stärker.', back: () => plateImg('forge-hearth', hearthScene), front: () => plateImg('forge-front', anvilFront, 'front'), dispose: () => stop() });
  return view;
}
