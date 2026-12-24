/** Rurik: bleibt hinter der Meute. Im Versteck deckt sie ihn, solange zwei Hunde stehen; jeder tote Hund lenkt ihn ab. */
import { angleTo } from '../../../core/math';
import { hounds } from '../../../data/bosses/cap_houndmaster';
import { falter, home } from './captain';
import { defineBoss } from './core';

/** So lange sieht er nach einem toten Hund */ export const MOURN = 4;
defineBoss({
  id: 'cap_houndmaster',
  keep: 3.6, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.12], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'rk_leash', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.35) ? ['rk_three'] : []) }, { id: 'rk_three', w: 4 }, { id: 'rk_snare', w: 3, min: 3.5 },
    { id: 'rk_whistle', w: 30, when: (b) => !hounds(b.w, b.a).length }, { id: 'rk_fetch', w: 7, when: (b) => hounds(b.w, b.a).length > 0 }, { id: 'rk_run', w: 5, min: 3, phases: [2] },
  ],
  tick(b) {
    const { w, a, m, phase } = b;
    const now = hounds(w, a), old = (m.pack ?? []) as number[]; m.pack = now.map((h) => h.id);
    for (const id of old) {
      const h = w.actor(id); if (!h?.dead) continue; // verschwundene zählen nicht
      a.facing = angleTo(a.x, a.z, h.x, h.z); w.emit({ type: 'fx', fx: 'hound_mourn', x: a.x, z: a.z, r: 1.4, element: 'physical', x2: h.x, z2: h.z }); w.clearStatus(a, 'fortify'); falter(w, a, MOURN);
    }
    if (phase > 1 && now.length > 1 && !(m.exposed > w.state.time)) w.status(a, 'fortify', 0.4); return home(b);
  },
});
