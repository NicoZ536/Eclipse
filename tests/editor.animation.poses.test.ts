import { describe, expect, it } from 'vitest';
import * as M from '../src/editor/modules/animation/model';
import { mirrorBones, mirrorTracks, otherSide } from '../src/editor/modules/animation/mirror';
import * as P from '../src/editor/modules/animation/poses';
import { type ClipDoc, blankClip, checkClip, checkPose, shape } from '../src/pack/shape/clips';
import { valuesAt } from '../src/pack/shape/keys';

const BONES = ['hips', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'legL', 'legR', 'wpnR'], info = BONES.map((name) => ({ name, label: name, depth: 0, moves: false, extra: false, end: false }));
/** Clip mit vier Haltungen und Griffen */
const make = (clock: ClipDoc['clock'] = 'move'): ClipDoc => ({ ...blankClip('Hieb', { kind: 'figure', figure: 'guardian', move: 'clip:heavy' }), clock, dur: 3, poses: [{ t: 0, name: 'Anfang' }, { t: 0.86, name: 'Ausholen' }, { t: 1.06, name: 'Treffer' }, { t: 3, name: 'Ende' }], tracks: BONES.map((bone, b) => ({ bone, prop: 'rot' as const, keys: [0, 0.86, 1.06, 3].map((t, i) => ({ t, v: [Math.sin(i + b) * 40, i * 10, b], e: 'bezier' as const, o: [[0.05, 3], [0.05, 0], [0.05, 0]] as [number, number][], i: [[-0.05, 2], [-0.05, 0], [-0.05, 0]] as [number, number][] })) })) });
const at = (d: ClipDoc, bone: string, t: number) => valuesAt(d.tracks.find((x) => x.bone === bone)!.keys, t), grid = Array.from({ length: 61 }, (_, i) => i / 20);

