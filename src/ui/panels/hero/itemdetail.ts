/** Rechte Spalte (auf dem Telefon Bodenblatt) des Inventars: Einzelansicht, Übersicht, Sammelauswahl. */
import type { EquipSlot, Rarity } from '../../../contracts/ids';
import { RARITIES, RARITY_COLOR, RARITY_NAME } from '../../../contracts/ids';
import type { ItemInstance } from '../../../contracts/meta';
import { canEquip, compareItem, describeItem, salvageValue, sellValue, statSheet, targetSlot } from '../../../meta/actions';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { loadLine } from '../../core/ring';
import { SLOT_NAME, nbsp } from '../../core/format';
import { btn, iconBtn, segmented } from '../../core/widgets';
import { icon } from '../../icons/icon';
import { runFinds } from '../../core/finds';
import { findTrait, traitAmount, traitText, wornTraits } from '../../../data/traits';
import { isBetter, verdictNotes } from './better';
import { compareVerdict, itemBody, itemCompare, itemHead, itemTitle, rarityStyle, traitChips } from '../itemview';
import { TRAIT_GROUPS, yieldOf } from './bag';
import { blessed } from './doll';
import { costRow, rarityGem } from './parts';
import { rarityMark } from './raritymark';

export interface DetailHooks {
  equip(it: ItemInstance, slot?: EquipSlot): void; unequip(slot: EquipSlot): void; lock(it: ItemInstance): void; salvage(items: ItemInstance[]): void; sell(items: ItemInstance[]): void;
  ring(slot: EquipSlot): void; close(): void; /** Schnellauswahl bis zu dieser Seltenheit, null = Auswahl leeren */ pick(max: Rarity | null): void; /** alles auswählen, was in keiner Zahl besser ist als das Angelegte */ pickWeaker(): void; showBetter(): void;
  /** Blatt ganz aufziehen oder auf das Nötigste verkürzen */ stretch(): void; /** nächstes (1) oder voriges (-1) Stück der Liste */ step(by: 1 | -1): void;
}
/** Lange Blöcke per Pfeiltaste und Gamepad erreichbar machen: Der Fokus rollt sie ins Bild. */
const reachable = (e: HTMLElement | null) => { if (e) e.tabIndex = 0; return e; };
const yieldBtn = (ui: Ui, label: string, glyph: string, gain: Child, fk: string, disabled: boolean, onclick: () => void) =>
  h('button.yield', { type: 'button', 'aria-label': label, title: label, disabled, 'data-fk': fk, onclick: () => { ui.click(); onclick(); } }, icon(glyph), h('span', h('b', label), gain));

