/** Gepäck: Figur mit zehn Plätzen, Fächer je Platz mit Filtern und Sammelauswahl, Vergleich zum Getragenen. */
import type { EquipSlot } from '../../contracts/ids';
import { RARITIES, RARITY_NAME } from '../../contracts/ids';
import type { ItemInstance } from '../../contracts/meta';
import { INVENTORY_CAP, canEquip, costText, equip, markSeen, salvage, sell, toggleLock, unequip, wearAll } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h, redraw, setClass, setText, type Child } from '../core/dom';
import { findSeen, markFindSeen, runFinds } from '../core/finds';
import { SLOT_NAME, nbsp } from '../core/format';
import { wearSound } from '../core/gearSound';
import { hideTip } from '../core/tip';
import { btn, frame, iconBtn } from '../core/widgets';
import { icon } from '../icons/icon';
import { GROUPS, SORTS, TRAIT_GROUPS, activeFilters, arrange, asksFirst, defaultFilter, isValuable, pickUpTo, pickWeaker, shelves, slotType, yieldOf, type BagFilter, type Shelf } from './hero/bag';
import { doll, marksOf, type Marks } from './hero/doll';
import { draggable } from './hero/dragdrop';
import { itemDetail, multiDetail, overview, type DetailHooks } from './hero/itemdetail';
import { dissolve, flight } from './hero/feel';
import { breath } from './wares';
import { bookTabs } from './hero/nav';
import { rarityGem } from './hero/parts';
import { gauge, isBetter } from './hero/better';
import { askPlan } from './hero/plan';
import { purse } from './buildings/shared';
import { fillCell, itemCell } from './itemview';

type Pick = { uid: string; from: 'bag' | 'worn' | 'run' };
/** Nur die Sortierung bleibt zwischen zwei Besuchen erhalten: Ein vergessener Filter ließe Funde verschwunden aussehen. */
let order: BagFilter['sort'] | null = null;
/** Auf dem hochkanten Telefon lässt sich die Figur wegklappen, dann gehört der Platz dem Gepäck. */
let stage = true;
const DOUBLE_TAP = 450, SETTLE = 340;
/** Funde, die nach dem laufenden an die Reihe kommen: Im Raum bestätigt der Server jeden einzeln. */
const queue: { uid: string; slot?: EquipSlot }[] = [];

