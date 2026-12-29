/** Rurik, der Hundeführer: hält Abstand, lässt die Meute beißen und schlägt mit den Leinen. Stirbt ein Hund, sieht er hin. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area, callMinions, shot } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { CAPTAINS } from '../hunts/captains';
import { rush } from '../../sim/ai/bosses/captain';
import { bossDef, heavy } from './kit';

/** Größe seiner Meute */ export const PACK = 3;
/** Alle Kriegshunde auf seiner Seite, auch die des Trupps */
export const hounds = (w: World, a: Actor): Actor[] => w.state.actors.filter((h) => h.defId === 'war_hound' && h.team === a.team && !h.dead);

reg(Abilities,
  heavy('rk_leash', 'Leine knallen', 7.4, 0.85, 2.6, { anim: 'attack2', turn: 2.4, recover: 0.6, hits: [{ at: 0.04, shape: { k: 'rect', l: 8, w: 1.5 }, damage: 0.95, heavy: true, knockback: 1, fx: 'leash_crack' }] }),
  heavy('rk_three', 'Drei Leinen', 4.4, 0.95, 5, { anim: 'sweep', turn: 2, active: 0.5, recover: 0.8, telegraph: { k: 'cone', r: 5, arc: 2.6 }, hits: [0.03, 0.2, 0.37].map((at) => ({ at, shape: { k: 'cone' as const, r: 5, arc: 2.6 }, damage: 0.5, heavy: true, knockback: 0.9, fx: 'leash_fan' })) }),
  heavy('rk_whistle', 'Der Meute pfeifen', 99, 1, 17, { aim: 'self', anim: 'shout', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'hound_whistle', x: a.x, z: a.z, r: 6, element: 'physical' }); callMinions(w, a, 'war_hound', PACK, PACK, 3); } }),
  // Er zeigt auf einen Helden, und alle Hunde hören: Wer das Zeichen trägt, läuft am besten zu seinen Leuten.
  heavy('rk_fetch', 'Fass!', 18, 0.8, 10, { anim: 'shout', turn: 3, recover: 0.5, telegraph: null, onActive: ({ w, a, target }) => {
    const wild = (a.boss?.phase ?? 1) > 1, prey = inTurn(a, 'fetch', visibleHeroes(w, a).filter((h) => h.kind === 'player'), 1)[0] ?? target; if (!prey) return;
    area(w, a, { x: prey.x, z: prey.z, shape: { k: 'circle', r: 1.2 }, look: 'fetch_mark', element: 'physical', arm: 0, life: wild ? 6 : 5, follow: prey.id, tags: ['mark'] });
    for (const h of hounds(w, a)) { w.status(h, 'taunt', wild ? 6 : 5, { src: prey }); w.status(h, 'haste', wild ? 6 : 5); }
  } }),
  heavy('rk_snare', 'Leine werfen', 13, 0.9, 8, { anim: 'throw', turn: 2.4, recover: 0.6, telegraph: { k: 'rect', l: 15, w: 0.9 }, onActive: ({ w, a, aim }) => { shot(w, a, { look: 'leash_bolas', element: 'physical', dir: aim, speed: 15, dmg: 0.7, radius: 0.45, life: 0.9, heavy: true, status: [{ id: 'root', dur: 1.1 }] }); } }),
  // Versteck: Er rennt mitten unter seinen Hunden mit.
  heavy('rk_run', 'Mit der Meute rennen', 11, 0.95, 8, { anim: 'dash', turn: 1.8, active: 0.9, lunge: 11, recover: 0.8, telegraph: { k: 'rect', l: 12.8, w: 2.4 }, tags: ['charge', 'heavy'], ...rush({ dmg: 1.2, width: 1.2, knockback: 2.4, stunOnWall: 2 }) }),
);
reg(Enemies, bossDef('cap_houndmaster', CAPTAINS.cap_houndmaster.name, 'Hetzt jeden, der wegläuft', CAPTAINS.cap_houndmaster.about, 'Seine Hunde laufen frei im Wald herum. Einer trägt noch das Halsband.', {
  hp: 5600, power: 23, armor: 20, speed: 3.6, radius: 0.85, scale: 1.65, poise: 360, xp: 230, abilities: ['rk_leash', 'rk_three', 'rk_whistle', 'rk_fetch', 'rk_snare', 'rk_run'],
}));
Enemies.get('cap_houndmaster').boss!.phases = [0.5];
