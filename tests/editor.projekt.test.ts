import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { cleanPrefs, DEFAULTS } from '../src/editor/core/prefs';
import { Project } from '../src/editor/core/project';
import { History } from '../src/editor/core/history';
import { Docs, memoryShelf, type Remote, RemoteFault } from '../src/editor/core/docs';
import { createCatalog } from '../src/editor/game/catalog';
import type { Kit } from '../src/editor/game/kit';
import { Graph, mentions, type Thing } from '../src/editor/modules/dependencies/graph';
import dependencies from '../src/editor/modules/dependencies/game';
import { fits as outer } from '../src/editor/modules/scripting/index';
import { TEMPLATES } from '../src/editor/modules/scripting/templates';
import { items, take, valueAt } from '../src/editor/modules/settings/changes';
import { score } from '../src/editor/shell/palette';
import { MANIFEST } from '../src/audio/manifest';
import { Commands, type Command } from '../src/editor/core/commands';
import { Keys } from '../src/editor/core/keys';
import { checkForeign, checkProject } from '../src/pack/scripting/links';
import { NODES, fits } from '../src/pack/scripting/nodes';
import { checkScript } from '../src/pack/shape/scripts';
import { shape as balance } from '../src/pack/shape/balance';
import { shape as settings } from '../src/pack/shape/settings';
import { checkLinks } from '../src/pack/sim/scripts';
import * as registry from '../src/sim/registry';

describe('Tastenkürzel', () => {
  const keys = (...l: Partial<Command>[]) => { const c = new Commands(); c.add(...l.map((x, i): Command => ({ id: `a.b${i}`, title: `B${i}`, group: 'x', run() {}, ...x }))); return new Keys(c, () => {}); }, when = () => true;
  it('meldet nur, was wirklich nie an die Reihe kommt oder der Benutzer doppelt vergeben hat', () => {
    expect(keys({ key: 'K', when }, { key: 'K', when }, { key: 'K' }).clashes()).toEqual([]); expect(keys({ key: 'K', when }, { key: 'K' }).shared()).toEqual([['a.b0', 'a.b1']]);
    expect(keys({ key: 'K' }, { key: 'K', when }).clashes()).toEqual([['a.b0', 'a.b1']]); /* gilt auch im Spiel, der andere nicht */ expect(keys({ key: 'K' }, { key: 'K', when, always: true }).clashes()).toEqual([]);
    const k = keys({ key: 'F6', when }, { key: 'F7', when }); expect(k.clashes()).toEqual([]); k.custom = { 'a.b0': 'F7' }; expect(k.clashes()).toEqual([['a.b0', 'a.b1']]); expect(k.shared()).toEqual([]);
  });
});

describe('Verweise zwischen Abschnitten', () => {
  const s = checkScript({ id: 's', name: 'Gruß', nodes: [{ id: 'a', type: 'anim', x: 0, y: 0, values: { clip: 'own:wink' } }, { id: 'f', type: 'film', x: 0, y: 0, values: { film: 'x_1' } }, { id: 'z', type: 'enter', x: 0, y: 0, values: { zone: 'scene:made:t1' } }, { id: 'k', type: 'sound', x: 0, y: 0, values: { name: 'gibt_es_nicht' } }], wires: [] });
  it('eigene Animation, eigener Film, Bereich der Szene und Klang müssen da sein', () => {
    expect(checkForeign(s, {}).map((f) => f.node)).toEqual(['a', 'f', 'z', 'k']); const all = { clips: { clips: { wink: {} } }, cutscenes: { films: { x_1: {} } }, scene: { scenes: { woods: { made: { t1: {} } } } }, scripts: { scripts: [s] } };
    expect(checkForeign(s, all).map((f) => f.node)).toEqual(['k']); expect(checkProject(all)[0]).toEqual({ level: 'error', text: '„Gruß“: Klang abspielen, Klang: „gibt_es_nicht“ gibt es nicht.' }); expect(checkProject({ scripts: null, clips: 3 })).toEqual([]);
  });
});

