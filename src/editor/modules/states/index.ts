import './states.css';
import type { Command } from '../../core/commands';
import { placeName } from '../../core/game';
import { type Change, pathText } from '../../core/diff';
import type { Ctx, EditorModule } from '../../core/module';
import { button, chooseFile, clear, download, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, type MenuItem, contextMenu, openMenu } from '../../ui/menu';
import { type Card, SLOTS, States, clock } from './shelf';
import type { StatesPart } from './game';
import { bookmark } from './keep';
import { whenFree } from '../../ui/press';
import { isKey } from '../../core/keys';

/** Testzustände: ganze Lagen sichern und genau so wiederherstellen. */
export default { id: 'states', title: 'Testzustände', setup(ctx) {
  const states = new States(ctx), { game, dialogs } = ctx, running = () => !!game.kit?.session, part = () => game.kit?.part<StatesPart>('states'), fail = (e: unknown) => ctx.log('error', e instanceof Error ? e.message : String(e));
  // Eingriffe des Editors gehören in den Mitschnitt; geänderte Abschnitte können Register und Karte verändern
  ctx.history.bus.on('change', () => part()?.touched()); ctx.commands.heard.add(() => part()?.touched()); ctx.project.bus.on('section', () => part()?.renamed());

  // Ein versehentlicher Szenenwechsel (Strg+R!) kostet nichts: Rückgängig bringt die Lage davor zurück.
  game.leaving.add(() => { const done = bookmark(ctx); return () => done(`Szene wechseln: ${placeName(game.need()) || 'Hauptmenü'}`); });

  const label = { name: 'name', type: 'string' as const, options: () => states.cards.map((c) => c.name), hint: 'Name oder Kennung' }, slot = { name: 'platz', type: 'integer' as const, min: 1, max: SLOTS };
  const commands: Command[] = [
    { id: 'state.capture', title: 'Lage als Testzustand sichern …', group: 'Testzustände', key: 'Ctrl+Shift+D', always: true, when: running, args: [{ name: 'name', type: 'string', optional: true }], run: (name?: string) => states.saveNew(name) },
    { id: 'state.restore', title: 'Testzustand laden', group: 'Testzustände', args: [label], run: (n: string) => states.load(states.find(n).id) },
    { id: 'state.quickSave', title: 'Schnellplatz sichern', group: 'Testzustände', args: [slot], when: running, run: async (n: number) => { await states.quickSave(n); } },
    { id: 'state.quickLoad', title: 'Schnellplatz laden', group: 'Testzustände', args: [slot], run: (n: number) => states.quickLoad(n) },
    { id: 'state.list', title: 'Testzustände auflisten', group: 'Testzustände', run: async () => { await states.refresh(); return states.cards.map((c) => ({ id: c.id, name: c.name })); } },
    { id: 'state.compare', title: 'Zwei Testzustände vergleichen', group: 'Testzustände', args: [label, { ...label, name: 'mit', optional: true, hint: 'fehlt = die jetzige Lage' }], run: async (a: string, b?: string) => { const l = await states.compare(states.find(a).id, b ? states.find(b).id : null); showChanges(ctx, `${a} → ${b ?? 'jetzt'}`, l); return `${l.length} Unterschiede`; } },
    { id: 'state.checksum', title: 'Prüfsumme der laufenden Welt', group: 'Testzustände', when: running, run: () => states.part().sum() },
    { id: 'state.delete', title: 'Testzustand löschen', group: 'Testzustände', args: [label], run: (n: string) => states.remove(states.find(n).id) },
    ...Array.from({ length: SLOTS }, (_, i): Command[] => [
      { id: `state.save${i + 1}`, title: `Schnellplatz ${i + 1} sichern`, group: 'Schnellplätze', key: `Ctrl+${i + 1}`, always: true, when: running, run: async () => { await states.quickSave(i + 1); } },
      { id: `state.load${i + 1}`, title: `Schnellplatz ${i + 1} laden`, group: 'Schnellplätze', key: String(i + 1), when: () => states.slots.has(i + 1), run: async () => { await states.quickLoad(i + 1); } },
    ]).flat(),
  ];
  ctx.menu('Szene/Testzustände', () => [{ label: 'Lage sichern …', icon: 'save', key: 'Ctrl+Shift+D', disabled: !running(), run: () => void states.saveNew().catch(fail) }, { label: 'Alle ansehen', icon: 'pin', run: () => ctx.dock.open('states') }, ...(states.slots.size ? [LINE] : []), ...[...states.slots].sort((a, b) => a[0] - b[0]).map(([n, s]) => ({ label: `${n}: ${s.card.name}`, key: String(n), run: () => void states.quickLoad(n).catch(fail) }))]);

  return { commands, panels: [{ id: 'states', title: 'Testzustände', icon: 'pin', group: 'analyse', home: 'right', min: { w: 240, h: 160 }, mount(host, view) {
    const when = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' }), slots = h('div.st-slots', { role: 'list', 'aria-label': 'Schnellplätze' }), list = h('div.st-list'), busy = h('div.st-busy', { role: 'status' }), find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Suchen …', 'aria-label': 'Testzustände suchen' }); let picked: string | null = null;
    const save = button('Lage sichern', () => void states.saveNew().catch(fail), { icon: 'save', primary: true, title: 'Sichert Welt, Gegner, Auftrag, Wanderer und Kamera (Strg+Umschalt+D)' });
    host.append(h('div.ed-bar-row', save, find, iconButton('import', 'Aus Datei laden …', () => void (async () => { const f = await chooseFile('.json,application/json'); if (f) await states.import(await f.text(), f.name); })().catch(fail))), busy, h('div.ed-scroll', h('div.st-head', 'Schnellplätze', h('small', 'Strg+1–9 sichern, 1–9 laden')), slots, h('div.st-head', 'Gesichert'), list));
    const about = (c: Card) => { const m = c.meta, k = game.kit; if (!m) return c.far ? 'auf dem Server' : 'wird gelesen …'; const q = m.quest && k?.catalog.quests.find((x) => x.id === m.quest)?.name, place = m.region === 'hub' ? 'Zuflucht' : k?.catalog.regions.find((r) => r.id === m.region)?.name ?? m.region; return [q ?? place, `${m.hero}, Level ${m.level}`, m.foes ? `${m.foes} Gegner` : '', clock(m.time)].filter(Boolean).join(' · '); };
    const rename = async (c: Card) => { const n = await dialogs.prompt({ title: 'Testzustand umbenennen', label: 'Name', value: c.name }); if (n) await states.rename(c.id, n); }, note = async (c: Card) => { const area = h<HTMLTextAreaElement>('textarea.ed-in', { rows: '5', autofocus: true, 'aria-label': 'Notiz', placeholder: 'Was ist hier zu prüfen?' }); area.value = c.note; await dialogs.show(`Notiz zu „${c.name}“`, (close) => [area, h('div.ed-row.end', button('Abbrechen', close), button('Speichern', () => { close(); void states.annotate(c.id, area.value.trim()).catch(fail); }, { primary: true }))]); };
    const drop = async (c: Card) => { await states.remove(c.id); dialogs.toast(`„${c.name}“ gelöscht. Strg+Z holt ihn zurück.`); };
    const show = async (a: string, b: string | null, title: string) => showChanges(ctx, title, await states.compare(a, b));
    const menu = (c: Card): MenuItem[] => [{ label: 'Laden', icon: 'play', run: () => void states.load(c.id).catch(fail) }, { label: 'Mit der jetzigen Lage vergleichen', icon: 'search', disabled: !running(), run: () => void show(c.id, null, `${c.name} → jetzt`).catch(fail) }, picked && picked !== c.id ? { label: `Vergleichen mit „${states.cards.find((x) => x.id === picked)?.name ?? ''}“`, run: () => { const p = picked!; picked = null; void show(p, c.id, `${states.find(p).name} → ${c.name}`).catch(fail); draw(); } } : { label: picked === c.id ? 'Vergleich abwählen' : 'Zum Vergleich vormerken', checked: picked === c.id, run: () => { picked = picked === c.id ? null : c.id; draw(); } }, LINE, { label: 'Umbenennen', icon: 'edit', run: () => void rename(c).catch(fail) }, { label: 'Notiz …', run: () => void note(c).catch(fail) }, { label: 'Verdoppeln', icon: 'copy', run: () => void states.duplicate(c.id).catch(fail) }, { label: 'Mit jetziger Lage überschreiben', disabled: !running(), run: () => void states.overwrite(c.id).then(() => dialogs.toast(`„${c.name}“ enthält jetzt die jetzige Lage. Strg+Z holt die alte zurück.`)).catch(fail) }, { label: 'Als Datei sichern', icon: 'export', run: () => void states.export(c.id).then((f) => download(`${f.name.replace(/[^\p{L}\p{N} _-]/gu, '')}.zustand.json`, f.text)).catch(fail) }, LINE, { label: 'Löschen', icon: 'trash', danger: true, run: () => void drop(c).catch(fail) }];
    const pic = (src: string) => (src ? h('img', { src, alt: '', draggable: 'false' }) : h('span.st-nopic', icon('pin')));
    const draw = () => {
      save.disabled = !running(); busy.textContent = states.busy; busy.hidden = !states.busy;
      clear(slots, ...Array.from({ length: SLOTS }, (_, i) => { const n = i + 1, s = states.slots.get(n), b = h<HTMLButtonElement>('button.st-slot', { type: 'button', role: 'listitem', class: s ? 'full' : '', title: s ? `${s.card.name}\nKlick lädt (${n}), Strg+${n} sichert neu, rechte Taste für mehr` : `Schnellplatz ${n}: Klick sichert die jetzige Lage (Strg+${n})`, disabled: !s && !running(), onclick: () => void (s ? states.quickLoad(n) : states.quickSave(n)).catch(fail) }, s ? pic(s.card.image) : icon('plus'), h('b', String(n)));
        contextMenu(b, () => (s ? [{ label: 'Laden', key: String(n), icon: 'play', run: () => void states.quickLoad(n).catch(fail) }, { label: 'Neu sichern', key: `Strg+${n}`, icon: 'save', disabled: !running(), run: () => void states.quickSave(n).catch(fail) }, { label: 'In die Liste übernehmen …', icon: 'pin', run: () => void (async () => { const name = await dialogs.prompt({ title: 'In die Liste übernehmen', label: 'Name', value: s.card.name }); if (name) await states.keepSlot(n, name); })().catch(fail) }, LINE, { label: 'Leeren', icon: 'trash', danger: true, run: () => void states.clearSlot(n).catch(fail) }] : [])); return b; }));
      const q = find.value.trim().toLowerCase(), l = states.cards.filter((c) => !q || `${c.name} ${c.note} ${about(c)}`.toLowerCase().includes(q));
      clear(list, l.length ? l.map((c) => { const e = h('div.st-card', { class: picked === c.id ? 'picked' : '', tabindex: '0', title: c.note || undefined, ondblclick: () => void states.load(c.id).catch(fail), onkeydown: (k: KeyboardEvent) => { if (k.target !== e) return; if (k.key === 'Enter') void states.load(c.id).catch(fail); else if (isKey(k, 'F2')) void rename(c).catch(fail); else if (isKey(k, 'Delete')) void drop(c).catch(fail); else return; k.preventDefault(); k.stopPropagation(); } }, pic(c.image), h('div.st-text', h('b', c.name), h('small', about(c)), c.note ? h('small.st-note', c.note) : null, h('small', when.format(c.savedAt))), h('div.st-acts', button('Laden', () => void states.load(c.id).catch(fail), { title: 'Diese Lage wiederherstellen (Doppelklick)' }), iconButton('more', 'Mehr', (ev) => openMenu(menu(c), ev.clientX, ev.clientY)))); contextMenu(e, () => menu(c)); return e; })
        : h('p.ed-empty', q ? 'Nichts gefunden.' : running() ? 'Noch nichts gesichert. „Lage sichern“ hält alles fest, was gerade geschieht: Gegner, Geschosse, Auftrag, Wanderer und Kamera. Später machst du genau dort weiter.' : 'Starte zuerst eine Szene. Dann hält „Lage sichern“ alles fest, was gerade geschieht.'));
    };
    const later = () => whenFree(host, draw); find.addEventListener('input', draw); view.tidy.add(states.on(later)); view.tidy.add(game.on('world', later)); view.tidy.add(game.bus.on('ready', later)); view.onVisible((on) => { if (on) void states.refresh().catch(fail); }); draw();
  } }] };
} } satisfies EditorModule;

