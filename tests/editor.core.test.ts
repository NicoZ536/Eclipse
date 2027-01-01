import { patiently } from '../src/editor/core/patience';
import { describe, expect, it, vi } from 'vitest';
import { Commands, parseLine } from '../src/editor/core/commands';
import { diff, invert, patch } from '../src/editor/core/diff';
import { Docs, type Remote, RemoteFault, memoryShelf } from '../src/editor/core/docs';
import { History } from '../src/editor/core/history';
import { chordOf } from '../src/editor/core/keys';
import * as L from '../src/editor/core/layout';
import { Project } from '../src/editor/core/project';
import { SceneIndex, Selection } from '../src/editor/core/scene';
import { calc } from '../src/editor/ui/controls';
import { Clock } from '../src/editor/game/clock';

describe('Befehle', () => {
  const make = () => { const c = new Commands(), run = vi.fn((...a: unknown[]) => a); c.add({ id: 'player.teleport', title: 'Hin', group: 'Spieler', args: [{ name: 'x', type: 'number' }, { name: 'z', type: 'number', max: 100 }, { name: 'wie', type: 'string', optional: true, options: ['a', 'b'], strict: true }], run }); return { c, run }; };
  it('liest beide Schreibweisen, Texte, Listen und Objekte', () => { expect(parseLine('player.teleport(1, -2.5)')).toEqual({ id: 'player.teleport', args: [1, -2.5] }); expect(parseLine("a.b 1 'x y' true null;")).toEqual({ id: 'a.b', args: [1, 'x y', true, null] }); expect(parseLine('a.b({x: 1, "y z": [1,2]})').args).toEqual([{ x: 1, 'y z': [1, 2] }]); expect(parseLine('a.b')).toEqual({ id: 'a.b', args: [] }); });
  it('wertet nichts als Programm aus', () => { for (const t of ['alert(1);x', 'a.b(1+1)', 'a.b(window', '=', 'a.b(1) c.d(2)']) { let args: unknown; try { args = parseLine(t).args; } catch { continue; } expect(JSON.stringify(args)).not.toMatch(/^\[2\]$/); } expect(({} as { x?: number }).x).toBeUndefined(); try { parseLine('a.b({__proto__: {x: 1}})'); } catch { /* abgelehnt ist auch recht */ } expect(({} as { x?: number }).x).toBeUndefined(); });
  it('prüft Zahl, Art und Grenzen, ehe etwas läuft', async () => { const { c, run } = make(); await expect(c.line('player.teleport(1)')).rejects.toThrow(/„z“ fehlt/); await expect(c.line('player.teleport(1, 200)')).rejects.toThrow(/größer/); await expect(c.line('player.teleport("a", 2)')).rejects.toThrow(/Zahl/); await expect(c.line('player.teleport(1,2,"c")')).rejects.toThrow(/kennt/); await expect(c.line('gibt.esnicht()')).rejects.toThrow(/gibt es nicht/); expect(run).not.toHaveBeenCalled(); expect(await c.line('player.teleport(1, 2, "a")')).toEqual([1, 2, 'a']); });
  it('lehnt doppelte Namen ab', () => { const { c } = make(); expect(() => c.add({ id: 'player.teleport', title: '', group: '', run: () => 0 })).toThrow(/vergeben/); });
});
describe('Verlauf', () => {
  it('geht vor und zurück, fasst Ziehen zusammen und springt an jede Stelle', async () => {
    let t = 0, v = 0; const h = new History(500, () => t), set = (to: number, merge?: string) => { const from = v; h.do({ label: `auf ${to}`, merge, redo: () => { v = to; }, undo: () => { v = from; } }); }; set(1); set(2, 'zug'); t = 100; set(3, 'zug'); expect(h.entries).toHaveLength(2); await h.undo(); expect(v).toBe(1); await h.redo(); expect(v).toBe(3); set(9); const first = h.entries[0]!.id; await h.goTo(first); expect(v).toBe(1); await h.goTo(0); expect(v).toBe(0); expect(h.canUndo).toBe(false);
  });
  it('macht aus einem langen Zug einen Schritt, aus zwei Zügen zwei', async () => { let t = 0, v = 0; const h = new History(500, () => t), set = (to: number) => { const from = v; h.do({ label: '', merge: 'zug', redo: () => { v = to; }, undo: () => { v = from; } }); t += 5000; }; h.dragging(true); set(1); set(2); h.dragging(false); t = 5001; h.dragging(true); set(3); h.dragging(true); set(4); h.dragging(false); expect(h.entries).toHaveLength(2); await h.undo(); expect(v).toBe(2); await h.undo(); expect(v).toBe(0); });
  it('bündelt mehrere Schritte zu einem', async () => { const l: number[] = [], h = new History(); h.batch('beide', () => { for (const n of [1, 2]) h.do({ label: '', redo: () => void l.push(n), undo: () => void l.pop() }); }); expect(h.entries).toHaveLength(1); await h.undo(); expect(l).toEqual([]); });
});
describe('Verlauf in schwierigen Lagen', () => {
  const later = () => new Promise<void>((ok) => setTimeout(ok, 1)), make = () => { const l: string[] = [], h = new History(), add = (n: string, more: object = {}) => h.do({ label: n, redo: () => void l.push(n), undo: () => void l.splice(l.lastIndexOf(n), 1), ...more }); return { l, h, add }; };
  it('verliert bei schnellen Tastendrücken keinen Schritt', async () => { const { h } = make(); let v = 3; for (const n of [1, 2, 3]) h.record({ label: String(n), redo: () => {}, undo: async () => { await later(); v--; } }); await Promise.all([h.undo(), h.undo(), h.undo()]); expect(v).toBe(0); expect(h.canUndo).toBe(false); });
  it('bleibt an einem gescheiterten Schritt nicht hängen', async () => {
    const { l, h, add } = make(); add('a'); h.record({ label: 'kaputt', redo: () => {}, undo: () => { throw new Error('Objekt fort.'); } }); add('b'); await h.undo();
    await expect(h.undo()).rejects.toThrow('„kaputt“ lässt sich nicht zurücknehmen: Objekt fort. Der nächste Versuch übergeht diesen Schritt.'); expect(h.entries[1]!.failed).toBe(true); expect(await h.undo()).toBe('a'); expect(l).toEqual([]); expect(await h.redo()).toBe('a'); expect(await h.redo()).toBe('b'); expect(l).toEqual(['a', 'b']);
  });
  it('übergeht Schritte einer Welt, die nicht mehr läuft, und führt sie dort wieder aus', async () => {
    const { l, h, add } = make(), wood = {}, hub = {}; let now: object | null = wood; h.world = () => now; add('projekt'); add('wald', { here: true }); now = hub; expect(h.entries.map((e) => e.away)).toEqual([false, true]); expect(await h.undo()).toBe('projekt'); expect(l).toEqual(['wald']);
    await h.goTo(h.entries[1]!.id); expect(l).toEqual(['wald', 'projekt']); now = wood; await h.undo(); expect(l).toEqual(['projekt']);
  });
  it('hebt verlassene Wege auf und kehrt zu ihnen zurück', async () => {
    const { l, h, add } = make(); for (const n of ['a', 'b', 'c']) add(n); await h.undo(); await h.undo(); add('x'); expect(l).toEqual(['a', 'x']); expect(h.ways.map((w) => w.map((e) => e.label))).toEqual([['b', 'c']]);
    await h.goTo(h.ways[0]![0]!.id); expect(l).toEqual(['a', 'b']); await h.redo(); expect(l).toEqual(['a', 'b', 'c']); expect(h.ways.map((w) => w.map((e) => e.label))).toEqual([['x']]); await h.goTo(h.ways[0]![0]!.id); expect(l).toEqual(['a', 'x']); await h.goTo(0); expect(l).toEqual([]);
  });
  it('findet auch über mehrere Abzweige und vom Anfang aus zurück', async () => { const { l, h, add } = make(); add('a'); add('b'); await h.undo(); add('c'); add('d'); await h.goTo(0); add('e'); const id = (n: string) => h.ways.flat().find((e) => e.label === n)!.id; await h.goTo(id('b')); expect(l).toEqual(['a', 'b']); await h.goTo(id('d')); expect(l).toEqual(['a', 'c', 'd']); await h.goTo(id('e')); expect(l).toEqual(['e']); });
  it('vergisst Wege, deren Abzweig aus dem Verlauf gefallen ist', async () => { let v = 0; const h = new History(2), add = () => h.do({ label: '', redo: () => { v++; }, undo: () => { v--; } }); add(); add(); await h.undo(); add(); expect(h.ways).toHaveLength(1); add(); add(); add(); expect(h.ways).toHaveLength(0); await h.goTo(0); expect(v).toBe(3); });
  it('zieht nach einem Rückgängig keinen Regler am alten Schritt weiter', async () => { let v = 0; const h = new History(500, () => 0), set = (to: number) => { const from = v; h.do({ label: '', merge: 'regler', redo: () => { v = to; }, undo: () => { v = from; } }); }; set(1); h.do({ label: 'anderes', redo: () => {}, undo: () => {} }); await h.undo(); set(5); expect(h.entries).toHaveLength(2); await h.undo(); expect(v).toBe(1); });
  it('streicht einen Schritt, dessen Ablage später scheitert', async () => { const { h, add } = make(); add('a'); const seen = vi.fn(), on = (e: unknown) => seen(String(e)); process.on('unhandledRejection', on); h.do({ label: 'ablegen', redo: async () => { await later(); throw new Error('voll'); }, undo: () => {} }); add('b'); await later(); await later(); await later(); process.off('unhandledRejection', on); expect(h.entries.map((e) => e.label)).toEqual(['a', 'b']); expect(seen).toHaveBeenCalledWith('Error: voll'); await h.goTo(0); expect(h.canUndo).toBe(false); });
  it('merkt sich während einer Prüfung nur, was der Benutzer selbst ändert', () => { const { h, add } = make(); h.quiet++; add('von der Prüfung', { kind: 'sandbox' }); add('an der Welt', { here: true }); add('Prüfung umbenennen', { kind: 'store' }); h.quiet--; expect(h.entries.map((e) => e.label)).toEqual(['Prüfung umbenennen']); });
  it('kennzeichnet dauerhafte und vorübergehende Schritte, auch in Gruppen', () => { const { h, add } = make(); h.batch('gemischt', () => { add('a', { kind: 'sandbox' }); add('b', { kind: 'project' }); }); h.batch('welt', () => { add('a', { kind: 'sandbox', here: true }); add('b', { kind: 'sandbox', here: true }); }); expect(h.entries.map((e) => e.kind)).toEqual(['project', 'sandbox']); });
});
describe('Projekt sichern und laden', () => {
  const make = () => { const h = new History(), p = new Project(new Docs(memoryShelf(), null), h), s = p.section<{ n: number }>({ id: 'probe', title: 'Probe', empty: () => ({ n: 0 }), check: (r) => { if (typeof (r as { n?: unknown })?.n !== 'number') throw new Error('Zahl fehlt'); return r as { n: number }; } }); return { h, p, s }; };
  it('behält bei „Speichern unter“ Inhalt und Verlauf, das alte Projekt bleibt', async () => { const { h, p, s } = make(); s.edit('eins', (d) => { d.n = 1; }); p.rename('Alt'); await p.save(); const old = p.id; s.edit('zwei', (d) => { d.n = 2; }); p.fork('Neu'); await p.save(); expect(p.id).not.toBe(old); await h.undo(); expect(s.data.n).toBe(1); await p.open(old); expect([p.name, s.data.n]).toEqual(['Alt', 1]); });
  it('lässt das offene Projekt bei einer unbrauchbaren Datei unberührt', () => { const { h, p, s } = make(); s.edit('eins', (d) => { d.n = 1; }); const { id } = p; for (const raw of [null, {}, { format: 1 }, { format: 2, sections: {} }, { format: 1, sections: { probe: { n: 'x' } } }]) expect(() => p.adopt(raw, 'Fremd')).toThrow(); expect([p.id, p.name, s.data.n, h.entries.length]).toEqual([id, 'Unbenanntes Projekt', 1, 1]); });
});
describe('Unterschiede', () => { it('beschreibt eine Änderung und nimmt sie zurück', () => { const a = { x: 1, l: [1, 2, 3], o: { a: 'b' } }, b = { x: 2, l: [1, 3], n: null } as unknown as typeof a, c = diff(a, b), at = structuredClone(a); expect(patch(at, c)).toEqual(b); expect(patch(structuredClone(b), invert(c))).toEqual(a); }); });

