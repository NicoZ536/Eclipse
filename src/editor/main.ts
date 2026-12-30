import { isDesk } from '../app/desk';
import { Commands } from './core/commands';
import { Docs, browserShelf, memoryShelf } from './core/docs';
import { GameLink } from './core/game';
import { History } from './core/history';
import { Keys } from './core/keys';
import { Logs } from './core/logs';
import { type Ctx, type EditorModule, GROUPS, type ToolButton } from './core/module';
import { prefs } from './core/prefs';
import { Project } from './core/project';
import { SceneIndex, Selection } from './core/scene';
import { checkAccess } from './shell/access';
import { shellCommands } from './shell/commands';
import { highlight } from './shell/highlight';
import { Layouts } from './shell/layouts';
import { historyPanel, inspector } from './shell/panels';
import { Viewport } from './shell/viewport';
import { createDialogs } from './ui/dialogs';
import { clear, h, iconButton } from './ui/dom';
import { Dock } from './ui/dock';
import { LINE, type MenuItem, openMenu } from './ui/menu';

const MODULES = import.meta.glob<{ default: EditorModule }>('./modules/*/index.ts', { eager: true });
const root = document.getElementById('editor')!;

async function start() {
  const access = await checkAccess(isDesk()); if (!access.ok) { clear(root, h('p.ed-start', h('b', access.why), h('a', { href: './' }, 'Zum Spiel'))); return; }
  const dialogs = createDialogs(), logs = new Logs(), history = new History(), commands = new Commands(), docs = new Docs(window.indexedDB ? browserShelf() : memoryShelf(), access.remote), project = new Project(docs, history), selection = new Selection(), scene = new SceneIndex(), dock = new Dock();
  const frame = h<HTMLIFrameElement>('iframe', { title: 'Laufendes Spiel', allow: 'autoplay; fullscreen; gamepad' }), game = new GameLink(frame, new URL('editor-spiel.html', document.baseURI).href);
  const menus: { path: string; items: () => MenuItem[] }[] = [], tools: ToolButton[] = [];
  const log: Ctx['log'] = (level, text, detail) => { logs.add(level, text, 'Editor', detail); if (level === 'error') dialogs.toast(text, 'bad'); }, failed = (e: unknown) => log('error', e instanceof Error ? e.message : String(e), e), keys = new Keys(commands, failed); keys.playing = () => game.mode === 'play'; keys.custom = prefs.now.keys;
  const ctx: Ctx = { game, scene, selection, history, project, commands, keys, docs, dock, dialogs, logs, log, menu: (path, items) => void menus.push({ path, items }), tool: (t) => void tools.push(t) };
  addEventListener('error', (e) => { if (!e.message.startsWith('ResizeObserver loop')) /* nur ein Hinweis des Browsers: Er misst im nächsten Bild weiter */ logs.add('error', e.message, 'Editor', e.error); }); addEventListener('unhandledrejection', (e) => failed(e.reason));

  const viewport = new Viewport(ctx), layouts = new Layouts(ctx); ctx.viewport = viewport; highlight(ctx);
  dock.add({ id: 'viewport', title: 'Spiel', icon: 'gameplay', group: 'scene', home: 'center', min: { w: 320, h: 200 }, mount: (el, v) => viewport.mount(el, v) }); dock.add(inspector(ctx)); dock.add(historyPanel(ctx)); commands.add(...shellCommands(ctx, viewport, layouts));
  // Ein fehlerhaftes Modul nimmt nur seine eigenen Fenster mit.
  for (const [path, m] of Object.entries(MODULES)) { try { const add = m.default.setup(ctx); for (const p of add?.panels ?? []) dock.add(p); commands.add(...(add?.commands ?? [])); } catch (e) { console.error(path, e); logs.add('error', `Modul „${m.default?.title ?? path}“ startet nicht: ${e instanceof Error ? e.message : e}`, 'Editor', e); } }

  const run = (id: string, ...a: unknown[]) => void commands.run(id, ...a).catch(failed), item = (id: string, icon?: string): MenuItem => { const c = commands.get(id)!; return { label: c.title, icon, key: keys.of(c), disabled: c.when ? !c.when() : false, run: () => run(id) }; };
  const BAR: Record<string, () => MenuItem[]> = {
    Projekt: () => [item('project.new', 'plus'), item('project.open', 'open'), item('project.save', 'save'), item('project.saveAs'), LINE, item('project.export', 'export'), item('project.import', 'import'), LINE, item('editor.leave', 'close')],
    Bearbeiten: () => [item('edit.undo', 'undo'), item('edit.redo', 'redo'), LINE, item('edit.deselect')],
    Szene: () => [item('scene.choose', 'open'), item('scene.hub'), LINE, item('scene.restart', 'reload'), item('scene.reload'), LINE, item('game.togglePause', 'pause'), item('game.step', 'step')],
    Ansicht: () => [item('view.toggleMode', 'gameplay'), item('view.toggleFree', 'camera'), item('view.focus', 'search'), item('view.toggleUi', 'eye')], Objekt: () => [],
    Fenster: () => [...Object.entries(GROUPS).flatMap(([g, label]): MenuItem[] => { const l = dock.panels.filter((p) => p.group === g); return l.length ? [{ label, items: l.map((p) => ({ label: p.title, icon: p.icon, checked: dock.isOpen(p.id), run: () => dock.toggle(p.id) })) }] : []; }), LINE, { label: 'Anordnung', icon: 'layout', items: () => layouts.menu() }, item('window.maximize', 'maximize'), item('window.reset')],
    Hilfe: () => [item('editor.search', 'search'), { label: 'Tastenkürzel', icon: 'info', run: () => showKeys(ctx) }],
  };
  const fill = (top: string): MenuItem[] => { const out = BAR[top]?.() ?? [], subs = new Map<string, MenuItem[]>(); let first = true; for (const m of menus) { const [t, sub] = m.path.split('/'); if (t !== top) continue; if (sub) { let l = subs.get(sub); if (!l) { subs.set(sub, (l = [])); if (first && out.length) out.push(LINE); first = false; out.push({ label: sub, items: l }); } l.push(...m.items()); } else { if (first && out.length) out.push(LINE); first = false; out.push(...m.items()); } } return out; };
  const bar = h('nav.ed-menubar', { 'aria-label': 'Menüleiste' }, h('span.ed-brand', 'Debugging-Modus')); const tops = [...new Set([...Object.keys(BAR).slice(0, -2), ...menus.map((m) => m.path.split('/')[0]!), 'Fenster', 'Hilfe'])]; if (!menus.some((m) => m.path.startsWith('Objekt'))) tops.splice(tops.indexOf('Objekt'), 1);
  for (const t of tops) { const b = h<HTMLButtonElement>('button', { type: 'button', 'aria-haspopup': 'menu' }, t), show = () => { const r = b.getBoundingClientRect(); openMenu(fill(t), r.left, r.bottom + 2); }; b.addEventListener('click', show); b.addEventListener('pointerenter', () => { if (document.querySelector('.ed-menu')) show(); }); bar.append(b); }
  bar.append(h('span.ed-grow'), h('button.ed-find', { type: 'button', onclick: () => run('editor.search') }, 'Suchen …', h('span.ed-grow'), h('kbd', 'Strg+P')));

  const toolbar = h('div.ed-toolbar', { role: 'toolbar', 'aria-label': 'Werkzeuge' }), drawTools = () => { let group = ''; clear(toolbar, ...tools.flatMap((t) => { const c = commands.get(t.command), sep = group && group !== t.group ? [h('hr')] : []; group = t.group; return [...sep, iconButton(t.icon, `${t.title}${c && keys.of(c) ? ` (${keys.of(c)})` : ''}`, () => { run(t.command); drawTools(); }, { active: t.active?.() })]; })); }; ctx.refreshTools = drawTools;
  const status = h('footer.ed-status'), last = h('button', { type: 'button', title: 'In der Konsole ansehen', onclick: () => { if (dock.has('console')) dock.open('console'); } }), about = h('span'), store = h('span.ed-dim'); status.append(about, store, h('span.ed-grow'), last);
  const drawStatus = () => { about.textContent = `${project.name}${project.dirty ? ' •' : ''}`; about.title = project.dirty ? 'Ungespeicherte Änderungen' : 'Gespeichert'; document.title = `${project.dirty ? '• ' : ''}${project.name} · Debugging-Modus`; }; project.bus.on('state', drawStatus); drawStatus(); store.textContent = access.remote ? 'Ablage: Server und dieser Rechner' : 'Ablage: nur dieser Rechner';
  logs.on((l) => { last.textContent = l ? l.text : ''; last.className = l?.level ?? ''; });
  clear(root, bar, toolbar, dock.el, status); root.append(viewport.stage); /* in derselben Ebene wie die Fenster: Sonst läge das Bild des Spiels über jedem schwebenden */ drawTools(); layouts.start(); keys.attach(window); game.bus.on('mode', drawTools);

  // Abschnitte des Projekts wirken sofort im laufenden Spiel, nach einem Neuladen des Rahmens wieder alle.
  const send = (id: string) => game.kit?.pack.set(id, project.raw<object>(id)); project.bus.on('section', (e) => send(e.id)); game.bus.on('ready', () => { for (const id of project.ids) send(id); });
  game.on('fault', (f) => /ResizeObserver/.test(f.message) || logs.add('error', f.message, 'Spiel', f.stack));
  addEventListener('beforeunload', (e) => { if (project.dirty) e.preventDefault(); });
  // Sicherung auf diesem Rechner, damit ein Absturz höchstens ein paar Sekunden kostet
  let saving = false, savedAt = Date.now(); setInterval(() => { if (project.dirty && !saving && Date.now() - savedAt >= prefs.now.backup * 1000) { saving = true; savedAt = Date.now(); project.save({ local: true }).catch((e) => logs.add('warn', `Sicherung auf diesem Rechner fehlgeschlagen: ${e.message}`, 'Editor')).finally(() => { saving = false; }); } }, 1000);
  if (import.meta.env.DEV) (window as unknown as { __editor: Ctx }).__editor = ctx;
  await game.load(); logs.add('info', 'Das Spiel ist bereit.', 'Editor');
}
function showKeys(ctx: Ctx) {
  const by = new Map<string, [string, string][]>(); for (const c of ctx.commands.all) { const k = ctx.keys.of(c); if (k) by.set(c.group, [...(by.get(c.group) ?? []), [k, c.title]]); }
  by.set('Im Bild', [['Rechte Taste + ziehen', 'Umsehen, dabei WASD und QE zum Fliegen'], ['Mittlere Taste + ziehen', 'Verschieben'], ['Alt + linke Taste', 'Um die Auswahl kreisen'], ['Mausrad', 'Heran und zurück']]);
  void ctx.dialogs.show('Tastenkürzel', () => h('div.ed-scroll', { style: 'max-height:70vh' }, ...[...by].map(([g, l]) => h('section', h('b', g), h('table.ed-table', ...l.map(([k, t]) => h('tr', h('td', { style: 'width:220px' }, h('kbd', k)), h('td', t))))))), true);
}
start().catch((e) => { console.error(e); clear(root, h('p.ed-start', h('b', 'Der Editor startet nicht.'), e instanceof Error ? e.message : String(e))); });
