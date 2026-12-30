import { beforeAll, describe, expect, it } from 'vitest';
import './helpers';
import type { LevelMap, MapSpec, PropPlacement } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { FORMS, LIMITS, type ObjectDoc, type Op, type PartDoc, checkObject, isOwnKind, layAt, locked, newObjectId, pack, shape, still, unpack } from '../src/pack/shape/objects';
import { DRAFTS, shape as drafts } from '../src/pack/shape/workshop';
import objects from '../src/pack/sim/objects';
import scene from '../src/pack/sim/scene';
import { emptyEdits, make } from '../src/pack/shape/scene';
import { bendMesh } from '../src/pack/view/objects/body';
import { bodyOf, compile, footing, lampsOf, poseAt, readGeometry, shapePart, toGeometry, type SourceOf } from '../src/pack/view/objects/build';
import { formGeometry } from '../src/pack/view/objects/forms';
import { type Mesh, boxOf, faces, layMatrix, moveMesh, pieces, span, weld } from '../src/pack/view/objects/mesh';
import { THEMES } from '../src/render/environment/theme';
import { COLLIDERS } from '../src/data/colliders';
import { bodiesOf } from '../src/sim/colliders';
import * as registry from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';

const part = (o: Partial<PartDoc> = {}): PartDoc => ({ kind: 'mesh', name: 'Teil', ...layAt([0, 0, 0]), src: { from: 'form:box' }, ...o });
const doc = (o: Partial<ObjectDoc> = {}, parts: Record<string, PartDoc> = { teil: part() }): ObjectDoc => ({ name: 'Probe', of: null, region: 'woods', order: Object.keys(parts), parts, ...o });
const form = (id: string): Mesh => readGeometry(formGeometry(id as never));
const source: SourceOf = (from) => (from.startsWith('form:') ? form(from.slice(5)) : null);
/** Jede Kante gehört genau zwei Flächen */
const closed = (m: Mesh) => { const w = weld(m), n = new Map<string, number>(); for (let i = 0; i < m.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = w.of[m.idx[i + k]!]!, b = w.of[m.idx[i + ((k + 1) % 3)]!]!; if (a === b) continue; const key = a < b ? `${a}:${b}` : `${b}:${a}`; n.set(key, (n.get(key) ?? 0) + 1); } return [...n.values()].every((x) => x % 2 === 0); };
const volume = (m: Mesh) => { let vol = 0; for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => { const v = m.idx[i + k]! * 3; return [m.pos[v]!, m.pos[v + 1]!, m.pos[v + 2]!]; }) as [number[], number[], number[]]; vol += (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) / 6; } return vol; };
const after = (id: string, ...ops: Op[]) => bodyOf(form(id), { ops }).mesh();

