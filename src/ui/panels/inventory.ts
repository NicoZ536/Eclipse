/** Inventar: Figur mit zehn Plätzen, Gepäck mit Filtern und Sammelauswahl, Vergleich zum Getragenen. */
import type { EquipSlot } from '../../contracts/ids';
import { RARITIES, RARITY_NAME } from '../../contracts/ids';
import type { ItemInstance } from '../../contracts/meta';
import { INVENTORY_CAP, canEquip, costText, equip, markSeen, salvage, sell, toggleLock, unequip } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h, redraw, setClass, setText, type Child } from '../core/dom';
import { SLOT_NAME } from '../core/format';
import { hideTip } from '../core/tip';
import { btn, frame, iconBtn } from '../core/widgets';
import { icon } from '../icons/icon';
import { GROUPS, SORTS, activeFilters, arrange, defaultFilter, isValuable, pickUpTo, slotType, yieldOf, type BagFilter } from './hero/bag';
import { doll } from './hero/doll';
import { itemDetail, multiDetail, overview, type DetailHooks } from './hero/itemdetail';
import { purse, rarityGem } from './hero/parts';
import { tie } from './hero/tree';
import { isBetter, itemCell } from './itemview';

type Pick = { uid: string; from: 'bag' | 'worn' | 'run' };
/** Filter und Sortierung bleiben zwischen zwei Besuchen erhalten. */
let remembered: Partial<BagFilter> = {};
const DOUBLE_TAP = 450;

