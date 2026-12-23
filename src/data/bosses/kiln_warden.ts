/** Egil, der Rußmann: Schürhaken, Glut und Rauchkessel. Der Rauch des Meilers steht in sim/world/doors/kiln. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { dist } from '../../core/math';
import { area } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { chargeTick, halt } from '../enemies/abilities';
import { bossDef, heavy } from './kit';

const burn = (dur: number) => ({ id: 'burn' as const, dur });
/** Rauchwolke, die hinter ihm liegen bleibt; was sie anrichtet, bestimmt die Regel des Ortes. */
const trail = (w: World, a: Actor, x: number, z: number) => area(w, a, { x, z, shape: { k: 'circle', r: 1.7 }, look: 'smoke_trail', element: 'shadow', arm: 0.8, life: 7, tags: ['danger', 'smoke'] });
const coals = (w: World, a: Actor, x: number, z: number, arm: number) => { w.emit({ type: 'fx', fx: 'coal_throw', x: a.x, z: a.z, r: 0.8, element: 'fire', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.8 }, look: 'coal_spill', element: 'fire', arm, life: 4, every: 0.8, dmg: 0.3, status: [burn(1.2)] }); };
const charge = chargeTick({ dmg: 1.2, width: 1.3, knockback: 2.4, stunOnWall: 3 });

reg(Abilities,
  heavy('kw_poke', 'Schürhaken', 4.6, 0.85, 2.4, { anim: 'thrust', turn: 2.2, lunge: 0.8, hits: [{ at: 0.05, shape: { k: 'rect', l: 5.4, w: 1.7 }, damage: 1.1, heavy: true, knockback: 1 }] }),
  heavy('kw_rake', 'Glut harken', 4, 0.95, 3.6, { element: 'fire', anim: 'sweep', turn: 1.9, hits: [{ at: 0.05, shape: { k: 'cone', r: 4.8, arc: 2.6 }, damage: 1, heavy: true, knockback: 2, status: [burn(3)] }] }),
  heavy('kw_kettle', 'Kessel aufstoßen', 4.4, 1.1, 6, { element: 'fire', anim: 'slam', turn: 1.6, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.7, offset: 2.4 }, damage: 1.5, heavy: true, knockback: 1.6, fx: 'kettle_slam' }] }),
  heavy('kw_embers', 'Glut auskippen', 13, 0.95, 8, { element: 'fire', anim: 'throw', turn: 2.2, recover: 0.8, telegraph: null, onActive: ({ w, a, aim }) => {
    const hs = inTurn(a, 'coal', visibleHeroes(w, a), 3); hs.forEach((h, i) => coals(w, a, h.x + h.vx * 0.3, h.z + h.vz * 0.3, 1 + i * 0.15)); for (let i = hs.length; i < ((a.boss?.phase ?? 1) > 1 ? 4 : 3); i++) { const d = aim + (i % 2 ? 0.8 : -0.8); coals(w, a, a.x + Math.sin(d) * 3.6, a.z + Math.cos(d) * 3.6, 1 + i * 0.15); }
  } }),
  heavy('kw_haul', 'Rauchfahne', 10, 0.95, 7, { element: 'shadow', anim: 'dash', turn: 1.9, active: 0.85, lunge: 10, recover: 0.8, unblockable: true, telegraph: { k: 'rect', l: 11.3, w: 2.6 }, tags: ['charge', 'heavy'],
    onTick: (c, t, dt) => { charge(c, t, dt); const { w, a } = c, m = a.mem; if (dist(a.x, a.z, m.trailX ?? 1e9, m.trailZ ?? 1e9) < 2.4) return; m.trailX = a.x; m.trailZ = a.z; trail(w, a, a.x, a.z); }, onEnd: halt }),
  // Er schürt den Meiler: ein Stoß um ihn herum, und der Rauch wird auf einen Schlag dichter.
  heavy('kw_stoke', 'Den Meiler schüren', 99, 1.2, 15, { element: 'fire', aim: 'self', anim: 'roar', turn: 0, recover: 0.9, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 4.4 }, damage: 1, heavy: true, knockback: 3, fx: 'soot_burst' }], onActive: ({ a }) => { a.mem.stoke = 1; } }),
);
reg(Enemies, bossDef('kiln_warden', 'Egil, der Rußmann', 'Hütet den Meiler', 'Er hat jedes Scheit für die Kette verkohlt, auch das letzte der Köhler. Im Rauch sieht er besser als im Licht.', 'Die Maske liegt auf dem Holzstapel. Er steht vor der offenen Tür und holt tief Luft.', {
  hp: 5000, power: 20, armor: 18, speed: 2.9, radius: 1, scale: 1.8, poise: 400, xp: 225, resist: { fire: 0.5, ice: -0.1 }, abilities: ['kw_poke', 'kw_rake', 'kw_kettle', 'kw_embers', 'kw_haul', 'kw_stoke'],
}));
Enemies.get('kiln_warden').boss!.phases = [0.5];
