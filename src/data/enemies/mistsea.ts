/** Angriffe und Werte der Gegner im Nebelmeer. Verhalten: sim/ai/mistsea. Vorwarnzeiten wie in ./abilities. */
import type { EffectDef, EnemyDef } from '../../contracts/defs';
import type { Element, EnemyId } from '../../contracts/ids';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleDiff, angleTo, dist } from '../../core/math';
import { area, beam, shot } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { seen } from '../../sim/ai/senses';
import { lineClear } from '../../sim/movement';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { foe } from './abilities';
import { haul } from './soldiers';

const cone = (r: number, arc: number, damage: number, o = {}) => ({ at: 0, shape: { k: 'cone' as const, r, arc }, damage, knockback: 0.4, ...o });
const circle = (r: number, damage: number, offset = 0, o = {}) => ({ at: 0, shape: { k: 'circle' as const, r, offset }, damage, knockback: 1.2, ...o });
const spell = { telegraph: null, anim: 'cast' as const, move: 0, recover: 0.6, element: 'spirit' as const };
const wet = (dur: number) => ({ id: 'wet' as const, dur });

/** Liegt gerade alles trocken? Ohne Meer (Übungsplatz, Tests) wechselt es nach der Uhr. */
export const ebbing = (w: World): boolean => (w.state.run.sea ? !w.state.run.sea.flood : Math.floor(w.state.time / 50) % 2 === 1);

// ---------------------------------------------------------------- Panzerkrabbe
/** halber Winkel, den der Panzer deckt */ export const SHELL_ARC = 1.25;
export const shellUp = (a: Actor) => a.action?.id !== 'stagger' && a.action?.id !== 'sc_slam';
/** Von vorn und von der Seite prallt das meiste ab, von hinten nicht. Nach dem Scherenschlag liegt sie kurz offen. */
export const shellPlate: EffectDef = { id: 'crab_shell', incoming: ({ w, a, source }) => {
  if (!source || source === a || !shellUp(a) || Math.abs(angleDiff(a.facing, angleTo(a.x, a.z, source.x, source.z))) > SHELL_ARC) return 1;
  if (!(a.mem.clangAt > w.state.time)) { a.mem.clangAt = w.state.time + 0.25; w.emit({ type: 'fx', fx: 'shell_clang', x: a.x + Math.sin(a.facing) * a.radius, z: a.z + Math.cos(a.facing) * a.radius, r: 0.8, element: 'physical', dir: a.facing }); } return 0.35;
} };

// ---------------------------------------------------------------- Irrlichtfischer
/** Der Köder: Wer ihm zu nahe kommt, löst den Haken aus. */
export const LURE = { near: 1.9, snap: 2.5, life: 7 };
function lureTick(w: World, z: Zone) {
  const a = w.actor(z.ownerId); if (!a || a.dead) { z.mem.done = true; return; } if (!w.heroes.some((h) => w.isAlive(h) && dist(h.x, h.z, z.x, z.z) < LURE.near)) return;
  z.mem.done = true; w.emit({ type: 'fx', fx: 'lure_flare', x: z.x, z: z.z, r: 1, element: 'spirit' });
  area(w, a, { x: z.x, z: z.z, shape: { k: 'circle', r: LURE.snap }, look: 'lure_snap', element: 'physical', arm: 0.75, dmg: 1.05, status: [{ id: 'root', dur: 1.1 }, { id: 'bleed', dur: 3 }] });
}

// ---------------------------------------------------------------- Ankerträger
/** Der Anker steckt nach dem Wurf so lange im Boden */ export const STUCK = 2.8;

