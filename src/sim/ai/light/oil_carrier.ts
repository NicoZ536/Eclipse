/** Ölträger: wirft Öllachen. Berührt sie Licht oder Feuer, brennen sie 5 s lang, und zwar für alle, auch für seine eigenen Leute. */
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { Abilities, reg } from '../../registry';
import { foe } from '../../../data/enemies/abilities';
import { isLit } from '../../world/beam';
import { brain, press } from '../enemies';
import { area } from '../kit';
import { keepDistance, requestSlot, retreat, sidestep, use } from '../tactics';
import { cone, enemy, res } from './kit';

/** Halbmesser, Liegezeit, Vorwarnung und Dauer des Brands, Verlust der eigenen Leute je halbe Sekunde, Lachen je Träger */
export const OIL = { r: 2.2, life: 14, arm: 0.9, burn: 5, own: 0.02, max: 3 } as const;
/** Feuer der Helden, das Öl entzündet */ const SPARKS = new Set(['burning_ground', 'firebomb', 'oil_fire']);
function soak(w: World, z: Zone) {
  if (z.t < (z.mem.next ?? 0)) return; z.mem.next = z.t + 0.25; for (const h of w.query(z.x, z.z, OIL.r, (b) => b.team !== z.team)) w.status(h, 'slow', 0.5);
  if (isLit(w, z.x, z.z) || [1, 3, 5].some((k) => isLit(w, z.x + Math.sin(k) * OIL.r * 0.8, z.z + Math.cos(k) * OIL.r * 0.8)) || w.state.zones.some((q) => q !== z && q.t >= q.arm && SPARKS.has(q.look) && dist(q.x, q.z, z.x, z.z) < OIL.r + 1.6)) ignite(w, z);
}
export function ignite(w: World, z: Zone) {
  if (z.mem.done) return; z.mem.done = true; w.emit({ type: 'fx', fx: 'oil_ignite', x: z.x, z: z.z, r: OIL.r, element: 'fire' }); const p: number = z.mem.power;
  w.spawnZone({ look: 'oil_fire', element: 'fire', team: z.team, ownerId: z.ownerId, x: z.x, z: z.z, rot: z.rot, shape: { k: 'circle', r: OIL.r }, arm: OIL.arm, life: OIL.burn, tags: ['aoe', 'fire'], mem: { every: 0.5, spec: { amount: p * 0.32, flat: true, element: 'fire', unblockable: true, tags: ['aoe', 'zone'], status: [{ id: 'burn', dur: 2, value: p * 0.025 }] }, onTick: scorch } });
}
function scorch(w: World, z: Zone) { if (z.t < (z.mem.next ?? 0)) return; z.mem.next = z.t + 0.5; for (const b of w.query(z.x, z.z, OIL.r, (x) => x.team === z.team && !x.boss && !x.midboss)) w.damage(null, b, { amount: b.stats.maxHp * OIL.own, flat: true, element: 'fire', dot: true }); }
export function puddle(w: World, a: Actor, x: number, z: number): Zone {
  const own = w.state.zones.filter((q) => q.look === 'oil_puddle' && q.ownerId === a.id && !q.mem.done); if (own.length >= OIL.max) own[0]!.mem.done = true;
  return w.spawnZone({ look: 'oil_puddle', element: 'physical', team: a.team, ownerId: a.id, x, z, rot: (a.id * 2.4) % 6.28, shape: { k: 'circle', r: OIL.r }, life: OIL.life, tags: ['mark', 'oil'], mem: { power: a.stats.power, onTick: soak } });
}
reg(Abilities,
  foe('oc_throw', 'Öl werfen', 9.5, 0.8, 4, { anim: 'throw', aim: 'point', telegraph: null, move: 0, recover: 0.8, onActive: ({ w, a, aimX, aimZ }) => { w.emit({ type: 'fx', fx: 'oil_throw', x: a.x, z: a.z, r: 0.5, element: 'physical', x2: aimX, z2: aimZ }); area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: 1.9 }, look: 'oil_splash', element: 'physical', arm: 0.9, dmg: 0.9, status: [{ id: 'slow', dur: 2 }], mem: { onArm: (w2: World, z: Zone) => { puddle(w2, a, z.x, z.z); } } }); } }),
  foe('oc_ladle', 'Schöpfkelle', 2.2, 0.6, 2, { recover: 0.6, hits: [cone(2.6, 1.8, 0.95, { knockback: 1.4 })] }),
);
enemy('oil_carrier', 'Ölträger', 'Er bringt seit hundert Jahren Lampenöl zum Turm. Geh aus seinen Öllachen heraus, bevor das Turmlicht kommt, denn dann brennen sie.', 'lost', 'ranged', { hp: 404, power: 29, speed: 2.7, radius: 0.55, scale: 1.08, poise: 46, xp: 22, abilities: ['oc_ladle', 'oc_throw'], sense: 14, keep: 6.5, cost: 3, resist: res({ poison: 0.3, fire: -0.5 }) });
brain('oil_carrier', (c) => {
  if (c.gap < 2 && requestSlot(c) && use(c, 'oc_ladle', [0.7, 1.4])) return; if (sidestep(c, false)) return; if (requestSlot(c, true) && use(c, 'oc_throw', [1, 2])) return;
  if (c.gap < 2.5) { if (!retreat(c)) press(c, 1.5); return; } keepDistance(c);
});
