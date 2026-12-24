/** Bodo: drängt nach vorn. Sind zwei Helden angekettet, rennt er gern los, und dann genügt eine gespannte Kette. */
import { links } from '../../../data/bosses/cap_chainer';
import { defineBoss } from './core';
import { gape } from './strikes';

defineBoss({
  id: 'cap_chainer',
  keep: 1.4, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'kn_swing', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.35) ? ['kn_lash'] : []) }, { id: 'kn_lash', w: 3.5 }, { id: 'kn_haul', w: 3, min: 3 }, { id: 'kn_stomp', w: 2.5, max: 2.6 },
    { id: 'kn_shackle', w: 12, max: 99, when: (b) => !links(b.w, b.a).length }, { id: 'kn_charge', w: 2.5, min: 2.5 }, { id: 'kn_charge', w: 4, min: 1, when: (b) => links(b.w, b.a).length > 0 },
  ],
  tick(b) { gape(b); },
});