reg(Abilities,
  // ---------------------------------------------------------------- Ertrunkener Matrose
  foe('ws_slash', 'Entermesser', 2, 0.5, 1.5, { hits: [cone(2.4, 1.6, 1)] }),
  foe('ws_hook', 'Enterhaken', 8.5, 0.85, 8, { anim: 'throw', move: 0, turn: 2.2, recover: 0.7, telegraph: { k: 'rect', l: 9, w: 0.8 }, onActive: ({ w, a, aim }) => { a.mem.caught = 0; shot(w, a, { look: 'boat_hook', element: 'physical', dir: aim, speed: 17, dmg: 0.6, radius: 0.4, life: 0.52 }).mem.onHit = haul; } }),
  // ---------------------------------------------------------------- Panzerkrabbe
  foe('sc_pinch', 'Zukneifen', 2.3, 0.6, 2, { recover: 0.6, turn: 2, hits: [cone(2.9, 1.2, 1.05, { status: [{ id: 'slow', dur: 1.4 }] })] }),
  foe('sc_slam', 'Scherenschlag', 3, 1, 6, { anim: 'slam', armored: true, turn: 1.4, recover: 1.7, tags: ['heavy'], hits: [circle(2.1, 1.65, 1.9, { heavy: true, knockback: 1.2, fx: 'slam' })] }),
  foe('sc_scuttle', 'Seitenlauf', 7, 0.7, 7, { anim: 'dash', lunge: 6, active: 0.5, recover: 0.6, telegraph: { k: 'rect', l: 7, w: 2 }, tags: ['charge'], hits: [{ at: 0.12, shape: { k: 'rect', l: 2.2, w: 2 }, damage: 0.8, knockback: 2.4 }] }),
  // ---------------------------------------------------------------- Sturmmöwe
  foe('sg_dive', 'Sturzflug', 9, 0.75, 4.5, { anim: 'dash', lunge: 8.4, active: 0.42, recover: 0.7, turn: 2.4, telegraph: { k: 'rect', l: 9, w: 1.3 }, hits: [{ at: 0.1, shape: { k: 'rect', l: 1.8, w: 1.3 }, damage: 0.95, knockback: 0.5 }, { at: 0.3, shape: { k: 'rect', l: 1.8, w: 1.3 }, damage: 0.95, knockback: 0.5 }] }),
  foe('sg_cry', 'Kreischen', 11, 0.8, 15, { anim: 'roar', aim: 'self', telegraph: null, move: 0, recover: 0.5, tags: ['buff'], onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'gull_cry', x: a.x, z: a.z, r: 8, element: 'physical' }); for (const b of w.query(a.x, a.z, 9, (x) => x.team === a.team && x.defId === 'storm_gull')) w.status(b, 'haste', 5, { src: a }); } }),
  foe('sg_peck', 'Schnabelhieb', 1.8, 0.45, 1.5, { hits: [cone(2.1, 1.2, 0.8, { status: [{ id: 'bleed', dur: 3, chance: 0.3 }] })] }),
  // ---------------------------------------------------------------- Ankerträger
  // Der Anker schlägt ein und steckt fest. Bis er ihn zurückreißt, steht der Hüne ohne Waffe da.
  foe('ah_throw', 'Anker werfen', 9.5, 1.15, 9, { anim: 'throw', armored: true, move: 0, turn: 1.4, active: 0.1, recover: STUCK, telegraph: null, aim: 'point', tags: ['heavy'],
    onActive: ({ w, a, aimX, aimZ }) => { const d = Math.min(9, dist(a.x, a.z, aimX, aimZ)), dir = angleTo(a.x, a.z, aimX, aimZ), x = a.x + Math.sin(dir) * d, z = a.z + Math.cos(dir) * d; a.mem.anchor = { x, z }; w.emit({ type: 'fx', fx: 'anchor_throw', x: a.x, z: a.z, r: 1, element: 'physical', x2: x, z2: z });
      area(w, a, { x, z, shape: { k: 'circle', r: 2.2 }, look: 'anchor_fall', element: 'physical', arm: 0.75, life: STUCK - 0.6, dmg: 1.6, heavy: true, knockback: 1.6 }); w.status(a, 'vulnerable', STUCK); } }),
  // Die Kette kommt zurück: Wer auf ihr steht, wird mitgerissen.
  foe('ah_drag', 'Anker heranreißen', 40, 0.8, 0, { anim: 'sweep', armored: true, move: 0, aim: 'point', turn: 4, recover: 0.6, telegraph: null, tags: ['heavy'],
    onStart: ({ w, a }) => { const p = a.mem.anchor; if (!p) return; area(w, a, { x: a.x, z: a.z, rot: angleTo(a.x, a.z, p.x, p.z), shape: { k: 'rect', l: dist(a.x, a.z, p.x, p.z) + 1, w: 1.8 }, look: 'anchor_drag', element: 'physical', arm: 0.8, dmg: 1.05, heavy: true, knockback: 1.4 }); }, onActive: ({ a }) => { a.mem.anchor = null; } }),
  foe('ah_sweep', 'Kette schwingen', 3.8, 0.95, 3, { anim: 'sweep', armored: true, turn: 1.6, recover: 0.8, tags: ['heavy'], hits: [cone(4.5, 2.7, 0.95, { heavy: true, knockback: 2.6 })] }),
  foe('ah_slam', 'Ankerschlag', 4, 1.15, 5, { anim: 'slam', armored: true, unblockable: true, turn: 1.2, recover: 1.1, tags: ['heavy', 'aoe'], hits: [circle(2.6, 1.5, 2.4, { heavy: true, knockback: 1.6, fx: 'slam' })], onActive: ({ w, a }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 }); } }),
  // ---------------------------------------------------------------- Nebelsängerin
  // Das Lied zieht langsam zu ihr. Wer sie ins Taumeln bringt, beendet es.
  foe('fs_song', 'Lied im Nebel', 12, 1, 12, { ...spell, anim: 'channel', active: 4, tags: ['song'], onActive: ({ w, a }) => { w.spawnZone({ look: 'fog_song', element: 'spirit', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: SONG_R }, life: 4.1, tags: ['mark'], mem: { onTick: (w2: World, z: Zone) => { if (a.dead || a.action?.id !== 'fs_song') z.mem.done = true; } } }); },
    onTick: ({ w, a }, t, dt) => { for (const h of w.heroes) { const d = dist(h.x, h.z, a.x, a.z); if (!w.isAlive(h) || d > SONG_R || d < 2 || !lineClear(w, a.x, a.z, h.x, h.z)) continue; w.push(h, angleTo(h.x, h.z, a.x, a.z), 1.5 * dt); if (Math.floor(t / 0.8) !== Math.floor((t - dt) / 0.8)) { w.status(h, 'slow', 1, { src: a }); w.damage(a, h, { amount: 0.22, element: 'spirit', dot: true, secondary: true }); } } } }),
  foe('fs_wisp', 'Kalter Hauch', 11, 0.8, 2.5, { ...spell, onActive: ({ w, a, aim, target }) => { shot(w, a, { look: 'fog_wisp', element: 'spirit', dir: aim, speed: 8.5, dmg: 0.95, homing: 0.7, targetId: target?.id, status: [wet(4)] }); } }),
  foe('fs_veil', 'Schleier', 10, 0.9, 14, { ...spell, anim: 'castUp', tags: ['protect'], onActive: ({ w, a, target }) => { if (!w.isAlive(target) || target.team !== a.team) return; beam(w, 'fog_beam', a, target, 'spirit'); w.status(target, 'fortify', 6, { src: a }); target.shield = Math.max(target.shield, target.stats.maxHp * (target.elite.length ? 0.1 : 0.22)); } }),
  // ---------------------------------------------------------------- Irrlichtfischer
  foe('lf_cast', 'Köder auswerfen', 11, 0.7, 6, { anim: 'throw', telegraph: null, aim: 'point', move: 0, recover: 0.6, onActive: ({ w, a, aimX, aimZ }) => {
    w.emit({ type: 'fx', fx: 'lure_throw', x: a.x, z: a.z, r: 0.5, element: 'spirit', x2: aimX, z2: aimZ }); if (!navOf(w).fits(aimX, aimZ, 0.3)) return; for (const z of w.state.zones) if (z.ownerId === a.id && z.look === 'lure') z.mem.done = true;
    area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: LURE.near }, look: 'lure', element: 'spirit', arm: 0.7, life: LURE.life, tags: ['mark'], mem: { onTick: lureTick } }); } }),
  foe('lf_whip', 'Angelhaken', 5.5, 0.7, 2.2, { anim: 'attack1', turn: 2.4, recover: 0.6, telegraph: { k: 'rect', l: 6, w: 0.9 }, hits: [{ at: 0, shape: { k: 'rect', l: 6, w: 0.9 }, damage: 0.95, knockback: -1.6, status: [{ id: 'bleed', dur: 3, chance: 0.4 }] }] }),
  foe('lf_slip', 'Wegrutschen', 6, 0.45, 7, { anim: 'dash', aim: 'point', telegraph: null, lunge: 5, active: 0.3, recover: 0.3, tags: ['escape'] }),
  // ---------------------------------------------------------------- Prielaal
  foe('ee_bite', 'Zuschnappen', 2.4, 0.5, 1.6, { lunge: 0.8, recover: 0.5, hits: [cone(2.8, 1.1, 1.05, { status: [wet(3)] })] }),
  foe('ee_dive', 'Abtauchen', 14, 0.5, 9, { aim: 'self', anim: 'leap', telegraph: null, move: 0, active: 0.35, recover: 0.05, onTick: ({ a, def }, t) => { a.y = -2 * Math.min(1, t / def.active); }, onEnd: ({ w, a }) => { a.y = -2; a.mem.under = w.state.time; a.shield = 0; w.status(a, 'invulnerable', 6); w.spawnZone({ look: 'eel_wake', element: 'physical', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: 1.1 }, life: 6, tags: ['mark', 'mound'] }); } }),
  foe('ee_burst', 'Hervorschießen', 3, 0.85, 0, { aim: 'self', anim: 'spawn', unblockable: true, armored: true, turn: 0, move: 0, active: 0.25, recover: 0.9, tags: ['heavy', 'aoe'], hits: [circle(2.4, 1.6, 0, { heavy: true, knockback: 2, status: [wet(5)], fx: 'eel_burst' })], onTick: ({ a, def }, t) => { a.y = -2 * (1 - Math.min(1, t / def.active)); }, onEnd: ({ a }) => { a.y = 0; } }),
);
/** Reichweite des Liedes */ export const SONG_R = 10;
export const hears = (w: World, a: Actor, h: Actor) => seen(w, a, h) && lineClear(w, a.x, a.z, h.x, h.z);

