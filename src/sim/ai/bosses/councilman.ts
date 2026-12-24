/**
 * Osric, der Ratsherr. Sein Kampf prüft die Regel der Unterstadt: still sein, wenn er lauscht, und laut, wo es ihm schadet.
 * Phase 1 lehrt das Stillstehen, in Phase 2 lenken Glocken die Leute durch ihn hindurch, in Phase 3 öffnen genug Glocken zugleich seine Ketten.
 */
import { dist } from '../../../core/math';
import type { Actor, Interactable } from '../../../contracts/sim';
import type { World } from '../../World';
import { bells, ringing } from '../../../data/bosses/councilman';
import { DIN, chimes, ringChime } from '../../world/noise';
import { isGroup, partyOf } from '../../party';
import { activeHeroes, aliveHeroes } from '../util';
import { area, bark } from '../kit';
import { clearOrder, giveOrder } from '../orders';
import { arenaPoint, defineBoss, every, expose, force, sweep, toCenter, type Boss } from './core';

/** Wie viele Glocken zugleich läuten müssen: allein 2, zu zweit 3, sonst alle 4 */
export const needed = (w: World) => Math.min(4, 1 + Math.max(1, players(w).length));
const players = (w: World) => activeHeroes(w).filter((h) => h.kind === 'player');
/** Breite der Bahn, in der die Leute laufen */ const LANE = 3.4;
/** Solange er sich einschließt, läutet eine Glocke länger: Alle vier müssen zusammen klingen können */ const LONG = 10;
/** So kurz ist eine Glocke im Saal nach dem Läuten still */ const REST = 3;

/** Fehlen dem Saal Glocken (Testarena, enger Raum), hängt sie der Kampf selbst auf. */
function furnish(b: Boss) {
  for (let k = bells(b.w, b.a).length; k < 4; k++) { const p = arenaPoint(b, Math.PI / 4 + (k * Math.PI) / 2, b.arena.r * 0.62); b.w.addInteractable({ kind: 'chime', x: p.x, z: p.z, rot: 0, radius: 0.9, state: 0, prompt: 'Glocke läuten', hold: 0.3, roomId: b.w.room(p.x, p.z), data: { arena: true } }); }
}
/** Der Begleiter hilft: Steht er an einer stillen Glocke, läutet er sie. */
function helper(b: Boss) {
  const { w, m } = b; for (const h of activeHeroes(w)) { if (h.kind !== 'companion') continue; const i = bells(w, b.a).find((q) => q.state === 0 && dist(q.x, q.z, h.x, h.z) < 1.9); if (!i) { m.ringT = 0; continue; } m.ringT = (m.ringT ?? 0) + b.dt; if (m.ringT > 0.8) { m.ringT = 0; ringChime(w, i); } }
}
const points = (l: Interactable[], a: Actor, r = 1.7) => [...l].sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z)).map((i) => ({ x: i.x, z: i.z, r }));

// ---------------------------------------------------------------- „Ruhe im Saal!“
function hush(b: Boss): boolean {
  const { w, a, m } = b; if (a.action?.id !== 'os_hush') { m.hush = null; return false; }
  if (!m.hush) { m.hush = { heard: false, next: {} }; bark(w, a, 'Ruhe im Saal!', 0, 'councilman', 'angry'); for (const p of w.players) w.toast(p.id, 'Er lauscht. Bleibt stehen!', 'info'); }
  const s = m.hush as { heard: boolean; next: Record<number, number>; bell?: number; paid?: boolean };
  if (a.action.phase === 'active') {
    const bell = ringing(w, a)[0]; if (bell) { if (b.now >= (s.bell ?? 0)) { s.bell = b.now + 0.8; fall(b, bell.x, bell.z); } return true; }
    for (const h of players(w)) { if ((h.mem.din ?? 0) <= DIN.sneak + 0.1 || b.now < (s.next[h.id] ?? 0)) continue; s.next[h.id] = b.now + 0.7; s.heard = true; w.state.run.heard = true; fall(b, h.x + h.vx * 0.2, h.z + h.vz * 0.2); }
  } else if (a.action.phase === 'recover' && !s.paid) { s.paid = true; if (!s.heard) { expose(w, a, 3.5, 'So still war es hier noch nie. … Ist da niemand mehr?', 'sad'); m.next = b.now + 4; m.hush = null; } }
  return true;
}
const fall = (b: Boss, x: number, z: number) => area(b.w, b.a, { x, z, shape: { k: 'circle', r: 2 }, look: 'gavel_fall', element: 'physical', arm: 0.55, dmg: 1.25, heavy: true, knockback: 0.8 });

