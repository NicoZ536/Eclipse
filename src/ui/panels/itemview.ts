/** Gemeinsame Darstellung von Gegenständen: Zelle, Kopf, Werte, Vergleich, Kurzinfo. Alle Zahlen kommen aus meta/actions. */
import type { EquipSlot } from '../../contracts/ids';
import { RARITIES, RARITY_COLOR, RARITY_NAME } from '../../contracts/ids';
import type { ItemInstance } from '../../contracts/meta';
import { affixDef, formatValue } from '../../data/affixes';
import { findTrait, traitAmount } from '../../data/traits';
import { BESIDE, canEquip, compareItem, describeItem, legendaryText, traitLines, type ItemCompare, type ItemLine, type TraitLine } from '../../meta/actions';
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { nbsp, num1, SLOT_NAME } from '../core/format';
import { attachTip } from '../core/tip';
import { engraved, icon } from '../icons/icon';
import { TRAIT_GROUPS } from './hero/bag';
import { NIL, gauge, type Gauge } from './hero/better';
import { rarityMark } from './hero/raritymark';
import { ware } from './wares';

export interface CellOpts { selected?: boolean; equipped?: boolean; onclick?: (e: MouseEvent) => void; fk?: string; /** Fußstreifen mit der Veränderung gegenüber dem Getragenen und die Arten der Prägungen */ gauged?: boolean; /** nur die leere Zelle; den Inhalt setzt `fillCell`, sobald sie in Sicht kommt */ later?: boolean }
export interface BodyOpts { /** Vergleich mit dem Getragenen anhängen */ compare?: boolean; /** Vergleichsplatz, z. B. ring2 */ slot?: EquipSlot; /** gekürzt für Kurzinfos */ brief?: boolean; /** nur die Gegenüberstellung, ohne Kurzurteil */ table?: boolean }

export const rarityRank = (it: Pick<ItemInstance, 'rarity'>): number => RARITIES.indexOf(it.rarity);
export const rarityStyle = (it: Pick<ItemInstance, 'rarity'>): string => `--r:${RARITY_COLOR[it.rarity]}`;
export const itemTitle = (it: ItemInstance): string => it.name + (it.upgrade ? ` +${it.upgrade}` : '');
const groupOf = (id: string) => { const g = findTrait(id)?.group; return TRAIT_GROUPS.find((x) => x.id === g); };
/** Zeichen der Prägungsarten, untereinander am Rand der Zelle */
const traitMarks = (it: ItemInstance) => { const l = traitLines(it); return l.length ? h('i.c-traits', l.map((t) => icon(groupOf(t.id)?.icon ?? 'star'))) : null; };
/** Kurzer Betrag für den Fußstreifen: +8, −0,4, ±0, 99+ */
const brief = (v: number) => { const a = Math.abs(v); return a < NIL ? '±0' : (v > 0 ? '+' : '−') + (a < 1 ? num1(a) : a >= 99.5 ? '99' : String(Math.round(a))); };
const tone = (v: number) => (Math.abs(v) < NIL ? '' : v > 0 ? 'good' : 'bad');
/** Fußstreifen: Schaden links, Zähigkeit rechts, in Prozent gegenüber dem Getragenen */
const strip = (g: Gauge | null, usable: boolean) => h('span.c-gauge', { class: g?.verdict === 'up' ? 'up' : '' }, g ? ([['physical', g.damage], ['guardian', g.toughness]] as const).map(([glyph, v]) => h('b', { class: tone(v) }, icon(glyph), brief(v))) : h('b.none', usable ? 'angelegt' : 'andere Klasse'));
/** Noch leere Zellen und was in sie gehört */ const waiting = new WeakMap<Element, () => void>();
/** Füllt eine Zelle, die mit `later` entstand; sonst geschieht nichts */
export const fillCell = (e: Element): void => { const f = waiting.get(e); if (f) { waiting.delete(e); f(); } };
/** Gegenstandszelle mit Seltenheitsfarbe, Schmiedestufe und Marken. Kurzinfo bei Maus und Tastaturfokus. */
export function itemCell(ui: Ui, it: ItemInstance, o: CellOpts = {}): HTMLButtonElement {
  const c = ui.app.character, g = c && !o.equipped ? gauge(ui.app.profile, c, it) : null, verdict = g?.verdict ?? null, usable = !c || canEquip(c, it), label = [itemTitle(it), RARITY_NAME[it.rarity], SLOT_NAME[it.slot], o.equipped ? 'angelegt' : '', it.locked ? 'gesperrt' : '', it.isNew ? 'neu' : '', verdict === 'up' ? 'stärker als das, was du trägst' : verdict ? 'mit besonderer Wirkung' : '', o.gauged && g ? `Schaden ${percent(g.damage)}, Zähigkeit ${percent(g.toughness)}` : ''].filter(Boolean).join(', ');
  const cell = h<HTMLButtonElement>('button.cell.it', {
    type: 'button', style: rarityStyle(it), 'aria-label': label, 'data-fk': o.fk, onclick: o.onclick,
    class: ['q-' + it.rarity, o.gauged ? 'gauged' : '', o.selected ? 'sel' : '', o.equipped ? 'worn' : '', it.isNew ? 'new' : '', it.locked ? 'locked' : '', usable ? '' : 'off'].join(' '),
  }), fill = () => cell.append(...[ware(it), o.gauged ? traitMarks(it) : null, rarityMark(it.rarity), h('i.c-new'), h('i.c-lock', icon('lock')), it.setId ? h('i.c-set') : null, it.upgrade ? h('b.c-up', `+${it.upgrade}`) : null, verdict === 'up' ? h('i.c-better', icon('arrow')) : verdict ? h('i.c-better.odd', icon('eclipse')) : null, o.gauged ? strip(g, usable) : null].filter((x) => x !== null)); if (o.later) waiting.set(cell, fill); else fill();
  attachTip(ui, cell, () => itemTip(ui, it), !o.onclick); return cell;
}

