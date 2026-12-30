import './network.css';
import type { EditorModule, PanelView } from '../../core/module';
import { numberInput, selectInput } from '../../ui/controls';
import { button, clear, h, iconButton } from '../../ui/dom';
import type { NetworkPart } from './game';
import { type LineSettings, PRESETS } from './line';
import { type Desk, type TabId, type View, at, eventView, lineView, seatCards, streamView, syncView, testView } from './views';

const TABS: { id: TabId; label: string; hint: string }[] = [{ id: 'line', label: 'Leitung', hint: 'Latenz, Verlust, Bandbreite und Verläufe' }, { id: 'stream', label: 'Nachrichten', hint: 'Jede Nachricht mit lesbarem Inhalt' }, { id: 'sync', label: 'Abgleich', hint: 'Unterschied zwischen Host und Mitspieler' }, { id: 'events', label: 'Verlauf', hint: 'Verbindungen, Abbrüche, Fehler' }, { id: 'test', label: 'Test', hint: 'Synchronisationstest mit Bericht' }];

/** Network Debugger: Prüfstand mit Host und bis zu drei Mitspielern, vollständig in diesem Fenster. Der Spielserver ist daran nicht beteiligt. */
export default { id: 'network', title: 'Netzwerk', setup(ctx) {
  let slot = 1, tab: TabId = 'line'; const ears = new Set<() => void>(), told = () => { for (const f of ears) f(); }, part = (): NetworkPart | null => { try { return ctx.game.kit?.part<NetworkPart>('network') ?? null; } catch { return null; } }, need = () => ctx.game.need().part<NetworkPart>('network'), run = (id: string, ...a: unknown[]) => { ctx.commands.run(id, ...a).catch((e) => ctx.log('error', (e as Error).message)); };
  const bench = () => part()?.bench ?? null, running = () => !!bench(), needBench = () => { const b = need().bench; if (!b) throw new Error('Starte zuerst den Prüfstand im Fenster „Netzwerk“.'); return b; }, slots = () => (bench()?.seats ?? []).map((s) => s.slot);
  const desk: Desk = { ctx, part, need, bench, seat: () => { const l = bench()?.seats ?? []; return l.find((s) => s.slot === slot) ?? l[0] ?? null; }, pick: (s) => { slot = s; told(); }, run, report: null, test: null,
    change(label, who, patch, merge) { const b = needBench(), from = who.map((s) => ({ ...b.seat(s).settings })), to = from.map((x) => ({ ...x, ...patch })); if (JSON.stringify(from) === JSON.stringify(to)) return; const set = (l: LineSettings[]) => { const now = bench(); who.forEach((s, i) => { const q = now?.seats.find((x) => x.slot === s); if (q) q.settings = { ...l[i]! }; }); told(); }; ctx.history.do({ label, scope: 'network', merge, redo: () => set(to), undo: () => set(from) }); } };
  const seatArg = { name: 'mitspieler', type: 'integer' as const, min: 1, max: 3, hint: '1 = Anna, 2 = Ben, 3 = Clara' }; ctx.game.bus.on('gone', () => { desk.test = null; });

  return {
    commands: [
      { id: 'network.start', title: 'Netzwerk-Prüfstand starten', group: 'Netzwerk', args: [{ name: 'mitspieler', type: 'integer', optional: true, min: 1, max: 3 }, { name: 'gegner', type: 'integer', optional: true, min: 0, max: 20 }], run: (players?: number, foes?: number) => { need().start({ players, foes }); ctx.dock.open('network'); told(); } },
      { id: 'network.stop', title: 'Netzwerk-Prüfstand beenden', group: 'Netzwerk', when: running, run: async () => { await need().stop(); told(); } },
      { id: 'network.toggle', title: 'Netzwerk-Prüfstand starten oder beenden', group: 'Netzwerk', key: 'Alt+N', always: true, run: () => ctx.commands.run(running() ? 'network.stop' : 'network.start') },
      { id: 'network.togglePause', title: 'Prüfstand anhalten oder weiterlaufen lassen', group: 'Netzwerk', when: running, run: () => { const p = need(); p.paused = !p.paused; told(); } },
      { id: 'network.step', title: 'Prüfstand Schritt für Schritt', group: 'Netzwerk', when: running, args: [{ name: 'schritte', type: 'integer', optional: true, min: 1, max: 3600 }], run: (n = 1) => { need().step(n); told(); } },
      { id: 'network.addPlayer', title: 'Mitspieler dazuholen', group: 'Netzwerk', when: () => running() && slots().length < 3, run: () => { slot = needBench().join().slot; told(); } },
      { id: 'network.removePlayer', title: 'Mitspieler entfernen', group: 'Netzwerk', when: () => slots().length > 1, args: [seatArg], run: async (s: number) => { if (need().shown === s) await need().show(null); needBench().leave(s); told(); } },
      { id: 'network.preset', title: 'Leitung nach Vorlage einstellen', group: 'Netzwerk', when: running, args: [seatArg, { name: 'vorlage', type: 'string', options: PRESETS.map((p) => p.id), strict: true }], run: (s: number, id: string) => { const p = PRESETS.find((x) => x.id === id)!; desk.change(`${needBench().seat(s).name}: ${p.label}`, [s], { ...p.line }); } },
      { id: 'network.set', title: 'Einzelnen Wert einer Leitung setzen', group: 'Netzwerk', when: running, args: [seatArg, { name: 'wert', type: 'string', options: ['latency', 'jitter', 'loss', 'down', 'up', 'swap', 'corrupt', 'holeEvery', 'holeFor'], strict: true }, { name: 'zahl', type: 'number', min: 0 }], run: (s: number, k: keyof LineSettings, v: number) => desk.change(`${needBench().seat(s).name}: ${k}`, [s], { [k]: v }) },
      { id: 'network.silence', title: 'Funkloch auslösen', group: 'Netzwerk', when: running, args: [seatArg, { name: 'sekunden', type: 'number', min: 0, max: 120 }], run: (s: number, n: number) => needBench().silence(s, n) },
      { id: 'network.disconnect', title: 'Verbindung trennen', group: 'Netzwerk', when: running, args: [seatArg, { name: 'sekunden', type: 'number', optional: true, min: 0, max: 600, hint: 'so lange ist der Dienst danach nicht erreichbar' }], run: (s: number, n = 0) => needBench().cut(s, n) },
      { id: 'network.corrupt', title: 'Nächste Nachricht beschädigen', group: 'Netzwerk', when: running, args: [seatArg, { name: 'richtung', type: 'string', options: ['up', 'down'], strict: true }], run: (s: number, dir: 'up' | 'down') => needBench().spoil(s, dir) },
      { id: 'network.point', title: 'Mitspieler zeigt auf eine Stelle', group: 'Netzwerk', when: running, args: [seatArg, { name: 'x', type: 'number' }, { name: 'z', type: 'number' }], run: (s: number, x: number, z: number) => needBench().point(s, x, z) },
      { id: 'network.show', title: 'Sicht eines Mitspielers im Bild zeigen (0 = zurück)', group: 'Netzwerk', args: [{ name: 'mitspieler', type: 'integer', min: 0, max: 3 }], run: async (s: number) => { const p = need(); told(); await p.show(s || null); told(); } },
      { id: 'network.test', title: 'Synchronisationstest starten', group: 'Netzwerk', run: () => { ctx.dock.open('network'); tab = 'test'; told(); } },
      { id: 'network.summary', title: 'Kennwerte der Verbindungen', group: 'Netzwerk', run: () => need().summary() },
    ],
    panels: [{ id: 'network', title: 'Netzwerk', icon: 'network', group: 'analyse', home: 'right', min: { w: 280, h: 240 }, mount }],
  };

  function mount(host: HTMLElement, view: PanelView) {
    const root = h('div.nw'), top = h('div.nw-top'), tabs = h('nav.nw-tabs', { role: 'tablist', 'aria-label': 'Ansichten' }), cards = seatCards(desk), body = h('div.nw-view'), hello = h('div.ed-scroll'), o = { players: 2, foes: 6, line: 'wlan' }; host.append(root);
    const make: Record<TabId, () => View> = { line: () => lineView(desk), stream: () => streamView(desk), sync: () => syncView(desk), events: () => eventView(desk), test: () => testView(desk) }, views = new Map<TabId, View>(), clockText = h('span.ed-dim'); let state = '';
    const begin = () => { need().start({ players: o.players, foes: o.foes }); const p = PRESETS.find((x) => x.id === o.line)!; for (const s of bench()!.seats) s.settings = { ...p.line }; told(); };
    const greet = () => { const row = (label: string, el: HTMLElement, hint?: string) => h('div.ed-field', { title: hint }, h('span.ed-lab', label), el); clear(hello, h('div.nw-hello', h('p', 'Hier spielen ein Host und bis zu drei Mitspieler über nachgebildete Leitungen miteinander, mit dem echten Netzwerkcode des Spiels. Alles läuft in diesem Fenster: Der Spielserver und andere Spieler bekommen nichts davon mit.'), row('Mitspieler', numberInput({ get: () => o.players, set: (v) => { o.players = v; }, min: 1, max: 3, step: 1, label: 'Mitspieler' }).el), row('Leitung', selectInput(PRESETS.map((p) => ({ value: p.id, label: p.label })), () => o.line, (v) => { o.line = v; }, 'Leitung').el, 'Lässt sich danach je Mitspieler ändern'), row('Gegner', numberInput({ get: () => o.foes, set: (v) => { o.foes = v; }, min: 0, max: 20, step: 1, label: 'Gegner' }).el), h('div.ed-row', { style: 'margin-top:12px;flex-wrap:wrap' }, button('Prüfstand starten', () => { try { begin(); } catch (e) { ctx.log('error', (e as Error).message); } }, { primary: true, icon: 'play', title: 'Alt+N startet mit den üblichen Vorgaben' }), button('Synchronisationstest', () => { tab = 'test'; told(); }, { icon: 'test', title: 'Prüft alle Vorlagen nacheinander und schreibt einen Bericht' })))); };
    const speed = numberInput({ get: () => part()?.speed ?? 1, set: (v) => { const p = part(); if (p) p.speed = v; }, min: 0.1, max: 4, step: 0.1, unit: '×', label: 'Geschwindigkeit' }), foes = numberInput({ get: () => bench()?.foes ?? 0, set: (v) => { const b = bench(); if (b) b.foes = v; }, min: 0, max: 20, step: 1, label: 'Gegner' });
    const show = () => {
      const b = bench(), p = part(), on = !!b || tab === 'test'; if (!on) { if (state !== 'hello') { state = 'hello'; greet(); root.replaceChildren(hello); } return; }
      const now = `${!!b}/${tab}/${p?.paused}/${b?.seats.length}/${p?.shown}`; if (state !== now) {
        state = now; clear(top, ...(b ? [iconButton(p!.paused ? 'play' : 'pause', p!.paused ? 'Prüfstand weiterlaufen lassen' : 'Prüfstand anhalten', () => run('network.togglePause'), { active: p!.paused }), iconButton('step', 'Ein Schritt (1/60 s)', () => run('network.step', 1)), h('label.ed-inline', { title: 'Geschwindigkeit des Prüfstands' }, 'Zeit', speed.el), h('label.ed-inline', { title: 'So viele Gegner stehen um die Gruppe' }, 'Gegner', foes.el), b.seats.length < 3 ? button('Mitspieler', () => run('network.addPlayer'), { icon: 'plus', title: 'Mitspieler dazuholen, auch mitten im Lauf' }) : null, h('span.ed-grow'), clockText, button('Beenden', () => run('network.stop'), { icon: 'stop', title: 'Prüfstand beenden (Alt+N)' })] : [button('Zurück', () => { tab = 'line'; told(); }, { icon: 'back' }), h('span', 'Synchronisationstest')]));
        clear(tabs, ...TABS.map((t) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(t.id === tab), title: t.hint, onclick: () => { tab = t.id; told(); } }, t.label))); let v = views.get(tab); if (!v) views.set(tab, (v = make[tab]())); body.replaceChildren(v.el); root.replaceChildren(top, ...(b ? [cards.el, tabs] : []), body);
      }
      cards.draw(true); views.get(tab)?.draw(true); speed.refresh(); foes.refresh(); if (b) clockText.textContent = `${at(b.time)} s${p!.showing ? ' · Bild wechselt …' : ''}`;
    };
    ears.add(show); view.tidy.add(() => { ears.delete(show); for (const v of views.values()) v.dispose?.(); }); view.onVisible((v) => { if (v) show(); }); let n = 0;
    const timer = setInterval(() => { if (!view.visible) return; if (++n % 3 === 0 || !bench() !== (state === 'hello' || state.startsWith('false'))) show(); else if (bench()) views.get(tab)?.draw(false); }, 150); view.tidy.add(() => clearInterval(timer)); view.tidy.add(ctx.game.bus.on('ready', show)); show();
  }
} } satisfies EditorModule;
