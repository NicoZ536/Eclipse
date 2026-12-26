/**
 * Bühne der Stationen, gebaut wie das Gepäck: Bild und Person, eine durchgehende Liste, ein Blatt zum Gewählten mit fester Handlungsleiste.
 * Davor liegt die Startseite: ein Satz, wofür das Haus da ist, und wenige große Karten mit dem, was man hier tun kann (docs/MENUES.md, „Ein Muster für alle Häuser“).
 * Am Rechner stehen die drei nebeneinander, quer teilen sich Bild und Blatt die linke Hälfte, hochkant schiebt sich das Blatt von unten unter die Liste.
 */
import { unfoldBy } from './unfold';
import type { BuildingId } from '../../../contracts/ids';
import { buildingInfo } from '../../../meta/actions';
import { canBuild } from '../../../meta/hub';
import type { Ui, View } from '../../core/ctx';
import { h, redraw, setClass, type Child } from '../../core/dom';
import { initialFocus } from '../../core/focusnav';
import { nbsp } from '../../core/format';
import { frame, iconBtn, tabs } from '../../core/widgets';
import { icon } from '../../icons/icon';
import { KEEPER, welcome } from '../buildings/keepers';
import { lackShort } from '../buildings/lack';
import { purse, works } from '../buildings/shared';
import { markTip, tipSeen, type TipId } from '../settings/keep';
import { arrange, type Choice } from './home';
import { portrait } from './portrait';

export interface Sheet {
  /** hält den Rollstand auseinander */ key: string; head: Child; /** das Wichtigste, immer zu sehen */ brief?: Child; /** Einzelheiten; hochkant erst auf Wunsch */ more?: Child; foot?: Child;
  /** steht immer da und lässt sich nicht schließen (Waage) */ fixed?: boolean; /** nächstes oder voriges Stück der Liste */ step?(by: 1 | -1): void;
}
export interface StageTab {
  choice?(): Choice; /** richtet beim Weg über eine lohnende Karte das Naheliegende ein; ohne ihn gilt `first` */ take?(): void; /** Hinweis beim allerersten Öffnen, danach nie wieder */ hint?: string;
  id: string; label: string; /** Kurzform für das Telefon */ short?: string; icon: string; badge?(): number;
  /** Liste; `foot` steht fest darunter */ draw(): { list: Child; foot?: Child; /** Klasse am Fenster, solange der Reiter offen ist */ cls?: string; /** eigenes Bild statt der Person */ scene?: Child };
  /** Blatt zur Auswahl, null = nichts gewählt */ sheet?(pick: string | null): Sheet | null; /** rechte Spalte am Rechner ohne Auswahl */ idle?(): Child;
  /** Vorauswahl am Rechner: So steht dort nie eine leere Spalte */ first?(): string | null; /** gilt die Vorauswahl auch auf dem Telefon? Das Blatt gehört dann zum Fenster: Zurück verlässt die Station */ eager?: boolean;
}
/** Station ohne Ausbau (Jagdbrett, Hafen): Titel, Person und Vorrat stehen nicht bei den Gebäuden, sondern hier */
export interface Host { id: string; title: string; icon: string; name: string; role: string; said: string; /** Kennung des Bildnisses */ face: string; purse(): Child }
export interface StageView extends View { redraw(): void; show(tab: string): void; /** wählen, ohne die Liste neu zu bauen */ pick(id: string | null): void; readonly picked: string | null; readonly tab: string }

const HOME = 'home', WORKS = 'works';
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