/** Kopf: Zelle, Name, Art, Gegenstandslevel. */
export function itemHead(it: ItemInstance): HTMLElement {
  const d = describeItem(it);
  return h('div.item-head', { style: rarityStyle(it) }, h('span.cell.big.it', { class: 'q-' + it.rarity }, ware(it), rarityMark(it.rarity), it.upgrade ? h('b.c-up', `+${it.upgrade}`) : null),
    h('div.item-name', h('h3', itemTitle(it)), h('p', h('span.rar', d.rarityName), ` · ${itemKind(it)}`), h('p.dim', `Gegenstandslevel ${it.itemLevel}${d.className ? ' · ' + d.className.replace(/^(Der|Die) /, '') : ''}`)));
}

const lineValue = (l: ItemLine) => l.text.slice(0, l.text.length - affixDef(l.stat).label.length).trim();
const statLabel = (l: ItemLine) => h('span', affixDef(l.stat).label, l.idle ? h('em.idle-note', ' (nutzt du nicht)') : null);
const affixLine = (l: ItemLine, brief?: boolean) => h('li', { class: l.idle ? 'idle' : (l.quality ?? 0) >= 0.95 ? 'peak' : '' }, h('b', lineValue(l)), statLabel(l),
  l.quality === undefined ? null : h('i.roll', { style: `--q:${l.quality.toFixed(3)}`, title: `Möglich: ${l.range}` }, h('i')), l.range && !brief ? h('small', l.range) : null);

