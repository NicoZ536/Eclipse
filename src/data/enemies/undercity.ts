/** Angriffe und Werte der Gegner der Unterstadt. Alle sind blind (sim/world/noise); Verhalten: sim/ai/undercity. Vorwarnzeiten wie in ./abilities. */
import type { EnemyDef } from '../../contracts/defs';
import type { Element, EnemyId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist } from '../../core/math';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area, ringWave, shot } from '../../sim/ai/kit';
import { isBlind, noiseAt } from '../../sim/world/noise';
import { foe } from './abilities';

const cone = (r: number, arc: number, damage: number, o = {}) => ({ at: 0, shape: { k: 'cone' as const, r, arc }, damage, knockback: 0.4, ...o });
const circle = (r: number, damage: number, offset = 0, o = {}) => ({ at: 0, shape: { k: 'circle' as const, r, offset }, damage, knockback: 1.2, ...o });
const spell = { telegraph: null, anim: 'cast' as const, move: 0, recover: 0.6 };

/** So weit ruft die Horcherin die anderen herbei */ export const SHRIEK = 20;
/** Alle Blinden in Rufweite erfahren, wo der Held steht. */
export function callOut(w: World, a: Actor, t: Actor, r = SHRIEK) {
  for (const b of w.state.actors) if (!b.dead && isBlind(w, b) && dist(a.x, a.z, b.x, b.z) < r) { (b.mem.ear ??= {})[t.id] = w.state.time; b.mem.alert = true; b.mem.lastX = t.x; b.mem.lastZ = t.z; b.mem.lure = undefined; }
}

