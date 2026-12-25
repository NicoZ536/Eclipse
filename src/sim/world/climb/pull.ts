/** Regel des Orts: Die Kette zieht an. Wer an einem Haltering steht, bleibt stehen; alle anderen rutschen, auch die Gegner. */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, MapRoom } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { InteractableHandlers } from '../../registry';
import { addShield } from '../../ai/kit';
import { fightsOf } from '../encounters';
import { HOOK, hasPerk } from './perks';

/** Umkreis, in dem ein Ring hält; die Darstellung zeichnet denselben Kreis */ export const HOLD = 2.6;
/** Ankündigung in s */ export const WARN = 2.2;
/** Der erste Zug eines Aufstiegs kündigt sich länger an: Wer die Regel noch nicht kennt, muss sie lesen und einen Ring finden */ export const FIRST_WARN = 5;
/** So weit rutscht man (m) und so viel seines maximalen Lebens verliert man */ export const SLIDE = 6, LOSS = 0.06;
/** Abstand der Züge, mit und ohne straffe Kette */ export const EVERY = 15, TAUT = 10; /** Erster Zug nach Kampfbeginn in einem Auftrag, s */ const FIRST = 8;

/** Wo der Zug steht: im Aufstieg bei dessen Stand, im Auftrag am Lauf selbst */
const box = (w: World): { pull?: { dir: number; at: number } } => w.state.run.climb ?? w.state.run;
export const pullOf = (w: World) => box(w).pull;
export const onChain = (w: World) => w.state.spec.regionId === 'skychain';

export const ringsOf = (w: World, roomId: number): Interactable[] => w.state.interactables.filter((i) => i.kind === 'hold_ring' && i.roomId === roomId);
export const holds = (w: World, a: { x: number; z: number }, roomId: number) => ringsOf(w, roomId).some((r) => dist(r.x, r.z, a.x, a.z) < HOLD);
/** Kündigt einen Zug an. false: Es zieht schon einer. */
export function warn(w: World, room: MapRoom, dir: number, sec = WARN): boolean {
  const c = box(w); if (c.pull) return false; c.pull = { dir, at: w.state.time + sec }; w.mem.pullRoom = room.id; for (const r of ringsOf(w, room.id)) r.state = 1;
  const l = room.r * 2.2; w.spawnZone({ look: 'chain_pull', element: 'physical', team: 'foes', ownerId: 0, x: room.x - (exact.sin(dir) * l) / 2, z: room.z - (exact.cos(dir) * l) / 2, rot: dir, shape: { k: 'rect', l, w: l }, arm: sec, life: 0.35, tags: ['mark', 'pull'] });
  w.emit({ type: 'fx', fx: 'chain_rattle', x: room.x, z: room.z, r: room.r, element: 'physical', dir }); return true;
}
/** Bricht einen angekündigten Zug ab, etwa weil der Kampf vorbei ist. */
export function slacken(w: World) { const c = box(w); if (!c.pull) return; delete c.pull; for (const r of w.state.interactables) if (r.kind === 'hold_ring') r.state = 0; w.state.zones = w.state.zones.filter((z) => !z.tags.includes('pull')); }
/** Der Ruck. Liefert, ob sich alle lebenden Helden festgehalten haben. */
export function yank(w: World): boolean {
  const c = box(w), dir = c.pull!.dir, room = w.mem.pullRoom as number; delete c.pull; let all = true; const r = w.map.rooms[room]!, whistle = w.players.some((p) => hasPerk(p, 'whistle'));
  w.emit({ type: 'fx', fx: 'chain_yank', x: r.x, z: r.z, r: r.r, element: 'physical', dir }); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.6 });
  for (const a of [...w.state.actors]) {
    if (a.dead || a.away || dist(a.x, a.z, r.x, r.z) > r.r + 3) continue;
    if (a.kind === 'player') { if (a.downed) continue; if (holds(w, a, room)) { if (hasPerk(a, 'hook')) addShield(w, a, a.stats.maxHp * HOOK); continue; } if (w.has(a, 'invulnerable') || a.action?.id === 'dodge') continue; all = false; w.push(a, dir, SLIDE * (hasPerk(a, 'gloves') ? 0.5 : 1)); w.status(a, 'slow', 0.8); slip(w, a); }
    else if (a.team === 'foes' && !a.boss) { const heavy = a.radius > 0.62; w.push(a, dir, heavy ? SLIDE * 0.4 : SLIDE); if (!heavy && !a.elite.length) w.status(a, 'stun', whistle ? 2 : 1); }
  }
  for (const i of ringsOf(w, room)) i.state = 0; return all;
}
/** Tut weh, bringt aber niemanden um. */
function slip(w: World, a: Actor) { const v = Math.min(a.stats.maxHp * LOSS * (hasPerk(a, 'gloves') ? 0.5 : 1), a.hp - a.stats.maxHp * 0.05); if (v > 0) w.damage(null, a, { amount: v, flat: true, dot: true, element: 'physical', unblockable: true }); }
InteractableHandlers.add('hold_ring', { canUse: () => false, use() {} });

/** Der erste Zug eines Laufs erklärt die Regel */
export function firstWarning(w: World): number { if (w.mem.pullTold) return WARN; w.mem.pullTold = true; for (const p of w.players) w.toast(p.id, 'Die Kette zieht gleich an! Stell dich in den Kreis um einen Haltering.', 'bad'); return FIRST_WARN; }
/** Aufträge auf der Kette: In jedem Raum mit Halteringen zieht sie im Kampf an. Steht ein Schmied am Amboss, zieht er selbst. */
export function updateTugs(w: World) {
  const run = w.state.run, room = w.mem.pullRoom as number | undefined;
  if (run.pull) { if (!fightsOf(w).some((f) => f.active && f.roomId === room) && !smith(w)) slacken(w); else if (w.state.time >= run.pull.at) { const held = yank(w); w.mem.pulled = { t: w.state.time, held }; } return; }
  const f = fightsOf(w).find((o) => o.active && ringsOf(w, o.roomId).length > 0), r = f && w.map.rooms.find((o) => o.id === f.roomId); if (!r || smith(w)) { w.mem.tugNext = undefined; return; }
  w.mem.tugNext ??= w.state.time + FIRST; if (w.state.time < w.mem.tugNext) return; const n = (w.mem.tugN = (w.mem.tugN ?? 0) + 1), to = w.map.rooms.find((o) => o.id === r.links[n % r.links.length])!;
  warn(w, r, exact.atan2(to.x - r.x, to.z - r.z), firstWarning(w)); w.mem.tugNext = w.state.time + EVERY;
}
const smith = (w: World) => w.state.actors.some((a) => !a.dead && !!a.boss && a.team === 'foes');