describe('Gegenstände prüfen', () => {
  it('nimmt an, was die Werkstatt schreibt, und lässt Unbekanntes fallen', () => {
    const d = checkObject({ ...doc(), fremd: 1, parts: { teil: { ...part(), fremd: 2, look: { color: '#aabbcc', glow: 0.5, mehr: 3 } } } }, 'probe'); expect(d).not.toHaveProperty('fremd'); expect(d.parts.teil).not.toHaveProperty('fremd'); expect(d.parts.teil!.look).toEqual({ color: '#aabbcc', glow: 0.5 }); expect(checkObject(structuredClone(d), 'probe')).toEqual(d);
  });
  it('weist kaputte und fremde Dateien mit einem Satz ab', () => {
    const bad = (o: object, why: RegExp) => expect(() => shape.check({ objects: { probe: o } })).toThrow(why); expect(() => shape.check(null)).toThrow(/unlesbar/); expect(() => shape.check({ objects: { '../x': doc() } })).toThrow(/Kennung/);
    bad({ ...doc(), name: '' }, /Name/); bad({ ...doc(), of: 'https://x' }, /unlesbar/); bad(doc({}, { teil: part({ src: { from: 'https://fremd/x.bin' } }) }), /Herkunft/); bad(doc({}, { teil: part({ src: { from: 'src/render/imported/data/../../x.bin' } }) }), /Herkunft/); bad(doc({}, { teil: part({ at: [Number.NaN, 0, 0] }) }), /./); bad(doc({}, { teil: part({ ops: [{ do: 'eval' } as never] }) }), /Arbeitsschritt/);
    bad(doc({}, { teil: part({ look: { picture: { ref: 'javascript:1', tile: 0, side: 'front' } } }) }), /Bild/); bad(doc({ body: { auto: false, cover: true, forms: [[0, 0]] } }), /Körper/); bad(doc({}, { teil: part({ src: { from: 'prop:own_probe/0' } }) }), /Vorlage/); const p = JSON.parse('{"name":"x","parts":{"__proto__":{"kind":"mesh"}}}'); bad(p, /Kennung/); expect(({} as { kind?: string }).kind).toBeUndefined();
  });
  it('hält Größe und Anzahl in Grenzen', () => {
    const paint: Op = { do: 'paint', path: Array.from({ length: LIMITS.strokes }, (_, i) => i / 100), r: 0.1, c: '#ffffff', k: 1, way: 'c' }; expect(() => checkObject(doc({}, { teil: part({ ops: Array.from({ length: 12 }, () => paint) }) }), 'probe')).toThrow(/zu groß/);
    expect(() => checkObject(doc({}, Object.fromEntries(Array.from({ length: LIMITS.parts + 1 }, (_, i) => [`teil_${i}`, part()]))), 'probe')).toThrow(/Teile/); expect(() => checkObject(doc({}, { teil: part({ ops: Array.from({ length: LIMITS.ops + 1 }, () => ({ do: 'thin', to: 1 }) as Op) }) }), 'probe')).toThrow(/Arbeitsschritte/); expect(() => shape.check({ objects: { eins: doc({ of: 'prop:barrel/0' }), zwei: doc({ of: 'prop:barrel/0' }) } })).toThrow(/zweimal/);
  });
  it('Kater, Andenken und ihr Bild bleiben gesperrt', () => {
    for (const from of ['prop:cat_bed/0', 'prop:keepsake/0', 'src/render/imported/data/cat_x.bin']) { expect(locked(from)).toBe(true); expect(() => checkObject(doc({}, { teil: part({ src: { from } }) }), 'probe')).toThrow(/gesperrt/); } expect(() => checkObject(doc({ of: 'prop:keepsake/0' }), 'probe')).toThrow(/gesperrt/); expect(locked('prop:barrel/0')).toBe(false);
  });
  it('Gruppen im Kreis und verwaiste Teile bringen nichts durcheinander', () => { const d = checkObject(doc({}, { aaa: part({ kind: 'group', src: undefined, up: 'bbb' }), bbb: part({ kind: 'group', src: undefined, up: 'aaa' }), ccc: part({ up: 'fehlt' }) }), 'probe'); expect(d.parts.ccc!.up).toBeUndefined(); expect([d.parts.aaa!.up, d.parts.bbb!.up].filter(Boolean).length).toBeLessThan(2); });
  it('Mengen von Nummern, Kennungen und Entwürfe', () => {
    expect(pack([7, 0, 1, 2])).toBe('0-2,7'); expect(unpack('0-2,7', 8)).toEqual([0, 1, 2, 7]); expect(unpack('0-999999', 4)).toEqual([0, 1, 2, 3]); expect(newObjectId('Größe Öl', (x) => x === 'groesse_oel')).toBe('groesse_oel_2');
    expect(Object.keys(drafts.check({ drafts: Object.fromEntries(Array.from({ length: DRAFTS + 6 }, (_, i) => [`own:probe_${i}`, doc()])) }).drafts)).toHaveLength(DRAFTS); expect(() => drafts.check({ drafts: { 'figure:x': doc() } })).toThrow(/Kennung/); expect(drafts.count!({ drafts: { 'own:probe': doc() } })).toBe(0);
  });
});

