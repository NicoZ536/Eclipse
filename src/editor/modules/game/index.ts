import './eigenes.css';
import { Builder } from '../../../pack/shape/game/build';
import type { Script } from '../../../pack/shape/scripts';
import type { Command } from '../../core/commands';
import type { EditorModule } from '../../core/module';
import { type Linked, linkSources, searchSources } from '../../core/search';
import { ownItems } from './find';
import { nameValues } from './saying';
import type { PickItem } from '../../ui/picker';
import { ownBlocks } from '../scripting/realm';
import { cardDef } from '../../../pack/shape/game/cards';
import { controlsPanel } from './controls';
import { exportPanel } from './export';
import { fieldPanel } from './field';
import { Glass } from './glass';
import { menusPanel } from './menus';
import { Desk, OWN_COMMANDS, OWN_PANELS, freshId } from './model';
import { motionsPanel } from './motions';
import { newGame } from './new';
import { rulesPanel } from './rules';
import { textsPanel } from './texts';
import { thingPanel } from './thing';

/** Spielrahmen und eigene Spiele: Spielfeld, Dinge, Regeln, Fenster, Steuerung, Texte, Ausgabe. Beschreibung: docs/debugging/engine-h5.md */
export default { id: 'game', title: 'Eigene Spiele und Spielrahmen', setup(ctx) {
  const d = new Desk(ctx), glass = new Glass('Spielfeld des eigenen Spiels'), glass2 = new Glass('Fensterbaukasten'), { commands: cmds, dock, game } = ctx;
  d.open = async () => (d.shop ??= await glass.open());
  const script = (name: string, owner: string, build: (b: Builder) => void): Script => { const b = new Builder(freshId('s'), name, owner ? { kind: 'object', id: owner } : { kind: 'game' }); build(b); return b.script; }, thing = () => d.thing || (d.game.data.things[0]?.id ?? '');
  const group = (g: string, l: [string, string][]): PickItem[] => l.map(([value, label]) => ({ value, label, group: g }));
  ownBlocks.game = {
    owners: () => [{ value: '', label: 'Das ganze Spiel', icon: 'gameplay' }, ...d.game.data.things.map((t) => ({ value: t.id, label: t.name, group: 'Jedes Exemplar von', color: t.look.color }))],
    targets: (p) => { const g = d.game.data; return [...(p.value === '' ? group('Allgemein', [['', p.hint?.replace(/^leer = /, '') ?? 'egal']]) : []), ...group('Allgemein', d.shop ? d.shop.targets.map(([a, b]): [string, string] => [a, b]) : []), ...(p.type === 'place' ? [{ value: 'start', label: 'Startplatz', group: 'Spielfeld' }, ...g.levels.flatMap((l) => l.paths.map((w) => ({ value: `path:${w.id}`, label: `Anfang von „${w.name}“`, group: l.name })))] : []), ...g.levels.flatMap((l) => l.items.filter((i) => i.name).map((i) => ({ value: `item:${i.id}`, label: i.name!, group: l.name }))), ...g.things.map((t) => ({ value: `kind:${t.id}`, label: `alle: ${t.name}`, group: 'Dinge', color: t.look.color }))]; },
    templates: [
      { id: 'leer', title: 'Leere Blaupause', text: 'Beginnt mit „Spielstart“, der Rest gehört dir.', icon: 'script', make: () => script('Neue Blaupause', '', (b) => { b.on('start'); }) },
      { id: 'taste', title: 'Taste löst etwas aus', text: 'Eine Aktion der Steuerung zeigt einen Hinweis.', icon: 'gameplay', make: () => script('Taste', '', (b) => { b.on('g_action', { name: d.controls.data.actions[0]?.id ?? '' }).do('hint', { text: 'Gedrückt!' }); }) },
      { id: 'beruehrt', title: 'Etwas wird berührt', text: 'Zählt Punkte, spielt einen Klang und lässt das Ding verschwinden.', icon: 'chest', make: () => script('Berührt', thing(), (b) => { b.on('touched', { by: 'heroes' }).do('g_change', { name: 'punkte', by: 1 }).do('sound', { name: 'coin' }).do('remove', { who: 'self' }); }) },
      { id: 'takt', title: 'Immer wieder', text: 'Alle paar Sekunden erscheint etwas.', icon: 'history', make: () => script('Immer wieder', '', (b) => { b.on('timer', { after: 5, repeat: true }).do('spawn', { kind: thing(), n: 1, at: 'start', spread: 4 }); }) },
      { id: 'wert', title: 'Ab einem Wert', text: 'Bei zehn Punkten ist gewonnen.', icon: 'check', make: () => script('Ab zehn Punkten', '', (b) => { b.on('g_reached', { name: 'punkte', op: 'ge', n: 10 }).do('g_win', { text: 'Geschafft!' }); }) },
    ],
  };

  // ---- Eigenes Spiel oder Eclipse: Der Editor zeigt nur, was gerade einen Sinn hat
  let before: string | null = null; const dress = (own: boolean) => {
    document.documentElement.classList.toggle('ed-own', own); ownBlocks.open = own; ownBlocks.part = null; cmds.only = own ? (c) => OWN_COMMANDS.test(c.id) : null;
    if (own) { before = JSON.stringify(dock.layout); dock.only = (id) => OWN_PANELS.has(id); void cmds.run('window.preset', 'game').catch(() => {}); if (game.kit) { game.mode = 'edit'; game.kit.clock.paused = true; game.kit.asleep = true; } void d.open().then((s) => { if (!d.own) return; ownBlocks.part = s.blocks(() => d.sections()); for (const f of ownBlocks.changed) f(); }).catch((e: Error) => ctx.log('error', e.message)); }
    else { dock.only = null; if (before) { try { dock.use(JSON.parse(before)); } catch { void cmds.run('window.reset').catch(() => {}); } } before = null; d.shop?.stop(); if (game.kit) { game.kit.asleep = false; game.kit.clock.paused = false; } }
    /* Eclipse ruht: Sein Rahmen bekommt keine Bilder mehr, sein Klang schweigt */ game.frame.style.visibility = own ? 'hidden' : ''; hush(own); for (const f of ownBlocks.changed) f(); ctx.refreshTools?.();
  };
  const hush = (on: boolean) => { const c = (game.kit?.audio as unknown as { ctx?: AudioContext | null } | undefined)?.ctx; if (c) void (on ? c.suspend() : c.resume()).catch(() => {}); };
  d.bus.on('kind', dress); game.bus.on('ready', (k) => { if (d.own) { k.clock.paused = true; k.asleep = true; hush(true); } });

  const own = () => d.own, need = () => { if (!d.own) throw new Error('Das geht nur in einem eigenen Spiel. Lege unter „Projekt“ eines an.'); };
  const commands: Command[] = [
    { id: 'game.new', title: 'Neues Spiel …', group: 'Eigenes Spiel', run: async () => { if (await newGame(d)) dock.open('game'); } },
    { id: 'game.play', title: 'Spielfeld ausprobieren oder weiter bearbeiten', group: 'Eigenes Spiel', key: 'F5', always: true, local: true, when: own, run: async () => { need(); dock.open('game'); const now = document.querySelector('[data-panel=game] [data-mode=play]')?.getAttribute('aria-pressed') === 'true'; await d.play?.(now ? 'edit' : 'level'); } },
    { id: 'game.playAll', title: 'Spiel von Anfang an spielen', group: 'Eigenes Spiel', when: own, run: async () => { need(); dock.open('game'); await d.play?.('game'); } },
    { id: 'game.newScript', title: 'Neue Blaupause für das Spiel oder ein Ding', group: 'Eigenes Spiel', args: [{ name: 'besitzer', type: 'string', optional: true, hint: 'Kennung eines Dings oder eines Knopfs (menü.knopf)' }], run: (to?: string) => {
      const t = d.game.data.things.find((x) => x.id === to), knob = !t && to?.includes('.') ? to : '', made = script(t ? `${t.name}: Blaupause` : knob ? 'Knopf gedrückt' : 'Spielregel', t?.id ?? '', (b) => { if (knob) b.on('g_button', { name: knob }).do('hint', { text: 'Gedrückt!' }); else if (t) b.on('touched', { by: 'heroes' }); else b.on('start'); });
      ctx.project.edit('scripts', `Blaupause „${made.name}“ anlegen`, (x) => { ((x as { scripts?: Script[] }).scripts ??= []).push(made); }); return cmds.run('script.open', made.id); } },
    { id: 'game.leave', title: 'Zurück zu Eclipse', group: 'Eigenes Spiel', when: own, run: () => cmds.run('project.new') },
    { id: 'game.export', title: 'Als eigenes Spiel ausgeben', group: 'Eigenes Spiel', when: own, run: () => { need(); dock.open('game.export'); } },
  ];
  ctx.menu('Projekt', () => { const it = (id: string, icon: string) => { const c = cmds.get(id)!; return { label: c.title, icon, disabled: c.when ? !c.when() : false, run: () => void cmds.run(id).catch((e: Error) => ctx.log('error', e.message)) }; }; return [it('game.new', 'plus'), ...(d.own ? [it('game.playAll', 'play'), it('game.export', 'export'), it('game.leave', 'back')] : [])]; });
  nameValues(d); searchSources.set('own', () => (d.own ? ownItems(d) : []));

  /* Verweise: welche Karte, welches Exemplar, welcher Knopf worauf zeigt */
  linkSources.set('game', ((g: typeof d.game.data): Linked[] => { const file = (v: unknown) => (typeof v === 'string' && v.startsWith('asset:') ? [{ to: `assets/${v.slice(6)}`, what: 'Datei' }] : []); return [...g.things.map((t): Linked => ({ id: t.id, name: t.name, links: [...file(t.look.model), ...t.cards.flatMap((c) => [...(c.own ? [{ to: `scripts/${c.own}`, what: 'Blaupause' }] : []), ...(cardDef(c.card)?.fields ?? []).flatMap((f) => (f.kind === 'kind' && c.values[f.key] ? [{ to: `game/${c.values[f.key]}`, what: cardDef(c.card)!.title }] : file(c.values[f.key])))])], open: () => { d.choose(t.id); dock.open('game.thing'); } })), ...g.levels.map((l): Linked => ({ id: l.id, name: l.name, links: [...new Set(l.items.map((i) => i.thing))].map((t) => ({ to: `game/${t}`, what: 'steht darin' })).concat(file(l.music)), open: () => { d.level = l.id; dock.open('game'); d.bus.emit('data', undefined); } })), ...g.cards.map((c): Linked => ({ id: c.id, name: cardDef(c.card)?.title ?? c.card, links: [...(c.own ? [{ to: `scripts/${c.own}`, what: 'Blaupause' }] : []), ...(cardDef(c.card)?.fields ?? []).flatMap((f) => (f.kind === 'kind' && c.values[f.key] ? [{ to: `game/${c.values[f.key]}`, what: 'Ding' }] : file(c.values[f.key])))], open: () => dock.open('game.rules') }))]; }) as (d: never) => Linked[]);
  return { commands, panels: [fieldPanel(d, glass), thingPanel(d), rulesPanel(d), menusPanel(d, glass2), controlsPanel(d), textsPanel(d), motionsPanel(d, new Glass('Figur im Fenster „Bewegungen“')), exportPanel(d)] };
} } satisfies EditorModule;
