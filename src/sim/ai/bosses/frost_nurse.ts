/**
 * Edda, die Amme. Ihr Kampf dreht sich um vier Feuerschalen: Sie löscht, die Helden zünden an.
 * Phase 1 lernt man das, in Phase 2 rettet eine brennende Schale vor dem Sturm, in Phase 3 beenden nur genug Feuer zugleich ihr Lied.
 */
import { angleTo, dist } from '../../../core/math';
import type { Actor, Interactable } from '../../../contracts/sim';
import type { World } from '../../World';
import { burning, hearths } from '../../../data/bosses/frost_nurse';
import { addCold, isWarm, setBowl } from '../../world/cold';
import { isGroup, partyOf } from '../../party';
import { activeHeroes, aliveHeroes } from '../util';
import { area, bark } from '../kit';
import { clearOrder, giveOrder } from '../orders';
import { arenaPoint, defineBoss, every, expose, force, sweep, toCenter, type Boss } from './core';

/** Wie viele Feuer beim Wiegenlied zugleich brennen müssen: allein 2, zu zweit 3, sonst alle 4 */
export const needed = (w: World) => Math.min(4, 1 + Math.max(1, activeHeroes(w).filter((h) => h.kind === 'player').length));
/** Fehlen dem Hof Schalen (Testarena, enger Raum), stellt sie der Kampf selbst hin. */
function furnish(b: Boss) {
  for (let k = hearths(b.w, b.a).length; k < 4; k++) { const p = arenaPoint(b, Math.PI / 4 + (k * Math.PI) / 2, b.arena.r * 0.62); b.w.addInteractable({ kind: 'firebowl', x: p.x, z: p.z, rot: 0, radius: 0.9, state: 0, prompt: 'Feuer entzünden', hold: 1, roomId: b.w.room(p.x, p.z), data: { arena: true } }); }
}
/** Der Begleiter hilft: Steht er an einer kalten Schale, brennt sie nach kurzer Zeit. */
function helper(b: Boss) {
  const { w, m } = b; for (const h of activeHeroes(w)) { if (h.kind !== 'companion') continue;
    const i = hearths(w, b.a).find((q) => q.state === 0 && dist(q.x, q.z, h.x, h.z) < 1.9); if (!i) { m.lightT = 0; continue; } m.lightT = (m.lightT ?? 0) + b.dt; if (m.lightT > 1.4) { m.lightT = 0; setBowl(w, i, true); } }
}
const points = (l: Interactable[], a: Actor, r = 1.7) => [...l].sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z)).map((i) => ({ x: i.x, z: i.z, r }));

// ---------------------------------------------------------------- Schneesturm
/** Der Wind drückt quer durch den Hof, die Kälte steigt schnell. Am Feuer steht man sicher. */
function storm(b: Boss) {
  const { w, a, m } = b, s = m.storm; if (!s) return; if (b.now > s.until) { m.storm = null; clearOrder(w); return; }
  if (every(b, 'gust', 0.5, 0)) {
    const lit = burning(w, a); giveOrder(w, { kind: 'safe', points: points(lit.length ? lit : hearths(w, a), a, 3.2), r: 3.2, dur: 0.8, by: a.id });
    for (const h of aliveHeroes(w)) if (!isWarm(w, h.x, h.z)) w.damage(a, h, { amount: 0.09, element: 'ice', dot: true, unblockable: true });
  }
  for (const h of aliveHeroes(w)) if (!isWarm(w, h.x, h.z)) { addCold(w, h, 14 * b.dt); h.kx += Math.sin(s.dir) * 9 * b.dt; h.kz += Math.cos(s.dir) * 9 * b.dt; }
}

