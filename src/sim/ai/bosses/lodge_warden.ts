/** Ulf: legt Fallen, zieht mit der Schlinge hindurch und springt. Seine Sprünge sind die Lücke: Er sieht nicht, wo er landet. */
import { dist } from '../../../core/math';
import { traps } from '../../world/doors/lodge';
import { ground } from '../../../data/bosses/ash_tyrant';
import { visibleHeroes } from '../senses';
import { defineBoss } from './core';

defineBoss({
  id: 'lodge_warden', intro: 'Ich bin Ulf, der Fallensteller. Die Jägerin hat zu viel gesehen, darum bleibt sie hier. Und ihr jetzt auch!', lines: ['Ihr kennt meine Fallen noch nicht alle!'], death: 'Sie hat nur gesehen, was wir getan haben. … Dafür hätte ich sie nicht einsperren dürfen.',
  keep: 2.2, rest: [[1, 1.7], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'ul_jab', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['ul_sweep'] : []) }, { id: 'ul_sweep', w: 3 }, { id: 'ul_snare', w: 4, min: 3 },
    { id: 'ul_traps', w: 5, max: 99, when: (b) => traps(b.w).length < (b.phase > 1 ? 13 : 10) }, { id: 'ul_pounce', w: 6, min: 2.5, max: 12 }, { id: 'ul_back', w: 3, max: 2.4, then: ['ul_snare'], when: (b) => visibleHeroes(b.w, b.a).some((h) => dist(h.x, h.z, b.a.x, b.a.z) < 3.6) },
  ],
  tick(b) { if (b.a.action?.id !== 'ul_pounce' && b.a.action?.id !== 'ul_back') ground(b.w, b.a); },
  onLeave: (w, a) => ground(w, a),
  onEnd: (w, a) => ground(w, a),
});
