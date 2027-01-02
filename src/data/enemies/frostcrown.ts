/** Angriffe und Werte der Gegner der Frostkrone. Verhalten: sim/ai/frost. Vorwarnzeiten wie in ./abilities. */
import type { EnemyDef } from '../../contracts/defs';
import type { Element, EnemyId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist } from '../../core/math';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area, beam, fan, shot } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { lineClear } from '../../sim/movement';
import { seen } from '../../sim/ai/senses';
import { addCold, bowls, setBowl } from '../../sim/world/cold';
import { foe } from './abilities';

const cone = (r: number, arc: number, damage: number, o = {}) => ({ at: 0, shape: { k: 'cone' as const, r, arc }, damage, knockback: 0.4, ...o });
const circle = (r: number, damage: number, offset = 0, o = {}) => ({ at: 0, shape: { k: 'circle' as const, r, offset }, damage, knockback: 1.2, ...o });
const spell = { telegraph: null, anim: 'cast' as const, move: 0, recover: 0.6, element: 'ice' as const };
const chill = (dur: number, stacks = 1) => ({ id: 'chill' as const, dur, stacks });

/** Umgibt einen Gegner mit Eis: ein Schild, den Feuer und Feuerschalen schmelzen. */
export function iceOver(w: World, a: Actor, share: number) { a.mem.iced = true; a.shield = Math.max(a.shield, a.stats.maxHp * share); w.emit({ type: 'fx', fx: 'ice_shell', x: a.x, z: a.z, r: a.radius + 0.5, element: 'ice' }); }
/** Reicht, um eine Schale zu löschen, von der Mitte aus */ export const SNUFF = 11;
export const litBowl = (w: World, a: { x: number; z: number }, r = SNUFF) => { let best = null, bd = r; for (const i of bowls(w)) if (i.state === 1) { const d = dist(i.x, i.z, a.x, a.z); if (d < bd && lineClear(w, a.x, a.z, i.x, i.z)) { bd = d; best = i; } } return best; };

