/** Torge: Kündigt sich die Glocke an, fängt er keinen neuen Schlag an und sucht dann die nächste freie Matte. */
import { dist } from '../../../core/math';
import { MAT_R, mats, onMat, soon, tollIn } from '../../world/doors/belfry';
import { aliveHeroes } from '../util';
import { walkTo } from '../nav';
import { defineBoss, stalk } from './core';

defineBoss({
  id: 'belfry_warden', intro: 'Ich bin Torge und passe auf, dass diese Glocke still bleibt. Der Glöckner hat die Stadt gewarnt, das passiert nicht noch einmal!', lines: ['Dann schlage ich sie eben selbst, bis ihr euch nicht mehr rührt!'], death: 'Er wollte die Leute nur warnen. … Wir hätten auf die Glocke hören sollen.',
  keep: 1.5, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.2], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'to_swing', w: 4, then: (b) => (b.phase > 1 && tollIn(b.w) === null && b.w.rng.chance(0.4) ? ['to_shove'] : []) }, { id: 'to_shove', w: 3 }, { id: 'to_slam', w: 3 }, { id: 'to_weights', w: 3.5, max: 99 },
    { id: 'to_charge', w: 4, min: 3, when: (b) => tollIn(b.w) === null }, { id: 'to_toll', w: 6, phases: [2], max: 99, when: (b) => tollIn(b.w) === null },
  ],
  tick(b) {
    const { w, a, m } = b; if (soon(w) && !onMat(w, a) && m.next < b.now + 0.3) m.next = b.now + 0.3; if (tollIn(w) === null || a.action || onMat(w, a)) return; m.queue = [];
    // Besetzte Matten zählen nicht: Er muss zur nächsten freien, notfalls quer durch den Turm.
    const free = mats(w).filter((z) => !aliveHeroes(w).some((h) => dist(h.x, h.z, z.x, z.z) < MAT_R)).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0]; if (!free) return;
    walkTo(w, a, free.x, free.z, 1); a.intent.face = null; return true;
  },
  move(b) { if (tollIn(b.w) !== null && onMat(b.w, b.a)) { b.a.intent.face = b.dir; return; } stalk(b, 1.5, b.phase > 1 ? 1.2 : 1); },
});
