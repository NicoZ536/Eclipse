import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { shadowOnly } from '../src/render/core/shadowOnly';
import { orderShadows } from '../src/render/core/shadowOrder';
import { CASTERS, warmSteps } from '../src/render/core/warm';
import { finishSteps } from '../src/render/figures/core/tables';

/** Was beim Übersetzen ankommt: je Netz Stoff, Nebel der Szene und Ziel in diesem Augenblick */
function fakeGl() {
  const seen: { o: THREE.Mesh; m: THREE.MeshDepthMaterial; side: number; test: number; fog: unknown; target: unknown }[] = []; let target: unknown = null;
  const gl = { shadowMap: { enabled: true }, getRenderTarget: () => target, setRenderTarget: (t: unknown) => { target = t; }, compile(part: THREE.Object3D, _c: THREE.Camera, scene: THREE.Scene) { part.traverse((o) => { const x = o as THREE.Mesh, m = x.material as THREE.MeshDepthMaterial | undefined; if (m) seen.push({ o: x, m, side: m.side, test: m.alphaTest, fog: scene.fog, target }); }); return new Set(); } };
  return { gl: gl as unknown as THREE.WebGLRenderer, seen, target: () => target };
}
function stage(light = true) { const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = light; scene.add(sun); scene.fog = new THREE.Fog('#000'); return scene; }
const mesh = (m: THREE.Material, cast = true) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(), m); o.castShadow = cast; return o; };

describe('Schattenprogramme vorab bestellen', () => {
  it('bestellt mit dem Tiefenstoff, den der Schattendurchgang wählt, ohne Nebel und nicht für die Leinwand; danach ist alles wie vorher', () => {
    const scene = stage(), { fog } = scene, { gl, seen, target } = fakeGl(), front = mesh(new THREE.MeshLambertMaterial()), both = mesh(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), leaf = mesh(new THREE.MeshLambertMaterial({ alphaToCoverage: true })), none = mesh(new THREE.MeshLambertMaterial(), false), was = front.material; front.add(both); scene.add(front, leaf, none);
    expect(orderShadows(gl, scene, new THREE.Camera())).toBe(true); expect(seen.length).toBe(3); expect(seen.every((x) => x.m.isMeshDepthMaterial && x.fog === null && x.target !== null)).toBe(true);
    expect(seen.map((x) => [x.side, x.test])).toEqual([[THREE.BackSide, 0], [THREE.DoubleSide, 0], [THREE.BackSide, 0.5]]); expect(scene.fog).toBe(fog); expect(target()).toBe(null); expect(front.material).toBe(was); expect(front.children).toEqual([both]);
  });
  it('nimmt eigene Tiefenstoffe samt ihrem Umbau, ohne sie selbst anzufassen, und merkt sich je Fassung einen Stellvertreter', () => {
    const scene = stage(), { gl, seen } = fakeGl(), own = new THREE.MeshDepthMaterial(), a = mesh(shadowOnly(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))); own.onBeforeCompile = () => {}; own.customProgramCacheKey = () => 'eigen'; a.customDepthMaterial = own; scene.add(a);
    orderShadows(gl, scene, new THREE.Camera()); orderShadows(gl, scene, new THREE.Camera()); expect(seen.length).toBe(2); expect(seen[0]!.m).toBe(seen[1]!.m); expect(seen[0]!.m).not.toBe(own); expect(seen[0]!.m.customProgramCacheKey()).toBe('eigen'); expect(seen[0]!.m.onBeforeCompile).toBe(own.onBeforeCompile); expect(own.side).toBe(THREE.FrontSide);
  });
  it('tut nichts, wo kein Schatten fällt', () => {
    const { gl, seen } = fakeGl(), dark = stage(false), lit = stage(), hidden = mesh(new THREE.MeshBasicMaterial({ visible: false })); dark.add(mesh(new THREE.MeshBasicMaterial())); lit.add(hidden);
    expect(orderShadows(gl, dark, new THREE.Camera())).toBe(false); expect(orderShadows(gl, lit, new THREE.Camera())).toBe(false); (gl.shadowMap as { enabled: boolean }).enabled = false; lit.add(mesh(new THREE.MeshBasicMaterial())); expect(orderShadows(gl, lit, new THREE.Camera())).toBe(false); expect(seen).toEqual([]);
  });
  it('die Probewerfer zählen nur im Schattendurchgang: im Hauptbild belegten sie Programme und Zeichenzustände', () => { for (const m of CASTERS) { expect((m.material as THREE.Material).visible).toBe(false); expect(m.castShadow).toBe(true); } });
});

describe('Vorwärmen, während etwas zu sehen ist', () => {
  /** zählt je Zeichnen die Netze, die an der Reihe sind */
  function run(seen: () => boolean) {
    const scene = new THREE.Scene(), all = Array.from({ length: 12 }, (_, i) => mesh(new THREE.MeshBasicMaterial({ alphaTest: (i + 1) / 20 }), false)); scene.add(...all); const sizes: number[] = []; let fences = 0;
    const ctx = { fenceSync: () => { fences++; return {}; }, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, isContextLost: () => false, deleteSync() {} };
    const gl = { info: { programs: [] }, shadowMap: {}, getContext: () => ctx, getRenderTarget: () => null, setRenderTarget() {}, render: () => { sizes.push(all.filter((o) => o.layers.mask & 1).length); } } as unknown as THREE.WebGLRenderer;
    finishSteps(warmSteps(gl, scene, new THREE.Camera(), null, { samples: true, first: 4, seen })); return { sizes, fences };
  }
  it('kommt ein Vertreter nach dem anderen, jeder bestätigt; sonst wachsen die Portionen wie bisher', () => {
    const slow = run(() => true), fast = run(() => false); expect(slow.sizes).toEqual(Array(12).fill(1)); expect(slow.fences).toBe(11); expect(fast.sizes[0]).toBe(4); expect(fast.sizes.length).toBeLessThan(4); expect(fast.fences).toBe(0);
  });
  it('sobald nichts mehr zu sehen ist, geht es wieder in Portionen weiter', () => { let n = 0; const r = run(() => ++n <= 3); expect(r.sizes.slice(0, 3)).toEqual([1, 1, 1]); expect(r.sizes.length).toBeLessThan(8); });
});

describe('Gebackene Böden', () => {
  const src = readFileSync(new URL('../src/render/core/textures.ts', import.meta.url), 'utf8'), from = src.indexOf('const GROUND_GLSL'), glsl = src.slice(from, src.indexOf('`;', from));
  it('setzen die Höhe nur an einer Stelle ein und trennen Grundspiel und Etappen: Jede weitere Stelle verlängerte das Übersetzen um den ganzen Text', () => {
    expect(glsl.match(/\bH\(/g)!.length).toBe(2); expect(glsl).toContain('i<3*uOne'); const base = glsl.slice(glsl.indexOf('#ifndef SPAET'), glsl.lastIndexOf('#else')); expect(base).toContain('uLayer<10.5'); expect(base).not.toContain('uLayer>14.5'); expect(src).toContain('uOne: { value: 1 }');
  });
});