// ---------------------------------------------------------------- Die Leute an der Tür
/** Die Kellertür der Karte; ohne sie (Testarena) der hintere Rand des Saals */
export function doorOf(b: Pick<Boss, 'arena'> & { w: World }): { x: number; z: number } {
  const { arena: o } = b, door = b.w.map.props.find((p) => p.kind === 'cellar_door' && Math.abs(dist(p.x, p.z, o.x, o.z) - o.r) < 3), a = door ? Math.atan2(door.x - o.x, door.z - o.z) : -0.75 * Math.PI; return { x: o.x + Math.sin(a) * o.r * 0.95, z: o.z + Math.cos(a) * o.r * 0.95 };
}
function crowd(b: Boss): boolean {
  const { w, a, m } = b; if (a.action?.id !== 'os_crowd') { m.crowd = false; return false; }
  if (!m.crowd) { m.crowd = true; m.ran = false; bark(w, a, 'Bleibt hinter der Tür! Bleibt drin!', 0, 'councilman', 'angry'); for (const p of w.players) w.toast(p.id, 'Die Leute laufen gleich zur Glocke, die läutet.', 'info'); }
  if (a.action.phase === 'windup' && every(b, 'crowdOrder', 0.5, 0)) giveOrder(w, { kind: 'hold', points: points(bells(w, a).filter((i) => i.state === 0), a).slice(0, 1), r: 1.7, dur: 0.6, by: a.id });
  if (a.action.phase !== 'active' || m.ran) return true; m.ran = true; clearOrder(w);
  const d = doorOf(b), bell = ringing(w, a).sort((p, q) => lineDist(d, p, a) - lineDist(d, q, a))[0], loud = [...players(w)].sort((p, q) => (q.mem.din ?? 0) - (p.mem.din ?? 0)), aims = bell ? [bell] : loud.slice(0, isGroup(w) ? 2 : 1);
  aims.forEach((t, k) => { const dir = Math.atan2(t.x - d.x, t.z - d.z); area(w, a, { x: d.x, z: d.z, rot: dir, shape: { k: 'rect', l: b.arena.r * 1.9, w: LANE }, look: 'crowd_run', element: 'spirit', arm: 1.3 + k * 0.9, dmg: 1.3, heavy: true, knockback: 2.6, mem: { onArm: (w2: World) => { if (bell && !a.dead && lineDist(d, t, a) < LANE / 2 + a.radius) trample(b, w2); } } }); });
  return true;
}
/** Abstand des Bosses von der Geraden Tür–Ziel */
const lineDist = (d: { x: number; z: number }, t: { x: number; z: number }, a: Actor) => { const dx = t.x - d.x, dz = t.z - d.z, l = Math.hypot(dx, dz) || 1, along = ((a.x - d.x) * dx + (a.z - d.z) * dz) / l; return along < 0 ? 99 : Math.abs((a.x - d.x) * dz - (a.z - d.z) * dx) / l; };
function trample(b: Boss, w: World) { const { a, m } = b; if (a.boss?.transition || m.shut) return; w.state.run.tricked = (w.state.run.tricked ?? 0) + 1; w.damage(null, a, { amount: a.stats.maxHp * 0.03, flat: true, element: 'spirit', secondary: true }); expose(w, a, 6, 'Lasst mich! Ich wollte euch doch nur schützen!'); m.next = w.state.time + 6.5; }

