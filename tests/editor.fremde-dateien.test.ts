/** Fremde Projekte, Aufzeichnungen, Zustände und Skripte: Sie führen nichts aus, hängen nichts auf und überschreiben nichts. */
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import '../src/sim/world/generator';
import '../src/data/npcs';
import { safeFromFile } from '../src/editor/core/commands';
import { Docs, memoryShelf } from '../src/editor/core/docs';
import { History } from '../src/editor/core/history';
import { Project } from '../src/editor/core/project';
import { scoped } from '../src/editor/game/sandbox';
import { replayable } from '../src/editor/modules/recorder/deck';
import { reportHtml } from '../src/editor/modules/recorder/report';
import { LONGEST, PATCHES, Tape, type TapeFile } from '../src/editor/modules/recorder/tape';
import { type Packed, plain } from '../src/editor/modules/states/game/graph';
import { fill } from '../src/pack/live';
import type { Applier, Shape, SimHost } from '../src/pack/section';
import { ENV_FIELDS } from '../src/pack/shape/environment';
import { svgFault, checkFiles } from '../src/pack/shape/files';
import { matcher, shape as ui } from '../src/pack/shape/interface';
import { MADE, type MadeKind, SCENE_LIMITS, make, shape as scene } from '../src/pack/shape/scene';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { makeLevel, setTouch } from '../src/sim/world/maker';
import { spec } from './helpers';

const SHAPES = Object.values(import.meta.glob<{ shape?: Shape }>('../src/pack/shape/*.ts', { eager: true })).flatMap((m) => (m.shape ? [m.shape] : []));
const SIM = Object.values(import.meta.glob<{ default: Applier<never, SimHost> }>('../src/pack/sim/*.ts', { eager: true })).map((m) => m.default);
afterEach(() => { vi.restoreAllMocks(); }); afterAll(() => { setTouch(null); World.born = null; });
const own = (key: string, value: unknown) => JSON.parse(`{${JSON.stringify(key)}:${JSON.stringify(value)}}`) as Record<string, unknown>;

/** Je Abschnitt ein Stück gültiger Inhalt mit möglichst vielen Zahlen */
const RICH: Record<string, unknown> = {
  scene: { scenes: { woods: { changed: { 'spot:start': { x: 20, z: 20 }, 'prop:tree_pine@1.00,1.00': { x: 3, z: 3, scale: 1 } }, about: {}, made: Object.fromEntries((Object.keys(MADE) as MadeKind[]).map((k, i) => [`m${i}`, make(k, [40 + i, 0, 40])])) } }, layers: {} },
  terrain: { scenes: { woods: { '30,30': 0, '31,30': 16 } } }, environment: { scenes: { woods: Object.fromEntries(ENV_FIELDS.filter((f) => f.type === 'number').map((f) => [f.key, f.min ?? 0])) } },
  entities: { kinds: { x_probe: { base: 'lost', name: 'Probe', hp: 50, scale: 1, regions: { woods: 2 } } }, tweaks: { lost: { hp: 40, speed: 3, scale: 1 } } }, behaviour: { kinds: { lost: { aggression: 1, sense: 10, keep: 2, leash: 30, reach: 1, cooldown: 1 } } },
  physics: { world: { gravity: 1, friction: 1, grip: 1, push: 1 }, bodies: { lost: { radius: 0.4, mass: 6 } }, cloth: {}, props: { crate: { grow: 1 } } }, balance: { values: { 'Enemies/lost/hp': 60, 'Enemies/lost/speed': 3, 'Enemies/lost/radius': 0.4, 'Difficulty/wanderer/hp': 1 } },
  gameplay: { classes: { guardian: { base: { maxHp: 100 } } }, start: { level: 2 }, run: { potions: 1 } },
  scripts: { scripts: [{ id: 's1', name: 'Probe', on: true, scope: {}, nodes: [{ id: 'a', type: 'timer', x: 0, y: 0, values: { after: 0.1, repeat: true } }, { id: 'b', type: 'spawn', x: 1, y: 0, values: { n: 2, spread: 2 } }, { id: 'c', type: 'repeat', x: 2, y: 0, values: { n: 5 } }], wires: [{ a: 'a', ap: 'out', b: 'c', bp: 'in' }, { a: 'c', ap: 'body', b: 'b', bp: 'in' }], vars: [], places: [], frames: [] }] },
};
/** Pfade aller Zahlen */
const numbers = (v: unknown, path: (string | number)[] = []): (string | number)[][] => (typeof v === 'number' ? [path] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => numbers(x, [...path, Array.isArray(v) ? Number(k) : k])) : []);
const withAll = (raw: unknown, to: number) => { const c = structuredClone(raw) as Record<string, never>; for (const p of numbers(c)) { let o = c as Record<string | number, never>; for (const k of p.slice(0, -1)) o = o[k]!; o[p[p.length - 1]!] = to as never; } return c; };
const cleanProto = () => { expect(Object.keys(Object.prototype)).toEqual([]); expect(Object.getOwnPropertyNames(Object.prototype).sort()).toEqual(NAMES); }, NAMES = Object.getOwnPropertyNames(Object.prototype).sort();

