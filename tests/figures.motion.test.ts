/** Bewegung hat Gewicht: Füße stehen, Übergänge rucken nicht, die Bildrate ändert nichts, und kein Schlag sieht zweimal hintereinander gleich aus. */
import './packs.all';
import './modelle.dateien';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';
import { createFigure, createNpcFigure, figureModel } from '../src/render/figures';
import { bakeMove, fan, stancePose, variants } from '../src/render/figures/anim/clips';
import { C, sampleClip } from '../src/render/figures/anim/pose';
import { quadVariants } from '../src/render/figures/anim/quad';
import type { Side } from '../src/render/figures/anim/reactions';
import { CONTACT, LOAD, THROUGH, strikeU, sustainU } from '../src/render/figures/anim/timing';
import { PEOPLE, SIGNATURE } from '../src/render/figures/anim/people';
import { speech, stirsFor } from '../src/render/figures/anim/stir';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';

const HEROES: [string, string][] = [['guardian', 'sword_shield'], ['shade', 'daggers'], ['arcanist', 'staff'], ['soulcaller', 'soulstaff']], TOES = [B.toeR, B.toeL];
interface Step { t: number; /** Lauf: Richtung und Tempo; null = steht */ run?: [number, number] | null; /** Blick */ face?: number; act?: [string, number, number, number]; roll?: number; hurt?: number }
/** Spielt einen Ablauf in Schritten von 1/`fps` und ruft `each` nach jedem Bild */
function play(id: string, weapon: string | null, steps: Step[], end: number, fps: number, each: (f: any, t: number, dt: number, a: any) => void) {
  const a: any = { ...IDLE_ACTOR, kind: weapon ? 'player' : 'enemy', team: weapon ? 'heroes' : 'foes', defId: id, look: weapon ? { weapon, armorTier: 3, weaponTier: 2, tint: '#5a3fa0' } : null, stats: { maxHp: 100 }, hp: 100, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, f: any = createFigure(a as Actor, qualityFor('medium')), dt = 1 / fps;
  let run: [number, number] | null = null, face = 0, yaw = 0, x = 0, z = 0, vx = 0, vz = 0, i = 0, seq = 1, until = 0; const set = (clip: string, dur = 0) => { a.anim = { clip, t: 0, dur, seq: ++seq }; };
  for (let k = 0; k < fps; k++) f.update(a, dt, null);
  for (let n = 1, t = 0; t < end; n++) {
    t = n * dt; a.anim.t += dt; if (a.action) a.action.t += dt;
    while (i < steps.length && steps[i]!.t < t + 1e-6) { const s = steps[i++]!; if (s.run !== undefined) run = s.run; if (s.run) face = s.run[0]; if (s.face !== undefined) face = s.face;
      if (s.act) { const [clip, w, ac, r] = s.act; a.action = { id: 't', phase: 'windup', t: 0, windup: w, active: ac, recover: r, aim: yaw, aimX: x, aimZ: z + 3, targetId: 0, hit: 0 }; set(clip, w + ac + r); until = t + w + ac + r; }
      if (s.roll !== undefined) { a.action = { id: 'dodge', phase: 'active', t: 0, windup: 0, active: 0.3, recover: 0.12, aim: s.roll, aimX: 0, aimZ: 0, targetId: 0, hit: 0 }; yaw = face = s.roll; set('dodge', 0.42); until = t + 0.42; } if (s.hurt !== undefined) { a.hp -= 12; f.jolt(s.hurt, 1); } }
    if (a.action && t >= until) a.action = null; const roll = a.action?.id === 'dodge', go = roll ? 9 : run && !a.action ? run[1] : 0, dir = roll ? a.action.aim : run ? run[0] : 0, m = roll ? 1 : 1 - Math.exp(-18 * dt); vx += (Math.sin(dir) * go - vx) * m; vz += (Math.cos(dir) * go - vz) * m; x += vx * dt; z += vz * dt;
    if (!a.action) { const d = Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)); yaw += Math.sign(d) * Math.min(Math.abs(d), 12 * dt); const v = Math.hypot(vx, vz), clip = v < 0.4 ? 'idle' : v < 2.2 ? 'walk' : v > 6.6 ? 'sprint' : 'run'; if (a.anim.clip !== clip) set(clip); }
    f.root.position.set(x, 0, z); f.root.rotation.y = yaw; f.update(a, dt, null); each(f, t, dt, a);
  }
  f.dispose(); return f;
}
const v = new THREE.Vector3(), q = new THREE.Quaternion();
/** Größter Weg (cm) eines Ballens, solange er den Boden berührt */
function slide(id: string, weapon: string | null, steps: Step[], end: number, from: number) {
  const at = TOES.map(() => ({ on: false, x: 0, z: 0, d: 0 })); let worst = 0; play(id, weapon, steps, end, 120, (f, t) => TOES.forEach((b, i) => { v.copy(f.S.p[b]); const on = v.y < f.S.rest[b].y + 0.022, s = at[i]!; v.applyMatrix4(f.root.matrixWorld); if (on && s.on) s.d += Math.hypot(v.x - s.x, v.z - s.z); else s.d = 0; if (t > from) worst = Math.max(worst, s.d); s.on = on; s.x = v.x; s.z = v.z; })); return worst * 100;
}
/** Größter Sprung der Winkelgeschwindigkeit eines Gelenks von Bild zu Bild (rad/s) bei 240 Bildern */
function jerk(id: string, weapon: string | null, steps: Step[], end: number) {
  const list = [B.hips, B.spine, B.chest, B.head, B.armL, B.foreL, B.armR, B.foreR, B.legL, B.shinL, B.legR, B.shinR], was = list.map(() => new THREE.Quaternion()), vel = list.map(() => new THREE.Vector3()); let n = 0, worst = 0;
  play(id, weapon, steps, end, 240, (f, _t, dt) => { list.forEach((b, i) => { q.copy(was[i]!).invert().premultiply(f.S.q[b]); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z); v.set(q.x, q.y, q.z).multiplyScalar(s > 1e-9 ? (2 * Math.atan2(s, q.w)) / s / dt : 0); if (n > 2) worst = Math.max(worst, v.distanceTo(vel[i]!)); vel[i]!.copy(v); was[i]!.copy(f.S.q[b]); }); n++; }); return worst;
}
/** Umkehr aus dem Lauf bei 2 s: Tempo, Richtung vorher und nachher, `spin` = dreht sich dabei mit (12 rad/s, ab 1,9 s) */
const REVERSALS: [string, number, number, number, boolean][] = [['Kehrtwende', 5.5, 0, Math.PI, true], ['Kehrtwende im Gehen', 1.6, 0, Math.PI, true], ['rückwärts', 3.4, 0, Math.PI, false], ['aus dem Rückwärtsgang', 3.4, Math.PI, 0, false], ['seitwärts', 3.4, Math.PI / 2, -Math.PI / 2, false], ['quer', 5.5, 0, Math.PI / 2, false]];
/** Größtes Drehtempo in der Welt (rad/s) und größte waagerechte Beschleunigung gegen die Figur (m/s²) von Hüfte und Brust */
function whip(id: string, weapon: string | null, [, speed, from, to, spin]: (typeof REVERSALS)[number], fps: number) {
  const a: any = { ...IDLE_ACTOR, kind: weapon ? 'player' : 'enemy', team: weapon ? 'heroes' : 'foes', defId: id, look: weapon ? { weapon, armorTier: 3, weaponTier: 2, tint: '#5a3fa0' } : null, stats: { maxHp: 100 }, hp: 100, statuses: [], anim: { clip: 'run', t: 0, dur: 0, seq: 1 } }, f: any = createFigure(a as Actor, qualityFor('medium')), dt = 1 / fps, up = new THREE.Vector3(0, 1, 0), yaw = new THREE.Quaternion();
  const bones = f.model.rig.kind === 'quad' ? [0, 2] : [B.hips, B.chest], was = bones.map(() => ({ q: new THREE.Quaternion(), x: 0, z: 0, vx: 0, vz: 0 })); let x = 0, z = 0, turn = 0, push = 0;
  for (let n = 1; n <= 3 * fps; n++) {
    const t = n * dt, d = t <= 2 + 1e-9 ? from : to; x += Math.sin(d) * speed * dt; z += Math.cos(d) * speed * dt; a.anim.t = t; const r = spin ? Math.min(Math.PI, Math.max(0, (t - 1.9) * 12)) : 0; f.root.position.set(x, 0, z); f.root.rotation.y = r; f.update(a, dt, null); yaw.setFromAxisAngle(up, r);
    bones.forEach((b, i) => { const o = was[i]!; q.copy(f.S.q[b]).premultiply(yaw); v.copy(f.S.p[b]).applyQuaternion(yaw); const vx = (v.x - o.x) / dt, vz = (v.z - o.z) / dt; if (t > 1.7) { turn = Math.max(turn, (2 * Math.acos(Math.min(1, Math.abs(q.dot(o.q))))) / dt); push = Math.max(push, Math.hypot(vx - o.vx, vz - o.vz) / dt); } o.q.copy(q); o.x = v.x; o.z = v.z; o.vx = vx; o.vz = vz; });
  }
  f.dispose(); return { turn, push };
}
const CHAIN: Step[] = [{ t: 0.1, act: ['attack1', 0.13, 0.1, 0.22] }, { t: 0.42, act: ['attack2', 0.12, 0.1, 0.22] }, { t: 0.74, act: ['attack3', 0.18, 0.12, 0.3] }];