reg(Abilities,
  // ---------------------------------------------------------------- Kellerbewohner
  foe('cd_grope', 'Tastender Hieb', 2, 0.55, 1.3, { hits: [cone(2.4, 1.9, 1)] }),
  foe('cd_clutch', 'Festklammern', 2.3, 0.8, 7, { anim: 'slam', lunge: 0.9, recover: 0.8, hits: [cone(2.6, 1.2, 1.15, { status: [{ id: 'root', dur: 0.9 }] })] }),
  // ---------------------------------------------------------------- Horcherin
  foe('wl_poke', 'Trichterhieb', 1.9, 0.45, 2.4, { anim: 'thrust', hits: [cone(2.2, 1.2, 0.6, { knockback: 1.8 })] }),
  // Sie zeigt den anderen, wo ihr steht. Wer sie vorher ins Taumeln bringt, bleibt unentdeckt.
  foe('wl_shriek', '„Da sind sie!“', 17, 1.7, 11, { ...spell, telegraph: { k: 'circle', r: 3.4 }, anim: 'channel', element: 'spirit', active: 0.2, recover: 0.8, tags: ['snuff'], onActive: ({ w, a, target }) => {
    if (!target) return; w.emit({ type: 'fx', fx: 'shriek', x: a.x, z: a.z, r: 8, element: 'spirit' }); callOut(w, a, target); area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 3.4 }, look: 'sound_ring', element: 'spirit', arm: 0.15, dmg: 0.6, status: [{ id: 'silence', dur: 2 }] });
  } }),
  foe('wl_throw', 'Blechnapf', 11, 0.75, 3, { ...spell, anim: 'throw', onActive: ({ w, a, aim }) => { shot(w, a, { look: 'tin_bowl', element: 'physical', dir: aim, speed: 12, dmg: 0.75, radius: 0.3, life: 1 }); noiseAt(w, a.x + Math.sin(aim) * 8, a.z + Math.cos(aim) * 8, 8); } }),
  // ---------------------------------------------------------------- Gräber
  foe('td_pick', 'Spitzhacke', 2.7, 0.85, 2.2, { anim: 'slam', turn: 2.2, recover: 0.8, tags: ['heavy'], hits: [{ at: 0, shape: { k: 'rect', l: 3.2, w: 1.4 }, damage: 1.4, heavy: true, knockback: 0.8, fx: 'slam' }] }),
  foe('td_shovel', 'Erde ins Gesicht', 4.5, 0.6, 7, { anim: 'sweep', hits: [cone(4.8, 1, 0.55, { knockback: 1.4, status: [{ id: 'slow', dur: 1.8 }], fx: 'dirt_spray' })] }),
  foe('td_dive', 'Eingraben', 15, 0.6, 9, { aim: 'self', anim: 'slam', telegraph: null, move: 0, active: 0.35, recover: 0.05, onTick: ({ a, def }, t) => { a.y = -2 * Math.min(1, t / def.active); }, onEnd: ({ w, a }) => { a.y = -2; a.mem.under = w.state.time; w.status(a, 'invulnerable', 6); w.spawnZone({ look: 'earth_mound', element: 'physical', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: 1.1 }, life: 6, tags: ['mark', 'mound'] }); } }),
  foe('td_erupt', 'Hervorbrechen', 3, 0.85, 0, { aim: 'self', anim: 'spawn', unblockable: true, armored: true, turn: 0, move: 0, active: 0.25, recover: 0.9, tags: ['heavy', 'aoe'], hits: [circle(2.5, 1.65, 0, { heavy: true, knockback: 2.2, fx: 'dirt_burst' })], onTick: ({ a, def }, t) => { a.y = -2 * (1 - Math.min(1, t / def.active)); }, onEnd: ({ a }) => { a.y = 0; } }),
  // ---------------------------------------------------------------- Schellenträger
  foe('bb_wave', 'Schallwelle', 12, 0.85, 2.6, { ...spell, element: 'spirit', turn: 2.4, telegraph: { k: 'rect', l: 13.2, w: 1.6 }, onActive: ({ w, a, aim }) => { shot(w, a, { look: 'sound_wave', element: 'spirit', dir: aim, speed: 9, dmg: 0.95, radius: 0.8, life: 1.3, pierce: 3, knockback: 1.2 }); } }),
  // Drei Ringe laufen nach außen; zwischen ihnen ist es still.
  foe('bb_toll', 'Sturmgeläut', 9, 1.1, 10, { ...spell, element: 'spirit', anim: 'castGround', aim: 'self', recover: 1, tags: ['aoe'], onActive: ({ w, a }) => { ringWave(w, a, { look: 'sound_ring', element: 'spirit', arm: 0.5, dmg: 0.8, radii: [1.6, 4.3, 7], width: 1.4, delay: 0.42, status: [{ id: 'silence', dur: 1.5 }] }); } }),
  foe('bb_yoke', 'Jochstoß', 2, 0.5, 4, { anim: 'thrust', hits: [cone(2.4, 1.4, 0.65, { knockback: 2.4 })] }),
  // ---------------------------------------------------------------- Stollenfledermaus
  foe('cb_bite', 'Biss', 1.6, 0.45, 1.3, { lunge: 0.6, recover: 0.4, hits: [cone(1.9, 1.3, 0.85, { status: [{ id: 'bleed', dur: 3, chance: 0.3 }] })] }),
  foe('cb_swoop', 'Sturzflug', 6, 0.6, 6, { anim: 'leap', lunge: 5.2, active: 0.3, recover: 0.6, telegraph: { k: 'rect', l: 6.1, w: 1.1 }, hits: [{ at: 0.24, shape: { k: 'rect', l: 1.8, w: 1.1 }, damage: 1.15, knockback: 0.4 }] }),
  // ---------------------------------------------------------------- Balkenträger
  foe('bc_sweep', 'Balken schwingen', 4.4, 1.05, 3, { anim: 'sweep', armored: true, turn: 1.4, recover: 0.9, tags: ['heavy'], hits: [cone(5.2, 3, 1, { heavy: true, knockback: 2.8 })] }),
  // Er stößt den Balken in den Boden, und die Decke gibt nach.
  foe('bc_ram', 'Die Decke bebt', 5, 1.2, 7, { anim: 'slam', armored: true, unblockable: true, turn: 1.1, recover: 1.2, tags: ['heavy', 'aoe'], hits: [circle(2.8, 1.4, 2.6, { heavy: true, knockback: 1.6, fx: 'dirt_burst' })], onActive: ({ w, a, target }) => {
    w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); const c = target ?? a; for (let i = 0; i < 5; i++) { const an = w.rng.range(0, 6.283), r = i ? w.rng.range(1.5, 5) : 0; area(w, a, { x: c.x + Math.sin(an) * r, z: c.z + Math.cos(an) * r, shape: { k: 'circle', r: 1.4 }, look: 'rockfall', element: 'physical', arm: 1 + i * 0.16, dmg: 0.8, heavy: true, knockback: 0.8 }); }
  } }),
  foe('bc_hurl', 'Mauerbrocken', 14, 1.15, 9, { anim: 'throw', armored: true, turn: 1.6, recover: 1, telegraph: { k: 'rect', l: 16.3, w: 1.8 }, tags: ['heavy'], onActive: ({ w, a, aim }) => { shot(w, a, { look: 'boulder', element: 'physical', dir: aim, speed: 10, dmg: 1.3, radius: 0.8, life: 1.4, heavy: true, knockback: 2.4 }); } }),
);