describe('Abschnitte eines fremden Projekts', () => {
  it('jeder Abschnitt weist Unsinn ab oder macht Brauchbares daraus, nie ein Absturz ohne Meldung und nie ein Griff an den Prototyp', () => {
    const evil: unknown[] = [null, 0, 'x', [], [null], { scenes: null }, own('__proto__', { böse: 1 }), own('constructor', { prototype: { böse: 1 } }), ...Object.values(RICH), ...Object.values(RICH).map((r) => withAll(r, -1e300)), ...Object.values(RICH).map((r) => JSON.parse(JSON.stringify(r).replaceAll('"woods"', '"__proto__"').replaceAll('"lost"', '"__proto__"')) as unknown)];
    expect(SHAPES.length).toBeGreaterThan(12); for (const s of SHAPES) for (const e of evil) { try { const v = s.check(structuredClone(e)); expect(typeof v).toBe('object'); s.count(v); } catch (x) { expect(x).toBeInstanceOf(Error); } cleanProto(); }
  });
  /** Baut mit diesen Abschnitten eine Karte und lässt die Welt zwei Sekunden laufen. */
  const live = (sections: Record<string, unknown>) => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); const entries = SIM.flatMap((a) => { const raw = sections[a.shape.id]; if (!raw) return []; try { return [[a, (a.shape as unknown as Shape).check(raw)] as const]; } catch (x) { expect(x).toBeInstanceOf(Error); return []; } });
    const from = process.cpuUsage(), pack = fill<SimHost>({ registry }, entries, () => {});
    try { setTouch((m, s) => pack.map(m, s)); const s = spec('woods', 5), w = new World(s, makeLevel(s)); pack.enter(w); for (let i = 0; i < 120; i++) w.step(); expect(w.state.actors.length).toBeLessThan(1000); pack.enter(null); }
    finally { setTouch(null); for (const [a] of entries) pack.set(a.shape.id, a.shape.empty()); }
    const d = process.cpuUsage(from); expect((d.user + d.system) / 1e6).toBeLessThan(20); cleanProto(); return entries.map(([a]) => a.shape.id);
  };
  it.each([1e12, -1e12, 1e-12, 0])('mit %d statt jeder Zahl entsteht die Karte zügig, und die Welt läuft', (n) => { live(Object.fromEntries(Object.entries(RICH).map(([k, r]) => [k, withAll(r, n)]))); }, 60_000);
  it.each(Object.keys(MADE) as MadeKind[])('ein einzelnes Objekt „%s“ mit riesigen Werten hält nichts auf', (k) => { const m = withAll(make(k, [40, 0, 40]), 1e12); expect(live({ scene: { scenes: { woods: { changed: {}, about: {}, made: { m } } }, layers: {} } })).toEqual(['scene']); }, 60_000);
  it('zu viele Objekte lehnt die Szene ab, statt daran zu ersticken', () => {
    const many = (n: number, k: MadeKind) => ({ scenes: { woods: { changed: {}, about: {}, made: Object.fromEntries(Array.from({ length: n }, (_, i) => [`m${i}`, make(k, [5, 0, 5])])) } }, layers: {} });
    expect(() => scene.check(many(SCENE_LIMITS.made + 1, 'waypoint'))).toThrow(/zu viele/); expect(() => scene.check(many(SCENE_LIMITS.spawns + 1, 'spawn'))).toThrow(/Spawnpunkte/); expect(() => scene.check(many(SCENE_LIMITS.rooms + 1, 'room'))).toThrow(/Räume/); expect(scene.count(scene.check(many(2000, 'prop')))).toBe(2000);
    const wide = many(20, 'collider'); for (const m of Object.values(wide.scenes.woods.made)) m.size = [500, 1, 500]; expect(() => scene.check(wide)).toThrow(/Fläche/);
  });
  it('eigene Werte eines Spawnpunkts bleiben in ihren Grenzen, Unsinn wird abgewiesen', () => {
    const at = (p: Record<string, unknown>) => ({ scenes: { woods: { changed: {}, about: {}, made: { m: { ...make('spawn', [40, 0, 40]), p: { ...make('spawn', [40, 0, 40]).p, ...p } } } } }, layers: {} }), of = (p: Record<string, unknown>) => { const { hp, power, speed, armor } = scene.check(at(p)).scenes.woods!.made.m!.p; return [hp, power, speed, armor]; };
    expect(of({ hp: 1e300, power: 1e300, speed: 1e300, armor: 1e300 })).toEqual([1e7, 1e5, 40, 1e5]); expect(of({ hp: -5, power: -5, speed: -5, armor: -5 })).toEqual([1, 0, 0, 0]); expect(of({})).toEqual([null, null, null, null]); for (const bad of [NaN, Infinity, {}, [1]]) expect(() => scene.check(at({ hp: bad }))).toThrow(/unlesbar/);
    for (const v of [1e300, -1e300, 'viel', '__proto__', true]) expect(live({ scene: at({ enemy: 'lost', count: 24, waves: 50, hp: v, power: v, speed: v, armor: v }) })).toEqual(['scene']);
  }, 60_000);
  it('was der Editor selbst anlegt, geht unverändert hindurch', () => { expect(scene.check(structuredClone(RICH.scene))).toEqual(RICH.scene); });
  it('Texte mit vielen Zahlen halten die Oberfläche nicht an', () => {
    const m = matcher({ from: `${'{n}'.repeat(15)}x`, to: 'y' }), t = performance.now(); expect(m('1'.repeat(900))).toBeNull(); expect(m('1.'.repeat(400))).toBeNull(); expect(performance.now() - t).toBeLessThan(2000); expect(matcher({ from: '{n}{n}', to: '{2}-{1}' })('12.5')).toBe('5-12.');
    expect(() => ui.check({ parts: { a: { kind: 'button', into: '.hud', action: 'toString' } } })).toThrow(/Befehl/);
  });
});