type Row = Omit<EnemyDef, 'id' | 'name' | 'desc' | 'family' | 'role' | 'brain' | 'scale' | 'armor' | 'keep'> & Partial<Pick<EnemyDef, 'scale' | 'armor' | 'keep' | 'brain'>>;
const e = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], r: Row): EnemyDef => ({ id, name, desc, family, role, brain: id, scale: 1, armor: 8, keep: 1.4, ...r });
const res = (o: Partial<Record<Element, number>>) => o;
reg(Enemies,
  e('wreck_sailor', 'Ertrunkener Matrose', 'Zieht dich mit dem Enterhaken heran. Weich zur Seite aus oder blocke den Wurf.', 'lost', 'swarm', { hp: 285, power: 28, speed: 3.1, radius: 0.5, scale: 1.04, poise: 40, xp: 14, abilities: ['ws_hook', 'ws_slash'], sense: 13, cost: 1.5, resist: res({ lightning: -0.35, ice: 0.2 }) }),
  e('shell_crab', 'Panzerkrabbe', 'Trägt Bootsplanken als Panzer. Von vorn prallt fast alles ab, also greif sie von hinten an.', 'beast', 'tank', { hp: 720, power: 34, armor: 26, speed: 2.6, radius: 0.85, scale: 1.25, poise: 130, xp: 30, abilities: ['sc_slam', 'sc_scuttle', 'sc_pinch'], sense: 12, keep: 1.6, cost: 4, resist: res({ lightning: -0.3, poison: 0.2 }) }),
  e('storm_gull', 'Sturmmöwe', 'Kreist um dich und stößt in gerader Linie herab. Nach dem Sturzflug sitzt sie kurz am Boden.', 'beast', 'skirmisher', { hp: 215, power: 27, armor: 4, speed: 5.4, radius: 0.5, poise: 26, xp: 12, abilities: ['sg_cry', 'sg_dive', 'sg_peck'], sense: 17, cost: 1.6, resist: res({ lightning: -0.4 }) }),
  e('anchor_hauler', 'Ankerträger', 'Wirft einen Anker, der danach feststeckt. Dann hat er keine Waffe, bis er ihn an der Kette zurückreißt.', 'giant', 'bruiser', { hp: 1750, power: 54, armor: 32, speed: 2.1, radius: 1.15, scale: 1.85, poise: 300, xp: 62, abilities: ['ah_throw', 'ah_slam', 'ah_sweep', 'ah_drag'], sense: 14, keep: 2.2, cost: 8, resist: res({ lightning: -0.3, ice: 0.2 }) }),
  e('fog_singer', 'Nebelsängerin', 'Ihr Lied zieht dich zu ihr. Bring sie ins Taumeln, dann hört sie auf.', 'caster', 'support', { hp: 385, power: 29, speed: 3, radius: 0.45, scale: 1.1, poise: 32, xp: 27, abilities: ['fs_song', 'fs_veil', 'fs_wisp'], sense: 15, keep: 7.5, cost: 3.5, resist: res({ spirit: 0.4, lightning: -0.25 }) }),
  e('lure_fisher', 'Irrlichtfischer', 'Wirft ein Licht aus, das wie eine Laterne aussieht. Geh nicht zu nah heran, darunter liegt ein Haken.', 'lost', 'ranged', { hp: 330, power: 30, speed: 3.4, radius: 0.5, scale: 1.05, poise: 38, xp: 20, abilities: ['lf_cast', 'lf_whip', 'lf_slip'], sense: 16, keep: 5, cost: 2.5, resist: res({ fire: -0.25, spirit: 0.2 }) }),
  e('creek_eel', 'Prielaal', 'Taucht unter und schießt unter dir hervor. Bei Ebbe fehlt ihm das Wasser, dann ist er langsam.', 'beast', 'skirmisher', { hp: 420, power: 31, armor: 10, speed: 4, radius: 0.6, scale: 1.1, poise: 55, xp: 21, abilities: ['ee_dive', 'ee_bite', 'ee_burst'], sense: 14, cost: 3, resist: res({ lightning: 0.4, fire: -0.3 }) }),
);
