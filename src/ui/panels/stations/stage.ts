/**
 * Bühne der Stationen, gebaut wie das Gepäck: Bild und Person, eine durchgehende Liste, ein Blatt zum Gewählten mit fester Handlungsleiste.
 * Am Rechner stehen die drei nebeneinander, quer teilen sich Bild und Blatt die linke Hälfte, hochkant schiebt sich das Blatt von unten unter die Liste.
 */
import { unfoldBy } from './unfold';
import type { BuildingId } from '../../../contracts/ids';
import { buildingInfo, canAfford } from '../../../meta/actions';
import type { Ui, View } from '../../core/ctx';
import { h, redraw, setClass, type Child } from '../../core/dom';
import { nbsp } from '../../core/format';
import { frame, iconBtn, tabs } from '../../core/widgets';
import { icon } from '../../icons/icon';
import { KEEPER, welcome } from '../buildings/keepers';
import { purse, stockList, works } from '../buildings/shared';
import { portrait } from './portrait';

export interface Sheet {
  /** hält den Rollstand auseinander */ key: string; head: Child; /** das Wichtigste, immer zu sehen */ brief?: Child; /** Einzelheiten; hochkant erst auf Wunsch */ more?: Child; foot?: Child;
  /** steht immer da und lässt sich nicht schließen (Waage) */ fixed?: boolean; /** nächstes oder voriges Stück der Liste */ step?(by: 1 | -1): void;
}
export interface StageTab {
  id: string; label: string; /** Kurzform für das Telefon */ short?: string; icon: string; badge?(): number;
  /** Liste; `foot` steht fest darunter */ draw(): { list: Child; foot?: Child; /** Klasse am Fenster, solange der Reiter offen ist */ cls?: string; /** eigenes Bild statt der Person */ scene?: Child };
  /** Blatt zur Auswahl, null = nichts gewählt */ sheet?(pick: string | null): Sheet | null; /** rechte Spalte am Rechner ohne Auswahl */ idle?(): Child;
  /** Vorauswahl am Rechner: So steht dort nie eine leere Spalte */ first?(): string | null; /** gilt die Vorauswahl auch auf dem Telefon? Das Blatt gehört dann zum Fenster: Zurück verlässt die Station */ eager?: boolean;
}
/** Station ohne Ausbau (Jagdbrett, Hafen): Titel, Person und Vorrat stehen nicht bei den Gebäuden, sondern hier */
export interface Host { id: string; title: string; icon: string; name: string; role: string; said: string; /** Kennung des Bildnisses */ face: string; purse(): Child }
export interface StageView extends View { redraw(): void; show(tab: string): void; /** wählen, ohne die Liste neu zu bauen */ pick(id: string | null): void; readonly picked: string | null; readonly tab: string }

/** Erst füllen, was zu sehen ist oder gleich ins Bild rollt */
export function whenSeen(box: HTMLElement, els: readonly HTMLElement[], fill: (e: HTMLElement) => void, near = 320): () => void {
  if (typeof IntersectionObserver !== 'function') { els.forEach(fill); return () => {}; }
  const io = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { io.unobserve(x.target); fill(x.target as HTMLElement); } }, { root: box, rootMargin: `${near}px 0px` }); els.forEach((e) => io.observe(e)); return () => io.disconnect();
}
/** Kopf eines Blatts: Bild, Name, Zeile darunter */
export const sheetHead = (art: Child, title: string, sub?: Child, more?: Child): Child => h('div.st-title', art, h('div', h('h3', title), sub ? h('p', sub) : null, more));
/** Zeile einer Liste: Zeichen, Name, ein Satz, rechts ein Vermerk */
export const listRow = (ui: Ui, o: { id: string; icon: string; title: string; sub: string; cls?: string; mark?: Child; pick(id: string): void }): HTMLElement =>
  h('button.st-entry', { type: 'button', 'aria-pressed': 'false', 'data-pick': o.id, 'data-fk': o.id, class: o.cls ?? '', onclick: () => { ui.click(); o.pick(o.id); } }, h('span.rune', icon(o.icon)), h('span.st-words', h('b', o.title), h('small', nbsp(o.sub))), o.mark ?? null);
/** Jetzt und danach nebeneinander: die Antwort auf „Was bringt es?“ */
export const beforeAfter = (now: Child, then: Child | null, caps: [string, string] = ['Jetzt', 'Danach']): Child => h('div.st-change', { class: then ? '' : 'single' }, h('div', h('small', caps[0]), h('p', now)), then ? h('div.then', h('small', caps[1]), h('p', then)) : null);

