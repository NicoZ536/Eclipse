/** Bosse und Bewohner des Nebelmeers: Grenzen, eigene Bewegung je Fähigkeit, Waffe im Bild des Treffers am Ziel, sichtbare Verwandlung je Phase, Eigenheiten. */
import './packs.all';
import './modelle.dateien';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { SEA_BOSS_IDS, type AnimClip, type BossId } from '../src/contracts/ids';
import { qualityFor } from '../src/render/quality';
import { createFigure, createNpcFigure, figureModel } from '../src/render/figures';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { npcFigure } from '../src/render/environment/objects/npc';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';
import '../src/render/environment'; // trägt die Figuren ein

const IDS = [...SEA_BOSS_IDS, 'fleet_captain'] as const satisfies readonly BossId[], FOLK = ['swantje', 'onno'] as const, V = () => new THREE.Vector3(), tris = (id: string) => (figureModel(id, null, 1).geometry.userData.body as number) / 3;
type Fig = ReturnType<typeof createFigure>;
interface Play { clip: AnimClip; act: string; time: [number, number, number]; t: number; phase?: number; to?: number; dead?: boolean; each?: (f: Fig, t: number) => void }
/** Spielt eine Aktion bis zur Zeit t nach ihrem Beginn; `to` = Phase, in die sie dabei wechselt */
function play(id: BossId, { clip, act, time: [windup, active, recover], t, phase = 1, to, dead = false, each }: Play): Fig {
  const a = { ...IDLE_ACTOR, id: 7, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: { id, phase, phases: 3, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('high')), dt = 1 / 60;
  for (let i = 0; i < 60; i++) f.update(a, dt, null); if (to) a.boss!.phase = to; a.dead = dead; a.anim = { clip, t: 0, dur: windup + active + recover, seq: 2 }; a.action = dead ? null : ({ id: act, phase: 'windup', t: 0, windup, active, recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']);
  for (let k = 1; k <= Math.round(t / dt); k++) { a.anim.t += dt; if (a.action) a.action.t += dt; f.update(a, dt, null); each?.(f, k * dt); } return f;
}
const ability = (id: BossId, act: string, more: Partial<Play> = {}) => { const d = Abilities.get(act); return play(id, { clip: d.anim as AnimClip, act, time: [d.windup, d.active, d.recover], t: d.windup, ...more }); };
const at = (f: Fig, n: string) => f.bone!(n, V())!, tip = (f: Fig) => f.socket('weaponTip', V()), scale = (f: Fig, id: string, n: string) => (f as unknown as { S: { s: Float32Array } }).S.s[figureModel(id, null, 1).rig.id(n)]!;

/** Jede Figur beginnt ihren Atem an einer zufälligen Stelle. Das hebt eine Waffe um bis zu 7 cm, und dieselbe Prüfung bestand mal und mal nicht. Hier atmen alle gleich. */
beforeAll(() => { vi.spyOn(Math, 'random').mockReturnValue(0.5); }); afterAll(() => { vi.restoreAllMocks(); });

describe('Bosse des Nebelmeers', () => {
  it.each(IDS)('%s bleibt in seinen Grenzen', (id) => { const m = figureModel(id, null, 1); expect(tris(id)).toBeLessThanOrEqual(22000); expect(tris(id)).toBeGreaterThan(9000); expect(m.rig.names.length).toBeLessThan(128); expect(m.key).toBe(id); });
  it.each(IDS)('%s hat zu jeder Fähigkeit eine eigene Bewegung', (id) => { const m = figureModel(id, null, 1); for (const k of ['intro', 'phase']) expect(m.moves?.[k], k).toBeTruthy(); for (const k of ['stagger', 'death', ...Enemies.get(id).abilities.map((x) => Abilities.get(x).anim)] as AnimClip[]) expect(m.clips?.[k], k).toBeTruthy(); });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, act, z, x, low] of [['net_master', 'nm_hook', 2, 0.6, 1.5], ['fog_ringer', 'fr_swing', 1.6, 1, 1.4], ['fog_ringer', 'fr_drop', 1.2, 0.5, 0.63 /* die Haltung schwankt mit dem Atem */], ['fog_ringer', 'fr_toll', 1.6, 1, 2.7], ['wreck_bosun', 'wb_chop', 1.6, 1, 1.5], ['wreck_bosun', 'wb_split', 1.4, 0.7, 0.7], ['wreck_bosun', 'wb_hail', 1.5, 1.1, 2], ['fleet_captain', 'fc_saber', 1.6, 1, 1.6], ['fleet_captain', 'fc_lunge', 2.2, 0.7, 1.8], ['fleet_captain', 'fc_fogstep', 1.5, 0.6, 1]] as const) {
      const p = tip(ability(id, act)); expect(p.z, `${act} reicht vor`).toBeGreaterThan(z); expect(Math.abs(p.x), `${act} zielt nach vorn`).toBeLessThan(x); expect(p.y, `${act} Höhe`).toBeLessThan(low);
    }
  });
  it('holt vor dem Treffer sichtbar aus', () => { for (const [id, act] of [['net_master', 'nm_hook'], ['fog_ringer', 'fr_toll'], ['wreck_bosun', 'wb_split'], ['fleet_captain', 'fc_saber']] as const) { const d = Abilities.get(act), a = tip(ability(id, act, { t: d.windup - 0.14 })), b = tip(ability(id, act)); expect(b.z - a.z, act).toBeGreaterThan(1); } });
  it('Sönke schwingt das Bleinetz in der Linken und wirft den Ballen im Bild der Auslösung', () => {
    const lead = at(ability('net_master', 'nm_swing'), 'x_blei'); expect(lead.z).toBeGreaterThan(1.1); expect(Math.abs(lead.x)).toBeLessThan(1); const d = Abilities.get('nm_net');
    expect(scale(ability('net_master', 'nm_net', { t: d.windup - 0.1 }), 'net_master', 'x_wurf')).toBeGreaterThan(0.9); expect(scale(ability('net_master', 'nm_net', { t: d.windup + 0.12 }), 'net_master', 'x_wurf')).toBeLessThan(0.1);
  });
  it('Gesche nimmt die Handglocke nur zum Läuten vom Gürtel', () => { const up = ability('fog_ringer', 'fr_rings'); expect(scale(up, 'fog_ringer', 'x_handglocke')).toBeGreaterThan(0.9); expect(scale(up, 'fog_ringer', 'x_glocke')).toBeLessThan(0.1); expect(at(up, 'handL').y).toBeGreaterThan(at(up, 'head').y); expect(scale(ability('fog_ringer', 'fr_swing'), 'fog_ringer', 'x_glocke')).toBeGreaterThan(0.9); });
  it('Harm zerschlägt das hochgeworfene Holz in der Luft', () => { const d = Abilities.get('wb_hail'), k = (t: number) => scale(ability('wreck_bosun', 'wb_hail', { t }), 'wreck_bosun', 'x_holz'); expect(k(d.windup * 0.6)).toBeGreaterThan(0.9); expect(k(d.windup + 0.1)).toBeLessThan(0.1); });
  it.each([['net_master', 'x_neu0'], ['net_master', 'x_flamme0'], ['fog_ringer', 'x_salz2'], ['fog_ringer', 'x_klang1'], ['wreck_bosun', 'x_spant0L'], ['fleet_captain', 'x_nebel1'], ['fleet_captain', 'x_licht'], ['fleet_captain', 'x_stern']] as const)('%s verwandelt sich im Phasenwechsel (%s)', (id, part) => {
    const k = (t: number) => scale(play(id, { clip: 'roar', act: 'phase', time: [0, 0, 3.2], t, to: 2 }), id, part); expect(k(0.05)).toBeLessThan(0.35); expect(k(3.1)).toBeGreaterThan(0.5);
  });
  it('Runa trägt den Nebelmantel erst in Phase 3', () => { const k = (phase: number, to: number) => scale(play('fleet_captain', { clip: 'roar', act: 'phase', time: [0, 0, 3.2], t: 3.1, phase, to }), 'fleet_captain', 'x_schwade2'); expect(k(1, 2)).toBeLessThan(0.1); expect(k(2, 3)).toBeGreaterThan(0.8); });
  it.each(IDS)('%s sinkt im Taumeln und im Tod zusammen und bleibt über dem Boden', (id) => { const stand = at(ability(id, Enemies.get(id).abilities[0]!, { t: 0 }), 'head').y; for (const dead of [false, true]) { const f = play(id, { clip: dead ? 'death' : 'stagger', act: 'stagger', time: [0, 0, 4], t: dead ? 3.7 : 1.6, dead }), h = at(f, 'head'); expect(h.y).toBeGreaterThan(0.5); expect(h.y).toBeLessThan(stand - 0.3); for (const b of ['handL', 'handR', 'hips', 'wpnR']) expect(at(f, b).y, b).toBeGreaterThan(-0.02); } });
});

