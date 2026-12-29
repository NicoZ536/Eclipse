/** Karhaz' Soldaten: Angriffe und Werte. Verhalten: sim/ai/soldiers. Vorwarnzeiten wie in ./abilities. */
import type { EnemyDef, HitSpec } from '../../contracts/defs';
import type { Element, EnemyId } from '../../contracts/ids';
import type { Actor, Projectile } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist } from '../../core/math';
import { beam, shot } from '../../sim/ai/kit';
import { guardCheck } from '../../sim/combat/guard';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { DRUM_R, RAISE, dressing, driveStakes, drumRoll, raise } from '../../sim/ai/soldierKit';
import { foe } from './abilities';

const cone = (r: number, arc: number, damage: number, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'cone', r, arc }, damage, knockback: 0.4, ...o });
const bar = (l: number, w: number, damage: number, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'rect', l, w }, damage, knockback: 0.5, ...o });
/** Bricht eine laufende Handlung ab, ohne dass `onEnd` läuft */
const stop = (a: Actor) => { if (a.action) { a.action.phase = 'recover'; a.action.t = a.action.windup + a.action.active; } };
/** Der Haken holt Getroffene heran. Wer ihn von vorn blockt, bleibt stehen. */
export const haul = (w: World, p: Projectile, h: Actor) => {
  const a = w.actor(p.ownerId); if (!a || a.dead || w.has(h, 'invulnerable') || guardCheck(w, h, p.dir) !== 'none') return; const d = dist(a.x, a.z, h.x, h.z) - a.radius - h.radius - 0.9;
  beam(w, 'chain_haul', a, h, 'physical'); if (d > 0) w.push(h, angleTo(h.x, h.z, a.x, a.z), d); w.status(h, 'slow', 1.2, { src: a }); a.mem.caught = w.state.time; a.mem.next = Math.min(a.mem.next ?? 0, w.state.time + 0.6);
};

