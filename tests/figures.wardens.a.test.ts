/** Wärter aus Mühle, Jägerhaus, Archiv und Glockenturm: jede Fähigkeit hat ihre Bewegung, die Waffe trifft im Auslösebild vorn, Phase 2 verändert die Gestalt. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import { Abilities, Enemies } from '../src/sim/registry';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { WARDENS_A } from '../src/render/figures/models/wardens_a';
import { qualityFor } from '../src/render/quality';

const IDS = Object.keys(WARDENS_A), S = 1 / 60;
const make = (id: string, phase = 1) => { const a: any = { ...IDLE_ACTOR, id: 7, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: { id, phase, phases: 2, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }, f: any = createFigure(a as Actor, qualityFor('medium')); return { a, f, step: (n: number, s: unknown = null) => { for (let i = 0; i < n; i++) { a.anim.t += S; if (a.action) a.action.t += S; f.update(a, S, s); } } }; };
const start = (a: any, id: string, anim: string, w: number, ac: number, r: number) => { a.anim = { clip: anim, t: 0, dur: w + ac + r, seq: a.anim.seq + 1 }; a.action = { id, phase: 'windup', t: 0, windup: w, active: ac, recover: r, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; };
const bone = (f: any, n: string): number => f.S.s[f.model.rig.id(n)];

describe('Wärter A', () => {
  it('vier Figuren, höchstens 20 000 Dreiecke, Auftritt und Wandlung eigen', () => {
    expect(IDS.sort()).toEqual(['archive_warden', 'belfry_warden', 'lodge_warden', 'mill_warden']);
    for (const id of IDS) { const m = figureModel(id, null, 1), n = m.geometry.userData.body / 3; expect(n, id).toBeLessThan(20000); expect(m.key).toBe(id); for (const k of ['intro', 'phase']) expect(m.moves![k], `${id} ${k}`).toBeTruthy(); for (const k of ['stagger', 'death'] as const) expect(m.clips![k], `${id} ${k}`).toBeTruthy(); }
  });
  it('jede Fähigkeit der Simulation hat eine eigene Bewegung', () => { for (const id of IDS) for (const x of Enemies.get(id as never).abilities) { const m = figureModel(id, null, 1); expect(m.moves![x] ?? m.clips![Abilities.get(x).anim], `${id} ${x}`).toBeTruthy(); } });
  it('im Auslösebild ist die Waffe vor der Figur', () => {
    for (const [id, x] of [['mill_warden', 'gu_swing'], ['mill_warden', 'gu_chain'], ['mill_warden', 'gu_slam'], ['lodge_warden', 'ul_jab'], ['lodge_warden', 'ul_sweep'], ['lodge_warden', 'ul_snare'], ['archive_warden', 'sm_staff'], ['archive_warden', 'sm_sweep'], ['belfry_warden', 'to_swing'], ['belfry_warden', 'to_slam']] as const) {
      const { a, f, step } = make(id), d = Abilities.get(x); step(60); start(a, x, d.anim, d.windup, d.active, d.recover); step(Math.round(d.windup / S)); const p = f.socket('weaponTip', new THREE.Vector3());
      expect(p.z, `${x} nach vorn`).toBeGreaterThan(1.3); expect(Math.abs(p.x), `${x} seitlich`).toBeLessThan(p.z * 0.55); if (x.endsWith('slam')) expect(p.y, `${x} am Boden`).toBeLessThan(0.55); f.dispose();
    }
  });
  it('Phase 2 verändert die Gestalt', () => {
    for (const [id, on, off] of [['mill_warden', 'x_zacken', 'x_platte0'], ['archive_warden', 'x_kalt', 'x_warm'], ['belfry_warden', 'x_glut', 'x_tuch0']] as const) { const one = make(id), two = make(id, 2); one.step(200); two.step(800); expect(bone(one.f, on), id).toBeLessThan(0.05); expect(bone(one.f, off), id).toBeGreaterThan(0.9); expect(bone(two.f, on), id).toBeGreaterThan(0.6); expect(bone(two.f, off), id).toBeLessThan(0.05); one.f.dispose(); two.f.dispose(); }
    const q = (p: number) => { const { f, step } = make('lodge_warden', p); step(400); const r = f.model.rig, b = f.S.q[r.id('x_zahn0a')].angleTo(f.S.q[r.id('x_zahn0b')]); f.dispose(); return b; }; expect(q(2) - q(1)).toBeGreaterThan(1.5);
  });
  it('der geworfene Mühlstein fehlt an der Kette, solange er rollt', () => {
    const { a, f, step } = make('mill_warden'), zones = [{ look: 'millstone', ownerId: a.id }], s = { state: { zones, actors: [], players: [] } }; step(60); expect(bone(f, 'x_stein')).toBeGreaterThan(0.9); a.anim = { clip: 'idle', t: 0, dur: 0, seq: 9 };
    f.model = { ...f.model }; expect(f.model.sense(a, s)).toBe(1); zones.length = 0; expect(f.model.sense(a, s)).toBe(0); f.dispose();
  });
});