describe('Haltungen auf der Zeitleiste', () => {
  it('oben die Haltungen mit Namen, darunter Körperteile, aufklappbar bis zum Knochen', () => {
    const rows = M.rowsOf(make(), info, new Set(['g/arms', 'b/armL']), M.PLAIN); expect(rows[0]!.items!.map((i) => i.tag)).toEqual(['Anfang', 'Ausholen', 'Treffer', 'Ende']); expect(rows.filter((r) => r.id.startsWith('g/')).map((r) => r.label)).toEqual(['Kopf', 'Rumpf', 'Arme', 'Beine', 'Waffe']);
    expect(rows.find((r) => r.id === 'g/arms')!.open).toBe(true); expect(rows.find((r) => r.id === 'g/legs')!.open).toBe(false); expect(rows.find((r) => r.id === 'b/armL')!.parent).toBe('g/arms'); expect(rows.find((r) => r.id === 't/armL/rot')!.parent).toBe('b/armL');
  });
  it('ein Zwischenschlüssel eines einzelnen Knochens ist keine Haltung, eine Spalte ohne Namen schon', () => { const d = make(); M.put(d, [{ bone: 'armR', prop: 'rot', v: [1, 2, 3] }], 2); expect(P.posesOf(d)).toHaveLength(4); P.insertPose(d, 1.6, ''); expect(P.posesOf(d).map((p) => p.name)).toEqual(['Anfang', 'Ausholen', 'Treffer', 'Haltung 4', 'Ende']); });
  it('eine Haltung verschieben nimmt alle Knochen, den Namen und die Form der Griffe mit', () => {
    const d = make(), r = M.move(d, [{ row: 'poses', id: '0.86', t: 0.5 }], M.PLAIN); expect(r).toEqual([{ row: 'poses', id: '0.5' }]); for (const t of d.tracks) expect(t.keys.map((k) => k.t)).toEqual([0, 0.5, 1.06, 3]); expect(P.posesOf(d)[1]).toEqual({ t: 0.5, name: 'Ausholen' });
    expect(d.tracks[0]!.keys[0]!.o![0]![0]).toBeCloseTo((0.05 * 0.5) / 0.86, 3); expect(d.tracks[0]!.keys[0]!.o![0]![1]).toBe(3);
  });
  it('ein Körperteil verschieben lässt die anderen stehen', () => { const d = make(); M.move(d, [{ row: 'g/legs', id: '1.06', t: 1.4 }], M.PLAIN); expect(d.tracks.find((t) => t.bone === 'legL')!.keys[2]!.t).toBe(1.4); expect(d.tracks.find((t) => t.bone === 'armL')!.keys[2]!.t).toBe(1.06); });
  it('liegt eine Sammelzeile und ihr Inhalt in der Auswahl, zählt jeder Schlüssel einmal', () => { const d = make(); M.move(d, [{ row: 'poses', id: '0.86', t: 0.7 }, { row: 't/armL/rot', id: '0.86', t: 0.7 }], M.PLAIN); expect(d.tracks.every((t) => t.keys.length === 4 && t.keys[1]!.t === 0.7)).toBe(true); });
  it('eine neue Haltung ändert die Bewegung zunächst nicht', () => { for (const e of ['bezier', 'cubic', 'linear', 'in', 'out'] as const) { const d = make(); for (const t of d.tracks) for (const k of t.keys) { k.e = e; if (e !== 'bezier') { delete k.i; delete k.o; } } const was = grid.map((t) => at(d, 'armR', t)); P.insertPose(d, 2, 'Mitte'); expect(d.tracks.every((t) => t.keys.length === 5)).toBe(true); grid.forEach((t, i) => at(d, 'armR', t).forEach((x, c) => expect(Math.abs(x - was[i]![c]!), `${e} bei ${t}`).toBeLessThan(0.05))); } });
  it('löschen, kopieren und einfügen gelten der ganzen Haltung', () => {
    const d = make(), b = M.copy(d, [{ row: 'poses', id: '1.06' }], M.PLAIN), hit = at(d, 'armR', 1.06); M.remove(d, [{ row: 'poses', id: '0.86' }]); expect(d.tracks.every((t) => t.keys.length === 3)).toBe(true); expect(P.posesOf(d).map((p) => p.name)).toEqual(['Anfang', 'Treffer', 'Ende']);
    const r = M.paste(d, b, 2.2, null, M.PLAIN, () => 'x'); expect(r).toEqual([{ row: 'poses', id: '2.2' }]); expect(at(d, 'armR', 2.2)).toEqual(hit); expect(P.posesOf(d).map((p) => p.name)).toEqual(['Anfang', 'Treffer', 'Treffer', 'Ende']);
  });
  it('spiegeln vertauscht links und rechts nur in dieser Haltung', () => { const d = make(), l = at(d, 'armL', 1.06), r = at(d, 'armR', 1.06), other = at(d, 'armL', 0.86); P.mirrorPose(d, [{ row: 'poses', id: '1.06' }]); expect(at(d, 'armL', 1.06)).toEqual([r[0], -r[1]!, -r[2]!]); expect(at(d, 'armR', 1.06)).toEqual([l[0], -l[1]!, -l[2]!]); expect(at(d, 'armL', 0.86)).toEqual(other); });
  it('gesperrte Spuren bleiben von allem unberührt', () => { const d = make(), t = d.tracks[3]!; t.lock = true; const was = structuredClone(t); M.move(d, [{ row: 'poses', id: '0.86', t: 0.5 }], M.PLAIN); P.mirrorPose(d, [{ row: 'poses', id: '1.06' }]); P.setFeel(d, [{ row: 'poses', id: '1.06' }], 'spring'); P.insertPose(d, 2, 'M'); expect(d.tracks[3]).toEqual(was); });
});
describe('Übergänge und Tempo', () => {
  const ease = (f: P.Feel) => { const d = make(); P.setFeel(d, [{ row: 'poses', id: '1.06' }], f); const a = at(d, 'armR', 1.06)[1]!, b = at(d, 'armR', 3)[1]!; return grid.filter((t) => t > 1.06 && t < 3).map((t) => (at(d, 'armR', t)[1]! - a) / (b - a)); };
  it('weich, hart, Schwung, Nachfedern und Halten sehen verschieden aus', () => { const soft = ease('soft'), hard = ease('hard'), swing = ease('swing'), spring = ease('spring'); expect(soft[2]!).toBeLessThan(0.03); expect(hard[2]!).toBeGreaterThan(0.05); expect(Math.min(...swing)).toBeLessThan(-0.03); expect(Math.max(...swing)).toBeLessThanOrEqual(1); expect(Math.max(...spring)).toBeGreaterThan(1.05); expect(ease('hold').every((x) => x === 0)).toBe(true); });
  it('eine Vorlage zwischen Haltungen räumt Zwischenschlüssel weg', () => { const d = make(); M.put(d, [{ bone: 'armR', prop: 'rot', v: [90, 0, 0] }], 2); P.setFeel(d, [{ row: 'poses', id: '1.06' }], 'soft'); expect(d.tracks.find((t) => t.bone === 'armR')!.keys).toHaveLength(4); });
  it('Tempo eines Abschnitts: In Sekunden rückt alles nach, in Clipzeit bleibt die Länge', () => {
    const s = make('sec'); s.events.push({ id: 'e', t: 2, kind: 'note' }); P.stretchSpan(s, 0.86, 1.06, 0.4); expect(s.dur).toBe(3.2); expect(P.posesOf(s).map((p) => p.t)).toEqual([0, 0.86, 1.26, 3.2]); expect(s.events[0]!.t).toBe(2.2); const m = make(); P.stretchSpan(m, 0, 0.86, 1.2); expect(m.dur).toBe(3); expect(P.posesOf(m).map((p) => p.t)).toEqual([0, 1.2, 1.3682, 3]);
  });
});
describe('Spiegel, Form und Bibliothek', () => {
  it('kennt das Gegenstück, auch im Gesicht und bei Vierbeinern', () => { expect(['armL', 'frontRF', 'x_mouthL', 'hips', 'x_mistL', 'wpnR'].map(otherSide)).toEqual(['armR', 'frontLF', 'x_mouthR', 'hips', 'x_mistL', 'wpnL']); const d = make(); expect(mirrorTracks(mirrorTracks(d.tracks))).toEqual(d.tracks); expect(mirrorBones({ armL: { rot: [1, 2, 3] }, hips: { pos: [1, 2, 3] } })).toEqual({ armR: { rot: [1, -2, -3] }, hips: { pos: [-1, 2, 3] } }); });
  it('Namen, Stärke und Ebenen überstehen Speichern und Laden; alte Clips bleiben unverändert', () => { const d: ClipDoc = { ...make(), weight: 0.5, layers: [{ id: 'l1', name: 'Kopf hoch', weight: 0.7, tracks: [{ bone: 'head', prop: 'rot', keys: [{ t: 0, v: [10, 0, 0] }] }] }] }; expect(checkClip(JSON.parse(JSON.stringify(d)))).toEqual(d); const old = blankClip('Alt', { kind: 'camera', when: { on: 'always' } }); expect(checkClip(JSON.parse(JSON.stringify(old)))).toEqual(old); expect(() => checkClip({ ...d, layers: [{ id: 'x', name: 'y' }] })).toThrow(/Ebene/); });
  it('die Bibliothek nimmt nur eingebettete Bilder an', () => { const p = { name: 'Deckung', figure: 'guardian', bones: { armL: { rot: [1, 2, 3] } }, img: 'data:image/webp;base64,AAAA' }; expect(checkPose(p)).toEqual(p); expect(checkPose({ ...p, img: 'https://fremd.example/x.png' }).img).toBeUndefined(); expect(() => checkPose({ ...p, bones: { armL: { rot: [1] } } })).toThrow(/drei/); expect(shape.check({ clips: {}, names: {}, library: { a: p } }).library).toEqual({ a: p }); expect(shape.check({ clips: {}, names: {} })).toEqual({ clips: {}, names: {} }); });
});