reg(Abilities,
  // ---------------------------------------------------------------- Pikenier
  foe('pike_thrust', 'Langer Stich', 4.3, 0.65, 2, { anim: 'thrust', turn: 2.6, recover: 0.6, hits: [bar(4.8, 0.9, 1.15)] }),
  foe('pike_lunge', 'Ausfall', 6.4, 0.9, 7, { anim: 'thrust', turn: 1.8, lunge: 2.4, active: 0.24, recover: 0.95, telegraph: { k: 'rect', l: 6.9, w: 1 }, tags: ['heavy'], hits: [bar(4.8, 1, 1.5, { at: 0.2, heavy: true, knockback: 1.2 })] }),
  foe('pike_shaft', 'Schaftstoß', 1.9, 0.45, 4, { anim: 'sweep', recover: 0.4, hits: [cone(2.2, 1.7, 0.5, { knockback: 2.6 })] }),
  // ---------------------------------------------------------------- Schildknecht
  foe('shield_shove', 'Schildstoß', 2.2, 0.6, 3.4, { anim: 'thrust', turn: 2.4, lunge: 1.1, recover: 0.7, hits: [cone(2.5, 1.3, 0.8, { knockback: 2.8, poise: 28, status: [{ id: 'slow', dur: 1.2 }] })] }),
  foe('shield_edge', 'Schildkante', 2.4, 0.95, 5.5, { anim: 'slam', turn: 1.6, recover: 0.95, tags: ['heavy'], hits: [{ at: 0, shape: { k: 'rect', l: 3.2, w: 1.5 }, damage: 1.5, heavy: true, knockback: 0.8, fx: 'slam' }] }),
  // ---------------------------------------------------------------- Armbrustschütze
  // Einer der härtesten Bolzen im Spiel, dafür lange gezielt; danach steht der Schütze beim Spannen offen.
  foe('xbow_bolt', 'Schwerer Bolzen', 13, 1.4, 3.2, { anim: 'bow', move: 0, turn: 1.7, recover: 0.5, telegraph: { k: 'rect', l: 15, w: 0.56 }, tags: ['heavy'], onActive: ({ w, a, aim }) => { a.mem.empty = true; shot(w, a, { look: 'heavy_bolt', element: 'physical', dir: aim, speed: 24, dmg: 1.9, radius: 0.28, life: 0.6, heavy: true, knockback: 1.6 }); } }),
  foe('xbow_reload', 'Armbrust spannen', 40, 0.45, 0, { anim: 'interact', aim: 'self', telegraph: null, move: 0, active: 2.4, recover: 0.2, tags: ['reload'], onEnd: ({ a }) => { a.mem.empty = false; } }),
  foe('xbow_kick', 'Tritt', 1.8, 0.45, 4, { anim: 'thrust', recover: 0.35, hits: [cone(2.1, 1.3, 0.5, { knockback: 2.4 })] }),
  // ---------------------------------------------------------------- Trommlerin
  // Solange sie trommelt, treibt sie an. Wer sie ins Taumeln bringt, beendet es sofort.
  foe('drum_march', 'Marschtakt', 40, 0.8, 5, { anim: 'channel', aim: 'self', telegraph: null, move: 0, active: 6, recover: 0.6, tags: ['buff'],
    onActive: ({ w, a }) => { w.spawnZone({ look: 'drum_circle', element: 'fire', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: DRUM_R }, life: 6.2, tags: ['mark'], mem: { onTick: whileCasting('drum_march') } }); }, onTick: ({ w, a }, t, dt) => drumRoll(w, a, t, dt) }),
  foe('drum_boom', 'Paukenschlag', 3.4, 0.85, 7, { anim: 'slam', recover: 0.7, tags: ['heavy'], hits: [cone(4, 1.5, 0.95, { heavy: true, knockback: 3, fx: 'drum_wave' })] }),
  // ---------------------------------------------------------------- Feldhelfer
  foe('medic_raise', 'Aufrichten', 2.6, 0.5, 8, { element: 'spirit', anim: 'channel', aim: 'point', telegraph: null, move: 0, active: RAISE, recover: 0.5, tags: ['raise'],
    onActive: ({ w, a }) => dressing(w, a, whileCasting('medic_raise')), onTick: ({ w, a }, t, dt) => { if (!raise.tick(w, a, t, dt)) stop(a); }, onEnd: ({ w, a }) => raise.done(w, a) }),
  foe('medic_salve', 'Verband anlegen', 9, 1, 8, { element: 'spirit', anim: 'castUp', telegraph: null, move: 0, recover: 0.6, tags: ['heal'], onActive: ({ w, a, target }) => { if (!w.isAlive(target) || target.team !== a.team) return; beam(w, 'bandage_beam', a, target, 'spirit'); w.heal(a, target, target.stats.maxHp * (target.elite.length ? 0.08 : 0.18)); } }),
  foe('medic_knife', 'Knochensäge', 1.8, 0.5, 2.2, { hits: [cone(2.1, 1.4, 0.8, { status: [{ id: 'bleed', dur: 3, chance: 0.4 }] })] }),
  // ---------------------------------------------------------------- Kettenwerfer
  foe('hook_throw', 'Haken werfen', 10, 0.8, 7, { anim: 'throw', move: 0, turn: 2.2, recover: 0.7, telegraph: { k: 'rect', l: 11.6, w: 0.8 }, onActive: ({ w, a, aim }) => { a.mem.caught = 0; const p = shot(w, a, { look: 'chain_hook', element: 'physical', dir: aim, speed: 18, dmg: 0.6, radius: 0.4, life: 0.58 }); p.mem.onHit = haul; } }),
  foe('hook_lash', 'Kettenhieb', 2.6, 0.6, 1.8, { anim: 'sweep', recover: 0.6, hits: [cone(3, 2.2, 1.1, { knockback: 0.3 })] }),
  // ---------------------------------------------------------------- Schanzgräber
  foe('sapper_stakes', 'Pfähle einschlagen', 9, 0.9, 11, { anim: 'castGround', aim: 'point', telegraph: null, move: 0, recover: 0.6, tags: ['wall'], onActive: ({ w, a, aimX, aimZ, aim }) => driveStakes(w, a, aimX, aimZ, aim) }),
  foe('sapper_spade', 'Schaufelhieb', 2.6, 0.75, 2.2, { anim: 'sweep', turn: 2.2, recover: 0.7, hits: [cone(3, 2.3, 1, { knockback: 1 })] }),
  foe('sapper_hammer', 'Rammhammer', 3, 1.1, 5.5, { anim: 'slam', armored: true, unblockable: true, turn: 1.3, recover: 1.1, tags: ['heavy', 'aoe'], hits: [{ at: 0, shape: { k: 'circle', r: 2, offset: 1.9 }, damage: 1.45, heavy: true, knockback: 1.6, fx: 'slam' }] }),
  // ---------------------------------------------------------------- Kriegshund
  foe('hound_snap', 'Zuschnappen', 1.8, 0.45, 1.5, { lunge: 0.7, recover: 0.4, hits: [cone(2, 1.3, 0.9, { knockback: 0.2 })] }),
  foe('hound_heel', 'Fersenbiss', 3.4, 0.5, 4.5, { anim: 'leap', lunge: 1.9, active: 0.2, recover: 0.6, telegraph: { k: 'rect', l: 3.1, w: 1.1 }, hits: [bar(1.6, 1.1, 1.35, { at: 0.16, knockback: 0.2, status: [{ id: 'bleed', dur: 4 }, { id: 'slow', dur: 1 }] })] }),
);

