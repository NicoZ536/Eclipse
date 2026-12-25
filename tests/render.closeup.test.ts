/** Nahaufnahme bei den Katern: Die Kamera bleibt auf jedem Bildformat dicht davor, sonst gerieten hochkant Dinge des Hofs dazwischen. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { GameSession } from '../src/contracts/app';
import { CameraRig } from '../src/render/camera';
import { CAT_SPOTS, catSeat } from '../src/sim/world/cats';
import { run, world } from './helpers';

const home = () => { const { w } = world({ region: 'hub', empty: false }); w.step(); run(w, 8); return w; };
const pet = (w: ReturnType<typeof home>, width: number, height: number) => {
  const p = w.players[0]!, i = w.state.interactables.find((q) => q.data.cat === 'kuschel')!, rig = new CameraRig(); p.x = p.px = i.x + 0.5; p.z = p.pz = i.z + 0.9; i.data = { ...i.data, pat: [p.id] }; rig.resize(width, height);
  const s = { localId: p.id, alpha: 1, map: w.map, state: w.state } as unknown as GameSession; rig.snap(p.x, p.z); rig.update(s, 1 / 60); const before = rig.cam.fov; for (let n = 0; n < 240; n++) rig.update(s, 1 / 60);
  return { rig, i, s, before };
};

describe('Kamera beim Streicheln', () => {
  it.each([[393, 852], [852, 393], [768, 1024], [1280, 720], [360, 640]])('steht bei %s×%s dicht vor den Katern, und alle passen ins Bild', (width, height) => {
    const { rig, i, s, before } = pet(home(), width, height), at = rig.cam.position; expect(before).toBeCloseTo(35, 1); expect(Math.hypot(at.x - i.x, at.z - i.z)).toBeLessThan(3.6); rig.cam.updateMatrixWorld();
    for (const side of [-1.1, 1.1]) expect(Math.abs(new THREE.Vector3(i.x + side * Math.SQRT1_2, 0.7, i.z - side * Math.SQRT1_2).project(rig.cam).x)).toBeLessThan(1);
    i.data = { ...i.data, pat: [] }; for (let n = 0; n < 240; n++) rig.update(s, 1 / 60); expect(rig.cam.fov, 'danach wieder der gewohnte Blick').toBeCloseTo(35, 3);
  });
  it('an ihren Plätzen steht nichts zwischen Kamera und Katern', () => {
    const w = home(), seats = CAT_SPOTS.flatMap((_, n) => (['kuschel', 'gizmo'] as const).map((id) => catSeat(w, n, id))); for (const q of w.state.interactables) if (q.data.cat) seats.push({ x: q.x, z: q.z });
    for (const at of seats) for (const q of w.map.props) { const x = (q.x - at.x) * Math.SQRT1_2, z = (q.z - at.z) * Math.SQRT1_2, to = x + z, off = Math.abs(x - z); expect(to > 0.6 && to < 3.6 && off < 1.6, `${q.kind} ${to.toFixed(1)} m davor`).toBe(false); }
  });
});