export function stationView(ui: Ui, place: BuildingId | Host, list: StageTab[], o: { start?: string; /** Bild hinter der Person */ back(): Child; /** davor: Tresen, Pult */ front?(): Child; dispose?(): void }): StageView {
  const id = typeof place === 'string' ? place : null, host: Host = typeof place === 'string' ? { id: place, title: buildingInfo(ui.app.profile, place).name, icon: place, ...KEEPER[place], said: welcome(ui, place), face: 'npc_' + KEEPER[place].npc, purse: () => purse(ui) } : place;
  const head = h('div.st-tabs'), tools = h('div.st-tools'), scene = h('section.st-scene'), main = h('section.st-main'), sheetHost = h('aside.st-sheet', { 'aria-live': 'polite' });
  let tab = list.some((t) => t.id === o.start) || o.start === 'works' ? o.start! : list[0]!.id, full = false; const picks = new Map<string, string | null>();
  const el = frame(ui, { title: host.title, icon: host.icon, cls: `station st-${host.id}`, /* ohne Reiter steht hochkant „Schließen“ mittig in der Leiste */ tabs: id || list.length > 1 ? head : undefined, tools }, [scene, main, sheetHost]);
  const upright = () => ui.phone && ui.portrait, cur = () => list.find((t) => t.id === tab), chosen = (): string | null => picks.get(tab) ?? (ui.phone && (picks.has(tab) || !cur()?.eager) ? null : cur()?.first?.() ?? null);
  const picture = () => h('div.st-picture', o.back(), portrait(host.face, 'st-who'), o.front?.()), speech = () => h('div.st-say', h('h3', host.name, h('small', host.role)), h('p', nbsp(`„${host.said}“`)));
  const affordable = () => { if (!id) return false; const c = buildingInfo(ui.app.profile, id).cost; return !!c && canAfford(ui.app.profile, c); };

  /** Griff des Blatts, hochkant: ziehen oder tippen zeigt alles */
  const bar = (s: Sheet): Child => {
    if (!upright() || (!s.more && !s.step)) return null; let y = 0, swiped = false; const turn = () => { full = !full; drawSheet(); };
    const grip = h('button.sheet-grip', { type: 'button', 'aria-expanded': String(full), 'data-fk': 'grip', onclick: () => { if (swiped) { swiped = false; return; } ui.click(); turn(); } }, h('i'), h('span', full ? 'Weniger zeigen' : 'Alles zeigen'));
    grip.addEventListener('pointerdown', (e) => { y = e.clientY; swiped = false; }); grip.addEventListener('pointerup', (e) => { const dy = e.clientY - y; if (Math.abs(dy) < 24) return; swiped = true; if (dy < 0 !== full) turn(); else if (dy > 0) pick(null); });
    const page = (by: 1 | -1) => (s.step ? iconBtn(ui, 'arrow', by < 0 ? 'Voriges' : 'Nächstes', () => s.step!(by), by < 0 ? 'prev' : 'next') : h('i')); return h('div.sheet-bar', page(-1), s.more ? grip : h('i'), page(1));
  };
  const drawSheet = () => {
    const t = cur(), p = chosen(), s = t?.sheet?.(p) ?? null, idle = !s && !ui.phone ? t?.idle?.() : null; setClass(el, 'st-open', !!s && !s.fixed); setClass(el, 'st-fixed', !!s?.fixed); setClass(el, 'st-full', !!s && full && upright()); setClass(el, 'st-wide', !!t && !t.sheet && !t.idle);
    const brief = upright() && !!s?.more && !full;
    redraw(sheetHost, s ? [bar(s), h('header.st-head', s.head, s.fixed ? null : iconBtn(ui, 'close', 'Auswahl schließen', () => pick(null), 'st-close')), h('div.st-read.scroll', { 'data-keep': 'read-' + s.key }, s.brief, brief ? null : s.more), s.foot] : [idle]);
    main.querySelectorAll<HTMLElement>('[data-pick]').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.pick === p)));
  };
  /** Der aufgeschlagene Auftrag soll ganz dastehen. Gerollt wird nur im Blatt, `scrollIntoView` verschöbe auf dem iPhone auch die Seite. */
  const unfold = () => {
    const read = sheetHost.querySelector<HTMLElement>('.st-read'), on = read?.querySelector<HTMLElement>('.rm-quest[aria-checked="true"]'); if (!read || !on) return;
    read.scrollTop += unfoldBy(read.getBoundingClientRect(), on.getBoundingClientRect(), !!on.nextElementSibling);
  };
  const reveal = () => main.querySelector<HTMLElement>('[data-pick][aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  const pick = (v: string | null) => { if (v === null) full = false; picks.set(tab, v); drawSheet(); requestAnimationFrame(() => { reveal(); unfold(); }); };
  const worksTab = (): Child => id && h('div.st-works.scroll', { 'data-keep': 'works' }, works(ui, id), h('div.st-stock', h('h4', 'Deine Vorräte'), stockList(ui.app.profile)));
  const draw = () => {
    const all = [...list.map((t) => ({ id: t.id, label: ui.phone && t.short ? t.short : t.label, icon: t.icon, badge: t.badge?.() })), ...(ui.phone && id ? [{ id: 'works', label: 'Ausbau', icon: 'hammerup', badge: undefined }] : [])]; if (!all.some((t) => t.id === tab)) tab = all[0]!.id;
    redraw(head, [all.length > 1 ? tabs(ui, all, tab, show) : null]); head.querySelector('[data-fk="tab-works"]')?.classList.toggle('ready', affordable()); redraw(tools, [host.purse()]);
    const t = cur(), d = t?.draw(); el.dataset.tab = tab; el.className = el.className.replace(/ at-\S+/g, '') + (d?.cls ? ` at-${d.cls}` : '');
    redraw(scene, d?.scene ? [d.scene] : [picture(), speech(), ui.phone || !id ? null : works(ui, id)]); redraw(main, d ? [d.list, d.foot] : [worksTab()]); drawSheet(); if (t?.eager) requestAnimationFrame(reveal);
  };
  const show = (v: string) => { tab = v; full = false; draw(); };
  /** Der erste Aufbau folgt nach der Rückgabe, damit Reiter auf die Ansicht zugreifen können. */
  const view: StageView = { el, redraw: draw, update: draw, show, pick, dispose: () => o.dispose?.(), back: () => { if (!ui.phone || cur()?.eager || !el.classList.contains('st-open')) return false; pick(null); return true; }, get tab() { return tab; }, get picked() { return chosen(); } };
  queueMicrotask(draw); return view;
}
