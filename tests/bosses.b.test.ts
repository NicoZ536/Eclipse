/** Aschefürst und Herz der Eclipse: jede Aktion hat eigene Bewegung und eigenes Effektrezept, der Schlag sitzt im aktiven Fenster. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import { Abilities, Enemies } from '../src/sim/registry';
import { qualityFor } from '../src/render/quality';
import { createFigure, figureModel } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { BOSSES_B, CAST_FX } from '../src/render/fx/recipes/bossesB';

const IDS = ['ash_tyrant', 'eclipse_heart'] as const, abilities = (id: string) => Enemies.get(id as never)!.abilities.map((x) => Abilities.get(x)!);
/** Spielt eine Aktion in Echtzeit und liefert je Bild die Lage von Waffenspitze, Händen und Kopf */
function play(id: string, ability: string) {
  const d = Abilities.get(ability)!, dur = d.windup + d.active + d.recover, S = 1 / 60, act = { id: ability, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 };
  const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, boss: { id, phase: 1, phases: 3, transition: 0 }, action: null, anim: { clip: 'idle', t: 0, dur: 1, seq: 1 } } as unknown as Actor, f = createFigure(a, qualityFor('medium'));
  for (let i = 0; i < 40; i++) { a.anim.t += S; f.update(a, S, null); }
  a.anim = { clip: d.anim, t: 0, dur, seq: 2 } as Actor['anim']; a.action = act as unknown as Actor['action']; const out: { t: number; tip: THREE.Vector3; r: THREE.Vector3; l: THREE.Vector3; head: THREE.Vector3 }[] = [];
  for (let t = S; t < dur; t += S) { act.t = a.anim.t = t; act.phase = t < d.windup ? 'windup' : t < d.windup + d.active ? 'active' : 'recover'; f.update(a, S, null); const at = (s: 'weaponTip' | 'hand' | 'offhand' | 'head') => f.socket(s, new THREE.Vector3()).clone(); out.push({ t, tip: at('weaponTip'), r: at('hand'), l: at('offhand'), head: at('head') }); }
  f.dispose(); return { d, frames: out };
}
const speed = (p: THREE.Vector3[]) => p.map((v, i) => (i ? v.distanceTo(p[i - 1]!) * 60 : 0));

describe('Bosse Teil B', () => {
  for (const id of IDS) {
    it(`${id}: jede Aktion hat eigene Bewegung und Effektrezept`, () => {
      const m = figureModel(id, null, 1).moves!; expect(BOSSES_B.has(id)).toBe(true); const ids = abilities(id).map((d) => d.id); expect(ids.length).toBeGreaterThan(9);
      expect(ids.filter((x) => !m[x])).toEqual([]); expect(ids.filter((x) => !CAST_FX[x])).toEqual([]); for (const k of ['intro', 'phase', 'stagger']) expect(m[k], k).toBeTruthy();
    });
    it(`${id}: am Ende des Ausholens steht jede Aktion anders da`, () => {
      const poses = abilities(id).map((d) => { const { frames } = play(id, d.id), q = frames.filter((x) => x.t < d.windup - 0.1).at(-1)!, h = frames.find((x) => x.t > d.windup + d.active * 0.6)!; return { id: d.id, v: [q.r, q.l, q.head, h.r, h.l, h.head] }; }), same: string[] = [];
      for (let i = 0; i < poses.length; i++) for (let j = 0; j < i; j++) { const e = Math.max(...poses[i]!.v.map((p, n) => p.distanceTo(poses[j]!.v[n]!))); if (e < 0.3) same.push(`${poses[i]!.id} = ${poses[j]!.id} (${e.toFixed(2)})`); } expect(same).toEqual([]);
    }, 60000);
  }
  it('der Hammer des Fürsten ist im aktiven Fenster am tiefsten und davor am schnellsten', () => {
    expect(figureModel('ash_tyrant', null, 1).moves!['at_forge:slam']).toBeTruthy();
    for (const id of ['at_hammer', 'at_hammer_chain', 'at_fissures']) {
      const { d, frames } = play('ash_tyrant', id), v = speed(frames.map((f) => f.tip)), blow = v.slice(0, frames.filter((f) => f.t < d.windup + d.active).length), fast = frames[blow.indexOf(Math.max(...blow))]!.t, hit = frames.filter((f) => f.t >= d.windup && f.t <= d.windup + d.active), low = Math.min(...hit.map((f) => f.tip.y)), high = Math.max(...frames.filter((f) => f.t < d.windup).map((f) => f.tip.y));
      expect(fast, `${id} schnellster Augenblick`).toBeGreaterThan(d.windup - 0.2); expect(Math.max(...v.slice(blow.length)), `${id} danach nicht wuchtiger`).toBeLessThan(Math.max(...blow) * 1.25); expect(high - low, `${id} Fallhöhe`).toBeGreaterThan(2.2); expect(low, `${id} am Boden`).toBeLessThan(1);
    }
  }, 60000);
  it('die Schläge des Herzens treffen im aktiven Fenster', () => {
    for (const id of ['eh_lash', 'eh_thorns', 'eh_rifts', 'eh_echo_guardian']) { const { d, frames } = play('eclipse_heart', id), a = speed(frames.map((f) => f.r)), b = speed(frames.map((f) => f.l)), v = a.map((x, i) => Math.max(x, b[i]!)), fast = frames[v.indexOf(Math.max(...v))]!.t; expect(fast, id).toBeGreaterThan(d.windup - 0.2); expect(fast, id).toBeLessThan(d.windup + d.active + 0.05); }
  }, 60000);
});
