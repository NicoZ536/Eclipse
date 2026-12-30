import type { EditorModule } from '../../core/module';
import { LINE, type MenuItem } from '../../ui/menu';
import { deckOf } from './deck';
import { GuardPost } from './guardpost';
import { mountGuards } from './guardview';
import { Tape } from './tape';
import { mountRecorder, showLive, showSaved } from './view';
import './recorder.css';

/** Aufzeichnung: zeichnet jede Szene auf und spielt sie im echten Spiel nach. Dazu die Wächter, die Fehler von selbst bemerken. */
export default { id: 'recorder', title: 'Aufzeichnung', setup(ctx) {
  const deck = deckOf(ctx), post = new GuardPost(ctx, deck); void deck.askBuild(); const running = () => !!deck.tape, open = () => ctx.dock.open('recorder');
  const item = (id: string, icon: string, checked?: boolean): MenuItem => { const c = ctx.commands.get(id)!; return { label: c.title, icon, checked, key: ctx.keys.of(c), disabled: c.when ? !c.when() : false, run: () => void ctx.commands.run(id).catch((e) => ctx.log('error', e.message)) }; }, panel = (id: string): MenuItem[] => { const p = ctx.dock.panels.find((x) => x.id === id); return p ? [{ label: p.title, icon: p.icon, checked: ctx.dock.isOpen(id), run: () => ctx.dock.open(id) }] : []; };
  ctx.menu('Untersuchen', () => [item('recorder.toggle', 'record', deck.recording), item('recorder.catch', 'warn'), LINE, ...['console', 'recorder', 'recorder.guards', 'tests'].flatMap(panel)]);
  return {
    commands: [
      { id: 'recorder.toggle', title: 'Aufnahme beginnen oder beenden', group: 'Aufzeichnung', key: 'Ctrl+Shift+E', always: true, when: () => deck.ready, run: async () => { if (deck.recording) { await deck.stop(); ctx.dialogs.toast('Aufnahme gesichert', 'good'); } else { deck.start(); ctx.dialogs.toast('Aufnahme läuft'); } } },
      { id: 'recorder.catch', title: 'Das war ein Fehler: letzte Sekunden sichern', group: 'Aufzeichnung', key: 'Ctrl+Shift+B', always: true, when: running, args: [{ name: 'text', type: 'string', optional: true }], run: async (t?: string) => { await deck.catchIt(t || undefined); ctx.dialogs.toast('Die letzten Sekunden sind gesichert.', 'good'); } },
      { id: 'recorder.list', title: 'Aufzeichnungen auflisten', group: 'Aufzeichnung', run: async () => { await deck.refresh(); return deck.saved.map((d) => ({ id: d.id, name: d.name, vom: new Date(d.savedAt).toLocaleString('de-DE') })); } },
      { id: 'recorder.show', title: 'Aufzeichnung ansehen', group: 'Aufzeichnung', args: [{ name: 'id', type: 'string', options: () => deck.saved.map((d) => d.id), strict: true }], run: (id: string) => { open(); showSaved(id); } },
      { id: 'recorder.play', title: 'Aufzeichnung nachspielen', group: 'Aufzeichnung', args: [{ name: 'id', type: 'string', options: () => deck.saved.map((d) => d.id), strict: true }, { name: 'schritt', type: 'integer', optional: true, min: 0, hint: 'bis dorthin rechnen und anhalten' }], run: async (id: string, to?: number) => { open(); await deck.play(await deck.load(id), to === undefined ? { run: true } : { to }); } },
      { id: 'recorder.goTo', title: 'Laufende Szene zu einem früheren Schritt zurücksetzen', group: 'Aufzeichnung', when: running, args: [{ name: 'schritt', type: 'integer', min: 0 }], run: async (t: number) => { open(); await deck.play(deck.replay?.tape ?? Tape.fromFile(deck.tape!.toFile()), { to: t }); await deck.settled(); return deck.replay?.world?.state.tick; } },
      { id: 'recorder.takeOver', title: 'Ab hier selbst spielen', group: 'Aufzeichnung', when: () => !!deck.replay?.world, run: () => deck.takeOver() },
      { id: 'recorder.stopReplay', title: 'Wiedergabe beenden', group: 'Aufzeichnung', when: () => !!deck.replay, run: () => deck.quit() },
      { id: 'recorder.guards', title: 'Funde der Wächter', group: 'Aufzeichnung', run: () => post.list.map((f) => ({ was: f.guard, text: f.text, schritt: f.t, wieOft: f.count })) },
    ],
    panels: [
      { id: 'recorder', title: 'Aufzeichnung', icon: 'record', group: 'analyse', home: 'bottom', tall: true, min: { w: 260, h: 200 }, mount: (host, view) => mountRecorder(ctx, deck, host, view) },
      { id: 'recorder.guards', title: 'Wächter', icon: 'warn', group: 'analyse', home: 'right', min: { w: 220, h: 120 }, mount: (host, view) => mountGuards(ctx, post, host, view, (t) => { open(); showLive(t); }) },
    ],
  };
} } satisfies EditorModule;
