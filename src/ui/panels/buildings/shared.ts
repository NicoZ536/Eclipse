/** Gemeinsame Bausteine der Gebäudefenster: Vorräte, Preise, die Handlungsleiste und der Ausbau. */
import { RESOURCE_IDS, RESOURCE_NAME, type BuildingId, type ResourceId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { buildingInfo, canAfford, costText, exchangeable, resourceText, upgradeBuilding, type Cost } from '../../../meta/actions';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { nbsp, num, short } from '../../core/format';
import { attachTip } from '../../core/tip';
import { btn } from '../../core/widgets';
import { icon } from '../../icons/icon';
import { lackHint, lackText } from './lack';

// ---------------------------------------------------------------- Vorräte und Kosten
/** Vorräte, die der Spieler kennt: Grundstoffe, bereiste Regionen oder ein Bestand. */
export const knownResources = (p: ProfileSave): ResourceId[] => RESOURCE_IDS.filter((r) => ['gold', 'essence', 'shards'].includes(r) || p.resources[r] > 0 || exchangeable(p, r));
export const stockList = (p: ProfileSave) => h('ul.bl-stock', knownResources(p).map((r) => h('li', { class: 'res-' + r }, icon(r), h('span', RESOURCE_NAME[r]), h('b', num(p.resources[r])))));
/** Vorratsleiste: die Grundstoffe; Schweben oder Antippen nennt alle Namen und Mengen. */
export function purse(ui: Ui, only?: ResourceId[]): HTMLElement {
  const p = ui.app.profile, list = only ?? ((ui.phone ? ['gold', 'essence'] : ['gold', 'essence', 'shards']) as ResourceId[]);
  const el = h('button.bl-purse', { type: 'button', 'aria-label': `Vorräte: ${costText(p.resources)}` }, list.map((r) => h('span', { class: 'res-' + r }, icon(r), short(p.resources[r])))); attachTip(ui, el, () => stockList(p)); return el;
}
/** Preis in Worten: Zeichen, Menge, Name. Was nicht reicht, steht in Rot; wie viel fehlt und woher es kommt, sagt `lackText`. */
export function costLine(ui: Ui, cost: Cost | null): HTMLElement | null {
  if (!cost) return null; const p = ui.app.profile, ids = RESOURCE_IDS.filter((r) => cost[r]); if (!ids.length) return h('ul.bl-cost', h('li.free', 'Kostenlos'));
  return h('ul.bl-cost', { 'aria-label': 'Kosten: ' + costText(cost) }, ids.map((r) => { const [n, ...name] = resourceText(r, cost[r]!).split(' '); return h('li', { class: `res-${r}${p.resources[r] < cost[r]! ? ' lack' : ''}` }, icon(r), h('b', n), h('span', name.join(' '))); }));
}
/** Ertrag als Liste */
export const yields = (c: Cost): Child => h('ul.bl-yield', RESOURCE_IDS.filter((r) => c[r]).map((r) => h('li', { class: 'res-' + r }, icon(r), h('b', `+${num(c[r]!)}`), h('span', RESOURCE_NAME[r]))));
// ---------------------------------------------------------------- Handlungsleiste
export interface ActOpts { label: string; run(): void; cost?: Cost | null; /** Sperrgrund außer Kosten */ block?: string | null; /** Ausweg aus der Sperre: ersetzt den ruhenden Knopf */ way?: { label: string; run(): void } | null; icon?: string; fk?: string; danger?: boolean; note?: Child; /** bereits erledigt: Knopf ruht, Hinweis bleibt freundlich */ settled?: boolean }
/** Fehlt nur eine Ausbaustufe, führt der Knopf dorthin */
export const toWorks = (ui: Ui, why: string | null, view: () => { show(tab: string): void }): ActOpts['way'] => (why && /ab \S+ Stufe \d/.test(why) ? { label: 'Zum Ausbau', run: () => { ui.audio.ui('ui_tab'); view().show('works'); } } : null);
/** Fußzeile jeder Einzelansicht, überall gleich: links der Preis, rechts die eine Haupthandlung. Geht sie nicht, steht darüber, was fehlt und woher es kommt. */
export function actBar(ui: Ui, o: ActOpts): HTMLElement {
  const lack = o.block ? null : lackText(ui.app.profile, o.cost ?? null), why = o.block ?? lack, way = o.block ? o.way : null;
  return h('footer.bl-act', why ? h('p.bl-why', icon(o.block ? 'lock' : 'warn'), nbsp(why)) : null, h('div.bl-act-info', o.cost && !o.block ? costLine(ui, o.cost) : null, !why && o.note ? h('p.bl-note', o.note) : null),
    way ? btn(ui, way.label, way.run, { icon: 'hammerup', fk: 'way', sound: false }) : btn(ui, o.label, o.run, { tone: o.danger ? 'danger' : 'primary', icon: o.icon, disabled: !!why || o.settled, fk: o.fk ?? 'act', sound: false }));
}
export const pips = (n: number, max: number, cls = '') => h('span.bl-pips', { class: cls, 'aria-label': `${n} von ${max}` }, Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' })));

// ---------------------------------------------------------------- Ausbau
/** Lässt sich das Gebäude gerade ausbauen? */
export const canBuild = (p: ProfileSave, id: BuildingId): boolean => { const c = buildingInfo(p, id).cost; return !!c && canAfford(p, c); };
/** Ausbau: jetzige und nächste Wirkung untereinander, jeder Baustoff mit Vorrat, unten die Handlung. */
export function works(ui: Ui, id: BuildingId): Child {
  const p = ui.app.profile, b = buildingInfo(p, id), cost = b.cost, points = (t: string) => h('ul', t.replace(/\.$/, '').split(', ').map((x) => h('li', nbsp(x[0]!.toUpperCase() + x.slice(1)))));
  return [h('div.bl-works.scroll', { 'data-keep': 'works' }, h('div.bl-level', pips(b.level, b.max, 'big'), h('span', b.level ? `Stufe ${b.level} von ${b.max}` : 'Noch nicht ausgebaut')),
    h('div.bl-steps', { class: b.next ? '' : 'single' }, h('div', h('h4', 'Jetzt'), points(b.current)), b.next ? h('div.then', h('h4', `Danach, mit Stufe ${b.level + 1}`), points(b.next)) : null),
    cost ? h('div.bl-need', h('h4', 'Das brauchst du'), h('ul', RESOURCE_IDS.filter((r) => cost[r]).map((r) => { const ok = p.resources[r] >= cost[r]!; return h('li', { class: `res-${r}${ok ? ' ok' : ' lack'}` }, icon(r), h('span', RESOURCE_NAME[r]), h('b', `${num(Math.min(p.resources[r], cost[r]!))} von ${num(cost[r]!)}`), ok ? icon('check') : h('i')); }))) : null),
    cost ? actBar(ui, { label: 'Ausbauen', icon: 'hammerup', fk: 'build', block: lackHint(p, cost), note: 'Du hast alles, was du brauchst. Der Ausbau bleibt für immer.', run: () => ui.act(upgradeBuilding(id), undefined, 'build_up') }) : h('footer.bl-act', h('p.bl-note', icon('check'), 'Dieses Gebäude ist fertig ausgebaut.'))];
}
