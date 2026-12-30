import './profiler.css';
import type { EditorModule, PanelView } from '../../core/module';
import { numberInput } from '../../ui/controls';
import { button, clear, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, openMenu } from '../../ui/menu';
import { num } from '../../ui/chart';
import { Board, type TabId, clock } from './board';
import type { ProfilerPart } from './game';
import { Share } from './share';
import { DEFAULT_LIMITS, type Limits } from './stats';
import { exportCsv, exportJson, recordView, sceneView, tierView } from './tools';
import { type View, frameView, hitchView, liveView } from './views';

const TABS: { id: TabId; label: string; hint: string }[] = [{ id: 'live', label: 'Übersicht', hint: 'Kennwerte und Verläufe' }, { id: 'hitches', label: 'Ruckler', hint: 'Bilder, die hängen blieben, und warum' }, { id: 'frame', label: 'Bild', hint: 'Ablauf eines einzelnen Bildes' }, { id: 'scene', label: 'Szene', hint: 'Teuerste Objekte und Materialien' }, { id: 'tiers', label: 'Stufen', hint: 'Qualitätsstufen vergleichen, iPhone-Grenzwerte prüfen' }, { id: 'records', label: 'Aufnahmen', hint: 'Gespeicherte Aufnahmen ansehen und vergleichen' }];