export interface DetailOpts {
  /** angelegt auf diesem Platz */ worn: EquipSlot | null; /** loser Fund der laufenden Reise */ run: boolean; /** wartet darauf, dass der Server ihn anlegt */ busy: boolean; ring: EquipSlot | null;
  /** Bodenblatt auf dem Telefon: verkürzt oder ganz aufgezogen */ sheet: 'short' | 'full' | null; /** Stelle in der Liste, zum Weiterblättern. Halbe Zahl: Das Stück ist gerade daraus verschwunden, gemeint ist die Lücke */ at: { i: number; n: number } | null;
}
/** Griffleiste des Bodenblatts: blättern und aufziehen, ohne das Raster freizuräumen. */
function sheetBar(ui: Ui, o: DetailOpts, on: DetailHooks): HTMLElement {
  const full = o.sheet === 'full', page = (by: 1 | -1, label: string) => { const b = iconBtn(ui, 'arrow', label, () => on.step(by), by < 0 ? 'prev' : 'next') as HTMLButtonElement; b.disabled = !o.at || (by < 0 ? o.at.i <= 0 : o.at.i >= o.at.n - 1); return b; };
  let y = 0, swiped = false; const grip = h('button.sheet-grip', { type: 'button', 'aria-expanded': String(full), 'data-fk': 'grip', onclick: () => { if (swiped) { swiped = false; return; } ui.click(); on.stretch(); } }, h('i'), h('span', full ? 'Weniger zeigen' : 'Alle Werte zeigen'));
  grip.addEventListener('pointerdown', (e) => { y = e.clientY; swiped = false; }); grip.addEventListener('pointerup', (e) => { const dy = e.clientY - y; if (Math.abs(dy) < 24) return; swiped = true; if (dy < 0 !== full) on.stretch(); else if (dy > 0) on.close(); });
  return h('div.sheet-bar', page(-1, 'Voriger Gegenstand'), grip, page(1, 'Nächster Gegenstand'));
}
/** Einzelner Gegenstand. */
export function itemDetail(ui: Ui, it: ItemInstance, o: DetailOpts, on: DetailHooks): Child {
  const c = ui.app.character!, usable = canEquip(c, it), to = usable && !o.worn ? targetSlot(c, it, o.ring ?? undefined, ui.app.profile) : null, cmp = to ? compareItem(ui.app.profile, c, it, to) : null;
  const actions = o.run ? h('div.acts', btn(ui, o.busy ? loadLine('Wird angelegt …') : usable ? 'Anlegen' : 'Nicht deine Klasse', () => on.equip(it, to ?? undefined), { tone: 'primary', disabled: !usable || o.busy, fk: 'act-main', sound: false }))
    : o.worn ? h('div.acts', btn(ui, 'Ablegen', () => on.unequip(o.worn!), { icon: 'bag', fk: 'act-main' }))
    : [h('div.acts', btn(ui, usable ? 'Anlegen' : 'Nicht deine Klasse', () => on.equip(it, to ?? undefined), { tone: 'primary', disabled: !usable, fk: 'act-main', sound: false })),
      h('div.yields', yieldBtn(ui, 'Zerlegen', 'salvage', costRow(salvageValue(it)), 'act-salvage', it.locked, () => on.salvage([it])), yieldBtn(ui, 'Verkaufen', 'gold', costRow({ gold: sellValue(it) }), 'act-sell', it.locked, () => on.sell([it])))];
  const hands = it.slot === 'ring' && to ? segmented(ui, (['ring1', 'ring2'] as const).map((s) => ({ id: s, label: `${SLOT_NAME[s]}: ${c.equipment[s] ? itemTitle(c.equipment[s]!) : 'frei'}` })), to as 'ring1' | 'ring2', (s) => on.ring(s), 'Vergleichen mit') : null;
  const notes = cmp ? verdictNotes(it, cmp) : [], cur = cmp?.current ?? null,
    // Die Antwort auf „Lohnt es sich?“ in einer Zeile: was es ersetzt und was sich dadurch ändert
    versus = cmp ? h('div.versus', h('p', cur ? ['Statt ', h('b', { style: rarityStyle(cur) }, itemTitle(cur))] : `Platz „${SLOT_NAME[cmp.slot]}“ ist noch frei`), compareVerdict(cmp)) : null,
    quick = [hands, versus, o.sheet === 'short' ? traitChips(ui, it) : null, notes.length ? h('p.quick-note', notes.join(' ')) : null];
  return [
    o.sheet ? sheetBar(ui, o, on) : null,
    h('header.detail-head', itemHead(it), h('div.detail-tools', o.run ? null : iconBtn(ui, it.locked ? 'lock' : 'unlock', it.locked ? 'Entsperren' : 'Vor Zerlegen und Verkauf schützen', () => on.lock(it), it.locked ? 'on' : ''), iconBtn(ui, 'close', 'Auswahl schließen', on.close, 'sheet-close'))),
    o.sheet ? h('div.detail-quick', quick) : null,
    h('div.detail-scroll.scroll', { 'data-keep': 'detail-' + it.uid, tabindex: '-1' },
      o.sheet ? null : quick, itemBody(ui, it), to ? reachable(itemCompare(ui, it, { slot: to, table: true })) : null,
      o.run || o.worn ? null : h('div.worth', h('p', 'Zerlegt', costRow(salvageValue(it))), h('p', 'Verkauft', costRow({ gold: sellValue(it) })))),
    h('footer.detail-foot', actions),
  ];
}