// ---------------------------------------------------------------- Hinter Ketten
function startShut(b: Boss) {
  const { w, a, m } = b; clearOrder(w); sweep(w, a, 'arena'); toCenter(b, 'shadowstep'); force(b, 'os_shut', a); w.status(a, 'invulnerable', 18); m.shut = { need: needed(w), best: 0 }; m.ev_stone = b.now + 2.2; bark(w, a, 'Ich schließe zu! Hier kommt keiner mehr herein!', 0, 'councilman', 'hurt');
  for (const i of bells(w, a)) { i.state = 0; i.prompt = 'Glocke läuten'; }
}
function shut(b: Boss): boolean {
  const { w, a, m } = b, s = m.shut as { need: number; best: number } | null; if (!s) return false;
  if (a.action?.id !== 'os_shut' || a.action.phase !== 'windup') { m.shut = null; w.clearStatus(a, 'invulnerable'); clearOrder(w); return false; }
  s.need = Math.min(s.need, needed(w)); const on = ringing(w, a).length;
  if (on > s.best) { s.best = on; if (on < s.need) for (const p of w.players) w.toast(p.id, s.need - on > 1 ? `Noch ${s.need - on} Glocken.` : 'Noch eine Glocke.', 'info'); }
  if (on >= s.need) { m.shut = null; clearOrder(w); w.clearStatus(a, 'invulnerable'); w.emit({ type: 'fx', fx: 'chains_open', x: a.x, z: a.z, r: 9, element: 'spirit' }); expose(w, a, 7, 'Ihr macht die Ketten auf? Ihr … wollt mir gar nichts tun?', 'surprised'); m.next = b.now + 7.6; return true; }
  if (every(b, 'order', 0.5, 0)) giveOrder(w, { kind: 'hold', points: points(bells(w, a).filter((i) => i.state === 0), a), r: 1.7, dur: 0.9, by: a.id });
  // Steine fallen: nie auf jemanden, der gerade läutet
  if (every(b, 'stone', 1.9 * partyOf(w).salvo)) for (const h of activeHeroes(w)) { if (bells(w, a).some((i) => dist(i.x, i.z, h.x, h.z) < 2.4)) continue; area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: 1.8 }, look: 'rockfall', element: 'physical', arm: 1.05, dmg: 0.7 }); }
  return true;
}
function reset(w: World, a: Actor) { a.mem.hush = a.mem.shut = null; a.mem.crowd = false; clearOrder(w); }

defineBoss({
  id: 'councilman',
  keep: 1.7, rest: [[1.1, 1.8], [0.9, 1.5], [0.8, 1.3]], speed: [0.95, 1.15, 1.2], arena: [0, 1, 2], eclipse: [0.05, 0.15, 0.3],
  moves: [
    { id: 'os_keys', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['os_gavel'] : []) }, { id: 'os_gavel', w: 3 }, { id: 'os_decree', w: 3, min: 2 }, { id: 'os_locks', w: 3 },
    { id: 'os_hush', w: 6, max: 99, when: (b) => b.now - b.m.introAt > 8 && !(b.phase > 2 && b.m.ev_shut - b.now < 8) },
    { id: 'os_crowd', w: 7, phases: [2, 3], max: 99, when: (b) => !(b.phase > 2 && b.m.ev_shut - b.now < 8) }, { id: 'os_witness', w: 2.5, phases: [2, 3], max: 99 },
  ],
  onPhase(b) { reset(b.w, b.a); },
  onSettle(b) { if (b.phase === 3) b.m.ev_shut = b.now + 2; },
  onLeave: reset,
  onEnd(w, a) { reset(w, a); for (const f of w.state.actors) if (f.ownerId === a.id && !f.dead) f.mem.lure = undefined; },
  tick(b) {
    const { w, a, m } = b; if (!m.furnished) { m.furnished = true; furnish(b); } for (const i of chimes(w)) if (i.data.arena && i.state === 2 && (i.data.t as number) > REST) i.data.t = REST; else if (i.data.arena && i.state === 1 && m.shut && !i.data.long) { i.data.long = true; i.data.t = LONG; } else if (i.state !== 1) i.data.long = false;
    if (m.shut || m.crowd) helper(b); if (shut(b) || hush(b) || crowd(b)) return true;
    if (b.phase < 3 || a.action || m.queue.length || m.exposed > b.now || !aliveHeroes(w).length || !every(b, 'shut', 44)) return; startShut(b); return true;
  },
});
