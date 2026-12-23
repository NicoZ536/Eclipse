import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/render/core/lightChunks';
import { CastFrustum, installShadowPass } from '../src/render/core/shadowPass';
import { installShadowOnly, shadowOnly } from '../src/render/core/shadowOnly';

const cam = new THREE.PerspectiveCamera(35, 393 / 760, 1, 160); cam.position.set(9, 19, 9); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
const dir = new THREE.Vector3(Math.cos(0.873), -Math.sin(0.873), 0), lamp = new THREE.OrthographicCamera(-30, 30, 30, -30, 1, 64); lamp.position.copy(dir).multiplyScalar(-38); lamp.up.set(-1, 0, -1); lamp.lookAt(0, 0, 0); lamp.updateMatrixWorld();
const frustum = () => { const f = new CastFrustum(); f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)); return f; };
describe('Schattendurchgang', () => {
  it('verwirft nur Werfer, deren Schatten nirgends im Bild landet', () => {
    const f = frustum(), plain = frustum(); f.aim(cam, dir); const p = new THREE.Vector3(), s = new THREE.Sphere(), hit = new THREE.Vector3(); let cut = 0, kept = 0;
    for (let x = -24; x <= 24; x += 1.5) for (let z = -24; z <= 24; z += 1.5) for (const r of [0.6, 1.4]) {
      s.set(p.set(x, r, z), r); if (!plain.intersectsSphere(s)) continue; if (f.intersectsSphere(s)) { kept++; continue; } cut++;
      // Gegenprobe: Kein Punkt der Kugel und keiner ihres Schattenwegs bis unter den Boden liegt im Bild
      for (let t = 0; t < 12; t += 0.4) for (const [a, b, c] of [[0, 0, 0], [r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]] as const) { hit.set(x + a, r + b, z + c).addScaledVector(dir, t).project(cam); expect(Math.abs(hit.x) < 1 && Math.abs(hit.y) < 1 && Math.abs(hit.z) < 1, `${x},${z}`).toBe(false); }
    }
    expect(cut).toBeGreaterThan(100); expect(kept).toBeGreaterThan(50);
  });
  it('lässt bei flachem Licht alles im Ausschnitt der Lampe gelten', () => { const f = frustum(); f.aim(cam, new THREE.Vector3(1, -0.1, 0).normalize()); expect(f.intersectsSphere(new THREE.Sphere(new THREE.Vector3(20, 1, 0), 1))).toBe(true); });
  it('meldet das Farbbild der Karte ab, einmal je Karte, und lädt Stapellisten vor dem Durchgang hoch', () => {
    const log: string[] = [], ctx = { NONE: 0, drawBuffers: () => log.push('ab') }; let target: unknown = null;
    const gl = { getContext: () => ctx, getRenderTarget: () => target, setRenderTarget: (t: unknown) => { target = t; }, initTexture: () => log.push('hoch'), shadowMap: { enabled: true, type: THREE.PCFShadowMap, render: () => log.push('zeichnen') } } as unknown as THREE.WebGLRenderer;
    installShadowPass(gl); installShadowOnly(gl); /* Reihenfolge wie im Renderer: Der Stapel ist nur im Schattendurchgang sichtbar */ const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), b = new THREE.BatchedMesh(1, 3, 3, shadowOnly(new THREE.MeshBasicMaterial())); b.castShadow = true; scene.add(sun, sun.target, b); scene.updateMatrixWorld();
    const run = () => (gl.shadowMap as unknown as { render(l: THREE.Light[], s: THREE.Scene, c: THREE.Camera): void }).render([sun], scene, cam); run(); expect(log).toEqual(['ab', 'hoch', 'hoch', 'zeichnen']); expect(target).toBe(null);
    const map = sun.shadow.map!; expect(map.texture.format).toBe(THREE.RedFormat); expect(map.depthTexture!.compareFunction).toBe(THREE.LessEqualCompare); log.length = 0; run(); expect(log).not.toContain('ab'); map.dispose(); log.length = 0; run(); expect(log[0]).toBe('ab');
  });
  it('tastet den Schattenrand an denselben Punkten ab wie Three.js', () => {
    const text = THREE.ShaderChunk.shadowmap_pars_fragment, taps = [...text.matchAll(/SHADOW_TAP\( vec2\(([-\d.]+),([-\d.]+)\)/g)].map((m) => [+m[1]!, +m[2]!] as const); expect(taps.length).toBe(5);
    for (const phi of [0, 0.7, 2.9, 5.8]) taps.forEach(([x, y], i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * 2.399963229728653 + phi, c = Math.cos(phi), s = Math.sin(phi); expect(c * x - s * y).toBeCloseTo(Math.cos(a) * r, 6); expect(s * x + c * y).toBeCloseTo(Math.sin(a) * r, 6); });
  });
});
