/** Die Höhen in crowns.ts passen zum echten Modell: Sonst steht ein Kopf hinter der Bossleiste, ohne dass die Kamera davon weiß */
import './packs.all';
import './modelle.dateien';
import { afterEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS, type EnemyId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { crownOf } from '../src/render/crowns';
import { createFigure } from '../src/render/figures';
import type { BoneState } from '../src/render/figures/anim/biped';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import type { FigureModel } from '../src/render/figures/model';
import { qualityFor } from '../src/render/quality';
import { Rng } from '../src/core/rng';
import { Enemies } from '../src/sim/registry';

afterEach(() => { vi.restoreAllMocks(); });
/** Jede Figur beginnt ihr Atmen und Wiegen an einer gewürfelten Stelle. Hier kommen die Würfe der Reihe nach, sonst fiele mal diese, mal jene durch. */
const STARTS = Array.from({ length: 6 }, (_, i) => i + 1);
/** Höchster Punkt von Kopf, Krone und Geweih im Stand (m) */
function top(id: EnemyId, phase: number, start: number): number {
  const rng = new Rng(start); vi.spyOn(Math, 'random').mockImplementation(() => rng.next());
  const e = Enemies.get(id), state = { id, phase, phases: 3, transition: 0 }, a = { ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, hp: 100, stats: { maxHp: 100 }, statuses: [], boss: e.boss ? state : null, midboss: e.boss ? undefined : state, scale: e.scale, radius: e.radius, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor;
  const f = createFigure(a, qualityFor('low')), { model, S } = f as unknown as { model: FigureModel; S: BoneState }; (f as unknown as { time: number }).time = 10; for (let i = 0; i < 90; i++) f.update(a, 1 / 60, null);
  const g = model.geometry, at = g.getAttribute('position'), bone = g.getAttribute('skinIndex'), head = model.rig.id('head'), on = new Set([head]), v = new THREE.Vector3(); model.rig.parent.forEach((p, i) => { if (on.has(p)) on.add(i); });
  let y = 0; for (let i = 0; i < at.count; i++) { const b = bone.getX(i); if (!on.has(b) || S.s[b]! < 0.1) continue; v.fromBufferAttribute(at, i).sub(S.rest[b]!).multiplyScalar(S.s[b]!).applyQuaternion(S.q[b]!).add(S.p[b]!); y = Math.max(y, v.y); }
  const high = y * f.root.scale.x; f.dispose(); return high;
}

it.each([...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS])('%s ragt so hoch auf wie angegeben', (id) => {
  const e = Enemies.get(id), said = crownOf({ defId: id, scale: e.scale }), real = Math.max(...Array.from({ length: e.boss ? e.boss.phases.length + 1 : 2 }, (_, i) => STARTS.map((s) => top(id, i + 1, s))).flat());
  expect(said).toBeGreaterThan(real - 0.1); expect(said).toBeLessThan(real + 0.45);
});
