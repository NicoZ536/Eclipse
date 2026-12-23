/** Der Kettenschmied: holt sich die Leute mit dem Haken an den Amboss und legt glühende Ketten durch den Raum. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { shapeHits } from '../../sim/combat/shapes';
import { lineClear } from '../../sim/movement';
import { area } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import { placeOf } from '../../sim/ai/midbosses/core';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { foe, heavy, midbossDef } from './kit';

const burn = (a: Actor) => [{ id: 'burn' as const, dur: 2, value: a.stats.power * 0.022 }];
/** Hammerschlag vor die Füße; mit glühendem Hammer bleibt Glut liegen */
const strike = (r: number, off: number, damage: number) => ({
  unblockable: true, tags: ['heavy', 'aoe'], hits: [{ at: 0, shape: { k: 'circle' as const, r, offset: off }, damage, heavy: true, knockback: 1.4, fx: 'forge_slam' }],
  onActive: ({ w, a, aim }: { w: World; a: Actor; aim: number }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 }); if (a.midboss!.phase > 1) area(w, a, { x: a.x + Math.sin(aim) * off, z: a.z + Math.cos(aim) * off, shape: { k: 'circle', r: r * 0.85 }, look: 'ember_pool', element: 'fire', arm: 0.8, life: 3.5, every: 0.6, dmg: 0.25, status: burn(a) }); },
});
/** Glühende Kette quer durch den Raum, durch den Punkt (x, z) */
function chain(w: World, a: Actor, x: number, z: number, dir: number, arm: number) {
  const n = navOf(w), run = (d: number) => { let k = 0; while (k < 13 && n.clearance(x + Math.sin(d) * (k + 0.5), z + Math.cos(d) * (k + 0.5)) >= 0) k += 0.5; return k; }; if (n.clearance(x, z) < 0) return; const back = run(dir + Math.PI), l = back + run(dir);
  if (l > 2) area(w, a, { x, z, rot: dir, shape: { k: 'rect', l, w: 1.1, offset: -back }, look: 'hot_chain', element: 'fire', arm, life: 5, every: 0.5, dmg: 0.42, status: burn(a) });
}
/** So weit vor den Füßen landet, wen der Haken holt: genau unter dem Hammer */ const REACH = 2.6;
/** So viel seines Lebens muss er beim Flicken verlieren, damit er abbricht */ export const BREAK = 0.035;

reg(Abilities,
  heavy('cs_hammer', 'Schmiedehieb', 4.8, 1.05, 2.4, { turn: 1.9, recover: 0.9, ...strike(2.6, 2.5, 1.5) }),
  heavy('cs_hammer2', 'Nachschlag', 5.5, 0.85, 0, { turn: 2.6, lunge: 1.2, recover: 0.6, ...strike(2.4, 2.5, 1.2) }),
  heavy('cs_back', 'Rückhand', 3.8, 0.85, 3, { anim: 'sweep', turn: 2.2, recover: 0.6, hits: [{ at: 0.03, shape: { k: 'cone', r: 4.4, arc: 2.4 }, damage: 1.15, heavy: true, knockback: 2.2 }] }),
  // Haken an der Kette: zieht jeden in der Bahn heran, der Hammer folgt.
  heavy('cs_hook', 'Glühender Haken', 10, 1, 9, { element: 'fire', anim: 'throw', turn: 2, active: 0.25, recover: 0.4, telegraph: { k: 'rect', l: 10.5, w: 1.4 }, onActive: ({ w, a, def, aim }) => {
    const s = def.telegraph!; w.emit({ type: 'fx', fx: 'chain_hook', x: a.x, z: a.z, r: 0.7, element: 'fire', dir: aim, x2: a.x + Math.sin(aim) * 10.5, z2: a.z + Math.cos(aim) * 10.5 });
    for (const h of w.enemiesOf(a, a.x, a.z, 11)) {
      if (!shapeHits(s, a.x, a.z, aim, h.x, h.z, h.radius) || !lineClear(w, a.x, a.z, h.x, h.z) || w.damage(a, h, { amount: 0.8, element: 'fire', tags: ['hook'] }) <= 0) continue;
      const x = a.x + Math.sin(aim) * REACH, z = a.z + Math.cos(aim) * REACH; w.push(h, angleTo(h.x, h.z, x, z), dist(h.x, h.z, x, z) * 0.9);
    }
  } }),
  // Drei Ketten kreuzen sich um einen Helden und brennen eine Weile: Der Raum zerfällt in Felder.
  heavy('cs_lay', 'Ketten auslegen', 14, 1, 13, { element: 'fire', anim: 'castGround', turn: 2, recover: 0.8, telegraph: null, onActive: ({ w, a }) => {
    inTurn(a, 'lay', visibleHeroes(w, a), 2).forEach((t, k) => { const g = w.rng.range(0, Math.PI), p = placeOf(w, a), all = k ? 1 : a.midboss!.phase > 1 ? 4 : 3; for (let i = 0; i < all; i++) { const d = g + (i * Math.PI) / all, off = i ? 2.3 : 0, x = t.x + Math.cos(d) * off, z = t.z - Math.sin(d) * off; if (dist(x, z, p.x, p.z) < p.r) chain(w, a, x, z, d, 1.15 + i * 0.12); } });
  } }),
  // Flicken: Er steht still und heilt sich. Genug Schaden in dieser Zeit wirft ihn aus dem Takt.
  heavy('cs_mend', 'Kette flicken', 99, 3, 0, { element: 'fire', anim: 'channel', aim: 'self', turn: 0, armored: false, recover: 0.6, telegraph: null, tags: ['heal', 'mechanic'], onActive: ({ w, a }) => { w.heal(a, a, a.stats.maxHp * 0.08); w.emit({ type: 'fx', fx: 'forge_strike', x: a.x, z: a.z, r: 2.4, element: 'fire' }); } }),
);
reg(Enemies, midbossDef('chain_smith', 'ashlands', 'Der Kettenschmied', 'Er flickt die Kette der Sonne', 'Seit hundert Jahren schmiedet er jedes Glied neu, das die Sonne sprengt. Weich dem Haken zur Seite aus und schlag kräftig zu, wenn er seine Kette flickt.', 'giant', {
  hp: 4500, power: 23.5, armor: 16, speed: 2.7, radius: 0.95, scale: 1.65, poise: 340, resist: { fire: 0.6, ice: -0.25 }, abilities: ['cs_hammer', 'cs_hammer2', 'cs_back', 'cs_hook', 'cs_lay', 'cs_mend'],
}));
