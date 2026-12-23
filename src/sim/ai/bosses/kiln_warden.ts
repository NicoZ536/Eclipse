/** Egil: kippt Glut aus und zieht Rauch hinter sich her. Ab der Hälfte schürt er den Meiler. */
import { defineBoss } from './core';
defineBoss({
  id: 'kiln_warden', intro: 'Ich bin Egil und hüte den Meiler. Karhaz braucht Holzkohle, also wird hier kein Scheit für euch verbrannt!', lines: ['Mehr Rauch! Dann sieht euch wenigstens keiner frieren!'], death: 'Neben mir lag das ganze Holz, und ich habe sie frieren lassen. … Nehmt es. Nehmt alles.',
  keep: 1.4, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'kw_poke', w: 4 }, { id: 'kw_rake', w: 3.5, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['kw_poke'] : []) }, { id: 'kw_kettle', w: 3 },
    { id: 'kw_embers', w: 4 }, { id: 'kw_haul', w: 4, min: 3 }, { id: 'kw_haul', w: 1.5 }, { id: 'kw_stoke', w: 5, phases: [2], max: 99 },
  ],
});
