/** Wiebke, die Badewächterin: Schöpfkelle, Eimer und die Pumpe. Die Regel des Wassers steht in sim/world/doors/bath. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { dist } from '../../core/math';
import { area, groundWave } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { PLINTH, glazed, plinths, raiseWater } from '../../sim/world/doors/bath';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { chargeTick, halt } from '../enemies/abilities';
import { bossDef, heavy } from './kit';

const chill = (dur: number) => ({ id: 'chill' as const, dur });
/** Podeste, die sie noch vereisen darf: nie mehr als zwei von vieren zugleich */
export const glazeable = (w: World, a: Actor) => { const l = plinths(arenaOf(w, a)), free = l.filter((p) => !glazed(w, p)); return free.length > 2 ? free : []; };

reg(Abilities,
  heavy('bw_ladle', 'Schöpfkelle', 4.4, 0.9, 2.5, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.2, arc: 2.5 }, damage: 1.1, heavy: true, knockback: 2.4 }] }),
  heavy('bw_smash', 'Kelle von oben', 4.8, 1.1, 5, { anim: 'slam', turn: 1.6, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.6, offset: 2.6 }, damage: 1.55, heavy: true, knockback: 1.4, fx: 'ladle_smash' }] }),
  // Der Schwall schiebt Helden vom Podest. In der zweiten Phase gießt sie drei Bahnen aus.
  heavy('bw_bucket', 'Eimer ausschütten', 13, 0.95, 7, { element: 'ice', anim: 'throw', turn: 2, recover: 0.8, telegraph: null, onActive: ({ w, a, aim }) => {
    for (const o of (a.boss?.phase ?? 1) > 1 ? [-0.5, 0, 0.5] : [0]) groundWave(w, a, aim + o, { look: 'bucket_wave', element: 'ice', len: 12, width: 2.6, speed: 9, from: 1.6, arm: 0.8, dmg: 0.85, knockback: 3, status: [{ id: 'wet', dur: 5 }] });
  } }),
  heavy('bw_glaze', 'Podest vereisen', 99, 1, 11, { element: 'ice', anim: 'castGround', turn: 2.4, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const hs = visibleHeroes(w, a), near = (p: { x: number; z: number }) => Math.min(99, ...hs.map((h) => dist(h.x, h.z, p.x, p.z)));
    for (const p of glazeable(w, a).sort((q, r) => near(q) - near(r)).slice(0, (a.boss?.phase ?? 1) > 1 ? 2 : 1)) if (glazeable(w, a).length) { w.emit({ type: 'fx', fx: 'bucket_throw', x: a.x, z: a.z, r: 1, element: 'ice', x2: p.x, z2: p.z }); area(w, a, { x: p.x, z: p.z, shape: { k: 'circle', r: PLINTH }, look: 'plinth_ice', element: 'ice', arm: 1.2, life: 11, dmg: 0.8, status: [chill(3)] }); }
  } }),
  heavy('bw_slide', 'Anlauf', 11, 1, 8, { anim: 'dash', turn: 1.8, active: 0.9, lunge: 11, recover: 0.9, unblockable: true, telegraph: { k: 'rect', l: 12.4, w: 2.8 }, tags: ['charge', 'heavy'], onTick: chargeTick({ dmg: 1.25, width: 1.4, knockback: 3, stunOnWall: 3 }), onEnd: halt }),
  heavy('bw_pump', 'Pumpe aufdrehen', 99, 1.2, 30, { element: 'ice', aim: 'self', anim: 'roar', turn: 0, recover: 0.8, telegraph: null, onActive: ({ w, a }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); raiseWater(w, arenaOf(w, a)); } }),
);
reg(Enemies, bossDef('bath_warden', 'Wiebke, die Badewächterin', 'Hält das Wasser kalt', 'Sie hat den Badeofen abbauen lassen, weil Karhaz das Eisen haben wollte. Seitdem bewacht sie ein eiskaltes Becken.', 'Die Kelle hängt wieder an der Wand. Sie sitzt am Beckenrand und reibt sich die Füße.', {
  hp: 5900, power: 22, armor: 24, speed: 2.9, radius: 1.05, scale: 1.8, poise: 420, xp: 220, resist: { ice: 0.4, lightning: -0.2 }, abilities: ['bw_ladle', 'bw_smash', 'bw_bucket', 'bw_glaze', 'bw_slide', 'bw_pump'],
}));
Enemies.get('bath_warden').boss!.phases = [0.5];