export function inventoryPanel(ui: Ui, arg?: string): View {
  const { app } = ui, bagHost = h('section.inv-bag'), dollHost = h('section.inv-doll'), detailHost = h('aside.inv-detail', { 'aria-live': 'polite' }), purseHost = h('div.purse-host'), nav = h('div.hero-nav');
  const f: BagFilter = { ...defaultFilter(), ...(order ? { sort: order } : {}) }, fresh = new Set([...(app.character?.inventory.filter((i) => i.isNew) ?? []), ...runFinds(app).filter((i) => !findSeen(i.uid))].map((i) => i.uid));
  let sel: Pick | null = null, slot: EquipSlot | null = null, ring: EquipSlot | null = null, multi: Set<string> | null = null, drawer = false, last = { uid: '', t: 0 }, closed = false, runCount = '', quiet = false, full = false, was: Marks | null = null, /** Stelle, an der das eben angelegte Stück in der Liste stand */ hole = -1;
  /** Was hier zu sehen war: Nur das gilt danach nicht mehr als neu. */ const shown = new Set<string>(), sheet = () => ui.phone && ui.portrait;
  const cells = new Map<string, HTMLElement>(), hero = () => app.character!;

  const runItems = () => runFinds(app), waits = (uid: string) => app.wearing === uid || queue.some((q) => q.uid === uid), runKey = () => runItems().map((i) => i.uid).join() + (app.wearing ?? '') + queue.length;
  const wornSlot = (uid: string) => (Object.entries(hero().equipment).find(([, i]) => i?.uid === uid)?.[0] ?? null) as EquipSlot | null;
  const lookup = (p: Pick | null): ItemInstance | null => { if (!p) return null; const c = hero(); return (p.from === 'run' ? runItems().find((i) => i.uid === p.uid) : c.inventory.find((i) => i.uid === p.uid) ?? Object.values(c.equipment).find((i) => i?.uid === p.uid)) ?? null; };
  const visible = (from?: readonly ItemInstance[]) => { const l = arrange(hero(), f, fresh, from); return onlyBetter ? l.filter((i) => isBetter(app.profile, hero(), i)) : l; };
  /** Reihenfolge zum Weiterblättern im Blatt: erst die Funde, dann das Gepäck, so wie sie dastehen */
  const row = (): Pick[] => [...visible(runItems()).map((i) => ({ uid: i.uid, from: 'run' as const })), ...racks().flatMap((s) => s.items).map((i) => ({ uid: i.uid, from: 'bag' as const }))];
  const better = (i: ItemInstance) => isBetter(app.profile, hero(), i), /** Mit gewähltem Platz oder Filter „Stärker“ ist die Liste schon kurz: keine zweite Unterteilung */ racks = (): Shelf[] => shelves(visible(), f.sort, f.slot || onlyBetter || multi ? () => false : better);
  let onlyBetter = false;

  // ---- Auswahl
  const select = (p: Pick | null) => {
    const it = lookup(p); hideTip(); hole = -1; if (sel?.uid !== p?.uid) ring = null; sel = it ? p : null; if (!it) full = false; was = null; if (it && p!.from === 'run') markFindSeen(it.uid);
    if (it?.isNew && p!.from === 'bag') { quiet = true; app.act(markSeen(it.uid)); quiet = false; }
    settle(); patch(); drawDetail(); drawDoll();
  };
  /**
   * Das Blatt liegt über dem Raster. Solange ein zweiter Tipp noch zum Doppeltipp gehören kann, geht er durch das Blatt hindurch zur Zelle;
   * erst danach rollt die gewählte Zeile über das Blatt, sonst läge unter dem Finger plötzlich ein anderes Stück.
   */
  let calm = 0;
  const settle = () => {
    // Ein eingerücktes Blatt verdeckt nichts und bleibt, wo es ist: Rückte es kurz aus, läge beim zweiten Tipp ein anderes Stück unter dem Finger
    if (!sheet() || !sel || multi) return; clearTimeout(calm); if (!el.classList.contains('docked')) detailHost.classList.add('settling'); calm = window.setTimeout(() => { settled(); reveal(); }, SETTLE);
  };
  const settled = () => { clearTimeout(calm); detailHost.classList.remove('settling'); stand(); };
  /** Stand des Blatts am Fenster: `docked` rückt es in die Spalte, `on-doll` heißt, dass die Wahl an der Figur liegt */
  const stand = () => { const open = !multi && detailHost.classList.contains('open'), rest = !detailHost.classList.contains('settling'); setClass(el, 'docked', open && rest && !full); setClass(el, 'raised', open && rest); setClass(el, 'waiting', open && !rest); setClass(el, 'on-doll', !!slot || sel?.from === 'worn'); };
  const reveal = () => {
    const e = sel && cells.get(sel.from + sel.uid), box = bagHost.querySelector<HTMLElement>('.bag-scroll'); if (!e || !box || closed) return; const r = e.getBoundingClientRect(), b = box.getBoundingClientRect(), floor = (sheet() ? Math.min(b.bottom, detailHost.getBoundingClientRect().top) : b.bottom) - 6;
    if (r.bottom > floor) box.scrollTop += r.bottom - floor; else if (r.top < b.top) box.scrollTop -= b.top - r.top + 4;
  };
  const tap = (it: ItemInstance, from: Pick['from']) => (e: MouseEvent) => {
    if (multi) { if (from !== 'bag') return; if (it.locked) { ui.audio.ui('error'); return ui.toast(`${it.name} ist gesperrt.`); } ui.audio.ui('ui_pick'); if (!multi.delete(it.uid)) multi.add(it.uid); patch(); return drawDetail(); }
    // Zweites Antippen, Doppelklick oder erneutes Enter legt an.
    const now = e.timeStamp, again = sel?.uid === it.uid && (e.detail === 0 || (last.uid === it.uid && now - last.t < DOUBLE_TAP)); last = { uid: it.uid, t: now };
    if (again && from !== 'worn') return on.equip(it, ring ?? slot ?? undefined); ui.audio.ui('ui_pick'); if (from !== 'worn' && slot && slotType(slot) !== it.slot) slot = null; select({ uid: it.uid, from });
  };
  const pickSlot = (s: EquipSlot, e: MouseEvent) => {
    const it = hero().equipment[s], now = e.timeStamp, key = 'slot-' + s; if (multi) return;
    if (it && slot === s && last.uid === key && now - last.t < DOUBLE_TAP && e.detail !== 0) return on.unequip(s);
    last = { uid: key, t: now }; if (it) ui.audio.ui('ui_pick'); else ui.click(); slot = f.slot = s; onlyBetter = false; drawBag(); select(it ? { uid: it.uid, from: 'worn' } : null); if (!it) drawDetail();
  };
  const clearSlot = () => { slot = f.slot = null; onlyBetter = false; if (sel?.from === 'worn') sel = null; draw(); };

  // ---- Aktionen
  /** Stelle im Raster, an der Tastatur oder Gamepad gerade steht – nach dem Umbau geht es dort weiter. */
  let focusAt = -1;
  const gridCells = () => [...bagHost.querySelectorAll<HTMLElement>('.bag-scroll .cell')];
  const perform: Ui['act'] = (a, text, sound) => { focusAt = gridCells().indexOf(document.activeElement as HTMLElement); quiet = true; const r = ui.act(a, text, sound); quiet = false; return r; };
  const refocus = () => { if (focusAt < 0 || ui.input.device === 'touch' || bagHost.contains(document.activeElement)) return; const l = gridCells(); l[Math.min(focusAt, l.length - 1)]?.focus({ preventScroll: true }); focusAt = -1; };
  const dispose_ = async (items: ItemInstance[], how: 'salvage' | 'sell') => {
    const at = gridCells().findIndex((e) => e.classList.contains('sel')), free = items.filter((i) => !i.locked), dear = free.filter((i) => isValuable(i) || isBetter(app.profile, hero(), i)), y = yieldOf(free); if (!free.length) return ui.toast('Gesperrte Gegenstände sind geschützt.');
    if (dear.length || free.length > 1 || asksFirst(free[0]!)) {
      const gain = how === 'salvage' ? costText(y.salvage) : costText({ gold: y.gold }), names = dear.slice(0, 4).map((i) => i.name).join(', ') + (dear.length > 4 ? ` und ${dear.length - 4} weitere` : '');
      const ok = await ui.confirm({ title: free.length === 1 ? `${free[0]!.name} ${how === 'salvage' ? 'zerlegen' : 'verkaufen'}?` : `${free.length} Gegenstände ${how === 'salvage' ? 'zerlegen' : 'verkaufen'}?`, text: `${free.length > 1 && dear.length ? `Darunter ist etwas Wertvolles: ${names}.\n` : free.length === 1 && isBetter(app.profile, hero(), free[0]!) ? 'Dieser Gegenstand ist stärker als das, was du trägst.\n' : ''}Du erhältst ${nbsp(gain)}.`, yes: how === 'salvage' ? 'Zerlegen' : 'Verkaufen', danger: dear.length > 0 });
      if (!ok || closed) return;
    }
    const ids = free.map((i) => i.uid), gone = ids.flatMap((u) => cells.get('bag' + u) ?? []), r = perform(how === 'salvage' ? salvage(ids) : sell(ids), `${free.length === 1 ? free[0]!.name : `${free.length} Stücke`} ${how === 'salvage' ? 'zerlegt' : 'verkauft'}: ${nbsp(how === 'salvage' ? costText(y.salvage) : costText({ gold: y.gold }))}`, how === 'sell' ? 'trade' : 'ui_salvage'); if (!r.ok) return;
    dissolve(ui, gone, bagHost.querySelector('.bag-scroll'));
    // Nichts rückt nach: Unter dem Finger läge sonst sofort „Zerlegen“ für das nächste Stück. Tastatur und Gamepad stehen danach auf dessen Zelle.
    multi = null; sel = null; if (focusAt < 0) focusAt = at; draw(); refocus();
  };
  /** Einen Fund der Reise anlegen. Im Raum entscheidet der Server; bis dahin steht „Wird angelegt …“ da. */
  const wear = async (it: ItemInstance, s?: EquipSlot) => {
    if (app.wearing) { if (!waits(it.uid)) { queue.push({ uid: it.uid, slot: s }); ui.click(); patch(); drawDetail(); } return; }
    const before = marksOf(ui), at = row().findIndex((x) => x.uid === it.uid), fly = flight(ui, cells.get('run' + it.uid)), asked = app.wearFind(it.uid, s); if (app.wearing) drawDetail(); const r = await asked; ui.audio.ui(r.ok ? wearSound(it) : 'error'); if (!r.ok) ui.toast(r.message ?? 'Der Fund ließ sich nicht anlegen.', 'bad');
    // Der Reihe nach weiter, auch wenn das Fenster inzwischen zu ist. Klappt einer nicht, bleiben die übrigen lose: Der Grund gilt meist auch für sie.
    if (!r.ok) queue.length = 0;
    for (let q = queue.shift(); q; q = queue.shift()) { const next = runItems().find((i) => i.uid === q!.uid); if (next) { void wear(next, q.slot); break; } }
    if (closed || !app.character) return; if (r.ok && (!sel || sel.uid === it.uid)) { hole = at; sel = { uid: it.uid, from: 'worn' }; if (slot) slot = f.slot = wornSlot(it.uid); } was = r.ok ? before : null; draw(); refocus(); if (r.ok) fly(placeOf(it.uid));
  };
  const placeOf = (uid: string) => { const s = wornSlot(uid); return s && dollHost.querySelector<HTMLElement>(`[data-fk="slot-${s}"]`); };
  /** Womit sich „Alles anlegen“ zurücknehmen lässt; gilt, bis sich an der Ausrüstung sonst etwas ändert */
  let undo: { n: number; want: { slot: EquipSlot; uid: string | null }[]; worn: string } | null = null; const wornKey = () => Object.values(hero().equipment).map((i) => i?.uid ?? '').join();
  const wearBest = async () => {
    const plan = await askPlan(ui); if (!plan || closed) return; const before = marksOf(ui), want = plan.swaps.map((s) => ({ slot: s.slot, uid: s.prev?.uid ?? null })), fly = plan.swaps.map((s) => [s.next.uid, flight(ui, cells.get('bag' + s.next.uid))] as const);
    if (!perform(wearAll(plan.swaps.map((s) => ({ slot: s.slot, uid: s.next.uid }))), '', 'ui_wear_all').ok) return; undo = { n: want.length, want, worn: wornKey() }; sel = null; slot = f.slot = null; was = before; draw(); bagHost.querySelector('.bag-scroll')?.scrollTo(0, 0);
    for (const [uid, go] of fly) go(placeOf(uid)); if (ui.input.device !== 'touch') bagHost.querySelector<HTMLElement>('[data-fk="undo"]')?.focus({ preventScroll: true });
  };
  const takeBack = () => { const u = undo; if (!u) return; const before = marksOf(ui); if (!perform(wearAll(u.want), 'Du trägst wieder, was du vorher anhattest.', 'ui_unwear').ok) return; undo = null; was = before; sel = null; draw(); refocus(); };
  const on: DetailHooks = {
    equip: (it, s) => { if (!canEquip(hero(), it)) { ui.audio.ui('error'); return ui.toast('Diese Ausrüstung kann deine Klasse nicht tragen.', 'bad'); } if (runItems().some((i) => i.uid === it.uid)) return void wear(it, s); const before = marksOf(ui), at = row().findIndex((x) => x.uid === it.uid), fly = flight(ui, cells.get('bag' + it.uid)); if (perform(equip(it.uid, s), undefined, wearSound(it)).ok) { hole = at; sel = { uid: it.uid, from: 'worn' }; if (slot) slot = f.slot = wornSlot(it.uid); was = before; draw(); refocus(); fly(placeOf(it.uid)); } },
    unequip: (s) => { const it = hero().equipment[s], before = marksOf(ui); if (it && perform(unequip(s), undefined, 'ui_unwear').ok) { sel = { uid: it.uid, from: 'bag' }; was = before; draw(); } },
    lock: (it) => { if (perform(toggleLock(it.uid), undefined, it.locked ? 'ui_unlock' : 'ui_lock').ok) { patch(); drawDetail(); drawDoll(); signature = sign(); } }, salvage: (l) => void dispose_(l, 'salvage'), sell: (l) => void dispose_(l, 'sell'),
    ring: (s) => { ring = s; drawDetail(); }, close: () => { full = false; if (f.slot || slot) { sel = null; return clearSlot(); } select(null); }, pick: (r) => setMulti(new Set(r ? pickUpTo(visible(), r, (i) => isBetter(app.profile, hero(), i)) : [])), pickWeaker: () => setMulti(new Set(pickWeaker(visible(), (i) => gauge(app.profile, hero(), i)))), showBetter: () => { onlyBetter = true; f.slot = slot = null; draw(); },
    stretch: () => { full = !full; drawDetail(); reveal(); }, step: (by) => { const l = row(), i = place(l), to = l[i + (Number.isInteger(i) ? by : by / 2)]; if (to) { select(to); settled(); reveal(); } },
  };

  /** Stelle des gewählten Stücks; nach dem Anlegen die Lücke, die es ließ, damit die Pfeile zu seinen Nachbarn führen */
  const place = (l: Pick[]) => { const i = l.findIndex((x) => x.uid === sel?.uid); return i < 0 && hole >= 0 && sel?.from === 'worn' ? Math.min(hole, l.length) - 0.5 : i; };
  const setMulti = (m: Set<string> | null) => { if (!multi !== !m) { multi = m; sel = null; slot = f.slot = null; draw(); } else { multi = m; patch(); drawDetail(); } };

  // ---- Zeichnen
  const chip = (label: string, on_: boolean, set: () => void) => h('button.chip', { type: 'button', 'aria-pressed': String(on_), 'data-fk': 'chip-' + label, onclick: () => { ui.click(); set(); drawBag(); } }, label);
  const toolbar = (): Child => {
    const count = activeFilters(f), sort = SORTS.find((s) => s.id === f.sort)!, tool = (cls: string, glyph: string, label: string, title: string, o: Record<string, unknown>, badge?: number) => h(`button.bag-tool.${cls}`, { type: 'button', 'aria-label': title, title, ...o }, icon(glyph), h('span', label), badge ? h('b.badge', badge) : null);
    return [h('div.bag-tools',
      f.slot || onlyBetter ? h('button.chip.slot-chip', { type: 'button', 'aria-label': 'Filter aufheben', 'data-fk': 'slot-chip', onclick: () => { ui.click(); clearSlot(); } }, h('span', f.slot ? SLOT_NAME[slotType(f.slot)] : 'Stärker als angelegt'), icon('close'))
        : h('div.groups', { role: 'radiogroup', 'aria-label': 'Art' }, GROUPS.map((g) => h('button.bag-tool', { type: 'button', role: 'radio', 'aria-checked': String(g.id === f.group), 'aria-label': g.label, title: g.label, 'data-fk': 'grp-' + g.id, onclick: () => { ui.click(); f.group = g.id; drawBag(); } }, icon(g.icon), h('span', g.label)))),
      h('div.bag-more',
        sheet() ? tool('stage-btn', 'character', 'Figur', stage ? 'Figur ausblenden' : 'Figur zeigen', { 'aria-pressed': String(stage), 'data-fk': 'stage', onclick: () => { ui.click(); stage = !stage; setClass(el, 'unstaged', !stage); drawBag(); } }) : null,
        tool('filter-btn', 'filter', 'Filter', 'Filter und Sortierung', { 'aria-expanded': String(drawer), class: count ? 'on' : '', 'data-fk': 'filter', onclick: () => { ui.click(); drawer = !drawer; drawBag(); } }, count),
        tool('multi-btn', 'check', multi ? 'Fertig' : 'Mehrere', multi ? 'Auswahl beenden' : 'Mehrere auswählen', { 'aria-pressed': String(!!multi), 'data-fk': 'multi-on', disabled: !hero().inventory.length, onclick: () => { ui.click(); setMulti(multi ? null : new Set()); } }))),
    h('div.bag-filter', { class: drawer ? 'open' : '' },
      h('div.gems', { role: 'group', 'aria-label': 'Seltenheit' }, RARITIES.map((r) => rarityGem(ui, r, f.rarities.includes(r), RARITY_NAME[r], () => { f.rarities = f.rarities.includes(r) ? f.rarities.filter((x) => x !== r) : [...f.rarities, r]; drawBag(); }))),
      h('div.bag-chips', chip('Tragbar', f.usable, () => { f.usable = !f.usable; }), chip('Neu', f.fresh, () => { f.fresh = !f.fresh; }), chip('Set', f.set, () => { f.set = !f.set; }),
        h('button.chip.sort', { type: 'button', 'aria-label': `Sortierung: ${sort.label}`, 'data-fk': 'sort', onclick: () => { ui.click(); f.sort = SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length]!.id; order = f.sort; drawBag(); } }, icon('sort'), sort.label)),
      h('div.bag-chips.by-trait', { role: 'group', 'aria-label': 'Prägung' }, h('span', 'Prägung'), TRAIT_GROUPS.map((g) => h('button.chip', { type: 'button', 'aria-pressed': String(f.trait === g.id), 'aria-label': `Prägung: ${g.label}`, title: g.label, 'data-fk': 'trait-' + g.id, onclick: () => { ui.click(); f.trait = f.trait === g.id ? null : g.id; drawBag(); } }, icon(g.icon), h('span', g.label)))))];
  };
  /** Kopf eines Fachs. Beim Sammeln wählt er das ganze Fach, über dem Lohnenden legt er alles auf einmal an. */
  const shelfHead = (s: Shelf): Child => {
    const free = s.items.filter((i) => !i.locked), all = !!multi && free.length > 0 && free.every((i) => multi!.has(i.uid));
    return h('h3.shelf-head', icon(s.icon), h('span', s.label), h('small', s.items.length),
      multi ? btn(ui, all ? 'Keins' : 'Alle', () => { for (const i of free) if (all) multi!.delete(i.uid); else multi!.add(i.uid); drawBag(); drawDetail(); }, { tone: 'quiet', fk: 'shelf-' + s.id, disabled: !free.length, title: `${s.label}: ${all ? 'keins' : 'alle'} auswählen` })
        : s.id === 'better' && s.items.some((i) => !gauge(app.profile, hero(), i)?.style) ? btn(ui, 'Alles anlegen', () => void wearBest(), { tone: 'primary', fk: 'wear-best', sound: false }) : null);
  };
  const drawBag = () => {
    cells.clear(); const all = runItems(), found = multi ? [] : visible(all), list = visible(), racked = racks(), c = hero(), any = c.inventory.length + all.length > 0; runCount = runKey();
    const cell = (it: ItemInstance, from: Pick['from']) => { const e = itemCell(ui, it, { fk: from + it.uid, onclick: tap(it, from), gauged: true, later: true }); cells.set(from + it.uid, e); shown.add(it.uid); if (from === 'run') setClass(e, 'new', !findSeen(it.uid)); dress(e, it, from); return e; };
    redraw(bagHost, [toolbar(), h('div.bag-scroll.scroll', { 'data-keep': 'bag' },
      undo && undo.worn === wornKey() ? h('p.undo-bar', { role: 'status' }, icon('check'), h('span', undo.n === 1 ? 'Ein Stück angelegt.' : `${undo.n} Stücke angelegt.`), btn(ui, 'Rückgängig', takeBack, { tone: 'quiet', fk: 'undo', sound: false })) : null,
      found.length ? h('section.shelf.run-finds', h('h3.shelf-head', icon('flag'), h('span', 'Auf dieser Expedition gefunden'), h('small', found.length)), sheet() ? h('p.dim.stakes', 'Du behältst sie auch bei einer Niederlage.') : null, h('div.bag-grid', found.map((i) => cell(i, 'run')))) : null,
      multi && all.length ? h('p.dim.stakes', 'Funde dieser Expedition kannst du erst danach zerlegen oder verkaufen.') : null,
      list.length ? racked.map((s) => h('section.shelf', { class: 'at-' + s.id }, racked.length > 1 || multi || s.id === 'better' || found.length ? shelfHead(s) : null, h('div.bag-grid', s.items.map((i) => cell(i, 'bag'))))) : found.length ? null : h('div.bag-none', icon('bag'), h('p', any ? 'Nichts davon passt zu deiner Auswahl.' : 'Dein Gepäck ist leer. Beute findest du auf Expeditionen.'), any ? btn(ui, 'Alles zeigen', () => { Object.assign(f, defaultFilter(), { sort: f.sort }); clearSlot(); }, { tone: 'quiet' }) : null))]);
    patch(); fillNear();
  };
  /** Nur was zu sehen ist oder gleich ins Bild rollt, bekommt sofort Bild und Zahlen; 200 volle Zellen kosten sonst beim Öffnen spürbar Zeit. Der Rest folgt in freien Augenblicken, dann ist beim Rollen nichts mehr zu bauen. */
  const NEAR = 320, near = typeof IntersectionObserver === 'function' ? { io: null as IntersectionObserver | null } : null;
  const fillNear = () => {
    const box = bagHost.querySelector<HTMLElement>('.bag-scroll'), list = [...cells.values()]; near?.io?.disconnect(); if (!near || !box) return list.forEach(fillCell);
    // Noch nicht im Bild: Die ersten Reihen genügen. Sonst entscheidet die Lage, denn nach einem Umbau steht das Gepäck schon gerollt da.
    if (!box.isConnected) list.slice(0, ui.phone ? 20 : 40).forEach(fillCell); else { const b = box.getBoundingClientRect(); for (const e of list) { const r = e.getBoundingClientRect(); if (r.top > b.bottom + NEAR) break; if (r.bottom > b.top - NEAR) fillCell(e); } }
    const io = (near.io = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { io.unobserve(x.target); fillCell(x.target); } }, { root: box, rootMargin: `${NEAR}px 0px` })); for (const e of list) io.observe(e); void fillRest(list);
  };
  let filling = 0;
  const fillRest = async (list: HTMLElement[]) => {
    const nr = ++filling; await new Promise((r) => setTimeout(r, 250)); for (let i = 0; i < list.length;) { await breath(); if (closed || nr !== filling) return; const t = performance.now(); do fillCell(list[i++]!); while (i < list.length && performance.now() - t < 3); } near?.io?.disconnect();
  };
  /** Marken an vorhandenen Zellen nachführen, ohne das Raster neu zu bauen. */
  const patch = () => {
    for (const it of hero().inventory) { const e = cells.get('bag' + it.uid); if (!e) continue; setClass(e, 'sel', multi ? multi.has(it.uid) : sel?.uid === it.uid); setClass(e, 'new', it.isNew); setClass(e, 'locked', it.locked); }
    for (const it of runItems()) { const e = cells.get('run' + it.uid); if (e) { setClass(e, 'sel', sel?.uid === it.uid); setClass(e, 'new', !findSeen(it.uid)); setClass(e, 'busy', waits(it.uid)); } }
    setClass(bagHost, 'multi', !!multi);
  };
  /** Ziehen: vom Raster auf einen Platz der Figur, von der Figur ins Gepäck. */
  const dress = (e: HTMLElement, it: ItemInstance, from: Pick['from'], at?: EquipSlot) => { if (!multi) draggable(ui, e, (t) => (from === 'worn' ? t === 'bag' : t !== 'bag' && slotType(t as EquipSlot) === it.slot && canEquip(hero(), it)), (t) => { if (from === 'worn') on.unequip(at!); else on.equip(it, t as EquipSlot); }, true); };
  bagHost.dataset.drop = 'bag';
  const drawDoll = () => redraw(dollHost, [doll(ui, sel?.from === 'worn' ? wornSlot(sel.uid) : slot, pickSlot, { was, dress: (e, s) => dress(e, hero().equipment[s]!, 'worn', s) })]);
  const drawDetail = () => {
    const it = lookup(sel), l = it && sheet() ? row() : [], i = place(l); setClass(detailHost, 'open', !!it || !!multi || !!slot); setClass(detailHost, 'full', full); stand(); // vor dem Aufbau, sonst rechnet der Browser den Satz zweimal
    redraw(detailHost, [multi ? multiDetail(ui, hero().inventory.filter((i) => multi!.has(i.uid)), on) : it ? itemDetail(ui, it, { worn: wornSlot(it.uid), run: sel!.from === 'run', busy: waits(it.uid), ring: ring ?? (slot === 'ring1' || slot === 'ring2' ? slot : null), sheet: sheet() ? (full ? 'full' : 'short') : null, at: i <= -1 || !l.length ? null : { i, n: l.length } }, on) : [overview(ui, slot, slot ? row().filter((x) => canEquip(hero(), lookup(x)!)).length : 0, on), slot ? iconBtn(ui, 'close', 'Auswahl schließen', clearSlot, 'sheet-close lone') : null]]);
  };
  const count = h('small.bag-count');
  const draw = () => {
    if (!app.character) return; const n = hero().inventory.length; hideTip(); const k = runItems().length; setText(count, `${n} von ${INVENTORY_CAP}${k ? ` + ${k} ${k === 1 ? 'Fund' : 'Funde'}` : ''}`); setClass(count, 'bad', n >= INVENTORY_CAP - 5);
    if (multi) for (const u of [...multi]) if (!hero().inventory.some((i) => i.uid === u && !i.locked)) multi.delete(u);
    if (sel && !lookup(sel)) sel = null; redraw(purseHost, [purse(ui)]); redraw(nav, [bookTabs(ui, 'bag', (t) => ui.open('character', t))]); drawDoll(); drawBag(); drawDetail(); signature = sign();
  };
  /** Erkennt, ob sich am Besitz etwas geändert hat; reine Neu-Marken genügen nicht für einen Neuaufbau. */
  const sign = () => { const c = hero(); return [app.character?.id, runKey(), ui.portrait, ui.phone, Object.values(app.profile.resources).join(), ...Object.values(c.equipment).map((i) => (i ? i.uid + i.upgrade + i.locked : '')), ...c.inventory.map((i) => i.uid + i.upgrade + i.locked + (i.rerolls ?? 0)), c.level, ...Object.values(c.attributes)].join('|'); };
  let signature = '';

  if (!app.character) return { el: frame(ui, { title: 'Gepäck', icon: 'bag' }, h('div.empty', icon('bag'), h('p', 'Du hast noch keinen Wanderer.'))) };
  const el = frame(ui, { title: 'Gepäck', icon: 'bag', cls: 'inv hv' + (stage ? '' : ' unstaged'), tabs: nav, tools: purseHost }, [dollHost, bagHost, detailHost]);
  el.querySelector('.window-title')?.append(count);
  const start: Pick | null = arg ? row().find((i) => i.uid === arg) ?? (wornSlot(arg) ? { uid: arg, from: 'worn' } : null) : null; if (start) { sel = start; if (start.from === 'run') markFindSeen(start.uid); }
  draw(); if (start) requestAnimationFrame(reveal);
  return {
    el, update: () => { if (!closed && !quiet && app.character && sign() !== signature) draw(); else if (!closed && app.character) patch(); },
    frame: () => { if (runKey() !== runCount && !multi) draw(); },
    back: () => { if (multi) { setMulti(null); return true; } if (drawer && ui.phone) { drawer = false; drawBag(); return true; } if (sel || slot) { on.close(); return true; } return false; },
    dispose: () => { closed = true; clearTimeout(calm); near?.io?.disconnect(); for (const u of shown) markFindSeen(u); if (app.character?.inventory.some((i) => i.isNew && shown.has(i.uid))) app.act(markSeen([...shown])); },
  };
}
