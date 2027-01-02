/** Kein Teil einer Figur springt in einem einzigen Bild: beim Herumwerfen, beim Auftauen, beim Clipwechsel mitten im Zauber und an Leinen, Ketten und langen Leibern. */
import './packs.all';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { AnimClip } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import type { GameSession } from '../src/contracts/app';
import { qualityFor } from '../src/render/quality';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { gliding } from '../src/render/figures/anim/turning';

const DT = 1 / 60;
function stage(id: string, weapon?: string) {
  const look = weapon ? ({ weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } as never) : null, kind = weapon ? 'player' : 'enemy';
  const a = { ...IDLE_ACTOR, kind, defId: id, look, statuses: [], mem: {}, stats: { maxHp: 100 }, hp: 100, anim: { clip: 'idle', t: 0, dur: 0.8, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('high')), names = (f as unknown as { model: { rig: { names: string[] } } }).model.rig.names; let last = new Map<string, THREE.Vector3>(), session: GameSession | null = null; const at = new THREE.Vector3();
  return {
    a, f, set session(s: GameSession) { session = s; },
    clip(c: AnimClip, dur = 0.8, id = 't') { a.anim = { clip: c, t: 0, dur, seq: a.anim.seq + 1 }; a.action = ['idle', 'walk', 'run', 'stun'].includes(c) ? null : ({ id, phase: 'windup', t: 0, windup: dur * 0.4, active: dur * 0.2, recover: dur * 0.4, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']); },
    /** Ein Bild weiter; liefert den größten Sprung der genannten Knochen, gegen die Figur und gegen die Welt */
    step(bones: RegExp, v = [0, 0]) {
      a.anim.t += DT; if (a.action) { a.action.t += DT; a.action.phase = a.action.t < a.action.windup ? 'windup' : a.action.t < a.action.windup + a.action.active ? 'active' : 'recover'; } const r = f.root, ox = v[0]! * DT, oz = v[1]! * DT; r.position.x += ox; r.position.z += oz; a.x = r.position.x; a.z = r.position.z; a.facing = r.rotation.y; f.update(a, DT, session); r.updateMatrixWorld(true);
      const S = (f as unknown as { S: { p: THREE.Vector3[]; s: number[] } }).S, now = new Map<string, THREE.Vector3>(); let most = 0; names.forEach((n, i) => { if (!bones.test(n) || S.s[i]! < 0.3) return; at.copy(S.p[i]!).applyMatrix4(r.matrixWorld); now.set(n, at.clone()); const o = last.get(n); if (o) most = Math.max(most, Math.min(o.distanceTo(at), o.add(new THREE.Vector3(ox, 0, oz)).distanceTo(at))); }); last = now; return most;
    },
  };
}
const most = (n: number, f: (i: number) => number) => { let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, f(i)); return m; };

describe('Wirft sich ein Held herum', () => {
  for (const [id, w, parts] of [['soulcaller', 'soulstaff', /^(x_soul\d|foot[LR])$/], ['arcanist', 'staff', /^(x_rune\d|foot[LR])$/], ['guardian', 'sword_shield', /^foot[LR]$/]] as const) it(`${id}: Füße und schwebende Teile springen nicht mit der Blickrichtung`, () => {
    let worst = 0; // zu jedem Zeitpunkt des Schritts einmal: Jeder Fuß ist auch mal in der Luft
    for (let n = 0; n < 24; n += 3) { const s = stage(id, w); s.clip('run'); most(40 + n, () => s.step(parts, [0, 4])); s.clip('attack1', 0.9); s.f.root.rotation.y += Math.PI; worst = Math.max(worst, s.step(parts, [0, 2])); s.f.dispose(); }
    expect(worst).toBeLessThan(0.5); // halbe Drehung auf der Stelle: über einen Meter
  });
  it('Seelenlichter kehren weich zurück, wenn mitten im Zauber der nächste beginnt', () => {
    for (let n = 24; n < 56; n += 4) { const s = stage('soulcaller', 'soulstaff'); most(30, () => s.step(/./)); s.clip('cast', 1); most(n, () => s.step(/^x_soul/)); s.clip('castUp', 1); const w = most(20, () => s.step(/^x_soul/)); expect(w).toBeLessThan(0.2); s.f.dispose(); }
  });
});
describe('Aus dem Eis', () => {
  for (const id of ['rime_walker', 'snow_lurker', 'glacier']) it(`${id}: Auftauen reißt die Glieder nicht herum`, () => {
    const limbs = /^(hand|fore|foot|shin)[LR]$/;
    for (let n = 0; n < 40; n += 8) { // mitten im Schritt eingefroren, jedes Mal an anderer Stelle
      const s = stage(id), ice = (on: boolean) => { (s.a as { statuses: unknown[] }).statuses = on ? [{ id: 'freeze', t: 2, dur: 2, power: 1, stacks: 1 }] : []; }; s.clip('walk'); const stride = most(70 + n, () => s.step(limbs, [0, 2.5])); ice(true); s.clip('stun', 2); s.step(limbs); expect(most(60, () => s.step(limbs))).toBeLessThan(0.06);
      ice(false); const first = s.step(limbs); expect(first).toBeLessThan(stride * 1.35); /* nicht schneller als im Gehen selbst */ s.f.dispose();
    }
  });
});
describe('Leinen, Ketten, lange Leiber', () => {
  it('Priel-Aal: Hebt oder senkt er den Hals, rückt der Leib nicht gliedweise nach', () => {
    const s = stage('creek_eel'), body = /^x_leib\d+$/; most(60, () => s.step(body, [0, 1.5])); s.clip('spawn', 2, 'ee_burst'); most(20, () => s.step(body)); let w = 0; for (let i = 0; i < 90; i++) { const now = s.step(/^x_leib1[0-3]$/); w = Math.max(w, now); } expect(w).toBeLessThan(0.12); s.f.dispose();
  });
  it('Ankerträger: Die Kette bleibt am Anker und kommt beim Heranreißen Bild für Bild zurück', () => {
    const s = stage('anchor_hauler'), chain = /^x_kette\d+$/; s.session = { state: { zones: [], actors: [], time: 0, players: [], mood: { danger: 0 } }, localId: 0, map: {} } as unknown as GameSession; s.a.mem.anchor = null; most(20, () => s.step(chain)); s.clip('throw', 2, 'ah_throw'); most(50, () => s.step(chain)); s.a.mem.anchor = { x: 0, z: 7 }; most(60, () => s.step(chain));
    s.clip('idle'); expect(most(20, () => s.step(chain))).toBeLessThan(0.6); s.clip('sweep', 1.5, 'ah_drag'); expect(most(36, () => s.step(chain))).toBeLessThan(0.6); s.a.mem.anchor = null; expect(most(50, () => s.step(chain))).toBeLessThan(0.9); s.f.dispose();
  });
});
describe('Anteil mit Höchsttempo', () => {
  it('folgt langsamen Zielen genau und springt nie', () => {
    const g = gliding(), S = {} as never; let t = 0, v = g({ S, t, dt: DT }, 'a', 0, 9); for (let i = 0; i < 60; i++) { t += DT; v = g({ S, t, dt: DT }, 'a', i / 60, 9); expect(v).toBeCloseTo(i / 60, 9); expect(g({ S, t, dt: DT }, 'a', 5, 9)).toBe(v); } t += DT; expect(v - g({ S, t, dt: DT }, 'a', 0, 9)).toBeCloseTo(9 * DT, 9);
  });
});
