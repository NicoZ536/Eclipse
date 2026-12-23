/** Gemeinsame Bausteine der Gebäudefenster: Rahmen mit Hüter und Ausbau, Kosten, Vorräte, Liste mit Einzelheiten. */
import { RESOURCE_IDS, RESOURCE_NAME, type BuildingId, type ResourceId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { buildingInfo, canAfford, costText, exchangeable, missing, upgradeBuilding, type Cost } from '../../../meta/actions';
import type { Ui, View } from '../../core/ctx';
import { h, redraw, type Child } from '../../core/dom';
import { nbsp, num, short } from '../../core/format';
import { attachTip } from '../../core/tip';
import { btn, frame, tabs } from '../../core/widgets';
import { icon } from '../../icons/icon';
import { cameo, KEEPER, welcome } from './keepers';
import { fitStep } from './goods';

// ---------------------------------------------------------------- Vorräte und Kosten
/** Vorräte, die der Spieler kennt: Grundstoffe, bereiste Regionen oder ein Bestand. */
export const knownResources = (p: ProfileSave): ResourceId[] => RESOURCE_IDS.filter((r) => ['gold', 'essence', 'shards'].includes(r) || p.resources[r] > 0 || exchangeable(p, r));
export const stockList = (p: ProfileSave) => h('ul.bl-stock', knownResources(p).map((r) => h('li', { class: 'res-' + r }, icon(r), h('span', RESOURCE_NAME[r]), h('b', num(p.resources[r])))));
/** Vorratsleiste: die Grundstoffe; Schweben oder Antippen nennt alle Namen und Mengen. */
export function purse(ui: Ui, only?: ResourceId[]): HTMLElement {
  const p = ui.app.profile, list = only ?? ((ui.phone ? ['gold', 'essence'] : ['gold', 'essence', 'shards']) as ResourceId[]);
  const el = h('button.bl-purse', { type: 'button', 'aria-label': `Vorräte: ${costText(p.resources)}` }, list.map((r) => h('span', { class: 'res-' + r }, icon(r), short(p.resources[r])))); attachTip(ui, el, () => stockList(p)); return el;
}
/** Kosten mit Bestand; Fehlendes in Rot. */
export function costLine(ui: Ui, cost: Cost | null): HTMLElement | null {
  if (!cost) return null; const p = ui.app.profile, ids = RESOURCE_IDS.filter((r) => cost[r]); if (!ids.length) return h('ul.bl-cost', h('li.free', 'Kostenlos'));
  const el = h('ul.bl-cost', { 'aria-label': 'Kosten: ' + costText(cost) }, ids.map((r) => h('li', { class: `res-${r}${p.resources[r] < cost[r]! ? ' lack' : ''}` }, icon(r), h('b', num(cost[r]!)), h('small', `/ ${short(p.resources[r])}`))));
  attachTip(ui, el, () => h('div.bl-costtip', h('small.dim', 'Benötigt, dahinter dein Vorrat'), h('ul.bl-stock', ids.map((r) => h('li', { class: `res-${r}` }, icon(r), h('span', RESOURCE_NAME[r]), h('b', `${num(cost[r]!)} / ${num(p.resources[r])}`)))))); return el;
}
/** Ertrag als Liste */
export const yields = (c: Cost): Child => h('ul.bl-yield', RESOURCE_IDS.filter((r) => c[r]).map((r) => h('li', { class: 'res-' + r }, icon(r), h('b', `+${num(c[r]!)}`), h('span', RESOURCE_NAME[r]))));
/** Hinweis, was zum Bezahlen fehlt */
export const lackText = (p: ProfileSave, cost: Cost | null): string | null => (cost && !canAfford(p, cost) ? `Es fehlt: ${costText(missing(p, cost))}` : null);

// ---------------------------------------------------------------- Handlungsleiste
export interface ActOpts { label: string; run(): void; cost?: Cost | null; /** Sperrgrund außer Kosten */ block?: string | null; icon?: string; fk?: string; danger?: boolean; note?: Child; /** bereits erledigt: Knopf ruht, Hinweis bleibt freundlich */ settled?: boolean }
/** Fußzeile einer Einzelansicht: Kosten, Sperrgrund und Hauptknopf. */
export function actBar(ui: Ui, o: ActOpts): HTMLElement {
  const lack = lackText(ui.app.profile, o.cost ?? null), why = o.block ?? lack;
  return h('footer.bl-act', h('div.bl-act-info', o.cost && !o.block ? costLine(ui, o.cost) : null, why ? h('p.bl-why', icon(o.block ? 'lock' : 'warn'), nbsp(why)) : o.note ? h('p.bl-note', o.note) : null), btn(ui, o.label, o.run, { tone: o.danger ? 'danger' : 'primary', icon: o.icon, disabled: !!why || o.settled, fk: o.fk ?? 'act', sound: false }));
}
/** Zweigeteilt: Auswahl links (hochkant oben), Einzelheiten rechts (unten). */
export const split = (list: Child, detail: Child, cls = '') => h('div.bl-split', { class: cls }, h('div.bl-list', list), h('div.bl-detail', detail));
export const detail = (key: string, body: Child, foot?: Child): Child => [h('div.bl-page.scroll', { 'data-keep': key }, body), foot];
/** Leere Einzelansicht mit der Stimme des Hüters */
export const hush = (id: BuildingId, text: string, sub?: string) => h('div.bl-hush', h('span.bl-cameo', { html: cameo(id) }), h('p', `„${text}“`), sub ? h('small', sub) : null);
export const pips = (n: number, max: number, cls = '') => h('span.bl-pips', { class: cls, 'aria-label': `${n} von ${max}` }, Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' })));

// ---------------------------------------------------------------- Fenster
export interface BuildingTab { id: string; label: string; /** Kurzform für das Telefon */ short?: string; icon: string; badge?(): number; draw(): Child }
export interface BuildingView extends View { redraw(): void; show(tab: string): void; readonly tab: string }
/** Ausbau: Stufe, jetzige und nächste Wirkung, Kosten. */
export function works(ui: Ui, id: BuildingId): Child {
  const b = buildingInfo(ui.app.profile, id), cost = b.cost, lack = lackText(ui.app.profile, cost);
  return h('div.bl-works', h('div.bl-level', pips(b.level, b.max, 'big'), h('span', b.level ? `Stufe ${b.level} von ${b.max}` : 'Noch verfallen')),
    h('dl.bl-steps.scroll', { 'data-keep': 'steps' }, h('dt', 'Jetzt'), h('dd', b.current), b.next ? [h('dt.next', `Stufe ${b.level + 1}`), h('dd.next', b.next)] : [h('dt.next', 'Fertig'), h('dd.next', 'Dieses Gebäude ist voll ausgebaut.')]),
    b.next ? h('div.bl-build', costLine(ui, cost), btn(ui, 'Ausbauen', () => ui.act(upgradeBuilding(id), undefined, 'build_up'), { icon: 'hammerup', tone: ui.phone && !lack ? 'primary' : undefined, disabled: !!lack, fk: 'build', sound: false })) : null);
}
/**
 * Baut ein Gebäudefenster. Am Rechner steht der Hüter mit Ausbau als Spalte daneben,
 * auf dem Telefon wird daraus ein eigener Reiter. `keeper: 'none'` überlässt die Platzierung der Ansicht.
 */
export function buildingView(ui: Ui, id: BuildingId, list: BuildingTab[], o: { start?: string; keeper?: 'side' | 'none'; cls?: string } = {}): BuildingView {
  const k = KEEPER[id], said = welcome(ui, id); let tab = list.some((t) => t.id === o.start) || o.start === 'works' ? o.start! : list[0]!.id;
  const head = h('div.bl-tabs'), tools = h('div.bl-tools'), side = h('aside.bl-keeper'), main = h('div.bl-main');
  const el = frame(ui, { title: buildingInfo(ui.app.profile, id).name, icon: id, cls: `building b-${id} ${o.cls ?? ''}`, tabs: head, tools }, [side, main]);
  const portrait = () => h('div.bl-who', h('span.bl-cameo', { html: cameo(id) }), h('div', h('h3', k.name), h('small', k.role), h('p', `„${said}“`)));
  const ready = () => { const c = buildingInfo(ui.app.profile, id).cost; return c && canAfford(ui.app.profile, c) ? 1 : 0; };
  const draw = () => {
    const mobile = ui.phone, all = mobile ? [...list, { id: 'works', label: 'Ausbau', icon: 'hammerup', badge: undefined, short: undefined, draw: () => h('div.bl-worktab.scroll', { 'data-keep': 'works' }, portrait(), works(ui, id), stockList(ui.app.profile)) }] : list;
    const cur = all.find((t) => t.id === tab) ?? all[0]!; tab = cur.id; side.hidden = mobile || o.keeper === 'none'; el.classList.toggle('solo', all.length < 2);
    redraw(head, [all.length > 1 ? tabs(ui, all.map((t) => ({ id: t.id, label: mobile && t.short ? t.short : t.label, icon: t.icon, badge: t.badge?.() })), tab, show) : null]);
    if (mobile) head.querySelector('[data-fk="tab-works"]')?.classList.toggle('ready', !!ready());
    redraw(tools, [purse(ui)]); if (!side.hidden) redraw(side, [portrait(), works(ui, id)]); redraw(main, [cur.draw()]); fit();
  };
  /** Alle Reiter müssen ohne Wischen zu sehen sein: Bei Platzmangel weichen erst die Zeichen, dann Titel, Vorrat und Beschriftungen (`bl-fit1`–`4`). Gemessen statt aus der Fensterbreite geraten, denn Kerbe und Anzeigegröße zählen mit. */
  const fit = () => {
    const nav = head.querySelector<HTMLElement>('.tabs'), set = (n: number) => { for (let i = 1; i <= 4; i++) el.classList.toggle('bl-fit' + i, i <= n); }; if (!nav || !nav.isConnected || (ui.phone && ui.portrait)) return set(0); // hochkant liegen die Reiter als Leiste unten und teilen sich die Breite
    fitStep(4, (n) => { set(n); return nav.scrollWidth <= nav.clientWidth + 1; }); const on = nav.querySelector<HTMLElement>('[aria-selected="true"]'); if (on && nav.scrollWidth > nav.clientWidth + 1) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  const watch = new ResizeObserver(fit); watch.observe(el);
  /** Vorausgewähltes sichtbar machen */
  const reveal = () => main.querySelector('.bl-list [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  const show = (t: string) => { tab = t; draw(); reveal(); };
  // Der erste Aufbau folgt nach der Rückgabe, damit Reiter auf die Ansicht zugreifen können.
  const view: BuildingView = { el, redraw: draw, update: draw, dispose: () => watch.disconnect(), show, get tab() { return tab; } }; queueMicrotask(draw); requestAnimationFrame(reveal); return view;
}
/** Hüter und Ausbau als waagerechter Streifen (Portal) */
export const keeperStrip = (ui: Ui, id: BuildingId, said: string) => { const k = KEEPER[id]; return h('div.bl-strip', h('span.bl-cameo', { html: cameo(id) }), h('div.bl-say', h('h3', k.name, h('small', k.role)), h('p', `„${said}“`)), works(ui, id)); };
