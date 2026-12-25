/** Frauke und Arnulf. Beide ziehen an der Kette: Haben sich alle Helden festgehalten, reißt es den Schmied um. */
import { pullOf } from '../../world/climb/pull';
import { defineBoss, every, expose, force, type Boss } from './core';

/** So lange liegt der Schmied offen, wenn sich alle festgehalten haben */ export const DAZED = 4;
/** Wertet den Ruck aus, den dieser Schmied ausgelöst hat. */
function afterTug(b: Boss, chase: string | null) {
  const { w, a, m } = b, p = w.mem.pulled as { t: number; held: boolean } | undefined; if (!m.tugAt || !p || p.t < m.tugAt || p.t === m.tugSeen) return; m.tugSeen = p.t; m.tugAt = 0;
  if (p.held) { w.emit({ type: 'fx', fx: 'smith_fall', x: a.x, z: a.z, r: 2.4, element: 'physical' }); expose(w, a, DAZED); w.status(a, 'vulnerable', DAZED); }
  else if (chase && b.t !== a) force(b, chase);
}
/** Zwischen zwei eigenen Zügen hält der Schmied nie länger still als `sec`. */
const due = (b: Boss, sec: number) => b.phase > 1 && !pullOf(b.w) && every(b, 'tug', sec, 6);

defineBoss({
  id: 'chain_daughter', keep: 1.6, rest: [[0.9, 1.5], [0.7, 1.2], [0.5, 1]], speed: [1, 1.1, 1.2], arena: [0, 0, 0], eclipse: [0, 0, 0],
  tick: (b) => { afterTug(b, 'wk_dash'); if (!b.a.action && b.m.exposed <= b.now && due(b, 17)) { force(b, 'wk_tug', b.a); return true; } return false; },
  moves: [
    { id: 'wk_swing', w: 5, then: (b) => (b.w.rng.chance(0.5) ? ['wk_strike'] : []) }, { id: 'wk_strike', w: 3 }, { id: 'wk_throw', w: 4, min: 3 }, { id: 'wk_throw', w: 1.5 },
    { id: 'wk_dash', w: 3.5, min: 3.5, then: (b) => (b.phase > 2 ? ['wk_swing'] : []) }, { id: 'wk_lanes', w: 4, max: 99, phases: [2, 3] }, { id: 'wk_lanes', w: 1.5, max: 99, phases: [1] },
  ],
});
defineBoss({
  id: 'chain_father', keep: 2, rest: [[1.2, 1.9], [0.9, 1.5], [0.7, 1.2]], speed: [1, 1.05, 1.15], arena: [0, 0, 0], eclipse: [0, 0, 0],
  tick: (b) => { afterTug(b, null); if (!b.a.action && b.m.exposed <= b.now && due(b, 19)) { force(b, 'ar_tug', b.a); return true; } return false; },
  moves: [
    { id: 'ar_slam', w: 4 }, { id: 'ar_sweep', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['ar_slam'] : []) }, { id: 'ar_rings', w: 4, max: 99 }, { id: 'ar_whirl', w: 3, then: (b) => (b.phase > 2 ? ['ar_rings'] : []) },
    { id: 'ar_ingots', w: 3.5, min: 3, max: 18 }, { id: 'ar_ingots', w: 1, max: 18 },
  ],
});
