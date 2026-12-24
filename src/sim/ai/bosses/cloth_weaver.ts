/** Mechthild, die Weberin. Regelprobe: Im Licht verliert sie doppelt so schnell Haltung. Darum hängt sie helle Plätze ihres Raums wieder zu, und die Helden reißen sie wieder auf. */
import { clearOrder } from '../orders';
import { brightOf, helpOpen, openAll } from './daylight';
import { defineBoss } from './core';

/** Haltung im Licht: halbe Standfestigkeit, also doppelter Verlust */ export const LIT_POISE = 0.5;
defineBoss({
  id: 'cloth_weaver',
  keep: 1.6, rest: [[0.9, 1.5], [0.6, 1.1]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'me_sweep', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['me_flap'] : []) }, { id: 'me_flap', w: 3 }, { id: 'me_shuttle', w: 4, min: 1.5 }, { id: 'me_lanes', w: 3 }, { id: 'me_threads', w: 3.5 },
    { id: 'me_shroud', w: 2.5 }, { id: 'me_mend', w: 9, max: 99, when: (b) => brightOf(b.w, b.a).length > 0 }, { id: 'me_call', w: 3.5, phases: [2], max: 99 },
  ],
  onLeave: clearOrder,
  onEnd(w, a) { clearOrder(w); openAll(w, a); }, // Sie lässt das Licht herein.
  tick(b) {
    const { w, a, m } = b, lit = w.has(a, 'sunstruck'); m.steady0 ??= m.steady ?? 1; m.steady = m.steady0 * (lit ? LIT_POISE : 1);
    if (lit && !m.wasLit && b.now > (m.frayAt ?? 0)) { m.frayAt = b.now + 5; w.emit({ type: 'fx', fx: 'weave_frays', x: a.x, z: a.z, r: 2.4, element: 'fire' }); } m.wasLit = lit;
    if (!m.told && b.now - m.introAt > 2.5) { m.told = true; for (const p of w.players) w.toast(p.id, 'Lockt Mechthild ins Licht! Dort gerät sie doppelt so schnell ins Taumeln.', 'info'); }
    helpOpen(b, 6);
  },
});