describe('Bewegung', () => {
  beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0.5); }); afterEach(() => { vi.restoreAllMocks(); });

  it('Füße stehen fest: im Gang, im Lauf und beim Anhalten', () => {
    for (const [id, w] of [...HEROES, ['colossus', null], ['shadow_hunter', null]] as [string, string | null][]) {
      expect(slide(id, w, [{ t: 0, run: [0, 1.6] }], 2, 0.8), `${id} geht`).toBeLessThan(9); expect(slide(id, w, [{ t: 0, run: [0, 5.2] }], 1.6, 0.7), `${id} läuft`).toBeLessThan(9);
      expect(slide(id, w, [{ t: 0, run: [0, 5.2] }, { t: 1, run: null }], 1.9, 0.9), `${id} hält`).toBeLessThan(12);
    }
  });
  it('dreht sich im Stand mit Schritten statt auf Rollen', () => {
    let lifts = 0; const up = [false, false]; play('guardian', 'sword_shield', [{ t: 0.1, face: 2.6 }], 1.4, 120, (f) => { TOES.forEach((b, i) => { const h = f.S.p[b].y > f.S.rest[b].y + 0.03; if (h && !up[i]) lifts++; up[i] = h; }); }); expect(lifts).toBeGreaterThan(1); expect(slide('guardian', 'sword_shield', [{ t: 0.1, face: 2.6 }], 1.4, 0)).toBeLessThan(30); // vorher rutschten die Sohlen einen Meter
  });
  it('Übergänge rucken nicht: Schlagfolge, Schlag aus dem Lauf, Rolle', () => {
    for (const [id, w] of HEROES) {
      expect(jerk(id, w, CHAIN, 1.8), `${id} Folge`).toBeLessThan(170); // vorher bis 730
      expect(jerk(id, w, [{ t: 0, run: [0, 5.2] }, { t: 0.6, act: ['attack1', 0.13, 0.1, 0.22] }, { t: 1.2, roll: 0 }, { t: 1.6, run: null }], 2.2), `${id} Lauf`).toBeLessThan(120); // vorher bis 718
    }
  });
  it('Umkehr aus dem Lauf: Hüfte und Brust verdrehen sich nicht in einem Bild und springen nicht zur Seite', () => {
    // Die Geschwindigkeit geht dabei durch null; vorher kippte die ganze Vorlage in diesem einen Bild (Brust bis 45 rad/s, 1700 m/s²)
    for (const [id, w] of [...HEROES, ['thorn_beast', null]] as [string, string | null][]) for (const form of REVERSALS) for (const fps of [60, 120]) {
      const r = whip(id, w, form, fps), at = `${id} ${form[0]} bei ${fps}`; expect(r.turn, at).toBeLessThan(form[4] ? 20 : 10); expect(r.push, at).toBeLessThan(90);
    }
  });
  it('dieselbe Bewegung bei 60 und 120 Bildern', () => {
    for (const [id, w] of HEROES) {
      const rec = (fps: number) => { const out: number[] = []; let n = 0; play(id, w, [{ t: 0, run: [0, 5.2] }, { t: 0.9, act: ['attack1', 0.2, 0.1, 0.3] }], 1.8, fps, (f) => { if (++n % (fps / 60) === 0) for (let i = 0; i <= B.toeR; i++) out.push(f.S.p[i].x, f.S.p[i].y, f.S.p[i].z); }); return out; };
      const a = rec(60), b = rec(120); let sum = 0; for (let i = 0; i < a.length; i += 3) sum += Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!); expect((sum / (a.length / 3)) * 100, id).toBeLessThan(2);
    }
  });
  it('Knie und Ellbogen bleiben gebeugt, Füße über dem Boden, in jede Richtung', () => {
    const w = new THREE.Vector3(), bend = (S: any, a: number, b: number, c: number) => v.copy(S.p[a]).sub(S.p[b]).angleTo(w.copy(S.p[c]).sub(S.p[b])) * 57.3;
    for (const [id, weapon] of HEROES) for (const roll of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      let low = 9, stiff = 0; play(id, weapon, [{ t: 0.1, roll }, { t: 0.7, act: ['heavy', 0.3, 0.14, 0.34] }, { t: 1.6, hurt: 1 }], 2, 60, (f) => { const S = f.S; for (const b of [B.footL, B.footR]) low = Math.min(low, S.p[b].y); for (const [a, b, c] of [[B.legL, B.shinL, B.footL], [B.legR, B.shinR, B.footR], [B.armL, B.foreL, B.handL], [B.armR, B.foreR, B.handR]]) stiff = Math.max(stiff, bend(S, a!, b!, c!)); });
      expect(low, `${id} ${roll}`).toBeGreaterThan(0.02); expect(stiff, `${id} ${roll}`).toBeLessThan(176);
    }
  });
  it('nie dieselbe Fassung zweimal hintereinander', () => {
    vi.restoreAllMocks(); for (const [id, w] of [...HEROES, ['lost', null], ['thorn_beast', null]] as [string, string | null][]) {
      const seen: unknown[] = []; play(id, w, Array.from({ length: 8 }, (_, i) => ({ t: 0.1 + i * 0.5, act: ['attack1', 0.12, 0.1, 0.2] as Step['act'] })), 4.2, 30, (f, _t, _dt, a) => { if (a.action && a.action.t < 0.05) seen.push(f.lastOf.get('attack1')); });
      const list = seen.filter((m, i) => i === 0 || m !== seen[i - 1]); expect(list.length, id).toBeGreaterThanOrEqual(8); expect(new Set(list).size, id).toBeGreaterThan(1);
    }
  });
  it('beim Auslösen steht die Waffe am Ziel, das Ausholen hat eine eigene Silhouette', () => {
    for (const [w, a, r] of [[0.13, 0.1, 0.22], [0.6, 0.12, 0.5], [1.4, 0.3, 1]]) { expect(strikeU(w!, w!, a!, r!)).toBeCloseTo(CONTACT, 5); let last = -1; for (let t = 0; t < w! + a! + r!; t += 0.01) { const u = strikeU(t, w!, a!, r!); expect(u).toBeGreaterThanOrEqual(last); last = u; } }
    for (const style of ['shield', 'great', 'maul', 'dual', 'claw'] as const) for (const clip of ['attack1', 'attack2', 'heavy'] as const) for (const m of variants(style, clip, 'front', 'other')) {
      const c = bakeMove(m, stancePose(style)), at = (u: number) => Math.round((u / c.end) * c.frames) * C.N, d = c.data, far = (a: number, b: number) => { let s = 0; for (let i = 0; i < C.fR; i++) s += Math.abs(d[a + i]! - d[b + i]!); return s; };
      expect(far(at(0), at(LOAD)), `${style} ${clip} holt sichtbar aus`).toBeGreaterThan(1.2); expect(far(at(LOAD), at(CONTACT)) / (CONTACT - LOAD), `${style} ${clip} schlägt schneller, als er ausholt`).toBeGreaterThan((far(at(0), at(LOAD)) / LOAD) * 1.5); expect(far(at(CONTACT), at(THROUGH)), `${style} ${clip} schwingt durch`).toBeGreaterThan(0.3);
    }
  });
  it('Treffer, Taumeln, Sturz und Ausweichen kennen ihre Richtung', () => {
    const sides: Side[] = ['front', 'back', 'left', 'right']; for (const clip of ['hit', 'stagger', 'death', 'dodge'] as const) { expect(new Set(sides.map((s) => variants('shield', clip, s, 'guardian')[0])).size, clip).toBe(4); expect(new Set(sides.map((s) => quadVariants(clip, s)[0])).size, clip).toBe(4); }
    expect(new Set(HEROES.map(([id]) => variants('shield', 'dodge', 'front', id)[0])).size).toBe(4); const lean = (dir: number) => { let x = 0; play('guardian', 'sword_shield', [{ t: 0.1, hurt: dir }], 0.24, 60, (f, t) => { if (t > 0.13) x += f.P[C.chest] - f.stance[C.chest]; }); return x; }; expect(lean(Math.PI)).toBeLessThan(lean(0) - 0.05); // von vorn getroffen: zurück
  });
  it('Rolle, Kehrtwende und Drehen auf der Stelle: kein Fuß gleitet', () => {
    const run: Step[] = [{ t: 0, run: [0, 5.2] }];
    for (const [id, w] of HEROES.slice(0, 2)) {
      expect(slide(id, w, [...run, { t: 0.5, roll: 0 }, { t: 0.95, run: null }], 1.6, 0.45), `${id} Rolle`).toBeLessThan(24);
      expect(slide(id, w, [...run, { t: 1, run: [Math.PI * 0.98, 5.2] }], 1.7, 0.95), `${id} Kehrtwende`).toBeLessThan(16);
      expect(slide(id, w, [{ t: 0.5, face: Math.PI * 0.9 }], 1.5, 0.5), `${id} Drehung`).toBeLessThan(10);
    }
  });
  it('auch Arkanist, Hexe und Schattling setzen sauber auf, kein Bein schlägt um', () => {
    const run: Step[] = [{ t: 0, run: [0, 5.2] }], roll: Step[] = [...run, { t: 0.5, roll: 0 }, { t: 0.95, run: null }], back: Step[] = [...run, { t: 1, run: [Math.PI * 0.98, 5.2] }];
    expect(slide('arcanist', 'staff', roll, 1.6, 0.45), 'Arkanist Rolle').toBeLessThan(14); expect(slide('mist_witch', null, back, 1.7, 0.95), 'Hexe Wende').toBeLessThan(12); // vorher 30 und 52 cm
    expect(jerk('shadeling', null, run, 1.6), 'Schattling läuft').toBeLessThan(75); expect(jerk('guardian', 'sword_shield', back, 1.7), 'Wächter Wende').toBeLessThan(45); // vorher 174 und 72: Fuß bis an die Hüfte, Fuß in einem Bild versetzt
    for (const [id, w] of HEROES) expect(jerk(id, w, roll, 1.6), `${id} Rolle`).toBeLessThan(52);
  });
  it('Schwung über das Haupt: Der freie Arm greift nicht durch den eigenen Kopf, beim Treffer fasst er wieder zu', () => {
    for (const [id, act] of [['ash_tyrant', 'at_hammer'], ['fallen_guardian', 'fg_overhead']] as const) fan(figureModel(id, null, 1).moves![act]!).forEach((one, n) => {
      const d = Abilities.get(act as never) as any, a: any = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, look: null, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, f: any = createFigure(a, qualityFor('medium')), dt = 1 / 60, bulk = f.opts.bulk; expect(bulk.r).toBeGreaterThan(0.1);
      for (let i = 0; i < 40; i++) f.update(a, dt, null); f.model = { ...f.model, moves: { ...f.model.moves, [act]: { k: one.k, o: one.o } } }; const L = d.windup + d.active + d.recover; a.action = { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; a.anim = { clip: d.anim, t: 0, dur: L, seq: 2 };
      let near = 9; const c = new THREE.Vector3(), seg = new THREE.Line3(), at = new THREE.Vector3(); for (let t = dt; t < L; t += dt) { a.anim.t = a.action.t = t; f.update(a, dt, null); if (t > d.windup * 0.4 && t < d.windup) { c.set(bulk.x, bulk.y, bulk.z).applyQuaternion(f.S.q[B.head]).add(f.S.p[B.head]); seg.set(f.S.p[B.foreL], f.S.p[B.handL]).closestPointToPoint(c, true, at); near = Math.min(near, at.distanceTo(c) / bulk.r); } }
      expect(near, `${act}:${n}`).toBeGreaterThan(0.55); f.dispose();
    });
  });
  it('Schattling: kurze Beine heben sichtbar ab, in der Drehung und wenn der Leib im Sturm weiterzieht', () => {
    expect(slide('shadeling', null, [{ t: 0.5, face: Math.PI * 0.9 }], 1.5, 0.5), 'Drehung').toBeLessThan(10); // vorher 34 cm
    const f: any = createFigure({ ...IDLE_ACTOR, defId: 'shadeling', team: 'foes', look: null } as Actor, qualityFor('medium')); expect(f.feet.hub).toBeGreaterThan(1.5); f.dispose();
  });
  it('Ausweichen aus dem Stand: dieselbe Seite bei jeder Bildrate, auch wenn die Drehung erst im Gang ist', () => {
    for (const fps of [30, 60, 120]) for (const [to, side] of [[0, 'front'], [Math.PI, 'back'], [-Math.PI, 'back'], [Math.PI / 2, 'left'], [-Math.PI / 2, 'right']] as const) {
      const a: any = { ...IDLE_ACTOR, defId: 'shade', look: { weapon: 'daggers', armorTier: 3, weaponTier: 2, tint: '#5a3fa0' }, stats: { maxHp: 100 }, hp: 100, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, f: any = createFigure(a as Actor, qualityFor('medium')), dt = 1 / fps; for (let i = 0; i < 10; i++) f.update(a, dt, null);
      a.anim = { clip: 'dodge', t: 0, dur: 0.42, seq: 2 }; a.facing = to; a.action = { id: 'dodge', phase: 'active', t: 0, windup: 0, active: 0.3, recover: 0.12, aim: to, aimX: 0, aimZ: 0, targetId: 0, hit: 0 }; let turned = 0;
      for (let t = dt; t < 0.12; t += dt) { a.anim.t = t; f.root.rotation.y = to * Math.min(1, t * 30); f.update(a, dt, null); if (side !== 'front') turned = Math.max(turned, Math.abs(Math.sin((f.root.rotation.y + f.body.lag) / 2))); }
      expect(f.flee, `${fps} B, ${to.toFixed(1)}`).toBe(side); expect(turned, `Leib dreht sich mit, ${fps} B, ${to.toFixed(1)}`).toBeLessThan(0.2); f.dispose();
    }
  });
  it('Bosse und Gegner mit eigenen Bewegungen: mehrere Fassungen, alle mit Ziel, Zeitmaß und Treffer in derselben Richtung', () => {
    const many: Record<string, string[]> = { fallen_guardian: ['fg_cleave', 'fg_backswing', 'fg_overhead', 'fg_wave', 'fg_pools', 'fg_rings', 'fg_crescent', 'fg_shadowrush', 'fg_fade', 'fg_judgement'], drowned_oracle: ['do_tears', 'do_lash', 'do_geysers', 'do_tide', 'do_crosstide', 'do_drown', 'do_gaze', 'do_fade'], hollow_stag: ['hs_gore', 'hs_toss', 'hs_hoof', 'hs_kick', 'hs_roots', 'hs_charge', 'hs_bound', 'hs_mistrun', 'hs_stampede', 'hs_vanish'], ash_tyrant: ['at_hammer', 'at_hammer_chain', 'at_sweep', 'at_sparks', 'at_fissures', 'at_leap', 'at_call', 'at_ashrain', 'at_forge:slam'], eclipse_heart: ['eh_lash', 'eh_thorns', 'eh_nova', 'eh_rifts', 'eh_echo_stag', 'eh_echo_guardian', 'eh_beams', 'eh_spiral', 'eh_dusk'] };
    for (const [id, l] of Object.entries(many)) for (const a of l) {
      const m = figureModel(id, null, 1), all = fan(m.moves![a]!); expect(all.length, a).toBeGreaterThan(1); expect(new Set(all.map((x) => JSON.stringify(x.k))).size, a).toBe(all.length);
      for (const x of all) { const b = x.o?.back; if (!b) continue; let last = -1; for (let u = 0; u <= 3; u += 0.02) { const t = b(u); expect(t, `${a} läuft zurück`).toBeGreaterThanOrEqual(last); last = t; } expect(b(CONTACT), a).toBeGreaterThan(0.98); expect(b(CONTACT), a).toBeLessThan(1.32); }
    }
    for (const [id, clips] of [['cursed_knight', ['thrust', 'slam', 'stagger']], ['shadow_hunter', ['attack1', 'stagger']], ['mist_witch', ['stagger']], ['soul_eater', ['roar']], ['ruin_archer', ['thrust']], ['drowned', ['attack1', 'slam', 'stagger']]] as const) for (const c of clips) { const o = figureModel(id, null, 1).clips![c]!; if (o.side) for (const s of ['front', 'back', 'left', 'right'] as const) expect(fan(o, s).length, `${id} ${c} ${s}`).toBeGreaterThan(0); else expect(fan(o).length, `${id} ${c}`).toBeGreaterThan(1); }
    // Der Bogen des Effekts liegt fest: Jede Fassung fährt am Treffer in dieselbe Richtung, und dort ist die Waffe am schnellsten
    for (const [id, a] of [['fallen_guardian', 'fg_cleave'], ['fallen_guardian', 'fg_backswing'], ['fallen_guardian', 'fg_overhead'], ['ash_tyrant', 'at_hammer'], ['ash_tyrant', 'at_sweep'], ['drowned_oracle', 'do_lash'], ['eclipse_heart', 'eh_lash']] as const) {
      expect(Enemies.get(id).abilities).toContain(a); const d = Abilities.get(a), way: THREE.Vector3[] = []; fan(figureModel(id, null, 1).moves![a]!).forEach((one, n) => {
        const act = { id: a, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }, x: any = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: { id, phase: 1, phases: 3, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 1, seq: 1 } }, f: any = createFigure(x as Actor, qualityFor('medium')), S = 1 / 120; f.model = { ...f.model, moves: { ...f.model.moves, [a]: { k: one.k, o: one.o } } };
        for (let i = 0; i < 40; i++) { x.anim.t += S; f.update(x, S, null); } x.anim = { clip: d.anim, t: 0, dur: d.windup + d.active + d.recover, seq: 2 }; x.action = act; const tip = new THREE.Vector3(), old = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(); let fast = 0, when = 0;
        for (let t = S; t < act.windup + 0.5; t += S) { act.t = x.anim.t = t; act.phase = t < d.windup ? 'windup' : 'active'; f.update(x, S, null); f.socket(f.model.tip ? 'weaponTip' : 'hand', tip); if (t > S * 2 && tip.distanceTo(old) > fast) { fast = tip.distanceTo(old); when = t - d.windup; } old.copy(tip); if (t < d.windup - 0.06) from.copy(tip); if (t < d.windup + 0.06) to.copy(tip); }
        expect(Math.abs(when), `${a} Fassung ${n}: schnellster Augenblick ${when.toFixed(2)} s neben dem Treffer`).toBeLessThan(0.13); way.push(to.sub(from).normalize()); f.dispose();
      });
      for (const w of way) expect(w.dot(way[0]!), a).toBeGreaterThan(0.7);
    }
  });
  it('anhaltende Wirkung: schneller Schlag beim Auslösen, danach gleichmäßig bis zum Ende', () => {
    for (const [w, a, r, f] of [[0.9, 3.2, 0.9, 0.2], [1.5, 10, 1.4, 0.3], [0.45, 0.35, 0.15, 0.1], [12.5, 0.9, 1.2, 0.12]] as const) {
      const u = (t: number) => sustainU(t, w, a, r, 0.13, f); let last = -1, fast = 0, when = 0; for (let t = 0; t <= w + a + r; t += 1 / 240) { const x = u(t); expect(x).toBeGreaterThanOrEqual(last); if (t > 0 && x - last > fast) { fast = x - last; when = t; } last = x; }
      expect(u(w)).toBeCloseTo(CONTACT, 4); expect(u(w + a)).toBeCloseTo(2, 4); expect(u(w + a + r)).toBeCloseTo(3, 4); if (w > 0.5) expect(Math.abs(when - w)).toBeLessThan(0.12); expect(u(w + a * 0.8) - u(w + a * 0.7)).toBeCloseTo(u(w + a * 0.9) - u(w + a * 0.8), 5);
    }
  });
  it('Hammer und Rundschlag des Fürsten unterscheiden sich auf den ersten Blick: der Hammer steigt über das Haupt, der Rundschlag bleibt unten', () => {
    for (const [act, low] of [['at_hammer', false], ['at_sweep', true]] as const) { const d = Abilities.get(act); fan(figureModel('ash_tyrant', null, 1).moves![act]!).forEach((one, n) => {
      const x: any = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: 'ash_tyrant', stats: { maxHp: 100 }, hp: 100, boss: { id: 'ash_tyrant', phase: 1, phases: 3, transition: 0 }, action: { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }, anim: { clip: d.anim, t: 0, dur: d.windup + d.active + d.recover, seq: 2 } }, f: any = createFigure(x as Actor, qualityFor('medium')); f.model = { ...f.model, moves: { ...f.model.moves, [act]: { k: one.k, o: one.o } } }; const tip = new THREE.Vector3(), head = new THREE.Vector3(); let high = -9;
      for (let t = 1 / 60; t < d.windup; t += 1 / 60) { x.action.t = x.anim.t = t; f.update(x, 1 / 60, null); if (t > d.windup * 0.7) { f.socket('weaponTip', tip); f.socket('head', head); high = Math.max(high, tip.y - head.y); } } f.dispose();
      if (low) expect(high, `${act} ${n}`).toBeLessThan(0.1); else expect(high, `${act} ${n}`).toBeGreaterThan(0.6);
    }); }
  });
  it('Bossangriffe: keine Hand, keine Waffe und kein Glied springt von Bild zu Bild', () => {
    for (const id of ['ash_tyrant', 'drowned_oracle', 'hollow_stag', 'fallen_guardian', 'eclipse_heart']) { const M = figureModel(id, null, 1), N = M.rig.kind === 'quad' ? 19 : B.COUNT; for (const [act, own] of Object.entries(M.moves!)) { const d = Abilities.find(act); if (!d) continue; fan(own).forEach((one, n) => {
      const L = d.windup + d.active + d.recover, x: any = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: { id, phase: 1, phases: 3, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 1, seq: 1 } }, f: any = createFigure(x as Actor, qualityFor('medium')), S = 1 / 240; f.model = { ...f.model, moves: { ...f.model.moves, [act]: { k: one.k, o: one.o } } }; for (let i = 0; i < 30; i++) f.update(x, S, null);
      x.anim = { clip: d.anim, t: 0, dur: L, seq: 2 }; x.action = { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; const was = Array.from({ length: N }, (_, i) => f.S.q[i].clone()), vel = was.map(() => new THREE.Vector3()); let worst = 0, where = '';
      const far = Math.max(S, d.windup - 1.2); for (let t = far; t < Math.min(L, d.windup + 1.4); t += S) { x.action.t = x.anim.t = t; x.action.phase = t < d.windup ? 'windup' : t < d.windup + d.active ? 'active' : 'recover'; f.update(x, S, null); for (let i = 0; i < N; i++) { q.copy(was[i]!).invert().premultiply(f.S.q[i]); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z); v.set(q.x, q.y, q.z).multiplyScalar(s > 1e-9 ? (2 * Math.atan2(s, q.w)) / s / S : 0); const j = v.distanceTo(vel[i]!); if (t > far + 0.1 && j > worst) { worst = j; where = `${M.rig.names[i]} bei ${(t - d.windup).toFixed(2)} s`; } vel[i]!.copy(v); was[i]!.copy(f.S.q[i]); } }
      expect(worst, `${act} Fassung ${n}: ${where}`).toBeLessThan(160); f.dispose(); }); } } // vorher bis 677: Die Hand schlug zwischen Griff und Waffe um, der Hammer kippte am Boden
  });
  it('Regungen zwischen den Kämpfen: jede beginnt und endet in der Haltung', () => {
    for (const id of ['guardian', 'shade', 'ash_tyrant', 'drowned_oracle', 'hollow_stag', 'fallen_guardian', 'eclipse_heart', 'npc_corvin', 'thorn_beast', 'shadeling']) {
      const f: any = createFigure({ ...IDLE_ACTOR, defId: id, team: 'foes', look: null } as Actor, qualityFor('medium')), quad = f.quad, st = f.stance, l = stirsFor(f.model); f.dispose(); expect(l.alert.length + l.talk.length, id).toBeGreaterThan(0);
      for (const g of [...l.calm, ...l.alert]) { const c = bakeMove(g, st, quad), p = new Float32Array(C.N); for (const u of [0, 1]) { sampleClip(c, u, p); for (let i = 0; i < C.N; i++) expect(Math.abs(p[i]! - st[i]!), `${id} ${u} Kanal ${i}`).toBeLessThan(0.02); } }
    }
  });
  it('Trinken führt die freie Hand zum Mund und hält den Lauf nicht auf; ein Schlag bricht es ab', () => {
    const sip = (steps: Step[]) => { let at: number | null = null, near = 9, late = 9; play('shade', 'daggers', steps, 1.8, 60, (f, t) => { if (at === null) { at = t; f.emote('drink'); } const d = f.S.p[B.handL].distanceTo(f.S.p[B.head]); if (t < 1.2) near = Math.min(near, d); else late = Math.min(late, d); }); return { near, late }; };
    const stand = sip([]), run = sip([{ t: 0, run: [0, 5] }]), cut = sip([{ t: 0.1, act: ['attack1', 0.13, 0.1, 1.4] }]); expect(stand.near).toBeLessThan(0.42); expect(run.near).toBeLessThan(0.45); expect(stand.late).toBeGreaterThan(stand.near); expect(cut.near).toBeGreaterThan(stand.near + 0.05);
  });
  it('Bewohner sprechen mit den Händen, solange eine Zeile läuft', () => {
    const roam = (until: number) => { const f: any = createNpcFigure('corvin', qualityFor('medium')), a: any = { ...IDLE_ACTOR, team: 'heroes', defId: 'npc_corvin', statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, was = new THREE.Vector3(); let way = 0; speech.until = until; for (let n = 0; n < 240; n++) { a.anim.t += 1 / 60; f.update(a, 1 / 60, null); const h = f.S.p[B.handL]; if (n > 30) way += was.distanceTo(h); was.copy(h); } f.dispose(); speech.until = 0; return way; };
    const talk = roam(performance.now() + 1e6), idle = roam(0); expect(talk).toBeGreaterThan(idle * 2); expect(talk).toBeGreaterThan(0.4);
  });
  it('Nach einem langen Trefferstopp holt der Schlag auf, ohne zu springen', () => {
    const f: any = createFigure({ ...IDLE_ACTOR, kind: 'player', team: 'heroes', defId: 'guardian', look: { weapon: 'sword_shield', armorTier: 3, weaponTier: 2, tint: '#5a3fa0' } } as unknown as Actor, qualityFor('medium')), dt = 1 / 60, w = 0.25, L = 0.95;
    const a: any = { ...IDLE_ACTOR, kind: 'player', team: 'heroes', defId: 'guardian', look: { weapon: 'sword_shield', armorTier: 3, weaponTier: 2, tint: '#5a3fa0' }, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }; for (let i = 0; i < 40; i++) f.update(a, dt, null);
    a.action = { id: 't', phase: 'windup', t: 0, windup: w, active: 0.1, recover: 0.6, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; a.anim = { clip: 'heavy', t: 0, dur: L, seq: 2 }; let most = 0, was = 0;
    for (let t = dt; t < L - 0.05; t += dt) { a.anim.t = a.action.t = t; f.update(a, t > w && t < w + 0.2 ? dt * 0.06 : dt, null); if (t > w + 0.2) most = Math.max(most, f.animT - was); was = f.animT; }
    expect(most).toBeLessThan(dt * 2); expect(Math.abs(f.animT - a.anim.t)).toBeLessThan(0.05); f.dispose();
  });
  it('Begleiter und Bewohner: eigene Szenen je Person, je Fähigkeit ein anderes Ausholen', () => {
    for (const [id, own] of Object.entries(PEOPLE)) { expect(own.calm!.length, id).toBeGreaterThan(1); const others = Object.entries(PEOPLE).filter(([k]) => k !== id).flatMap(([, o]) => o.calm!); for (const m of own.calm!) expect(others.includes(m), id).toBe(false); }
    for (const [id, moves] of Object.entries(SIGNATURE)) { const st = stancePose(figureModel(id, null, 1).style), seen: [string, Float32Array][] = []; for (const [act, own] of Object.entries(moves)) { expect(Abilities.find(act), act).toBeTruthy(); const p = new Float32Array(C.N); sampleClip(bakeMove(own, st), LOAD, p); for (const [was, q] of seen) { let d = 0; for (const c of [C.R, C.L]) d = Math.max(d, Math.hypot(p[c]! - q[c]!, p[c + 1]! - q[c + 1]!, p[c + 2]! - q[c + 2]!)); expect(d, `${act} gegen ${was}`).toBeGreaterThan(0.2); } seen.push([act, p]); } }
  });
  it('Vierbeiner setzen die Füße in echter Folge', () => {
    const falls = (speed: number) => { const out: [number, number][] = [], was = [1, 1, 1, 1]; let air = 0, n = 0; play('thorn_beast', null, [{ t: 0, run: [0, speed] }], 3.2, 120, (f, t) => { if (t < 1.6) return; const p = f.feet.planted; n++; if (!(p[0] + p[1] + p[2] + p[3])) air++; for (let i = 0; i < 4; i++) { if (p[i] && !was[i]) out.push([i, t]); was[i] = p[i]; } }); return { order: out.map((o) => 'abcd'[o[0]]).join(''), out, air: air / n }; };
    const walk = falls(1.1); expect('cadbcadbcadb').toContain(walk.order.slice(0, 5)); expect(walk.air).toBe(0); // hinten links, vorn links, hinten rechts, vorn rechts
    const trot = falls(2.1).out; for (const [i, t] of trot.slice(2, -2)) expect(trot.some(([j, s]) => j === 3 - i && Math.abs(s - t) < 0.05)).toBe(true); expect(falls(6).air).toBeGreaterThan(0.08);
  });
});