export function stationView(ui: Ui, place: BuildingId | Host, list: StageTab[], o: { start?: string; /** Bild hinter der Person */ back(): Child; /** davor: Tresen, Pult */ front?(): Child; dispose?(): void; /** Wofür das Haus da ist, ein Satz in Alltagssprache; ohne ihn gibt es keine Startseite, sondern Reiter */ purpose?: string; /** eigenes Bild statt der Person, auch auf der Startseite */ scene?(): Child }): StageView {
  const id = typeof place === 'string' ? place : null, host: Host = typeof place === 'string' ? { id: place, title: buildingInfo(ui.app.profile, place).name, icon: place, ...KEEPER[place], said: welcome(ui, place), face: 'npc_' + KEEPER[place].npc, purse: () => purse(ui) } : place;
  const head = h('div.st-tabs'), tools = h('div.st-tools'), scene = h('section.st-scene'), main = h('section.st-main'), sheetHost = h('aside.st-sheet', { 'aria-live': 'polite' });
  let tab = list.some((t) => t.id === o.start) || o.start === WORKS ? o.start! : o.purpose ? HOME : list[0]!.id, full = false; const tips = new Set<TipId>(); const picks = new Map<string, string | null>();
  const el = frame(ui, { title: host.title, icon: host.icon, cls: `station st-${host.id}`, /* ohne Reiter steht hochkant „Schließen“ mittig in der Leiste */ tabs: o.purpose || id || list.length > 1 ? head : undefined, tools }, [scene, main, sheetHost]);
  const upright = () => ui.phone && ui.portrait, cur = () => list.find((t) => t.id === tab), chosen = (): string | null => picks.get(tab) ?? (ui.phone && (picks.has(tab) || !cur()?.eager) ? null : cur()?.first?.() ?? null);
  const picture = () => h('div.st-picture', o.back(), portrait(host.face, 'st-who'), o.front?.()), speech = () => h('div.st-say', h('h3', host.name, h('small', host.role)), h('p', nbsp(`„${host.said}“`)));
  /** Hinweis zum ersten Besuch; er bleibt stehen, solange das Fenster offen ist. Der zur Startseite gilt für alle Häuser und kommt nur einmal. */
  const tip = (key: string, text: string | undefined): Child => { const t: TipId = key === HOME ? 'tip_at_home' : `tip_at_${host.id}_${key}`; if (!text || ui.app.settings.hints === false || (!tips.has(t) && tipSeen(ui.app, t))) return null; tips.add(t); return h('p.st-tip', { role: 'note' }, icon('eye'), nbsp(text)); };

  // ---- Startseite
  const build = (): (Choice & { id: string; icon: string }) | null => { if (!id) return null; const b = buildingInfo(ui.app.profile, id), ok = canBuild(ui.app.profile, id); return b.next ? { id: WORKS, icon: 'hammerup', label: `${host.title} ausbauen`, text: b.next, good: ok, note: ok ? 'Du hast alles dafür.' : lackShort(ui.app.profile, b.cost) } : null; };
  const home = (): Child => {
    const all = [...list.flatMap((t) => (t.choice ? [{ id: t.id, icon: t.icon, ...t.choice() }] : [])), build()].filter((c) => !!c), { big, small, shut, best } = arrange(all), first = best ?? big[0];
    const card = (c: (typeof all)[number]) => h('button.st-choice', { type: 'button', class: [c.minor ? 'minor' : '', c === best ? 'best' : '', c.note ? 'noted' : ''].join(' '), 'data-fk': 'tab-' + c.id, 'data-autofocus': c === first, onclick: () => { ui.audio.ui('ui_tab'); show(c.id, !!c.good); } },
      h('span.rune', icon(c.icon)), h('span.st-words', h('b', c.label), h('small', nbsp(c.text)), c.note ? h('i', { class: c === best ? 'good' : '' }, nbsp(c.note)) : null), c === best ? h('em', 'Lohnt sich gerade') : h('span.go', icon('next')));
    return h('div.st-home.scroll', { 'data-keep': HOME }, h('p.st-purpose', nbsp(o.purpose!)), tip(HOME, best ? 'Golden umrandet ist, was sich für dich gerade lohnt. Tippe darauf.' : 'Tippe auf das, was du tun willst.'), h('div.st-choices', big.map(card)), small.length ? h('div.st-minors', small.map(card)) : null,
      shut.length ? h('p.st-later', icon('lock'), h('span', 'Kommt später dazu: ', shut.map((c, i) => [i ? ', ' : '', h('b', c.label), ` (${c.shut})`]), '.')) : null);
  };
  /** Griff des Blatts, hochkant: ziehen oder tippen zeigt alles */
  const bar = (s: Sheet): Child => {
    if (!upright() || (!s.more && !s.step)) return null; let y = 0, swiped = false; const turn = () => { full = !full; drawSheet(); };
    const grip = h('button.sheet-grip', { type: 'button', 'aria-expanded': String(full), 'data-fk': 'grip', onclick: () => { if (swiped) { swiped = false; return; } ui.click(); turn(); } }, h('i'), h('span', full ? 'Weniger' : 'Mehr dazu'));
    grip.addEventListener('pointerdown', (e) => { y = e.clientY; swiped = false; }); grip.addEventListener('pointerup', (e) => { const dy = e.clientY - y; if (Math.abs(dy) < 24) return; swiped = true; if (dy < 0 !== full) turn(); else if (dy > 0) pick(null); });
    const page = (by: 1 | -1) => (s.step ? iconBtn(ui, 'arrow', by < 0 ? 'Voriges' : 'Nächstes', () => s.step!(by), by < 0 ? 'prev' : 'next') : h('i')); return h('div.sheet-bar', page(-1), s.more ? grip : h('i'), page(1));
  };
  const drawSheet = () => {
    const t = cur(), p = chosen(), s = t?.sheet?.(p) ?? null, idle = !s && !ui.phone ? t?.idle?.() : null; setClass(el, 'st-open', !!s && !s.fixed); setClass(el, 'st-fixed', !!s?.fixed); setClass(el, 'st-full', !!s && full && upright()); setClass(el, 'st-wide', !!t && !t.sheet && !t.idle);
    const brief = upright() && !!s?.more && !full;
    redraw(sheetHost, s ? [bar(s), h('header.st-head', s.head, s.fixed || o.purpose ? null : iconBtn(ui, 'close', 'Auswahl schließen', () => pick(null), 'st-close')), h('div.st-read.scroll', { 'data-keep': 'read-' + s.key }, s.brief, brief ? null : s.more), s.foot] : [idle]);
    main.querySelectorAll<HTMLElement>('[data-pick]').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.pick === p)));
  };
  /** Der aufgeschlagene Auftrag soll ganz dastehen. Gerollt wird nur im Blatt, `scrollIntoView` verschöbe auf dem iPhone auch die Seite. */
  const unfold = () => {
    const read = sheetHost.querySelector<HTMLElement>('.st-read'), on = read?.querySelector<HTMLElement>('.rm-quest[aria-checked="true"]'); if (!read || !on) return;
    read.scrollTop += unfoldBy(read.getBoundingClientRect(), on.getBoundingClientRect(), !!on.nextElementSibling);
  };
  const reveal = () => main.querySelector<HTMLElement>('[data-pick][aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  const pick = (v: string | null) => { if (v === null) full = false; picks.set(tab, v); drawSheet(); requestAnimationFrame(() => { reveal(); unfold(); }); };
  const draw = () => {
    const all = o.purpose ? [] : [...list.map((t) => ({ id: t.id, label: ui.phone && t.short ? t.short : t.label, icon: t.icon, badge: t.badge?.() })), ...(id ? [{ id: WORKS, label: 'Ausbauen', icon: 'hammerup', badge: undefined }] : [])]; if (tab !== HOME && tab !== WORKS && !cur()) tab = o.purpose ? HOME : list[0]!.id;
    const start = tab === HOME, t = cur(), d = t?.draw(); setClass(el, 'tabbed', !start && (!!o.purpose || all.length > 1)); el.querySelector('.window-title h2')!.textContent = !o.purpose || start ? host.title : t?.label ?? 'Ausbauen';
    redraw(head, [start ? null : o.purpose ? h('button.st-back', { type: 'button', 'data-fk': HOME, onclick: () => { ui.click(); if (!stepBack()) ui.close(); } }, icon('next'), h('span', 'Zurück')) : all.length > 1 ? tabs(ui, all, tab, (v) => show(v)) : null]); head.querySelector('[data-fk="tab-works"]')?.classList.toggle('ready', !!id && canBuild(ui.app.profile, id)); redraw(tools, [host.purse()]);
    el.dataset.tab = tab; el.className = el.className.replace(/ at-\S+/g, '') + (d?.cls ? ` at-${d.cls}` : start || tab === WORKS ? ` at-${tab}` : '');
    redraw(scene, d?.scene ? [d.scene] : o.scene ? [o.scene()] : [picture(), speech()]); redraw(main, start ? [home()] : d ? [tip(tab, t!.hint), d.list, d.foot] : [id && works(ui, id)]); drawSheet(); if (t?.eager) requestAnimationFrame(reveal);
  };
  /** Zurück geht immer genau einen Schritt: erst das Blatt zu, dann die Startseite, dann hinaus */
  const stepBack = (): boolean => {
    if (ui.phone && !cur()?.eager && el.classList.contains('st-open')) { pick(null); return true; }
    if (!o.purpose || tab === HOME ) return false; const from = tab; show(HOME); if (el.contains(document.activeElement)) el.querySelector<HTMLElement>(`[data-fk="tab-${from}"]`)?.focus({ preventScroll: true }); return true;
  };
  /** `take`: Das Naheliegende ist auch auf dem Telefon schon gewählt */
  const show = (v: string, take = false) => { const keys = el.contains(document.activeElement); tab = v; full = false; const t = cur(); if (ui.phone) picks.delete(v); if (take) { if (t?.take) t.take(); else if (t?.first) picks.set(v, t.first()); } draw(); if (keys && !el.contains(document.activeElement)) initialFocus(el)?.focus({ preventScroll: true }); };
  /** Der erste Aufbau folgt nach der Rückgabe, damit Reiter auf die Ansicht zugreifen können. */
  const view: StageView = { el, redraw: draw, update: draw, show: (v) => show(v), pick, dispose: () => { o.dispose?.(); if (tips.size) queueMicrotask(() => tips.forEach((t) => markTip(ui.app, t))); }, back: stepBack, get tab() { return tab; }, get picked() { return chosen(); } };
  queueMicrotask(draw); return view;
}
