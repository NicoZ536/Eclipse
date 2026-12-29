/** Tjark, der Trommler: Der Takt läuft immer weiter, jeder vierte Schlag schickt eine Welle mit einer Lücke los. Der Takt selbst steht im Bosshirn. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { area, groundWave, shot } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { CAPTAINS } from '../hunts/captains';
import { bossDef, heavy } from './kit';

/** Abstand zweier Schläge je Phase */ export const BEAT = [1.1, 0.9] as const;
/** Breite der Lücke je Phase in Radiant */ export const GAP = [1.25, 1] as const;
/** Tempo der Welle in m/s, Dicke der Front */ const RUN = 9, FRONT = 1.1;

/** Trifft, wen die Front gerade erreicht. Die Fläche der Zone ist alles außer der Lücke. */
function roll(w: World, z: Zone, dt: number) {
  if (z.t - z.arm > 0.55 && z.tags.includes('danger')) z.tags = ['aoe', 'drum']; // Die Front ist vorbei, das Warnbild auch
  const a = w.actor(z.ownerId), r = (z.t - z.arm) * RUN, seen = (z.mem.seen ??= []) as number[]; if (z.shape.k !== 'cone') return;
  for (const h of w.heroes) {
    const d = dist(h.x, h.z, z.x, z.z); if (!w.isAlive(h) || seen.includes(h.id) || d > z.shape.r + h.radius || d > r + h.radius || d < r - FRONT - RUN * dt) continue;
    seen.push(h.id); let off = Math.atan2(h.x - z.x, h.z - z.z) - z.rot; off = Math.abs(((off + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (off > z.shape.arc / 2 - 0.08) continue;
    w.damage(a ?? null, h, { amount: z.mem.hurt as number, flat: true, element: 'physical', heavy: true, knockback: 2.2, unblockable: true, x: z.x, z: z.z, tags: ['aoe', 'zone', 'drum'] });
  }
}
/** Kündigt die Welle zwei Schläge vorher an; `gap` = Richtung der Lücke, `next` = Lücke einer zweiten Welle, die gleich danach angesagt wird. */
export function drumWave(w: World, a: Actor, gap: number, arm: number, open: number, next?: number): Zone {
  const r = Math.min(12, arenaOf(w, a).r + 1);
  return area(w, a, { x: a.x, z: a.z, rot: gap + Math.PI, shape: { k: 'cone', r, arc: Math.PI * 2 - open }, look: 'kettle_wave', element: 'physical', arm, life: (r + FRONT) / RUN, tags: ['danger', 'drum'], mem: { onTick: roll, hurt: a.stats.power * 0.62, onArm: (w2: World, z: Zone) => { w2.emit({ type: 'fx', fx: 'kettle_boom', x: z.x, z: z.z, r, element: 'physical', dir: gap }); w2.emit({ type: 'shake', x: z.x, z: z.z, power: 0.5 }); if (next !== undefined && !a.dead) drumWave(w2, a, next, 2, open); } } });
}

reg(Abilities,
  heavy('tj_mallet', 'Schlägelhieb', 3.6, 0.85, 2.4, { anim: 'attack1', turn: 2.2, active: 0.55, recover: 0.6, telegraph: { k: 'cone', r: 3.9, arc: 2 }, hits: [0.04, 0.45].map((at) => ({ at, shape: { k: 'cone' as const, r: 3.9, arc: 2 }, damage: 0.52, heavy: true, knockback: 1 })) }),
  // Der Bauch ist auch eine Waffe.
  heavy('tj_belly', 'Bauchstoß', 5.5, 0.9, 6, { anim: 'dash', turn: 1.9, active: 0.35, lunge: 4, recover: 1, telegraph: { k: 'rect', l: 5.7, w: 4.4 }, hits: [{ at: 0.3, shape: { k: 'rect', l: 2.3, w: 4.4 }, damage: 1.2, heavy: true, knockback: 4 }] }),
  // Wirbel: kleine Schläge fallen nacheinander unter die Helden
  heavy('tj_roll', 'Trommelwirbel', 15, 0.8, 8, { anim: 'castGround', aim: 'self', turn: 0, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'roll', all, 3) : all.slice(0, 2), n = (a.boss?.phase ?? 1) > 1 ? 4 : 3;
    for (const h of hs) for (let i = 0; i < n; i++) { const an = w.rng.range(-Math.PI, Math.PI), r = i ? w.rng.range(1.6, 3) : 0; area(w, a, { x: h.x + h.vx * 0.3 * i + Math.sin(an) * r, z: h.z + h.vz * 0.3 * i + Math.cos(an) * r, shape: { k: 'circle', r: 1.5 }, look: 'kettle_roll', element: 'physical', arm: 0.95 + i * 0.28, dmg: 0.42, knockback: 0.6 }); }
  } }),
  heavy('tj_throw', 'Schlägel werfen', 13, 0.9, 7, { anim: 'throw', turn: 2.4, recover: 0.7, telegraph: { k: 'rect', l: 15.8, w: 1 }, onActive: ({ w, a, aim }) => { shot(w, a, { look: 'kettle_mallet', element: 'physical', dir: aim, speed: 14, dmg: 0.8, radius: 0.5, life: 1, heavy: true, knockback: 1.4, pierce: 3 }); } }),
  // Versteck: Marschtritte laufen in Reihen auf die Helden zu.
  heavy('tj_march', 'Im Gleichschritt', 14, 1, 9, { anim: 'shout', turn: 2, recover: 0.8, telegraph: null, onActive: ({ w, a, aim }) => { for (const o of [-0.5, 0, 0.5]) groundWave(w, a, aim + o, { look: 'march_step', element: 'physical', len: 11, width: 1.7, speed: 8, from: 1.6, arm: 0.8, dmg: 0.8, heavy: true }); } }),
);
reg(Enemies, bossDef('cap_drummer', CAPTAINS.cap_drummer.name, 'Gibt den Takt an', CAPTAINS.cap_drummer.about, 'Seine Trommel steht im Hof. Die Kinder spielen darauf, wann sie wollen.', {
  hp: 4200, power: 19, armor: 24, speed: 2.5, radius: 1.1, scale: 1.7, poise: 420, xp: 230, abilities: ['tj_mallet', 'tj_belly', 'tj_roll', 'tj_throw', 'tj_march'],
}));
Enemies.get('cap_drummer').boss!.phases = [0.5];
