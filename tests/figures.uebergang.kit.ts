/** Übergänge zwischen zwei Handlungen in halben Bildschritten (120 je Sekunde): Fähigkeit auf Fähigkeit, Taumeln mitten im Ausholen und im Schlag, Phasenwechsel, Losgehen. */
import type * as THREE from 'three';
import type { EnemyId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import type { AbilityDef } from '../src/contracts/defs';
import { createFigure } from '../src/render/figures';
import type { BoneState } from '../src/render/figures/anim/biped';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { Abilities, Enemies } from '../src/sim/registry';

const DT = 1 / 120, /** größter Sprung eines einzelnen Bildes: Weg (m, Figurenmaß) und Drehung (rad) */ STEP = 0.31, TURN = 1.15;
const PARTS = { 'Hand R': B.handR, 'Waffe R': B.wpnR, 'Unterarm R': B.foreR, 'Hand L': B.handL, 'Waffe L': B.wpnL, 'Unterarm L': B.foreL, Kopf: B.head, Brust: B.chest, Hüfte: B.hips, 'Fuß R': B.footR, 'Fuß L': B.footL };
interface Trail { name: string; bone: number; p: THREE.Vector3; q: THREE.Quaternion; step: number[]; turn: number[] }
interface Inner { S: BoneState; quad: boolean; time: number; gestAt: number; stirAt: number }
type Way = 'folge' | 'taumeln' | 'taumeln im Schlag' | 'Wandlung' | 'losgehen';

export function leaps(id: EnemyId): string[] {
  const e = Enemies.get(id), last = e.boss ? e.boss.phases.length + 1 : 2, out: string[] = [];
  for (let phase = 1; phase <= last; phase++) for (const [k, first] of e.abilities.entries()) for (const way of ['folge', 'taumeln', 'taumeln im Schlag', 'Wandlung', 'losgehen'] as Way[]) {
    const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, hp: 100, stats: { maxHp: 100 }, statuses: [], boss: e.boss ? { id, phase, phases: 3, transition: 0 } : null, midboss: e.boss ? undefined : { id, phase, phases: 2, transition: 0 }, scale: e.scale, radius: e.radius, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor;
    const f = createFigure(a, qualityFor('low')), g = f as unknown as Inner; if (g.quad) { f.dispose(); return out; }
    g.time = 10; const S = g.S, now = Abilities.get(first), then = Abilities.get(e.abilities[(k + 1) % e.abilities.length]!); let seq = 1, time = 0, speed = 0;
    const trails = Object.entries(PARTS).map(([name, bone]): Trail => ({ name, bone, p: S.p[bone]!.clone(), q: S.q[bone]!.clone(), step: [0, 0, 0], turn: [0, 0, 0] }));
    const lone = (l: number[], most: number) => l[1]! > most && l[1]! > 2.2 * Math.max(l[0]!, l[2]!);
    const frame = () => {
      g.gestAt = g.stirAt = 1e9; f.root.position.z += speed * DT; f.update(a, DT, null); time += DT;
      for (const w of trails) {
        w.step = [w.step[1]!, w.step[2]!, w.p.distanceTo(S.p[w.bone]!)]; w.turn = [w.turn[1]!, w.turn[2]!, w.q.angleTo(S.q[w.bone]!)]; w.p.copy(S.p[w.bone]!); w.q.copy(S.q[w.bone]!);
        if (time > 0.1 && (lone(w.step, STEP) || lone(w.turn, TURN))) out.push(`${id} Phase ${phase}, ${now.id} ${way} ${then.id}: ${w.name} in ${a.action?.id ?? a.anim.clip} bei ${a.anim.t.toFixed(3)} s um ${w.step[1]!.toFixed(2)} m und ${w.turn[1]!.toFixed(2)} rad`);
      }
    };
    const act = (name: string, windup: number, active: number, recover: number, clip: string, until = 99) => {
      a.action = { id: name, phase: 'windup', t: 0, windup, active, recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as Actor['action']; a.anim = { clip, t: 0, dur: windup + active + recover, seq: ++seq } as Actor['anim'];
      for (let t = DT; t < Math.min(until, windup + active + recover); t += DT) { a.anim.t = a.action!.t = t; a.action!.phase = t < windup ? 'windup' : t < windup + active ? 'active' : 'recover'; frame(); }
    };
    const cast = (d: AbilityDef, until?: number) => act(d.id, d.windup, d.active, d.recover, d.anim, until), reel = () => act('stagger', 0, 0, 3, 'stagger', 0.8);
    for (let i = 0; i < 40; i++) frame();
    if (way === 'folge') { cast(now); cast(then, then.windup + 0.3); }
    else if (way === 'taumeln') { cast(now, now.windup * 0.8); reel(); }
    else if (way === 'taumeln im Schlag') { cast(now, now.windup + 0.08); reel(); cast(then, 0.6); }
    else if (way === 'Wandlung') { cast(now, now.windup * 0.6); (a.boss ?? a.midboss)!.phase = Math.min(last, phase + 1); act('phase', 0, 3.2, 0, 'roar'); cast(then, 0.5); }
    else { cast(now); a.action = null; a.anim = { clip: 'run', t: 0, dur: 0, seq: ++seq } as Actor['anim']; speed = 4; for (let t = 0; t < 0.6; t += DT) { a.anim.t += DT; frame(); } speed = 0; cast(then, 0.6); }
    f.dispose();
  }
  return out;
}