export function inventoryPanel(ui: Ui, arg?: string): View {
  const { app } = ui, bagHost = h('section.inv-bag'), dollHost = h('section.inv-doll'), detailHost = h('aside.inv-detail', { 'aria-live': 'polite' }), purseHost = h('div.purse-host');
  const f: BagFilter = { ...defaultFilter(), ...remembered, slot: null, fresh: false }, fresh = new Set(app.character?.inventory.filter((i) => i.isNew).map((i) => i.uid));
  let sel: Pick | null = null, slot: EquipSlot | null = null, ring: EquipSlot | null = null, multi: Set<string> | null = null, drawer = false, last = { uid: '', t: 0 }, closed = false, runCount = -1, quiet = false;
  const cells = new Map<string, HTMLElement>(), hero = () => app.character!;

  const runItems = (): ItemInstance[] => { const s = app.session; return s && s.state.run.phase !== 'hub' ? s.state.run.loot[s.localId]?.items ?? [] : []; };
  const wornSlot = (uid: string) => (Object.entries(hero().equipment).find(([, i]) => i?.uid === uid)?.[0] ?? null) as EquipSlot | null;
  const lookup = (p: Pick | null): ItemInstance | null => { if (!p) return null; const c = hero(); return (p.from === 'run' ? runItems().find((i) => i.uid === p.uid) : c.inventory.find((i) => i.uid === p.uid) ?? Object.values(c.equipment).find((i) => i?.uid === p.uid)) ?? null; };
  const visible = () => { const l = arrange(hero(), f, fresh); return f.fresh || !onlyBetter ? l : l.filter((i) => isBetter(hero(), i)); };
  let onlyBetter = false;

  // ---- Auswahl
  const select = (p: Pick | null) => {
    const it = lookup(p); hideTip(); if (sel?.uid !== p?.uid) ring = null; sel = it ? p : null;
    if (it?.isNew && p!.from === 'bag') { quiet = true; app.act(markSeen(it.uid)); quiet = false; }
    patch(); drawDetail(); drawDoll();
  };
  const tap = (it: ItemInstance, from: Pick['from']) => (e: MouseEvent) => {
    if (multi) { if (from !== 'bag') return; if (it.locked) return ui.toast(`${it.name} ist gesperrt.`); ui.click(); if (!multi.delete(it.uid)) multi.add(it.uid); patch(); return drawDetail(); }
    // Zweites Antippen, Doppelklick oder erneutes Enter legt an.
    const now = performance.now(), again = sel?.uid === it.uid && (e.detail === 0 || (last.uid === it.uid && now - last.t < DOUBLE_TAP)); last = { uid: it.uid, t: now };
    if (again && from === 'bag') return on.equip(it, ring ?? slot ?? undefined); ui.click(); if (from === 'bag' && slot && slotType(slot) !== it.slot) slot = null; select({ uid: it.uid, from });
  };
  const pickSlot = (s: EquipSlot, e: MouseEvent) => {
    const it = hero().equipment[s], now = performance.now(), key = 'slot-' + s; if (multi) return;
    if (it && slot === s && last.uid === key && now - last.t < DOUBLE_TAP && e.detail !== 0) return on.unequip(s);
    last = { uid: key, t: now }; ui.click(); slot = f.slot = s; onlyBetter = false; drawBag(); select(it ? { uid: it.uid, from: 'worn' } : null); if (!it) drawDetail();
  };
  const clearSlot = () => { slot = f.slot = null; onlyBetter = false; if (sel?.from === 'worn') sel = null; draw(); };

  // ---- Aktionen
  /** Stelle im Raster, an der Tastatur oder Gamepad gerade steht – nach dem Umbau geht es dort weiter. */
  let focusAt = -1;
  const gridCells = () => [...bagHost.querySelectorAll<HTMLElement>('.bag-scroll .cell')];
  const perform: Ui['act'] = (a, text, sound) => { focusAt = gridCells().indexOf(document.activeElement as HTMLElement); quiet = true; const r = ui.act(a, text, sound); quiet = false; return r; };
  const refocus = () => { if (focusAt < 0 || ui.input.device === 'touch' || bagHost.contains(document.activeElement)) return; const l = gridCells(); l[Math.min(focusAt, l.length - 1)]?.focus({ preventScroll: true }); focusAt = -1; };
  const neighbor = (gone: Set<string>): Pick | null => { const l = visible(), i = l.findIndex((x) => x.uid === sel?.uid); if (i < 0) return null; const n = [...l.slice(i), ...l.slice(0, i).reverse()].find((x) => !gone.has(x.uid)); return n && !ui.portrait ? { uid: n.uid, from: 'bag' } : null; };
  const dispose_ = async (items: ItemInstance[], how: 'salvage' | 'sell') => {
    const free = items.filter((i) => !i.locked), dear = free.filter(isValuable), y = yieldOf(free); if (!free.length) return ui.toast('Gesperrte Gegenstände sind geschützt.');
    if (dear.length || free.length > 1) {
      const gain = how === 'salvage' ? costText(y.salvage) : costText({ gold: y.gold }), names = dear.slice(0, 4).map((i) => i.name).join(', ') + (dear.length > 4 ? ` und ${dear.length - 4} weitere` : '');
      const ok = await ui.confirm({ title: free.length === 1 ? `${free[0]!.name} ${how === 'salvage' ? 'zerlegen' : 'verkaufen'}?` : `${free.length} Gegenstände ${how === 'salvage' ? 'zerlegen' : 'verkaufen'}?`, text: `${free.length > 1 && dear.length ? `Darunter Wertvolles: ${names}.\n` : ''}Du erhältst ${tie(gain)}.`, yes: how === 'salvage' ? 'Zerlegen' : 'Verkaufen', danger: dear.length > 0 });
      if (!ok || closed) return;
    }
    const ids = free.map((i) => i.uid), next = multi ? null : neighbor(new Set(ids)), r = perform(how === 'salvage' ? salvage(ids) : sell(ids)); if (!r.ok) return; if (multi) multi = null; sel = next; draw(); refocus();
  };
  const on: DetailHooks = {
    equip: (it, s) => { if (!canEquip(hero(), it)) { ui.audio.ui('error'); return ui.toast('Diese Ausrüstung führt deine Klasse nicht.', 'bad'); } if (perform(equip(it.uid, s), undefined, 'equip').ok) { sel = { uid: it.uid, from: 'worn' }; if (slot) slot = f.slot = wornSlot(it.uid); draw(); refocus(); } },
    unequip: (s) => { const it = hero().equipment[s]; if (it && perform(unequip(s), undefined, 'equip').ok) { sel = { uid: it.uid, from: 'bag' }; draw(); } },
    lock: (it) => { if (perform(toggleLock(it.uid), undefined, 'click').ok) { patch(); drawDetail(); drawDoll(); signature = sign(); } }, salvage: (l) => void dispose_(l, 'salvage'), sell: (l) => void dispose_(l, 'sell'),
    ring: (s) => { ring = s; drawDetail(); }, close: () => { if (f.slot) return clearSlot(); select(null); }, pick: (r) => setMulti(new Set(r ? pickUpTo(visible(), r) : [])), showBetter: () => { onlyBetter = true; f.slot = slot = null; draw(); },
  };

  const setMulti = (m: Set<string> | null) => { if (!multi !== !m) { multi = m; sel = null; slot = f.slot = null; draw(); } else { multi = m; patch(); drawDetail(); } };

  // ---- Zeichnen
  const chip = (label: string, on_: boolean, set: () => void) => h('button.chip', { type: 'button', 'aria-pressed': String(on_), 'data-fk': 'chip-' + label, onclick: () => { ui.click(); set(); remembered = { ...f }; drawBag(); } }, label);
  const toolbar = (): Child => {
    const count = activeFilters(f), sort = SORTS.find((s) => s.id === f.sort)!;
    return [h('div.bag-tools',
      f.slot || onlyBetter ? h('button.chip.slot-chip', { type: 'button', 'aria-label': 'Einschränkung aufheben', 'data-fk': 'slot-chip', onclick: () => { ui.click(); clearSlot(); } }, h('span', f.slot ? SLOT_NAME[slotType(f.slot)] : 'Stärker als getragen'), icon('close'))
        : h('div.groups', { role: 'radiogroup', 'aria-label': 'Art' }, GROUPS.map((g) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(g.id === f.group), 'aria-label': g.label, title: g.label, 'data-fk': 'grp-' + g.id, onclick: () => { ui.click(); f.group = g.id; remembered = { ...f }; drawBag(); } }, icon(g.icon), h('span', g.label)))),
      h('div.grow'), h('button.icon-btn.filter-btn', { type: 'button', 'aria-label': 'Filter und Sortierung', title: 'Filter und Sortierung', 'aria-expanded': String(drawer), class: count ? 'on' : '', 'data-fk': 'filter', onclick: () => { ui.click(); drawer = !drawer; drawBag(); } }, icon('filter'), count ? h('b.badge', count) : null),
      h('button.icon-btn.multi-btn', { type: 'button', 'aria-label': 'Mehrere auswählen', title: 'Mehrere auswählen', 'aria-pressed': String(!!multi), 'data-fk': 'multi-on', disabled: !hero().inventory.length, onclick: () => { ui.click(); setMulti(multi ? null : new Set()); } }, icon('check'))),
    h('div.bag-filter', { class: drawer ? 'open' : '' },
      h('div.gems', { role: 'group', 'aria-label': 'Seltenheit' }, RARITIES.map((r) => rarityGem(ui, r, f.rarities.includes(r), RARITY_NAME[r], () => { f.rarities = f.rarities.includes(r) ? f.rarities.filter((x) => x !== r) : [...f.rarities, r]; remembered = { ...f }; drawBag(); }))),
      chip('Tragbar', f.usable, () => { f.usable = !f.usable; }), chip('Neu', f.fresh, () => { f.fresh = !f.fresh; }), chip('Set', f.set, () => { f.set = !f.set; }),
      h('button.chip.sort', { type: 'button', 'aria-label': `Sortierung: ${sort.label}`, 'data-fk': 'sort', onclick: () => { ui.click(); f.sort = SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length]!.id; remembered = { ...f }; drawBag(); } }, icon('sort'), sort.label))];
  };
  const drawBag = () => {
    cells.clear(); const found = multi ? [] : runItems(), list = visible(), c = hero(); runCount = found.length;
    const cell = (it: ItemInstance, from: Pick['from']) => { const e = itemCell(ui, it, { fk: from + it.uid, onclick: tap(it, from) }); cells.set(from + it.uid, e); return e; };
    redraw(bagHost, [toolbar(), h('div.bag-scroll.scroll', { 'data-keep': 'bag' },
      found.length ? h('section.run-finds', h('h3', icon('flag'), 'Auf dieser Reise gefunden', h('small', found.length)), h('div.bag-grid', found.map((i) => cell(i, 'run')))) : null, found.length ? h('h3.bag-cap', 'Gepäck') : null,
      list.length ? h('div.bag-grid', list.map((i) => cell(i, 'bag'))) : h('div.bag-none', icon('bag'), h('p', c.inventory.length ? 'Nichts davon passt zu deiner Auswahl.' : 'Dein Gepäck ist leer. Die Finsternis gibt nur her, was man ihr nimmt.'), c.inventory.length ? btn(ui, 'Alles zeigen', () => { Object.assign(f, defaultFilter(), { sort: f.sort }); remembered = { ...f }; clearSlot(); }, { tone: 'quiet' }) : null))]);
    patch();
  };
  /** Marken an vorhandenen Zellen nachführen, ohne das Raster neu zu bauen. */
  const patch = () => {
    for (const it of hero().inventory) { const e = cells.get('bag' + it.uid); if (!e) continue; setClass(e, 'sel', multi ? multi.has(it.uid) : sel?.uid === it.uid); setClass(e, 'new', it.isNew); setClass(e, 'locked', it.locked); }
    for (const it of runItems()) { const e = cells.get('run' + it.uid); if (e) setClass(e, 'sel', sel?.uid === it.uid); }
    setClass(bagHost, 'multi', !!multi);
  };
  const drawDoll = () => redraw(dollHost, [doll(ui, sel?.from === 'worn' ? wornSlot(sel.uid) : slot, pickSlot)]);
  const drawDetail = () => {
    const it = lookup(sel), opens = (!!it || !!slot) && !detailHost.classList.contains('open'); setClass(detailHost, 'open', !!it || !!multi || !!slot);
    // Das Bodenblatt schiebt sich unter den Finger: Der zweite Tipp eines Doppeltipps soll noch die Zelle treffen.
    if (opens && ui.portrait) { detailHost.classList.add('settling'); setTimeout(() => detailHost.classList.remove('settling'), DOUBLE_TAP); }
    redraw(detailHost, [multi ? multiDetail(ui, hero().inventory.filter((i) => multi!.has(i.uid)), on) : it ? itemDetail(ui, it, { worn: wornSlot(it.uid), run: sel!.from === 'run', ring: ring ?? (slot === 'ring1' || slot === 'ring2' ? slot : null) }, on) : [overview(ui, slot, slot ? visible().filter((i) => canEquip(hero(), i)).length : 0, on), slot ? iconBtn(ui, 'close', 'Auswahl schließen', clearSlot, 'sheet-close lone') : null]]);
  };
  const count = h('small.bag-count');
  const draw = () => {
    if (!app.character) return; const n = hero().inventory.length; hideTip(); setText(count, `${n} von ${INVENTORY_CAP}`); setClass(count, 'bad', n >= INVENTORY_CAP - 5);
    if (multi) for (const u of [...multi]) if (!hero().inventory.some((i) => i.uid === u && !i.locked)) multi.delete(u);
    if (sel && !lookup(sel)) sel = null; redraw(purseHost, [purse(app.profile)]); drawDoll(); drawBag(); drawDetail(); signature = sign();
  };
  /** Erkennt, ob sich am Besitz etwas geändert hat; reine Neu-Marken genügen nicht für einen Neuaufbau. */
  const sign = () => { const c = hero(); return [app.character?.id, ui.portrait, ui.phone, Object.values(app.profile.resources).join(), ...Object.values(c.equipment).map((i) => (i ? i.uid + i.upgrade + i.locked : '')), ...c.inventory.map((i) => i.uid + i.upgrade + i.locked + (i.rerolls ?? 0)), c.level, ...Object.values(c.attributes)].join('|'); };
  let signature = '';

  if (!app.character) return { el: frame(ui, { title: 'Inventar', icon: 'bag' }, h('div.empty', icon('bag'), h('p', 'Noch kein Held erwacht.'))) };
  const el = frame(ui, { title: 'Inventar', icon: 'bag', cls: 'inv hv', tools: [purseHost, iconBtn(ui, 'character', 'Charakter', () => ui.open('character'))] }, [dollHost, bagHost, detailHost]);
  el.querySelector('.window-title')?.append(count);
  const start = arg ? hero().inventory.find((i) => i.uid === arg) : null; if (start) sel = { uid: start.uid, from: 'bag' };
  draw();
  return {
    el, update: () => { if (!closed && !quiet && app.character && sign() !== signature) draw(); else if (!closed && app.character) patch(); },
    frame: () => { if (runItems().length !== runCount && !multi) drawBag(); },
    back: () => { if (multi) { setMulti(null); return true; } if (drawer && ui.phone) { drawer = false; drawBag(); return true; } if (sel || slot) { on.close(); return true; } return false; },
    dispose: () => { closed = true; if (app.character?.inventory.some((i) => i.isNew)) app.act(markSeen('*')); },
  };
}
