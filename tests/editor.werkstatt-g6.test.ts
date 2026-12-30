import { describe, expect, it } from 'vitest';
import { type PartTrack, type PartsData, REL, shape, untouchable } from '../src/pack/shape/parts';
import { checkMore, forbiddenMore, hasParts, retimeMore } from '../src/pack/shape/poses';
import * as M from '../src/editor/modules/parts/model';
import { holdName, nameParts } from '../src/editor/modules/parts/names';
import { clean, looksAsTracks, tracksIntoLooks } from '../src/editor/modules/parts/desk';
import * as P from '../src/editor/modules/cutscene/pose/model';
import type { Reel, RoleDoc } from '../src/pack/shape/cutscenes';

/** Messung: Das Teil liegt gerade hier, gleich gegen welchen Halt */
const meter = (t: number, p: [number, number, number] = [1, 2, 3], more: Partial<M.Meter> = {}): M.Meter => ({ t, rel: () => ({ p: [...p], r: [0, 0, 0], s: 1 }), hands: ['R'], ...more });
const kinds = (l: PartTrack[]) => l.flatMap((t) => t.keys.map((k) => k.to.k));

describe('Schalter mit drei Worten', () => {
  it('bleibt, wo es ist: ein Schlüssel mit der jetzigen Lage, der beim Wechsel nichts verschiebt', () => { const l: PartTrack[] = []; M.setMode(l, 'wpnR', 'stay', meter(0.5)); expect(l[0]!.keys).toEqual([{ t: 0.5, to: { k: 'world' }, p: [1, 2, 3], r: [0, 0, 0], s: 1, stay: true }]); expect(M.modeOf(M.nowKey(l, 'wpnR', 0.6))).toBe('stay'); expect(M.modeOf(M.nowKey(l, 'wpnR', 0.4))).toBe('with'); });
  it('wieder mit der Hand: Sie holt es dort ab', () => { const l: PartTrack[] = []; M.setMode(l, 'wpnR', 'stay', meter(0.5)); M.setMode(l, 'wpnR', 'with', meter(1.5)); const k = l[0]!.keys[1]!; expect(k).toMatchObject({ to: { k: 'home' }, p: [0, 0, 0], stay: true }); expect(k.back).toBeGreaterThan(0); expect(k.glide).toBeGreaterThan(0); });
  it('Hand folgt: Das Teil führt, sein Halt bleibt', () => { const l: PartTrack[] = []; M.setMode(l, 'wpnR', 'lead', meter(1)); expect(l[0]!.keys[0]).toMatchObject({ to: { k: 'home' }, hands: ['R'] }); M.giveTo(l, 'wpnR', { k: 'bone', id: 'wpnL' }, meter(2), REL); M.setMode(l, 'wpnR', 'lead', meter(3, [0, 0, 0], { hands: ['L'] })); /* sonst zöge die Hand sich selbst */ expect(l[0]!.keys.at(-1)!.to.k).toBe('body'); });
  it('nach „frei“ geht es an den letzten Halt zurück, nicht immer an die alte Hand', () => { const l: PartTrack[] = []; M.giveTo(l, 'wpnR', { k: 'bone', id: 'wpnL' }, meter(1), REL); M.setMode(l, 'wpnR', 'stay', meter(2)); M.setMode(l, 'wpnR', 'with', meter(3)); expect(l[0]!.keys.at(-1)!.to).toEqual({ k: 'bone', id: 'wpnL' }); });
  it('zweimal an derselben Stelle ersetzt den Schlüssel', () => { const l: PartTrack[] = []; M.setMode(l, 'wpnR', 'stay', meter(1)); M.giveTo(l, 'wpnR', { k: 'ground' }, meter(1.002), REL); expect(l[0]!.keys).toHaveLength(1); expect(l[0]!.keys[0]).toMatchObject({ t: 1, to: { k: 'ground' } }); });
});
describe('Schlüssel auf der Zeitleiste', () => {
  const three = (): PartTrack[] => { const l: PartTrack[] = []; M.setMode(l, 'wpnR', 'stay', meter(1)); M.giveTo(l, 'wpnR', { k: 'ground' }, meter(2), REL); M.setMode(l, 'wpnR', 'with', meter(3)); return l; };
  it('Zeilen: eine Gruppe, je Teil eine Zeile, Wechsel tragen ihren Namen', () => { const r = M.rows(three(), { name: () => 'Schwert', hold: (h) => h.k, to: (t) => t }); expect(r.map((x) => x.id)).toEqual(['g/teile', 'p/wpnR']); expect(r[1]!.items!.map((i) => i.tag)).toEqual(['world', 'ground', 'home']); });
  it('verschieben, verdoppeln und löschen', () => { const l = three(); M.moveKeys(l, [{ row: 'p/wpnR', id: '2', t: 2.5 }], (t) => t); expect(l[0]!.keys.map((k) => k.t)).toEqual([1, 2.5, 3]); M.doubleKeys(l, [{ row: 'p/wpnR', id: '2.5' }], (t) => t + 1); expect(l[0]!.keys.map((k) => k.t)).toEqual([1, 2.5, 3, 3.5]); M.removeKeys(l, l[0]!.keys.map((k) => ({ row: 'p/wpnR', id: String(k.t) }))); expect(l).toEqual([]); });
  it('sagt, wenn die Waffe beim Treffer woanders ist', () => { const l: PartTrack[] = []; expect(M.strikeNote(l, 'wpnR', 0.5)).toBeNull(); M.setMode(l, 'wpnR', 'stay', meter(0.2)); expect(M.strikeNote(l, 'wpnR', 0.5)).toMatch(/trifft weiter/); expect(M.strikeNote(l, 'c_cape', 0.5)).toBeNull(); });
});
describe('Teile im Film', () => {
  const role = (): RoleDoc => ({ id: 'a', kind: 'figure', ref: 'npc_talla', name: 'Talla', at: 0, to: 5, tracks: [], acts: [], parts: [{ part: 'wpnR', keys: [{ t: 1, to: { k: 'world' }, p: [1, 0, 0], r: [0, 0, 0], s: 1, stay: true }, { t: 2, to: { k: 'bone', id: 'wpnR', who: 'b' }, p: [0, 0, 0], r: [0, 0, 0], s: 1 }] }] } as RoleDoc);
  const reel = (x: RoleDoc): Reel => ({ dur: 5, cuts: [], cams: {}, roles: [x], veils: {}, light: {}, captions: [], fx: [] } as unknown as Reel);
  it('kommt unverändert durch die Prüfung und geht mit den Zeiten des Films mit', () => { const x = role(); expect(checkMore({ parts: x.parts }, 'Film')).toEqual({ parts: x.parts }); expect(hasParts(x)).toBe(true); retimeMore(x, (t) => t * 2); expect(x.parts![0]!.keys.map((k) => k.t)).toEqual([2, 4]); });
  it('lässt sich auf der Zeitleiste finden, verschieben, kopieren und löschen', () => { const r = reel(role()), row = 'pt/a/wpnR'; expect(P.mine(row)).toBe(true); expect(P.find(r, { row, id: '1' })?.t).toBe(1); expect(P.moveRows(r, [{ row, id: '1', t: 1.5 }])).toEqual([{ row, id: '1.5' }]); const body = P.copyRow(r, { row, id: '1.5' }); expect(P.pasteRow(r, row, body, 3, undefined, () => 'x')).toEqual({ row, id: '3' }); expect(kinds(r.roles[0]!.parts!)).toEqual(['world', 'bone', 'world']); P.removeRows(r, ['1.5', '2', '3'].map((id) => ({ row, id }))); expect(r.roles[0]!.parts).toBeUndefined(); });
  it('bleibt an Kuschel und Gizmo verboten', () => { expect(forbiddenMore(role())).toMatch(/Kuschel/); for (const id of ['cat_kuschel', 'npc_cat_gizmo']) expect(untouchable(id)).toBe(true); });
});
describe('Änderungen, die immer gelten', () => {
  it('Spuren und Aussehen sind hin und zurück dasselbe; Leeres verschwindet', () => { const d: PartsData = { figures: {} }, l: PartTrack[] = [{ part: 'wpnR', keys: [{ t: 0, to: { k: 'bone', id: 'hips' }, p: [0, 0.1, 0], r: [0, 90, 0], s: 1.2 }] }]; tracksIntoLooks(d, 'npc_talla', l); expect(looksAsTracks(d.figures.npc_talla)).toEqual(l); expect(() => shape.check(structuredClone(d))).not.toThrow(); tracksIntoLooks(d, 'npc_talla', []); expect(d.figures).toEqual({}); });
  it('ein Austausch bleibt, auch wenn das Teil an seinen Platz zurückkehrt', () => { const d: PartsData = { figures: { x: { looks: { wpnR: { ...structuredClone(REL), swap: 'prop:lantern/0' } }, extras: {} } } }; tracksIntoLooks(d, 'x', []); clean(d, 'x'); expect(d.figures.x!.looks.wpnR!.swap).toBe('prop:lantern/0'); });
});
describe('Namen', () => {
  const part = (id: string, more = {}) => ({ id, kind: 'weapon' as const, way: 'bone' as const, bone: id, at: [0, 0, 0] as [number, number, number], lo: [0, 0, 0] as [number, number, number], hi: [0, 0, 0] as [number, number, number], area: 1, tris: 1, color: [0.5, 0.5, 0.5] as [number, number, number], grown: false, ...more });
  it('Waffen heißen, wie man sie nennt', () => { const l = [part('wpnR'), part('wpnL')]; expect([...nameParts('npc_talla', l).values()][0]).toBe('Übungsschwert'); expect([...nameParts('guardian|sword_shield|1|1', l).values()]).toEqual(['Schwert', 'Schild']); expect([...nameParts('irgendwer', l).values()]).toEqual(['Waffe rechts', 'Waffe links']); });
  it('kein Name kommt doppelt vor', () => { const l = Array.from({ length: 4 }, (_, i) => part(`s_hips_${i}_0_0`, { kind: 'piece', way: 'piece', bone: 'hips' })), n = [...nameParts('x', l).values()]; expect(new Set(n).size).toBe(4); });
  it('Halte sind Satzstücke', () => { expect(holdName({ k: 'home' }, part('wpnL'))).toBe('in der linken Hand'); expect(holdName({ k: 'ground' }, null)).toBe('am Boden'); expect(holdName({ k: 'bone', id: 'wpnR', who: 'b' }, null, undefined, () => 'Brannoc')).toBe('Brannoc: in der rechten Hand'); });
});