describe('Änderungen und Vergleich', () => {
  const a = { scripts: [{ id: 'x', name: 'Tür', n: 1 }, { id: 'y', name: 'Falle', n: 2 }], values: { p: 1, q: 2 }, start: null }, b = { scripts: [{ id: 'y', name: 'Falle', n: 3 }, { id: 'z', name: 'Neu', n: 0 }], values: { p: 1, r: 4 }, start: { region: 'woods' } };
  it('zählt Einträge, wie man sie sieht', () => { const l = items(a, b); expect(l.map((i) => `${i.what} ${i.label}`).sort()).toEqual(['fehlt Tür', 'fehlt values · q', 'geändert Falle', 'geändert start', 'neu Neu', 'neu values · r']); expect(items(a, structuredClone(a))).toEqual([]); });
  it('übernimmt jeden Eintrag einzeln und kommt zusammen beim anderen Stand an', () => {
    for (const i of items(a, b)) { const t = take(structuredClone(a) as Record<string, unknown>, b, i.way); expect(items(t, b)).toHaveLength(items(a, b).length - 1); expect(valueAt(t, i.way)).toEqual(valueAt(b, i.way)); }
    const t = structuredClone(a) as Record<string, unknown>; for (const i of items(a, b)) take(t, b, i.way); expect(t).toEqual(b); expect(take(structuredClone(a) as Record<string, unknown>, b, [])).toEqual(b);
  });
  it('bemerkt auch eine bloß andere Reihenfolge und baut fehlende Listen auf', () => { const l = items({ l: [{ id: 'a' }, { id: 'b' }] }, { l: [{ id: 'b' }, { id: 'a' }] }); expect(l).toHaveLength(1); expect(take({}, { l: [{ id: 'a' }] }, ['l', '#a'])).toEqual({ l: [{ id: 'a' }] }); expect(take({}, {}, ['l', '#a'])).toEqual({}); });
  it('nimmt Werte des Balancings einzeln zurück', () => { const now = { values: { 'Enemies/lost/hp': 5, 'Enemies/lost/xp': 1 } }, l = items(balance.empty(), now); expect(l).toHaveLength(2); expect(take(structuredClone(now), balance.empty(), l[0]!.way)).toEqual({ values: { 'Enemies/lost/xp': 1 } }); });
});
describe('Projekt', () => {
  it('ein beschädigter Abschnitt fremder Dateien bleibt weg, die übrigen kommen durch', () => { const p = make(), r = p.sift({ balance: { values: { 'Enemies/lost/hp': 'viel' } }, settings: { start: null }, fremd: { a: 1 } }); expect(Object.keys(r.sections)).toEqual(['settings', 'fremd']); expect(r.faults).toHaveLength(1); expect(r.faults[0]).toMatch(/^Abschnitt „/); expect(() => p.use({ format: 1, sections: { balance: 3 } })).toThrow(/Abschnitt/); });
  const make = () => { const p = new Project(new Docs(memoryShelf(), null), new History()); p.section(settings); p.section(balance); return p; };
  it('beginnt mit dem eingespielten Inhalt und sichert vor jedem Ersetzen', () => { const p = make(), seen: unknown[] = []; p.baseline = () => ({ balance: { values: { 'Enemies/lost/hp': 9 } } }); p.replacing.add(() => seen.push(p.toJSON().sections)); p.edit('settings', 'x', (d) => { (d as { start: unknown }).start = { region: 'woods', difficulty: 'veteran' }; }); p.create('Neu'); expect(seen[0]).toMatchObject({ settings: { start: { region: 'woods' } } }); expect(p.raw('balance')).toEqual({ values: { 'Enemies/lost/hp': 9 } }); expect(p.dirty).toBe(false); });
  it('öffnet ein gespeichertes Projekt mit beschädigtem Abschnitt, nennt ihn und hebt ihn auf', async () => {
    const docs = new Docs(memoryShelf(), null), p = new Project(docs, new History()), told: unknown[] = []; p.section(settings); p.section(balance); p.bus.on('damaged', (l) => told.push(l.map((d) => [d.id, d.why]))); const broken = { values: { 'Enemies/lost/hp': 'viel' } }, start = { region: 'woods', difficulty: 'veteran' };
    await docs.save('project-alt', 'project', 'Alt', { format: 1, note: 'n', createdAt: 5, sections: { settings: { start }, balance: broken, fremd: { a: 1 } } });
    expect(await p.open('project-alt')).toBe(true); expect([p.name, p.note, p.dirty]).toEqual(['Alt', 'n', false]); expect(p.raw('settings')).toMatchObject({ start }); expect(p.raw('balance')).toEqual(balance.empty()); expect(told).toHaveLength(1); expect((told[0] as string[][])[0]![0]).toBe('balance');
    // Speichern verliert nichts, und ein zweites Öffnen meldet nichts mehr
    await p.save(); const kept = (await docs.read<{ sections: Record<string, unknown>; damaged: { data: unknown }[] }>('project-alt'))!.body; expect(kept.damaged.map((d) => d.data)).toEqual([broken]); expect(kept.sections.fremd).toEqual({ a: 1 }); await p.open('project-alt'); expect(told).toHaveLength(1); expect(p.toJSON().damaged).toHaveLength(1);
    p.create('Neu'); expect(p.toJSON().damaged).toBeUndefined();
  });
  it('prüft die Startszene', () => { expect(settings.check(settings.empty())).toEqual({ start: null }); expect(() => settings.check({ start: { region: 5 } })).toThrow(); });
});
describe('Vorlieben', () => { it('halten Grenzen ein und überstehen Unsinn', () => { expect(cleanPrefs(null)).toEqual(DEFAULTS); expect(cleanPrefs({ backup: 1, autoKeep: 999, keys: { 'edit.undo': 'Ctrl+U', '<x>': 'A', 'a.b': 5 }, reopen: false, last: 7 })).toMatchObject({ backup: 5, autoKeep: 50, keys: { 'edit.undo': 'Ctrl+U' }, reopen: false, last: '' }); }); });

