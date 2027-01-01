import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { SIGHT_MAX, sightPattern, SIGHT_GLSL, WIND_GLSL } from '../src/render/core/world';
import { Reach } from '../src/render/environment/sightReach';
import { pilesOf, SightCut } from '../src/render/sightCut';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ausdünnung eines Punkts wie im Shader (sightAt, sightKeep), die Zacken mit ihrem größten Ausschlag */
function thins(p: THREE.Vector3, cam: THREE.Camera, A: THREE.Vector4[], B: THREE.Vector4[]): number {
  const v = p.clone().applyMatrix4(cam.matrixWorldInverse), tx = -v.x / v.z, ty = -v.y / v.z, wave = 0.33; let most = 0;
  B.forEach((b, i) => { if (b.w <= 0) return; const a = A[i]!, l = Math.hypot((tx - a.x) * a.z, (ty - a.y) * a.w), s = p.x * b.x + p.z * b.y - b.z + 0.5 * Math.max(0, p.y - 1), x = Math.min(1 - l, s * 4); if (x < -0.5) return; most = Math.max(most, b.w * smooth(-0.04, 0.44, x + wave * smooth(0.75, 0.3, x)) * smooth(0.4, 0.75, p.y + wave * 0.5)); }); return most;
}
/** Ort eines Punkts im Wind, Wort für Wort aus WIND_GLSL */
function blown(p: THREE.Vector3, at: THREE.Vector3, soft: number, t: number, storm: number, motion: number) {
  const ph = at.x * 0.35 + at.z * 0.27, g = (0.5 + 0.5 * Math.sin(t * 0.7 - at.x * 0.17 - at.z * 0.11 + 1.3 * Math.sin(t * 0.23 + at.z * 0.04))) ** 2, { x, y, z } = p;
  return new THREE.Vector3(x + (Math.sin(t * 1.5 + ph + y * 0.4) * (0.45 + 1.25 * g) + 0.5 * g) * soft * storm + Math.sin(t * 5.1 + x * 2 + z) * soft * (0.1 + 0.16 * g) * motion, y, z + (Math.cos(t * 1.2 + ph * 1.3) * (0.45 + 1.25 * g) + 0.3 * g) * soft * storm + Math.cos(t * 4.3 + z * 2.3 - x) * soft * (0.1 + 0.16 * g) * motion);
}

