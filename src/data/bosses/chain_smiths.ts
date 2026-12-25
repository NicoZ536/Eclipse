/** Frauke und Arnulf, die Schmiede oben an der Kette: Sie schnell mit Würfen und Bahnen, er schwer mit Ringen. Beide ziehen an der Kette (sim/world/climb/pull). */
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, fan, ringWave } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import { onChain, warn } from '../../sim/world/climb/pull';
import { chargeTick, halt } from '../enemies/abilities';
import { bossDef, heavy } from './kit';

/** Zieht die Kette zu sich heran. Wer keinen Haltering hat, rutscht dem Schmied vor den Hammer. */
export function tug(w: World, a: Actor) {
  const r = w.map.rooms.find((o) => o.id === a.mem.roomId); if (!r || !onChain(w)) return; const off = dist(a.x, a.z, r.x, r.z);
  if (warn(w, r, off > 1.5 ? angleTo(r.x, r.z, a.x, a.z) : a.facing + Math.PI, 2)) a.mem.tugAt = w.state.time;
}
/** Glühende Kettenbahn quer durch die Arena, durch jeden Helden höchstens eine, dazwischen bleibt Platz */
function lanes(w: World, a: Actor, n: number, turn: number) {
  const c = arenaOf(w, a), hs = inTurn(a, 'lanes', visibleHeroes(w, a), n), dir = hs[0] ? angleTo(a.x, a.z, hs[0].x, hs[0].z) + turn : a.facing, used: number[] = [];
  for (const h of hs) { const s = (h.x - c.x) * Math.cos(dir) - (h.z - c.z) * Math.sin(dir); if (used.some((u) => Math.abs(u - s) < 3.4)) continue; area(w, a, { x: c.x + Math.cos(dir) * s - Math.sin(dir) * c.r, z: c.z - Math.sin(dir) * s - Math.cos(dir) * c.r, rot: dir, shape: { k: 'rect', l: c.r * 2, w: 2 }, look: 'hot_chain', element: 'fire', arm: 1.25 + used.length * 0.3, life: 2.4, every: 0.6, dmg: 0.75, status: [{ id: 'burn', dur: 2 }] }); used.push(s); }
}