describe('Form eines Teils', () => {
  it('jeder Grundkörper steht auf dem Boden, ist rund einen Meter groß und bleibt nach jedem Schritt geschlossen', () => {
    for (const id of Object.keys(FORMS)) {
      const m = form(id), b = boxOf(m); expect(b.min[1], id).toBeGreaterThan(-0.06); expect(Math.max(...span(b)), id).toBeGreaterThan(0.8); expect(closed(m), id).toBe(true);
      for (const op of [{ do: 'bevel', edges: '*', by: 0.03 }, { do: 'round', pts: '*', n: 2 }, { do: 'dense', faces: '*' }, { do: 'thin', to: 0.6 }, { do: 'pull', faces: '0', by: 0.2, k: 1 }] as Op[]) { const n = after(id, op); expect(closed(n), `${id} ${op.do}`).toBe(true); expect([...n.pos].every(Number.isFinite), `${id} ${op.do}`).toBe(true); expect(faces(n), `${id} ${op.do}`).toBeGreaterThan(3); }
    }
  });
  it('dichter, einfacher, löschen, färben, bemalen', () => {
    const n = faces(form('box')); expect(faces(after('box', { do: 'dense', faces: '*' }))).toBeGreaterThan(n * 2); expect(faces(after('sphere', { do: 'thin', to: 0.5 }))).toBeLessThan(faces(form('sphere')) * 0.7); expect(faces(after('box', { do: 'cut', faces: '0,1' }))).toBe(n - 2);
    const red = after('box', { do: 'dye', faces: '*', c: '#ff0000' }); expect(red.col[0]!).toBeGreaterThan(red.col[1]! + 0.4); const dot = after('box', { do: 'paint', path: [0, 1, 0], r: 0.3, c: '#ff0000', k: 1, way: 'c' }), top = [...Array(dot.pos.length / 3).keys()].filter((i) => dot.col[i * 4]! > dot.col[i * 4 + 1]! + 0.4); expect(top.length).toBeGreaterThan(0); expect(top.length).toBeLessThan(dot.pos.length / 3);
  });
  it('eine Datei voller „Feiner“ bläht das Netz nicht unbegrenzt auf', () => { const t = performance.now(), m = after('sphere', ...Array.from({ length: 40 }, (): Op => ({ do: 'dense', faces: '*' }))); expect(faces(m)).toBeLessThan(200_000); expect(performance.now() - t).toBeLessThan(20_000); }, 30_000);
  it('verjüngen, biegen, verdrehen', () => { const m = after('box', { do: 'dense', faces: '*' }), b = { axis: 1 as const, taper: 0, bend: 0, twist: 0, bulge: 0 }, spitz = bendMesh(m, { ...b, taper: -0.8 }); let up = 0; for (let i = 0; i < spitz.pos.length; i += 3) if (spitz.pos[i + 1]! > 0.99) up = Math.max(up, Math.abs(spitz.pos[i]!)); expect(up).toBeLessThan(0.2); const krumm = span(boxOf(bendMesh(m, { ...b, bend: 90 }))); expect(Math.max(...krumm.map((x) => Math.abs(x - 1)))).toBeGreaterThan(0.1); expect(span(boxOf(bendMesh(m, { ...b, twist: 45 })))[1]).toBeCloseTo(1, 2); });
  it('gespiegelte Teile zeigen weiter nach außen', () => { for (const id of Object.keys(FORMS)) expect(volume(form(id)), id).toBeGreaterThan(0.03); const m = moveMesh(form('wedge'), layMatrix(layAt([0, 0, 0]), 'x')); expect(volume(m)).toBeCloseTo(0.5, 1); });
});

describe('Zusammenbau', () => {
  const T = THEMES.woods;
  it('ruhende Teile werden ein Netz, bewegte und bebilderte bleiben für sich', () => {
    const move = { when: 'always' as const, near: 3, dur: 2, back: false, soft: true, keys: [still(), { ...still(2), rot: [0, 90, 0] as [number, number, number] }] }, d = checkObject(doc({}, { aaa: part(), bbb: part({ at: [2, 0, 0] }), ccc: part({ move }), ddd: part({ look: { picture: { ref: 'asset:bild', tile: 0, side: 'front' } } }), eee: part({ off: true }) }), 'probe'), n = faces(form('box'));
    const c = compile(d, source, T, T); expect(faces(c.mesh)).toBe(n * 2); expect(c.live.map((l) => [l.id, l.moves, !!l.picture])).toEqual([['ccc', true, false], ['ddd', false, true]]); expect(faces(compile(d, source, T, T, true).mesh)).toBe(n * 4); expect(compile(doc({}, { aaa: part({ src: { from: 'asset:fehlt' } }) }), source, T, T).missing).toEqual(['asset:fehlt']);
    expect(poseAt(move, 1).rot[1]).toBeCloseTo(45, 0); expect(pieces(c.mesh)).toHaveLength(2); expect(toGeometry(c.mesh).getAttribute('position').count).toBeGreaterThan(0);
  });
  it('Netz und Zurück ergibt dasselbe', () => { const m = form('stone'), b = readGeometry(toGeometry(m)); expect(faces(b)).toBe(faces(m)); expect(boxOf(b).max[1]).toBeCloseTo(boxOf(m).max[1], 3); expect(shapePart(m, part()).pos.length).toBe(m.pos.length); });
  it('Körper am Boden umfasst den Gegenstand, Lichter kennen ihre Gruppe', () => {
    const f = footing(form('box')); expect(f.length).toBeGreaterThan(0); expect(Math.max(...f.map((q) => Math.max(Math.abs(q[0]!), Math.abs(q[3] ?? 0)) + q[2]!))).toBeGreaterThan(0.35); expect(Math.max(...f.map((q) => Math.max(Math.abs(q[0]!), Math.abs(q[3] ?? 0)) + q[2]!))).toBeLessThan(0.75);
    expect(lampsOf(checkObject(doc({}, { grp: part({ kind: 'group', src: undefined, at: [1, 0, 0] }), lux: part({ kind: 'light', src: undefined, up: 'grp', at: [0, 2, 0], p: { color: '#ffffff', intensity: 5, range: 6, flicker: 0 } }) }), 'probe'))[0]).toMatchObject({ x: 1, y: 2, z: 0, color: '#ffffff' });
  });
});

