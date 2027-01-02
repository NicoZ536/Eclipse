/** Angriffe und Werte der Gegner im Land im Morgen (docs/MORGENLAND.md). Verhalten: sim/ai/morning. Vorwarnzeiten wie in ./abilities. */
import type { EnemyDef } from '../../contracts/defs';
import type { Element, EnemyId } from '../../contracts/ids';
import type { Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area, fan, shot } from '../../sim/ai/kit';
import { foretell, shroud } from '../../sim/ai/morningKit';
import { litCover } from '../../sim/world/light';
import { chargeTick, foe, halt } from './abilities';

const cone = (r: number, arc: number, damage: number, o = {}) => ({ at: 0, shape: { k: 'cone' as const, r, arc }, damage, knockback: 0.4, ...o });
const circle = (r: number, damage: number, offset = 0, o = {}) => ({ at: 0, shape: { k: 'circle' as const, r, offset }, damage, knockback: 1.2, ...o });
const spell = { telegraph: null, anim: 'cast' as const, move: 0, recover: 0.6, element: 'shadow' as const };
const slow = (dur: number) => ({ id: 'slow' as const, dur });
/** Reichweite des Löschhütchens und Dauer der Ansage */ export const SNUFF_REACH = 8, SNUFF_TIME = 2.4;
/** So weit trägt das Läuten, und so lange läutet der Diener */ export const BELL = 9, BELL_TIME = 3;

