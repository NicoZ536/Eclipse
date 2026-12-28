/** Gegner des Nebelmeers: Grenzen je Figur, Waffe am Ziel im Bild des Treffers, Anker, Haken und Köder verlassen die Hand und kommen zurück, Möwe fliegt und landet, Aal taucht. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import type { EnemyId } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { C } from '../src/render/figures/anim/pose';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { Abilities } from '../src/sim/registry';
import '../src/sim/content';

const MOST: [EnemyId, number][] = [['wreck_sailor', 7000], ['shell_crab', 7000], ['storm_gull', 7000], ['anchor_hauler', 7000], ['fog_singer', 7000], ['lure_fisher', 7000], ['creek_eel', 7000], ['boat_hull', 7000]];
type Fig = ReturnType<typeof createFigure>;
const DT = 1 / 60, at = (f: Fig, b: string) => f.bone!(b, new THREE.Vector3())!, tip = (f: Fig) => f.socket('weaponTip', new THREE.Vector3());
/** Größe eines Zusatzknochens: 0 = verborgen */
const sizeOf = (f: Fig, b: string) => { const r = f as RiggedFigure; return r.S.s[r.model.rig.id(b)]!; };
/** Spielt Fähigkeiten nacheinander, die letzte bis zur Zeit t nach dem Auslösen; `y` = Höhe über dem Boden zur Zeit nach dem Auslösen */
function play(id: EnemyId, acts: string[], t: number, y: (t: number) => number = () => 0): Fig {
  const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('high')); let seq = 1;
  const d0 = acts.length ? Abilities.get(acts[0]!) : null, step = (h: number) => { f.root.position.y = a.y = h; f.update(a, DT, null); }; for (let i = 0; i < 40; i++) step(d0 ? y(-d0.windup) : 0);
  acts.forEach((n, i) => {
    const d = Abilities.get(n), L = d.windup + d.active + d.recover, T = i === acts.length - 1 ? d.windup + t : L; a.anim = { clip: d.anim, t: 0, dur: L, seq: ++seq };
    a.action = { id: n, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']; for (let k = 0; k < Math.round(T / DT); k++) { a.anim.t += DT; a.action!.t += DT; step(y(a.action!.t - d.windup)); }
  }); return f;
}

