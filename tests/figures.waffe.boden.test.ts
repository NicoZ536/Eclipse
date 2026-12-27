/** Was an der Waffe hängt, folgt ihr, wenn sie am Boden angehoben oder gedreht wird */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BoneState, groundWeapon } from '../src/render/figures/anim/biped';
import { restHead } from '../src/render/figures/models/bosses_b_parts';
import { bipedRig, body } from '../src/render/figures/core/rig';

function state() {
  const rig = bipedRig(body({})), w = rig.at('wpnR'); rig.bone('x_kopf', 'wpnR', [w[0], w[1], w[2] + 0.8]); rig.bone('x_glut', 'x_kopf', [w[0], w[1] - 0.2, w[2] + 0.8]);
  const S = new BoneState(rig), at = rig.id('wpnR'), ids = [rig.id('x_kopf'), rig.id('x_glut')];
  S.p[at]!.set(0.3, 0.5, 0.2); S.q[at]!.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.2, -1, 0.3).normalize()); for (const i of ids) S.follow(i);
  /** Lage der Teile, gesehen von der Waffe */ const seen = () => ids.map((i) => S.p[i]!.clone().sub(S.p[at]!).applyQuaternion(S.q[at]!.clone().invert())); return { rig, S, at, seen };
}
const same = (a: THREE.Vector3[], b: THREE.Vector3[]) => a.forEach((v, i) => expect(v.distanceTo(b[i]!)).toBeLessThan(1e-6));

describe('Waffe am Boden', () => {
  it('groundWeapon nimmt Kinder und Enkel der Waffe mit', () => {
    const { S, at, seen } = state(), before = seen(), q = S.q[at]!.clone(); groundWeapon(S, 0.9); expect(S.q[at]!.angleTo(q)).toBeGreaterThan(0.1); same(seen(), before);
  });
  it('restHead ebenso', () => {
    const { rig, S, at, seen } = state(), before = seen(), q = S.q[at]!.clone(); restHead({ S, P: new Float32Array(256), rig } as never, [[0, 0, 0.9]]); expect(S.q[at]!.angleTo(q)).toBeGreaterThan(0.1); same(seen(), before);
  });
});
