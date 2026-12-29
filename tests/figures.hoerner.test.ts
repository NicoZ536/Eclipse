/** Gefallener Wächter: Seine Hörner und die lange Klinge kommen sich in keiner Fähigkeit und keiner Szene länger als einen Augenblick in die Quere. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import { createFigure } from '../src/render/figures';
import { bakeMove } from '../src/render/figures/anim/clips';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { Abilities, Enemies } from '../src/sim/registry';

const ID = 'fallen_guardian', DT = 1 / 60, /** Anteil der Bilder, in denen ein Horn in der Klinge steckt */ MOST = 0.05;
const SCENES: Record<string, [number, string]> = { intro: [2.6, 'roar'], phase: [3.2, 'roar'], stagger: [3.6, 'stagger'], death: [3.4, 'death'] };

function share(act: string, phase: number, nr: number): { part: number; fans: number } {
  const e = Enemies.get(ID), scene = SCENES[act], d = scene ? { windup: 0, active: 0, recover: scene[0], anim: scene[1] } : Abilities.get(act), T = d.windup + d.active + d.recover; let fans = 1;
  const a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: ID, stats: { maxHp: 100 }, hp: 100, statuses: [], scale: e.scale, radius: e.radius, boss: { id: ID, phase, phases: 3, transition: 0 }, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor;
  const f = createFigure(a, qualityFor('medium')) as any; f.time = 10; f.pick = (_k: string, l: readonly never[]) => { fans = Math.max(fans, l.length); return bakeMove(l[nr % l.length]!, f.stance, f.quad); };
  const g = f.model.geometry as THREE.BufferGeometry, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), S = f.S, grip = f.model.rig.at('wpnR')[2], head = new Map<string, THREE.Vector3>(), blade = new THREE.Box3();
  for (let i = 0; i < P.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; const b = J.getComponent(i, k), v = new THREE.Vector3().fromBufferAttribute(P, i); if (b === B.head) head.set(v.toArray().map((x) => Math.round(x / 0.02)).join(), v); else if (b === B.wpnR && v.z > grip + 0.35) blade.expandByPoint(v); }
  const step = () => { f.gestAt = f.stirAt = 1e9; f.update(a, DT, null); }; for (let i = 0; i < 40; i++) step();
  if (act === 'death') a.dead = true; else a.action = { id: act, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']; a.anim = { clip: d.anim, t: 0, dur: T, seq: 2 } as Actor['anim'];
  const q = new THREE.Vector3(), turn = new THREE.Quaternion(); let hit = 0, all = 0;
  for (let t = DT; t < T; t += DT) {
    a.anim.t = t; if (a.action) { a.action.t = t; a.action.phase = t < d.windup ? 'windup' : t < d.windup + d.active ? 'active' : 'recover'; } step(); all++; turn.copy(S.q[B.wpnR]).invert();
    for (const v of head.values()) { q.copy(v).sub(S.rest[B.head]).applyQuaternion(S.q[B.head]).add(S.p[B.head]).sub(S.p[B.wpnR]).applyQuaternion(turn).add(S.rest[B.wpnR]); if (blade.containsPoint(q)) { hit++; break; } }
  }
  f.dispose(); return { part: hit / all, fans };
}

describe('Hörner und Klinge', () => {
  it.each([...Enemies.get(ID).abilities, ...Object.keys(SCENES)])('%s', (act) => { for (let phase = 1; phase <= 3; phase++) for (let nr = 0, fans = 1; nr < fans; nr++) { const r = share(act, phase, nr); fans = r.fans; expect(r.part, `Phase ${phase}, Fassung ${nr}`).toBeLessThan(MOST); } }, 30000);
});
