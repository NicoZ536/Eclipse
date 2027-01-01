import { type SearchItem, searchSources } from './core/search';
import { isDesk } from '../app/desk';
import { Commands } from './core/commands';
import { Docs, browserShelf, memoryShelf } from './core/docs';
import { GameLink } from './core/game';
import { History } from './core/history';
import { Keys, chordText } from './core/keys';
import { Logs } from './core/logs';
import { type Ctx, type EditorModule, GROUPS, type PanelDef, type ToolButton } from './core/module';
import { prefs } from './core/prefs';
import { Project } from './core/project';
import { SceneIndex, Selection } from './core/scene';
import { checkAccess } from './shell/access';
import { shellCommands } from './shell/commands';
import { highlight } from './shell/highlight';
import { Layouts } from './shell/layouts';
import { historyPanel, inspector } from './shell/panels';
import { Welcome } from './shell/start';
import { WhatIs } from './shell/whatis';
import { everyday } from './shell/everyday';
import { tips } from './shell/tips';
import { toolbar } from './shell/toolbar';
import { howTo } from './shell/navigate/bar';
import { Viewport } from './shell/viewport';
import { WAYS } from './shell/ways';
import { explained } from './shell/words';
import { createDialogs } from './ui/dialogs';
import { button, clear, h, keyed } from './ui/dom';
import { Dock } from './ui/dock';
import { icon } from './ui/icons';
import { LINE, type MenuItem, openMenu } from './ui/menu';
import { watchPress } from './ui/press';
import { SAFARI, ctrlClick, mac } from './core/mac';
import { pinchAsWheel } from './core/wheel';

const MODULES = import.meta.glob<{ default: EditorModule }>('./modules/*/index.ts', { eager: true });
const root = document.getElementById('editor')!;

