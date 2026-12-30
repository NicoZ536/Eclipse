/**
 * Kapitänin Runa. Phase 1: Säbel und Befehle. Phase 2: Das Deck kippt und zieht alle mit. Phase 3: Nebel liegt auf dem Deck, nur an den
 * Signallichtern sieht man etwas. Im Nebel greifen die Ertrunkenen zu, und Runa ist dort kaum zu treffen: Man lockt sie ins Licht.
 */
import type { EffectDef } from '../../../contracts/defs';
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { isGroup } from '../../party';
import { aliveHeroes } from '../util';
import { area } from '../kit';
import { clearOrder, giveOrder } from '../orders';
import { passive } from './captain';
import { arenaPoint, defineBoss, type Boss } from './core';

/** So lange brennt ein Licht an einer Stelle */ const BURN = 17;
/** Sekunden im Nebel, bis eine Hand zugreift */ const GRASP = 2.6;
const lamps = (w: World, a: Actor): Zone[] => w.state.zones.filter((z) => z.ownerId === a.id && z.look === 'signal_light');
export const lightsFor = (w: World) => 2 + ((w.state.run.sea?.lit.length ?? 0) > 2 ? 1 : 0);
export const inLight = (w: World, a: Actor, p: { x: number; z: number }, slack = 0) => lamps(w, a).some((z) => z.t >= z.arm && dist(z.x, z.z, p.x, p.z) < (z.shape as { r: number }).r + slack);
export const cloak: EffectDef = { id: 'fog_cloak', incoming: ({ w, a }) => (a.mem.fog && !inLight(w, a, a, 0.8) ? 0.55 : 1) };

function shine(b: Boss) {
  const { w, a, m } = b, have = lamps(w, a), want = lightsFor(w); if (have.length >= want || b.now < (m.lampAt ?? 0)) return; m.lampAt = b.now + 1.5; m.lampN = (m.lampN ?? 0) + 1;
  for (let k = 0; k < 6; k++) { const p = arenaPoint(b, m.lampN * 2.4 + k * 1.1, b.arena.r * 0.52); if (have.some((z) => dist(z.x, z.z, p.x, p.z) < 8)) continue; w.spawnZone({ look: 'signal_light', element: 'fire', team: 'heroes', ownerId: a.id, x: p.x, z: p.z, shape: { k: 'circle', r: isGroup(w) ? 4.8 : 4.2 }, arm: 0.8, life: BURN + want * 3 * w.rng.next(), tags: ['mark', 'safe'] }); return; }
}
function fog(b: Boss) {
  const { w, a, m } = b; shine(b); const lit = lamps(w, a); if (b.now > (m.orderAt ?? 0)) { m.orderAt = b.now + 0.5; if (lit.length) giveOrder(w, { kind: 'safe', points: lit.map((z) => ({ x: z.x, z: z.z, r: 4 })), r: 4, dur: 0.8, by: a.id }); }
  const lost = (m.lost ??= {}) as Record<string, number>;
  for (const h of aliveHeroes(w)) { if (inLight(w, a, h, 0.3)) { lost[h.id] = 0; continue; } if ((lost[h.id] = (lost[h.id] ?? 0) + b.dt) < GRASP) continue; lost[h.id] = 0.6; area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: 1.7 }, look: 'fog_hands', element: 'shadow', arm: 0.95, dmg: 0.85, status: [{ id: 'slow', dur: 1.5 }] }); }
}
const calm = (w: World, a: Actor) => { a.mem.tilt = null; clearOrder(w); };

defineBoss({
  id: 'fleet_captain',
  keep: 1.7, rest: [[1.1, 1.8], [0.9, 1.5], [0.8, 1.4]], speed: [1, 1.15, 1.15], arena: [0, 1, 2], eclipse: [0.1, 0.2, 0.35],
  moves: [
    { id: 'fc_saber', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['fc_lunge'] : []) }, { id: 'fc_lunge', w: 4, min: 1.5 }, { id: 'fc_salvo', w: 3.5, max: 99 }, { id: 'fc_board', w: 3, max: 99, when: (b) => !b.m.tilt },
    { id: 'fc_tilt', w: 7, phases: [2], max: 99 }, { id: 'fc_crew', w: 2.5, phases: [2], max: 99, when: (b) => !b.m.tilt }, { id: 'fc_fogstep', w: 6, phases: [3], max: 99 },
  ],
  onPhase(b) { calm(b.w, b.a); },
  onSettle(b) {
    if (b.phase !== 3) return; const { w, a, m, arena } = b; m.fog = true; passive(a, cloak); w.spawnZone({ look: 'deck_fog', element: 'shadow', team: 'foes', ownerId: a.id, x: arena.x, z: arena.z, shape: { k: 'circle', r: arena.r }, life: 1e5, tags: ['mark', 'arena'] });
    for (const p of w.players) w.toast(p.id, 'Der Nebel kommt! Bleibt an den Signallichtern und lockt Runa zu euch ins Licht.', 'info');
  },
  onLeave: calm, onEnd: calm,
  tick(b) {
    const { w, m } = b, t = m.tilt; if (m.fog) fog(b); if (!t) return; if (b.now > t.until) { m.tilt = null; return; }
    for (const h of aliveHeroes(w)) { h.kx += Math.sin(t.dir) * t.pull * b.dt; h.kz += Math.cos(t.dir) * t.pull * b.dt; }
  },
});