describe('Gegner des Nebelmeers', () => {
  it.each(MOST)('%s bleibt in seinen Grenzen', (id, most) => { const m = figureModel(id, null, 1); expect(m.key).toBe(id); expect((m.geometry.userData.body as number) / 3).toBeLessThanOrEqual(most); expect(m.rig.chains.length).toBeLessThanOrEqual(8); expect(m.rig.names.length).toBeLessThan(128); });
  it.each(MOST)('%s rechnet in jeder Fähigkeit saubere Zahlen', (id) => {
    const acts = ({ wreck_sailor: ['ws_slash', 'ws_hook'], shell_crab: ['sc_pinch', 'sc_slam', 'sc_scuttle'], storm_gull: ['sg_dive', 'sg_cry', 'sg_peck'], anchor_hauler: ['ah_throw', 'ah_drag', 'ah_sweep', 'ah_slam'], fog_singer: ['fs_song', 'fs_wisp', 'fs_veil'], lure_fisher: ['lf_cast', 'lf_whip', 'lf_slip'], creek_eel: ['ee_bite', 'ee_dive', 'ee_burst'], boat_hull: [] } as Record<string, string[]>)[id]!;
    const S = (play(id, acts, 0.1) as RiggedFigure).S; for (let i = 0; i < S.n; i++) { expect(Number.isFinite(S.p[i]!.lengthSq() + S.q[i]!.lengthSq()), `${id} Knochen ${i}`).toBe(true); expect(S.q[i]!.length()).toBeCloseTo(1, 2); }
  });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, act, z] of [['wreck_sailor', 'ws_slash', 1], ['shell_crab', 'sc_pinch', 1.5], ['shell_crab', 'sc_slam', 1.4], ['anchor_hauler', 'ah_slam', 1.3], ['anchor_hauler', 'ah_sweep', 0.9], ['lure_fisher', 'lf_whip', 1.8], ['creek_eel', 'ee_bite', 0.9]] as const) { const p = tip(play(id, [act], act.endsWith('slam') ? 0.05 : 0)); expect(p.z, `${id}/${act} reicht vor`).toBeGreaterThan(z); if (act.endsWith('slam')) expect(p.y, `${id}/${act} ist unten`).toBeLessThan(0.45); }
  });
  it('die Möwe hält sich in der Luft, stößt zum Boden und sitzt danach', () => {
    expect(at(play('storm_gull', [], 0), 'hips').y).toBeGreaterThan(1.2); expect(at(play('storm_gull', ['sg_dive'], -0.1), 'hips').y).toBeGreaterThan(1.5); expect(at(play('storm_gull', ['sg_dive'], 0.3), 'hips').y).toBeLessThan(0.9);
    const sits = play('storm_gull', ['sg_dive'], 0.42 + 0.3); expect(at(sits, 'hips').y).toBeLessThan(0.5); expect(at(sits, 'x_fussL').y).toBeGreaterThan(0.15);
  });
  it('der Anker fehlt vom Wurf bis zum Heranreißen', () => {
    expect(sizeOf(play('anchor_hauler', ['ah_throw'], -0.05), 'x_anker')).toBe(1); const out = play('anchor_hauler', ['ah_throw'], 0.6); expect(sizeOf(out, 'x_anker')).toBeLessThan(0.01); expect(at(out, 'x_kette14').z).toBeGreaterThan(2.5); expect(at(out, 'x_kette14').y).toBeLessThan(0.3);
    expect(sizeOf(play('anchor_hauler', ['ah_throw', 'ah_drag'], -0.1), 'x_anker')).toBeLessThan(0.01); expect(sizeOf(play('anchor_hauler', ['ah_throw', 'ah_drag'], 0.4), 'x_anker')).toBe(1); expect(sizeOf(play('anchor_hauler', ['ah_slam'], 0.05), 'x_anker')).toBe(1);
  });
  it('Haken und Köder sind nach dem Wurf fort', () => {
    const d = Abilities.get('ws_hook').active; expect(sizeOf(play('wreck_sailor', ['ws_hook'], -0.05), 'x_haken')).toBe(1); expect(sizeOf(play('wreck_sailor', ['ws_hook'], d * 0.6), 'x_haken')).toBeLessThan(0.01); expect(sizeOf(play('wreck_sailor', ['ws_hook'], d + 0.6), 'x_haken')).toBe(1);
    expect(sizeOf(play('lure_fisher', [], 0), 'x_koeder')).toBe(1); expect(sizeOf(play('lure_fisher', ['lf_cast'], -0.05), 'x_koeder')).toBe(1); expect(sizeOf(play('lure_fisher', ['lf_cast'], 0.3), 'x_koeder')).toBeLessThan(0.01);
  });
  it('der Aal verschwindet beim Abtauchen und bricht von unten hervor', () => {
    const top = (f: Fig) => Math.max(...['head', 'chest', 'hips', ...Array.from({ length: 15 }, (_, i) => 'x_leib' + i)].map((b) => at(f, b).y)), dive = Abilities.get('ee_dive').active, up = Abilities.get('ee_burst').active;
    expect(top(play('creek_eel', ['ee_dive'], dive, (t) => -2 * Math.min(1, Math.max(0, t / dive))))).toBeLessThan(-0.3);
    const rise = (t: number) => play('creek_eel', ['ee_burst'], t, (q) => -2 * (1 - Math.min(1, Math.max(0, q / up)))); expect(top(rise(-0.1))).toBeLessThan(0); expect(at(rise(up), 'head').y).toBeGreaterThan(1.3); expect(at(rise(up + 0.7), 'head').y).toBeLessThan(1.1);
  });
  it('der Leib des Aals bleibt lang und liegt auf', () => { const f = play('creek_eel', [], 0), p = Array.from({ length: 15 }, (_, i) => at(f, 'x_leib' + i)); for (let i = 1; i < 15; i++) expect(p[i]!.distanceTo(p[i - 1]!), `Glied ${i}`).toBeLessThan(0.34); expect(p[14]!.z).toBeLessThan(-1.2); expect(p[14]!.y).toBeLessThan(0.3); });
  it('der Rumpf steht still und erbebt nur bei einem Treffer', () => {
    const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: 'boat_hull', stats: { maxHp: 100 }, hp: 100, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('high')) as RiggedFigure, q = f.S.q[f.model.rig.id('x_rumpf')]!, run = (n: number) => { let most = 0; for (let i = 0; i < n; i++) { f.update(a, DT, null); most = Math.max(most, 1 - Math.abs(q.w)); } return most; };
    const calm = run(90); expect(calm).toBeLessThan(1e-4); a.anim = { clip: 'hit', t: 0, dur: 0.35, seq: 2 }; f.jolt(0, 1); expect(run(12)).toBeGreaterThan(calm * 10);
  });
  it('liest Köder, Anker und Wegrutschen aus der Sitzung', () => {
    const a = { id: 7, x: 2, z: 1, facing: Math.PI / 2, pf: Math.PI / 2, scale: 1, action: null } as unknown as Actor, w = { state: { time: 1, zones: [{ look: 'lure', ownerId: 7, x: 6, z: 1, mem: {} }, { look: 'anchor_fall', ownerId: 7, x: 2, z: 9, mem: {} }] } } as never, m = figureModel('lure_fisher', null, 1);
    expect(m.sense!(a, w)).toBeCloseTo(4); expect(figureModel('anchor_hauler', null, 1).sense!(a, w)).toBeCloseTo(8); expect(m.sense!({ ...a, id: 8 } as Actor, w)).toBe(Infinity);
    a.action = { id: 'lf_slip', t: 0.02 } as never; m.sense!(a, w); a.action = { id: 'lf_slip', t: 0.2 } as never; a.facing = -1; const P = new Float32Array(60); m.sense!(a, w); m.life!({ P, act: 'lf_slip' } as never); expect(a.facing + P[C.root]!).toBeCloseTo(Math.PI / 2); // der Blick bleibt auf dem Ziel
  });
});
