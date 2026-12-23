/** Der Kettenmeister: fesselt, sperrt ein und lässt die große Kette kreisen. Bei ihm zählt, wo man steht, nicht wie weit man rennt. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, partyOf } from '../../sim/party';
import { call } from '../../sim/ai/midbosses/core';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { foe, heavy, midbossDef } from './kit';

/** Die Kette kreist wie ein Zeiger um den Meister; `hands` Zeiger stehen sich gegenüber. */
export interface Clock { x: number; z: number; dir: number; turn: number; i: number; n: number; hands: number }
function startClock(w: World, a: Actor, dir: number, hands: number) { const turn = w.rng.chance(0.5) ? 1 : -1; a.mem.clock = { x: a.x, z: a.z, dir: dir - turn * 0.9, turn, i: 0, n: hands > 1 ? 8 : 13, hands } satisfies Clock; a.mem.ev_clock = w.state.time; }
/** Schritt des Zeigers in s: Nur die nächsten vier bis fünf Stellungen sind angesagt, so sieht man, wohin er läuft. */ export const CLOCK_STEP = 0.24;
export function clockHand(w: World, a: Actor, c: Clock) { for (let h = 0; h < c.hands; h++) area(w, a, { x: c.x, z: c.z, rot: c.dir + c.turn * c.i * 0.44 + h * Math.PI, shape: { k: 'rect', l: 11, w: 1.5, offset: a.radius * 0.5 }, look: 'chain_hand', element: 'arcane', arm: 1, dmg: 0.8, knockback: 0.8 }); c.i++; }
/** Glied der Sonnenkette, das von oben fällt */ const link = (w: World, a: Actor, x: number, z: number, r: number, arm: number) => { if (navOf(w).clearance(x, z) >= 0) area(w, a, { x, z, shape: { k: 'circle', r }, look: 'chain_link', element: 'arcane', arm, dmg: 0.95, heavy: true, knockback: 1 }); };

reg(Abilities,
  foe('cm_lash', 'Kettenhieb', 6.6, 0.7, 1.8, { anim: 'attack1', turn: 2.8, recover: 0.5, hits: [{ at: 0.03, shape: { k: 'rect', l: 7.4, w: 1.5 }, damage: 1.05, knockback: 0.6 }] }),
  // Wirbel: außen trifft er, dicht am Meister nicht.
  heavy('cm_whirl', 'Kettenwirbel', 5.8, 0.95, 6, { anim: 'spin', aim: 'self', turn: 0, active: 0.3, recover: 0.8, hits: [{ at: 0.04, shape: { k: 'ring', r: 6.4, inner: 2.5 }, damage: 1.3, heavy: true, knockback: 1.2 }] }),
  // Fußfessel: Wer im Kreis bleibt, steht für den nächsten Hieb fest.
  heavy('cm_shackle', 'Fußfessel', 12, 0.8, 9, { element: 'arcane', anim: 'throw', turn: 3, recover: 0.4, telegraph: null, onActive: ({ w, a }) => { for (const h of inTurn(a, 'shackle', visibleHeroes(w, a), 3)) area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: 1.6 }, look: 'shackle', element: 'arcane', arm: 0.95, dmg: 0.55, status: [{ id: 'root', dur: 1.1 }] }); } }),
  // Käfig: ein Ring aus Ketten um einen Helden, in den nacheinander Glieder fallen.
  heavy('cm_cage', 'Kettenkäfig', 13, 0.9, 14, { element: 'arcane', anim: 'castGround', turn: 3, recover: 0.8, telegraph: null, onActive: ({ w, a, target }) => { const t = target ?? visibleHeroes(w, a)[0]; if (!t) return; call({ w, a }, 'cage', 12);
    area(w, a, { x: t.x, z: t.z, shape: { k: 'ring', r: 5.1, inner: 4.1 }, look: 'chain_ring', element: 'arcane', arm: 0.95, life: 4.4, every: 0.5, dmg: 0.4 }); a.mem.cage = { id: t.id, x: t.x, z: t.z, left: a.midboss!.phase > 1 ? 5 : 4 }; a.mem.ev_cage = w.state.time + 0.9; } }),
  heavy('cm_clock', 'Der große Zeiger', 10, 1, 13, { element: 'arcane', anim: 'sweep', turn: 1.5, active: 0.5, recover: 1.1, telegraph: null, onActive: ({ w, a, aim }) => startClock(w, a, aim, a.midboss!.phase > 1 ? 2 : 1) }),
  // Nach der Wendung: Glieder der gelösten Kette stürzen auf den ganzen Platz.
  heavy('cm_rain', 'Fallende Glieder', 20, 1, 12, { element: 'arcane', anim: 'slam', aim: 'self', turn: 0, recover: 0.8, telegraph: null, onActive: ({ w, a }) => { a.mem.rain = w.state.time + 3.4; a.mem.ev_rainHero = a.mem.ev_rainWild = w.state.time; } }),
);
/** Abstand gezielter Glieder */ export const SALVO = (w: World) => 0.95 * partyOf(w).salvo;
export { link };
reg(Enemies, midbossDef('chain_master', 'citadel', 'Der Kettenmeister', 'Wächter über die Ketten der Sonne', 'Er glaubt, dass die freie Sonne alles verbrennt, und hält darum ihre Ketten fest. Lauf beim Wirbel dicht an ihn heran und bleib im Käfig in der Mitte in Bewegung.', 'knight', {
  hp: 4350, power: 21, armor: 16, speed: 3, radius: 0.85, scale: 1.6, poise: 320, resist: { arcane: 0.3, spirit: -0.2 }, abilities: ['cm_lash', 'cm_whirl', 'cm_shackle', 'cm_cage', 'cm_clock', 'cm_rain'],
}));
