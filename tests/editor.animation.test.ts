import { describe, expect, it } from 'vitest';
import * as M from '../src/editor/modules/animation/model';
import { valuesAt } from '../src/pack/shape/keys';
import { type ClipDoc, blankClip } from '../src/pack/shape/clips';

const make = (): ClipDoc => ({ ...blankClip('Probe', { kind: 'figure', figure: 'guardian', move: 'idle' }), mode: 'layer', clock: 'sec', dur: 2, loop: false });
const rot = (x: number) => [{ bone: 'armR', prop: 'rot' as const, v: [x, 0, 0] }], ROW = 't/armR/rot';
let n = 0; const id = () => `n${++n}`;

describe('Animation: Schlüssel', () => {
  it('eine neue Abweichung beginnt und endet in Ruhe', () => {
    const d = make(); M.put(d, rot(40), 1, { frame: true }); const t = M.trackOf(d, ROW)!;
    expect(t.keys.map((k) => k.t)).toEqual([0, 1, 2]); expect(t.keys[0]!.v).toEqual([0, 0, 0]); expect(valuesAt(t.keys, 1)[0]).toBeCloseTo(40);
    M.put(d, rot(10), 1); expect(t.keys).toHaveLength(3); expect(t.keys[1]!.v[0]).toBe(10);
  });
  it('gesperrte Spuren bleiben, wie sie sind', () => {
    const d = make(); M.put(d, rot(40), 1); const t = M.trackOf(d, ROW)!; t.lock = true; M.put(d, rot(5), 0.5); M.remove(d, [{ row: ROW, id: '1' }]); M.move(d, [{ row: ROW, id: '1', t: 0 }], M.PLAIN);
    expect(t.keys.map((k) => [k.t, k.v[0]])).toEqual([[1, 40]]);
  });
  it('verschieben: Der bewegte Schlüssel gewinnt, die Verweise stimmen danach', () => {
    const d = make(); M.put(d, rot(1), 0); M.put(d, rot(2), 1); const r = M.move(d, [{ row: ROW, id: '0', t: 1 }], M.PLAIN);
    expect(M.trackOf(d, ROW)!.keys.map((k) => k.v[0])).toEqual([1]); expect(M.pickKeys(d, r)).toHaveLength(1);
  });
  it('kopieren und einfügen behält die Abstände, auch auf eine andere Spur', () => {
    const d = make(); M.put(d, rot(1), 0.2); M.put(d, rot(2), 0.5); d.events.push({ id: 'e', t: 0.3, kind: 'note', name: 'x' } as never);
    const all = [{ row: ROW, id: '0.2' }, { row: ROW, id: '0.5' }], b = M.copy(d, [...all, { row: M.EVENTS, id: 'e' }], M.PLAIN); M.paste(d, b, 1, null, M.PLAIN, id);
    expect(M.trackOf(d, ROW)!.keys.map((k) => k.t)).toEqual([0.2, 0.5, 1, 1.3]); expect(d.events.map((e) => e.t)).toEqual([0.3, 1.1]);
    M.paste(d, M.copy(d, all, M.PLAIN), 0, 'b/armL', M.PLAIN, id); expect(M.trackOf(d, 't/armL/rot')!.keys.map((k) => k.t)).toEqual([0, 0.3]);
  });
  it('löschen räumt leere Spuren weg', () => { const d = make(); M.put(d, rot(1), 0); M.remove(d, [{ row: ROW, id: '0' }]); expect(d.tracks).toEqual([]); });
});
describe('Animation: Zeit', () => {
  it('Schlag auf den Treffer legen dehnt links und rechts, samt Griffen', () => {
    const d = make(); for (const t of [0, 0.5, 1, 2]) M.put(d, rot(t), t); const k = M.trackOf(d, ROW)!.keys; k[1]!.e = 'bezier'; k[1]!.o = [[0.2, 1], [0.2, 0], [0.2, 0]]; M.retime(d, 1, 1.5);
    const q = M.trackOf(d, ROW)!.keys; expect(q.map((x) => x.t)).toEqual([0, 0.75, 1.5, 2]); expect(q[1]!.o![0]).toEqual([0.3, 1]);
  });
  it('kürzen schneidet genau, dehnen skaliert', () => {
    const d = make(); for (const t of [0, 2]) M.put(d, [{ bone: 'armR', prop: 'rot', v: [t * 10, 0, 0] }], t); for (const k of d.tracks[0]!.keys) k.e = 'linear'; const e = structuredClone(d);
    M.setLength(d, 1, false); expect(d.tracks[0]!.keys.map((k) => [k.t, k.v[0]])).toEqual([[0, 0], [1, 10]]); M.setLength(e, 1, true); expect(e.tracks[0]!.keys.map((k) => [k.t, k.v[0]])).toEqual([[0, 0], [1, 20]]);
  });
  it('alle Gangarten teilen sich einen Schritt', () => { const d = M.layerFor('guardian', 'run', 'Lauf', { dur: 1, end: 1 }); expect(d.clock).toBe('gait'); expect(d.loop).toBe(true); expect(M.fits(d, 'guardian', 'walk', 0)).toBe(true); expect(M.fits(d, 'arcanist', 'walk', 0)).toBe(false); });
});
