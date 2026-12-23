/** Torge, der Turmwächter: schlägt mit dem Klöppel einer Glocke zu und hört nichts davon. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area, ringWave } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import { ringNow } from '../../sim/world/doors/belfry';
import { chargeTick, halt } from '../enemies/abilities';
import { bossDef, heavy } from './kit';

reg(Abilities,
  heavy('to_swing', 'Klöppel schwingen', 4.8, 1, 2.8, { anim: 'sweep', turn: 1.8, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.4, arc: 2.6 }, damage: 1.15, heavy: true, knockback: 2.2 }] }),
  // Schiebt von der Matte: Der Stoß tut wenig weh, kommt aber gern kurz vor dem Glockenschlag.
  heavy('to_shove', 'Zurück mit euch', 4.6, 0.9, 6, { anim: 'thrust', turn: 2.1, recover: 0.7, hits: [{ at: 0.05, shape: { k: 'rect', l: 5.2, w: 3 }, damage: 0.8, heavy: true, knockback: 4.6 }] }),
  heavy('to_slam', 'Klöppelschlag', 5, 1.15, 6, { turn: 1.5, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.8, offset: 2.6 }, damage: 1.6, heavy: true, knockback: 1.4, fx: 'clapper_slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); ringWave(w, a, { x: a.x + Math.sin(aim) * 2.6, z: a.z + Math.cos(aim) * 2.6, look: 'bell_ring', element: 'physical', arm: 0.8, radii: (a.boss?.phase ?? 1) > 1 ? [3.6, 6.6] : [3.6], width: 1.5, delay: 0.55, dmg: 0.8, heavy: true, knockback: 1.2 }); } }),
  heavy('to_charge', 'Turmwache voran', 11, 1.05, 10, { anim: 'dash', turn: 1.8, active: 0.85, lunge: 11, recover: 0.9, unblockable: true, telegraph: { k: 'rect', l: 12.4, w: 3 }, tags: ['charge', 'heavy'], onTick: chargeTick({ dmg: 1.25, width: 1.5, knockback: 2.6, stunOnWall: 2.5 }), onEnd: halt }),
  // Reißt am Seil: Gegengewichte fallen aus dem Glockenstuhl, eines je Held.
  heavy('to_weights', 'Gegengewichte lösen', 16, 0.95, 8, { anim: 'castUp', turn: 2.4, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'weights', all, 3) : all, wild = (a.boss?.phase ?? 1) > 1;
    hs.forEach((h, k) => { for (let i = 0; i < (wild && k === 0 ? 2 : 1); i++) { const an = w.rng.range(-Math.PI, Math.PI), r = i * 3.6; area(w, a, { x: h.x + h.vx * 0.35 + Math.sin(an) * r, z: h.z + h.vz * 0.35 + Math.cos(an) * r, shape: { k: 'circle', r: 2 }, look: 'bell_weight', element: 'physical', arm: 1.1 + k * 0.14 + i * 0.35, dmg: 0.95, heavy: true, knockback: 1 }); } });
  } }),
  // Phase 2: Er wirft den Klöppel gegen die Glocke. Ab da läuft die gewohnte Ankündigung.
  heavy('to_toll', 'Glocke anschlagen', 99, 1, 19, { anim: 'castUp', aim: 'self', turn: 0, recover: 0.5, telegraph: null, onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'clapper_throw', x: a.x, z: a.z, r: 1, element: 'physical' }); ringNow(w); } }),
);
reg(Enemies, bossDef('belfry_warden', 'Torge, der Turmwächter', 'Hält die Glocke still', 'Der Glöckner hat die Stadt vor Karhaz gewarnt. Torge passt auf, dass es kein zweites Mal geschieht.', 'Er hat sich das Wachs aus den Ohren genommen und hört zu.', {
  hp: 6500, power: 27, armor: 32, speed: 2.7, radius: 1.15, scale: 1.9, poise: 440, xp: 230, resist: { physical: 0.1 }, abilities: ['to_swing', 'to_shove', 'to_slam', 'to_charge', 'to_weights', 'to_toll'],
}));
Enemies.get('belfry_warden').boss!.phases = [0.5];