/** Eine begleitende Zone endet, sobald ihr Urheber etwas anderes tut. */
function whileCasting(id: string) { return (w: World, z: { ownerId: number; mem: Record<string, unknown> }) => { const a = w.actor(z.ownerId); if (!a || a.dead || a.action?.id !== id || a.action.phase === 'recover') z.mem.done = true; }; }

type Row = Omit<EnemyDef, 'id' | 'name' | 'desc' | 'family' | 'role' | 'brain' | 'scale' | 'armor' | 'keep'> & Partial<Pick<EnemyDef, 'scale' | 'armor' | 'keep'>>;
const e = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], r: Row): EnemyDef => ({ id, name, desc, family, role, brain: id, scale: 1, armor: 8, keep: 1.4, ...r });
const res = (o: Partial<Record<Element, number>>) => o;
reg(Enemies,
  e('sol_pike', 'Pikenier', 'Sticht von weit weg, aber nur geradeaus. Tritt zur Seite und geh dann nah heran.', 'knight', 'skirmisher', { hp: 300, power: 31, armor: 22, speed: 3.4, radius: 0.45, poise: 42, xp: 15, abilities: ['pike_lunge', 'pike_shaft', 'pike_thrust'], sense: 14, keep: 3, cost: 2, resist: res({ lightning: -0.2 }) }),
  e('sol_shield', 'Schildknecht', 'Stellt sich vor seine Schützen und blockt alles von vorn. Greif ihn von hinten an.', 'knight', 'tank', { hp: 640, power: 32, armor: 46, speed: 2.9, radius: 0.55, scale: 1.08, poise: 100, xp: 24, abilities: ['shield_edge', 'shield_shove'], sense: 13, keep: 1.8, cost: 3.5, resist: res({ lightning: -0.25 }) }),
  e('sol_crossbow', 'Armbrustschütze', 'Zielt lange und schießt sehr hart. Danach muss er die Armbrust spannen, und das ist deine Gelegenheit.', 'knight', 'ranged', { hp: 235, power: 33, armor: 14, speed: 3.1, radius: 0.45, poise: 28, xp: 16, abilities: ['xbow_kick', 'xbow_bolt', 'xbow_reload'], sense: 17, keep: 9, cost: 2.5, resist: res({ fire: -0.2 }) }),
  e('sol_drum', 'Trommlerin', 'Solange sie trommelt, sind die Soldaten um sie herum schneller und stärker. Bring sie ins Taumeln, dann hört sie auf.', 'knight', 'support', { hp: 310, power: 27, armor: 14, speed: 3, radius: 0.5, poise: 34, xp: 22, abilities: ['drum_march', 'drum_boom'], sense: 14, keep: 7, cost: 3, resist: res({ fire: -0.2 }) }),
  e('sol_medic', 'Feldhelfer', 'Richtet gefallene Soldaten wieder auf. Triff ihn, solange er neben einem kniet, dann bricht er ab.', 'knight', 'support', { hp: 300, power: 26, armor: 10, speed: 3.7, radius: 0.45, poise: 26, xp: 22, abilities: ['medic_raise', 'medic_salve', 'medic_knife'], sense: 14, keep: 7, cost: 3, resist: res({ spirit: 0.2, poison: -0.25 }) }),
  e('sol_hook', 'Kettenwerfer', 'Wirft einen Haken und zieht dich zu sich heran. Weich zur Seite aus oder blocke den Wurf.', 'knight', 'drainer', { hp: 410, power: 31, armor: 24, speed: 3.2, radius: 0.5, scale: 1.05, poise: 55, xp: 20, abilities: ['hook_throw', 'hook_lash'], sense: 15, cost: 3, resist: res({ lightning: -0.25 }) }),
  e('sol_sapper', 'Schanzgräber', 'Schlägt Pfähle in den Boden, die dir den Weg versperren. Zerschlag sie oder spring mit einer Ausweichrolle hindurch.', 'knight', 'bruiser', { hp: 860, power: 37, armor: 28, speed: 2.6, radius: 0.65, scale: 1.18, poise: 150, xp: 34, abilities: ['sapper_stakes', 'sapper_hammer', 'sapper_spade'], sense: 13, keep: 1.8, cost: 5, resist: res({ poison: 0.2, ice: -0.2 }) }),
  e('war_hound', 'Kriegshund', 'Ist schnell, läuft im Kreis um dich herum und beißt von hinten zu. Dreh dich mit ihm.', 'beast', 'swarm', { hp: 185, power: 26, armor: 4, speed: 5.6, radius: 0.45, poise: 24, xp: 9, abilities: ['hound_heel', 'hound_snap'], sense: 16, cost: 1.2, resist: res({ fire: -0.25 }) }),
);