reg(Abilities,
  // ---------------------------------------------------------------- Schneegänger
  foe('rw_wedge', 'Eiskeil', 2, 0.6, 1.6, { element: 'ice', recover: 0.6, hits: [cone(2.4, 1.5, 1, { status: [{ ...chill(3), chance: 0.4 }] })] }),
  foe('rw_crush', 'Schwerer Arm', 2.9, 0.95, 7, { element: 'ice', anim: 'slam', turn: 2, recover: 0.9, tags: ['heavy'], hits: [{ at: 0, shape: { k: 'rect', l: 3.5, w: 1.6 }, damage: 1.55, heavy: true, knockback: 1, status: [chill(4, 2)], fx: 'ice_slam' }] }),
  // ---------------------------------------------------------------- Schlittenhund
  foe('ih_bite', 'Biss', 1.9, 0.45, 1.3, { lunge: 0.7, recover: 0.4, hits: [cone(2.2, 1.3, 0.95, { status: [{ id: 'bleed', dur: 3, chance: 0.3 }] })] }),
  foe('ih_pounce', 'Niederreißen', 6.4, 0.6, 7, { anim: 'leap', lunge: 5, active: 0.32, recover: 0.7, telegraph: { k: 'rect', l: 6.1, w: 1.4 }, hits: [{ at: 0.26, shape: { k: 'rect', l: 2, w: 1.4 }, damage: 1.35, knockback: 0.3, status: [{ id: 'slow', dur: 1.6 }] }] }),
  foe('ih_howl', 'Geheul', 12, 0.8, 16, { anim: 'roar', aim: 'self', telegraph: null, move: 0, recover: 0.5, tags: ['buff'], onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'howl', x: a.x, z: a.z, r: 9, element: 'ice' }); for (const b of w.query(a.x, a.z, 10, (x) => x.team === a.team && x.defId === 'ice_hound')) w.status(b, 'haste', 6, { src: a }); } }),
  // ---------------------------------------------------------------- Schneegräber
  foe('sn_claw', 'Grabkralle', 2, 0.5, 1.4, { hits: [cone(2.4, 2, 1)] }),
  foe('sn_dive', 'Eingraben', 14, 0.55, 9, { aim: 'self', anim: 'slam', telegraph: null, move: 0, active: 0.35, recover: 0.05, onTick: ({ a, def }, t) => { a.y = -2 * Math.min(1, t / def.active); }, onEnd: ({ w, a }) => { a.y = -2; a.mem.under = w.state.time; a.shield = 0; w.status(a, 'invulnerable', 6); w.spawnZone({ look: 'snow_mound', element: 'ice', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: 1.1 }, life: 6, tags: ['mark', 'mound'] }); } }),
  // Der Hügel hält an, der Schnee reißt auf: Wer jetzt nicht geht, wird hochgeworfen.
  foe('sn_erupt', 'Aufbrechen', 3, 0.85, 0, { element: 'ice', aim: 'self', anim: 'spawn', unblockable: true, armored: true, turn: 0, move: 0, active: 0.25, recover: 0.8, tags: ['heavy', 'aoe'], hits: [circle(2.5, 1.7, 0, { heavy: true, knockback: 2.2, fx: 'snow_burst' })], onTick: ({ a, def }, t) => { a.y = -2 * (1 - Math.min(1, t / def.active)); }, onEnd: ({ a }) => { a.y = 0; } }),
  // ---------------------------------------------------------------- Zinnenwache
  foe('wa_bolt', 'Eisbolzen', 15, 1, 2.6, { element: 'ice', anim: 'bow', move: 0, turn: 2.2, recover: 0.9, telegraph: { k: 'rect', l: 16, w: 0.56 }, onActive: ({ w, a, aim }) => { shot(w, a, { look: 'ice_bolt', element: 'ice', dir: aim, speed: 20, dmg: 1.3, radius: 0.28, life: 0.75, pierce: 1, knockback: 0.6, status: [chill(3)] }); } }),
  foe('wa_volley', 'Dreifacher Bolzen', 11, 0.85, 9, { element: 'ice', anim: 'bow', move: 0, turn: 2.4, recover: 0.9, telegraph: { k: 'cone', r: 6, arc: 0.7 }, onActive: ({ w, a, aim }) => { fan(w, a, 3, 0.56, { look: 'ice_bolt', element: 'ice', dir: aim, speed: 14, dmg: 0.75, radius: 0.28, life: 0.9, status: [chill(3)] }); } }),
  foe('wa_icicles', 'Schuss ins Vordach', 14, 0.7, 12, { ...spell, anim: 'bow', aim: 'point', onActive: ({ w, a, aimX, aimZ }) => { w.emit({ type: 'fx', fx: 'bolt_up', x: a.x, z: a.z, r: 0.5, element: 'ice', x2: aimX, z2: aimZ }); for (const [dx, dz, t] of [[0, 0, 0.95], [1.9, 0.7, 1.15], [-1.2, 1.7, 1.35]] as const) area(w, a, { x: aimX + dx, z: aimZ + dz, shape: { k: 'circle', r: 1.5 }, look: 'icicle', element: 'ice', arm: t, dmg: 0.85, heavy: true, status: [chill(3)] }); } }),
  foe('wa_butt', 'Kolbenstoß', 1.8, 0.45, 4, { anim: 'thrust', recover: 0.4, hits: [cone(2.1, 1.3, 0.6, { knockback: 2.4 })] }),
  // ---------------------------------------------------------------- Frostweberin
  foe('we_needle', 'Eisnadel', 11, 0.8, 2.3, { ...spell, onActive: ({ w, a, aim, target }) => { shot(w, a, { look: 'ice_needle', element: 'ice', dir: aim, speed: 10, dmg: 0.9, homing: 0.6, targetId: target?.id, status: [chill(4)] }); } }),
  // Drei gespannte Fäden kreuzen sich unter dem Ziel; zwischen ihnen ist Platz.
  foe('we_threads', 'Gespannte Fäden', 11, 0.6, 9, { ...spell, anim: 'castGround', aim: 'point', onActive: ({ w, a, aimX, aimZ, aim }) => { for (const [o, t] of [[0.35, 0.95], [1.4, 1.1], [2.45, 1.25]] as const) { const d = aim + o; area(w, a, { x: aimX - Math.sin(d) * 4.5, z: aimZ - Math.cos(d) * 4.5, rot: d, shape: { k: 'rect', l: 9, w: 0.7 }, look: 'frost_thread', element: 'ice', arm: t, dmg: 0.6, status: [{ id: 'root', dur: 0.9 }, chill(3)] }); } } }),
  foe('we_shell', 'Eiskleid', 12, 1, 9, { ...spell, anim: 'castUp', tags: ['protect'], onActive: ({ w, a, target }) => { if (!w.isAlive(target) || target.team !== a.team) return; beam(w, 'frost_beam', a, target, 'ice'); iceOver(w, target, target.elite.length ? 0.12 : 0.28); } }),
  // Löscht eine Feuerschale. Wer sie beim Weben trifft und ins Taumeln bringt, rettet das Feuer.
  foe('we_snuff', 'Feuer ersticken', SNUFF + 1, 2, 10, { ...spell, anim: 'channel', aim: 'point', active: 0.1, recover: 0.5, tags: ['snuff'], onActive: ({ w, a, aimX, aimZ }) => { const i = litBowl(w, { x: aimX, z: aimZ }, 1); if (!i) return; beam(w, 'frost_beam', a, i, 'ice'); setBowl(w, i, false); } }),
  // ---------------------------------------------------------------- Wärmedieb
  foe('wt_grab', 'Klamme Finger', 1.9, 0.5, 1.5, { element: 'ice', lunge: 0.6, hits: [cone(2.2, 1.4, 0.95)] }),
  // Zieht Wärme statt Leben: Die Kälte des Opfers steigt, der Dieb wird satt und gefährlicher.
  foe('wt_sap', 'Wärme stehlen', 6.5, 0.9, 7, { ...spell, anim: 'channel', active: 2.4, turn: 2, tags: ['drain'], onTick: ({ w, a, target }, t, dt) => {
    if (!target || !seen(w, a, target) || dist(a.x, a.z, target.x, target.z) > 8.5 || !lineClear(w, a.x, a.z, target.x, target.z)) { if (a.action) { a.action.phase = 'recover'; a.action.t = a.action.windup + a.action.active; } return; }
    a.facing = angleTo(a.x, a.z, target.x, target.z); addCold(w, target, 13 * dt); if (Math.floor(t / 0.4) === Math.floor((t - dt) / 0.4) && t > dt) return;
    beam(w, 'warmth_drain', target, a, 'fire'); const got = w.damage(a, target, { amount: 0.3, element: 'ice', dot: true, secondary: true }); w.heal(a, a, got * 1.4); a.mem.heat = Math.min(6, (a.mem.heat ?? 0) + 1);
  } }),
  foe('wt_flare', 'Gestohlene Glut', 2.8, 0.95, 5, { element: 'fire', anim: 'roar', aim: 'self', recover: 0.8, tags: ['heavy'], hits: [circle(3.3, 1.7, 0, { heavy: true, knockback: 2, status: [{ id: 'burn', dur: 3 }], fx: 'ember_ring' })], onActive: ({ a }) => { a.mem.heat = 0; } }),
  // ---------------------------------------------------------------- Eisriese
  foe('gl_sweep', 'Weiter Arm', 4.1, 1, 3, { element: 'ice', anim: 'sweep', armored: true, turn: 1.5, recover: 0.9, tags: ['heavy'], hits: [cone(4.8, 2.6, 1, { heavy: true, knockback: 2.6 })] }),
  foe('gl_slam', 'Eisbruch', 4.6, 1.2, 6, { element: 'ice', anim: 'slam', armored: true, unblockable: true, turn: 1.1, recover: 1.2, tags: ['heavy', 'aoe'], hits: [circle(2.9, 1.45, 2.7, { heavy: true, knockback: 1.6, fx: 'ice_slam' })],
    // Aus dem Einschlag laufen drei Reihen Eisspitzen weiter.
    onActive: ({ w, a, aim }) => { const x = a.x + Math.sin(aim) * 2.7, z = a.z + Math.cos(aim) * 2.7, n = navOf(w); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); for (const o of [-0.75, 0, 0.75]) for (let i = 0; i < 3; i++) { const d = 3.8 + i * 1.9, px = x + Math.sin(aim + o) * d, pz = z + Math.cos(aim + o) * d; if (n.clearance(px, pz) < 0) break; area(w, a, { x: px, z: pz, shape: { k: 'circle', r: 0.95 }, look: 'ice_spikes', element: 'ice', arm: 0.55 + i * 0.22, dmg: 0.75, status: [chill(3)] }); } } }),
  foe('gl_roll', 'Schneekugel', 14, 1.15, 9, { element: 'ice', anim: 'throw', armored: true, turn: 1.6, recover: 1, telegraph: { k: 'rect', l: 16.1, w: 2 }, tags: ['heavy'], onActive: ({ w, a, aim }) => { shot(w, a, { look: 'snowball', element: 'ice', dir: aim, speed: 8, dmg: 1.3, radius: 0.95, life: 1.7, pierce: 9, heavy: true, knockback: 2.6, unblockable: true, status: [chill(4, 2)] }); } }),
);

