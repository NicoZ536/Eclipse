/** Alma: hält Abstand, legt Fässer zwischen sich und die Helden und geht ihren eigenen Lunten aus dem Weg. Ein gestoßenes Fass kommt zu schnell. */
import { angleTo, dist } from '../../../core/math';
import { barrels, BLAST } from '../../../data/bosses/cap_powder';
import { navOf } from '../nav';
import { defineBoss } from './core';
import { gape, hover } from './strikes';

defineBoss({
  id: 'cap_powder',
  keep: 4.5, rest: [[1.1, 1.8], [0.8, 1.3]], speed: [0.85, 1], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'ap_poke', w: 4 }, { id: 'ap_barrel', w: 7, max: 14, when: (b) => barrels(b.w, b.a).length < 3 }, { id: 'ap_crackers', w: 3.5, min: 1.5 }, { id: 'ap_fuse', w: 3, min: 2 },
    { id: 'ap_hop', w: 6, max: 2 }, { id: 'ap_roll', w: 6, min: 2.5, phases: [2] },
  ],
  // Liegt gleich etwas in der Luft, geht sie erst einen Schritt zur Seite.
  tick(b) {
    const { w, a } = b; gape(b); if (a.action) return; const z = barrels(w, a).find((q) => q.arm + q.life - q.t < 1.5 && dist(q.x, q.z, a.x, a.z) < BLAST + 0.5); if (!z) return;
    const an = angleTo(z.x, z.z, a.x, a.z), n = navOf(w); for (const o of [0, 0.7, -0.7, 1.3, -1.3]) if (n.fits(a.x + Math.sin(an + o) * 1.4, a.z + Math.cos(an + o) * 1.4, a.radius)) { a.intent.mx = Math.sin(an + o); a.intent.mz = Math.cos(an + o); a.intent.face = b.dir; return true; } return;
  },
  move: (b) => hover(b, 3.2, 7, b.phase > 1 ? 1 : 0.85),
});