describe('Bewohner der Inseln', () => {
  const live = (id: string) => { const f = createNpcFigure(id, qualityFor('high')); f.tick(1 / 60); return f as unknown as Pick<RiggedFigure, 'tick' | 'dispose'> & { S: { p: THREE.Vector3[] }; gesture: unknown; gestAt: number; time: number }; };
  it.each(FOLK)('%s: die Kennung findet die Figur, Umfang wie die übrigen Bewohner', (id) => { expect(npcFigure(id, qualityFor('low'))).not.toBeNull(); expect(figureModel('npc_' + id, null, 1).key).toBe('npc_' + id); expect(tris('npc_' + id)).toBeLessThan(tris('npc_brannoc')); expect(tris('npc_' + id)).toBeGreaterThan(4000); expect(figureModel('npc_' + id, null, 1).rig.names.length).toBeLessThan(128); });
  it.each(FOLK)('%s hat drei eigene Ruhegesten, sie laufen im Stand ab und führen zurück', (id) => {
    const rest = figureModel('npc_' + id, null, 1).rest!; expect(rest.length).toBeGreaterThanOrEqual(3); for (const m of rest) { expect(m.o!.dur!).toBeGreaterThan(2); expect(m.k.every((k) => k.u >= 0 && k.u <= 1)).toBe(true); }
    const f = live(id); f.gestAt = f.time; let n = 0; const low = V().setScalar(1e9), high = V().setScalar(-1e9); for (let i = 0; i < 500; i++) { f.tick(1 / 60); if (f.gesture) n++; for (const b of [B.head, B.handL, B.handR]) { const q = f.S.p[b]!; expect(Number.isFinite(q.x + q.y + q.z)).toBe(true); low.min(q); high.max(q); } } expect(n).toBeGreaterThan(60); f.dispose();
  });
});
