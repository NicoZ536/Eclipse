/** Wärter aus Heiligtum und Aschelande: Grenzen, Waffe vorn im Bild des Treffers, sichtbare Verwandlung, Eigenheiten der Regeln. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import type { GameSession } from '../src/contracts/app';
import type { AnimClip, WardenId } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';

const IDS = ['bath_warden', 'boat_warden', 'forge_warden', 'kiln_warden'] as const satisfies readonly WardenId[], V = () => new THREE.Vector3();
type Fig = ReturnType<typeof createFigure>;
interface Play { clip: AnimClip; act: string; time: [number, number, number]; t: number; phase?: number; session?: GameSession; dead?: boolean; each?: (f: Fig, t: number) => void }
/** Spielt eine Aktion bis zur Zeit t nach ihrem Beginn */
function play(id: WardenId, { clip, act, time: [windup, active, recover], t, phase = 1, session, dead = false, each }: Play): Fig {
  const a = { ...IDLE_ACTOR, id: 7, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: { id, phase, phases: 2, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('high')), dt = 1 / 60;
  for (let i = 0; i < 60; i++) f.update(a, dt, session ?? null);
  if (act === 'phase') a.boss!.phase = 2; a.dead = dead; a.anim = { clip, t: 0, dur: windup + active + recover, seq: 2 }; a.action = dead ? null : ({ id: act, phase: 'windup', t: 0, windup, active, recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']);
  for (let k = 1; k <= Math.round(t / dt); k++) { a.anim.t += dt; if (a.action) a.action.t += dt; f.update(a, dt, session ?? null); each?.(f, k * dt); } return f;
}
const at = (f: Fig, n: string) => f.bone!(n, V())!, tip = (f: Fig) => f.socket('weaponTip', V());

describe('Wärter (Heiligtum, Aschelande)', () => {
  it.each(IDS)('%s bleibt in seinen Grenzen', (id) => { const m = figureModel(id, null, 1); expect((m.geometry.userData.body as number) / 3).toBeLessThanOrEqual(20000); expect(m.rig.names.length).toBeLessThan(128); expect(m.key).toBe(id); });
  it.each(IDS)('%s hat zu jeder Fähigkeit eine eigene Bewegung', (id) => { const m = figureModel(id, null, 1); for (const k of ['intro', 'phase']) expect(m.moves?.[k], k).toBeTruthy(); for (const k of ['stagger', 'death', 'leap', 'channel', ...Enemies.get(id).abilities.map((x) => Abilities.get(x).anim)] as AnimClip[]) expect(m.clips?.[k], k).toBeTruthy(); });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, act, z, low] of [['bath_warden', 'bw_ladle', 1.5, 0.8], ['bath_warden', 'bw_smash', 1.5, 0.5], ['boat_warden', 'bo_jab', 2, 1.5], ['boat_warden', 'bo_swing', 1.8, 1.5], ['kiln_warden', 'kw_poke', 2, 1.4], ['kiln_warden', 'kw_rake', 1.6, 0.7]] as const) {
      const d = Abilities.get(act), p = tip(play(id, { clip: d.anim as AnimClip, act, time: [d.windup, d.active, d.recover], t: d.windup })); expect(p.z, `${act} reicht vor`).toBeGreaterThan(z); expect(Math.abs(p.x), `${act} zielt nach vorn`).toBeLessThan(d.anim === 'sweep' ? 1.25 : 0.6); expect(p.y, `${act} Höhe`).toBeLessThan(low);
    }
  });
  it('lässt die Kettenpeitsche im Bild des Treffers am Ziel ankommen', () => {
    for (const [act, z, low] of [['sg_lash', 3, 1.2], ['sg_crack', 2.7, 0.7]] as const) { const d = Abilities.get(act), p = at(play('forge_warden', { clip: d.anim as AnimClip, act, time: [d.windup, d.active, d.recover], t: d.windup }), 'x_glied16'); expect(p.z, act).toBeGreaterThan(z); expect(Math.abs(p.x), act).toBeLessThan(0.7); expect(p.y, act).toBeLessThan(low); }
    const d = Abilities.get('sg_whirl'), seen = new Set<number>(); let far = 9; play('forge_warden', { clip: 'spin', act: 'sg_whirl', time: [d.windup, d.active, d.recover], t: d.windup + 0.45, each: (f, t) => { if (t < d.windup) return; const p = at(f, 'x_glied16'); far = Math.min(far, Math.hypot(p.x, p.z)); seen.add(Math.floor(((Math.atan2(p.x, p.z) + Math.PI) / (2 * Math.PI)) * 4)); } }); expect(far, 'Kreis bleibt weit').toBeGreaterThan(1.5); expect(seen.size, 'Kette fährt ganz herum').toBeGreaterThanOrEqual(4);
  });
  it('reißt die Kette nicht vom Griff ab', () => { let gap = 0; play('forge_warden', { clip: 'dash', act: 'sg_drive', time: [0.95, 0.8, 0.8], t: 2.5, each: (f) => { gap = Math.max(gap, at(f, 'x_glied0').distanceTo(at(f, 'wpnR'))); for (let i = 1; i < 17; i++) gap = Math.max(gap, at(f, 'x_glied' + i).distanceTo(at(f, 'x_glied' + (i - 1)))); } }); expect(gap).toBeLessThan(0.45); });
  it('setzt den Kessel vor sich auf und nimmt ihn wieder auf den Rücken', () => { const d = Abilities.get('kw_kettle'), k = (t: number) => at(play('kiln_warden', { clip: 'slam', act: 'kw_kettle', time: [d.windup, d.active, d.recover], t }), 'x_kessel'), down = k(d.windup), back = k(d.windup + d.active + d.recover); expect(down.z).toBeGreaterThan(0.8); expect(down.y).toBeLessThan(0.75); expect(back.z).toBeLessThan(0.3); expect(back.y).toBeGreaterThan(1.1); });
  it('bricht im eigenen Loch bis zur Brust ein, sonst nicht', () => {
    const s = { localPlayerId: 0, state: { time: 0, actors: [], interactables: [], zones: [{ look: 'warden_sunk', ownerId: 7 }] } } as unknown as GameSession, fall = (session?: GameSession, t = 1.6) => play('boat_warden', { clip: 'stagger', act: 'stagger', time: [0, 0, 4], t, ...(session ? { session } : {}) }), sunk = fall(s);
    expect(at(sunk, 'chest').y).toBeLessThan(0.55); expect(at(sunk, 'head').y, 'Kopf bleibt oben').toBeGreaterThan(0.5); for (const h of ['handL', 'handR']) { expect(at(sunk, h).y, 'Hand liegt auf dem Rand').toBeGreaterThan(-0.12); expect(at(sunk, h).y).toBeLessThan(0.4); } expect(at(fall(), 'chest').y).toBeGreaterThan(0.6); expect(at(fall(s, 3.98), 'chest').y, 'steigt wieder heraus').toBeGreaterThan(0.6);
  });
  it.each(IDS)('%s verändert sich im Phasenwechsel', (id) => {
    const part = { bath_warden: 'x_eis1', boat_warden: 'x_eis2', forge_warden: 'x_glut3', kiln_warden: 'x_zunge1' }[id], scale = (t: number) => { const f = play(id, { clip: 'roar', act: 'phase', time: [0, 0, 3.2], t }) as unknown as { S: { s: Float32Array } }; return f.S.s[figureModel(id, null, 1).rig.id(part)]!; };
    expect(scale(0.4)).toBeLessThan(0.1); expect(scale(3.1)).toBeGreaterThan(0.5);
  });
  it.each(IDS)('%s bleibt im Tod über dem Boden und sinkt zusammen', (id) => { const f = play(id, { clip: 'death', act: '', time: [0, 0, 3.4], t: 3.6, dead: true }), h = at(f, 'head'); expect(h.y).toBeGreaterThan(0.5); expect(h.y).toBeLessThan(1.6); for (const b of ['handL', 'handR', 'hips', 'wpnR']) expect(at(f, b).y, b).toBeGreaterThan(-0.02); });
});
