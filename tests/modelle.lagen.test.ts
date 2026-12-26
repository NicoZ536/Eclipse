/** Stoff über Beinen: Schürze und Futter bewegen sich wie das Bein darunter (tools/modelle/lagen.ts) */
import { describe, expect, it } from 'vitest';
import { followBelow } from '../tools/modelle/lagen';
import type { Mesh } from '../tools/modelle/netz';

/** Drei senkrechte Tafeln mit Blick nach +z: Bein (z = 0), darüber Futter (nach innen gewandt) und Stoff */
const SIZE = 12, STEP = 0.03, P: number[] = [], T: number[] = [];
function panel(z: number, inward: boolean): number[] {
  const first = P.length / 3; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) P.push(x * STEP, y * STEP, z);
  for (let y = 0; y + 1 < SIZE; y++) for (let x = 0; x + 1 < SIZE; x++) { const a = first + y * SIZE + x, quad = [a, a + 1, a + SIZE + 1, a, a + SIZE + 1, a + SIZE]; T.push(...(inward ? quad.reverse() : quad)); }
  return Array.from({ length: SIZE * SIZE }, (_, i) => first + i);
}
const leg = panel(0, false), lining = panel(0.05, true), cloth = panel(0.06, false), mesh: Mesh = { P: Float64Array.from(P), T: Uint32Array.from(T) };
/** Knochen 0 = Hüfte, 1 = Bein, 2 = Tuch */
const M = 3, weights = () => { const W = new Float64Array((P.length / 3) * M); for (const v of leg) W[v * M + 1] = 1; for (const v of [...lining, ...cloth]) W[v * M] = 1; return W; };

describe('Stoff über Beinen', () => {
  it('übernimmt samt Futter die Gewichte des Beins', () => {
    const W = weights(); followBelow(mesh, W, M, 2, { low: -1, high: 1 });
    for (const v of [...cloth, ...lining]) expect(W[v * M + 1]).toBeCloseTo(1, 5);
    for (const v of leg) expect(W[v * M + 1]).toBe(1);
  });
  it('lässt den Anteil an Tuchknochen und alles unter dem Saum in Ruhe', () => {
    const W = weights(); for (const v of cloth) { W[v * M] = 0.4; W[v * M + 2] = 0.6; }
    followBelow(mesh, W, M, 2, { low: 0.1, high: 1 });
    for (const v of cloth) { const below = mesh.P[v * 3 + 1]! <= 0.1; expect(W[v * M + 2]).toBeCloseTo(0.6, 5); expect(W[v * M]! + W[v * M + 1]!).toBeCloseTo(0.4, 5); if (below) expect(W[v * M + 1]).toBe(0); else expect(W[v * M + 1]).toBeGreaterThan(0); }
  });
  it('rückt Bein und Futter vom Stoff weg, den Stoff selbst nicht', () => {
    const shift = followBelow(mesh, weights(), M, 2, { low: -1, high: 1 });
    for (const v of [...leg, ...lining]) expect(shift[v * 3 + 2]).toBeLessThan(0);
    for (const v of cloth) expect(shift[v * 3 + 2]).toBe(0);
  });
});
