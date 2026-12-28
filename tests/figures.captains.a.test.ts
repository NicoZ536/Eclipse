/** Hauptleute aus Wäldern, Valtheris und Heiligtum, Kriegshund, Fahne und Flasche: jede Fähigkeit hat ihre Bewegung, die Waffe ist im Auslösebild am Ziel, Phase 2 verändert die Gestalt. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import { Abilities, Enemies } from '../src/sim/registry';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { CAPTAINS_A } from '../src/render/figures/models/captains_a';
import { qualityFor } from '../src/render/quality';

const IDS = Object.keys(CAPTAINS_A), CAPS = IDS.filter((id) => id.startsWith('cap_')), S = 1 / 60;
const make = (id: string, phase = 1) => { const a: any = { ...IDLE_ACTOR, id: 7, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: id.startsWith('cap_') ? { id, phase, phases: 2, transition: 0 } : null, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, f: any = createFigure(a as Actor, qualityFor('medium')); return { a, f, step: (n: number, s: unknown = null) => { for (let i = 0; i < n; i++) { a.anim.t += S; if (a.action) a.action.t += S; f.update(a, S, s); } } }; };
const start = (a: any, x: string) => { const d = Abilities.get(x); a.anim = { clip: d.anim, t: 0, dur: d.windup + d.active + d.recover, seq: a.anim.seq + 1 }; a.action = { id: x, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; return d; };
const bone = (f: any, n: string): number => f.S.s[f.model.rig.id(n)], room = (over: object = {}) => ({ state: { zones: [], actors: [], players: [], mood: {}, time: 0, tick: 0, ...over } });

describe('Hauptleute A', () => {
  it('sechs Hauptleute, Hund und zwei Dinge; Budget, Auftritt und Wandlung', () => {
    expect([...IDS].sort()).toEqual(['cap_banner', 'cap_drummer', 'cap_ferryman', 'cap_houndmaster', 'cap_shield', 'cap_surgeon', 'tonic_flask', 'war_banner', 'war_hound']);
    for (const id of IDS) { const m = figureModel(id, null, 1), n = m.geometry.userData.body / 3; expect(n, id).toBeLessThan(CAPS.includes(id) ? 20000 : 7000 /* Vorgabe für Gegner; 6000 galt für den alten Bauplan des Hunds */); expect(m.key).toBe(id); if (CAPS.includes(id)) { for (const k of ['intro', 'phase']) expect(m.moves![k], `${id} ${k}`).toBeTruthy(); for (const k of ['stagger', 'death'] as const) expect(m.clips![k], `${id} ${k}`).toBeTruthy(); } }
  });
  it('jede Fähigkeit der Simulation hat eine eigene Bewegung unter ihrer Kennung', () => { for (const id of [...CAPS, 'war_hound']) { const l = Enemies.get(id as never).abilities; expect(l.length, id).toBeGreaterThan(1); for (const x of l) expect(figureModel(id, null, 1).moves![x], `${id} ${x}`).toBeTruthy(); } });
  it('bei jedem Treffer ist die Waffe vor der Figur', () => {
    const at = (id: string, x: string, sock: 'weaponTip' | 'offhand', far: number, wide = 0.5) => { for (const h of Abilities.get(x).hits ?? []) { const { a, f, step } = make(id); step(60); const d = start(a, x); step(Math.round((d.windup + h.at) / S)); const p = f.socket(sock, new THREE.Vector3()); expect(p.z, `${x} +${h.at} nach vorn`).toBeGreaterThan(far); expect(Math.abs(p.x), `${x} +${h.at} seitlich`).toBeLessThan(p.z * wide); f.dispose(); } };
    at('cap_houndmaster', 'rk_leash', 'weaponTip', 2.6); at('cap_banner', 'gl_pole', 'weaponTip', 2.8); at('cap_shield', 'bd_bash', 'offhand', 0.8); at('cap_shield', 'bd_gate', 'offhand', 0.7); at('cap_ferryman', 'im_pole', 'weaponTip', 2.4); at('cap_ferryman', 'im_sweep', 'weaponTip', 1.8, 0.8); at('cap_surgeon', 'vt_saw', 'weaponTip', 1.6); at('cap_surgeon', 'vt_scalpel', 'offhand', 0.8, 0.7);
  });
  it('Baldurs Tor liegt nach dem Schlag flach vor ihm', () => { const { a, f, step } = make('cap_shield'); step(60); const d = start(a, 'bd_gate'); step(Math.round((d.windup + 0.12) / S)); const q = f.S.q[f.model.rig.id('x_tor')], out = new THREE.Vector3(0, 0, 1).applyQuaternion(q), top = new THREE.Vector3(0, 1, 0).applyQuaternion(q); expect(out.y).toBeLessThan(-0.9); expect(top.z).toBeGreaterThan(0.9); f.dispose(); });
  it('Phase 2 verändert die Gestalt', () => {
    for (const [id, on, off] of [['cap_houndmaster', '', 'x_fell'], ['cap_banner', '', 'x_helm'], ['cap_shield', '', 'x_brett0'], ['cap_drummer', 'x_riss', 'x_schellen'], ['cap_ferryman', '', 'x_tang'], ['cap_surgeon', 'x_nadel0', 'x_inhalt0']] as const) { const one = make(id), two = make(id, 2); one.step(200); two.step(400); if (on) { expect(bone(one.f, on), id).toBeLessThan(0.05); expect(bone(two.f, on), id).toBeGreaterThan(0.9); } expect(bone(one.f, off), id).toBeGreaterThan(0.9); expect(bone(two.f, off), id).toBeLessThan(0.05); one.f.dispose(); two.f.dispose(); }
  });
  it('solange ihre Fahne steht, hält Gerlind den Säbel', () => {
    const { a, f, step } = make('cap_banner'), flag = { id: 9, defId: 'war_banner', ownerId: 7, dead: false, kind: 'enemy', x: 0, z: 0 }, w = room({ actors: [flag] }); step(20, room()); expect(bone(f, 'x_fahne')).toBeGreaterThan(0.9); expect(bone(f, 'x_saebel')).toBeLessThan(0.05);
    step(5, w); expect(bone(f, 'x_fahne')).toBeLessThan(0.05); expect(bone(f, 'x_saebel')).toBeGreaterThan(0.9); flag.dead = true; step(5, w); expect(bone(f, 'x_fahne')).toBeGreaterThan(0.9); f.dispose();
  });
  it('die Fahne kippt um, die Flasche zerspringt', () => {
    const b = make('war_banner'), t = make('tonic_flask'), tip = () => new THREE.Vector3(0, 1, 0).applyQuaternion(b.f.S.q[b.f.model.rig.id('x_mast')]).y; b.step(30); t.step(30); expect(tip()).toBeGreaterThan(0.98); expect(bone(t.f, 'x_flasche')).toBeGreaterThan(0.9); expect(bone(t.f, 'x_scherbe0')).toBeLessThan(0.05);
    for (const u of [b, t]) { u.a.dead = true; u.a.anim = { clip: 'death', t: 0, dur: 1, seq: 5 }; } t.step(12); expect(bone(t.f, 'x_flasche')).toBeLessThan(0.05); expect(bone(t.f, 'x_scherbe0')).toBeGreaterThan(0.5); b.step(80); expect(tip()).toBeLessThan(0.15); b.f.dispose(); t.f.dispose();
  });
});
