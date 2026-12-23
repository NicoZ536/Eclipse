/** Sigrun: treibt mit der Kette vor sich her und lenkt die Hämmer. Dass die auch sie treffen, vergisst sie immer wieder. */
import { defineBoss } from './core';
defineBoss({
  id: 'forge_warden', intro: 'Ich bin Sigrun, die Aufseherin. Zweitausend Glieder hat Karhaz bestellt, und vorher macht hier niemand Feierabend!', lines: ['Schneller! Alle Hämmer, los!'], death: 'Es fehlten nur noch zwölf Glieder. … Lasst sie weg. Es war genug.',
  keep: 1.8, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'sg_lash', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['sg_whirl'] : []) }, { id: 'sg_whirl', w: 3 }, { id: 'sg_crack', w: 3 },
    { id: 'sg_drive', w: 4, min: 3 }, { id: 'sg_drive', w: 1.5 }, { id: 'sg_beat', w: 3.5 }, { id: 'sg_links', w: 5, phases: [2], max: 99 },
  ],
});
