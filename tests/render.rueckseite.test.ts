/** Flächen in derselben Ebene: Die sichtbare gewinnt in jedem Bild, sonst flackert sie beim Gehen. */
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { BACK_GLSL, type WorldMatOpts, createWorldUniforms, worldMaterial } from '../src/render/core/world';
import { propGeometry, propStages } from '../src/render/props';
import { THEMES } from '../src/render/environment/theme';

const vertex = (o: WorldMatOpts) => { const m = worldMaterial(createWorldUniforms(), { value: 2 }, o), l = THREE.ShaderLib.lambert!, s = { uniforms: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader }; m.onBeforeCompile(s as never, null as never); return s.vertexShader; };

it('beidseitige Stoffe rücken abgewandte Flächen nach hinten, einseitige sparen sich das', () => {
  const both = vertex({ side: THREE.DoubleSide }); expect(both).toContain(BACK_GLSL); expect(both.indexOf('gl_Position=projectionMatrix*mvPosition;')).toBeLessThan(both.indexOf(BACK_GLSL)); expect(vertex({})).not.toContain(BACK_GLSL);
});
it('der Versatz entspricht in jeder Entfernung wenigen Millimetern', () => {
  const by = Number(/\*(\.\d+)\//.exec(BACK_GLSL)![1]), cam = new THREE.PerspectiveCamera(32, 2, 0.5, 400); cam.updateProjectionMatrix(); const P = cam.projectionMatrix.elements, depth = (d: number) => (P[10]! * -d + P[14]!) / d;
  for (const d of [3, 12, 25, 60, 150]) { const moved = depth(d) - (P[14]! * by) / (d * d); expect(moved).toBeGreaterThan(depth(d)); expect((moved - depth(d)) / (depth(d + 0.001) - depth(d))).toBeGreaterThan(3); expect((moved - depth(d)) / (depth(d + 0.001) - depth(d))).toBeLessThan(5); }
});
it('der Stern auf dem Sockel liegt in jeder Detailstufe über der Scheibe', () => {
  for (const v of [0, 1]) { const g = propStages(propGeometry('plinth', v, THEMES.woods)), I = g.index!, P = g.getAttribute('position'), M = g.getAttribute('aMid'), F = g.getAttribute('aFar'), C = g.getAttribute('aCol'), info = g.userData.stages as { from: number[]; count: number[] };
    for (const s of [0, 1, 2]) { const at = (i: number) => [0, 1, 2].map((k) => (s ? (M.getComponent(i, k) + (s > 1 ? F.getComponent(i, k) : 0)) * 0.002 : P.getComponent(i, k))), tri: { V: number[][]; star: boolean }[] = [];
      for (let t = info.from[s]!; t < info.from[s]! + info.count[s]!; t += 3) { const ix = [0, 1, 2].map((k) => I.getX(t + k)), V = ix.map(at), up = (V[1]![2]! - V[0]![2]!) * (V[2]![0]! - V[0]![0]!) - (V[1]![0]! - V[0]![0]!) * (V[2]![2]! - V[0]![2]!); if (up > 1e-3) tri.push({ V, star: C.getX(ix[0]!) < C.getZ(ix[0]!) - 0.05 && V.every((q) => Math.hypot(q[0]!, q[2]!) < 1.2) }); }
      const star = tri.filter((q) => q.star); expect(star.length, `Stufe ${s}`).toBeGreaterThan(6);
      for (const { V } of star) { const x = (V[0]![0]! + V[1]![0]! + V[2]![0]!) / 3, y = (V[0]![1]! + V[1]![1]! + V[2]![1]!) / 3, z = (V[0]![2]! + V[1]![2]! + V[2]![2]!) / 3;
        for (const { V: [a, b, c], star: own } of tri) { if (own) continue; const d = (b![0]! - a![0]!) * (c![2]! - a![2]!) - (c![0]! - a![0]!) * (b![2]! - a![2]!), u = ((x - a![0]!) * (c![2]! - a![2]!) - (c![0]! - a![0]!) * (z - a![2]!)) / d, w = ((b![0]! - a![0]!) * (z - a![2]!) - (x - a![0]!) * (b![2]! - a![2]!)) / d; if (u >= 0 && w >= 0 && u + w <= 1 && Math.hypot(x, z) > 0.28) expect(y - (a![1]! + u * (b![1]! - a![1]!) + w * (c![1]! - a![1]!)), `Stufe ${s}`).toBeGreaterThan(0.01); } } } }
});
