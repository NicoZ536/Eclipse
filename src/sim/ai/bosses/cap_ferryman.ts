/** Imke: legt Bahnen und rutscht darauf los, sobald jemand in ihrer Bahn steht. Verfehlt sie ihn, fällt sie hin. */
import { lanes, wetWay } from '../../../data/bosses/cap_ferryman';
import { falter, home } from './captain';
import { defineBoss } from './core';

/** So lange liegt sie nach einem Rutsch ins Leere, je Phase */ export const PRONE = [4.2, 4.2] as const;
defineBoss({
  id: 'cap_ferryman',
  keep: 2.4, rest: [[1, 1.7], [0.7, 1.3]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'im_pole', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.35) ? ['im_sweep'] : []) }, { id: 'im_sweep', w: 4 }, { id: 'im_haul', w: 4, min: 3 }, { id: 'im_tide', w: 4, min: 2, phases: [2] },
    { id: 'im_anchor', w: 8, when: (b) => lanes(b.w, b.a).length < (b.phase > 1 ? 3 : 2) }, { id: 'im_glide', w: 40, max: 14, when: (b) => wetWay(b.w, b.a, b.t.x, b.t.z) },
  ],
  tick(b) {
    const { w, a, m, phase } = b;
    // chargeTick beendet den Lauf selbst; ob sie jemanden erwischt hat, steht danach in chargeHit.
    if (!m.gliding || (a.action?.id === 'im_glide' && a.action.phase !== 'recover')) return home(b); m.gliding = false; const wall = m.crashed && m.crashed !== m.crashSeen; m.crashSeen = m.crashed; if (!wall && m.chargeHit?.length) return false;
    w.emit({ type: 'fx', fx: 'ferry_fall', x: a.x, z: a.z, r: 2, element: 'ice', dir: a.facing }); falter(w, a, PRONE[phase > 1 ? 1 : 0], 0.03);
    return false;
  },
});
