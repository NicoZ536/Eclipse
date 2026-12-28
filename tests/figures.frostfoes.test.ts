/** Gegner der Frostkrone, erster Teil: Grenzen je Figur, Waffe am Ziel im Bild des Treffers, sauberes Eingraben. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import type { AnimClip, EnemyId } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';

const MOST: [EnemyId, number][] = /* 7000 = Vorgabe für Gegner mit Modelldatei; 4500 galt für den alten Bauplan */ [['rime_walker', 7000], ['ice_hound', 7000], ['snow_lurker', 7000], ['crown_archer', 7000]];
/** Spielt eine Aktion bis zur Zeit t nach ihrem Beginn; `y` = Höhe über dem Boden zur Zeit t */
function play(id: EnemyId, clip: AnimClip, act: string, [windup, active, recover]: [number, number, number], t: number, y: (t: number) => number = () => 0) {
  const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('high')), dt = 1 / 60;
  const step = (h: number) => { f.root.position.y = a.y = h; f.update(a, dt, null); }; for (let i = 0; i < 40; i++) step(y(0));
  a.anim = { clip, t: 0, dur: windup + active + recover, seq: 2 }; a.action = { id: act, phase: 'windup', t: 0, windup, active, recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action'];
  for (let k = 0; k < Math.round(t / dt); k++) { a.anim.t += dt; a.action!.t += dt; step(y(a.action!.t)); } return f;
}
const tip = (f: ReturnType<typeof createFigure>) => f.socket('weaponTip', new THREE.Vector3());

describe('Gegner der Frostkrone', () => {
  it.each(MOST)('%s bleibt in seinen Grenzen', (id, most) => { const m = figureModel(id, null, 1); expect((m.geometry.userData.body as number) / 3).toBeLessThanOrEqual(most); expect(m.rig.chains.length).toBeLessThanOrEqual(8); expect(m.rig.names.length).toBeLessThan(128); });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, clip, w, z] of [['rime_walker', 'attack1', 0.6, 1.1], ['rime_walker', 'slam', 0.95, 0.9], ['ice_hound', 'attack1', 0.45, 0.9], ['snow_lurker', 'attack1', 0.5, 1], ['snow_lurker', 'slam', 0.6, 1]] as const) { const p = tip(play(id, clip, 't', [w, 0.12, 0.6], w)); expect(p.z, `${id}/${clip} reicht vor`).toBeGreaterThan(z); if (clip === 'slam') expect(p.y, `${id}/${clip} ist unten`).toBeLessThan(0.45); }
  });
  it('spannt die Armbrust nach dem Schuss neu', () => {
    const at = (t: number) => { const f = play('crown_archer', 'bow', 'wa_bolt', [1, 0.1, 0.9], t), s = f.bone!('x_string', new THREE.Vector3())!, w = f.bone!('wpnR', new THREE.Vector3())!; return { d: s.distanceTo(w), p: tip(f) }; }, ready = at(0.98), shot = at(1.14), again = at(1.9);
    expect(ready.p.z).toBeGreaterThan(1); expect(Math.abs(ready.p.x)).toBeLessThan(0.45); expect(shot.d).toBeGreaterThan(ready.d + 0.15); expect(again.d).toBeLessThan(ready.d + 0.03);
  });
  it('verschwindet beim Eingraben und bricht von unten hervor', () => {
    const top = (f: ReturnType<typeof createFigure>) => Math.max(...['head', 'chest', 'hips', 'handR', 'handL', 'footR', 'footL'].map((b) => f.bone!(b, new THREE.Vector3())!.y));
    expect(top(play('snow_lurker', 'slam', 'sn_dive', [0.55, 0.35, 0.05], 0.9, (t) => -2 * Math.min(1, Math.max(0, (t - 0.55) / 0.35))))).toBeLessThan(-0.3);
    const up = (t: number) => play('snow_lurker', 'spawn', 'sn_erupt', [0.85, 0.25, 0.8], t, (q) => -2 * (1 - Math.min(1, Math.max(0, (q - 0.85) / 0.25))));
    expect(top(up(0.15))).toBeLessThan(0); expect(up(0.7).bone!('head', new THREE.Vector3())!.y).toBeLessThan(0); const out = up(1.1); expect(out.bone!('hips', new THREE.Vector3())!.y).toBeGreaterThan(0.6); expect(up(1.9).bone!('footL', new THREE.Vector3())!.y).toBeLessThan(0.3);
  });
});
