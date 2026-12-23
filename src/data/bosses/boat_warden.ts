/** Hakon, der Harpunier: Harpune an der Leine, Stampfen und Netze. Die Löcher im Eis stehen in sim/world/doors/boathouse. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, groundWave, shot } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import { crack } from '../../sim/world/doors/boathouse';
import type { Actor, Projectile } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { chargeTick, halt } from '../enemies/abilities';
import { bossDef, heavy } from './kit';

/** Die Leine holt Getroffene bis vor seine Füße, notfalls quer durch ein Loch. */
const reel = (w: World, p: Projectile, h: Actor) => { const a = w.actor(p.ownerId); if (!a || a.dead || h.guarding) return; const d = dist(a.x, a.z, h.x, h.z) - a.radius - 1.4; w.emit({ type: 'fx', fx: 'harpoon_reel', x: a.x, z: a.z, r: 0.4, element: 'physical', x2: h.x, z2: h.z }); if (d > 0) w.push(h, angleTo(h.x, h.z, a.x, a.z), d); };

reg(Abilities,
  heavy('bo_jab', 'Harpunenstoß', 4.8, 0.85, 2.4, { anim: 'thrust', turn: 2.2, lunge: 0.8, hits: [{ at: 0.05, shape: { k: 'rect', l: 5.6, w: 1.7 }, damage: 1.15, heavy: true, knockback: 1.2 }] }),
  heavy('bo_swing', 'Tau schwingen', 4.2, 0.95, 4, { anim: 'sweep', turn: 1.8, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'cone', r: 4.9, arc: 3 }, damage: 1, heavy: true, knockback: 3 }] }),
  heavy('bo_harpoon', 'Harpune an der Leine', 15, 1.05, 7, { anim: 'throw', turn: 2, recover: 0.8, telegraph: { k: 'rect', l: 15, w: 1.1 }, onActive: ({ w, a, aim }) => { shot(w, a, { look: 'harpoon', element: 'physical', dir: aim, speed: 21, dmg: 1, radius: 0.45, life: 0.7, heavy: true }).mem.onHit = reel; } }),
  // Stampfen: Unter den Helden reißt das Eis. Wer den Riss sieht, hat Zeit, wegzugehen.
  heavy('bo_stomp', 'Stampfen', 14, 1.1, 6, { element: 'ice', aim: 'self', anim: 'slam', turn: 0, recover: 0.9, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 3 }, damage: 1.3, heavy: true, knockback: 2, fx: 'ice_slam' }], onActive: ({ w, a }) => {
    const two = (a.boss?.phase ?? 1) > 1; w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 });
    for (const h of inTurn(a, 'crack', visibleHeroes(w, a), two ? 3 : 2)) { crack(w, a, h.x + h.vx * 0.3, h.z + h.vz * 0.3); if (two) { const d = angleTo(a.x, a.z, h.x, h.z); groundWave(w, a, d, { look: 'ice_crack', element: 'ice', len: 9, width: 1.6, speed: 11, from: 3.4, arm: 0.5, dmg: 0.8 }); } }
  } }),
  heavy('bo_rush', 'Sturmlauf', 12, 1, 7, { anim: 'dash', turn: 1.8, active: 0.95, lunge: 12, recover: 0.9, unblockable: true, telegraph: { k: 'rect', l: 13.4, w: 2.8 }, tags: ['charge', 'heavy'], onTick: chargeTick({ dmg: 1.3, width: 1.4, knockback: 3, stunOnWall: 3 }), onEnd: halt }),
  heavy('bo_net', 'Netze auswerfen', 15, 0.95, 11, { anim: 'throw', turn: 2.2, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    for (const h of inTurn(a, 'net', visibleHeroes(w, a), 2)) { const x = h.x + h.vx * 0.3, z = h.z + h.vz * 0.3; w.emit({ type: 'fx', fx: 'net_throw', x: a.x, z: a.z, r: 1, element: 'physical', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.3 }, look: 'fish_net', element: 'physical', arm: 1.1, life: 0.6, dmg: 0.6, status: [{ id: 'root', dur: 1.6 }] }); }
  } }),
);
reg(Enemies, bossDef('boat_warden', 'Hakon, der Harpunier', 'Lässt kein Boot hinaus', 'Er hat die Boote der Fischer zerschlagen, damit niemand flieht. Danach ist der See zugefroren, und er kam selbst nicht mehr weg.', 'Die Harpune steckt im Eis. Er ist an Land gegangen und hat sich nicht mehr umgedreht.', {
  hp: 6400, power: 22, armor: 20, speed: 3.1, radius: 1, scale: 1.8, poise: 400, xp: 220, resist: { ice: 0.3 }, abilities: ['bo_jab', 'bo_swing', 'bo_harpoon', 'bo_stomp', 'bo_rush', 'bo_net'],
}));
Enemies.get('boat_warden').boss!.phases = [0.5];