/** Nichts gewählt: Blick auf die Ausrüstung, Sets und offene Verbesserungen. */
export function overview(ui: Ui, slot: EquipSlot | null, fitting: number, on: DetailHooks): Child {
  const c = ui.app.character!;
  if (slot) return h('div.detail-empty', h('h3', SLOT_NAME[slot]), h('p', 'Hier ist noch nichts angelegt.'), h('p.dim', fitting ? `${fitting === 1 ? 'Ein Gegenstand passt' : `${fitting} Gegenstände passen`} auf diesen Platz.` : 'In deinem Gepäck ist nichts Passendes. Sieh beim Schmied oder beim Händler nach.'));
  const better = [...runFinds(ui.app), ...c.inventory].filter((i) => isBetter(ui.app.profile, c, i)).length, groups = statSheet(ui.app.profile, c), rows = groups.flatMap((g) => g.rows).filter((r) => ['damage', 'toughness', 'maxHp', 'critChance', 'attackSpeed', 'armor'].includes(r.id));
  const worn = wornTraits(Object.values(c.equipment)).sort((a, b) => TRAIT_GROUPS.findIndex((g) => g.id === findTrait(a.id)!.group) - TRAIT_GROUPS.findIndex((g) => g.id === findTrait(b.id)!.group));
  const sets = new Map(Object.values(c.equipment).filter((i) => i?.setId).map((i) => [i!.setId!, describeItem(i!, c).set!]));
  return h('div.detail-empty.scroll', { 'data-keep': 'overview' }, h('h3', 'Deine Ausrüstung', blessed(ui) ? h('small', ' ohne Segen') : null),
    better ? h('div.better-note', icon('arrow'), h('span', better === 1 ? 'Ein Gegenstand ist stärker als das, was du trägst.' : `${better} Gegenstände sind stärker als das, was du trägst.`), btn(ui, 'Ansehen', on.showBetter, { tone: 'quiet', fk: 'better' })) : null,
    runFinds(ui.app).length ? h('p.run-note', icon('flag'), 'Deine Funde behältst du auch bei einer Niederlage.') : null,
    h('dl.mini-stats', rows.map((r) => [h('dt', r.label), h('dd', r.text)])),
    worn.length ? h('div.worn-traits', h('h4', 'Deine Prägungen'), h('ul', worn.map((t) => { const d = findTrait(t.id)!; return h('li', { title: nbsp(traitText(t)), tabindex: '0' }, icon(TRAIT_GROUPS.find((g) => g.id === d.group)!.icon), h('span', h('b', d.name), h('small', nbsp(traitText(t)))), h('em', nbsp(traitAmount(d, t.value)))); }))) : null,
    [...sets.values()].map((s) => h('div.item-set', h('h4', s.name, h('small', `${s.worn} von ${s.total}`)), h('ul.set-bonus', s.bonuses.map((b) => h('li', { class: b.active ? 'on' : '' }, h('b', b.count), h('span', nbsp(b.text))))))),
    h('p.dim.how', icon('physical'), icon('guardian'), `Unter jedem Stück steht, wie sich Schaden und Zähigkeit ändern. Wähle einen Gegenstand zum Vergleichen. ${{ touch: 'Zweimal antippen', mouse: 'Ein Doppelklick', gamepad: 'Noch einmal bestätigen' }[ui.input.device ?? 'mouse']} legt ihn an.`));
}

/** Sammelauswahl mit Ertrag. */
export function multiDetail(ui: Ui, items: ItemInstance[], on: DetailHooks): Child {
  const y = yieldOf(items), n = items.length, c = ui.app.character!, better = items.filter((i) => isBetter(ui.app.profile, c, i));
  return [
    h('div.multi-sum.scroll', { 'data-keep': 'multi' }, h('header.multi-head', h('h3', n ? `${n} ausgewählt` : 'Nichts ausgewählt'), n ? btn(ui, 'Leeren', () => on.pick(null), { tone: 'ghost', cls: 'quiet', fk: 'multi-clear' }) : null),
      btn(ui, 'Alles Schwächere auswählen', on.pickWeaker, { icon: 'check', fk: 'multi-weaker', cls: 'weaker' }), h('div.quick', h('span', 'Alle bis'), h('div.gems', RARITIES.map((r) => rarityGem(ui, r, false, `Alle bis ${RARITY_NAME[r]} auswählen`, () => on.pick(r))))),
      h('ul.rar-count', RARITIES.map((r) => [r, items.filter((i) => i.rarity === r).length] as const).filter(([, k]) => k).map(([r, k]) => h('li', { style: `--r:${RARITY_COLOR[r]}` }, h('i.rgem', rarityMark(r)), h('b', k), RARITY_NAME[r]))),
      better.length ? h('p.multi-warn', icon('warn'), better.length === 1 ? `${better[0]!.name} ist stärker als das, was du trägst.` : `${better.length} davon sind stärker als das, was du trägst.`) : null,
      n ? null : h('p.dim', 'Wähle einzelne Gegenstände oder alle bis zu einer Seltenheit. Gesperrtes und Stärkeres bleibt dabei liegen.')),
    h('footer.detail-foot', h('div.yields', yieldBtn(ui, 'Zerlegen', 'salvage', n ? costRow(y.salvage) : null, 'multi-salvage', !n, () => on.salvage(items)), yieldBtn(ui, 'Verkaufen', 'gold', n ? costRow({ gold: y.gold }) : null, 'multi-sell', !n, () => on.sell(items)))),
  ];
}