describe('Abhängigkeiten', () => {
  const kit = { registry, catalog: createCatalog(), audio: {}, window: globalThis } as unknown as Kit, part = dependencies(kit), g = part.graph(), graph = new Graph(g.things, g.edges);
  it('kennt den Weg Fähigkeit, Gegner, Gebiet, Auftrag', () => { const foe = registry.Enemies.get('lost'), far = graph.reach(`Abilities/${foe.abilities[0]!}`, 'users'); expect(graph.users(`Abilities/${foe.abilities[0]!}`).some((e) => e.from === 'Enemies/lost')).toBe(true); expect(far.has('Regions/woods')).toBe(true); expect([...far].some((k) => k.startsWith('Quests/'))).toBe(true); expect(graph.uses('Enemies/lost').some((e) => e.to.startsWith('Sounds/'))).toBe(true); expect(graph.uses('Enemies/lost').some((e) => e.to.startsWith('Models/'))).toBe(true); });
  it('jeder Schlüssel ist eindeutig, und zwischen Spielinhalten gibt es keinen kaputten Verweis', () => { expect(new Set(g.things.map((t) => t.key)).size).toBe(g.things.length); expect(graph.broken.filter((b) => !b.to.startsWith('Sounds/')).map((b) => `${b.from.key} → ${b.to}`)).toEqual([]); });
  it('eine Änderung pflanzt sich nicht über bloße Zuordnungen fort', () => { const things: Thing[] = ['A/a', 'A/b', 'A/c'].map((key) => ({ key, kind: 'A', id: key.slice(2), name: key })); const x = new Graph(things, [{ from: 'A/b', to: 'A/a', what: 'nur für', loose: true }, { from: 'A/c', to: 'A/b', what: 'nutzt' }, { from: 'A/c', to: 'A/weg', what: 'nutzt' }, { from: 'A/c', to: 'A/b', what: 'auch' }]); expect([...x.reach('A/a', 'users')]).toEqual([]); expect([...x.reach('A/b', 'users')]).toEqual(['A/c']); expect(x.broken).toHaveLength(1); expect(x.uses('A/c')).toHaveLength(1); expect(x.uses('A/c')[0]!.what).toBe('nutzt, auch'); });
  it('Kreise enden', () => { const things: Thing[] = ['A/a', 'A/b'].map((key) => ({ key, kind: 'A', id: key.slice(2), name: key })); expect([...new Graph(things, [{ from: 'A/a', to: 'A/b', what: '' }, { from: 'A/b', to: 'A/a', what: '' }]).reach('A/a', 'uses')]).toEqual(['A/b']); });
  it('findet Kennungen in fremden Abschnitten, aber keine zufälligen Wörter', () => { const by = new Map<string, Thing[]>(); for (const t of g.things) by.set(t.id, [...(by.get(t.id) ?? []), t]); expect(mentions({ objects: [{ id: 'x', kind: 'enemy', enemy: 'lost', note: 'lost', region: 'woods' }] }, by).map((m) => m.to).sort()).toEqual(['Enemies/lost', 'Regions/woods']); });
  it('liest die Verweise eines Skripts', () => { const s = checkScript({ id: 's', name: 'P', scope: { region: 'woods' }, nodes: [{ id: 'n', type: 'spawn', x: 0, y: 0, values: { what: 'lost' } }], wires: [] }), port = NODES.get('spawn')!.in.find((p) => p.list === 'enemies')!; s.nodes[0]!.values = { [port.id]: 'lost' }; expect(part.script(s).map((l) => l.to)).toEqual(expect.arrayContaining(['Regions/woods', 'Enemies/lost'])); });
});
describe('Bausteine und Vorlagen', () => {
  it('Oberfläche und Spiel prüfen Leitungen gleich', () => { const types = [...new Set([...NODES.values()].flatMap((d) => [...d.in, ...d.out].map((p) => p.type)))]; for (const x of types) for (const y of types) expect(outer(x, y), `${x} an ${y}`).toBe(fits(x, y)); });
  const near = { x: 3, z: 4, region: 'woods', seed: 7, start: { x: 0, z: 0 }, arena: { x: 90, z: 0 } };
  it('jede Vorlage ist fehlerfrei', () => { for (const t of TEMPLATES) for (const at of [null, near, { ...near, x: 50 }]) { const s = checkScript(t.make(at)); expect(checkLinks(s, registry).filter((f) => f.level === 'error').map((f) => f.text), t.title).toEqual([]); } });
  it('Vorlagen am Startplatz laufen auf jeder gewürfelten Karte, weitab nur auf dieser, und das sagt die Prüfung', () => {
    const door = TEMPLATES.find((t) => t.id === 'door')!, warns = (s: ReturnType<typeof door.make>) => checkLinks(checkScript(s), registry).map((f) => f.text).join(); const a = door.make(near); expect([a.scope, a.places[0]!.base, a.places[0]!.x, warns(a)]).toEqual([{ region: 'woods' }, 'start', 6, '']);
    const boss = door.make({ ...near, x: 85 }); expect([boss.scope, boss.places[0]!.base, boss.places[0]!.x]).toEqual([{ region: 'woods' }, 'boss', -2]); const far = door.make({ ...near, x: 45 }); expect([far.scope, far.places[0]!.base]).toEqual([{ region: 'woods', seed: 7 }, 'map']); expect(warns(far)).toContain('Startwert 7');
    const hub = door.make({ ...near, region: 'hub' }); expect([hub.scope, hub.places[0]!.base, warns(hub)]).toEqual([{ region: 'hub' }, 'map', '']); expect(warns({ ...far, scope: { region: 'woods' } })).toContain('an einer festen Stelle');
  });
  it('jeder vorgegebene Klang ist vorhanden', () => { for (const d of NODES.values()) for (const p of d.in) if (typeof p.value === 'string' && p.value) { if (p.list === 'sounds') expect(MANIFEST.sfx[p.value], `${d.type}.${p.id}`).toBeTruthy(); if (p.list === 'music') expect(MANIFEST.music[p.value], `${d.type}.${p.id}`).toBeTruthy(); } });
});
describe('Suche', () => { it('verlangt jedes Wort und zieht den Wortanfang vor', () => { expect(score('Frostnova', 'nova')).toBeGreaterThan(0); expect(score('Frostnova', 'nova eis')).toBe(0); expect(score('Frost', 'fro')).toBeGreaterThan(score('Langer Afrost', 'fro')); }); });