// ---------------------------------------------------------------- Wiegenlied
function startSong(b: Boss) {
  const { w, a, m } = b; m.storm = null; clearOrder(w); sweep(w, a, 'arena'); toCenter(b, 'snow_step'); for (const i of burning(w, a)) setBowl(w, i, false);
  force(b, 'ed_lullaby', a); w.status(a, 'invulnerable', 18); m.song = { need: needed(w), best: 0 }; m.ev_note = b.now + 2.2; bark(w, a, 'Schlaf ein, Linn. Ich hole nur noch die letzten Feuer herein.', 0, 'frost_nurse');
}
function sing(b: Boss): boolean {
  const { w, a, m } = b, s = m.song; if (!s) return false;
  if (a.action?.id !== 'ed_lullaby' || a.action.phase !== 'windup') { m.song = null; w.clearStatus(a, 'invulnerable'); clearOrder(w); return false; }
  s.need = Math.min(s.need, needed(w)); const lit = burning(w, a).length;
  if (lit > s.best) { s.best = lit; if (lit < s.need) for (const p of w.players) w.toast(p.id, s.need - lit > 1 ? `Noch ${s.need - lit} Feuer.` : 'Noch ein Feuer.', 'info'); }
  if (lit >= s.need) { m.song = null; clearOrder(w); w.clearStatus(a, 'invulnerable'); w.emit({ type: 'fx', fx: 'song_ends', x: a.x, z: a.z, r: 9, element: 'fire' }); expose(w, a, 7, 'Es ist ja … warm hier.'); m.next = b.now + 7.6; return true; }
  if (every(b, 'order', 0.5, 0)) giveOrder(w, { kind: 'hold', points: points(hearths(w, a).filter((i) => i.state === 0), a), r: 1.7, dur: 0.9, by: a.id });
  // Die Töne fallen als Eis: immer auf einen anderen, nie auf jemanden, der gerade Feuer macht.
  if (every(b, 'note', 1.9 * partyOf(w).salvo)) for (const h of activeHeroes(w)) { if (hearths(w, a).some((i) => dist(i.x, i.z, h.x, h.z) < 2.4)) continue; area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: 1.8 }, look: 'icicle', element: 'ice', arm: 1.05, dmg: 0.7, status: [{ id: 'chill', dur: 3 }] }); }
  return true;
}
function reset(w: World, a: Actor) { a.mem.storm = a.mem.song = null; clearOrder(w); }

defineBoss({
  id: 'frost_nurse', intro: 'Ich bin Edda, die Amme von Linn. Das Kind friert, also brauche ich jedes Feuer. Eures auch!', lines: ['Gebt mir das Feuer! Linn hat eiskalte Hände, und ihr steht hier und wärmt euch!', 'Ich war nur kurz Holz holen! Als ich zurückkam, war sie schon erfroren!'], death: 'Linn ist tot. … Das weiß ich schon lange. Nehmt ihre Laterne mit, sie soll nicht hier im Dunkeln stehen.',
  keep: 1.6, rest: [[1.1, 1.8], [0.9, 1.5], [0.8, 1.3]], speed: [0.95, 1.2, 1.2], arena: [0, 1, 2], eclipse: [0.1, 0.25, 0.4],
  moves: [
    { id: 'ed_swing', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.45) ? ['ed_staff'] : []) }, { id: 'ed_staff', w: 3 }, { id: 'ed_icicles', w: 3 }, { id: 'ed_embers', w: 2.5, min: 2 },
    { id: 'ed_gather', w: 5, max: 99, when: (b) => !b.m.storm && burning(b.w, b.a).length > 0 },
    { id: 'ed_sledge', w: 4, phases: [2, 3], max: 99, when: (b) => !b.m.storm }, { id: 'ed_hounds', w: 2.5, phases: [2, 3], max: 99, when: (b) => !b.m.storm && !(b.phase > 2 && b.m.ev_song - b.now < 8) },
    { id: 'ed_storm', w: 7, phases: [2, 3], max: 99, when: (b) => !(b.phase > 2 && b.m.ev_song - b.now < 12) },
  ],
  onPhase(b) { reset(b.w, b.a); },
  onSettle(b) { if (b.phase === 3) b.m.ev_song = b.now + 2; },
  onLeave: reset,
  onEnd(w, a) { reset(w, a); for (const i of hearths(w, a)) setBowl(w, i, true); }, // Sie lässt das Licht an.
  tick(b) {
    const { a, m } = b; if (!m.furnished) { m.furnished = true; furnish(b); } storm(b); if (m.storm || m.song) helper(b); if (sing(b)) return true;
    if (b.phase < 3 || a.action || m.queue.length || m.storm || m.exposed > b.now || !every(b, 'song', 44)) return; startSong(b); return true;
  },
});