describe('Projektdatei', () => {
  it('eine kaputte Datei lässt das offene Projekt, seinen Verlauf und seinen Namen in Ruhe', () => {
    const p = new Project(new Docs(memoryShelf(), null), new History()), s = p.section(scene as never) as unknown as { edit(l: string, f: (d: { layers: object }) => void): void; data: { layers: object } }; s.edit('x', (d) => { d.layers = { a: { hidden: true } }; }); p.rename('Meins'); const before = JSON.stringify(p.toJSON()), id = p.id;
    for (const bad of [null, {}, { format: 2, sections: {} }, { format: 1, sections: { scene: 5 } }, JSON.parse('{"format":1,"sections":{"__proto__":{"x":1}}}')]) { expect(() => p.read(bad)).toThrow(); expect(() => p.use(bad)).toThrow(); expect([JSON.stringify(p.toJSON()), p.id, p.name]).toEqual([before, id, 'Meins']); }
  });
});

describe('Rettung eines beschädigten Projekts', () => {
  it('lässt nur geprüfte Abschnitte durch, nennt jeden beschädigten und ändert selbst nichts', () => {
    const p = new Project(new Docs(memoryShelf(), null), new History()); for (const s of SHAPES) p.section(s as never); const before = JSON.stringify(p.toJSON()), heal = structuredClone(RICH) as Record<string, any>; heal.scene.scenes.woods.made.m0.size = [1e12, 1e12, 1e12]; heal.terrain = { scenes: { woods: { 'x,y': 5 } } }; heal.scripts = 'kaputt';
    const { sections, faults } = p.sift({ ...heal, ...(JSON.parse('{"__proto__":{"böse":1}}') as object) }), evil = p.sift(JSON.parse('{"__proto__":{"böse":1}}')); expect(Object.keys(sections)).not.toContain('terrain'); expect(Object.keys(sections)).not.toContain('scripts'); expect(faults, 'Gelände, Skripte und der verbotene Name').toHaveLength(3); expect(faults.join()).toMatch(/Gelände.*Blaupausen/); expect((sections.scene as typeof heal).scenes.woods.made.m0.size).toEqual([500, 500, 500]);
    expect(evil.faults).toHaveLength(1); expect(evil.sections).toEqual({}); expect(JSON.stringify(p.toJSON())).toBe(before); cleanProto(); for (const [id, d] of Object.entries(sections)) expect(SHAPES.find((s) => s.id === id)!.check(structuredClone(d)), id).toEqual(d);
  });
});