describe('Auf der Karte', () => {
  const SPEC = { regionId: 'woods', seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } } as MapSpec; let base: LevelMap; beforeAll(() => { base = generateLevel(SPEC); });
  const build = (list: Record<string, ObjectDoc>, put = false) => { const p = new Pack<SimHost>({ registry }, [scene, objects] as unknown as Applier<object, SimHost>[], (e) => { throw e; }), m = structuredClone(base); p.set('objects', shape.check({ objects: list })); if (put) p.set('scene', { scenes: { 'woods#7': { ...emptyEdits(), made: { m1: make('prop', [m.spawn.x + 3, 0, m.spawn.z], { kind: 'own_probe', variant: 0, collide: 1 }) } } }, layers: {} }); p.map(m, SPEC); return { p, m }; };
  const print = (m: LevelMap) => JSON.stringify([m.props, m.lights, m.spawn]);
  it('geänderte Requisite bekommt ihren Körper und ihr Licht, sonst bleibt alles gleich', () => {
    const own = doc({ of: 'prop:rock/0', body: { auto: false, cover: true, forms: [[0, 0, 0.5], [1, 0, 0.4, 2, 0]] }, lamps: [{ x: 1, y: 1, z: 0, color: '#4a9cff', intensity: 9, range: 7, flicker: 0 }] }), { p, m } = build({ rock: own }), hit = (q: PropPlacement) => q.kind === 'rock' && q.variant % 4 === 0 && q.collide > 0, n = base.props.filter(hit).length; expect(n).toBeGreaterThan(0);
    expect(m.props.filter((q) => q.kind === ('pack_body' as string))).toHaveLength(n); expect(m.props.filter((q) => hit(q) && !q.soft)).toHaveLength(0); expect(m.lights.filter((l) => l.color === '#4a9cff').length).toBeGreaterThanOrEqual(n); expect(m.props.filter((q) => q.kind !== 'rock' && q.kind !== ('pack_body' as string))).toEqual(base.props.filter((q) => q.kind !== 'rock')); expect([...m.solid]).toEqual([...base.solid]); p.set('objects', shape.empty());
  });
  it('auf jedem Gerät dieselbe Karte', () => { const own = doc({ of: 'prop:rock/0', body: { auto: true, cover: true, forms: [[0.3, 0.1, 0.5]] } }), a = build({ rock: own }), b = build({ rock: own }); expect(print(a.m)).toBe(print(b.m)); a.p.set('objects', shape.empty()); b.p.set('objects', shape.empty()); });
  it('eigener Gegenstand steht, hält auf und verschwindet mit seinem Eintrag', () => {
    const body = { auto: true, cover: false, forms: [[0, 0, 0.5]] }, { p, m } = build({ probe: doc({ body }) }, true), q = m.props.find((x) => isOwnKind(x.kind))!; expect(q).toBeDefined(); expect(bodiesOf(q)).toHaveLength(1); expect(bodiesOf(q)[0]!.r).toBeCloseTo(0.5, 5); expect(q.collide).toBeLessThan(0.35); p.set('objects', shape.empty()); expect(COLLIDERS).not.toHaveProperty('own_probe');
    const none = build({}, true); expect(none.m.props.some((x) => isOwnKind(x.kind))).toBe(false); none.p.set('objects', shape.empty());
  });
});
