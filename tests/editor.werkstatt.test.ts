import { describe, expect, it } from 'vitest';
import * as L from '../src/editor/modules/workshop/lays';
import { trace } from '../src/editor/modules/workshop/game/letters';
import { MOVES, stretchTo } from '../src/editor/modules/workshop/motion';
import { numbered, pieceName, stuffName } from '../src/editor/modules/workshop/names';
import { type V3, checkObject, layAt } from '../src/pack/shape/objects';
import { worldOf } from '../src/pack/view/objects/build';
import { through } from '../src/pack/view/objects/mesh';

const near = (a: readonly number[], b: readonly number[], k = 3) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, k));

describe('Werkstatt: Lagen', () => {
  const d = () => checkObject({ name: 'Probe', of: null, region: 'woods', order: ['aussen', 'innen', 'teil'], parts: { aussen: { kind: 'group', name: 'A', ...layAt([0, 0, 0]), at: [2, 0, 1], rot: [0, 90, 0], size: [2, 2, 2] }, innen: { kind: 'group', name: 'B', ...layAt([0, 0, 0]), at: [0, 1, 0], rot: [0, 0, 30], up: 'aussen', flip: 'x' }, teil: { kind: 'mesh', name: 'C', ...layAt([0.5, 0, 0]), src: { from: 'form:box' }, up: 'innen' } } }, 'probe');
  it('Bühne und Gruppe rechnen gleich wie das Spiel und kommen genau zurück', () => {
    const o = d(), q: V3 = [0.3, 0.7, -0.2]; near(L.toStage(o, 'teil', q), through(worldOf(o, 'teil'), q)); near(L.toPart(o, 'teil', L.toStage(o, 'teil', q)), q);
    const t = L.stageLay(o, 'innen'), back = L.partLay(o, 'innen', t); near(back.at, o.parts.innen!.at); near(back.rot, o.parts.innen!.rot, 2); near(back.size, o.parts.innen!.size);
  });
  it('Drehpunkt setzen und aus der Gruppe nehmen bewegt nichts', () => { const o = d(), q: V3 = [0.1, 0.9, 0.4], before = through(worldOf(o, 'teil'), q); L.movePin(o.parts.teil!, [0.2, 1, 0.1]); near(through(worldOf(o, 'teil'), q), before); const p = d(); delete p.parts.innen!.flip; const was = through(worldOf(p, 'teil'), q); L.rehang(p, 'teil', null); near(through(worldOf(p, 'teil'), q), was); expect(p.parts.teil!.up).toBeUndefined(); });
  it('Familie und oberste Teile', () => { const o = d(); expect(L.family(o, ['aussen'])).toEqual(['aussen', 'innen', 'teil']); expect(L.tops(o, ['aussen', 'teil'])).toEqual(['aussen']); });
});

describe('Werkstatt: Worte, Bewegungen, Schrift', () => {
  it('Stücke heißen nach Stoff, Gestalt und Lage', () => { const all = { min: [0, 0, 0] as V3, max: [2, 2, 2] as V3 }, l = { surf: 2, move: 0, glow: false }; expect(pieceName({ ...l, min: [0, 1.8, 0], max: [0.1, 2, 0.9] }, all)).toMatch(/^Holzstange|^Brett/); expect(pieceName({ ...l, min: [0, 1.8, 0], max: [0.1, 2, 0.9] }, all)).toMatch(/oben/); expect(stuffName({ surf: 0, move: 1, glow: true })).toBe('Flamme'); expect(numbered(['Brett', 'Brett', 'Nagel'], ['Brett 1'])).toEqual(['Brett 2', 'Brett 3', 'Nagel']); });
  it('jede fertige Bewegung besteht die Prüfung und lässt sich strecken', () => { for (const [id, m] of Object.entries(MOVES)) { const move = m.make([1, 1, 1]), part = { kind: 'mesh', name: 'T', ...layAt([0, 0, 0]), src: { from: 'form:box' }, move }; expect(checkObject({ name: 'P', parts: { teil: part } }, 'probe').parts.teil!.move, id).toEqual(move); stretchTo(move, 10); expect(move.keys.at(-1)!.t, id).toBeCloseTo(10, 2); } });
  it('Umriss eines Buchstabens: außen herum und ein Loch', () => { const w = 40, l = trace(w, w, (i) => { const x = i % w, y = Math.floor(i / w), r = Math.hypot(x - 20, y - 20); return r < 15 && r > 7 ? 1 : 0; }); expect(l).toHaveLength(2); const area = (p: number[]) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i]! * p[j + 1]! - p[j]! * p[i + 1]!; } return a / 2; }; expect(Math.sign(area(l[0]!))).toBe(-Math.sign(area(l[1]!))); expect(trace(10, 10, () => 0)).toEqual([]); });
});
