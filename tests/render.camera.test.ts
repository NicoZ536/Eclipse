import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { GameSession } from '../src/contracts/app';
import { CameraRig } from '../src/render/camera';
import { world } from './helpers';

const session = (w: ReturnType<typeof world>['w'], id: number) => ({ role: 'solo', state: w.state, map: w.map, localId: id, alpha: 1, update() {}, drain: () => [], command() {}, dispose() {} }) as GameSession;
const settle = (r: CameraRig, s: GameSession, sec = 8) => { for (let i = 0; i < sec * 60; i++) r.update(s, 1 / 60); };
const ndc = (r: CameraRig, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).project(r.cam);

describe('Kamera', () => {
  it('zeigt große Bosse samt Kopf unter der Bossleiste und behält den Helden im Bild', () => {
    for (const [dx, dz] of [[-10, -10], [-11, -6], [-6, -11], [-3, -3]] as const) {
      const { w, p } = world({ region: 'valtheris', empty: true }), boss = w.spawnEnemy('fallen_guardian', p.x + dx, p.z + dz, { level: 5, roomId: -1 }); boss.px = boss.x = p.x + dx; boss.pz = boss.z = p.z + dz; p.px = p.x; p.pz = p.z; w.state.run.bossId = boss.id;
      const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); settle(r, session(w, p.id)); const head = ndc(r, boss.x, boss.scale * 2.3, boss.z), me = ndc(r, p.x, 0, p.z);
      const info = `${dx},${dz}: Kopf ${head.y.toFixed(2)} Held ${me.x.toFixed(2)}/${me.y.toFixed(2)} Regler ${(r as unknown as { lift: number }).lift.toFixed(2)}`; expect(head.y, info).toBeLessThan(0.76); expect(me.y).toBeGreaterThan(-0.85); expect(Math.abs(me.x)).toBeLessThan(0.9);
    }
  });
  it('folgt nach dem Tod dem lebenden Partner', () => {
    const { w, p } = world({ empty: true }), q = w.addPlayer(p.setup!); q.x = q.px = p.x + 12; q.z = q.pz = p.z; p.dead = true; p.px = p.x; p.pz = p.z; const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); settle(r, session(w, p.id), 5); expect(Math.hypot(r.focus.x - q.x, r.focus.z - q.z)).toBeLessThan(1);
  });
  it('rückt zum Schwerpunkt der Gefährten, nie weiter hinaus als zu zweit und ohne Sprung am Rand', () => {
    const view = (at: [number, number][]) => { const { w, p } = world({ empty: true }); p.px = p.x; p.pz = p.z; for (const [x, z] of at) { const q = w.addPlayer(p.setup!); q.x = q.px = p.x + x; q.z = q.pz = p.z + z; } const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); settle(r, session(w, p.id)); return { x: r.focus.x - p.x, z: r.focus.z - p.z, high: r.cam.position.y }; };
    const alone = view([]), one = view([[10, 0]]), both = view([[10, 0], [-10, 0]]), same = view([[10, 0], [10, 0], [10, 0]]), far = view([[10, 0], [60, 0], [0, 70]]), wide = view([[16, 0], [16, 1], [16, -1]]), pair = view([[16, 0]]);
    expect(one.x - alone.x).toBeGreaterThan(3); expect(both.x).toBeCloseTo(alone.x, 1); expect(same.x).toBeCloseTo(one.x, 1); expect(same.high).toBeCloseTo(one.high, 1); expect(far.x).toBeCloseTo(one.x, 1); expect(wide.high).toBeLessThanOrEqual(pair.high + 0.1);
    let last = view([[10, 0], [0, 14]]); for (let d = 14.5; d < 30; d += 0.5) { const v = view([[10, 0], [0, d]]); expect(Math.hypot(v.x - last.x, v.z - last.z), `${d}`).toBeLessThan(1.2); last = v; }
  }, 60_000);
  it('übersteht ungültige Koordinaten', () => { const { w, p } = world({ empty: true }), s = session(w, p.id), r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); const x = p.x; p.x = p.px = NaN; r.update(s, 1 / 60); p.x = p.px = x; settle(r, s, 3); expect(Math.abs(r.focus.x - x)).toBeLessThan(1); });
});
