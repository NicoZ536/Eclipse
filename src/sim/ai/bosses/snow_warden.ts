/** Halvar: schiebt, pflügt und schaufelt. Ab der Hälfte kommt der Schnee auch vom Dach. */
import { defineBoss } from './core';
defineBoss({
  id: 'snow_warden', intro: 'Halt! Ich bin Halvar, ich räume den Pass. Gleich kommt der Schlitten mit Linn, also geht mir aus dem Weg!', lines: ['Jetzt habt ihr mir alles wieder zugetrampelt!'], death: 'Der Schlitten kommt gar nicht mehr, oder? … Dann darf ich ja endlich aufhören.',
  keep: 1.5, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.2], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'hv_sweep', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.5) ? ['hv_push'] : []) }, { id: 'hv_push', w: 3, then: (b) => (b.w.rng.chance(0.3) ? ['hv_plow'] : []) }, { id: 'hv_slam', w: 3 },
    { id: 'hv_plow', w: 5, min: 3 }, { id: 'hv_load', w: 3.5 }, { id: 'hv_avalanche', w: 6, phases: [2], max: 99 },
  ],
});
