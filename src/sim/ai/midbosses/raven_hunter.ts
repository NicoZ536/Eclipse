/** Der Rabenjäger: legt aus, treibt, sticht zu. Nach der Wendung jagt er aus dem Schwarm heraus. */
import { defineMidboss, every, force, stalk } from './core';

defineMidboss({
  id: 'raven_hunter', keep: 1.8, rest: [[0.9, 1.5], [0.6, 1.1]], speed: [1, 1.12], dusk: 0.4,
  moves: [
    { id: 'rh_thrust', w: 4, then: (b) => (b.w.rng.chance(b.phase > 1 ? 0.6 : 0.3) ? ['rh_hook'] : []) }, { id: 'rh_hook', w: 3 },
    { id: 'rh_rush', w: 5, min: 2 }, { id: 'rh_snares', w: 5 }, { id: 'rh_ravens', w: 5 },
  ],
  onSettle(b) { b.m.ev_flock = b.now + 0.5; },
  tick(b) {
    if (b.phase < 2 || b.a.action || b.m.queue.length || b.m.exposed > b.now || b.t === b.a || !every(b, 'flock', 11)) return;
    force(b, 'rh_flock'); b.m.queue = ['rh_rush']; b.m.next = b.now + 3.5; return true;
  },
  // Hält Abstand, solange Sauhatz oder Raben bereit sind, sonst rückt er auf.
  move(b) { const far = (b.a.cooldowns.rh_rush ?? 0) <= 0 && b.gap < 4 && b.gap > 0.8; stalk(b, far ? 4 : 1.8, b.phase > 1 ? 1.12 : 1); },
});