/** Performance Profiler: misst das laufende Spiel, solange sein Fenster offen ist oder eine Aufnahme läuft. */
export default { id: 'profiler', title: 'Leistung', setup(ctx) {
  const share = new Share(), b = new Board(ctx); let warned = -Infinity;
  const link = () => { const p = b.part; if (!p) return; p.limits = { ...b.limits }; p.outside = () => share.take(); share.active = true; p.listen((w) => { if (w === 'record') { b.tell('records'); b.tell('tab'); } }); }; ctx.game.bus.on('ready', link);
  ctx.game.bus.on('gone', () => { b.scene = null; b.tell('scene'); if (!b.record) { b.frame = -1; b.link.reset(); } });
  const open = (tab?: TabId) => { ctx.dock.open('profiler'); if (tab) b.show(tab); };
  const current = async () => { if (b.record) return b.record; if (b.recording) return b.finish(); const l = await b.list(); if (!l[0]) throw new Error('Es gibt noch keine Aufnahme. Nimm zuerst eine auf.'); return b.load(l[0].id); };
  /** Meldet Grenzwerte, die länger überschritten sind, höchstens zweimal je Minute. */
  const watchLimits = (p: ProfilerPart) => { if (performance.now() - warned < 30_000 || p.testing) return; const s = p.summary(3); if (s.frames < 30) return; const say = s.over.calls > 0.5 ? `${num(s.calls.avg, 0)} Zeichenaufrufe je Bild, erlaubt sind ${b.limits.calls}` : s.over.tris > 0.5 ? `${num(s.tris.avg / 1000, 0)} Tsd. Dreiecke je Bild, erlaubt sind ${num(b.limits.tris / 1000, 0)}` : ''; if (say) { warned = performance.now(); ctx.log('warn', `Grenzwert überschritten: ${say}.`); } };

  return {
    commands: [
      { id: 'profiler.open', title: 'Leistung öffnen', group: 'Leistung', args: [{ name: 'ansicht', type: 'string', optional: true, options: TABS.map((t) => t.id), strict: true }], run: (tab?: string) => open(tab as TabId | undefined) },
      { id: 'profiler.toggleRecording', title: 'Leistung aufnehmen oder Aufnahme beenden', group: 'Leistung', key: 'Alt+P', always: true, run: async () => { await b.toggle(); if (b.record) open(); } },
      { id: 'profiler.mark', title: 'Zeitpunkt in der Aufnahme markieren', group: 'Leistung', args: [{ name: 'text', type: 'string', optional: true }], run: (text = 'Marke') => b.need().mark(text) },
      { id: 'profiler.inspectScene', title: 'Szene untersuchen: teuerste Objekte', group: 'Leistung', run: async () => { open('scene'); const r = await b.inspect(); return r && { aufrufe: r.stages.reduce((a, s) => a + s.calls, 0), dreiecke: r.stages.reduce((a, s) => a + s.tris, 0) }; } },
      { id: 'profiler.inspectFrame', title: 'Neuestes Bild untersuchen', group: 'Leistung', run: () => { const f = b.data?.frames; if (!f || f.end <= f.first) throw new Error('Es ist noch kein Bild gemessen.'); ctx.dock.open('profiler'); b.pick(f.end - 1); } },
      { id: 'profiler.compareTiers', title: 'Qualitätsstufen vergleichen', group: 'Leistung', run: () => open('tiers') },
      { id: 'profiler.setLimit', title: 'Grenzwert setzen', group: 'Leistung', args: [{ name: 'was', type: 'string', options: ['calls', 'tris', 'gap'], strict: true }, { name: 'wert', type: 'number', min: 1 }], run: (k: keyof Limits, v: number) => b.limit(k, v) },
      { id: 'profiler.exportJson', title: 'Aufnahme als JSON sichern', group: 'Leistung', run: async () => exportJson(await current()) }, { id: 'profiler.exportCsv', title: 'Aufnahme als CSV für Excel sichern', group: 'Leistung', run: async () => exportCsv(await current()) },
      { id: 'profiler.summary', title: 'Kennwerte der letzten zehn Sekunden', group: 'Leistung', run: () => { const p = b.need(); if (!p.on) throw new Error('Es wird gerade nicht gemessen. Öffne das Fenster „Leistung“ oder starte eine Aufnahme.'); const s = p.summary(); return { fps: Math.round(s.fps.avg), tief1: Math.round(s.fps.low1), bildzeit: s.gap.p50, spiel: s.game.avg, editor: s.editor, aufrufe: Math.round(s.calls.avg), dreiecke: Math.round(s.tris.avg) }; } },
    ],
    panels: [{ id: 'profiler', title: 'Leistung', icon: 'profiler', group: 'analyse', home: 'right', min: { w: 260, h: 200 }, mount(host, view) { mount(host, view); } }],
  };

  function mount(host: HTMLElement, view: PanelView) {
    const views = new Map<TabId, View>(), make: Record<TabId, () => View> = { live: () => liveView(b, view), hitches: () => hitchView(b), frame: () => frameView(b), scene: () => sceneView(b), tiers: () => tierView(b), records: () => recordView(b) }, body = h('div.ed-scroll'), tabs = h('nav.pf-tabs', { role: 'tablist', 'aria-label': 'Ansichten' }), from = h('div.pf-from'), top = h('div.pf-top'); host.append(h('div.pf', top, tabs, from, body));
    const recLabel = h('span'), rec = h<HTMLButtonElement>('button.ed-btn.rec', { type: 'button', title: 'Leistung aufnehmen oder Aufnahme beenden (Alt+P)', onclick: () => void ctx.commands.run('profiler.toggleRecording').catch((e) => ctx.log('error', (e as Error).message)) }, icon('record'), recLabel);
    top.append(rec, button('Untersuchen', () => void ctx.commands.run('profiler.inspectScene').catch((e) => ctx.log('error', (e as Error).message)), { icon: 'search', title: 'Szene untersuchen: teuerste Objekte und Materialien im jetzigen Bild' }), h('span.ed-grow'), iconButton('gear', 'Grenzwerte', () => limits()), iconButton('more', 'Mehr: sichern, laden, Marke setzen', (e) => openMenu([{ label: 'Marke setzen', icon: 'pin', disabled: !b.recording, run: () => { b.need().mark('Marke'); ctx.dialogs.toast('Marke gesetzt'); } }, LINE, { label: 'Als JSON sichern', icon: 'export', run: () => void ctx.commands.run('profiler.exportJson').catch((x) => ctx.log('error', x.message)) }, { label: 'Als CSV für Excel sichern', icon: 'export', run: () => void ctx.commands.run('profiler.exportCsv').catch((x) => ctx.log('error', x.message)) }, LINE, { label: 'Aufnahmen', icon: 'history', run: () => b.show('records') }], e.clientX, e.clientY)));
    const limits = () => void ctx.dialogs.show('Grenzwerte', (close) => { const row = (k: keyof Limits, label: string, unit: string, step: number, hint: string) => { const n = numberInput({ get: () => b.limits[k], set: (v) => b.limit(k, v), min: 1, step, unit, label }); return h('div.ed-field', { style: 'padding:3px 0', title: hint }, h('span.ed-lab', label), n.el); }; return [h('p', 'Wird einer davon länger überschritten, warnt der Profiler. Vorgabe ist das iPhone.'), row('calls', 'Zeichenaufrufe', 'je Bild', 1, 'Vorgabe 150'), row('tris', 'Dreiecke', 'je Bild', 1000, 'Vorgabe 250.000'), row('gap', 'Bildzeit', 'ms', 0.1, '33,4 ms = 30 Bilder je Sekunde'), h('div.ed-row.end', button('Vorgabe', () => { ctx.history.batch('Grenzwerte zurücksetzen', () => { for (const k of ['calls', 'tris', 'gap'] as const) b.limit(k, DEFAULT_LIMITS[k]); }, 'profiler'); close(); limits(); }), button('Fertig', close, { primary: true }))]; });
    const drawTabs = () => {
      const n = b.data?.hitches.length ?? 0; clear(tabs, ...TABS.map((t) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(t.id === b.tab), title: t.hint, onclick: () => b.show(t.id) }, t.label, t.id === 'hitches' && n ? h('small', String(n)) : null)));
      const r = b.record; from.hidden = !r; if (r) clear(from, h('span', h('b', r.name), h('small.ed-dim', `  ${clock(r.seconds)} min, ${r.place}, Stufe ${r.setup.tier}, ${r.device.width} × ${r.device.height}`)), h('span.ed-grow'), button('Zurück zu live', () => b.open(null)));
    };
    const drawRec = () => { const r = b.recording; rec.classList.toggle('on', !!r); recLabel.textContent = r ? `Beenden  ${clock(r.seconds)}` : 'Aufnehmen'; };
    const show = () => { let v = views.get(b.tab); if (!v) views.set(b.tab, (v = make[b.tab]())); if (body.firstElementChild !== v.el) { body.replaceChildren(v.el); body.scrollTop = 0; } v.draw(true); drawTabs(); drawRec(); };
    let stop: (() => void) | null = null, n = 0, hitches = -1; const measure = (on: boolean) => { if (on && !stop && b.part) stop = b.part.watch(); else if (!on && stop) { stop(); stop = null; } };
    view.onVisible((on) => { measure(on); if (on) show(); }); view.tidy.add(ctx.game.bus.on('gone', () => { stop = null; })); view.tidy.add(ctx.game.bus.on('ready', () => { measure(view.visible); show(); })); view.tidy.add(() => { measure(false); for (const v of views.values()) v.dispose?.(); }); view.tidy.add(b.on((w) => { if (w === 'tab' || w === 'data' || w === 'frame' || w === 'limits') show(); }));
    // Verläufe sechsmal je Sekunde, Zahlen zweimal: Ruhiger zu lesen, und der Editor misst sich nicht selbst
    const timer = setInterval(() => { if (!view.visible) return; n++; views.get(b.tab)?.draw(n % 3 === 0); if (n % 3) return; drawRec(); const k = b.data?.hitches.length ?? 0; if (k !== hitches) { hitches = k; drawTabs(); } const p = b.part; if (p?.on) watchLimits(p); }, 170); view.tidy.add(() => clearInterval(timer)); show();
  }
} } satisfies EditorModule;
