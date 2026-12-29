/** Die Mauerhauptfrau: Spieß und Setzschild vorn, die Schützen auf der Mauer dahinter. Ihre Befehle treffen, nicht ihr Arm. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area, callMinions } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { call, placeOf } from '../../sim/ai/midbosses/core';
import { inTurn } from '../../sim/party';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { foe, heavy, midbossDef } from './kit';

/** Breite einer Pfeilbahn und der Gasse daneben */ const BAND = 2.5;
/** Pfeilbahnen quer über den Platz; `odd` nimmt die Gassen der ersten Salve. */
function volley(w: World, a: Actor, dir: number, odd: number, arm: number) {
  const p = placeOf(w, a), n = navOf(w), px = Math.cos(dir), pz = -Math.sin(dir); for (let i = -4; i <= 4; i++) { const off = (i * 2 + odd) * BAND; if (Math.abs(off) > p.r - 0.5) continue; const x = p.x + px * off, z = p.z + pz * off; if (n.clearance(x, z) < 0) continue; const half = Math.sqrt(Math.max(1, p.r * p.r - off * off)); area(w, a, { x, z, rot: dir, shape: { k: 'rect', l: half * 2, w: BAND - 0.35, offset: -half }, look: 'arrow_volley', element: 'physical', arm, dmg: 0.8, knockback: 0.3 }); }
}
/** Ihr Trupp: allein ein Schütze, je weiterem Helden einer mehr */
const squad = (w: World) => Math.max(1, Math.min(3, w.players.length));

reg(Abilities,
  foe('wc_thrust', 'Spießstoß', 3.9, 0.6, 1.6, { anim: 'thrust', turn: 2.8, lunge: 0.7, active: 0.18, recover: 0.55, telegraph: { k: 'rect', l: 4.4, w: 1.4 }, hits: [{ at: 0.04, shape: { k: 'rect', l: 4.2, w: 1.4 }, damage: 1.05, knockback: 0.8 }] }),
  foe('wc_bash', 'Setzschild', 2.4, 0.55, 3.5, { anim: 'attack2', turn: 3, lunge: 0.9, recover: 0.5, telegraph: { k: 'cone', r: 3.2, arc: 1.6 }, hits: [{ at: 0.02, shape: { k: 'cone', r: 3, arc: 1.6 }, damage: 0.75, knockback: 2.6, poise: 30, status: [{ id: 'slow', dur: 1.2 }] }] }),
  heavy('wc_plant', 'Mauerbrecher', 4.6, 1, 6, { anim: 'slam', turn: 1.8, recover: 0.9, unblockable: true, tags: ['heavy', 'aoe'], hits: [{ at: 0, shape: { k: 'circle', r: 2.7, offset: 2.5 }, damage: 1.45, heavy: true, knockback: 1.8, fx: 'slam' }] }),
  // Salve: erst die eine Hälfte der Bahnen, dann die andere. Nach der Wendung folgt eine dritte quer dazu.
  heavy('wc_salvo', 'Salve', 14, 0.9, 11, { anim: 'shout', turn: 2, recover: 0.7, telegraph: null, onActive: ({ w, a, aim }) => { call({ w, a }, 'salvo', 6); const odd = a.mem.odd = a.mem.odd ? 0 : 1; volley(w, a, aim, odd, 1.15); volley(w, a, aim, 1 - odd, 2.35); if (a.midboss!.phase > 1) volley(w, a, aim + Math.PI / 2, odd, 3.55); } }),
  // Verfolgungsfeuer: Fünf Einschläge laufen einem Helden nach. Wer weitergeht, wird nicht getroffen.
  heavy('wc_hunt', 'Verfolgungsfeuer', 14, 0.8, 12, { anim: 'castUp', turn: 3, recover: 0.4, telegraph: null, onActive: ({ w, a }) => { call({ w, a }, 'hunt', 6); a.mem.hunt = inTurn(a, 'hunt', visibleHeroes(w, a), 2).map((h) => ({ id: h.id, left: a.midboss!.phase > 1 ? 7 : 5 })); a.mem.ev_hunt = w.state.time; } }),
  heavy('wc_call', 'Schützen zu mir', 20, 1, 24, { anim: 'summon', aim: 'self', turn: 0, recover: 0.5, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { callMinions(w, a, 'ruin_archer', squad(w), squad(w), 3.5); } }),
);
reg(Enemies, midbossDef('wall_captain', 'valtheris', 'Die Mauerhauptfrau', 'Befehlshaberin der Schützen von Valtheris', 'Sie führt die toten Schützen auf der Stadtmauer und hält sich noch immer an ihren letzten Befehl. Stell dich bei einer Salve zwischen die roten Bahnen und bleib in Bewegung, wenn die Schützen dich verfolgen.', 'knight', {
  hp: 4650, power: 27, armor: 18, speed: 2.9, radius: 0.8, poise: 300, resist: { shadow: 0.2, lightning: -0.2 }, abilities: ['wc_thrust', 'wc_bash', 'wc_plant', 'wc_salvo', 'wc_hunt', 'wc_call'],
}));
