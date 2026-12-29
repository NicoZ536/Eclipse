import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { GameSession } from '../src/contracts/app';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { CameraRig } from '../src/render/camera';
import { crownOf } from '../src/render/crowns';
import { world } from './helpers';

const session = (w: ReturnType<typeof world>['w'], id: number) => ({ role: 'solo', state: w.state, map: w.map, localId: id, alpha: 1, update() {}, drain: () => [], command() {}, dispose() {} }) as GameSession;
const settle = (r: CameraRig, s: GameSession, sec = 8) => { for (let i = 0; i < sec * 60; i++) r.update(s, 1 / 60); };
/** Abstand der Körpermitte von der Bildmitte (Anteil der halben Bildhöhe) */
const off = (r: CameraRig, p: Actor, al = 1) => { const v = new THREE.Vector3(p.px + (p.x - p.px) * al, 0.7, p.pz + (p.z - p.pz) * al).project(r.cam); return Math.hypot(v.x * r.cam.aspect, v.y); };
const ndc = (r: CameraRig, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).project(r.cam);

describe('Kamera', () => {
  it('zeigt große Bosse samt Kopf unter der Bossleiste, der Held bleibt dabei in der Mitte', () => {
    for (const [dx, dz] of [[-4, -4], [-7, -3], [-3, -7], [3, 3], [5, 5], [6, -6], [-6, 6]] as const) {
      const { w, p } = world({ region: 'valtheris', empty: true }), boss = w.spawnEnemy('fallen_guardian', p.x + dx, p.z + dz, { level: 5, roomId: -1 }); boss.px = boss.x = p.x + dx; boss.pz = boss.z = p.z + dz; p.px = p.x; p.pz = p.z; w.state.run.bossId = boss.id;
      const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); settle(r, session(w, p.id)); const head = ndc(r, boss.x, crownOf(boss), boss.z), foot = ndc(r, boss.x, 0, boss.z), info = `${dx},${dz}: Kopf ${head.y.toFixed(2)} Fuß ${foot.y.toFixed(2)}`;
      expect(head.y, info).toBeLessThan(0.76); expect(foot.y, info).toBeGreaterThan(-0.95); expect(Math.abs(head.x), info).toBeLessThan(0.9); expect(off(r, p), info).toBeLessThan(0.01);
    }
  });
  it.each([...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS])('zeigt %s im Kampf ganz: Kopf unter der Bossleiste, Füße im Bild', (id) => {
    for (const [dx, dz] of [[-4, -4], [-6, 0], [0, -6], [4, 4]] as const) {
      const { w, p } = world({ region: 'valtheris', empty: true }), boss = w.spawnEnemy(id, p.x + dx, p.z + dz, { level: 5, roomId: -1 }); boss.px = boss.x = p.x + dx; boss.pz = boss.z = p.z + dz; p.px = p.x; p.pz = p.z; boss.hp = boss.stats.maxHp * 0.9;
      if ((BOSS_IDS as readonly string[]).includes(id)) w.state.run.bossId = boss.id; /* Türwärter und Zwischengegner stehen dort nicht */ const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); const g = session(w, p.id); for (let i = 0; i < 100; i++) r.update(g, 1 / 25);
      const head = ndc(r, boss.x, crownOf(boss), boss.z), foot = ndc(r, boss.x, 0, boss.z), info = `${dx},${dz}: Kopf ${head.y.toFixed(2)} Fuß ${foot.y.toFixed(2)}`; expect(head.y, info).toBeLessThan(0.76); expect(foot.y, info).toBeGreaterThan(-0.95);
    }
  });
  it('folgt nach dem Tod dem lebenden Partner', () => {
    const { w, p } = world({ empty: true }), q = w.addPlayer(p.setup!); q.x = q.px = p.x + 12; q.z = q.pz = p.z; p.dead = true; p.px = p.x; p.pz = p.z; const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); settle(r, session(w, p.id), 5); expect(Math.hypot(r.focus.x - q.x, r.focus.z - q.z)).toBeLessThan(1);
  });
  it.each([[852, 393], [667, 375], [393, 852], [1280, 720]] as const)('niemand zieht: Gefährten, Boss und Begleiter lassen den eigenen Helden genau in der Bildmitte (%ix%i)', (W, H) => {
    for (const boss of [0, 4, 14]) for (const d of [3, 10, 18, 60]) for (let k = 0; k < 4; k++) {
      const { w, p } = world({ empty: true, region: 'valtheris' }), an = (k / 4) * Math.PI * 2 + 0.4; p.px = p.x; p.pz = p.z; for (const o of [-0.35, 0, 0.35]) { const q = w.addPlayer(p.setup!); q.x = q.px = p.x + Math.sin(an + o) * d; q.z = q.pz = p.z + Math.cos(an + o) * d; }
      const c = w.addCompanion(p.id, 'c_guardian', 1); c.x = c.px = p.x + 5; c.z = c.pz = p.z; if (boss) { const b = w.spawnEnemy('fallen_guardian', p.x, p.z, { level: 5, roomId: -1 }); b.x = b.px = p.x + Math.sin(an) * boss; b.z = b.pz = p.z + Math.cos(an) * boss; w.state.run.bossId = b.id; }
      const r = new CameraRig(); r.resize(W, H); r.snap(p.x, p.z); const s = session(w, p.id); let far = 0; for (let i = 0; i < 50; i++) { r.update(s, 1 / 25); far = Math.max(far, off(r, p)); } expect(far, `${W}x${H} Boss ${boss} Gefährten ${d} m`).toBeLessThan(0.002);
    }
  }, 60_000);
  it('der Begleiter öffnet auch den Ausschnitt nicht', () => { const { w, p } = world({ empty: true }), c = w.addCompanion(p.id, 'c_guardian', 1); p.px = p.x; p.pz = p.z; c.x = c.px = p.x + 12; c.z = c.pz = p.z; const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); const g = session(w, p.id); for (let i = 0; i < 100; i++) r.update(g, 1 / 25); expect(r.cam.position.distanceTo(r.focus)).toBeCloseTo(21, 5); });
  it('öffnet sich für Gefährten nur in Maßen, nie weiter als zu zweit und ohne Sprung am Rand', () => {
    const high = (at: [number, number][]) => { const { w, p } = world({ empty: true }); p.px = p.x; p.pz = p.z; for (const [x, z] of at) { const q = w.addPlayer(p.setup!); q.x = q.px = p.x + x; q.z = q.pz = p.z + z; } const r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); settle(r, session(w, p.id)); return r.cam.position.y; };
    const alone = high([]), near = high([[4, 0], [0, 4]]), pair = high([[8, 8]]), all = high([[8, 8], [8, 8.2], [8.2, 8]]), far = high([[60, 0], [0, 70]]); expect(near).toBeCloseTo(alone, 3); expect(far).toBeCloseTo(alone, 3); expect(pair / alone).toBeGreaterThan(1.2); expect(pair / alone).toBeLessThan(1.37); expect(all).toBeLessThan(pair * 1.05);
    let last = high([[0, 4]]); for (let d = 4.5; d < 30; d += 0.5) { const v = high([[0, d]]); expect(Math.abs(v / last - 1), `${d}`).toBeLessThan(0.09); last = v; }
  }, 60_000);
  it('zeigt alle vier, auch wenn sie in verschiedene Richtungen auseinanderstehen', () => {
    for (const [W, H] of [[852, 393], [667, 375]] as const) for (let k = 0; k < 8; k++) for (const [d1, d2, d3] of [[8, 3, 3], [8.5, 6, 2], [6.5, 6.5, 6.5]] as const) {
      const { w, p } = world({ empty: true }); p.px = p.x; p.pz = p.z; const mates = ([[0, d1], [2.1, d2], [-2.1, d3]] as const).map(([o, d]) => { const an = (k / 8) * Math.PI * 2 + o, q = w.addPlayer(p.setup!); q.x = q.px = p.x + Math.sin(an) * d; q.z = q.pz = p.z + Math.cos(an) * d; return q; });
      const r = new CameraRig(); r.resize(W, H); r.snap(p.x, p.z); const s = session(w, p.id); for (let i = 0; i < 150; i++) r.update(s, 1 / 25); for (const q of mates) { const v = ndc(r, q.x, 0.9, q.z); expect(Math.max(Math.abs(v.x), Math.abs(v.y)), `${W}: ${k * 45}° ${d1}/${d2}/${d3} m`).toBeLessThan(0.97); }
    }
  });
  /** größte Abweichung des Helden von der Bildmitte in Bildpunkten, während `step` ihn je Schritt der Simulation (60 Hz) bewegt; das Bild läuft mit `fps` */
  const drift = (r: CameraRig, s: GameSession, p: Actor, fps: number, sec: number, step: (i: number) => void, H = 393) => {
    let acc = 0, n = 0, top = 0, end = 0, jerk = 0, fx = r.focus.x, fz = r.focus.z, v = -1; for (let i = 0; i < sec * fps; i++) {
      for (acc += 60 / fps; acc >= 1 - 1e-9; acc--) { p.px = p.x; p.pz = p.z; step(n++); } (s as { alpha: number }).alpha = Math.max(0, acc); r.update(s, 1 / fps); end = off(r, p, s.alpha) * (H / 2); top = Math.max(top, end);
      const u = Math.hypot(r.focus.x - fx, r.focus.z - fz) * fps; if (v >= 0) jerk = Math.max(jerk, Math.abs(u - v) * fps); v = u; fx = r.focus.x; fz = r.focus.z;
    } return { top, end, /** größte Beschleunigung des Bilds in m/s² */ jerk };
  };
  it('beim Laufen, Rollen und bei Rückstößen bleibt der Held mittig, bei 30, 60 und 120 Bildern je Sekunde gleich, und das Bild ruckt nicht', () => {
    for (const [what, v, n, sec, most] of [['Lauf', 5.5, 90, 1.5, 6], ['Rolle', 18, 15, 1, 14], ['Rückstoß', 14, 9, 1, 11]] as const) for (const [boss, mates] of [[false, 0], [true, 3]] as const) {
      const got = [30, 60, 120].map((fps) => {
        const { w, p } = world({ region: 'valtheris', empty: true }), ox = p.x, oz = p.z, r = new CameraRig(), s = session(w, p.id); p.px = p.x; p.pz = p.z; r.resize(852, 393); r.snap(p.x, p.z);
        for (let i = 0; i < mates; i++) { const q = w.addPlayer(p.setup!); q.x = q.px = ox + 14; q.z = q.pz = oz + i * 2; } if (boss) { const b = w.spawnEnemy('fallen_guardian', ox, oz, { level: 5, roomId: -1 }); b.x = b.px = ox + 4; b.z = b.pz = oz + 4; w.state.run.bossId = b.id; }
        settle(r, s, 1); return drift(r, s, p, fps, sec, (i) => { const k = i < n ? v / 60 : 0; p.x += k * Math.SQRT1_2; p.z += k * Math.SQRT1_2; });
      });
      for (const g of got) { const info = `${what}${boss ? ' mit Boss und dreien' : ''}: ${got.map((x) => `${x.top.toFixed(1)}/${x.end.toFixed(1)} px, ${x.jerk.toFixed(0)} m/s²`).join(' · ')}`; expect(g.top, info).toBeLessThan(most); expect(g.end, info).toBeLessThan(what === 'Lauf' ? 0.6 : 0.2); expect(g.jerk, info).toBeLessThan(v * 30); expect(Math.abs(g.top - got[1]!.top), info).toBeLessThan(2); }
    }
  }, 60_000);
  it('gleitet nach einem Versetzen kurz nach, statt zu springen', () => {
    const { w, p } = world({ empty: true }), s = session(w, p.id), r = new CameraRig(); p.px = p.x; p.pz = p.z; r.resize(852, 393); r.snap(p.x, p.z); settle(r, s, 1); p.px = p.x += 7; let top = 0; for (let i = 0; i < 30; i++) { const x = r.focus.x; r.update(s, 1 / 60); top = Math.max(top, (r.focus.x - x) * 60); } expect(top).toBeLessThan(40); expect(off(r, p)).toBeLessThan(0.02);
  });
  it('wechselt nach dem eigenen Tod weich zum Gefährten und schneidet nur in die Ferne', () => {
    const { w, p } = world({ empty: true }), s = session(w, p.id), r = new CameraRig(), add = (x: number, z: number) => { const q = w.addPlayer(p.setup!); q.x = q.px = p.x + x; q.z = q.pz = p.z + z; return q; }, near = add(-10, 2); p.px = p.x; p.pz = p.z; r.resize(852, 393); r.snap(p.x, p.z); settle(r, s, 2);
    p.dead = true; let top = 0; for (let i = 0; i < 150; i++) { near.px = near.x; near.x += 5 / 60; const x = r.focus.x, z = r.focus.z; r.update(s, 1 / 60); top = Math.max(top, Math.hypot(r.focus.x - x, r.focus.z - z) * 60); } expect(top, 'Sichtwechsel').toBeLessThan(28); expect(off(r, near), 'folgt dem Gefährten').toBeLessThan(0.02);
    near.dead = true; const far = add(0, 60); r.update(s, 1 / 60); r.update(s, 1 / 60); expect(off(r, far), 'weit entfernt: Schnitt').toBeLessThan(0.02);
  });
  it('pumpt nicht, wenn ein Gefährte davonläuft', () => {
    const { w, p } = world({ empty: true }), s = session(w, p.id), r = new CameraRig(), q = w.addPlayer(p.setup!); p.px = p.x; p.pz = p.z; q.x = q.px = p.x + 5; q.z = q.pz = p.z; r.resize(852, 393); r.snap(p.x, p.z); settle(r, s, 2);
    let turns = 0, dir = 0, h = r.cam.position.y; for (let i = 0; i < 480; i++) { q.px = q.x; q.x += 6 / 60; r.update(s, 1 / 60); const g = r.cam.position.y - h; h = r.cam.position.y; if (Math.abs(g) > 2e-3) { if (dir && Math.sign(g) !== dir) turns++; dir = Math.sign(g); } } expect(turns).toBeLessThanOrEqual(1);
  });
  it('bleibt stehen, wenn sich der Boss versetzt oder durch den Helden hindurchstürmt', () => {
    const { w, p } = world({ region: 'valtheris', empty: true }), b = w.spawnEnemy('fallen_guardian', p.x, p.z, { level: 5, roomId: -1 }), s = session(w, p.id), r = new CameraRig(); p.px = p.x; p.pz = p.z; b.x = b.px = p.x - 6; b.z = b.pz = p.z - 6; w.state.run.bossId = b.id; r.resize(852, 393); r.snap(p.x, p.z); settle(r, s, 3);
    let far = 0, zoom = 0, h = r.cam.position.y; for (let i = 0; i < 180; i++) { if (i === 10) { b.x = b.px = p.x + 7; b.z = b.pz = p.z + 7; } if (i > 90 && i < 150) { b.px = b.x -= 16 / 60; b.pz = b.z -= 16 / 60; } r.update(s, 1 / 60); far = Math.max(far, off(r, p)); zoom = Math.max(zoom, Math.abs(r.cam.position.y / h - 1) * 60); h = r.cam.position.y; } expect(far).toBeLessThan(0.002); expect(zoom, 'Ausschnitt ändert sich höchstens um so viel je Sekunde').toBeLessThan(0.6);
  });
  it('einzelne Schläge rütteln voll, Dauerfeuer von vier Helden nicht ohne Pause', () => {
    const r = new CameraRig(), at = () => (r as unknown as { trauma: number }).trauma; r.snap(0, 0); r.shake(0, 0, 0.5); expect(at()).toBeCloseTo(0.5); for (let i = 0; i < 120; i++) r.update(null, 1 / 60); r.shake(0, 0, 0.5); expect(at()).toBeCloseTo(0.5, 1);
    let sum = 0; for (let i = 0; i < 600; i++) { if (i % 15 === 0) r.shake(0, 0, 0.5); r.update(null, 1 / 60); if (i >= 120) sum += at() / 480; } expect(sum).toBeLessThan(0.3); expect(sum).toBeGreaterThan(0.03);
  });
  it('übersteht ungültige Koordinaten', () => { const { w, p } = world({ empty: true }), s = session(w, p.id), r = new CameraRig(); r.resize(852, 393); r.snap(p.x, p.z); const x = p.x; p.x = p.px = NaN; r.update(s, 1 / 60); p.x = p.px = x; settle(r, s, 3); expect(Math.abs(r.focus.x - x)).toBeLessThan(1); });
});
