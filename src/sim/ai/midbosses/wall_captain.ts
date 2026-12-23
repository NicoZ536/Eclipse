/** Die Mauerhauptfrau: hält vorn die Stellung und lässt schießen. Nach der Wendung stehen Schützen neben ihr. */
import { defineMidboss, every, force } from './core';
import { area } from '../kit';
import { seen } from '../senses';

defineMidboss({
  id: 'wall_captain', keep: 1.6, rest: [[0.9, 1.5], [0.7, 1.2]], speed: [1, 1.1], dusk: 0.35,
  moves: [
    { id: 'wc_thrust', w: 4, then: (b) => (b.gap < 2 && b.w.rng.chance(0.5) ? ['wc_bash'] : []) }, { id: 'wc_bash', w: 3, then: (b) => (b.phase > 1 && b.w.rng.chance(0.5) ? ['wc_thrust'] : []) }, { id: 'wc_plant', w: 3 },
    { id: 'wc_salvo', w: 6 }, { id: 'wc_hunt', w: 5, when: (b) => !b.w.state.zones.some((z) => z.look === 'arrow_volley') },
  ],
  onSettle(b) { force(b, 'wc_call', b.a); b.m.ev_squad = b.now + 26; b.m.next = b.now + 1.8; },
  reset(_w, a) { a.mem.hunt = []; },
  tick(b) {
    const { w, a, m } = b, l = m.hunt as { id: number; left: number }[] | undefined;
    if (l?.length && every(b, 'hunt', 0.5, 0)) {
      for (const h of l) { h.left--; const t = w.actor(h.id); if (w.isAlive(t) && seen(w, a, t)) area(w, a, { x: t.x, z: t.z, shape: { k: 'circle', r: 1.7 }, look: 'arrow_mark', element: 'physical', arm: 0.95, dmg: 0.6 }); }
      m.hunt = l.filter((h) => h.left > 0);
    }
    if (b.phase < 2 || a.action || m.queue.length || m.exposed > b.now || !every(b, 'squad', 26)) return; force(b, 'wc_call', a); m.next = b.now + 2; return true;
  },
});