reg(Abilities,
  // ---------------------------------------------------------------- Tuchgänger
  foe('vk_grasp', 'Zugreifen', 2, 0.55, 1.5, { element: 'shadow', hits: [cone(2.3, 1.5, 1)] }),
  foe('vk_smother', 'Unter das Tuch ziehen', 2.7, 0.95, 7, { element: 'shadow', anim: 'slam', turn: 2, recover: 0.9, tags: ['heavy'], hits: [circle(1.7, 1.45, 1.6, { heavy: true, knockback: 0.3, status: [slow(2)], fx: 'cloth_slam' })] }),
  // ---------------------------------------------------------------- Ladenträger
  foe('ld_shove', 'Laden vorstoßen', 2.3, 0.6, 4, { anim: 'thrust', lunge: 1, recover: 0.6, hits: [{ at: 0, shape: { k: 'rect', l: 2.8, w: 2 }, damage: 0.85, knockback: 2.6, poise: 30, status: [slow(1.2)] }] }),
  foe('ld_crush', 'Laden niederschlagen', 3.6, 1.05, 6, { anim: 'slam', unblockable: true, armored: true, turn: 1.6, recover: 1.1, tags: ['heavy'], hits: [{ at: 0, shape: { k: 'rect', l: 4.2, w: 2.2 }, damage: 1.8, heavy: true, knockback: 1.4, fx: 'shutter_slam' }] }),
  // ---------------------------------------------------------------- Nachtfalter
  foe('nm_sting', 'Rüsselstich', 1.7, 0.45, 1.4, { lunge: 0.6, recover: 0.4, hits: [cone(2, 1.3, 0.9, { knockback: 0.1 })] }),
  foe('nm_dive', 'Sturzflug', 6.6, 0.65, 6, { anim: 'leap', lunge: 5.4, active: 0.34, recover: 0.8, telegraph: { k: 'rect', l: 6.5, w: 1.3 }, hits: [{ at: 0.28, shape: { k: 'rect', l: 2, w: 1.3 }, damage: 1.3, knockback: 0.3 }] }),
  // Streift vorbei und lässt Staub fallen; nach dem Stoß ist er wieder auf Abstand.
  foe('nm_dust', 'Staubiger Vorbeiflug', 5.4, 0.6, 9, { element: 'poison', anim: 'dash', lunge: 6, active: 0.42, recover: 0.5, telegraph: { k: 'rect', l: 7, w: 1.4 }, onTick: chargeTick({ dmg: 0.7, width: 0.7, knockback: 0.3, heavy: false }), onEnd: (c) => { halt(c); const { w, a } = c; area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 1.5 }, look: 'wing_dust', element: 'poison', arm: 0.6, life: 2.4, every: 0.6, dmg: 0.22, status: [slow(0.8)] }); } }),
  // ---------------------------------------------------------------- Kerzenlöscher
  foe('ks_pole', 'Lange Stange', 5.2, 0.75, 2.4, { anim: 'thrust', move: 0, turn: 2.4, recover: 0.7, hits: [{ at: 0, shape: { k: 'rect', l: 5.8, w: 0.9 }, damage: 1.1, knockback: 1.6 }] }),
  foe('ks_smoke', 'Rauchkugeln', 11, 0.85, 4.5, { ...spell, onActive: ({ w, a, aim, target }) => { fan(w, a, 2, 0.7, { look: 'smoke_ball', element: 'shadow', dir: aim, speed: 6.5, dmg: 0.7, radius: 0.42, life: 2.6, homing: 0.9, targetId: target?.id, status: [slow(1.4)] }); } }),
  foe('ks_wax', 'Heißes Wachs', 9, 0.6, 9, { ...spell, element: 'fire', anim: 'castGround', aim: 'point', onActive: ({ w, a, aimX, aimZ }) => { w.emit({ type: 'fx', fx: 'wax_throw', x: a.x, z: a.z, r: 0.5, element: 'fire', x2: aimX, z2: aimZ }); area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: 2.1 }, look: 'wax_pool', element: 'fire', arm: 0.95, life: 3.5, every: 0.6, dmg: 0.35, status: [slow(0.8)] }); } }),
  // Hängt einen hellen Platz zu. Wer ihn dabei ins Taumeln bringt, behält das Licht. Nie in der Arena eines Bosses.
  foe('ks_snuff', 'Licht löschen', 24, SNUFF_TIME, 10, { ...spell, anim: 'castGround', aim: 'point', active: 0.1, tags: ['snuff'],
    onStart: ({ w, a }) => { const i = litCover(w, { x: a.action!.aimX, z: a.action!.aimZ }, 1); if (i) foretell(w, a, i, SNUFF_TIME + 0.05); },
    onActive: ({ w, a, aimX, aimZ }) => { const i = litCover(w, { x: aimX, z: aimZ }, 1, (q) => !q.data.arena); if (i && shroud(w, a, i)) ((w.mem.snuffed ??= {}) as Record<string, boolean>)[fightKey(a)] = true; } }),
  // ---------------------------------------------------------------- Glockendiener
  foe('bf_ring', 'Zum Dienst läuten', 14, 0.9, 9, { ...spell, element: 'arcane', aim: 'self', anim: 'channel', active: BELL_TIME, tags: ['buff'],
    onActive: ({ w, a }) => { const id = a.action?.id; w.spawnZone({ look: 'bell_circle', element: 'arcane', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: BELL }, life: BELL_TIME, tags: ['mark'], mem: { onTick: (w2: World, z: Zone) => { if (w2.actor(z.ownerId)?.action?.id !== id) z.mem.done = true; } } }); },
    onTick: ({ w, a }, t, dt) => { if (t > dt && Math.floor(t / 0.75) === Math.floor((t - dt) / 0.75)) return; w.emit({ type: 'fx', fx: 'house_bell', x: a.x, z: a.z, r: BELL, element: 'arcane' }); for (const b of w.query(a.x, a.z, BELL, (x) => x.team === a.team && x !== a && x.defId !== 'bell_footman')) w.status(b, 'haste', 5, { src: a }); } }),
  foe('bf_chime', 'Schriller Ton', 10, 0.6, 5, { ...spell, element: 'arcane', anim: 'castUp', aim: 'point', onActive: ({ w, a, aimX, aimZ }) => { area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: 1.9 }, look: 'bell_tone', element: 'arcane', arm: 0.9, dmg: 0.95, status: [{ id: 'weaken', dur: 3 }] }); } }),
  foe('bf_board', 'Klingelbrett', 1.8, 0.5, 2.5, { anim: 'attack1', hits: [cone(2.1, 1.4, 0.7, { knockback: 2.2 })] }),
  // ---------------------------------------------------------------- Vogelscheuche
  foe('vs_sweep', 'Balken schwingen', 4.2, 1, 3, { anim: 'sweep', armored: true, turn: 1.5, recover: 0.9, tags: ['heavy'], hits: [cone(4.9, 2.8, 1, { heavy: true, knockback: 2.6 })] }),
  foe('vs_slam', 'Mit beiden Armen', 4.5, 1.2, 6, { anim: 'slam', armored: true, unblockable: true, turn: 1.1, recover: 1.2, tags: ['heavy', 'aoe'], hits: [circle(2.9, 1.5, 2.6, { heavy: true, knockback: 1.8, fx: 'straw_slam' })],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); for (const [o, t] of [[-1, 0.85], [1, 1.05]] as const) area(w, a, { x: a.x + Math.sin(aim + o * 0.75) * 5.6, z: a.z + Math.cos(aim + o * 0.75) * 5.6, shape: { k: 'circle', r: 1.6 }, look: 'straw_drop', element: 'physical', arm: t, dmg: 0.7 }); } }),
  foe('vs_crows', 'Krähen werfen', 14, 0.95, 8, { anim: 'throw', telegraph: { k: 'cone', r: 4, arc: 1.1 }, armored: true, turn: 1.8, recover: 0.9, onActive: ({ w, a, aim, target }) => { for (const o of [-0.5, 0, 0.5]) shot(w, a, { look: 'crow', element: 'physical', dir: aim + o, speed: 9, dmg: 0.7, radius: 0.4, life: 2, homing: 1.1, targetId: target?.id, status: [{ id: 'bleed', dur: 3 }] }); } }),
);
/** Ein Kampf = ein Raum; wer in keinem Raum steht, zählt für sich */
export const fightKey = (a: { id: number; mem: Record<string, any> }) => ((a.mem.roomId ?? -1) >= 0 ? `r${a.mem.roomId}` : `a${a.id}`);

