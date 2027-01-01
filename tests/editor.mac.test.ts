import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { DevDoc } from '../src/contracts/dev';
import { type Command, Commands } from '../src/editor/core/commands';
import { Docs, type LocalDoc, type Remote, RemoteFault, type Shelf, memoryShelf } from '../src/editor/core/docs';
import { History } from '../src/editor/core/history';
import { Keys, isKey } from '../src/editor/core/keys';
import { TWINS, ctrlClick, macChord, macWords, twinOf } from '../src/editor/core/mac';
import { Project } from '../src/editor/core/project';
import { EVERY, Rescue, openId } from '../src/editor/core/rescue';
import { Wheel, type WheelLike, grow, pinchAsWheel, slide } from '../src/editor/core/wheel';

/** Alle Kürzel, die der Quelltext des Editors vergibt */
const ROOT = resolve(import.meta.dirname, '../src/editor'), files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
const sources = files(ROOT).map((f) => [f.slice(ROOT.length + 1), readFileSync(f, 'utf8')] as const), given = new Set(sources.flatMap(([, s]) => [...s.matchAll(/\bkey: (?:[^',}]*\? )?'([^']+)'/g)].map((m) => m[1]!)));
const press = (key: string, code: string, o: Partial<KeyboardEvent> = {}): KeyboardEvent => ({ key, code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, target: null, preventDefault: vi.fn(), stopPropagation: vi.fn(), ...o }) as unknown as KeyboardEvent;
const field = () => ({ closest: (s: string) => (s.includes('textarea') ? {} : null), matches: () => false }) as unknown as EventTarget;
const keysOf = (...l: [string, string][]) => { const c = new Commands(), run: Record<string, ReturnType<typeof vi.fn>> = {}; for (const [id, key] of l) c.add({ id, title: id, group: '', key, run: (run[id] = vi.fn()) } as Command); const k = new Keys(c, () => {}); k.mac = true; return { k, run }; };

describe('Kürzel am Mac', () => {
  it('stehen so da wie auf seiner Tastatur und in seinen Menüs', () => { expect(['Ctrl+S', 'Ctrl+Shift+Z', 'Alt+N', 'Delete', 'F5', 'Shift+F1', 'Ctrl+1', 'F12', 'Escape', 'Ctrl+,', 'Home'].map((k) => macChord(k))).toEqual(['⌘S', '⇧⌘Z', '⌥N', '⌫', '⌥P', '⌥⇧I', '⌥⇧1', 'fn F12', 'Esc', '⌘,', 'fn ←']); });
  it('auch mitten in Sätzen, ohne den übrigen Text anzufassen', () => {
    for (const [a, b] of [['Gelöscht. Strg+Z holt sie zurück.', 'Gelöscht. ⌘Z holt sie zurück.'], ['Beendet die Aufnahme (Strg+Umschalt+E)', 'Beendet die Aufnahme (⇧⌘E)'], ['Anhalten (F6)', 'Anhalten (⌥H)'], ['Drücke F5 und probiere', 'Drücke ⌥P und probiere'], ['F5 wechselt ins Spiel', '⌥P wechselt ins Spiel'], ['Einrasten (Strg kehrt es um)', 'Einrasten (⌘ kehrt es um)'],
      ['Ziehen verschiebt alle, Alt und Ziehen verdoppelt, Entf löscht.', 'Ziehen verschiebt alle, ⌥ und Ziehen verdoppelt, ⌫ löscht.'], ['mit Alt geht es feiner', 'mit ⌥ geht es feiner'], ['Strg+1–9 sichern, 1–9 laden', '⌥⇧1–9 sichern, 1–9 laden'], ['Zurück (Alt+Pfeil links)', 'Zurück (⌥←)'], ['Umschalt+Klick setzt mehrere', '⇧ + Klick setzt mehrere'], ['Strg+Enter übernimmt es', '⌘↩ übernimmt es']]) expect(macWords(a!)).toBe(b);
    for (const t of ['Alter Wächter', 'Altar der Alten', 'Alt', 'Stand F5', 'Entferntes', 'Entfernen', 'Umschalten', 'Farbe #F5F6F7', 'Alte Straße']) expect(macWords(t)).toBe(t);
  });
  it('jede F-Taste hat eine zweite ohne fn, und keine davon ist vergeben', () => {
    expect([...given].filter((k) => /(^|\+)F\d+$/.test(k) && !TWINS[k])).toEqual([]); expect(Object.values(TWINS).filter((k) => k !== 'Backspace' && given.has(k))).toEqual([]); expect(new Set(Object.values(TWINS)).size).toBe(Object.keys(TWINS).length);
  });
  it('⌫ löscht, ⌥P wechselt ins Spiel; eine eigene Belegung geht vor', () => {
    const { k, run } = keysOf(['object.remove', 'Delete'], ['view.toggle', 'F5'], ['eigen.a', 'X']); k.handle(press('Backspace', 'Backspace')); expect(run['object.remove']).toHaveBeenCalledTimes(1); k.handle(press('π', 'KeyP', { altKey: true })); expect(run['view.toggle']).toHaveBeenCalledTimes(1);
    k.custom = { 'eigen.a': 'Alt+P' }; k.handle(press('π', 'KeyP', { altKey: true })); expect(run['eigen.a']).toHaveBeenCalledTimes(1); expect(run['view.toggle']).toHaveBeenCalledTimes(1); expect(isKey(press('€', 'KeyE', { altKey: true }), 'F2')).toBe(true); expect(twinOf('Backspace')).toBe('Delete');
  });
  it('Esc bricht das Warten auf einen Klick ab, auch aus dem Spielbild; danach gilt es wieder dem Editor', () => { const { k, run } = keysOf(['edit.none', 'Escape']), off = vi.fn(), end = k.onEscape(off); expect(k.handle(press('Escape', 'Escape'))).toBe(true); expect(off).toHaveBeenCalledTimes(1); expect(run['edit.none']).not.toHaveBeenCalled(); end(); k.handle(press('Escape', 'Escape')); expect(run['edit.none']).toHaveBeenCalledTimes(1); });
  it('Im Zahlenfeld gilt Option als Kürzel: Dort gibt es nichts zu schreiben', () => { const zahl = { closest: (s: string) => (s.includes('data-own-keys') ? null : {}), matches: (s: string) => s.includes('decimal') } as unknown as EventTarget, { k, run } = keysOf(['view.form', 'Alt+K']); k.mac = true; k.handle(press('˚', 'KeyK', { altKey: true, target: zahl })); expect(run['view.form']).toHaveBeenCalledTimes(1); });
  it('Option schreibt im Textfeld Zeichen (@ [ ] { }) und löst dort nichts aus; Cmd+S gilt weiter', () => {
    const { k, run } = keysOf(['view.left', 'Alt+5'], ['console.open', 'F4'], ['project.save', 'Ctrl+S']); expect(k.handle(press('[', 'Digit5', { altKey: true, target: field() }))).toBe(false); expect(k.handle(press('@', 'KeyL', { altKey: true, target: field() }))).toBe(false); expect(run['view.left']).not.toHaveBeenCalled();
    expect(k.handle(press('s', 'KeyS', { metaKey: true, target: field() }))).toBe(true); expect(k.handle(press('[', 'Digit5', { altKey: true }))).toBe(true);
  });
  it('kein Fenster prüft nur auf Strg oder nur auf Entf', () => {
    const bad = sources.flatMap(([f, s]) => s.split('\n').flatMap((l, i) => [...l.matchAll(/(\w+)\.ctrlKey(?! ?[|,&]{1,2} ?\1\.metaKey)/g)].filter((m) => !/^(core\/(mac|wheel|keys)|modules\/console\/view)\.ts/.test(f) && !l.slice(Math.max(0, m.index - 30), m.index).includes('metaKey') && !l.slice(m.index, m.index + 60).includes('metaKey')).map(() => `${f}:${i + 1}`)));
    expect(bad).toEqual([]); expect(sources.flatMap(([f, s]) => s.split('\n').flatMap((l, i) => (/\.key === 'Delete'(?! \|\| \w+\.key === 'Backspace')/.test(l.replace(/\w+\.key === 'Backspace' \|\| \w+\.key === 'Delete'/g, '')) ? [`${f}:${i + 1}`] : [])))).toEqual([]);
  });
});

describe('Trackpad', () => {
  const wheel = (o: Partial<WheelLike>): WheelLike => ({ deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, timeStamp: 0, ...o });
  it('auf Flächen schieben zwei Finger, Rad und Kneifen holen heran', () => {
    const w = new Wheel(), did: [string, ...number[]][] = [], go = (e: Partial<WheelLike>) => slide(w, wheel(e), 'auto', (x, y) => did.push(['schieben', x, y]), (k) => did.push(['heran', k])); go({ deltaX: 3, deltaY: 8, wheelDeltaY: -24, timeStamp: 1000 }); expect(did.pop()).toEqual(['schieben', -3, -8]);
    go({ deltaY: -100, wheelDeltaY: 120, timeStamp: 3000 }); expect(did.pop()![1]).toBeGreaterThan(1.05); go({ deltaY: -4, ctrlKey: true, timeStamp: 5000 }); expect(did.pop()![1]).toBeCloseTo(Math.exp(0.044), 6);
  });
  it('Kneifen wirkt auch in der Zeitleiste spürbar, ein Rad mit Strg wie bisher', () => { expect(grow(wheel({ deltaY: -10, ctrlKey: true }), 0.0016)).toBeCloseTo(Math.exp(0.11), 6); expect(grow(wheel({ deltaY: -100, ctrlKey: true }), 0.0016)).toBeCloseTo(Math.exp(0.16), 6); });
  it('Safaris Geste kommt als Rad an: doppelt gespreizt heißt doppelt so groß, und die Seite bleibt, wie sie ist', () => {
    class Turn extends Event { deltaX = 0; deltaMode = 0; deltaY: number; ctrlKey: boolean; constructor(t: string, o: { deltaY: number; ctrlKey: boolean; cancelable: boolean }) { super(t, o); this.deltaY = o.deltaY; this.ctrlKey = o.ctrlKey; } } const w = Object.assign(new EventTarget(), { WheelEvent: Turn }); pinchAsWheel(w as unknown as Window); let zoom = 1; const reader = new Wheel(); w.addEventListener('wheel', (e) => slide(reader, e as unknown as WheelLike, 'auto', () => expect.fail('schiebt'), (k) => { zoom *= k; }));
    const send = (type: string, scale: number) => { const e = Object.assign(new Event(type, { cancelable: true }), { scale, clientX: 5, clientY: 5 }); w.dispatchEvent(e); expect(e.defaultPrevented).toBe(true); }; send('gesturestart', 1); for (const s of [1.2, 1.5, 1.8, 2]) send('gesturechange', s); send('gestureend', 2); expect(zoom).toBeCloseTo(2, 5); send('gesturestart', 1); send('gesturechange', 0.8); expect(zoom).toBeCloseTo(1.6, 5);
  });
  it('ctrl und Klick kommt als rechte Taste an, bis losgelassen wird', () => {
    class P extends Event { pointerType = 'mouse'; button: number; buttons: number; ctrlKey: boolean; metaKey = false; shiftKey = false; altKey = false; pointerId = 1; clientX = 0; clientY = 0; screenX = 0; screenY = 0; constructor(t: string, o: Partial<PointerEvent> & EventInit) { super(t, o); this.button = o.button ?? 0; this.buttons = o.buttons ?? 0; this.ctrlKey = !!o.ctrlKey; } }
    const el = new EventTarget(), seen: [string, number, number, boolean][] = [], w = { PointerEvent: P, on: {} as Record<string, (e: Event) => void>, addEventListener(t: string, f: (e: Event) => void) { this.on[t] = f; } }; ctrlClick(w as unknown as Window); for (const t of ['pointerdown', 'pointermove', 'pointerup']) el.addEventListener(t, (e) => { const p = e as unknown as P; seen.push([t, p.button, p.buttons, p.ctrlKey]); });
    const real = (type: string, o: object) => { let stopped = false; w.on[type]!({ isTrusted: true, pointerType: 'mouse', target: el, type, metaKey: false, button: 0, ctrlKey: false, stopImmediatePropagation: () => { stopped = true; }, preventDefault: () => {}, ...o } as unknown as Event); return stopped; };
    expect(real('pointerdown', { ctrlKey: true })).toBe(true); real('pointermove', {}); real('pointerup', {}); expect(seen).toEqual([['pointerdown', 2, 2, false], ['pointermove', -1, 2, false], ['pointerup', 2, 0, false]]); expect(real('pointerdown', {})).toBe(false); expect(real('pointermove', {})).toBe(false); expect(seen).toHaveLength(3);
  });
});

/** Ablage auf dem Server, im Speicher; `far.off` = nicht erreichbar */
const server = () => { const m = new Map<string, { kind: string; name: string; revs: { at: number; body: unknown }[] }>(), far = { off: false, m }, up = () => { if (far.off) throw new RemoteFault(0, 'Der Server ist nicht erreichbar.'); }, head = (id: string, n: number): DevDoc => { const d = m.get(id)!; return { id, rev: n, kind: d.kind as never, name: d.name, bytes: 1, savedAt: d.revs[n - 1]!.at }; };
  const remote = { list: async () => { up(); return [...m.keys()].map((id) => head(id, m.get(id)!.revs.length)); }, revs: async (id: string) => { up(); return m.has(id) ? m.get(id)!.revs.map((_x, i) => head(id, i + 1)).reverse() : []; }, read: async (id: string) => { up(); const d = m.get(id)!; return { rev: d.revs.length, body: structuredClone(d.revs.at(-1)!.body) }; }, drop: async (id: string) => { up(); if (!m.delete(id)) throw new RemoteFault(404, 'fehlt'); },
    put: async (id: string, base: number, kind: string, name: string, body: unknown) => { up(); const d = m.get(id) ?? { kind, name, revs: [] }; if (d.revs.length !== base) throw new RemoteFault(409, 'Konflikt'); d.revs.push({ at: Date.now(), body: structuredClone(body) }); m.set(id, d); return head(id, d.revs.length); } } as unknown as Remote; return { far, remote }; };
const desk = (remote: Remote, shelf: Shelf = memoryShelf()) => { const docs = new Docs(shelf, remote), p = new Project(docs, new History()), s = p.section<{ n: number }>({ id: 'probe', title: 'Probe', empty: () => ({ n: 0 }) }), warn = vi.fn(); let t = 1e9; return { docs, p, s, warn, shelf, later: (ms: number) => { t += ms; }, r: new Rescue(docs, p, warn, () => t) }; };

describe('Ungespeicherte Arbeit, wenn Safari den Speicher räumt', () => {
  it('liegt auch auf dem Server und lässt sich an einem leeren Rechner fortsetzen', async () => {
    const { far, remote } = server(), a = desk(remote); a.p.rename('Mein Gebiet'); await a.p.save(); await new Promise((ok) => setTimeout(ok, 5)); a.s.edit('zwei', (d) => { d.n = 2; }); await a.r.tick(); expect(far.m.get(openId(a.p.id))?.revs).toHaveLength(1);
    /* Die Fassungen des Projekts selbst bleiben unberührt */ expect(far.m.get(a.p.id)!.revs).toHaveLength(1); far.m.get(a.p.id)!.revs[0]!.at -= 60_000;
    const b = desk(remote), x = await b.r.find(); expect(x).toMatchObject({ id: a.p.id, name: 'Mein Gebiet' }); b.p.resume(x!.id, x!.name, x!.body); expect([b.s.data.n, b.p.name, b.p.dirty]).toEqual([2, 'Mein Gebiet', true]); await b.p.save(); await vi.waitFor(() => expect(far.m.has(openId(a.p.id))).toBe(false)); expect(await desk(remote).r.find()).toBeNull();
  });
  it('sichert höchstens alle zwei Minuten und nichts doppelt, beim Verlassen sofort', async () => {
    const { far, remote } = server(), a = desk(remote), n = () => far.m.get(openId(a.p.id))?.revs.length ?? 0; a.s.edit('eins', (d) => { d.n = 1; }); await a.r.tick(); expect(n()).toBe(1); a.s.edit('zwei', (d) => { d.n = 2; }); await a.r.tick(); expect(n()).toBe(1); a.later(EVERY); await a.r.tick(); expect(n()).toBe(2); a.later(EVERY); await a.r.tick(); expect(n()).toBe(2); a.s.edit('drei', (d) => { d.n = 3; }); await a.r.tick(true); expect(n()).toBe(3);
  });
  it('fragt nicht, wenn dieser Rechner den neueren Stand hat', async () => { const { remote } = server(), a = desk(remote); a.s.edit('eins', (d) => { d.n = 1; }); await a.r.tick(); await new Promise((ok) => setTimeout(ok, 5)); await a.p.save({ local: true }); expect(await desk(remote, a.shelf).r.find()).toBeNull(); });
  it('verschwindet, wenn das Projekt gewechselt wird, und sagt nur einmal, dass es nicht geht', async () => {
    const { far, remote } = server(), a = desk(remote), id = a.p.id; a.s.edit('eins', (d) => { d.n = 1; }); await a.r.tick(); a.p.create(); await vi.waitFor(() => expect(far.m.has(openId(id))).toBe(false));
    const broken = { ...remote, put: async () => { throw new RemoteFault(413, 'Zu groß.'); } } as unknown as Remote, b = desk(broken); for (const v of [1, 2]) { b.s.edit('x', (d) => { d.n = v; }); await b.r.tick(true); } expect(b.warn).toHaveBeenCalledTimes(1);
  });
  it('was ohne Verbindung gespeichert wurde, holt der Server nach; bloße Selbstsicherungen nicht', async () => {
    const { far, remote } = server(), a = desk(remote); far.off = true; await a.docs.save('project-weg', 'project', 'Unterwegs', { n: 1 }); await a.docs.save('state-auto', 'state', 'Nur hier', { n: 1 }, { local: true }); expect(await a.r.upload()).toBe(0); far.off = false; expect(await a.r.upload()).toBe(1); expect([...far.m.keys()]).toEqual(['project-weg']);
    const left = (await a.shelf.get('project-weg')) as LocalDoc; expect([left.dirty, left.wait]).toEqual([false, undefined]); expect(await a.r.upload()).toBe(0);
  });
});

describe('Speichern zugleich', () => {
  it('Selbstsicherung und zweimal Speichern geraten bei langsamer Ablage nicht in Konflikt mit sich selbst', async () => {
    const slow = memoryShelf(), wait = (ms: number) => new Promise((ok) => { setTimeout(ok, ms); }), get = slow.get.bind(slow), put = slow.put.bind(slow); let n = 0;
    const shelf: Shelf = Object.assign(Object.create(slow) as Shelf, { get: async (id: string) => { const d = structuredClone(await get(id)); await wait((n++ % 3) * 4); return d; }, put: async (d: LocalDoc) => { const c = structuredClone(d); await wait((n++ % 2) * 5); await put(c); } });
    let rev = 0, last: unknown = null; const remote = { put: async (id: string, base: number, kind: 'project', name: string, body: unknown) => { const was = rev; await wait(6); if (base !== was || rev !== was) throw new RemoteFault(409, 'Konflikt'); rev++; last = structuredClone(body); return { id, rev, kind, name, bytes: 1, savedAt: rev } as DevDoc; }, revs: async () => [], drop: async () => {}, list: async () => [] } as unknown as Remote;
    const docs = new Docs(shelf, remote), all: Promise<unknown>[] = []; for (let i = 1; i <= 12; i++) { all.push(docs.save('project-x1', 'project', 'X', { v: i }, { local: i % 3 === 0 })); await wait(i % 4); }
    await Promise.all(all); await docs.save('project-x1', 'project', 'X', { v: 99 }); expect(last).toEqual({ v: 99 }); expect(rev).toBe(9); expect((await get('project-x1'))!.dirty).toBe(false);
  });
});
