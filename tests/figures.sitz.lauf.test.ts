/** Getragenes bleibt in Bewegung an seiner Stelle des Körpers: Stehen, Laufen, Rollen, Angriff, Jubel. */
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor, FigureLook } from '../src/contracts/sim';
import { CLASS_IDS, CLASS_WEAPONS, type AnimClip } from '../src/contracts/ids';
import '../src/data/items';
import { createFigure, figureModel, forgetModel } from '../src/render/figures';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import type { V3 } from '../src/render/figures/core/rig';
import { BUILDS } from '../src/render/figures/gear/wear';
import type { BodyFit } from '../src/render/figures/gear/frames';
import { importedFile, importedSettled } from '../src/render/imported';
import { qualityFor } from '../src/render/quality';
import { at, body, PLACES, put, type Piece } from './figures.sitz.kit';
import { readFile } from 'node:fs/promises';

const CLIPS: AnimClip[] = ['idle', 'run', 'dodge', 'attack1', 'victory'], SUITS = ['rampart', 'court', 'goad', 'shell'];
const web = globalThis.fetch;
globalThis.fetch = async (from, init) => { const name = /\/([\w.@#-]+\.bin)(\?|$)/.exec(String(from))?.[1]; return name ? new Response(new Uint8Array(await readFile(new URL(`../src/render/imported/data/${name}`, import.meta.url)))) : web(from, init); };
for (const id of CLASS_IDS) importedFile(id);
while (!CLASS_IDS.every(importedSettled)) await new Promise((r) => setTimeout(r, 20));
globalThis.fetch = web;

interface Bones { p: THREE.Vector3[]; q: THREE.Quaternion[]; s: ArrayLike<number> }
describe('Schwere Trachten', () => {
  for (const id of CLASS_IDS) it(`${id}: höchstens 14.000 Dreiecke in der Spielansicht`, () => {
    for (const suit of ['coral', 'banner', 'iceweave']) {
      const m = figureModel(id, { weapon: CLASS_WEAPONS[id][0]!, armorTier: 5, weaponTier: 5, tint: '#5a3fa0', gear: { helm: `a_helm_${suit}`, chest: `a_chest_${suit}`, gloves: `a_gloves_${suit}`, legs: 'a_legs_iceweave', boots: 'a_boots_shutter' } }, 0.95);
      expect((m.geometry.userData.body as number) / 3, suit).toBeLessThanOrEqual(14_000); forgetModel(m);
    }
  }, 60_000);
});
const v = new THREE.Vector3();
/** Punkt mit seinen Knochen in die Haltung bringen */
function posed(S: Bones, rest: readonly number[], p: V3, bones: readonly number[], share: readonly number[]): V3 {
  const out: V3 = [0, 0, 0]; bones.forEach((b, k) => { const w = share[k]!; if (!w) return; v.set(p[0] - rest[b * 3]!, p[1] - rest[b * 3 + 1]!, p[2] - rest[b * 3 + 2]!).multiplyScalar(S.s[b]!).applyQuaternion(S.q[b]!).add(S.p[b]!); out[0] += v.x * w; out[1] += v.y * w; out[2] += v.z * w; }); return out;
}
for (const id of CLASS_IDS) describe(`Bewegung am ${id}`, () => {
  const d = body(id), look: FigureLook = { weapon: CLASS_WEAPONS[id][0]!, armorTier: 2, weaponTier: 2, tint: '#5a3fa0' };
  const actor = { ...IDLE_ACTOR, kind: 'player', defId: id, look, stats: { maxHp: 100 }, hp: 100 } as unknown as Actor, f = createFigure(actor, qualityFor('high')) as RiggedFigure, rig = f.model.rig, ids = d.bones!.map((b) => rig.id(b)), rest = rig.pos;
  const poses: { name: string; S: Bones }[] = [];
  for (const clip of CLIPS) { actor.anim = { clip, t: 0, dur: 0.8, seq: poses.length + 1 }; actor.action = clip === 'attack1' ? ({ id: 't', phase: 'windup', t: 0, windup: 0.3, active: 0.15, recover: 0.35, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as Actor['action']) : null; for (let i = 0; i < 48; i++) { actor.anim.t += 1 / 60; if (actor.action) actor.action.t += 1 / 60; if (clip === 'run') f.root.position.z += 0.08; f.update(actor, 1 / 60, null); if (i % 12 === 11) { const S = f.S as unknown as Bones; poses.push({ name: `${clip} ${i}`, S: { p: S.p.map((p) => p.clone()), q: S.q.map((q) => q.clone()), s: Array.from(S.s) } }); } } }
  /** Körperpunkte, an denen ein Punkt des Stücks anliegt, mit ihrem Abstand */
  const near = (p: V3, own: ReadonlySet<number>, enough = 0.6): [number, number][] => { const out: [number, number][] = []; for (let i = 0; i < d.n; i++) { let share = 0; for (let k = 0; k < 4; k++) if (own.has(d.skinIndex[i * 4 + k]!)) share += d.skinWeight[i * 4 + k]!; if (share < enough) continue; const q = Math.hypot(d.position[i * 3]! - p[0], d.position[i * 3 + 1]! - p[1], d.position[i * 3 + 2]! - p[2]); if (q < 0.035) out.push([i, q]); } return out.sort((a, b) => a[1] - b[1]).slice(0, 8); };
  for (const place of PLACES) if (place.name !== 'Rücken') it(place.name, () => {
    const skirt = BUILDS[id].skirt, leg = place.limb === 'shin' && !!skirt && !skirt.long; // Stiefel liegen am Bein an, nicht am Rock darüber
    const moved: number[] = []; let worst = '', most = 0;
    for (const suit of SUITS) {
      const slot = place.slot, { piece, fit }: { piece: Piece; fit: BodyFit } = put(id, d, slot, `a_${slot}_${suit}`, place.draw), pairs: [number, [number, number][]][] = [];
      for (let i = 0; i < piece.P.length / 3; i += 7) { const p = at(piece.P, i), b = near(p, fit.shell(place.limb === 'shin' && BUILDS[id].skirt ? 'bare' : place.limb, place.two && rig.names[piece.skin[i * 4]!]!.endsWith('R') ? -1 : 1).own, leg ? 0.9 : 0.6); if (b.length) pairs.push([i, b]); }
      const four = [0, 1, 2, 3], carried = (S: Bones, i: number) => posed(S, rest, at(piece.P, i), four.map((k) => piece.skin[i * 4 + k]!), four.map((k) => piece.weight[i * 4 + k]!)), skin = (S: Bones, b: number) => posed(S, rest, at(d.position, b), four.map((k) => ids[d.skinIndex[b * 4 + k]!]!), four.map((k) => d.skinWeight[b * 4 + k]!));
      // Es genügt, dass einer der Nachbarn bei ihm bleibt: An einer Achsel gehen sie von selbst auseinander
      for (const { name, S } of poses) for (const [i, list] of pairs) { const a = carried(S, i); let off = 1; for (const [b, was] of list) { const q = skin(S, b); off = Math.min(off, Math.abs(Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]) - was)); } if (off > most) { most = off; worst = `${suit} ${name}`; } moved.push(off); }
    }
    // In der Achsel und zwischen den Beinen eines Rocks dehnt sich der Körper selbst
    const limit = place.name === 'Schulter' ? 0.04 : (place.limb === 'thigh' || place.limb === 'shin') && skirt && !leg ? 0.05 : 0.02;
    moved.sort((a, b) => a - b); expect(moved.length).toBeGreaterThan(500); const share = (k: number) => moved[Math.floor((moved.length - 1) * k)]!;
    expect(share(0.95), `rutscht (${worst})`).toBeLessThan(limit);
  }, 60_000);
  it('Figur wieder frei', () => { f.dispose(); });
});
