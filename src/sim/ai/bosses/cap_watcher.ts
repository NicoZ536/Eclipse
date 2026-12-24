/** Selma: bleibt fern, legt an, schießt. Drei Schüsse ins Leere oder in die Körbe, dann muss sie kurbeln. */
import { baskets, MISSES, raise, reload, sight } from '../../../data/bosses/cap_watcher';
import { isGroup } from '../../party';
import { defineBoss } from './core';
import { gape, hover } from './strikes';

defineBoss({
  id: 'cap_watcher',
  keep: 7, rest: [[0.9, 1.4], [0.7, 1.2]], speed: [0.85, 0.95], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'tw_aim', w: 16, max: 99, then: (b) => (b.phase > 1 ? ['tw_snap'] : []) }, { id: 'tw_volley', w: 3, min: 1.5 }, { id: 'tw_butt', w: 4 }, { id: 'tw_shift', w: 6, max: 2.8 },
    { id: 'tw_baskets', w: 14, max: 99, when: (b) => baskets(b.w, b.a).length < 2 },
  ],
  tick(b) {
    const { w, a, m } = b; /* Hinter Dreibein und Schild ist sie schlecht zu treffen, solange sie schießen kann. */ if (m.taken === 1) m.taken = 0.62; gape(b); if (!m.dug) { m.dug = true; raise(w, a, isGroup(w) ? 4 : 3); } sight(w, a);
    if ((m.miss ?? 0) >= MISSES && a.action?.phase !== 'active' && a.action?.id !== 'stagger') { reload(w, a); return true; } return;
  },
  move: (b) => hover(b, 3.4, 10, b.phase > 1 ? 0.95 : 0.85),
});