const LIMIT = 400, NOISE = /(^|\.)(px|pz|pf|seq|navUntil|navX|navZ|restSeen|stuckAt|stuckX|stuckZ|holdAt|wayUntil|nextId|playedAt|playTime)$/;
const short = (v: unknown) => { if (v === undefined) return '–'; const s = typeof v === 'number' ? String(Number(v.toFixed(3))) : typeof v === 'string' ? v : JSON.stringify(v); return s.length > 90 ? `${s.slice(0, 90)} …` : s; };
/** Unterschiede zweier Stände, mit Suche; Rechenwerte der Wegfindung bleiben zunächst verborgen. */
export function showChanges(ctx: Ctx, title: string, l: Change[]): void {
  void ctx.dialogs.show(title, (close) => {
    const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Suchen, etwa hp oder Wolf', 'aria-label': 'Unterschiede durchsuchen', autofocus: true }), all = h<HTMLInputElement>('input', { type: 'checkbox' }), body = h('div.ed-scroll', { style: 'max-height:56vh' }), count = h('span.ed-dim');
    const draw = () => { const q = find.value.trim().toLowerCase(), rows = l.map((c) => ({ c, path: pathText(c.path) })).filter((r) => (all.checked || !NOISE.test(r.path)) && (!q || r.path.toLowerCase().includes(q))); count.textContent = `${rows.length} Unterschiede`; clear(body, rows.length ? h('table.ed-table.st-diff', h('tr', h('th', 'Stelle'), h('th', 'vorher'), h('th', 'nachher')), ...rows.slice(0, LIMIT).map(({ c, path }) => h('tr', h('td', path), h('td', short(c.from)), h('td', short(c.to)))), rows.length > LIMIT ? h('tr', h('td.ed-dim', { colspan: '3' }, `… ${rows.length - LIMIT} weitere, bitte suchen`)) : null) : h('p.ed-empty', l.length ? 'Nichts gefunden.' : 'Beide Stände sind gleich.')); };
    find.oninput = draw; all.onchange = draw; draw(); return [h('div.ed-row', find, h('label.ed-inline', { title: 'Auch Zwischenwerte der Wegfindung und Bewegung zeigen' }, all, 'alles')), body, h('div.ed-row.end', count, h('span.ed-grow'), button('Schließen', close))];
  }, true);
}