describe('Fensteranordnung', () => {
  const base = (): L.Layout => ({ root: L.split('row', [0.2, 0.8], L.tabs(['a'], 'left'), L.tabs(['b', 'c'], 'center')), floats: [] }), ids = (l: L.Layout) => L.groups(l).flatMap((g) => g.tabs).sort();
  it('verliert beim Umordnen nie ein Fenster', () => { let l = base(), k = 7; const all = ['a', 'b', 'c'], rnd = (n: number) => (k = (k * 48271) % 2147483647) % n; for (let i = 0; i < 400; i++) { const id = all[rnd(3)]!, near = all[rnd(3)]!; l = rnd(4) ? L.place(l, id, near, (['center', 'left', 'right', 'top', 'bottom'] as const)[rnd(5)]!) : L.float(l, id, 10, 10); expect(ids(l), `Schritt ${i}`).toEqual(all); const walk = (n: L.Dockable): void => { if (n.type === 'tabs') { expect(n.tabs).toContain(n.active); return; } expect(n.kids.length).toBeGreaterThan(1); expect(n.sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(1); n.kids.forEach(walk); }; if (L.groups({ ...l, floats: [] }).some((g) => g.tabs.length)) walk(l.root); } });
  it('Aufräumen verändert fertige Anteile nicht mehr, auch nicht in der letzten Stelle', () => { const l: L.Layout = { root: L.split('row', [0.10475940507436573, 0.6752405949256346, 0.22000000000000008], L.tabs(['a'], 'left'), L.tabs(['b'], 'center'), L.tabs(['c'], 'right')), floats: [] }; let t = L.tidy(l); const once = JSON.stringify(t); for (let i = 0; i < 5; i++) t = L.tidy(t); expect(JSON.stringify(t)).toBe(once); });
  it('öffnet Neues an seiner Heimat und schließt spurlos', () => { let l = L.placeAtEdge(base(), 'd', 'left'); expect(L.groupOf(l, 'd')!.tabs).toEqual(['a', 'd']); l = L.placeAtEdge(l, 'e', 'bottom'); expect((l.root as L.Split).dir).toBe('col'); l = L.tidy(L.without(l, 'e')); expect(ids(l)).toEqual(['a', 'b', 'c', 'd']); });
  it('gibt Zeitleisten unten mehr Höhe, nimmt sie zurück und achtet eine selbst gezogene Grenze', () => {
    const low = (l: L.Layout) => (l.root as L.Split).sizes[1]!, make = (active: string, held = false): L.Layout => ({ root: { ...L.split('col', [0.7, 0.3], L.tabs(['v'], 'center'), L.tabs(['konsole', 'film'], 'bottom', active)), ...(held ? { held } : {}) }, floats: [] }), tall = (id: string) => id === 'film';
    let l = L.stretch(make('film'), tall, 0.48); expect(low(l)).toBeCloseTo(0.48); expect((l.root as L.Split).sizes[0]).toBeCloseTo(0.52); l = L.sound(JSON.parse(JSON.stringify(l)), () => true)!; expect(low(L.stretch(L.activate(l, 'konsole'), tall, 0.48))).toBeCloseTo(0.3); expect(low(L.stretch(make('film', true), tall, 0.48))).toBeCloseTo(0.3); expect(low(L.stretch(make('konsole'), tall, 0.48))).toBeCloseTo(0.3);
  });
  it('hält schwebende Fenster im Bild, auch nach einem Wechsel auf einen kleineren Bildschirm', () => { const l = L.inside(L.float(base(), 'b', 1900, 900, 460, 1200), 1366, 768), f = l.floats[0]!; expect(f.x + f.w).toBeLessThanOrEqual(1366); expect(f.y + f.h).toBeLessThanOrEqual(768); expect(f.y).toBeGreaterThan(30); });
  it('nimmt Unlesbares nicht an und lässt Unbekanntes weg', () => { expect(L.sound(null, () => true)).toBeNull(); expect(L.sound({ root: 'x' }, () => true)).toBeNull(); const l = L.sound({ root: L.split('row', [1, NaN], L.tabs(['a', 'weg']), L.tabs(['a', 'b'])), floats: [{ x: 'x', tabs: L.tabs(['c']) }] }, (id) => id !== 'weg')!; expect(ids(l)).toEqual(['a', 'b', 'c']); expect(l.floats[0]!.x).toBe(80); });
});
describe('Projekt und Ablage', () => {
  it('macht Änderungen rückgängig, sichert und öffnet sie wieder', async () => {
    const docs = new Docs(memoryShelf(), null), h = new History(), p = new Project(docs, h), s = p.section<{ n: number }>({ id: 'probe', title: 'Probe', empty: () => ({ n: 0 }) }); s.edit('erhöhen', (d) => { d.n = 5; }); expect(p.dirty).toBe(true); await h.undo(); expect(s.data.n).toBe(0); await h.redo(); p.rename('Eins'); await p.save({ local: true }); const id = p.id; await p.save(); p.create(); expect(s.data.n).toBe(0); await p.open(id); expect(s.data.n).toBe(5); expect(p.name).toBe('Eins');
  });
  it('öffnet das letzte Projekt nicht mehr, wenn inzwischen Neues entstanden ist', async () => {
    const docs = new Docs(memoryShelf(), null), def = { id: 'probe', title: 'Probe', empty: () => ({ n: 0 }) }, old = new Project(docs, new History()); old.section<{ n: number }>(def).edit('alt', (d) => { d.n = 1; }); await old.save();
    const p = new Project(docs, new History()), s = p.section<{ n: number }>(def), opening = p.open(old.id, () => !p.dirty); s.edit('neu', (d) => { d.n = 7; }); expect(await opening).toBe(false); expect(s.data.n).toBe(7); expect(await p.open(old.id)).toBe(true); expect(s.data.n).toBe(1);
  });
  it('überschreibt nie stillschweigend eine fremde Fassung und arbeitet ohne Server weiter', async () => {
    const store = new Map<string, { rev: number; body: unknown }>(); let off = false; const remote = { info: async () => null!, list: async () => { if (off) throw new RemoteFault(0, 'aus'); return []; }, revs: async () => [], read: async (id: string) => { const d = store.get(id); if (!d) throw new RemoteFault(404, ''); return d; }, put: async (id: string, base: number, _k: string, _n: string, body: unknown) => { if (off) throw new RemoteFault(0, 'aus'); if ((store.get(id)?.rev ?? 0) !== base) throw new RemoteFault(409, ''); store.set(id, { rev: base + 1, body }); return { id, rev: base + 1 } as never; }, drop: async () => {} } as unknown as Remote;
    const a = new Docs(memoryShelf(), remote), b = new Docs(memoryShelf(), remote); await a.save('project-x1', 'project', 'X', { v: 1 }); await b.read('project-x1').catch(() => null); await expect(b.save('project-x1', 'project', 'X', { v: 2 })).rejects.toThrow(/anderen Fenster/); off = true; const h = await a.save('project-x1', 'project', 'X', { v: 3 }); expect(h.dirty).toBe(true); expect((await a.read<{ v: number }>('project-x1'))!.body.v).toBe(3); expect(store.get('project-x1')!.body).toEqual({ v: 1 });
  });
});
describe('Sichern, während die Selbstsicherung dazwischenkommt', () => {
  const rig = () => { let release = () => {}; const gate = new Promise<void>((ok) => { release = ok; }), sent: unknown[] = [], remote = { info: async () => null!, list: async () => [], revs: async () => [], read: async () => ({ rev: 1, body: null }), put: async (id: string, base: number, kind: 'project', name: string, body: unknown) => { sent.push(structuredClone(body)); await gate; return { id, rev: base + 1, kind, name, bytes: 1, savedAt: 1 }; }, drop: async () => {}, saves: async () => [], save: async () => '' }, shelf = memoryShelf(); return { docs: new Docs(shelf, remote as never), shelf, release, sent }; };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  it('meldet den hochgeladenen Stand als gesichert, nicht als „nur auf diesem Rechner“', async () => { const { docs, shelf, release } = rig(), up = docs.save('project-x1', 'project', 'X', { v: 1 }); await wait(5); await docs.save('project-x1', 'project', 'X', { v: 1 }, { local: true }); release(); expect(await up).toMatchObject({ dirty: false, base: 1 }); expect(await shelf.get('project-x1')).toMatchObject({ dirty: false, base: 1, body: { v: 1 } }); });
  it('verliert dabei keine neuere Änderung', async () => { const { docs, shelf, release } = rig(), up = docs.save('project-x1', 'project', 'X', { v: 1 }); await wait(5); await docs.save('project-x1', 'project', 'X', { v: 2 }, { local: true }); release(); expect(await up).toMatchObject({ dirty: false }); expect(await shelf.get('project-x1')).toMatchObject({ dirty: true, base: 1, body: { v: 2 } }); });
});
describe('Szene, Tasten, Zahlen, Uhr', () => {
  it('führt Quellen zusammen und hält eine fehlerhafte aus', () => { const s = new SceneIndex(), quiet = vi.spyOn(console, 'error').mockImplementation(() => {}); s.add({ id: 'gut', list: () => [{ ref: 'gut:1', name: 'A', branch: 'npcs', parent: null }], get: () => null, fields: () => [{ kind: 'text', key: 'a', label: 'A', get: () => '' }] }); s.add({ id: 'schlecht', list: () => { throw new Error('x'); }, get: () => null, fields: () => [] }); s.extend('gut', () => [{ kind: 'bool', key: 'b', label: 'B', get: () => true }]); expect(s.list()).toHaveLength(1); expect(s.fields('gut:1').map((f) => f.key)).toEqual(['a', 'b']); quiet.mockRestore(); });
  it('meldet eine Auswahl nur, wenn sie sich ändert', () => { const s = new Selection(), f = vi.fn(); s.bus.on('change', f); s.set('a:1'); s.set(['a:1']); s.toggle('a:2'); expect(s.main).toBe('a:2'); s.toggle('a:2'); expect(f).toHaveBeenCalledTimes(3); });
  it('richtet sich nach dem Buchstaben, nicht nach der Lage der Taste', () => { const e = (o: object) => ({ ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...o }) as KeyboardEvent; expect(chordOf(e({ key: 'z', code: 'KeyY', metaKey: true }))).toBe('Ctrl+Z'); expect(chordOf(e({ key: 'Z', code: 'KeyY', ctrlKey: true, shiftKey: true }))).toBe('Ctrl+Shift+Z'); expect(chordOf(e({ key: ' ', code: 'Space' }))).toBe('Space'); expect(chordOf(e({ key: '!', code: 'Digit1', shiftKey: true }))).toBe('Shift+1'); });
  it('rechnet Eingaben aus und lehnt alles andere ab', () => { expect([calc('1,5*2'), calc('-(2+3)*4'), calc('10/4-1'), calc('.5')]).toEqual([3, -20, 1.5, 0.5]); expect([calc('alert(1)'), calc('1/0'), calc('2+'), calc(''), calc('1 2x')]).toEqual([null, null, null, null, null]); });
  it('zählt Einzelschritte genau und zerlegt große Schritte', () => { const c = new Clock(); expect(c.plan(0.016)).toEqual([0.016]); c.step(2); expect([c.plan(1), c.plan(1), c.plan(1)].map((l) => l[0]! > 0)).toEqual([true, true, false]); c.paused = false; c.scale = 8; expect(c.plan(0.05).reduce((a, b) => a + b, 0)).toBeCloseTo(0.4); expect(Math.max(...c.plan(0.05))).toBeLessThanOrEqual(0.1); });
});

describe('Warten am Fortschritt', () => {
  /** Uhr und Taktgeber von Hand: `tick(ms)` lässt Zeit vergehen. */
  const run = async (o: Partial<Parameters<typeof patiently>[0]>, play: (tick: (ms: number) => void) => void): Promise<string> => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    try { let out = 'offen'; patiently({ done: () => false, sign: () => 0, why: 'steht', still: 1000, ...o }).then(() => { out = 'fertig'; }, (e: Error) => { out = e.message; }); play((ms) => { vi.advanceTimersByTime(ms); }); await Promise.resolve(); await Promise.resolve(); return out; } finally { vi.useRealTimers(); }
  };
  it('gibt nur nach langem Stillstand auf', async () => {
    let n = 0; expect(await run({}, (t) => t(900))).toBe('offen'); expect(await run({}, (t) => t(1200))).toBe('steht'); expect(await run({ sign: () => n }, (t) => { for (let i = 0; i < 20; i++) { t(900); n++; } })).toBe('offen');
  });
  it('erkennt Fertig und Gescheitert sofort und reicht Fehler weiter', async () => {
    expect(await run({ done: () => true }, (t) => t(60))).toBe('fertig'); expect(await run({ failed: () => new Error('kaputt') }, (t) => t(60))).toBe('kaputt'); expect(await run({ done: () => { throw new Error('Szene fort'); } }, (t) => t(60))).toBe('Szene fort');
  });
  it('zählt Zeit nicht, in der der Browser am Stück rechnet', async () => {
    const real = performance.now.bind(performance); let skip = 0; const spy = vi.spyOn(performance, 'now').mockImplementation(() => real() + skip);
    try { let out = 'offen'; void patiently({ done: () => false, sign: () => 0, why: 'steht', still: 400, every: 10 }).catch((e: Error) => { out = e.message; }); for (let i = 0; i < 4; i++) { skip += 90_000; await new Promise((r) => setTimeout(r, 15)); } expect(out).toBe('offen'); } finally { spy.mockRestore(); }
  });
});