describe('Speichern auf dem Server', () => {
  const server = (slow = 5) => { let rev = 0, kept: unknown = null; const remote = { revs: async () => (rev ? [{ rev }] : []), async put(_id: string, base: number, _k: string, _n: string, body: unknown) { await new Promise((ok) => setTimeout(ok, slow)); if (base !== rev) throw new RemoteFault(409, 'überholt'); kept = body; return { rev: ++rev }; }, drop: async () => {} } as unknown as Remote; return { remote, other: () => { rev++; }, get rev() { return rev; }, get kept() { return kept; } }; };
  it('zweimal schnell Strg+S stößt nicht mit sich selbst zusammen, und der letzte Stand gilt', async () => {
    const s = server(), d = new Docs(memoryShelf(), s.remote), l = await Promise.all([1, 2, 3].map((n) => d.save('p', 'project', 'P', { n }))); expect(l.map((h) => [h.base, h.dirty])).toEqual([[1, false], [2, false], [3, false]]); expect(s.kept).toEqual({ n: 3 }); expect((await d.read<{ n: number }>('p'))?.body).toEqual({ n: 3 });
  });
  it('wer wirklich anderswo geändert hat, wird weiter gemeldet, und danach geht es normal weiter', async () => {
    const s = server(), d = new Docs(memoryShelf(), s.remote); await d.save('p', 'project', 'P', { n: 1 }); s.other(); await expect(d.save('p', 'project', 'P', { n: 2 })).rejects.toMatchObject({ name: 'DocConflict' }); expect((await d.save('p', 'project', 'P', { n: 2 }, { force: true })).dirty).toBe(false); expect(s.kept).toEqual({ n: 2 });
  });
});
