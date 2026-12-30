import type { EditorModule } from '../../core/module';
import { hooks } from '../recorder/view';
import { LoadCenter } from './load';
import { Runner } from './runner';
import { labels } from './shape';
import { Store, type Kept } from './store';
import { type Desk, mountTests } from './view';
import type { TestsPart } from './game';
import './tests.css';

/** Prüfzentrum: Prüfungen aus Bausteinen im echten Spiel, Belastungsläufe ohne Bild, Berichte und Vergleich. */
export default { id: 'tests', title: 'Prüfungen', setup(ctx) {
  const store = new Store(ctx), runner = new Runner(ctx), load = new LoadCenter(ctx), named = () => store.all.map((t) => t.def.name), byName = (n: string): Kept => { const t = store.all.find((x) => x.def.name === n || x.id === n); if (!t) throw new Error(`Die Prüfung „${n}“ gibt es nicht.`); return t; };
  const desk: Desk = { store, runner, load, last: new Map(), passed: new Map(), chosen: store.given[0]!.id, show: () => {}, async run(list) {
    if (!list.length) throw new Error('Es ist keine Prüfung ausgewählt.'); const r = await runner.run(list); if (!r.tests.length) return; for (const id of new Set(r.tests.map((t) => t.id))) { const l = r.tests.filter((t) => t.id === id); desk.last.set(id, (l.find((t) => !t.ok) ?? l[l.length - 1]!).steps); desk.passed.set(id, l.every((t) => t.ok)); } const id = await store.keepReport(r), bad = r.tests.filter((t) => !t.ok); for (const f of runner.changed) f(); lastRun = r.tests.map((t) => ({ name: t.name, ok: t.ok, ...(t.ok ? {} : { warum: t.steps.filter((s) => s.ok === false).map((s) => `${s.title}: ${s.text}`).join('; ') || t.logs[0] || '' }) }));
    ctx.dialogs.toast(bad.length ? `${bad.length} von ${r.tests.length} gescheitert` : r.tests.length > 1 ? `Alle ${r.tests.length} bestanden` : 'Bestanden', bad.length ? 'bad' : 'good'); if (r.tests.length > 1) desk.show('reports', id);
  } }; let lastRun: { name: string; ok: boolean; warum?: string }[] = [];
  runner.learned = (id, step, image) => store.learn(id, step, image);
  hooks.toTest = async (tape) => { const id = store.fromTape(tape); ctx.dock.open('tests'); desk.show('tests', id); ctx.dialogs.toast('Prüfung angelegt', 'good'); };
  const plain = labels.of; labels.of = (id) => { const c = ctx.game.kit?.catalog; return [c?.regions, c?.quests, c?.classes, c?.enemies].flatMap((l) => l?.find((x) => x.id === id)?.name ?? [])[0] ?? plain(id); };
  const part = () => ctx.game.need().part<TestsPart>('tests');
  return {
    commands: [
      { id: 'tests.run', title: 'Prüfung ausführen', group: 'Prüfungen', args: [{ name: 'name', type: 'string', options: named }, { name: 'wieOft', type: 'integer', optional: true, min: 1, max: 500 }], run: async (n: string, times = 1) => { await desk.run(Array<Kept>(times).fill(byName(n))); return lastRun; } },
      { id: 'tests.runGroup', title: 'Gruppe von Prüfungen ausführen', group: 'Prüfungen', args: [{ name: 'gruppe', type: 'string', options: () => [...new Set(store.all.map((t) => t.def.group))], strict: true }], run: async (g: string) => { await desk.run(store.all.filter((t) => t.def.group === g)); return lastRun; } },
      { id: 'tests.cancel', title: 'Prüfung abbrechen', group: 'Prüfungen', when: () => runner.running || load.running, run: () => { runner.cancel(); load.cancel(); } },
      { id: 'tests.next', title: 'Schrittbetrieb: nächster Baustein', group: 'Prüfungen', key: 'Alt+Enter', local: true, always: true, when: () => !!runner.progress?.waiting, run: () => runner.next() },
      { id: 'thing.use', title: 'Objekt der Szene benutzen', group: 'Objekt', when: () => !!ctx.game.kit?.world, args: [{ name: 'objekt', type: 'integer', options: () => ctx.game.kit?.world?.state.interactables.filter((i) => i.prompt).map((i) => String(i.id)) ?? [], hint: 'Kennung hinter „thing:“' }, { name: 'figur', type: 'integer', optional: true, hint: 'ohne Angabe der Spieler' }], run: (id: number, by?: number) => part().use(id, by) },
    ],
    panels: [{ id: 'tests', title: 'Prüfungen', icon: 'test', group: 'analyse', home: 'bottom', tall: true, min: { w: 260, h: 180 }, mount: (host, view) => mountTests(ctx, desk, host, view) }],
  };
} } satisfies EditorModule;
