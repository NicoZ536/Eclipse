/** Gesche: Ringe zum Durchgehen, Töne zum Ausweichen, und der große Schlag, vor dem nur die Felsen schützen. Bei Flut läuft der Schall schneller. */
import { stones } from '../../../data/bosses/sea_kit';
import { TOLL } from '../../../data/bosses/fog_ringer';
import { giveOrder } from '../orders';
import { defineBoss } from './core';
defineBoss({
  id: 'fog_ringer',
  keep: 1.8, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [0.95, 1.1], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'fr_swing', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['fr_drop'] : []) }, { id: 'fr_drop', w: 3 }, { id: 'fr_rings', w: 4 }, { id: 'fr_notes', w: 3, min: 2 },
    { id: 'fr_toll', w: 9, max: 99, when: (b) => stones(b.w, b.a).length > 1 }, { id: 'fr_echo', w: 5, phases: [2], max: 99 },
  ],
  tick(b) {
    const { w, a, m } = b; if (a.action?.id !== 'fr_toll' || a.action.phase !== 'windup' || m.tolled === a.anim.seq) return; m.tolled = a.anim.seq; giveOrder(w, { kind: 'safe', points: m.lee ?? [], r: 2, dur: TOLL + 0.2, by: a.id });
    if (!m.tollTold) { m.tollTold = true; for (const p of w.players) w.toast(p.id, 'Gesche holt weit aus. Stellt euch hinter einen Felsen, dort hört ihr die Glocke nicht!', 'info'); }
  },
});
