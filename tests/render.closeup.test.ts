/** Beim Streicheln fährt die Kamera zu Kuschel und Gizmo hinunter und danach wieder hinauf. */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { GameSession } from '../src/contracts/app';
import type { Actor } from '../src/contracts/sim';
import { CameraRig } from '../src/render/camera';
import { clearOf, closeUp } from '../src/render/closeup';
import { FACE, SIGN } from '../src/data/keepsake';
import { CAT_SPOTS, catSeat, signSeat } from '../src/sim/world/cats';
import { run, world } from './helpers';
import type { World } from '../src/sim/World';

const cat = (w: World, id: string) => w.state.interactables.find((i) => i.data.cat === id)!;
function scene(w: number, h: number) {
  const { w: sim, p } = world({ region: 'hub' }); run(sim, 0.1); const k = cat(sim, 'kuschel'), rig = new CameraRig(), s = { state: sim.state, map: sim.map, localId: p.id, alpha: 1 } as unknown as GameSession; p.x = p.px = k.x - 0.6; p.z = p.pz = k.z + 0.35; p.vx = p.vz = 0;
  rig.resize(w, h); rig.snap(p.x, p.z); return { rig, p, k, sim, g: cat(sim, 'gizmo'), sign: sim.state.interactables.find((i) => i.kind === 'keepsake')!, go: (sec: number) => { for (let i = 0; i < sec * 60; i++) rig.update(s, 1 / 60); } };
}
afterEach(() => { closeUp.k = closeUp.read = 0; });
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
  it.each([[1280, 720], [852, 393], [393, 760]])('zeigt beim Lesen bei %i x %i die ganze Tafel gerade von vorn; wer davor steht, tritt aus dem Bild', (w, h) => {
    const { rig, p, k, g, go, sign, sim } = scene(w, h); p.x = p.px = sign.x + 0.9; p.z = p.pz = sign.z + 0.9; go(2); const before = tilt(rig); expect(clearOf(p)).toBe(1); sign.data = { ...sign.data, read: [p.id] }; go(3); expect(closeUp.read).toBeCloseTo(1); expect(clearOf(p)).toBe(0); expect(clearOf({ ...p, id: 99, x: sign.x + 3, z: sign.z - 1 } as Actor)).toBe(1);
    const tan = Math.SQRT1_2, wide = [Infinity, -Infinity], high = [Infinity, -Infinity]; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = (sx * FACE.w * SIGN.size) / 2, y = (SIGN.mid + (sy * FACE.h) / 2) * SIGN.size, v = new THREE.Vector3(sign.x + x * tan - y * SIGN.lean * tan, y, sign.z - x * tan - y * SIGN.lean * tan).project(rig.cam); expect(Math.abs(v.x), 'Breite').toBeLessThan(1); expect(Math.abs(v.y), 'Höhe').toBeLessThan(0.97); wide[0] = Math.min(wide[0]!, v.x); wide[1] = Math.max(wide[1]!, v.x); high[0] = Math.min(high[0]!, v.y); high[1] = Math.max(high[1]!, v.y); }
    expect(Math.max(wide[1]! - wide[0]!, high[1]! - high[0]!) / 2, 'groß genug zum Lesen').toBeGreaterThan(0.68); for (const [i, id] of [[k, 'kuschel'], [g, 'gizmo']] as const) { const s = signSeat(sim, id); i.x = s.x; i.z = s.z; } go(3); const see = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).project(rig.cam), low = (SIGN.mid - 0.36) * SIGN.size, dates = see(sign.x, low, sign.z).y;
    for (const [i, tall] of [[k, 0.72], [g, 0.66]] as const) { const v = see(i.x, tall, i.z); expect(v.y, 'verdeckt die Schrift nicht').toBeLessThan(dates); expect(Math.abs(v.x), 'ganz im Bild').toBeLessThan(0.72); } expect(see(sign.x, (SIGN.mid + FACE.h / 2) * SIGN.size, sign.z).y).toBeLessThan(0.98); expect(see(k.x, 0.35, k.z).y, 'mindestens bis zur Brust').toBeGreaterThan(-1);
    sign.data = { ...sign.data, read: [] }; go(3); expect(closeUp.read).toBe(0); expect(Math.abs(tilt(rig) - before)).toBeLessThan(0.5);
  });
});

const home = () => { const { w } = world({ region: 'hub', empty: false }); w.step(); run(w, 8); return w; };
const pet = (w: ReturnType<typeof home>, width: number, height: number) => {
  const p = w.players[0]!, i = w.state.interactables.find((q) => q.data.cat === 'kuschel')!, rig = new CameraRig(); p.x = p.px = i.x + 0.5; p.z = p.pz = i.z + 0.9; i.data = { ...i.data, pat: [p.id] }; rig.resize(width, height);
  const s = { localId: p.id, alpha: 1, map: w.map, state: w.state } as unknown as GameSession; rig.snap(p.x, p.z); rig.update(s, 1 / 60); const before = rig.cam.fov; for (let n = 0; n < 240; n++) rig.update(s, 1 / 60);
  return { rig, i, s, before };
};

/** Hochkant wich die Kamera früher zurück, und der halbe Hof stand davor */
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