type Row = Omit<EnemyDef, 'id' | 'name' | 'desc' | 'family' | 'role' | 'brain' | 'scale' | 'armor' | 'keep'> & Partial<Pick<EnemyDef, 'scale' | 'armor' | 'keep' | 'brain'>>;
const e = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], r: Row): EnemyDef => ({ id, name, desc, family, role, brain: id, scale: 1, armor: 8, keep: 1.4, ...r });
const res = (o: Partial<Record<Element, number>>) => o;
reg(Enemies,
  e('rime_walker', 'Schneegänger', 'Er wollte nur über den Pass. Das Eis auf ihm hält viel aus, aber am Feuer schmilzt es.', 'lost', 'swarm', { hp: 262, power: 27, speed: 2.8, radius: 0.5, scale: 1.05, poise: 42, xp: 14, abilities: ['rw_crush', 'rw_wedge'], sense: 12, cost: 1.5, resist: res({ ice: 0.5, fire: -0.35 }) }),
  e('ice_hound', 'Schlittenhund', 'Sein Geschirr hängt noch an ihm. Einer allein ist vorsichtig, im Rudel reißen sie dich um.', 'beast', 'skirmisher', { hp: 268, power: 28, speed: 5.4, radius: 0.5, poise: 34, xp: 14, abilities: ['ih_howl', 'ih_pounce', 'ih_bite'], sense: 16, cost: 2, resist: res({ ice: 0.5, fire: -0.3 }) }),
  e('snow_lurker', 'Schneegräber', 'Gräbt sich durch den Schnee und bricht unter dir hervor. Achte auf den Hügel, der dir folgt.', 'beast', 'skirmisher', { hp: 405, power: 31, armor: 14, speed: 3.6, radius: 0.65, scale: 1.1, poise: 60, xp: 20, abilities: ['sn_dive', 'sn_claw', 'sn_erupt'], sense: 14, cost: 3, resist: res({ ice: 0.5, fire: -0.35 }) }),
  e('crown_archer', 'Zinnenwache', 'Bewacht die Burg, bis jemand sie ablöst. Ihre Bolzen gehen durch zwei Leute hindurch.', 'knight', 'ranged', { hp: 296, power: 30, armor: 26, speed: 2.9, radius: 0.5, scale: 1.08, poise: 40, xp: 19, abilities: ['wa_icicles', 'wa_volley', 'wa_butt', 'wa_bolt'], sense: 17, keep: 9.5, cost: 2.5, resist: res({ ice: 0.4, lightning: -0.25 }) }),
  e('frost_weaver', 'Frostweberin', 'Webt anderen ein Kleid aus Eis und löscht eure Feuer. Bring sie dabei ins Taumeln, dann brennt es weiter.', 'caster', 'support', { hp: 372, power: 28, speed: 3, radius: 0.45, scale: 1.1, poise: 32, xp: 27, abilities: ['we_snuff', 'we_shell', 'we_threads', 'we_needle'], sense: 15, keep: 7.5, cost: 3.5, resist: res({ ice: 0.6, fire: -0.4 }) }),
  e('warmth_thief', 'Wärmedieb', 'Friert seit hundert Jahren und nimmt sich deine Wärme. Stirbt er, bekommst du sie zurück.', 'lost', 'drainer', { hp: 440, power: 30, speed: 3.7, radius: 0.5, scale: 1.05, poise: 48, xp: 22, abilities: ['wt_flare', 'wt_sap', 'wt_grab'], sense: 14, cost: 3, resist: res({ ice: 0.3, fire: 0.3, spirit: -0.25 }) }),
  e('glacier', 'Eisriese', 'Ein Stück Gletscher, das aufgestanden ist. Er ist langsam, und sein Eis hält länger als deine Geduld.', 'giant', 'bruiser', { hp: 1980, power: 57, armor: 34, speed: 1.9, radius: 1.3, scale: 2, poise: 330, xp: 64, abilities: ['gl_slam', 'gl_sweep', 'gl_roll'], sense: 13, keep: 2.2, cost: 8, resist: res({ ice: 0.7, fire: -0.35, poison: 0.5 }) }),
);