/** Siegel einer Prägung: Zeichen ihrer Art, darunter die Stufe */
const seal = (t: TraitLine) => h('i.seal', { title: `${groupOf(t.id)?.label ?? 'Prägung'}, Stufe ${t.tier}` }, icon(groupOf(t.id)?.icon ?? 'star'), h('b', t.tier));
/** Prägungen: eigener Abschnitt vor den Zahlen, jede mit Siegel und in der Farbe der Seltenheit. */
const traitList = (list: TraitLine[], brief?: boolean) => h('div.item-traits', h('h4', list.length > 1 ? 'Prägungen' : 'Prägung'), h('ul', list.map((t) => h('li', seal(t), h('div', h('b', t.name, h('em', groupOf(t.id)?.label ?? '')), h('span', nbsp(t.text)), brief ? null : h('small', nbsp(`Möglich: ${t.range}. Von mehreren Stücken höchstens ${t.cap}.`)))))));
/** Dieselben Prägungen nur mit Siegel und Namen, für das verkürzte Blatt auf dem Telefon. Ein Tipp nennt Art und Wirkung. */
export function traitChips(ui: Ui, it: ItemInstance): HTMLElement | null {
  const l = traitLines(it); if (!l.length) return null; const say = h('p.trait-say', { hidden: true, role: 'status' }); let open = '';
  const chips = l.map((t) => h('button.trait-chip', { type: 'button', 'aria-expanded': 'false', 'data-fk': 'trait-' + t.id, onclick: () => { ui.click(); open = open === t.id ? '' : t.id; chips.forEach((c, i) => c.setAttribute('aria-expanded', String(l[i]!.id === open))); say.hidden = !open; say.replaceChildren(h('b', groupOf(t.id)?.label ?? 'Prägung'), ' ', nbsp(t.text)); } }, seal(t), h('span', t.name)));
  return h('div.trait-brief', { style: rarityStyle(it) }, h('div.trait-chips', { role: 'group', 'aria-label': l.length > 1 ? 'Prägungen' : 'Prägung' }, chips), say);
}
/** Werte, legendäre Wirkung, Prägungen und Set. Mit `compare` folgt der Vergleich zum Getragenen. */
export function itemBody(ui: Ui, it: ItemInstance, o: BodyOpts = {}): HTMLElement {
  const c = ui.app.character, d = describeItem(it, c), s = d.set;
  return h('div.item-body', { style: rarityStyle(it) },
    d.usable ? null : h('p.item-warn', icon('warn'), `Nur für ${d.className?.replace(/^(Der|Die) /, '') ?? 'andere Klassen'}`),
    // Die besondere Wirkung ist der Grund, das Stück zu tragen: Sie steht vor allen Zahlen.
    d.legendary ? h('p.item-legend', icon('eclipse'), h('span', nbsp(d.legendary))) : null,
    d.traits.length ? traitList(d.traits, o.brief) : null,
    h('ul.item-lines.base', d.base.map((l) => h('li', { class: l.idle ? 'idle' : '' }, h('b', lineValue(l)), statLabel(l)))),
    d.affixes.length ? h('ul.item-lines', { class: o.brief ? 'brief' : '' }, d.affixes.map((l) => affixLine(l, o.brief))) : null,
    s ? h('div.item-set', h('h4', s.name, h('small', `${s.worn} von ${s.total}`)),
      o.brief ? null : h('ul.set-pieces', s.pieces.map((p) => h('li', { class: p.worn ? 'on' : '' }, p.name))),
      h('ul.set-bonus', s.bonuses.map((b) => h('li', { class: b.active ? 'on' : '' }, h('b', b.count), h('span', nbsp(b.text))))), o.brief ? null : h('p.set-lore', s.lore)) : null,
    o.compare ? itemCompare(ui, it, o) : null);
}