describe('Befehle aus Dateien', () => {
  it('Aufzeichnung und Prüfung steuern die Szene, rühren aber nichts Gespeichertes an', () => {
    for (const id of ['project.new', 'project.save', 'project.import', 'project.open', 'save.delete', 'save.reset', 'save.load', 'state.delete', 'state.quickSave', 'map.delete', 'editor.leave', 'help.tour', 'project.openOne', 'window.reset', 'settings.keys', 'tests.run', 'recorder.play', 'kurz.alles', 'layer.new', 'assets.import']) expect([id, safeFromFile(id), replayable(id)]).toEqual([id, false, false]);
    for (const id of ['entity.spawn', 'player.teleport', 'player.setLevel', 'inventory.give', 'quest.start', 'object.set', 'ability.unlock', 'trigger.fire']) expect([id, replayable(id)]).toEqual([id, true]); for (const id of ['scene.start', 'game.wait', 'network.test', 'project.startScene', 'state.restore', 'console.print']) expect([id, safeFromFile(id)]).toEqual([id, true]);
  });
  it('ein Fehlerbericht trägt keinen fremden Code', () => {
    const x = '"><script>alert(1)</script><img src=x onerror=alert(1)>', f = { app: 'eclipse-recording', format: 1, name: x, note: x, place: x, origin: { start: { place: 'run' }, spec: { difficulty: x, seed: x, quest: { id: x } }, hero: { name: x, cls: x, level: x } }, made: { build: x, browser: x, screen: x, gpu: x, at: 1 }, ticks: 1, from: 0, inputs: [], prints: '', orders: [], tools: [], events: [{ t: 1, k: 'fault', text: x }], frames: [], cast: {}, marks: [{ t: 1, why: 'hand', text: x, stack: x }], picture: `data:image/png,${x}`, logs: [{ at: 1, level: x, from: x, text: x, count: 2 }] } as unknown as TapeFile, html = reportHtml(f);
    expect(html.match(/<script/g)).toHaveLength(1); expect(html).not.toMatch(/<img src=x/); expect(html).toContain('src="data:image/png,&quot;&gt;');
  });
});