reg(Abilities,
  // ---------------------------------------------------------------- Frauke
  heavy('wk_swing', 'Hammerschwung', 3, 0.8, 1.8, { anim: 'sweep', turn: 2.8, recover: 0.45, hits: [{ at: 0.04, shape: { k: 'cone', r: 3.6, arc: 2.3 }, damage: 0.95, heavy: true, knockback: 1.6 }] }),
  heavy('wk_strike', 'Auf den Amboss', 3.4, 0.85, 3, { element: 'fire', turn: 2.2, recover: 0.6, hits: [{ at: 0, shape: { k: 'circle', r: 2.1, offset: 2.1 }, damage: 1.35, heavy: true, knockback: 1, fx: 'anvil_strike' }] }),
  heavy('wk_throw', 'Hämmer werfen', 16, 0.8, 5, { anim: 'throw', turn: 2.6, recover: 0.6, telegraph: { k: 'cone', r: 13, arc: 0.75 }, onActive: ({ w, a, aim }) => fan(w, a, (a.boss?.phase ?? 1) > 1 ? 5 : 3, (a.boss?.phase ?? 1) > 1 ? 0.95 : 0.6, { look: 'smith_hammer', element: 'physical', dir: aim, speed: 15, dmg: 0.95, radius: 0.42, life: 1, heavy: true, knockback: 1.2 }) }),
  heavy('wk_dash', 'Über die Glieder', 10, 0.8, 6, { anim: 'dash', turn: 2.2, active: 0.6, lunge: 9.4, recover: 0.6, telegraph: { k: 'rect', l: 10.6, w: 2.2 }, tags: ['charge', 'heavy'], onTick: chargeTick({ dmg: 1.15, width: 1.2, knockback: 2.2, stunOnWall: 2 }), onEnd: halt }),
  heavy('wk_lanes', 'Glühende Ketten', 99, 1, 11, { element: 'fire', aim: 'self', anim: 'castGround', turn: 0, recover: 0.7, telegraph: null, onActive: ({ w, a }) => { lanes(w, a, 2, 0.4); if ((a.boss?.phase ?? 1) > 2) lanes(w, a, 1, 0.4 + Math.PI / 2); } }),
  heavy('wk_tug', 'An der Kette ziehen', 99, 0.9, 16, { aim: 'self', anim: 'roar', turn: 0, active: 0.4, recover: 1.7, telegraph: null, tags: ['tug'], onActive: ({ w, a }) => tug(w, a) }),
  // ---------------------------------------------------------------- Arnulf
  heavy('ar_slam', 'Schwerer Schlag', 4, 1.05, 2.6, { turn: 1.7, recover: 0.9, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.7, offset: 2.5 }, damage: 1.6, heavy: true, knockback: 1.6, fx: 'anvil_strike' }], onActive: ({ w, a }) => w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 }) }),
  heavy('ar_sweep', 'Weiter Schwung', 4.4, 0.9, 3, { anim: 'sweep', turn: 2, recover: 0.7, hits: [{ at: 0.05, shape: { k: 'cone', r: 5, arc: 2.6 }, damage: 1.1, heavy: true, knockback: 2.6 }] }),
  // Ringe nacheinander: Zwischen ihnen steht man sicher.
  heavy('ar_rings', 'Der Boden klingt', 12, 1.1, 8, { aim: 'self', turn: 0, recover: 1, telegraph: null, onActive: ({ w, a }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); w.emit({ type: 'fx', fx: 'anvil_strike', x: a.x, z: a.z, r: 2.6, element: 'fire' }); ringWave(w, a, { look: 'ring_blow', element: 'physical', radii: (a.boss?.phase ?? 1) > 1 ? [2.4, 6, 9.6] : [2.4, 6], width: 1.7, arm: 0.75, delay: 0.55, dmg: 1.2, heavy: true, knockback: 1.8 }); } }),
  heavy('ar_whirl', 'Kette im Kreis', 5, 1, 7, { aim: 'self', anim: 'spin', turn: 0, active: 0.9, recover: 0.9, hits: [0.05, 0.5].map((at) => ({ at, shape: { k: 'ring' as const, r: 6.2, inner: 2.4 }, damage: 0.95, heavy: true, knockback: 2 })), telegraph: { k: 'ring', r: 6.2, inner: 2.4 } }),
  // Glühende Brocken auf die Helden, einer je Held
  heavy('ar_ingots', 'Glühendes Eisen', 18, 0.95, 9, { element: 'fire', anim: 'throw', turn: 2.2, recover: 0.8, telegraph: null, onActive: ({ w, a }) => inTurn(a, 'ingot', visibleHeroes(w, a), 3).forEach((h, i) => { const x = h.x + h.vx * 0.4, z = h.z + h.vz * 0.4; w.emit({ type: 'fx', fx: 'rivet_arc', x: a.x, z: a.z, r: 1, element: 'fire', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.4 }, look: 'glow_plate', element: 'fire', arm: 1.1 + i * 0.2, life: 4, every: 0.6, dmg: 0.6, status: [{ id: 'burn', dur: 2 }] }); }) }),
  heavy('ar_tug', 'Die Kette heranreißen', 99, 1, 18, { aim: 'self', anim: 'roar', turn: 0, active: 0.4, recover: 1.7, telegraph: null, tags: ['tug'], onActive: ({ w, a }) => tug(w, a) }),
);
reg(Enemies,
  bossDef('chain_daughter', 'Frauke, die Schmiedin', 'Hält die Kette zusammen', 'Sie glaubt, dass die Sonne auf das Land fällt, wenn die Kette reißt. Haltet euch fest, wenn sie zieht, dann reißt es sie selbst um.', 'Der Amboss ist kalt. Sie sitzt daneben und sieht nach, ob die Sonne wirklich oben bleibt.', {
    hp: 5700, power: 22, armor: 24, speed: 3.5, radius: 0.85, scale: 1.55, poise: 400, xp: 220, resist: { fire: 0.4, ice: -0.15 }, abilities: ['wk_swing', 'wk_strike', 'wk_throw', 'wk_dash', 'wk_lanes', 'wk_tug'] }),
  bossDef('chain_father', 'Arnulf, der alte Schmied', 'Hämmert seit hundert Jahren', 'Er ist geblieben, als sein Bruder gegangen ist. Seine Schläge laufen in Ringen über den Boden, und zwischen den Ringen steht ihr sicher.', 'Der Hammer liegt am Boden. Zum ersten Mal seit hundert Jahren hört man oben den Wind.', {
    hp: 6900, power: 24, armor: 36, speed: 2.6, radius: 1.15, scale: 1.85, poise: 480, xp: 260, resist: { fire: 0.5, ice: -0.15 }, abilities: ['ar_slam', 'ar_sweep', 'ar_rings', 'ar_whirl', 'ar_ingots', 'ar_tug'] }),
);
