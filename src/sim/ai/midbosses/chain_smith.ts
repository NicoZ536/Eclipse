/** Der Kettenschmied: langsam, schwer, immer bei der Arbeit. Nach der Wendung glüht der Hammer, und er muss zwischendurch flicken. */
import { call, defineMidboss, every, expose, force } from './core';
import { BREAK } from '../../../data/midbosses/chain_smith';

defineMidboss({
  id: 'chain_smith', keep: 1.6, rest: [[1, 1.6], [0.7, 1.2]], speed: [1, 1.15], dusk: 0.35,
  moves: [
    { id: 'cs_hammer', w: 4, then: (b) => (b.phase > 1 ? (b.w.rng.chance(0.5) ? ['cs_hammer2', 'cs_back'] : ['cs_hammer2']) : []) }, { id: 'cs_back', w: 3.5 },
    { id: 'cs_hook', w: 6, min: 1.2, then: ['cs_hammer2'] }, { id: 'cs_lay', w: 5 },
  ],
  onSettle(b) { b.m.ev_mend = b.now + 9; },
  reset(_w, a) { a.mem.mend = undefined; a.mem.soft = 1; },
  tick(b) {
    const { w, a, m } = b;
    if (m.mend !== undefined) { // beim Flicken: weich, unterbrechbar
      if (a.action?.id !== 'cs_mend' || a.action.phase !== 'windup') { m.mend = undefined; m.soft = 1; return; }
      if (a.hp < m.mend - a.stats.maxHp * BREAK) { m.mend = undefined; m.soft = 1; w.emit({ type: 'fx', fx: 'shield_break', x: a.x, z: a.z, r: 2.6, element: 'fire' }); expose(w, a, 3); m.next = b.now + 3.4; return true; }
      return;
    }
    if (b.phase < 2 || a.action || m.queue.length || m.exposed > b.now || !every(b, 'mend', 20)) return;
    force(b, 'cs_mend', a); call(b, 'mend', 0); m.mend = a.hp; m.soft = 1.3; m.next = b.now + 4; return true;
  },
});
