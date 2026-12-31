import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { SIGHT_MAX } from '../src/render/core/world';
import { SightCut, pilesOf } from '../src/render/sightCut';

/** Dieselbe Frage wie im Shader (sightAt in core/world.ts), ohne Abkürzungen gerechnet: Reicht die Kugel in ein offenes Fenster? */
function reaches(cam: THREE.Camera, m: THREE.Matrix4, c: THREE.Vector3, r: number, rim: number, A: THREE.Vector4[], B: THREE.Vector4[]): boolean {
  const w = c.clone().applyMatrix4(m), v = w.clone().applyMatrix4(cam.matrixWorldInverse), d = -v.z; if (d <= r * 1.5) return true; const tx = v.x / d, ty = v.y / d, reach = (r / (d - r)) * (1 + Math.hypot(tx, ty));
  return B.some((b, i) => { const a = A[i]!; return b.w > 0 && Math.hypot((tx - a.x) * a.z, (ty - a.y) * a.w) - reach * Math.max(a.z, a.w) <= 1 + rim && w.x * b.x + w.z * b.y - b.z + 0.5 * Math.max(0, w.y - 1) + 1.5 * r >= -rim / 4; });
}
describe('Ausschnitt der Kontur', () => {
  it('wählt genau die Häufchen, die in ein Fenster reichen', () => {
    const rng = new Rng(5), cam = new THREE.PerspectiveCamera(40, 2, 0.1, 100), g = new THREE.BoxGeometry(2, 6, 2, 6, 14, 6); let seen = 0, away = 0;
    for (let round = 0; round < 60; round++) {
      cam.position.set(rng.range(6, 14), rng.range(10, 18), rng.range(6, 14)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const A: THREE.Vector4[] = [], B: THREE.Vector4[] = [], open = 1 + (round % SIGHT_MAX); for (let i = 0; i < SIGHT_MAX; i++) { const t = rng.range(0, 6.28); A.push(new THREE.Vector4(rng.range(-0.4, 0.4), rng.range(-0.2, 0.2), rng.range(4, 14), rng.range(4, 14))); B.push(new THREE.Vector4(Math.sin(t), Math.cos(t), rng.range(-3, 3), i < open ? 1 : 0)); }
      const m = new THREE.Matrix4().compose(new THREE.Vector3(rng.range(-3, 3), 0, rng.range(-3, 3)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, 6)), new THREE.Vector3(1, 1, 1).multiplyScalar(rng.range(0.7, 1.4)));
      const cut = new SightCut({ uWinA: { value: A }, uWinB: { value: B }, uMood: { value: new THREE.Vector4(0, 0, 0, 1) } } as never), p = pilesOf(g), scale = m.getMaxScaleOnAxis(), want = (rim: number) => Array.from({ length: p.n }, (_, i) => reaches(cam, m, new THREE.Vector3().fromArray(p.balls, i * 4), p.balls[i * 4 + 3]! * scale + 0.3, rim, A, B));
      expect(cut.touches(g, m, cam)).toBe(want(0.31).some(Boolean)); cut.begin(); const got = cut.of(g, m, cam), on = want(0.25), list: number[] = []; on.forEach((yes, i) => { if (yes) list.push(...p.index.subarray(i * 36, Math.min(p.index.length, i * 36 + 36))); });
      expect(got ? [...got.index!.array.slice(0, got.drawRange.count)] : []).toEqual(list); if (list.length) seen++; if (on.includes(false)) away++;
    }
    expect(seen).toBeGreaterThan(10); expect(away).toBeGreaterThan(10);
  });
});
