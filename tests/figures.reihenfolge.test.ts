/** Dreiecksfolge der Figurennetze: gleiche Form, weniger gerechnete Eckpunkte, und die Reihenfolge des Baus ist wiederherstellbar. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { figureModel } from '../src/render/figures';
import { madeOrder, orderFaces } from '../src/render/figures/core/order';
import { shadowGeometry } from '../src/render/figures/core/shadow';

/** Gerechnete Eckpunkte bei einem Merkspeicher für 16 */
function shaded(ix: ArrayLike<number>, to: number): number {
  const at = new Map<number, number>(); let n = 0;
  for (let i = 0; i < to; i++) { const was = at.get(ix[i]!); if (was === undefined || n - was >= 16) at.set(ix[i]!, n++); }
  return n;
}
const faces = (ix: ArrayLike<number>, to: number) => Array.from({ length: to / 3 }, (_, k) => `${ix[k * 3]},${ix[k * 3 + 1]},${ix[k * 3 + 2]}`).sort();

describe('Dreiecksfolge', () => {
  it('stellt um, ohne ein Dreieck zu verlieren, zu verdoppeln oder zu wenden, auch bei losen Teilen', () => {
    const ix = new Uint16Array([9, 9, 9, 0, 1, 2, 20, 21, 22, 2, 1, 3, 5, 6, 7, 3, 1, 4, 22, 21, 23, 30, 31, 32]), was = ix.slice(), moved = orderFaces(ix, 3, 21, 24);
    expect(faces(ix.subarray(3, 21), 18)).toEqual(faces(was.subarray(3, 21), 18)); expect([...ix.subarray(0, 3)]).toEqual([9, 9, 9]); expect([...ix.subarray(21)]).toEqual([30, 31, 32]); expect([...moved].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(orderFaces(new Uint16Array(0), 0, 0, 0)).toHaveLength(0);
  });
  it.each(['lost', 'cursed_knight', 'light_keeper'])('%s: Im Schatten rechnet die Karte höchstens 0,8 Punkte je Dreieck, das volle Netz findet seine alte Folge wieder', (id) => {
    const m = figureModel(id, null, 0.65), sh = shadowGeometry(m.solid!, m.height, 20), n = sh.index!.count; expect(shaded(sh.index!.array, n) / (n / 3)).toBeLessThan(0.8);
    const g = m.solid!, body = g.userData.body as number, made = madeOrder(g); expect(faces(made, body)).toEqual(faces(g.index!.array, body)); expect(shaded(g.index!.array, body)).toBeLessThan(shaded(made, body));
  });
});
