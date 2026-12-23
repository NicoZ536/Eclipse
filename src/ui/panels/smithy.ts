/** Schmiede: Verstärken, Umschmieden, Herstellen, Zerlegen. */
import { EQUIP_SLOTS, RARITIES, RARITY_COLOR, RARITY_NAME, type Rarity, type WeaponType } from '../../contracts/ids';
import type { ItemInstance, ItemSlotType } from '../../contracts/meta';
import { affixDef, formatValue } from '../../data/affixes';
import { TIER_NAME, TRAIT_COUNT, findTrait, traitAmount, traitTier } from '../../data/traits';
import { ITEM_SLOT_TYPES, MAX_UPGRADE, RARITY_DEF } from '../../data/items';
import { craftCost, craftItem, craftLevel, describeItem, equip, INVENTORY_CAP, itemUpgradeCost, maxCraftRarity, maxUpgrade, rerollAffix, rerollCost, rerollTrait, salvage, salvageValue, upgradeItem, weaponName, canEquip, type Cost } from '../../meta/actions';
import { addCost, findItem } from '../../meta/common';
import { craftWeapons } from '../../meta/hub';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { SLOT_NAME, nbsp } from '../core/format';
import { btn } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { actBar, buildingView, detail, hush, split, yields, type BuildingView } from './buildings/shared';
import { bulkPane } from './buildings/bulk';
import { byWorth, fromTo } from './buildings/goods';
import { itemBody, itemCell, itemHead } from './itemview';
import { wearSound } from '../core/gearSound';

const rank = (r: Rarity) => RARITIES.indexOf(r);