type Row = Omit<EnemyDef, 'id' | 'name' | 'desc' | 'family' | 'role' | 'brain' | 'scale' | 'armor' | 'keep'> & Partial<Pick<EnemyDef, 'scale' | 'armor' | 'keep'>>;
const e = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], r: Row): EnemyDef => ({ id, name, desc, family, role, brain: id, scale: 1, armor: 8, keep: 1.4, ...r });
const res = (o: Partial<Record<Element, number>>) => o;
reg(Enemies,
  e('veil_walker', 'Tuchgänger', 'Hat sich ein Leintuch übergezogen, um durch das Licht zu kommen. Reiß es ihm mit einem schweren Treffer herunter.', 'lost', 'swarm', { hp: 262, power: 27, speed: 2.9, radius: 0.5, scale: 1.05, poise: 42, xp: 15, abilities: ['vk_smother', 'vk_grasp'], sense: 13, cost: 1.5, resist: res({ fire: -0.3, shadow: 0.2 }) }),
  e('shutter_guard', 'Ladenträger', 'Trägt einen Fensterladen als Schild. Greif ihn von hinten an oder locke ihn ins Licht, dann lässt er ihn sinken.', 'knight', 'tank', { hp: 742, power: 32, armor: 46, speed: 2.6, radius: 0.65, scale: 1.18, poise: 110, xp: 27, abilities: ['ld_crush', 'ld_shove'], sense: 12, keep: 1.8, cost: 4, resist: res({ fire: -0.2, lightning: -0.2 }) }),
  e('night_moth', 'Nachtfalter', 'Fliegt im Schwarm und sticht von oben zu. Helle Plätze meidet er, darum bist du im Licht oft vor ihm sicher.', 'beast', 'skirmisher', { hp: 150, power: 24, speed: 5.2, radius: 0.42, poise: 26, xp: 9, abilities: ['nm_dust', 'nm_dive', 'nm_sting'], sense: 15, cost: 1, resist: res({ fire: -0.4, poison: 0.5 }) }),
  e('candle_snuffer', 'Kerzenlöscher', 'Stößt mit einer langen Stange zu und hängt einen hellen Platz wieder zu. Bring ihn dabei ins Taumeln, dann bleibt es hell.', 'caster', 'ranged', { hp: 330, power: 29, speed: 3, radius: 0.45, scale: 1.12, poise: 34, xp: 24, abilities: ['ks_snuff', 'ks_wax', 'ks_smoke', 'ks_pole'], sense: 15, keep: 5, cost: 3, resist: res({ fire: 0.2, shadow: 0.3, spirit: -0.25 }) }),
  e('bell_footman', 'Glockendiener', 'Läutet, und die anderen greifen schneller an. Besiege ihn zuerst.', 'caster', 'support', { hp: 300, power: 27, armor: 14, speed: 3.1, radius: 0.45, scale: 0.95, poise: 32, xp: 24, abilities: ['bf_ring', 'bf_board', 'bf_chime'], sense: 15, keep: 7, cost: 3, resist: res({ arcane: 0.3, lightning: -0.25 }) }),
  e('scarecrow', 'Vogelscheuche', 'Steht still im Feld, bis du nah genug bist. Dann schlägt sie mit beiden Armen zu. Feuer verträgt ihr Stroh schlecht.', 'giant', 'bruiser', { hp: 1980, power: 57, armor: 20, speed: 2, radius: 1.1, scale: 1.7, poise: 320, xp: 64, abilities: ['vs_slam', 'vs_sweep', 'vs_crows'], sense: 13, keep: 2.2, cost: 8, resist: res({ fire: -0.45, poison: 0.5 }) }),
);