describe('Wahl der Dinge, die sich in einem Sichtfenster ausdünnen', () => {
  it('übersieht keines und lässt die meisten weg, die nichts ausblenden', () => {
    const rng = new Rng(11), cam = new THREE.PerspectiveCamera(35, 2.17, 1, 160), g = new THREE.CylinderGeometry(0.9, 0.5, 6, 9, 12).translate(0, 3, 0); const reach = new Reach(); let open = 0, shut = 0, loose = 0;
    const soft = new Float32Array(g.attributes.position!.count * 4); for (let i = 0; i < soft.length / 4; i++) soft[i * 4 + 1] = Math.max(0, g.attributes.position!.getY(i) - 1) * 0.06; g.setAttribute('aMat', new THREE.BufferAttribute(soft, 4));
    for (let round = 0; round < 260; round++) {
      cam.position.set(rng.range(9, 13), rng.range(15, 20), rng.range(9, 13)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const wins = 1 + (round % 3), A: THREE.Vector4[] = [], B: THREE.Vector4[] = []; for (let i = 0; i < SIGHT_MAX; i++) { const t = rng.range(0, 6.28), x = rng.range(-5, 5), z = rng.range(-5, 5); A.push(new THREE.Vector4(rng.range(-0.3, 0.3), rng.range(-0.15, 0.15), rng.range(9, 14), rng.range(8, 12))); B.push(new THREE.Vector4(Math.sin(t), Math.cos(t), Math.sin(t) * x + Math.cos(t) * z, i < wins ? rng.range(0.2, 1) : 0)); }
      const at = new THREE.Vector3(rng.range(-5, 5), 0, rng.range(-5, 5)), m = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, 6)), new THREE.Vector3(1, 1, 1).multiplyScalar(rng.range(0.8, 1.2)));
      const u = { uWinA: { value: A }, uWinB: { value: B }, uMood: { value: new THREE.Vector4(0, 0, 0, rng.range(0.6, 1.6)) }, uTime: { value: rng.range(0, 500) }, uMotion: { value: 1 } }, cut = new SightCut(u as never), shape = { geo: g, matrix: m }, touches = (was = false) => cut.touches(g, m, cam, was, reach.aim(u as never, cam, shape, false));
      // Punkte auf allen Dreiecken: Wird irgendwo sichtbar ausgedünnt? Unter 0,06 sind alle Striche noch zu
      const ix = g.index!, P = [0, 1, 2].map(() => new THREE.Vector3()); let most = 0; for (let i = 0; i < ix.count; i += 3) { P.forEach((q, k) => { const v = ix.getX(i + k); q.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, v).applyMatrix4(m); q.copy(blown(q, at, soft[v * 4 + 1]!, u.uTime.value, u.uMood.value.w, 1)); }); for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3 - a; b++) most = Math.max(most, thins(new THREE.Vector3().addScaledVector(P[0]!, a / 3).addScaledVector(P[1]!, b / 3).addScaledVector(P[2]!, 1 - (a + b) / 3), cam, A, B)); }
      const says = touches(); if (most > 0.06) { expect(says, `Runde ${round}, Ausdünnung ${most}`).toBe(true); open++; } else if (!says) shut++; else loose++; if (says) expect(touches(true)).toBe(true);
    }
    expect(open).toBeGreaterThan(40); expect(shut).toBeGreaterThan(40); expect(loose).toBeLessThan(shut);
  });
  it('die Vorprüfung mit Quadern nimmt nie etwas aus, das ein Dreieck für sich erreicht', () => {
    const rng = new Rng(29), cam = new THREE.PerspectiveCamera(35, 2.17, 1, 160), P: number[] = [], M: number[] = []; // loses Laub: je Blatt zwei Dreiecke mit eigenen Ecken
    for (let i = 0; i < 900; i++) { const t = rng.range(0, 6.28), y = rng.range(1, 7), r = rng.range(0, 2.2), c = new THREE.Vector3(Math.sin(t) * r, y, Math.cos(t) * r), a = new THREE.Vector3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).setLength(0.25), b = new THREE.Vector3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).setLength(0.2), soft = rng.range(0, 0.06 * y); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) { P.push(...c.clone().addScaledVector(a, u).addScaledVector(b, v).toArray()); M.push(0, Math.round(Math.min(1, soft) * 255), 0, 0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(M), 4, true)); g.setIndex(P.slice(0, P.length / 3).map((_, i) => i)); const piles = pilesOf(g), reach = new Reach(), seen = { ja: 0, nein: 0 };
    for (let round = 0; round < 60; round++) {
      cam.position.set(rng.range(9, 13), rng.range(15, 20), rng.range(9, 13)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); const wins = 1 + (round % 3), win = new Float64Array(wins * 8);
      for (let k = 0; k < wins; k++) { const t = rng.range(0, 6.28), x = rng.range(9, 14), y = rng.range(8, 12); win.set([rng.range(-0.3, 0.3), rng.range(-0.15, 0.15), x, y, Math.max(x, y), Math.sin(t), Math.cos(t), rng.range(-4, 4)], k * 8); }
      const m = new THREE.Matrix4().compose(new THREE.Vector3(rng.range(-5, 5), 0, rng.range(-5, 5)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, 6)), new THREE.Vector3(1, 1, 1).multiplyScalar(rng.range(0.7, 1.6))), scale = m.getMaxScaleOnAxis(), rim = round % 2 ? 0.31 : 0.41;
      reach.aim({ uMood: { value: new THREE.Vector4(0, 0, 0, rng.range(0.3, 2)) }, uTime: { value: rng.range(0, 500) }, uMotion: { value: round % 4 ? 1 : 0 } } as never, cam, { geo: g, matrix: m }, false);
      const plain = reach as unknown as { hit(index: Uint32Array, from: number, to: number, loose: number, rim: number, win: Float64Array, wins: number): boolean };
      for (let i = 0; i < piles.n; i++) { let any = false; for (let f = i * 36; f < Math.min(piles.index.length, i * 36 + 36) && !any; f += 3) any = plain.hit(piles.index, f, f + 3, 0.16 * Math.max(1, scale), rim, win, wins); expect(reach.test(piles, i, rim, win, wins), `Runde ${round}, Häufchen ${i}`).toBe(any); seen[any ? 'ja' : 'nein']++; }
    } expect(seen.ja).toBeGreaterThan(500); expect(seen.nein).toBeGreaterThan(500);
  });
  it('rechnet mit denselben Zahlen wie die Shader', () => {
    expect(SIGHT_GLSL).toContain('e=min(1.-sqrt(l),s*4.),k=smoothstep(-.04,.44,e)*b.w'); expect(sightPattern(true)).toContain("smoothstep(.4,.75,p.y+n*.5)"); expect(sightPattern(true)).toContain('sightInk(c*.5,m)');
    for (const part of ['wA.x*.35+wA.z*.27', 'uTime*.7-wA.x*.17-wA.z*.11+1.3*sin(uTime*.23+wA.z*.04)', 'sin(uTime*1.5+ph+wP.y*.4),cos(uTime*1.2+ph*1.3))*(.45+1.25*g)+vec2(.5,.3)*g', 'sin(uTime*5.1+wP.x*2.+wP.z),cos(uTime*4.3+wP.z*2.3-wP.x))*aMat.y*(.1+.16*g)*uMotion']) expect(WIND_GLSL).toContain(part);
  });
});