async function start() {
  const access = await checkAccess(isDesk()); if (!access.ok) { clear(root, h('p.ed-start', h('b', access.why), h('a', { href: './' }, 'Zum Spiel'))); return; }
  const dialogs = createDialogs(), logs = new Logs(), history = new History(), commands = new Commands(), docs = new Docs(window.indexedDB ? browserShelf() : memoryShelf(), access.remote), project = new Project(docs, history), selection = new Selection(), scene = new SceneIndex(), dock = new Dock();
  const frame = h<HTMLIFrameElement>('iframe', { title: 'Laufendes Spiel', allow: 'autoplay; fullscreen; gamepad' }), game = new GameLink(frame, new URL('editor-spiel.html', document.baseURI).href);
  const menus: { path: string; items: () => MenuItem[] }[] = [], tools: ToolButton[] = [];
  const log: Ctx['log'] = (level, text, detail) => { logs.add(level, text, 'Editor', detail); if (level === 'error') dialogs.toast(text, 'bad'); }, failed = (e: unknown) => log('error', e instanceof Error ? e.message : String(e), e), keys = new Keys(commands, failed); keys.playing = () => game.mode === 'play'; commands.why = (c) => (!game.kit ? ' Das Spiel lädt noch.' : !game.kit.world && !/^(edit|project|history)\./.test(c.id) ? ' Dafür muss eine Szene laufen.' : /^(object|camera|path)\./.test(c.id) && !selection.all.length ? ' Wähle zuerst ein Objekt.' : ''); keys.custom = prefs.now.keys; history.world = () => game.kit?.world ?? null;
  const ctx: Ctx = { game, scene, selection, history, project, commands, keys, docs, dock, dialogs, logs, log, menu: (path, items) => void menus.push({ path, items }), tool: (t) => void tools.push(t) };
  addEventListener('error', (e) => { if (!e.message.startsWith('ResizeObserver loop')) /* nur ein Hinweis des Browsers: Er misst im nächsten Bild weiter */ logs.add('error', e.message, 'Editor', e.error); }); addEventListener('unhandledrejection', (e) => failed(e.reason));

  const viewport = new Viewport(ctx), layouts = new Layouts(ctx); ctx.viewport = viewport; highlight(ctx); tips(); watchPress(); pinchAsWheel(window); if (mac) ctrlClick(window);
  dock.add(explained({ id: 'viewport', title: 'Spiel', icon: 'gameplay', group: 'scene', home: 'center', min: { w: 320, h: 200 }, mount: (el, v) => viewport.mount(el, v) })); dock.add(explained(inspector(ctx))); dock.add(explained(historyPanel(ctx))); commands.add(...shellCommands(ctx, viewport, layouts));
  const welcome = new Welcome(ctx, layouts); dock.add(explained(welcome.panel())); const helped = (p: PanelDef): PanelDef => { const w = WAYS.find((x) => x.panel === p.id); return w ? { ...p, help: () => void welcome.go(w) } : p; }; commands.add(...welcome.commands(), ...new WhatIs(ctx).commands()); everyday(ctx);
  // Ein fehlerhaftes Modul nimmt nur seine eigenen Fenster mit.
  for (const [path, m] of Object.entries(MODULES)) { try { const add = m.default.setup(ctx); for (const p of add?.panels ?? []) dock.add(helped(explained(p))); commands.add(...(add?.commands ?? [])); } catch (e) { console.error(path, e); logs.add('error', `Modul „${m.default?.title ?? path}“ startet nicht: ${e instanceof Error ? e.message : e}`, 'Editor', e); } }

  const run = (id: string, ...a: unknown[]) => void commands.run(id, ...a).catch(failed), item = (id: string, icon?: string): MenuItem => { const c = commands.get(id)!; return { label: c.title, icon, key: keys.of(c), disabled: c.when ? !c.when() : false, run: () => run(id) }; };
  const BAR: Record<string, () => MenuItem[]> = {
    Projekt: () => [item('project.new', 'plus'), item('project.open', 'open'), item('project.save', 'save'), item('project.saveAs'), LINE, item('project.export', 'export'), item('project.import', 'import'), LINE, item('editor.leave', 'close')],
    Bearbeiten: () => [item('edit.undo', 'undo'), item('edit.redo', 'redo'), LINE, item('edit.deselect')],
    Szene: () => [item('scene.choose', 'open'), item('scene.hub'), LINE, item('scene.restart', 'reload'), item('scene.reload'), LINE, item('game.togglePause', 'pause'), item('game.step', 'step')],
    Ansicht: () => [item('view.toggleMode', 'gameplay'), item('view.toggleFree', 'camera'), item('view.focus', 'search'), item('view.all', 'all'), item('view.back', 'undo'), { label: 'Blick von …', icon: 'cube', items: () => [...['front', 'behind', 'left', 'right', 'top', 'bottom'].map((s) => item(`view.${s}`)), LINE, item('view.flat')] }, { label: 'Kamera und Anfasser', icon: 'settings', items: () => [item('view.saveView', 'star'), item('editor.camera', 'settings'), { ...item('view.navBar', 'eye'), label: 'Leiste und Würfel im Bild', checked: prefs.now.nav.bar }] }, item('view.toggleUi', 'eye')], Objekt: () => [],
    Fenster: () => [...Object.entries(GROUPS).flatMap(([g, label]): MenuItem[] => { const l = dock.panels.filter((p) => p.group === g); return l.length ? [{ label, items: l.map((p) => ({ label: p.title, icon: p.icon, hint: p.hint, checked: dock.isOpen(p.id), run: () => dock.toggle(p.id) })) }] : []; }), LINE, { label: 'Anordnung', icon: 'layout', items: () => layouts.menu() }, item('window.maximize', 'maximize'), item('window.reset')],
    Hilfe: () => [item('help.start', 'info'), item('help.tour', 'play'), { label: 'Anleitungen', icon: 'script', items: WAYS.map((w) => ({ label: w.title, icon: w.icon, hint: w.note, run: () => void welcome.go(w) })) }, LINE, item('help.what', 'info'), item('editor.search', 'search'), { label: 'Tastenkürzel', icon: 'info', run: () => showKeys(ctx, run) }],
  };
  const fill = (top: string): MenuItem[] => { const out = BAR[top]?.() ?? [], subs = new Map<string, MenuItem[]>(); let first = true; for (const m of menus) { const [t, sub] = m.path.split('/'); if (t !== top) continue; if (sub) { let l = subs.get(sub); if (!l) { subs.set(sub, (l = [])); if (first && out.length) out.push(LINE); first = false; out.push({ label: sub, items: l }); } l.push(...m.items()); } else { if (first && out.length) out.push(LINE); first = false; out.push(...m.items()); } } return out; };
  const bar = h('nav.ed-menubar', { 'aria-label': 'Menüleiste' }, h('span.ed-brand', 'Debugging-Modus')); const tops = [...new Set([...Object.keys(BAR).slice(0, -2), ...menus.map((m) => m.path.split('/')[0]!), 'Fenster', 'Hilfe'])]; if (!menus.some((m) => m.path.startsWith('Objekt'))) tops.splice(tops.indexOf('Objekt'), 1);
  /* Was in einem Menü steht, findet auch die Suche; gibt es dazu schon einen Befehl oder ein Fenster gleichen Namens, gilt dieser */ const listed = (l: readonly MenuItem[], note: string, deep = true): SearchItem[] => l.flatMap((m): SearchItem[] => (m.label === LINE.label || m.disabled ? [] : m.run ? [{ label: m.label, note, icon: m.icon ?? 'info', words: m.hint, lead: 2, spare: true, run: m.run }] : deep && m.items ? listed(typeof m.items === 'function' ? m.items() : m.items, `${note} › ${m.label}`, false) : [])); searchSources.set('menu', () => tops.filter((t) => t !== 'Fenster').flatMap((t) => listed(fill(t), `Menü ${t}`)));
  bar.addEventListener('keydown', (e) => { const l = [...bar.querySelectorAll<HTMLElement>('button')], i = l.indexOf(document.activeElement as HTMLElement); if (i < 0 || !/^Arrow(Left|Right|Down)$/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'ArrowDown') l[i]!.click(); else l[(i + (e.key === 'ArrowLeft' ? -1 : 1) + l.length) % l.length]!.focus(); });
  for (const t of tops) { const b = h<HTMLButtonElement>('button', { type: 'button', 'aria-haspopup': 'menu', 'data-top': t }, t), show = () => { const r = b.getBoundingClientRect(); for (const x of bar.querySelectorAll('.on')) x.classList.remove('on'); b.focus({ preventScroll: true }); openMenu(fill(t), r.left, r.bottom + 2, 0, (way) => { const l = [...bar.querySelectorAll<HTMLElement>('button[aria-haspopup]')]; l[(l.indexOf(b) + way + l.length) % l.length]!.click(); }); }; b.addEventListener('click', show); b.addEventListener('pointerenter', () => { if (document.querySelector('.ed-menu')) show(); }); bar.append(b); }
  const arrange = h<HTMLButtonElement>('button.ed-arrange', { type: 'button', 'aria-haspopup': 'menu', title: 'Fertige und eigene Anordnungen der Fenster', onclick: () => { const r = arrange.getBoundingClientRect(); openMenu(layouts.menu(), r.left, r.bottom + 2); } }, icon('layout'), h('span', 'Anordnung')); bar.append(h('span.ed-grow'), h('button.ed-ask', { type: 'button', 'aria-label': 'Was ist das?', title: 'Was ist das? Danach irgendetwas anklicken: Es wird erklärt (Umschalt+F1)', onclick: () => run('help.what') }, icon('info'), h('span', 'Was ist das?')), arrange, h('button.ed-find', { type: 'button', onclick: () => run('editor.search') }, 'Suchen …', h('span.ed-grow'), h('kbd', 'Strg+P')));

  const bench = toolbar(ctx, tools, run), drawTools = bench.draw; ctx.refreshTools = drawTools;
  const status = h('footer.ed-status'), last = h('button', { type: 'button', title: 'In der Konsole ansehen', onclick: () => { if (dock.has('console')) dock.open('console'); } }), about = h('button.ed-status-project', { type: 'button', onclick: () => run(project.dirty || !project.savedAt ? 'project.save' : 'project.settings') }), store = h('span.ed-dim'); status.append(about, store, h('span.ed-grow'), last);
  const drawStatus = () => { about.textContent = `${project.name}${project.dirty ? ' •' : ''}`; about.title = keyed(project.dirty ? 'Ungespeicherte Änderungen. Klick speichert (Strg+S)' : project.savedAt ? 'Gespeichert. Klick öffnet die Projekteinstellungen' : 'Noch nicht gespeichert. Klick speichert (Strg+S)'); document.title = `${project.dirty ? '• ' : ''}${project.name} · Debugging-Modus`; }; project.bus.on('state', drawStatus); drawStatus(); store.textContent = access.remote ? 'Ablage: Server und dieser Rechner' : 'Ablage: nur dieser Rechner'; if (!access.remote) { store.classList.add('warn'); store.title = `Kein Spielserver: Es gibt keine zweite Ablage.${SAFARI ? ' Safari löscht sie, wenn du den Editor sieben Tage nicht öffnest.' : ''} Sichere wichtige Projekte als Datei.`; }
  logs.on((l) => { /* Was das Spiel im Rahmen meldet, betrifft nicht das Projekt */ last.textContent = l ? (l.from === 'Spiel' ? `Im Spiel: ${l.text}` : l.text) : ''; last.className = l?.level ?? ''; });
  clear(root, bar, bench.el, dock.el, status); root.append(viewport.stage); /* in derselben Ebene wie die Fenster: Sonst läge das Bild des Spiels über jedem schwebenden */ drawTools(); layouts.start(); welcome.greet(); keys.attach(window); game.bus.on('mode', drawTools);

  // Abschnitte des Projekts wirken sofort im laufenden Spiel, nach einem Neuladen des Rahmens wieder alle.
  const send = (id: string) => game.kit?.pack.set(id, project.raw<object>(id)); project.bus.on('section', (e) => send(e.id)); game.bus.on('ready', () => { for (const id of project.ids) send(id); });
  game.on('fault', (f) => /ResizeObserver/.test(f.message) || logs.add('error', f.message, 'Spiel', f.stack));
  addEventListener('beforeunload', (e) => { if (!project.dirty) return; e.preventDefault(); /* ältere Safari fragen nur danach */ e.returnValue = 'x'; });
  // Sicherung auf diesem Rechner, damit ein Absturz höchstens ein paar Sekunden kostet
  let saving = false, savedAt = Date.now(); setInterval(() => { if (project.dirty && !saving && Date.now() - savedAt >= prefs.now.backup * 1000) { saving = true; savedAt = Date.now(); project.save({ local: true }).catch((e) => logs.add('warn', `Sicherung auf diesem Rechner fehlgeschlagen: ${e.message}`, 'Editor')).finally(() => { saving = false; }); } }, 1000);
  if (import.meta.env.DEV) (window as unknown as { __editor: Ctx }).__editor = ctx;
  await game.load(); logs.add('info', 'Das Spiel ist bereit.', 'Editor');
}
function showKeys(ctx: Ctx, run: (id: string, ...a: unknown[]) => void) {
  const by = new Map<string, [string, string][]>(); for (const c of ctx.commands.all) { const k = ctx.keys.of(c); if (k) by.set(c.group, [...(by.get(c.group) ?? []), [chordText(k), c.title]]); }
  by.set('Im Bild', [...howTo(), ['Umschalt + Klick', 'Zur Auswahl dazunehmen oder herausnehmen']]);
  by.set('Beim Ziehen an einem Anfasser', [[mac ? '⌥' : 'Alt', 'Zehnmal feiner'], [mac ? '⌘' : 'Strg', 'Am Raster einrasten, oder frei, wenn Einrasten an ist'], ['Zahl tippen', 'Genauer Weg, Winkel oder Faktor; Eingabe übernimmt, Rücktaste löscht'], ['Tab', 'Bei zwei Achsen zur nächsten Zahl'], ['Esc', 'Ziehen abbrechen']]);
  by.set('Fenster und Felder', [['Reiter ziehen', 'Fenster verschieben, teilen oder schweben lassen'], ['Doppelklick auf den Reiter', 'Fenster groß stellen'], ['← und → auf einem Reiter', 'Zum Nachbarn wechseln, Entf schließt'], ['Ziehen am Namen einer Zahl', 'Wert ändern, Umschalt grob, Alt fein'], ['Strg und +, Strg und −', 'Den ganzen Editor größer oder kleiner darstellen']]);
  const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Kürzel suchen: Speichern, Kamera …', 'aria-label': 'Kürzel suchen', autofocus: true }), list = h('div.ed-scroll', { style: 'height:60vh;margin-top:8px' }), draw = () => { const q = find.value.trim().toLowerCase(), hits = [...by].flatMap(([g, l]) => { const m = l.filter(([k, t]) => `${g} ${k} ${t}`.toLowerCase().includes(q)); return m.length ? [h('section', h('b', g), h('table.ed-table', ...m.map(([k, t]) => h('tr', h('td', { style: 'width:230px' }, h('kbd', k)), h('td', t)))))] : []; }); clear(list, hits.length ? hits : h('p.ed-empty', 'Kein Kürzel gefunden.')); }; find.addEventListener('input', draw); draw();
  void ctx.dialogs.show('Tastenkürzel', (close) => [find, list, h('div.ed-row.end', button('Kürzel ändern …', () => { close(); run('settings.keys'); }), h('span.ed-grow'), button('Schließen', close))], true);
}
start().catch((e) => { console.error(e); clear(root, h('p.ed-start', h('b', 'Der Editor startet nicht.'), e instanceof Error ? e.message : String(e))); });
