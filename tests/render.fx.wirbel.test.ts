/** Kreisende Schwünge großer Gegner liegen tief genug, dass ihre Spur in der Schrägsicht auf der Warnfläche bleibt. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { SimEvent } from '../src/contracts/sim';
import { createEventFx } from '../src/render/fx/events';
import type { FxKit } from '../src/render/fx/types';
import { Abilities, Enemies } from '../src/sim/registry';

/** Höhe jeder Kreisspur (mindestens ein halber Kreis um den Gegner), die eine Fähigkeit zeichnet */
function rings(defId: string, ability: string) {
  const seen: number[] = [], tex = { texture: new THREE.Texture() }, d = Enemies.get(defId as never), A = Abilities.get(ability);
  const ctx = new Proxy({ scene: new THREE.Scene(), tex: { sprites: tex, detail: tex }, u: { uHero: { value: new THREE.Vector4() }, uFocus: { value: new THREE.Vector4() } }, heightAt: () => 0, figure: () => undefined, lights: { hold() {}, flash() {} } } as Record<string, unknown>, { get: (t, k: string) => t[k] ?? (() => {}) });
  const forms = new Proxy({}, { get: () => () => {} }), kit = new Proxy({ ctx, forms, slash: (_x: number, y: number, _z: number, _dir: number, r: number, arc: number) => { if (arc >= Math.PI && r > 2) seen.push(y); } } as Record<string, unknown>, { get: (t, op: string) => t[op] ?? (() => {}) }) as unknown as FxKit;
  const a = { id: 2, team: 'foes', kind: 'enemy', defId, x: 0, y: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, facing: 0, radius: d.radius, scale: d.scale, statuses: [], stats: { maxHp: 100 }, dead: false, action: { id: ability, phase: 'active', t: 0, windup: A.windup, active: A.active, recover: A.recover, aim: 0, aimX: 0, aimZ: 2 } };
  const s = { localId: 1, alpha: 1, state: { actors: [a], projectiles: [], zones: [], pickups: [], setup: {}, run: {}, boss: null }, map: { rooms: [] }, setup: {}, run: {} } as unknown as GameSession, fx = createEventFx(kit);
  fx.update?.(0.016, s, new THREE.PerspectiveCamera()); fx.handle?.({ type: 'cast', actorId: 2, ability, phase: 'active', x: 0, z: 0, aim: 0 } as unknown as SimEvent, s); for (let i = 0; i < 40; i++) fx.update?.(0.025, s, new THREE.PerspectiveCamera());
  return seen;
}
const WHIRLS = Enemies.all().flatMap((e) => e.abilities.map((x) => [e.id, x] as const)).filter(([, x]) => { const d = Abilities.get(x); return ['spin', 'sweep'].includes(d.anim) && d.hits?.some((h) => h.shape.k === 'ring' || h.shape.k === 'circle'); });

describe('Wirbel der Gegner', () => {
  it('der Kettenwirbel des Kettenmeisters zeichnet seine Spur', () => expect(rings('chain_master', 'cm_whirl').length).toBeGreaterThan(0));
  it.each(WHIRLS)('%s %s: Kreisspur höchstens 1,35 m über dem Boden', (id, x) => { for (const y of rings(id, x)) expect(y).toBeLessThan(1.36); });
});
