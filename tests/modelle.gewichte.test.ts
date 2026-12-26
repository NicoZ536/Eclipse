/** Bindung an das vorhandene Skelett: Nähe im Netz statt Luftlinie, Haltungen, Kleinteile (tools/modelle/gewichte.ts, haltung.ts) */
import { describe, expect, it } from 'vitest';
import { ARM_OUT, bipedRig, body } from '../src/render/figures/core/rig';
import { bind, looseParts, type Bone } from '../tools/modelle/gewichte';
import { poseOf, toRest } from '../tools/modelle/haltung';
import { readGlb } from '../tools/modelle/glb';
import { weld } from '../tools/modelle/netz';
import type { Vec3 } from '../tools/modelle/angaben';
import { tubes } from './modelle.kit';

const rig = bipedRig(body({})), at = (n: string) => rig.at(n) as Vec3;
const bone = (name: string, r: number): Bone => ({ id: rig.id(name), name, a: at(name), b: rig.tail(rig.id(name)) as Vec3, r });
const mesh = async (list: Parameters<typeof tubes>[0]) => weld((await readGlb(tubes(list))).position, 1e-5);
const main = (w: { index: Uint8Array; weight: Float32Array }, v: number) => { let b = 0; for (let k = 1; k < 4; k++) if (w.weight[v * 4 + k]! > w.weight[v * 4 + b]!) b = k; return rig.names[w.index[v * 4 + b]!]!; };
const BONES = [bone('hips', 0.13), bone('chest', 0.13), bone('armL', 0.05), bone('foreL', 0.045), bone('handL', 0.045)];

describe('Gewichte', () => {
  it('ein Arm dicht am Rumpf hängt am Arm, der Rumpf am Rumpf; die Summe ist 1', async () => {
    const [x, y] = at('armL'), m = await mesh([{ a: [0, 0.9, 0], b: [0, 1.5, 0], r: 0.14, swatch: 0 }, { a: [x, y, 0], b: [at('handL')[0], at('handL')[1], 0], r: 0.045, swatch: 1 }]), w = bind(m, rig, BONES, () => null);
    for (let v = 0; v < m.P.length / 3; v++) {
      expect([0, 1, 2, 3].reduce((s, k) => s + w.weight[v * 4 + k]!, 0)).toBeCloseTo(1, 4);
      const px = m.P[v * 3]!, py = m.P[v * 3 + 1]!; if (px < 0.1 && py < 1.2) expect(main(w, v)).toMatch(/hips|chest/); if (px > 0.27 && py < 1.2) expect(main(w, v)).toMatch(/fore|hand|arm/);
    }
  });
  it('Bereiche der Angaben schränken die Knochen ein', async () => {
    const m = await mesh([{ a: [0, 0.9, 0], b: [0, 1.5, 0], r: 0.14, swatch: 0 }]), only = rig.id('chest'), w = bind(m, rig, BONES, () => [only]); for (let v = 0; v < m.P.length / 3; v++) expect(main(w, v)).toBe('chest');
  });
  it('die T-Pose landet in der Ruhehaltung des Spiels', async () => {
    const pose = poseOf(rig, { arms: 90 }), P = Float64Array.from(pose.rig.at('handL')); expect(P[1]).toBeCloseTo(at('armL')[1], 4);
    toRest(P, { index: Uint8Array.from([rig.id('foreL'), 0, 0, 0]), weight: Float32Array.from([1, 0, 0, 0]) }, pose.joints); at('handL').forEach((q, k) => expect(P[k]).toBeCloseTo(q, 4));
    expect(poseOf(rig, { arms: (ARM_OUT * 180) / Math.PI }).rig.at('handR')[0]).toBeCloseTo(at('handR')[0], 5);
  });
  it('einzelne Gelenke gleichen andere Längen aus', () => {
    const [x, y, z] = at('foreL'), pose = poseOf(rig, { joints: { handL: [x + 0.3, y, z] } }), P = Float64Array.from([x + 0.3, y, z]);
    toRest(P, { index: Uint8Array.from([rig.id('foreL'), 0, 0, 0]), weight: Float32Array.from([1, 0, 0, 0]) }, pose.joints); at('handL').forEach((q, k) => expect(P[k]).toBeCloseTo(q, 4));
  });
  it('eine Waffe greift nur, wo die bisherige lag', async () => {
    const m = await mesh([{ a: [0, 0, 0], b: [0, 0, 1], r: 0.03, swatch: 0 }, { a: [0.5, 0, 0], b: [0.5, 0, 1], r: 0.03, swatch: 1 }]);
    const old = { position: [0, 0, 0, 0, 0.02, 0, 0, 0, 1], index: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], weight: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], count: 3, faces: [0, 1, 2] }, p = looseParts(m, old, ['handR', 'wpnR']);
    p.forEach((b, v) => expect(b).toBe(m.P[v * 3]! < 0.25 ? 1 : -1));
  });
});
