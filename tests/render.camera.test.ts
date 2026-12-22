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
    expect(one.x - alone.x).toBeGreaterThan(3); expect(Math.hypot(both.x - alone.x, both.z - alone.z)).toBeLessThan(1.5); expect(same.x).toBeCloseTo(one.x, 1); expect(same.high).toBeCloseTo(one.high, 1); expect(far.x).toBeCloseTo(one.x, 1); expect(wide.high).toBeLessThanOrEqual(pair.high + 0.1);
    let last = view([[10, 0], [0, 14]]); for (let d = 14.5; d < 30; d += 0.5) { const v = view([[10, 0], [0, d]]); expect(Math.hypot(v.x - last.x, v.z - last.z), `${d}`).toBeLessThan(1.2); last = v; }
  }, 60_000);
  /** Tasten, Stick und Leisten im Querformat, gemessen im Spiel mit Fingerbedienung (rechte Hand) */
  const HUD: Record<string, number[][]> = {
    '852x393': [[41, 257, 150, 366], [719, 268, 800, 349], [630, 316, 688, 374], [632, 253, 685, 306], [666, 202, 718, 254], [722, 178, 774, 230], [563, 277, 613, 328], [583, 186, 645, 249], [649, 140, 695, 186], [9, 6, 197, 115], [641, 6, 845, 86], [206, 6, 633, 40]],
    '667x375': [[38, 248, 140, 350], [543, 258, 618, 334], [460, 303, 514, 357], [462, 245, 511, 294], [493, 197, 542, 246], [546, 174, 595, 223], [397, 267, 444, 314], [416, 182, 474, 240], [478, 139, 521, 182], [8, 6, 188, 110], [457, 6, 660, 85], [196, 6, 451, 40]],
  };
  it('hält den eigenen Helden zu viert und mit Boss frei: nie am Rand, nie unter Tasten, Stick oder Leisten', () => {
    for (const size in HUD) for (const boss of [0, 8, 14]) for (const d of [6, 10, 14]) for (let k = 0; k < 8; k++) {
      const [W, H] = size.split('x').map(Number) as [number, number], an = (k / 8) * Math.PI * 2, { w, p } = world({ empty: true, region: 'valtheris' }); p.px = p.x; p.pz = p.z; const mates = [-0.35, 0, 0.35].map((o) => { const q = w.addPlayer(p.setup!); q.x = q.px = p.x + Math.sin(an + o) * d; q.z = q.pz = p.z + Math.cos(an + o) * d; return q; });
      if (boss) { const b = w.spawnEnemy('fallen_guardian', p.x, p.z, { level: 5, roomId: -1 }); b.x = b.px = p.x + Math.sin(an + 0.2) * boss; b.z = b.pz = p.z + Math.cos(an + 0.2) * boss; w.state.run.bossId = b.id; }
      const r = new CameraRig(); r.resize(W, H); r.touch = true; r.snap(p.x, p.z); const s = session(w, p.id); for (let i = 0; i < 150; i++) r.update(s, 1 / 25);
      const foot = ndc(r, p.x, 0, p.z), head = ndc(r, p.x, 1.9, p.z), x = ((foot.x + 1) / 2) * W, y0 = ((1 - head.y) / 2) * H, y1 = ((1 - foot.y) / 2) * H, info = `${size} Boss ${boss} Gefährten ${d} m bei ${k * 45}°: ${Math.round(x)}/${Math.round(y0)}–${Math.round(y1)}`;
      expect(Math.max(Math.abs(foot.x), Math.abs(foot.y), Math.abs(head.y)), info).toBeLessThan(0.75); expect(HUD[size]!.some((q) => x + 10 > q[0]! && x - 10 < q[2]! && y1 > q[1]! && y0 < q[3]!), info).toBe(false);
      if (d <= 10) for (const q of mates) { const v = ndc(r, q.x, 1, q.z); expect(Math.max(Math.abs(v.x), Math.abs(v.y)), info).toBeLessThan(1); }
    }
  }, 120_000);
  it('zeigt alle vier, auch wenn sie in verschiedene Richtungen auseinanderstehen', () => {
    for (const [W, H] of [[852, 393], [667, 375]] as const) for (let k = 0; k < 8; k++) for (const [d1, d2, d3] of [[8, 3, 3], [8.5, 6, 2], [6.5, 6.5, 6.5]] as const) {
      const { w, p } = world({ empty: true }); p.px = p.x; p.pz = p.z; const mates = ([[0, d1], [2.1, d2], [-2.1, d3]] as const).map(([o, d]) => { const an = (k / 8) * Math.PI * 2 + o, q = w.addPlayer(p.setup!); q.x = q.px = p.x + Math.sin(an) * d; q.z = q.pz = p.z + Math.cos(an) * d; return q; });
      const r = new CameraRig(); r.resize(W, H); r.touch = true; r.snap(p.x, p.z); const s = session(w, p.id); for (let i = 0; i < 150; i++) r.update(s, 1 / 25); for (const q of mates) { const v = ndc(r, q.x, 0.9, q.z); expect(Math.max(Math.abs(v.x), Math.abs(v.y)), `${W}: ${k * 45}° ${d1}/${d2}/${d3} m`).toBeLessThan(0.97); }
    }
  });
  it('gleitet, wenn ein Gefährte fällt, dazukommt, davonläuft oder die Sicht nach dem eigenen Tod wechselt', () => {
    const { w, p } = world({ empty: true }), s = session(w, p.id), r = new CameraRig(); p.px = p.x; p.pz = p.z; const add = (x: number, z: number) => { const q = w.addPlayer(p.setup!); q.x = q.px = p.x + x; q.z = q.pz = p.z + z; return q; }, m = add(11, 0), n = add(9, 5); r.resize(852, 393); r.snap(p.x, p.z); settle(r, s, 5);
    /** größtes Tempo des Bildmittelpunkts und Zahl der Richtungswechsel des Abstands über `sec` Sekunden */
    const watch = (sec: number, each?: () => void) => { let top = 0, turns = 0, dir = 0, h = r.cam.position.y; for (let i = 0; i < sec * 60; i++) { each?.(); const x = r.focus.x, z = r.focus.z; r.update(s, 1 / 60); top = Math.max(top, Math.hypot(r.focus.x - x, r.focus.z - z) * 60); const g = r.cam.position.y - h; h = r.cam.position.y; if (Math.abs(g) > 2e-3) { if (dir && Math.sign(g) !== dir) turns++; dir = Math.sign(g); } } return { top, turns }; };
    m.dead = true; expect(watch(3).top, 'fällt').toBeLessThan(9); add(-10, 2); expect(watch(3).top, 'kommt dazu').toBeLessThan(9);
    const run = watch(8, () => { n.px = n.x; n.x += 6 / 60; }); expect(run.top, 'läuft davon').toBeLessThan(7.5); expect(run.turns, 'Abstand pumpt').toBeLessThanOrEqual(1);
    n.dead = true; watch(1); const far = add(0, 60), order = w.state.actors; order.splice(order.indexOf(far), 1); order.unshift(far); p.dead = true; r.update(s, 1 / 60); expect(Math.hypot(r.focus.x - far.x, r.focus.z - far.z), 'weit entfernt: Schnitt').toBeLessThan(1); order.shift(); p.dead = false; watch(3); p.dead = true; const t = watch(4); expect(t.top, 'Sichtwechsel').toBeLessThan(28); expect(Math.hypot(r.focus.x - (p.x - 10), r.focus.z - (p.z + 2))).toBeLessThan(1.5);
  });
  it('schwingt nach eigener Rolle oder nach dem Anhalten nicht weiter zurück als früher, auch wenn Boss und Gefährten ziehen', () => {
    // Grenzen: gemessener Rückschwung der Kamera vor dem Umbau (Rolle 4,5 m, 1 s Lauf), 852×393
    for (const [boss, mates, roll, walk] of [[0, 0, 0.41, 0.69], [1, 0, 0.46, 0.76], [0, 3, 0.51, 0.81], [1, 3, 0.63, 0.94]] as const) {
      const { w, p } = world({ region: 'valtheris', empty: true }), ox = p.x, oz = p.z; for (const o of [-0.5, 0, 0.5].slice(0, mates)) { const q = w.addPlayer(p.setup!); q.x = q.px = ox + Math.sin(o) * 6; q.z = q.pz = oz + Math.cos(o) * 6; }
      if (boss) { const b = w.spawnEnemy('fallen_guardian', ox, oz + 7, { level: 5, roomId: -1 }); b.x = b.px = ox; b.z = b.pz = oz + 7; w.state.run.bossId = b.id; }
      for (const [n, v, max] of [[15, 18, roll], [60, 5.5, walk]] as const) for (let k = 0; k < 16; k++) { const an = (k / 16) * Math.PI * 2, X = Math.sin(an), Z = Math.cos(an), r = new CameraRig(), s = session(w, p.id); p.x = p.px = ox; p.z = p.pz = oz; r.touch = true; r.resize(852, 393); r.snap(ox, oz); settle(r, s, 5);
      let top = -1e9, at = 0; for (let i = 0; i < 240; i++) { p.px = p.x; p.pz = p.z; p.vx = i < n ? X * v : 0; p.vz = i < n ? Z * v : 0; p.x += p.vx / 60; p.z += p.vz / 60; r.update(s, 1 / 60); at = (r.focus.x - ox) * X + (r.focus.z - oz) * Z; top = Math.max(top, at); } expect(top - at, `Boss ${boss}, ${mates} Gefährten, ${n === 15 ? 'Rolle' : 'Lauf'} nach ${k * 22.5}°`).toBeLessThan(max + 0.02); }
    }
  }, 60_000);
  it('geht allein auf schmalen Telefonen nicht weiter hinaus, wenn der Boss seitlich steht', () => {
    // [Abstand, frühere Kamerahöhe]; rechts weicht der Held zum Stick aus, links steht er knapp vor den Tasten und der Boss dafür weiter außen; gespiegelt umgekehrt
    for (const mirrored of [false, true]) for (const [d, high] of [[8, 20.65], [12, 21.62], [16, 26.05]] as const) for (const side of [1, -1]) { const { w, p } = world({ region: 'valtheris', empty: true }), b = w.spawnEnemy('fallen_guardian', p.x, p.z, { level: 5, roomId: -1 }); p.px = p.x; p.pz = p.z; b.x = b.px = p.x + side * d * Math.SQRT1_2; b.z = b.pz = p.z - side * d * Math.SQRT1_2; w.state.run.bossId = b.id;
      const r = new CameraRig(); r.touch = true; r.mirrored = mirrored; r.resize(667, 375); r.snap(p.x, p.z); settle(r, session(w, p.id), 12); const info = `${d} m ${side > 0 ? 'rechts' : 'links'}${mirrored ? ' gespiegelt' : ''}`; expect(r.cam.position.y, info).toBeLessThan(high * (side > 0 === mirrored ? 1.05 : 1.002)); expect(Math.abs(ndc(r, b.x, 2, b.z).x), info).toBeLessThan(0.95); }
  }, 60_000);
  it('reißt nicht herum, wenn sich der Boss versetzt oder durch den Helden hindurchstürmt', () => {
    const { w, p } = world({ region: 'valtheris', empty: true }), b = w.spawnEnemy('fallen_guardian', p.x, p.z, { level: 5, roomId: -1 }), s = session(w, p.id), r = new CameraRig(); p.px = p.x; p.pz = p.z; b.x = b.px = p.x - 8; b.z = b.pz = p.z - 8; w.state.run.bossId = b.id; r.resize(852, 393); r.snap(p.x, p.z); settle(r, s);
    const top = (sec: number, step?: (i: number) => void) => { let v = 0; for (let i = 0; i < sec * 60; i++) { step?.(i); const { x, z } = r.focus; r.update(s, 1 / 60); v = Math.max(v, Math.hypot(r.focus.x - x, r.focus.z - z) * 60); } return v; };
    b.x = b.px = p.x + 7; b.z = b.pz = p.z + 7; expect(top(3), 'versetzt sich, früher 89').toBeLessThan(20); b.x = b.px = p.x - 8; b.z = b.pz = p.z - 8; settle(r, s); expect(top(1.2, (i) => { if (i < 60) { b.px = b.x += 16 / 60; b.pz = b.z += 16 / 60; } }), 'stürmt hindurch, früher 45').toBeLessThan(22);
  });
  it('einzelne Schläge rütteln voll, Dauerfeuer von vier Helden nicht ohne Pause', () => {
    const r = new CameraRig(), at = () => (r as unknown as { trauma: number }).trauma; r.snap(0, 0); r.shake(0, 0, 0.5); expect(at()).toBeCloseTo(0.5); for (let i = 0; i < 120; i++) r.update(null, 1 / 60); r.shake(0, 0, 0.5); expect(at()).toBeCloseTo(0.5, 1);
    let sum = 0; for (let i = 0; i < 600; i++) { if (i % 15 === 0) r.shake(0, 0, 0.5); r.update(null, 1 / 60); if (i >= 120) sum += at() / 480; } expect(sum).toBeLessThan(0.3); expect(sum).toBeGreaterThan(0.03);
  });
  it('übersteht ungültige Koordinaten', () => { const { w, p } = world({ empty: true }), s = session(w, p.id), r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); const x = p.x; p.x = p.px = NaN; r.update(s, 1 / 60); p.x = p.px = x; settle(r, s, 3); expect(Math.abs(r.focus.x - x)).toBeLessThan(1); });
});
