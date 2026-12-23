/** Sigmar: löscht, gleitet und schlägt. Er meidet das Licht nicht, darum lässt er sich hineinlocken. */
import { inLight, nearLamp } from '../../../data/bosses/archive_warden';
import { defineBoss } from './core';

defineBoss({
  id: 'archive_warden', intro: 'Ich bin Sigmar und lösche hier jedes Licht. Karhaz will nicht, dass jemand liest, was die Schreiber aufgeschrieben haben!', lines: ['Macht das Licht aus! Sonst kann man alles lesen!'], death: 'Hundert Jahre im Dunkeln, und ich habe es selbst nie gelesen. … Lest ihr es bitte.',
  keep: 1.6, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'sm_staff', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['sm_sweep'] : []) }, { id: 'sm_sweep', w: 3 }, { id: 'sm_wax', w: 3.5, max: 99 },
    { id: 'sm_glide', w: 5, min: 4, max: 99, then: ['sm_sweep'], when: (b) => !inLight(b.w, b.a.x, b.a.z) },
    { id: 'sm_snuff', w: 5, max: 99, when: (b) => !!nearLamp(b.w, b.a) }, { id: 'sm_blackout', w: 7, phases: [2], max: 99, when: (b) => !!nearLamp(b.w, b.a) },
  ],
  onEnd(w, a) { w.clearStatus(a, 'invisible'); },
});