describe('Aufzeichnung', () => {
  const good = () => { const t = new Tape({ start: { place: 'hub' }, spec: spec('hub', 7), profile: {}, project: {}, hero: { id: 1, name: 'Probe', cls: 'guardian', level: 1 } }, { build: '', browser: '', screen: '', gpu: '', at: 1 }); return t.toFile() as unknown as Record<string, any>; };
  it('nimmt eine heile an und weist jede verbogene mit einer Meldung ab', () => {
    expect(Tape.fromFile(good()).ticks).toBe(0); const bend: ((f: Record<string, any>) => void)[] = [(f) => { f.ticks = 1e12; }, (f) => { f.ticks = LONGEST + 1; }, (f) => { f.ticks = -1; }, (f) => { f.ticks = 5; }, (f) => { f.inputs = [[1e12, 0, 0, 0, 0, 0, 0]]; f.ticks = 10; }, (f) => { f.prints = ''; }, (f) => { delete f.origin.hero; }, (f) => { f.origin.hero.id = 'x'; }, (f) => { f.origin.spec = {}; }, (f) => { f.origin.start = 5; }, (f) => { f.origin.base = { t: 1e9, file: {} }; }];
    for (const b of bend) { const f = good(); b(f); expect(() => Tape.fromFile(f), String(b)).toThrow(/unbrauchbar/); }
  });
  it('prüft Eingriffe von Hand und Schalter und begrenzt ihre Zahl', () => {
    const f = good(), sim = { graph: { root: [0], nodes: [] }, nav: {} }, evil = { on: ['god', 5, { x: 1 }], held: [['power', 9], ['power', 'x'], [1, 2], 'x'], muted: 'alles', befehl: 'project.new' }; f.origin.mode = evil; f.patches = [{ t: 1, sim: null }, { t: 0.5, sim }, { t: 1, sim: { graph: {} } }, { t: 1, sim, mode: evil }, ...Array.from({ length: 5000 }, () => ({ t: 2, sim }))];
    const t = Tape.fromFile(f), clean = { on: ['god'], held: [['power', 9]], muted: [] }; expect(t.origin.mode).toEqual(clean); expect(t.patches).toHaveLength(PATCHES); expect(t.patches[0]).toEqual({ t: 1, sim, mode: clean });
  });
  it('lässt kaputte Einzelteile weg', () => { const f = good(); f.tools = [null, 5, { t: 1 }, { t: 1, id: 'player.heal', args: 'x' }, { t: 1, id: 'player.heal', args: [] }]; f.orders = [{ t: 1 }, { t: 1, c: { cmd: 'ping' } }]; f.frames = [{ t: 1, a: ['x'] }, { t: 1, a: [1, 2, 3, 4, 5] }]; f.events = [{ t: 1, k: 'gibtsnicht' }]; const t = Tape.fromFile(f); expect([t.tools.length, t.orders.length, t.frames.length, t.events.length]).toEqual([1, 1, 1, 0]); });
});

describe('Testzustand', () => {
  it('ein tausendfach verflochtener Zustand wird abgewiesen, statt den Speicher zu füllen', () => { const nodes = Array.from({ length: 38 }, (_, i) => ({ a: i < 37 ? [[i + 1], [i + 1]] : [1] })), t = performance.now(); expect(() => plain({ root: [0], nodes } as unknown as Packed)).toThrow(/verflochten/); expect(performance.now() - t).toBeLessThan(5000); });
});

describe('Dateien', () => {
  it('ein SVG mit verstecktem Programm kommt nicht ins Spiel', () => {
    const bad = ['<svg><script>x</script></svg>', '<x:svg xmlns:x="http://www.w3.org/2000/svg"><x:script>x</x:script></x:svg>', '<svg\nonload="x"/>', '<svg><a href="&#106;avascript:x"/></svg>', '<svg><a href="java\nscript:x"/></svg>', '<svg><animate attributeName="href" values="javascript:x"/></svg>', '<?xml-stylesheet type="text/xsl" href="#s"?><svg/>', '<!DOCTYPE svg [<!ENTITY a "b">]><svg/>', '<svg><image href="https://boese.example/x.png"/></svg>', '<svg><use href="data:image/svg+xml;base64,AA"/></svg>', '<svg><foreignObject/></svg>', '<?xml version="1.0" encoding="utf-7"?><svg/>'];
    for (const s of bad) { expect(svgFault(s), s).not.toBeNull(); expect(() => checkFiles([{ name: 'a.svg', data: btoa(s) }]), s).toThrow(); } expect(() => checkFiles([{ name: 'a.svg', data: Buffer.from('<svg><script/></svg>', 'utf16le').toString('base64') }])).toThrow(); expect(() => checkFiles([{ name: 'a.svg', data: btoa('<html></html>') }])).toThrow();
    expect(checkFiles([{ name: 'a.svg', data: btoa('<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>') }])).toHaveLength(1); expect(() => checkFiles([{ name: 'a.png', id: 'asset-1', data: '' }, { name: 'b.png', id: 'asset-1', data: '' }])).toThrow(/doppelt/);
  });
  it('der Sandkasten verdrängt den echten Spielstand nicht aus dem Browserspeicher', () => {
    const m = new Map<string, string>([['rogue-duo-eclipse:main', 'echt']]), real = { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } } as unknown as Storage, s = scoped(real, 'p:', 100);
    s.setItem('a', 'x'.repeat(60)); expect(() => s.setItem('b', 'x'.repeat(60))).toThrow(); s.setItem('a', 'x'.repeat(90)); s.removeItem('a'); s.setItem('b', 'x'.repeat(60)); expect(m.get('rogue-duo-eclipse:main')).toBe('echt');
  });
});
