/** Teile eines Modells an Spielgelenke setzen (tools/modelle/teile.ts) */
import { describe, expect, it } from 'vitest';
import { bipedRig, body } from '../src/render/figures/core/rig';
import { checkSettings, type Part, type Settings } from '../tools/modelle/angaben';
import type { Weights } from '../tools/modelle/gewichte';
import { bindParts, separate } from '../tools/modelle/teile';

const rig = bipedRig(body({}));
rig.bone('x_innen', 'chest', [0.2, 1, 0]);
rig.bone('x_aussen', 'x_innen', [1.2, 1, 0]);

/** Leib um x = 0 und ein Flügel von x = 1 bis 2, dazwischen eine gemeinsame Ecke bei x = 1 */
const wing = () => ({
  mesh: {
    P: Float64Array.from([0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 0, 0, 2, 1, 0]),
    T: Uint32Array.from([0, 2, 1, 2, 3, 4]),
  },
  painted: { looks: [{ area: 0 }, { area: 1 }], label: Uint16Array.from([0, 1]) } as unknown as Parameters<typeof separate>[3],
});
const part = (more: Partial<Part> = {}): Part => ({ bones: ['x_innen', 'x_aussen'], boxes: [[[1.2, -1, -1], [3, 2, 1]]], at: [1, 0, 0], ...more });
const empty = (n: number): Weights => ({ index: new Uint16Array(n * 4), weight: new Float32Array(n * 4) }) as unknown as Weights;

describe('Teile an Spielgelenken', () => {
  it('löst das Teil an der Naht und setzt seinen Ansatz auf den ersten Knochen', () => {
    const { mesh, painted } = wing(), of = separate(mesh, [part()], rig, painted);
    expect([...of]).toEqual([-1, -1, -1, 0, 0, 0]);
    expect([...mesh.P.slice(0, 9)]).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    expect([...mesh.P.slice(9, 12)].map((v) => +v.toFixed(5))).toEqual([0.2, 1, 0]);
  });

  it('dreht zuerst und streckt danach', () => {
    const { mesh, painted } = wing();
    separate(mesh, [part({ turn: [0, 0, 90], scale: [1, 2, 1] })], rig, painted);
    expect([...mesh.P.slice(12, 15)].map((v) => +v.toFixed(5))).toEqual([0.2, 3, 0]);
  });

  it('lässt Teile ohne Knochen weg', () => {
    const { mesh, painted } = wing(), of = separate(mesh, [part({ bones: [] })], rig, painted);
    expect(of.length).toBe(3);
    expect(mesh.T.length).toBe(3);
    expect([...painted.label]).toEqual([0]);
  });

  it('meldet Teile, die nichts treffen, auch wenn nur der Farbbereich nicht passt', () => {
    const a = wing(), b = wing();
    expect(() => separate(a.mesh, [part({ boxes: [[[5, 5, 5], [6, 6, 6]]] })], rig, a.painted)).toThrow('trifft keine Fläche');
    expect(() => separate(b.mesh, [part({ areas: [1] })], rig, b.painted)).toThrow('trifft keine Fläche');
  });

  it('verteilt das Gewicht am Gelenk weich und immer auf die Summe 1', () => {
    const xs = [0.2, 0.7, 1.2, 1.8], mesh = { P: Float64Array.from(xs.flatMap((x) => [x, 1, 0])), T: new Uint32Array(0) }, w = empty(xs.length);
    bindParts(mesh, w, new Int32Array(xs.length), [part()], rig);
    const share = (v: number, bone: string) => [0, 1, 2, 3].reduce((sum, k) => sum + (w.index[v * 4 + k] === rig.id(bone) ? w.weight[v * 4 + k]! : 0), 0);
    expect(xs.map((_, v) => +share(v, 'x_aussen').toFixed(3))).toEqual([0, 0, 0.5, 1]);
    for (let v = 0; v < xs.length; v++) expect(share(v, 'x_innen') + share(v, 'x_aussen')).toBeCloseTo(1, 5);
  });

  it('verlangt die Angabe, dass das Skelett der GLB nicht gilt', () => {
    const settings = { kind: 'figure', id: 'lamp_moth', parts: [part()] } as Settings;
    expect(() => checkSettings(settings)).toThrow('skeleton.use');
    expect(() => checkSettings({ ...settings, skeleton: { use: false } })).not.toThrow();
  });
});
