/**
 * Duell: ein benannter Gegner mit einer Eigenheit. Er wartet in der Mitte, die Eigenheit steht in der Meldung und ist an ihm zu sehen, bevor der erste Schlag fällt.
 * `mode`: 'guard' = hält sechs Sekunden die Deckung, dann ist er offen · 'fury' = kündigt einen Rundschlag an und ist danach erschöpft · 'charge' = stürmt geradeaus, prallt er an, ist er betäubt.
 */
import { exact } from '../../../core/exact';
import type { EnemyId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { isFree } from '../../../sim/movement';
import { Enemies } from '../../../sim/registry';
import { rolls } from '../../../sim/combat/guard';
import type { World } from '../../../sim/World';
import { inRoom } from '../../../sim/world/encounters';
import { NAMED, spawnNamed } from '../../../sim/world/quests/named';
import { addBeat, endBeat, targetOf, type Beat } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { removeZone, rouse, say } from './kit';
import { footing } from '../../../sim/world/footing';

type Quirk = 'guard' | 'fury' | 'charge';
const TELL: Record<Quirk, string> = { guard: 'Hinter seiner Deckung trefft ihr kaum. Wartet, bis der Schein um ihn erlischt!', fury: 'Vor seinem Rundschlag holt er lange aus. Weicht zurück und schlagt danach zu!', charge: 'Er stürmt immer geradeaus. Lockt ihn gegen eine Wand!' };
const NAMES: Record<Quirk, string> = { guard: 'Der Schildhalter', fury: 'Der Schmetterer', charge: 'Der Stürmer' };
const quirk = (b: Beat): Quirk => (b.opts.mode as Quirk) ?? (b.quarry ? 'fury' : (['guard', 'fury', 'charge'] as const)[(b.room.id + b.n) % 3]!);
function tire(w: World, a: Actor, dur: number) { a.action = null; w.status(a, 'stun', dur); w.status(a, 'vulnerable', dur + 0.5); fx(w, a, 'shield_break', 'physical', 1.6); }
const hero = (w: World, a: Actor) => w.nearest(a.x, a.z, 16, (o) => o.kind === 'player') ?? w.nearest(a.x, a.z, 16, (o) => o.team === 'heroes');
function habit(w: World, b: Beat, a: Actor, dt: number) {
  const m = b.mem, k = quirk(b); if (w.has(a, 'stun')) { m.zone = void removeZone(w, m.zone); return; }
  if (k === 'guard') { m.clock = (m.clock ?? 0) + dt; const on = m.clock % 10.5 < 6; if (on) { w.status(a, 'fortify', 0.3); a.stats.armor = m.armor * 3; if (!m.zone) m.zone = w.spawnZone({ look: 'bulwark', element: 'arcane', team: 'foes', ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: a.radius + 0.9 }, life: 1e6, tags: ['beat'] }).id; } else { a.stats.armor = m.armor; if (m.zone) { m.zone = void removeZone(w, m.zone); w.status(a, 'vulnerable', 4.4); fx(w, a, 'shield_break', 'arcane', 1.6); } } return; }
  if (m.dash) { // unterwegs: jeder wird einmal getroffen, Wände halten ihn auf
    const d = m.dash, v = 15 * dt, x = a.x + exact.sin(d.dir) * v, z = a.z + exact.cos(d.dir) * v; a.action = null; w.status(a, 'root', 0.1); for (const h of w.query(a.x, a.z, a.radius + 0.7, (o) => o.team === 'heroes')) if (!d.hit.includes(h.id) && !rolls(w, h)) { d.hit.push(h.id); w.damage(a, h, { amount: 1.7, element: 'physical', heavy: true, knockback: 1.5 }); }
    d.left -= v; if (!isFree(w, x, z, a.radius * 0.8)) { m.dash = undefined; tire(w, a, 3.2); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); fx(w, a, 'wall_crash', 'physical', 2.5); say(w, 'Er ist gegen die Wand geprallt. Jetzt!', 'good'); return; } a.x = x; a.z = z; if (d.left <= 0) m.dash = undefined; return;
  }
  if ((m.next ??= 4) > b.t || a.action || w.has(a, 'freeze')) return; const h = hero(w, a); if (!h || (k === 'fury' && dist(h.x, h.z, a.x, a.z) > 7)) return; m.next = b.t + (k === 'fury' ? 10 : 9);
  if (k === 'fury') { w.status(a, 'root', 1.5); m.busy = b.t + 1.5; w.spawnZone({ look: 'quake', element: 'physical', team: 'foes', ownerId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: 4.6 }, arm: 1.4, life: 0.25, tags: ['beat', 'heavy'], mem: { spec: { amount: 2, element: 'physical', heavy: true, knockback: 1.2 }, onArm: () => { if (!a.dead) tire(w, a, 2.6); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 }); } } }); return; }
  const dir = exact.atan2(h.x - a.x, h.z - a.z), len = 13; a.facing = dir; w.status(a, 'root', 1.2); w.spawnZone({ look: 'march_step', element: 'physical', team: 'foes', ownerId: a.id, x: a.x, z: a.z, rot: dir, shape: { k: 'rect', l: len, w: a.radius * 2 + 0.8 }, arm: 1.1, life: 0.1, tags: ['beat', 'heavy'], mem: { onArm: () => { if (!a.dead && !w.has(a, 'stun')) m.dash = { dir, left: len, hit: [] }; } } });
}
const champion = (w: World, b: Beat): Actor | undefined => { const a = w.actor(b.quarry || b.mem.id); return a && !a.dead ? a : undefined; };
addBeat('duel', {
  near: 3,
  start(w, b) {
    const k = quirk(b); if (b.quarry) { const a = w.actor(b.quarry); b.mem.armor = a?.stats.armor ?? 0; b.mem.go = true; say(w, TELL[k], 'info'); return; }
    const t = targetOf(w, b) ?? b.room, x = (t.x + b.room.x * 2) / 3, z = (t.z + b.room.z * 2) / 3, id = b.opts.foe && (NAMED[b.opts.foe] || Enemies.find(b.opts.foe as EnemyId)) ? b.opts.foe : b.looks.champion;
    const known = !!NAMED[id], a = spawnNamed(w, id, x, z, b.room.id); if (!known && !a.midboss) { a.stats.maxHp = Math.round(a.stats.maxHp * 3.2 * (520 / Math.max(300, Enemies.get(id as EnemyId).hp))); a.hp = a.stats.maxHp; a.scale *= 1.22; a.radius *= 1.15; a.maxPoise *= 2; a.poise = a.maxPoise; }
    a.name = b.opts.name ?? (known ? a.name : NAMES[k]); a.mem.named = id; a.mem.brain = 'beat_wait'; b.mem.id = a.id; b.mem.armor = a.stats.armor; if (!b.opts.call || b.quarry) say(w, `${a.name}! ${TELL[k]}`, 'bad'); // einen eigenen Ruf hat schon das Gerüst gemeldet
  },
  update(w, b, dt) {
    const a = champion(w, b); if (!a) { removeZone(w, b.mem.zone); if (!b.quarry) endBeat(w, b); return; }
    if (!b.mem.go) { if (!a.mem.alert && a.hp >= a.stats.maxHp - 1 && !w.players.some((p) => w.isAlive(p) && dist(p.x, p.z, a.x, a.z) < 7.5)) { habitShow(w, b, a); return; } b.mem.go = true; a.mem.brain = undefined; a.mem.alert = a.mem.alarmed = true; rouse(w, b, [a.id]); fx(w, a, 'howl', 'physical', 4); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.4 }); }
    habit(w, b, a, dt); if (!inRoom(b.room, a, 5) && !b.quarry && !w.players.some((p) => dist(p.x, p.z, a.x, a.z) < 12)) { const p = footing(w, b.room.x, b.room.z, a.radius, { roomId: b.room.id }); a.x = a.px = p.x; a.z = a.pz = p.z; }
  },
  aim(w, b) { const a = champion(w, b); return a && !b.quarry ? { text: `Bezwingt: ${a.name}`, at: a } : null; },
  end(w, b) { removeZone(w, b.mem.zone); const a = champion(w, b); if (a) { a.mem.brain = undefined; a.stats.armor = b.mem.armor ?? a.stats.armor; } },
});
/** Solange er wartet, zeigt er schon, was er kann */
function habitShow(w: World, b: Beat, a: Actor) { if (quirk(b) === 'guard' && !b.mem.zone) b.mem.zone = w.spawnZone({ look: 'bulwark', element: 'arcane', team: 'foes', ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: a.radius + 0.9 }, life: 1e6, tags: ['beat'] }).id; }
