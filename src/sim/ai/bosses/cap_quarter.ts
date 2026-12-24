/** Ottmar: geht gemächlich nach vorn und vertraut auf seine Pelze. Ohne sie friert er und will so schnell wie möglich neue. */
import { wear } from '../../../data/bosses/cap_quarter';
import { defineBoss } from './core';

defineBoss({
  id: 'cap_quarter',
  keep: 1.4, rest: [[1.2, 1.9], [0.9, 1.5]], speed: [0.95, 1.1], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'ot_keys', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['ot_ladle'] : []) }, { id: 'ot_ladle', w: 3 }, { id: 'ot_belly', w: 4, min: 1.5 }, { id: 'ot_stores', w: 3.5, max: 99 }, { id: 'ot_tumble', w: 3.5, min: 3 },
    { id: 'ot_dress', w: 60, max: 99, when: (b) => !b.m.furs?.length && b.now > (b.m.bareUntil ?? 0) },
  ],
  tick(b) { wear(b.w, b.a); },
});
