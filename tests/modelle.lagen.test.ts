/** Stoff über Beinen: Schürze und Futter bewegen sich wie das Bein darunter (tools/modelle/lagen.ts) */
import { describe, expect, it } from 'vitest';
import { followBelow } from '../tools/modelle/lagen';
import type { Mesh } from '../tools/modelle/netz';
import { hemOf } from '../tools/modelle/uebernahme';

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

describe('Saum', () => {
  /** Tafel von x0 bis x1, Unterkante bei `low`, Oberkante bei 1 */
  const wall = (x0: number, x1: number, low: number, at: number): { P: number[]; T: number[] } => {
    const rows = 40, P: number[] = [], T: number[] = [];
    for (let r = 0; r <= rows; r++) for (const x of [x0, x1]) P.push(x, low + ((1 - low) * r) / rows, 0);
    for (let r = 0; r < rows; r++) { const a = at + r * 2; T.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    return { P, T };
  };
  const join = (...walls: [number, number, number][]): Mesh => { const P: number[] = [], T: number[] = []; for (const [a, b, low] of walls) { const w = wall(a, b, low, P.length / 3); P.push(...w.P); T.push(...w.T); } return { P: Float64Array.from(P), T: Uint32Array.from(T) }; };
  const hips = { at: new Map([['legL', [0.08, 0.98, 0]], ['legR', [-0.08, 0.98, 0]]] as [string, [number, number, number]][]), kind: 'biped' as const, mid: 0 };
  it('endet am Rock, auch wenn die Beine darunter eng stehen', () => {
    expect(hemOf(join([-0.2, 0.2, 0.5], [0.004, 0.1, 0], [-0.1, -0.004, 0]), hips)).toBeCloseTo(0.5, 1);
  });
  it('reicht bei einem langen Gewand bis zum Boden', () => {
    expect(hemOf(join([-0.2, 0.2, 0]), hips)).toBeLessThan(0.03);
  });
});