describe('Löschen, während noch gesichert wird', () => {
  /** Server im Speicher; jede Antwort von `put` und `list` wartet, bis der Test sie freigibt. */
  const rig = () => {
    const far = new Map<string, { rev: number; body: unknown }>(), waiting: (() => void)[] = [], gate = () => new Promise<void>((ok) => { waiting.push(ok); }), doc = (id: string) => ({ id, rev: far.get(id)!.rev, kind: 'save' as const, name: 'K', bytes: 1, savedAt: 1 });
    const remote = { info: async () => null!, list: async () => { const l = [...far.keys()].map(doc); await gate(); return l; }, revs: async (id: string) => (far.has(id) ? [doc(id)] : []), read: async (id: string) => far.get(id)!, put: async (id: string, base: number, _k: unknown, _n: string, body: unknown) => { await gate(); far.set(id, { rev: base + 1, body }); return doc(id); }, drop: async (id: string) => { far.delete(id); }, saves: async () => [], save: async () => '' } as unknown as Remote;
    const docs = new Docs(memoryShelf(), remote), until = async (n: number) => { for (let i = 0; i < 50 && waiting.length < n; i++) await Promise.resolve(); expect(waiting.length).toBeGreaterThanOrEqual(n); }; return { far, docs, until, go: () => { for (const f of waiting.splice(0)) f(); } };
  };
  it('eine Sicherung, die noch unterwegs war, legt das Gelöschte nicht wieder an', async () => {
    const { far, docs, until, go } = rig(), late = docs.save('save-a', 'save', 'K', { v: 1 }); await until(1); await docs.remove('save-a'); go(); await late; expect([...far.keys()]).toEqual([]); expect(await docs.read('save-a')).toBeNull(); const l = docs.list('save'); await until(1); go(); expect(await l).toEqual([]);
  });
  it('was danach zurückgeholt wurde, bleibt', async () => {
    const { far, docs, until, go } = rig(), late = docs.save('save-a', 'save', 'K', { v: 1 }); await until(1); await docs.remove('save-a'); const back = docs.save('save-a', 'save', 'K', { v: 2 }, { force: true }); await until(2); go(); await Promise.all([late, back]); expect(far.get('save-a')!.body).toEqual({ v: 2 }); expect((await docs.read<{ v: number }>('save-a'))!.body).toEqual({ v: 2 });
  });
  it('eine Liste von vor dem Löschen nennt es nicht mehr', async () => { const { docs, until, go } = rig(), s = docs.save('save-a', 'save', 'K', { v: 1 }); await until(1); go(); await s; const l = docs.list('save'); await until(1); await docs.remove('save-a'); go(); expect(await l).toEqual([]); });
});

describe('Schritte, die auf die Ablage warten', () => {
  it('ein sofortiges Strg+Z trifft den laufenden Schritt, nicht den davor', async () => {
    const h = new History(), done: string[] = []; let go = () => {}; h.record({ label: 'davor', redo() {}, undo: () => { done.push('davor zurück'); } });
    const run = h.perform({ label: 'löschen', redo: () => new Promise<void>((ok) => { go = ok; }), undo: () => { done.push('löschen zurück'); } }), back = h.undo(); expect(done).toEqual([]); go(); await run; expect(await back).toBe('löschen'); expect(done).toEqual(['löschen zurück']); expect(h.entries.map((e) => [e.label, e.done])).toEqual([['davor', true], ['löschen', false]]);
  });
  it('scheitert er, steht nichts im Verlauf und der Aufrufer erfährt es', async () => { const h = new History(); await expect(h.perform({ label: 'x', redo: () => Promise.reject(new Error('voll')), undo() {} })).rejects.toThrow('voll'); expect(h.entries).toEqual([]); await h.perform({ label: 'y', redo() {}, undo() {} }); expect(h.entries).toHaveLength(1); });
});
