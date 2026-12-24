/** Springt oder stößt ein Gegner vor, bleibt seine Warnfläche am Boden liegen, und genau dort trifft er. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { AbilityDef } from '../src/contracts/defs';
import type { Actor, Shape } from '../src/contracts/sim';
import type { GameSession } from '../src/contracts/app';
import { createTelegraphs } from '../src/render/fx/telegraphs';
import type { FxKit } from '../src/render/fx/types';
import { createWorldUniforms } from '../src/render/core/world';
import { tryCast, updateActions } from '../src/sim/combat/actions';
import { moveActors } from '../src/sim/movement';
import { Abilities, Enemies } from '../src/sim/registry';
import { arenaWorld, hero } from './ai.bot';

const DT = 1 / 60;
/** weiteste Stelle der Form vor dem Angreifer */
const tip = (s: Shape) => (s.k === 'rect' ? (s.offset ?? 0) + s.l : s.k === 'circle' ? (s.offset ?? 0) + s.r : s.r);
/** alle Vorstöße der Gegner, deren Treffer an ihnen selbst hängen */
const leaps = Abilities.all().filter((d) => d.slot === 'enemy' && d.lunge && d.telegraph !== null && d.hits?.some((h) => h.origin !== 'aim'));

/** wer den Angriff beherrscht; sonst irgendein Gegner */
const owner = (id: string) => Enemies.all().find((e) => e.abilities.includes(id))?.id ?? 'lost';
/** Führt den Angriff aus und zeichnet je Schritt zwei Zwischenbilder. `late`: Die Anzeige kommt erst mitten im Sprung dazu. */
function play(d: AbilityDef, late = false) {
  const w = arenaWorld({ seed: 2, r: 34 }), p = hero(w, 'guardian', 1), a = w.spawnEnemy(owner(d.id), 40, 26, { level: 1 }); p.stats.maxHp = p.hp = a.stats.maxHp = a.hp = 1e9; a.x = a.px = 40; a.z = a.pz = 26; a.facing = a.pf = 0; p.x = 40; p.z = 26 + Math.min(d.range, 12);
  const scene = new THREE.Scene(), tex = { texture: new THREE.Texture() }, kit = { ctx: { scene, u: createWorldUniforms(), tex: { sprites: tex, detail: tex }, heightAt: () => 0 }, danger: () => {} } as unknown as FxKit, fx = createTelegraphs(kit), g = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
  expect(tryCast(w, a, d.id, p.x, p.z, p.id), d.id).toBe(true); const act = a.action!, drawn: { x: number; z: number; rot: number }[] = [], hits: { x: number; z: number; shape: Shape }[] = []; let moved = 0, from: Actor | null = null;
  for (let i = 0; i < 400 && a.action === act; i++) {
    a.px = a.x; a.pz = a.z; a.pf = a.facing; const n = act.hit; updateActions(w, DT); for (let k = n; k < act.hit; k++) if (d.hits![k]!.origin !== 'aim') hits.push({ x: a.x, z: a.z, shape: d.hits![k]!.shape });
    if (act.phase === 'active' && !from) from = { ...a }; moveActors(w, DT); w.state.tick++; w.state.time += DT; if (from) moved = Math.max(moved, Math.hypot(a.x - from.x, a.z - from.z));
    if (late && act.t < act.windup + act.active * 0.3) continue;
    for (const alpha of [0.35, 0.85]) { fx.update!(DT / 2, { alpha, state: { tick: w.state.tick, actors: [a], zones: [] } } as unknown as GameSession, new THREE.PerspectiveCamera()); if (act.phase === 'active' && !hits.length && g.instanceCount) { const q = g.attributes.iPos!; drawn.push({ x: q.getX(0), z: q.getZ(0), rot: q.getW(0) }); } }
  }
  fx.dispose!(); return { drawn, hits, moved, aim: act.aim };
}

describe('Warnfläche beim Sprung', () => {
  it('gibt es bei vielen Gegnern', () => { expect(leaps.length).toBeGreaterThan(30); for (const id of ['lost_lunge', 'sl_leap', 'pl_throw', 'dr_grab']) expect(leaps.some((d) => d.id === id), id).toBe(true); });
  it.each(leaps.map((d) => [d.id, d] as const))('%s: liegt still und deckt den Treffer', (_, d) => {
    const { drawn, hits, moved, aim } = play(d); expect(moved).toBeGreaterThan(0.3); expect(hits.length).toBeGreaterThan(0);
    for (const o of drawn) { expect(Math.hypot(o.x - drawn[0]!.x, o.z - drawn[0]!.z)).toBeLessThan(0.02); expect(o.rot).toBeCloseTo(drawn[0]!.rot, 3); }
    if (!drawn.length) return; /* trifft sofort beim Absprung */ const h = hits[0]!, o = drawn[0]!, ahead = (h.x - o.x) * Math.sin(aim) + (h.z - o.z) * Math.cos(aim);
    expect(ahead + tip(h.shape), 'trifft nicht hinter der Fläche').toBeLessThan(tip(d.telegraph ?? h.shape) + 0.12);
  });
  it('wer mitten im Sprung dazukommt, sieht sie am selben Ort', () => { for (const id of ['pl_throw', 'sl_leap']) { const d = Abilities.get(id), full = play(d).drawn[0]!, late = play(d, true).drawn; expect(late.length).toBeGreaterThan(1); for (const o of late) expect(Math.hypot(o.x - full.x, o.z - full.z), id).toBeLessThan(0.45); } });
});
