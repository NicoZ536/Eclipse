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
  it('bündelt mehrere Schritte zu einem', async () => { const l: number[] = [], h = new History(); h.batch('beide', () => { for (const n of [1, 2]) h.do({ label: '', redo: () => void l.push(n), undo: () => void l.pop() }); }); expect(h.entries).toHaveLength(1); await h.undo(); expect(l).toEqual([]); });
});
describe('Unterschiede', () => { it('beschreibt eine Änderung und nimmt sie zurück', () => { const a = { x: 1, l: [1, 2, 3], o: { a: 'b' } }, b = { x: 2, l: [1, 3], n: null } as unknown as typeof a, c = diff(a, b), at = structuredClone(a); expect(patch(at, c)).toEqual(b); expect(patch(structuredClone(b), invert(c))).toEqual(a); }); });

describe('Fensteranordnung', () => {
  const base = (): L.Layout => ({ root: L.split('row', [0.2, 0.8], L.tabs(['a'], 'left'), L.tabs(['b', 'c'], 'center')), floats: [] }), ids = (l: L.Layout) => L.groups(l).flatMap((g) => g.tabs).sort();
  it('verliert beim Umordnen nie ein Fenster', () => { let l = base(), k = 7; const all = ['a', 'b', 'c'], rnd = (n: number) => (k = (k * 48271) % 2147483647) % n; for (let i = 0; i < 400; i++) { const id = all[rnd(3)]!, near = all[rnd(3)]!; l = rnd(4) ? L.place(l, id, near, (['center', 'left', 'right', 'top', 'bottom'] as const)[rnd(5)]!) : L.float(l, id, 10, 10); expect(ids(l), `Schritt ${i}`).toEqual(all); const walk = (n: L.Dockable): void => { if (n.type === 'tabs') { expect(n.tabs).toContain(n.active); return; } expect(n.kids.length).toBeGreaterThan(1); expect(n.sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(1); n.kids.forEach(walk); }; if (L.groups({ ...l, floats: [] }).some((g) => g.tabs.length)) walk(l.root); } });
  it('öffnet Neues an seiner Heimat und schließt spurlos', () => { let l = L.placeAtEdge(base(), 'd', 'left'); expect(L.groupOf(l, 'd')!.tabs).toEqual(['a', 'd']); l = L.placeAtEdge(l, 'e', 'bottom'); expect((l.root as L.Split).dir).toBe('col'); l = L.tidy(L.without(l, 'e')); expect(ids(l)).toEqual(['a', 'b', 'c', 'd']); });
  it('nimmt Unlesbares nicht an und lässt Unbekanntes weg', () => { expect(L.sound(null, () => true)).toBeNull(); expect(L.sound({ root: 'x' }, () => true)).toBeNull(); const l = L.sound({ root: L.split('row', [1, NaN], L.tabs(['a', 'weg']), L.tabs(['a', 'b'])), floats: [{ x: 'x', tabs: L.tabs(['c']) }] }, (id) => id !== 'weg')!; expect(ids(l)).toEqual(['a', 'b', 'c']); expect(l.floats[0]!.x).toBe(80); });
});
describe('Projekt und Ablage', () => {
  it('macht Änderungen rückgängig, sichert und öffnet sie wieder', async () => {
    const docs = new Docs(memoryShelf(), null), h = new History(), p = new Project(docs, h), s = p.section<{ n: number }>({ id: 'probe', title: 'Probe', empty: () => ({ n: 0 }) }); s.edit('erhöhen', (d) => { d.n = 5; }); expect(p.dirty).toBe(true); await h.undo(); expect(s.data.n).toBe(0); await h.redo(); p.rename('Eins'); await p.save({ local: true }); const id = p.id; await p.save(); p.create(); expect(s.data.n).toBe(0); await p.open(id); expect(s.data.n).toBe(5); expect(p.name).toBe('Eins');
  });
  it('überschreibt nie stillschweigend eine fremde Fassung und arbeitet ohne Server weiter', async () => {
    const store = new Map<string, { rev: number; body: unknown }>(); let off = false; const remote = { info: async () => null!, list: async () => { if (off) throw new RemoteFault(0, 'aus'); return []; }, revs: async () => [], read: async (id: string) => { const d = store.get(id); if (!d) throw new RemoteFault(404, ''); return d; }, put: async (id: string, base: number, _k: string, _n: string, body: unknown) => { if (off) throw new RemoteFault(0, 'aus'); if ((store.get(id)?.rev ?? 0) !== base) throw new RemoteFault(409, ''); store.set(id, { rev: base + 1, body }); return { id, rev: base + 1 } as never; }, drop: async () => {} } as unknown as Remote;
    const a = new Docs(memoryShelf(), remote), b = new Docs(memoryShelf(), remote); await a.save('project-x1', 'project', 'X', { v: 1 }); await b.read('project-x1').catch(() => null); await expect(b.save('project-x1', 'project', 'X', { v: 2 })).rejects.toThrow(/anderen Fenster/); off = true; const h = await a.save('project-x1', 'project', 'X', { v: 3 }); expect(h.dirty).toBe(true); expect((await a.read<{ v: number }>('project-x1'))!.body.v).toBe(3); expect(store.get('project-x1')!.body).toEqual({ v: 1 });
  });
});
describe('Szene, Tasten, Zahlen, Uhr', () => {
  it('führt Quellen zusammen und hält eine fehlerhafte aus', () => { const s = new SceneIndex(), quiet = vi.spyOn(console, 'error').mockImplementation(() => {}); s.add({ id: 'gut', list: () => [{ ref: 'gut:1', name: 'A', branch: 'npcs', parent: null }], get: () => null, fields: () => [{ kind: 'text', key: 'a', label: 'A', get: () => '' }] }); s.add({ id: 'schlecht', list: () => { throw new Error('x'); }, get: () => null, fields: () => [] }); s.extend('gut', () => [{ kind: 'bool', key: 'b', label: 'B', get: () => true }]); expect(s.list()).toHaveLength(1); expect(s.fields('gut:1').map((f) => f.key)).toEqual(['a', 'b']); quiet.mockRestore(); });
  it('meldet eine Auswahl nur, wenn sie sich ändert', () => { const s = new Selection(), f = vi.fn(); s.bus.on('change', f); s.set('a:1'); s.set(['a:1']); s.toggle('a:2'); expect(s.main).toBe('a:2'); s.toggle('a:2'); expect(f).toHaveBeenCalledTimes(3); });
  it('richtet sich nach dem Buchstaben, nicht nach der Lage der Taste', () => { const e = (o: object) => ({ ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...o }) as KeyboardEvent; expect(chordOf(e({ key: 'z', code: 'KeyY', metaKey: true }))).toBe('Ctrl+Z'); expect(chordOf(e({ key: 'Z', code: 'KeyY', ctrlKey: true, shiftKey: true }))).toBe('Ctrl+Shift+Z'); expect(chordOf(e({ key: ' ', code: 'Space' }))).toBe('Space'); expect(chordOf(e({ key: '!', code: 'Digit1', shiftKey: true }))).toBe('Shift+1'); });
  it('rechnet Eingaben aus und lehnt alles andere ab', () => { expect([calc('1,5*2'), calc('-(2+3)*4'), calc('10/4-1'), calc('.5')]).toEqual([3, -20, 1.5, 0.5]); expect([calc('alert(1)'), calc('1/0'), calc('2+'), calc(''), calc('1 2x')]).toEqual([null, null, null, null, null]); });
  it('zählt Einzelschritte genau und zerlegt große Schritte', () => { const c = new Clock(); expect(c.plan(0.016)).toEqual([0.016]); c.step(2); expect([c.plan(1), c.plan(1), c.plan(1)].map((l) => l[0]! > 0)).toEqual([true, true, false]); c.paused = false; c.scale = 8; expect(c.plan(0.05).reduce((a, b) => a + b, 0)).toBeCloseTo(0.4); expect(Math.max(...c.plan(0.05))).toBeLessThanOrEqual(0.1); });
});
