/** Prüfstand der Werkbank: dieselbe Lage zweimal rechnen und die Prüfsummen vergleichen. */
import type { ClassId, EnemyId, WeaponType } from '../src/contracts/ids';
import type { Actor, LevelMap } from '../src/contracts/sim';
import '../src/sim/content';
import { Abilities, Classes, Companions, Enemies } from '../src/sim/registry';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { tryCast } from '../src/sim/combat/actions';
import type { Applier, SimHost } from '../src/pack/section';
import { setupFor } from './helpers';

registry.Brains.add('probe_still', () => { /* steht */ });
export const host: SimHost = { registry };
export const mount = <T extends object>(a: Applier<T, SimHost>) => a.mount(host);
export function yard(seed = 7, regionId = 'woods'): LevelMap {
  const w = 64, h = 64, x = 32, z = 32, r = 22, solid = new Uint8Array(w * h).fill(1); for (let cz = 0; cz < h; cz++) for (let cx = 0; cx < w; cx++) if (Math.hypot(cx + 0.5 - x, cz + 0.5 - z) <= r) solid[cz * w + cx] = 0;
  return { regionId: regionId as 'woods', seed, w, h, solid, fill: new Uint8Array(w * h), ground: new Uint8Array(w * h), props: [], lights: [], interactables: [], gates: [], arena: { x, z, r }, rooms: [{ id: 0, type: 'boss', x, z, r, name: 'Hof', links: [], depth: 1, tags: [] }], spawn: { x, z: z + 6, facing: Math.PI } };
}
export function field(seed = 7, regionId = 'woods'): World {
  const w = new World({ regionId: regionId as 'woods', seed, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }, yard(seed, regionId)); w.mem.spawned = { 0: true }; return w;
}
export const hero = (w: World, cls: ClassId = 'guardian', o: { weapon?: WeaponType; level?: number } = {}): Actor => { const a = w.addPlayer(setupFor(cls, { level: o.level ?? 10, ...(o.weapon ? { weapon: o.weapon } : {}) })); a.stats.maxHp = a.hp = 5000; return a; };

/** Prüfsumme eines Schritts: alles, was das Spiel sieht, dazu der Speicher der Figuren, soweit er Daten sind */
export function sum(w: World, h = 2166136261): number {
  const s = JSON.stringify([w.state.time, w.state.actors, w.state.projectiles, w.state.zones, w.state.pickups, w.events], (k, v) => (typeof v === 'function' ? undefined : k === 'fx' && Array.isArray(v) ? v.length : k === 'def' ? undefined : v instanceof Map ? [...v] : v));
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0;
}
/** Wer setzt diese Fähigkeit ein? */
function owner(id: string): { kind: 'hero'; cls: ClassId; weapon?: WeaponType } | { kind: 'foe'; id: string } | { kind: 'mate'; id: string } {
  const d = Abilities.get(id); if (d.slot === 'companion') return { kind: 'mate', id: Companions.all().find((c) => c.abilities.includes(id))?.id ?? 'c_guardian' }; if (d.slot === 'enemy') return { kind: 'foe', id: Enemies.all().find((e) => e.abilities.includes(id))?.id ?? 'lost' };
  return { kind: 'hero', cls: d.classId ?? Classes.all()[0]!.id, ...(d.weapon ? { weapon: d.weapon } : {}) };
}
/** Setzt eine Fähigkeit zweimal ein und gibt die Prüfsummen aller Schritte zurück. `who` legt fest, wer sie einsetzt, wenn es eine Kopie ist. */
export function castSums(id: string, who = id, steps = 210): number[] {
  const o = owner(who), region = o.kind === 'foe' ? Enemies.get(o.id).midboss?.region ?? 'woods' : 'woods', w = field(11, region), p = hero(w, o.kind === 'hero' ? o.cls : 'guardian', o.kind === 'hero' && o.weapon ? { weapon: o.weapon } : {}), out: number[] = [];
  const foe = w.spawnEnemy((o.kind === 'foe' ? o.id : 'lost') as EnemyId, p.x, p.z - 3, { level: 5, roomId: 0 }), more = o.kind === 'foe' ? [] : [w.spawnEnemy('lost', p.x + 1.5, p.z - 4, { level: 5, roomId: 0 }), w.spawnEnemy('lost', p.x - 2, p.z - 5, { level: 5, roomId: 0 })];
  for (const a of [foe, ...more]) { a.stats.maxHp = a.hp = 1e5; a.mem.brain = 'probe_still'; a.mem.homeX = a.x; a.mem.homeZ = a.z; } const caster = o.kind === 'foe' ? foe : o.kind === 'mate' ? w.addCompanion(p.id, o.id as 'c_guardian', 5) : p, t = o.kind === 'foe' ? p : foe; if (o.kind === 'mate') caster.mem.brain = 'probe_still';
  caster.energy = caster.stats.maxEnergy = 500; caster.ult = 100; caster.facing = Math.atan2(t.x - caster.x, t.z - caster.z);
  for (let i = 0; i < steps; i++) { if (i === 5 || i === 120) { delete caster.cooldowns[id]; caster.energy = 500; caster.ult = 100; caster.action = null; tryCast(w, caster, id, t.x, t.z, t.id); } w.step(); out.push(sum(w)); w.drain(); if (w.state.run.phase !== 'active') break; }
  return out;
}
