/** Karhaz' Soldaten: Grenzen je Figur, eigene Umrisse, Waffe am Ziel im Bild des Treffers, Gerät folgt der Handlung. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import type { AnimClip, SoldierId } from '../src/contracts/ids';
import { SOLDIER_IDS } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { MODELS } from '../src/render/figures/models';
import { Abilities } from '../src/sim/registry';
import { testModels } from './figures.helper';

const MEN = SOLDIER_IDS.filter((id) => id !== 'war_hound') as SoldierId[], V = () => new THREE.Vector3();
/** Spielt eine Fähigkeit mit ihren wirklichen Zeiten bis `t` Sekunden nach dem Auslösen; `then` läuft weiter in Ruhe */
function play(id: SoldierId, act: string, t: number, then = 0, /** sieht jedes Bild, Zeit ab dem Auslösen */ watch?: (f: ReturnType<typeof createFigure>, t: number) => void) {
  const d = Abilities.get(act), dt = 1 / 60, L = d.windup + d.active + d.recover, a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('high'));
  for (let i = 0; i < 40; i++) f.update(a, dt, null); a.anim = { clip: d.anim as AnimClip, t: 0, dur: L, seq: 2 }; a.action = { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action'];
  for (let k = 0; k < Math.round((d.windup + t) / dt); k++) { a.anim.t += dt; a.action!.t += dt; f.update(a, dt, null); watch?.(f, a.action!.t - d.windup); } if (then) { a.action = null; a.anim = { clip: 'idle', t: 0, dur: 0, seq: 3 }; for (let k = 0; k < then / dt; k++) f.update(a, dt, null); } return f;
}
const tip = (f: ReturnType<typeof createFigure>) => f.socket('weaponTip', V()), scaleOf = (f: ReturnType<typeof createFigure>, id: SoldierId, bone: string) => (f as unknown as { S: { s: Float32Array } }).S.s[figureModel(id, null, 1).rig.id(bone)]!;

testModels(MEN);
describe('Soldaten', () => {
  it.each(MEN)('%s bleibt in seinen Grenzen', (id) => { const m = figureModel(id, null, 1); expect(MODELS[id]).toBeDefined(); expect((m.geometry.userData.body as number) / 3).toBeLessThanOrEqual(7000); expect(m.rig.chains.length).toBeLessThanOrEqual(8); expect(m.rig.names.length).toBeLessThan(64); });
  it('steht aufrecht, anders als die Verlorenen', () => { const lean = (id: string) => { const a = { ...IDLE_ACTOR, kind: 'enemy', defId: id, stats: { maxHp: 100 }, hp: 100 } as unknown as Actor, f = createFigure(a, qualityFor('high')); for (let i = 0; i < 60; i++) f.update(a, 1 / 60, null); const h = f.bone!('head', V())!, p = f.bone!('hips', V())!; return Math.atan2(h.z - p.z, h.y - p.y); }, bent = lean('lost'); for (const id of MEN) { expect(lean(id), id).toBeLessThan(0.16); expect(lean(id), id).toBeLessThan(bent - 0.15); } });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, act, z, x] of [['sol_pike', 'pike_thrust', 2.4, 0.5], ['sol_pike', 'pike_lunge', 2.4, 0.5], ['sol_medic', 'medic_knife', 0.8, 0.6], ['sol_sapper', 'sapper_hammer', 1, 0.6], ['sol_sapper', 'sapper_stakes', 1, 0.6]] as const) { const p = tip(play(id, act, 0)); expect(p.z, `${act} reicht vor`).toBeGreaterThan(z); expect(Math.abs(p.x), `${act} geht geradeaus`).toBeLessThan(x); }
    expect(tip(play('sol_sapper', 'sapper_hammer', 0.05)).y).toBeLessThan(0.5); expect(play('sol_shield', 'shield_shove', 0).socket('offhand', V()).z).toBeGreaterThan(0.6); expect(play('sol_crossbow', 'xbow_kick', 0).bone!('footR', V())!.z).toBeGreaterThan(0.5);
  });
  it('lässt die Pike beim Ausholen auf das Ziel zeigen', () => { for (const t of [-0.25, -0.12]) { const f = play('sol_pike', 'pike_lunge', t), p = tip(f), h = f.socket('hand', V()); expect((p.z - h.z) / p.distanceTo(h)).toBeGreaterThan(0.9); } });
  it('spannt die Armbrust erst mit dem Nachladen', () => {
    const drawn = (f: ReturnType<typeof createFigure>) => f.bone!('x_string', V())!.distanceTo(f.bone!('wpnR', V())!), before = drawn(play('sol_crossbow', 'xbow_bolt', -0.05)), after = play('sol_crossbow', 'xbow_bolt', 0.3, 0.5); expect(drawn(after)).toBeGreaterThan(before + 0.15); expect(scaleOf(after, 'sol_crossbow', 'x_bolt')).toBeLessThan(0.1); const d = Abilities.get('xbow_reload'); expect(drawn(play('sol_crossbow', 'xbow_reload', d.active))).toBeLessThan(before + 0.03);
  });
  it('hat die Hand leer, solange der Haken fliegt, und streckt die Kette im Hieb', () => { expect(scaleOf(play('sol_hook', 'hook_throw', 0.15), 'sol_hook', 'wpnR')).toBeLessThan(0.1); expect(scaleOf(play('sol_hook', 'hook_throw', 0.2, 0.6), 'sol_hook', 'wpnR')).toBe(1); expect(scaleOf(play('sol_hook', 'hook_lash', 0.02), 'sol_hook', 'x_hieb')).toBeGreaterThan(0.6); expect(scaleOf(play('sol_hook', 'hook_lash', -0.4), 'sol_hook', 'x_hieb')).toBeLessThan(0.1); });
  it('trommelt im Antreiben mit beiden Händen und kniet beim Aufrichten', () => {
    // Eine Figur Bild für Bild: Der Wirbel beginnt je Figur an anderer Stelle, Einzelbilder verschiedener Figuren verfehlen den Schlag manchmal
    const beat: number[][] = []; play('sol_drum', 'drum_march', 1.06, 0, (f, t) => { if (t >= 0.5) beat.push(['handR', 'handL'].map((hand) => f.bone!(hand, V())!.y)); }); for (const [k, hand] of ['handR', 'handL'].entries()) { const y = beat.map((r) => r[k]!); expect(Math.max(...y) - Math.min(...y), hand).toBeGreaterThan(0.08); }
    const f = play('sol_medic', 'medic_raise', 1.5); expect(f.bone!('hips', V())!.y).toBeLessThan(0.65); expect(f.bone!('handR', V())!.y).toBeLessThan(0.6);
  });
});