const percent = (v: number) => nbsp(`${Math.abs(v) < NIL ? '±0' : (v > 0 ? '+' : '−') + num1(Math.abs(v))} %`);
const shift = (label: string, v: number, glyph: string) => h('div.shift', { class: Math.abs(v) < NIL ? '' : v > 0 ? 'good' : 'bad' }, icon(glyph), h('span', h('b', `${Math.abs(v) < NIL ? '±0' : (v > 0 ? '+' : '−') + num1(Math.abs(v))} %`), h('small', label)));
/** Veränderung von Schaden und Zähigkeit in Prozent – die Kurzantwort auf „Lohnt es sich?“. */
export const compareVerdict = (cmp: ItemCompare): HTMLElement => h('div.verdict', shift('Schaden', cmp.damage, 'physical'), shift('Zähigkeit', cmp.toughness, 'guardian'));
/** Welche Prägungen kommen, gehen oder ihre Stärke ändern. Knapp: nur die Namen. */
function traitDiff(cmp: ItemCompare, brief?: boolean): HTMLElement {
  const amount = (id: string, v: number) => (v ? traitAmount(findTrait(id)!, v) : '–'), row = (t: ItemCompare['traits'][number]) => h('li', { class: t.to > t.from ? 'good' : 'bad' }, h('span', t.name), brief ? null : h('small', `${amount(t.id, t.from)}  →  ${amount(t.id, t.to)}`), h('b', `${t.to > t.from ? '+' : '−'}${amount(t.id, Math.abs(t.to - t.from))}`));
  return h('div.cmp-traits', h('p.cmp-cap.dim', 'Prägungen, zählen oben nicht mit'), h('ul.cmp-rows', cmp.traits.map(row)));
}
/** Gegenüberstellung mit dem getragenen Stück; null, wenn nicht tragbar oder bereits angelegt. */
export function itemCompare(ui: Ui, it: ItemInstance, o: BodyOpts = {}): HTMLElement | null {
  const c = ui.app.character, cmp = c && compareItem(ui.app.profile, c, it, o.slot); if (!cmp || cmp.current?.uid === it.uid) return null;
  const cur = cmp.current, all = cmp.rows.filter((r) => Math.abs(r.diff) > 1e-6), kept = o.brief && all.length > 7 ? all.slice(0, 6) : all, rows = kept.filter((r) => !BESIDE.has(r.stat)), beside = kept.filter((r) => BESIDE.has(r.stat)), lost = cur?.legendary && cur.legendary.id !== it.legendary?.id ? legendaryText(cur.legendary) : '';
  const row = (r: ItemCompare['rows'][number]): Child => h('li', { class: r.diff > 0 ? 'good' : 'bad' }, h('span', r.label), o.brief ? null : h('small', `${r.from ? formatValue(r.stat, r.from) : '–'}  →  ${r.to ? formatValue(r.stat, r.to) : '–'}`), h('b', `${r.diff > 0 ? '+' : '−'}${formatValue(r.stat, Math.abs(r.diff))}`));
  const side = (x: ItemInstance | null, cap: string) => h('div', { style: x ? rarityStyle(x) : '' }, h('span.cell.it', { class: x ? 'q-' + x.rarity : 'vacant' }, x ? ware(x) : engraved(cmp.slot)), h('span', h('small', cap), h('b', x ? itemTitle(x) : 'Leerer Platz')));
  return h('div.item-cmp', o.brief ? h('p.cmp-cap', cur ? h('span', 'Statt ', h('b', { style: rarityStyle(cur) }, itemTitle(cur))) : `Platz „${SLOT_NAME[cmp.slot]}“ ist noch frei`) : h('div.cmp-heads', side(cur, `${SLOT_NAME[cmp.slot]}, angelegt`), side(it, 'Ausgewählt')),
    o.table ? null : compareVerdict(cmp),
    kept.length ? null : h('p.dim', cmp.traits.length ? 'Gleiche Zahlenwerte.' : 'Gleiche Werte.'), rows.length ? h('ul.cmp-rows', rows.map(row)) : null,
    beside.length ? [h('p.cmp-cap.dim', 'Hilft zusätzlich, zählt oben nicht mit'), h('ul.cmp-rows', beside.map(row))] : null,
    o.table && Math.abs(cmp.guard.weapons - cmp.guard.magic) >= 0.1 ? h('p.dim.cmp-guard', `Zähigkeit gegen Waffen ${percent(cmp.guard.weapons)}, gegen Magie ${percent(cmp.guard.magic)}`) : null,
    all.length > kept.length ? h('p.dim', `und ${all.length - kept.length} weitere Werte`) : null,
    cmp.traits.length ? traitDiff(cmp, o.brief) : null,
    lost ? h('p.cmp-lost', h('b', 'Verloren geht: '), lost) : cmp.effectChange && !it.legendary ? h('p.cmp-lost', 'Ein Set-Bonus ändert sich.') : null);
}

/** Kurzinfo für schwebende Hinweise. */
export function itemTip(ui: Ui, it: ItemInstance): HTMLElement {
  const cmp = itemCompare(ui, it, { brief: true });
  return h('div.item-tip', { class: cmp ? 'two' : '' }, h('div', itemHead(it), itemBody(ui, it, { brief: true })), cmp);
}
/** Art in Worten: „Großschwert“, bei Rüstung mit Platz: „Helm, Gewand“. */
export const itemKind = (it: ItemInstance): string => { const k = describeItem(it).kind; return ['helm', 'chest', 'gloves', 'legs', 'boots'].includes(it.slot) ? `${SLOT_NAME[it.slot]}, ${k}` : k; };
