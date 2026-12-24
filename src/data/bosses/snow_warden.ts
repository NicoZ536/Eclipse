/** Halvar, der Schneeräumer (Zwischenboss): Er kämpft nicht gegen euch, er räumt euch aus dem Weg. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, groundWave } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bowls, setBowl } from '../../sim/world/cold';
import { chargeTick, halt } from '../enemies/abilities';
import { bossDef, heavy } from './kit';

const chill = (dur: number, stacks = 1) => ({ id: 'chill' as const, dur, stacks });
/** Schneehaufen: bremst, wer hindurchwatet, tut aber nicht weh. */
const heap = (w: World, a: Actor, x: number, z: number, r: number, life: number, arm = 0) => area(w, a, { x, z, shape: { k: 'circle', r }, look: 'snow_heap', element: 'ice', arm, life, tags: ['mark', 'heap'], mem: { onTick: slowInside } });
const slowInside = (w: World, z: { x: number; z: number; t: number; mem: Record<string, any>; shape: { r?: number } }) => { if (z.t < (z.mem.next ?? 0)) return; z.mem.next = z.t + 0.4; for (const h of w.heroes) if (w.isAlive(h) && dist(h.x, h.z, z.x, z.z) < (z.shape as { r: number }).r) w.status(h, 'slow', 0.6); };
/** Eine Schaufel Schnee löscht jede Schale, auf die sie fällt. */
const bury = (w: World, z: { x: number; z: number }) => { for (const i of bowls(w)) if (i.state === 1 && dist(i.x, i.z, z.x, z.z) < 2.6) setBowl(w, i, false); };

reg(Abilities,
  heavy('hv_sweep', 'Freiräumen', 4.6, 0.95, 2.5, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.4, arc: 2.6 }, damage: 1.15, heavy: true, knockback: 3 }] }),
  heavy('hv_push', 'Beiseiteschieben', 5, 0.9, 5, { anim: 'thrust', turn: 2.2, lunge: 1.4, recover: 0.8, hits: [{ at: 0.06, shape: { k: 'rect', l: 5.6, w: 3 }, damage: 0.95, heavy: true, knockback: 4.4 }] }),
  // Schneepflug: Hinter ihm bleiben zu beiden Seiten Wälle liegen, in denen man stecken bleibt. An der Wand rennt er sich fest.
  heavy('hv_plow', 'Schneepflug', 14, 1.1, 10, { anim: 'dash', turn: 1.8, active: 1.05, lunge: 14, recover: 0.9, unblockable: true, telegraph: { k: 'rect', l: 15.4, w: 3.4 }, tags: ['charge', 'heavy'],
    onTick: (c, t, dt) => { charge(c, t, dt); const { w, a, aim } = c, m = a.mem; if (dist(a.x, a.z, m.wallX ?? 1e9, m.wallZ ?? 1e9) < 2.3) return; m.wallX = a.x; m.wallZ = a.z; for (const s of [-1, 1]) heap(w, a, a.x + Math.cos(aim) * 2.3 * s, a.z - Math.sin(aim) * 2.3 * s, 1.15, 9); }, onEnd: halt }),
  heavy('hv_slam', 'Eis aufhacken', 5, 1.15, 6, { element: 'ice', turn: 1.6, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.8, offset: 2.6 }, damage: 1.6, heavy: true, knockback: 1.4, fx: 'ice_slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); for (const o of (a.boss?.phase ?? 1) > 1 ? [-0.6, 0.6] : [0]) groundWave(w, a, aim + o, { look: 'ice_crack', element: 'ice', len: 12, width: 1.8, speed: 11, from: 4.6, arm: 0.45, dmg: 0.9, status: [chill(3)] }); } }),
  // Schaufelladungen: eine je Held, der Rest daneben. Wo sie landen, liegt Schnee, und darunter erstickt jedes Feuer.
  heavy('hv_load', 'Volle Schaufel', 16, 0.95, 7, { element: 'ice', anim: 'throw', turn: 2.4, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'load', all, 3) : all, fire = (a.boss?.phase ?? 1) > 1 ? bowls(w).find((i) => i.state === 1 && dist(i.x, i.z, a.x, a.z) < 16) : undefined, at = [...hs.map((h) => ({ x: h.x + h.vx * 0.35, z: h.z + h.vz * 0.35 })), ...(fire ? [fire] : [])];
    at.forEach((p, i) => { w.emit({ type: 'fx', fx: 'snow_load', x: a.x, z: a.z, r: 1, element: 'ice', x2: p.x, z2: p.z }); area(w, a, { x: p.x, z: p.z, shape: { k: 'circle', r: 2.3 }, look: 'snow_load', element: 'ice', arm: 1 + i * 0.14, dmg: 0.9, heavy: true, knockback: 1, status: [chill(3)], mem: { onArm: (w2: World, z: { x: number; z: number }) => { bury(w2, z); heap(w2, a, z.x, z.z, 2, 8); } } }); });
  } }),
  // Dachlawine: Drei von fünf Bahnen kommen herunter, dann die übrigen zwei.
  heavy('hv_avalanche', 'Dachlawine', 99, 1.1, 24, { element: 'ice', aim: 'self', anim: 'roar', turn: 0, recover: 1.2, telegraph: null, onActive: ({ w, a }) => {
    const c = a.mem.den ?? w.map.arena ?? { x: a.x, z: a.z, r: 13 }, dir = w.rng.range(0, Math.PI), W = (c.r * 2) / 5; w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.9 });
    for (let i = 0; i < 5; i++) { const s = (i - 2) * W, x = c.x + Math.cos(dir) * s - Math.sin(dir) * c.r, z = c.z - Math.sin(dir) * s - Math.cos(dir) * c.r; area(w, a, { x, z, rot: dir, shape: { k: 'rect', l: c.r * 2, w: W - 0.4 }, look: 'roof_slide', element: 'ice', arm: i % 2 ? 3.3 : 1.7, dmg: 1, heavy: true, knockback: 1, status: [chill(4, 2)] }); }
  } }),
);
const charge = chargeTick({ dmg: 1.3, width: 1.7, knockback: 3, stunOnWall: 3 });
reg(Enemies, bossDef('snow_warden', 'Halvar, der Schneeräumer', 'Hält den Pass frei', 'Seit hundert Jahren räumt er die Straße für Linns Schlitten. Dass der nie angekommen ist, hat er vergessen.', 'Der Weg ist frei. Er hat sich auf die Schaufel gestützt und schaut ins Tal.', {
  hp: 6300, power: 23, armor: 30, speed: 2.8, radius: 1.15, scale: 1.9, poise: 420, xp: 230, resist: { ice: 0.5, fire: -0.2 }, abilities: ['hv_sweep', 'hv_push', 'hv_plow', 'hv_slam', 'hv_load', 'hv_avalanche'],
}));
Enemies.get('snow_warden').boss!.phases = [0.5];