export function smithyPanel(ui: Ui, arg?: string): View {
  const { app } = ui; let picked: string | null = null, affix = 0, struck: { uid: string; at: number; old?: string } | null = null;
  let slot: ItemSlotType = 'weapon', weapon: WeaponType | null = null, rarity: Rarity | null = null, made: string | null = null;
  const hero = () => app.character!, find = (uid: string | null) => (uid ? findItem(hero(), uid) : null);
  /** Funkenschlag nach gelungener Arbeit, einmalig */
  const sparks = (uid: string) => (struck?.uid === uid && performance.now() - struck.at < 600 ? h('i.bl-sparks', { 'aria-hidden': 'true' }) : null);

  // ---- Auswahl: Getragenes und Gepäck
  const picker = (fits: (i: ItemInstance) => boolean, onpick: () => void) => {
    const c = hero(), worn = EQUIP_SLOTS.map((s) => c.equipment[s]).filter((i): i is ItemInstance => !!i && fits(i)), bag = c.inventory.filter(fits).sort(byWorth);
    const cell = (i: ItemInstance, equipped: boolean) => itemCell(ui, i, { selected: i.uid === picked, equipped, fk: i.uid, onclick: () => { ui.click(); picked = i.uid; affix = 0; struck = null; onpick(); } });
    return h('div.bl-grid.single.scroll', { 'data-keep': 'forge' }, worn.length ? [h('h4', 'Getragen'), h('div.bl-cells', worn.map((i) => cell(i, true)))] : null, bag.length ? [h('h4', 'Gepäck'), h('div.bl-cells', bag.map((i) => cell(i, false)))] : null, worn.length + bag.length ? null : h('p.dim', 'Du hast nichts, was sich bearbeiten lässt.'));
  };

  // ---- Verstärken
  const forge = () => {
    const at = find(picked), it = at?.item, list = picker(() => true, () => view.redraw()); if (!it) return split(list, hush('smithy', 'Was soll ich dir verstärken?', 'Wähle einen Gegenstand.'));
    const p = app.profile, cost = itemUpgradeCost(p, it), cap = maxUpgrade(p), full = it.upgrade >= MAX_UPGRADE, now = describeItem(it), next = describeItem({ ...it, upgrade: it.upgrade + 1 });
    const rows = [...now.base.map((l, i) => ({ l, n: next.base[i]! })), ...now.affixes.map((l, i) => ({ l, n: next.affixes[i]! }))];
    return split(list, detail('forge-' + it.uid, [
      itemHead(it), sparks(it.uid), h('div.bl-heat', { 'aria-label': `Schmiedestufe ${it.upgrade} von ${MAX_UPGRADE}` }, Array.from({ length: MAX_UPGRADE }, (_, i) => h('i', { class: i < it.upgrade ? 'on' : i === it.upgrade && cost ? 'next' : i >= cap ? 'shut' : '' })), h('span', full ? 'Vollendet' : `+${it.upgrade} → +${it.upgrade + 1}`)),
      full ? h('p.dim', 'Besser wird dieser Gegenstand nicht mehr.') : h('ul.bl-shift', rows.map(({ l, n }) => { const [a, b] = fromTo(l.stat, l.value, n.value); return h('li', h('span', affixDef(l.stat).label), h('small', a), h('i', '→'), h('b', b)); }),
        now.traits.map((t, i) => { const def = findTrait(t.id)!, two = { ...def, digits: Math.max(def.digits, 1) as 1 | 2 }; return h('li', h('span', t.name), h('small', traitAmount(two, t.value)), h('i', '→'), h('b', traitAmount(two, next.traits[i]!.value))); })),
      now.legendary ? h('p.bl-note', 'Legendäre Wirkungen und Set-Boni bleiben unverändert.') : null,
    ], actBar(ui, { label: 'Verstärken', icon: 'hammer', cost, block: full ? 'Höchste Schmiedestufe erreicht' : cost ? null : `Diese Schmiede schafft nur +${cap}. Baue sie aus.`, run: () => { if (ui.act(upgradeItem(it.uid), undefined, 'ui_enhance').ok) { struck = { uid: it.uid, at: performance.now() }; view.redraw(); } } })));
  };

  // ---- Umschmieden
  const rework = () => {
    const at = find(picked), it = at?.item.affixes.length ? at.item : null, list = picker((i) => i.affixes.length > 0, () => view.redraw());
    if (!it) return split(list, hush('smithy', 'Was stört dich an dem Stück? Ich schmiede es um.', 'Eine Eigenschaft wird durch eine zufällige andere ersetzt.'));
    const p = app.profile, cost = rerollCost(p, it), { affixes: lines, traits } = describeItem(it); affix = Math.min(affix, lines.length + traits.length - 1); const mine = struck?.uid === it.uid ? struck : null;
    const row = (i: number, title: string, note: string, extra?: HTMLElement) => h('button.bl-row', { type: 'button', role: 'radio', 'aria-checked': String(i === affix), 'data-fk': 'afx' + i, class: mine && i === affix ? 'fresh' : '', onclick: () => { ui.click(); affix = i; struck = null; view.redraw(); } },
      h('i.dot'), h('span', h('b', title), mine?.old && i === affix ? h('small', h('s', mine.old)) : null, mine?.old && i === affix && extra ? null : h('small', nbsp(note))), extra ?? null);
    return split(list, detail('rework-' + it.uid, [
      itemHead(it), sparks(it.uid), h('p.bl-ask', 'Welche Eigenschaft willst du ersetzen?'),
      h('div.bl-affixes', { role: 'radiogroup', 'aria-label': 'Eigenschaft' }, lines.map((l, i) => row(i, l.text, `möglich ${l.range}`, h('i.roll', { style: `--q:${(l.quality ?? 1).toFixed(3)}` }, h('i')))),
        traits.length ? h('h4', traits.length > 1 ? 'Prägungen' : 'Prägung') : null, traits.map((t, i) => row(lines.length + i, `${t.name} ${t.tier}`, t.text))),
      h('p.bl-note', it.rerolls ? `Schon ${it.rerolls === 1 ? 'einmal' : it.rerolls + '-mal'} umgeschmiedet. Jeder weitere Versuch kostet mehr.` : 'Die neue Eigenschaft ist zufällig und unterscheidet sich von allen vorhandenen. Eine Prägung behält ihre Stufe.'),
    ], actBar(ui, { label: 'Umschmieden', icon: 'refresh', cost, block: cost ? null : 'Benötigt Schmiede Stufe 1', run: () => { const own = affix - lines.length, old = lines[affix]?.text ?? traits[own]!.name; if (ui.act(own < 0 ? rerollAffix(it.uid, affix) : rerollTrait(it.uid, own), undefined, 'ui_reforge').ok) { struck = { uid: it.uid, at: performance.now(), old }; view.redraw(); } } })));
  };

  // ---- Herstellen
  const craft = () => {
    const c = hero(), p = app.profile, kinds = craftWeapons(c), best = maxCraftRarity(p), w = weapon && kinds.includes(weapon) ? weapon : c.equipment.weapon?.weapon && kinds.includes(c.equipment.weapon.weapon) ? c.equipment.weapon.weapon : kinds[0]!, r = rarity && rank(rarity) <= rank(best) ? rarity : best;
    const cost = craftCost(p, r), fresh = find(made)?.item, set = (fn: () => void) => () => { ui.click(); fn(); made = null; view.redraw(); };
    const affixes = RARITY_DEF[r].affixes, marks = TRAIT_COUNT[r], tier = TIER_NAME[traitTier(r)], what = slot === 'weapon' ? weaponName(c.classId, w) : SLOT_NAME[slot];
    const choice = h('div.bl-grid.scroll', { 'data-keep': 'craft' },
      h('h4', 'Was willst du herstellen?'), h('div.bl-kinds', { role: 'radiogroup', 'aria-label': 'Platz' }, ITEM_SLOT_TYPES.map((s) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(s === slot), 'data-fk': 'slot-' + s, onclick: set(() => { slot = s; }) }, engraved(s === 'weapon' ? w : s), h('span', SLOT_NAME[s])))),
      slot === 'weapon' ? [h('h4', 'Waffenart'), h('div.bl-kinds.wide', { role: 'radiogroup', 'aria-label': 'Waffenart' }, kinds.map((k) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === w), 'data-fk': 'wp-' + k, onclick: set(() => { weapon = k; }) }, engraved(k), h('span', weaponName(c.classId, k)))))] : null,
      h('h4', 'Seltenheit'), h('div.bl-grades', { role: 'radiogroup', 'aria-label': 'Seltenheit' }, RARITIES.filter((x) => x !== 'mythic').map((x) => { const shut = rank(x) > rank(best); return h('button.bl-chip.bl-rar', { type: 'button', role: 'radio', 'aria-checked': String(x === r), 'data-fk': 'rar-' + x, disabled: shut, style: `--r:${RARITY_COLOR[x]}`, onclick: set(() => { rarity = x; }) }, shut ? icon('lock') : null, h('span', RARITY_NAME[x])); })));
    if (fresh) return split(choice, detail('made', [h('div.bl-reveal', h('p.bl-ask', 'Noch heiß vom Amboss'), itemHead(fresh), h('i.bl-sparks'), itemBody(ui, fresh, { compare: true }))],
      // Unter dem Finger, der eben „Schmieden“ traf, liegt das Harmlose. Eigene Kennungen, damit auch der Fokus nicht auf „Anlegen“ springt.
      h('footer.bl-act', canEquip(c, fresh) ? btn(ui, 'Anlegen', () => { if (ui.act(equip(fresh.uid), undefined, wearSound(fresh)).ok) { made = null; view.redraw(); } }, { tone: 'primary', icon: 'check', fk: 'made-equip', sound: false }) : h('span'), btn(ui, 'Weiter', () => { made = null; view.redraw(); }, { icon: 'smithy', fk: 'made-next' }))));
    return split(choice, detail('craft', [h('div.bl-blank', { style: `--r:${RARITY_COLOR[r]}` }, h('span.bl-mould', engraved(slot === 'weapon' ? w : slot)), h('div', h('h3', what), h('p', { class: 'rar' }, RARITY_NAME[r]), h('p.dim', `Gegenstandslevel ${craftLevel(p, c)}`))),
      h('ul.bl-facts', h('li', icon('empower'), 'Grundwerte passend zu deinem Level'), affixes[1] ? h('li', icon('star'), affixes[0] === affixes[1] ? `${affixes[0]} zufällige Eigenschaften` : `${affixes[0]} bis ${affixes[1]} zufällige Eigenschaften`) : h('li', icon('minus'), 'Keine weiteren Eigenschaften'), marks[1] ? h('li', icon('rune'), marks[1] === 1 ? `Eine Prägung der Stufe ${tier}` : `${marks[0] === marks[1] ? marks[0] : `${marks[0]} bis ${marks[1]}`} Prägungen der Stufe ${tier}`) : null, rank(r) >= rank('legendary') ? h('li', icon('eclipse'), 'Legendäre Wirkung oder Teil eines Sets') : null)],
    actBar(ui, { label: 'Schmieden', icon: 'smithy', cost, block: c.inventory.length >= INVENTORY_CAP ? 'Dein Gepäck ist voll' : null, run: () => { const had = new Set(c.inventory.map((i) => i.uid)); if (ui.act(craftItem({ slot, weapon: slot === 'weapon' ? w : undefined, rarity: r }), undefined, 'ui_craft').ok) { made = hero().inventory.find((i) => !had.has(i.uid))?.uid ?? null; view.redraw(); } } })));
  };

  const scrap = bulkPane(ui, () => view.redraw(), {
    key: 'scrap', verb: 'Zerlegen', icon: 'salvage', run: salvage, emptyText: 'Was du trägst, wird nicht zerlegt. Bring von draußen etwas anderes mit.', warn: 'Zerlegte Gegenstände sind endgültig weg.',
    idle: hush('smithy', 'Altes Eisen nehme ich immer.', 'Wähle aus, was du zerlegen willst. Gesperrte Gegenstände sind sicher.'),
    preview: (items) => [h('h4', 'Du erhältst'), yields(items.reduce<Cost>((s, i) => addCost(s, salvageValue(i)), {}))],
  });
  const view: BuildingView = buildingView(ui, 'smithy', [
    { id: 'forge', label: 'Verstärken', icon: 'hammer', draw: forge }, { id: 'rework', label: 'Umschmieden', icon: 'refresh', draw: rework },
    { id: 'craft', label: 'Herstellen', icon: 'smithy', draw: craft }, { id: 'scrap', label: 'Zerlegen', icon: 'salvage', draw: scrap },
  ], { start: arg });
  return view;
}
