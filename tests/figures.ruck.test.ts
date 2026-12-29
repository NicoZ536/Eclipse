import './packs.all'; import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';
import { createFigure } from '../src/render/figures';
import { bakeMove } from '../src/render/figures/anim/clips';
import type { Clip } from '../src/render/figures/anim/pose';
import type { Move } from '../src/render/figures/anim/strikes';
import { type BoneState } from '../src/render/figures/anim/biped';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS, type EnemyId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';

/** Nichts darf in einem einzigen Bild umspringen, was davor und danach fast stillsteht: Hände, Waffen und Unterarme aller Bosse, jede Fähigkeit, Phase und Fassung bei 60 Bildern je Sekunde. */
const LIMBS = [B.handR, B.wpnR, B.foreR, B.handL, B.wpnL, B.foreL], NAMES = ['Hand R', 'Waffe R', 'Unterarm R', 'Hand L', 'Waffe L', 'Unterarm L'], DT = 1 / 60;
/** größter Einzelsprung: Weg (m, Figurenmaß) und Drehung (rad) */ const STEP = 0.4, TURN = 1.1, /** größtes Tempo, mit dem eine Waffe dem Leib ausweicht (rad/s) */ DODGE = 52;
/** Hier schnellt die linke Hand mit Absicht von der Sehne */ const SNAPS = new Set(['tw_aim', 'tw_snap']);
interface Inner { S: BoneState; time: number; gestAt: number; stirAt: number; stance: Float32Array; quad: boolean; pick: (kind: string, list: readonly Move[]) => Clip }
interface Trail { p: THREE.Vector3; q: THREE.Quaternion; step: number[]; turn: number[] }

function jumps(id: EnemyId): string[] {
  const e = Enemies.get(id), out: string[] = []; 
  for (const act of e.abilities) for (let phase = 1; phase <= (e.boss ? e.boss.phases.length + 1 : 2); phase++) for (let nr = 0, fans = 1; nr < fans; nr++) {
    const d = Abilities.get(act), T = d.windup + d.active + d.recover, a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, hp: 100, statuses: [], boss: e.boss ? { id, phase, phases: 3, transition: 0 } : null, midboss: e.boss ? undefined : { id, phase, phases: 2, transition: 0 }, scale: e.scale, radius: e.radius, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor;
    const f = createFigure(a, qualityFor('low')), g = f as unknown as Inner; if (g.quad) { f.dispose(); return out; } g.time = 10; g.pick = (_k, l) => { fans = Math.max(fans, l.length); return bakeMove(l[nr % l.length]!, g.stance, g.quad); };
    const still = () => { g.gestAt = g.stirAt = 1e9; f.update(a, DT, null); }; for (let i = 0; i < 40; i++) still();
    a.action = { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']; a.anim = { clip: d.anim, t: 0, dur: T, seq: 2 };
    const S = g.S, trail = LIMBS.map((b): Trail => ({ p: S.p[b]!.clone(), q: S.q[b]!.clone(), step: [0, 0, 0], turn: [0, 0, 0] })); let dodge = 0;
    for (let t = DT, n = 0; t < T + 0.3; t += DT, n++) {
      if (t < T) { a.anim.t = a.action!.t = t; a.action!.phase = t < d.windup ? 'windup' : t < d.windup + d.active ? 'active' : 'recover'; } else if (a.action) { a.action = null; a.anim = { clip: 'idle', t: 0, dur: 0, seq: 3 }; }
      still(); dodge = Math.max(dodge, S.swayR.length() || 0, S.swayL.length() || 0);
      trail.forEach((w, i) => {
        const b = LIMBS[i]!; w.step = [w.step[1]!, w.step[2]!, w.p.distanceTo(S.p[b]!)]; w.turn = [w.turn[1]!, w.turn[2]!, w.q.angleTo(S.q[b]!)]; w.p.copy(S.p[b]!); w.q.copy(S.q[b]!); if (n < 3) return;
        const lone = (l: number[], most: number) => l[1]! > most && l[1]! > 2.2 * Math.max(l[0]!, l[2]!); if (!lone(w.step, STEP) && !lone(w.turn, TURN)) return; if (SNAPS.has(act) && i > 2) return;
        out.push(`${id} ${act} Phase ${phase} Fassung ${nr}: ${NAMES[i]} bei ${Math.round((t - DT - d.windup) * 1000)} ms um ${w.step[1]!.toFixed(2)} m und ${w.turn[1]!.toFixed(2)} rad`);
      });
    }
    if (dodge > DODGE) out.push(`${id} ${act} Phase ${phase} Fassung ${nr}: Waffe weicht mit ${dodge.toFixed(0)} rad/s aus`); f.dispose();
  }
  return out;
}

describe('Bosse: Hände und Waffen springen nie um', () => {
  for (const id of [...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS] as EnemyId[]) it(id, () => { expect(jumps(id)).toEqual([]); }, 30000);
});
