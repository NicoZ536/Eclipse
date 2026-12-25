/** Beim Streicheln fährt die Kamera zu Kuschel und Gizmo hinunter und danach wieder hinauf. */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { GameSession } from '../src/contracts/app';
import type { Actor } from '../src/contracts/sim';
import { CameraRig } from '../src/render/camera';
import { clearOf, closeUp } from '../src/render/closeup';
import { run, world } from './helpers';
import type { World } from '../src/sim/World';

const cat = (w: World, id: string) => w.state.interactables.find((i) => i.data.cat === id)!;
function scene(w: number, h: number) {
  const { w: sim, p } = world({ region: 'hub' }); run(sim, 0.1); const k = cat(sim, 'kuschel'), rig = new CameraRig(), s = { state: sim.state, map: sim.map, localId: p.id, alpha: 1 } as unknown as GameSession; p.x = p.px = k.x - 0.6; p.z = p.pz = k.z + 0.35; p.vx = p.vz = 0;
  rig.resize(w, h); rig.snap(p.x, p.z); return { rig, p, k, g: cat(sim, 'gizmo'), go: (sec: number) => { for (let i = 0; i < sec * 60; i++) rig.update(s, 1 / 60); } };
}
afterEach(() => { closeUp.k = 0; });
const tilt = (rig: CameraRig) => { const v = new THREE.Vector3(); rig.cam.getWorldDirection(v); return (Math.asin(-v.y) * 180) / Math.PI; };

describe('Nahaufnahme', () => {
  it.each([[1280, 720], [852, 393], [393, 760]])('senkt sich bei %i x %i zwischen die Augenhöhe von Held und Kater und zeigt alle drei', (w, h) => {
    const { rig, p, k, g, go } = scene(w, h); go(2); const top = rig.cam.position.y, before = tilt(rig); expect(before).toBeGreaterThan(50); k.data = { ...k.data, pat: [p.id] }; let last = top, jump = 0; for (let i = 0; i < 120; i++) { go(1 / 60); jump = Math.max(jump, Math.abs(rig.cam.position.y - last)); last = rig.cam.position.y; }
    expect(jump).toBeLessThan(0.6); expect(rig.cam.position.y).toBeGreaterThan(0.5); expect(rig.cam.position.y).toBeLessThan(1.7); expect(tilt(rig)).toBeLessThan(12); expect(closeUp.k).toBeCloseTo(1);
    for (const [who, y, x, z] of [['Held', 1.1, p.x, p.z], ['Kuschel', 0.4, k.x, k.z], ['Gizmo', 0.4, g.x, g.z]] as const) { const v = new THREE.Vector3(x, y, z).project(rig.cam); expect(Math.abs(v.x), who).toBeLessThan(0.86); expect(Math.abs(v.y), who).toBeLessThan(0.8); }
    k.data = { ...k.data, pat: [] }; go(3); expect(tilt(rig)).toBeCloseTo(before, 1); expect(closeUp.k).toBe(0);
  });
  it('blendet nur aus, wer zwischen Kamera und Katern steht', () => {
    const { rig, p, k, go } = scene(1280, 720); k.data = { ...k.data, pat: [p.id] }; go(2); const at = (x: number, z: number, id = 99, team = 'heroes') => clearOf({ id, team, x: k.x + x, z: k.z + z } as Actor);
    expect(at(1.5, 1.5)).toBe(0); expect(at(-2, -2)).toBe(1); expect(at(5, -5)).toBe(1); expect(clearOf(p)).toBe(1); expect(at(0, 0, -1)).toBe(1); k.data = { ...k.data, pat: [] }; go(2); expect(at(1.5, 1.5)).toBe(1);
  });
});
