/** Messgerät für Warnflächen: spielt einen Angriff gegen einen Helden auf festem Platz und meldet, wann der Platz angesagt war und wann er getroffen wurde. */
import '../src/sim/content';
import type { AbilityDef } from '../src/contracts/defs';
import type { EnemyId } from '../src/contracts/ids';
import type { Actor, Shape } from '../src/contracts/sim';
import { warnShapes } from '../src/render/fx/telegraphs';
import { shapeHits, tryCast, updateActions } from '../src/sim/combat/actions';
import { updateProjectiles } from '../src/sim/combat/projectiles';
import { shapeReach } from '../src/sim/combat/shapes';
import { updateZones } from '../src/sim/combat/zones';
import { moveActors } from '../src/sim/movement';
import { Abilities, Enemies } from '../src/sim/registry';
import { arenaWorld, hero } from './ai.bot';

const DT = 1 / 60;
export interface Attack { foe: EnemyId; id: string; phase: number }
/** Alle Fähigkeiten der gewöhnlichen Gegner, der Zwischenbosse und der elf Hauptleute, je Phase */
export const ATTACKS: Attack[] = Enemies.all().filter((e) => !e.boss || e.id.startsWith('cap_')).flatMap((e) => e.abilities.flatMap((id) => (e.boss || e.midboss ? [1, 2] : [1]).map((phase) => ({ foe: e.id, id, phase }))));
export const defOf = (a: Attack): AbilityDef => Abilities.get(a.id);

/** Angesagt und getroffen in Sekunden seit Beginn der Handlung, -1 = nie; `by` = was getroffen hat */
export interface Outcome { warned: number; hit: number; by: 'hieb' | 'geschoss' | 'fläche' | '' }
export function stage({ foe, id, phase }: Attack) {
  const w = arenaWorld({ region: 'valtheris', seed: 3, r: 17 }), p = hero(w, 'guardian', 1), a = w.spawnEnemy(foe, 40, 30, { level: 1 }), d = Abilities.get(id), list = warnShapes(d), cx = w.map.arena!.x, cz = w.map.arena!.z - 9; p.stats.maxHp = 1e9; if (a.boss) a.boss.phase = phase; if (a.midboss) a.midboss.phase = phase;
  /** Held auf (x, z), vom Angreifer aus gerechnet; er schaut und zielt nach +z oder, mit `chase`, auf den Helden */
  const at = (x: number, z: number, chase = false): Outcome => {
    x += cx; z += cz; w.state.zones = []; w.state.projectiles = []; w.state.actors = w.state.actors.filter((b) => b === a || b === p);
    Object.assign(a, { x: cx, px: cx, z: cz, pz: cz, y: 0, facing: 0, pf: 0, vx: 0, vz: 0, kx: 0, kz: 0, action: null, cooldowns: {}, statuses: [], hp: a.stats.maxHp, stamina: 100, dead: false, mem: { alert: true, born: 1, next: 1e9, roomId: 0, homeX: cx, homeZ: cz } } satisfies Partial<Actor>);
    Object.assign(p, { x, px: x, z, pz: z, vx: 0, vz: 0, kx: 0, kz: 0, facing: 0, statuses: [], hp: 1e9, mem: {} } satisfies Partial<Actor>); w.grid.rebuild(w.state.actors);
    const out: Outcome = { warned: -1, hit: -1, by: '' }; if (!tryCast(w, a, id, chase ? x : cx, chase ? z : cz + 6, chase ? p.id : 0)) throw new Error(`${id} startet nicht`); const act = a.action!;
    const covers = (s: Shape, sx: number, sz: number, rot: number) => shapeHits(s, sx, sz, rot, x, z, p.radius);
    for (let t = 0; t < d.windup + d.active + 6 && out.hit < 0; t += DT) {
      if (a.action === act && act.phase !== 'recover') { if (out.warned < 0 && list.some((s) => covers(s.shape, s.aim ? act.aimX : cx + Math.sin(act.aim) * s.ahead, s.aim ? act.aimZ : cz + Math.cos(act.aim) * s.ahead, act.aim))) out.warned = t; }
      else if (!w.state.zones.length && !w.state.projectiles.length) break;
      if (out.warned < 0 && w.state.zones.some((q) => q.team === 'foes' && !q.tags.includes('mark') && covers(q.shape, q.x, q.z, q.rot))) out.warned = t;
      const full = p.hp; updateActions(w, DT); moveActors(w, DT); Object.assign(p, { x, z, kx: 0, kz: 0 }); w.grid.rebuild(w.state.actors); if (p.hp < full) out.by = 'hieb';
      updateProjectiles(w, DT); if (!out.by && p.hp < full) out.by = 'geschoss'; updateZones(w, DT); if (!out.by && p.hp < full) out.by = 'fläche'; w.state.tick++; w.state.time += DT; a.intent.cast = null; p.statuses = []; w.drain(); if (out.by) out.hit = t;
    }
    return out;
  };
  return { at, list, r: p.radius, near: a.radius + p.radius, far: Math.max(0, ...list.map((s) => s.ahead + shapeReach(s.shape))) };
}
