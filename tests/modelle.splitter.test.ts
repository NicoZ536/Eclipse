/** Splitter: abgerissene Stücke verschwinden, was schon in der Vorlage schwebt, wird gemeldet (tools/modelle/splitter.ts) */
import { describe, expect, it } from 'vitest';
import { strays, withoutSplinters } from '../tools/modelle/splitter';
import type { Mesh } from '../tools/modelle/netz';
import type { Stage } from '../tools/modelle/vereinfachen';

/** Quadrat als zwei Dreiecke, Seite `size`, Ecke bei `x` */
const square = (x: number, size: number) => [[x, 0, 0], [x + size, 0, 0], [x + size, size, 0], [x, size, 0]].flat();
/** Körper (Punkte 0–3), Zweig (4–7) in 20 cm Abstand, Kiesel (8–11) direkt am Körper */
const P = Float64Array.from([...square(0, 1), ...square(1.2, 0.1), ...square(1.005, 0.1)]), pair = (v: number) => [v, v + 1, v + 2, v, v + 2, v + 3];
const mesh: Mesh = { P, T: new Uint32Array() }, stage = (...T: number[]): Stage => ({ T: Uint32Array.from(T), label: Uint16Array.from({ length: T.length / 3 }, (_, f) => f) });
const bridge = [1, 4, 7];

describe('Splitter', () => {
  it('ein Zweig verschwindet, wenn sein Steg weggefallen ist', () => {
    const left = withoutSplinters(mesh, stage(...pair(0), ...pair(4), ...bridge), stage(...pair(0), ...pair(4)));
    expect([...left.T]).toEqual(pair(0)); expect([...left.label]).toEqual([0, 1]);
  });
  it('mit Steg bleibt er', () => { const whole = stage(...pair(0), ...pair(4), ...bridge); expect(withoutSplinters(mesh, whole, whole)).toBe(whole); });
  it('was der Körper berührt, bleibt auch ohne gemeinsame Punkte', () => {
    const touching = stage(...pair(0), ...pair(8)); expect(withoutSplinters(mesh, stage(...pair(0), ...pair(8), 1, 8, 11), touching)).toBe(touching); expect(strays(mesh, touching, P)).toEqual([]);
  });
  it('was schon in der Vorlage frei schwebt, bleibt und wird mit seinem Kasten genannt', () => {
    const apart = stage(...pair(0), ...pair(4)); expect(withoutSplinters(mesh, apart, apart)).toBe(apart);
    const [box] = strays(mesh, apart, P); expect(box![0][0]).toBeCloseTo(1.2); expect(box![1][0]).toBeCloseTo(1.3);
  });
});