type Row = Omit<EnemyDef, 'id' | 'name' | 'desc' | 'family' | 'role' | 'brain' | 'scale' | 'armor' | 'keep'> & Partial<Pick<EnemyDef, 'scale' | 'armor' | 'keep' | 'brain'>>;
const e = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], r: Row): EnemyDef => ({ id, name, desc, family, role, brain: id, scale: 1, armor: 8, keep: 1.4, ...r });
const res = (o: Partial<Record<Element, number>>) => o;
reg(Enemies,
  e('cellar_dweller', 'Kellerbewohner', 'Er ist blind und tastet sich voran. Bleib stehen, dann geht er an dir vorbei.', 'lost', 'swarm', { hp: 268, power: 28, speed: 3, radius: 0.48, poise: 36, xp: 14, abilities: ['cd_clutch', 'cd_grope'], sense: 12, cost: 1.5, resist: res({ shadow: 0.2, spirit: -0.25 }) }),
  e('wall_listener', 'Horcherin', 'Sie hört weiter als alle anderen und ruft sie herbei. Bring sie zum Taumeln, bevor sie ruft.', 'lost', 'support', { hp: 330, power: 27, speed: 3.1, radius: 0.45, scale: 1.05, poise: 28, xp: 26, abilities: ['wl_shriek', 'wl_throw', 'wl_poke'], sense: 16, keep: 7.5, cost: 3.5, resist: res({ spirit: -0.3 }) }),
  e('tunnel_digger', 'Stollengräber', 'Er gräbt seit hundert Jahren nach einem Ausgang. Er taucht ab und bricht dort hervor, wo er dich gehört hat.', 'lost', 'skirmisher', { hp: 420, power: 31, armor: 16, speed: 3.4, radius: 0.6, scale: 1.1, poise: 62, xp: 21, abilities: ['td_dive', 'td_shovel', 'td_pick', 'td_erupt'], sense: 13, cost: 3, resist: res({ poison: 0.3, lightning: -0.25 }) }),
  e('bell_bearer', 'Schellenträger', 'Mit seinen Glocken hat er den anderen früher den Weg gezeigt. Jetzt schlagen ihre Schallwellen Leute um.', 'lost', 'ranged', { hp: 300, power: 29, speed: 2.9, radius: 0.5, scale: 1.08, poise: 38, xp: 20, abilities: ['bb_toll', 'bb_yoke', 'bb_wave'], sense: 15, keep: 8, cost: 2.5, resist: res({ spirit: 0.3, physical: 0.05, ice: -0.25 }) }),
  e('cave_bat', 'Stollenfledermaus', 'Hört ausgezeichnet und kommt selten allein. Viel hält sie nicht aus.', 'beast', 'skirmisher', { hp: 168, power: 24, speed: 5.6, radius: 0.38, scale: 0.9, poise: 16, xp: 10, armor: 0, abilities: ['cb_swoop', 'cb_bite'], sense: 16, cost: 1.5, resist: res({ shadow: 0.3, fire: -0.35 }) }),
  e('beam_carrier', 'Balkenträger', 'Er hält die Decke fest, seit die Stützen gebrochen sind. Stößt er zu, fallen Steine herunter.', 'giant', 'bruiser', { hp: 1990, power: 57, armor: 34, speed: 1.95, radius: 1.3, scale: 2, poise: 330, xp: 64, abilities: ['bc_ram', 'bc_sweep', 'bc_hurl'], sense: 13, keep: 2.2, cost: 8, resist: res({ physical: 0.1, poison: 0.4, spirit: -0.25 }) }),
);
