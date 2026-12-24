/** Hanno: ficht im Nahkampf und teilt sich regelmäßig. Solange drei stehen, handeln alle drei gleich (data/bosses/cap_twins). */
import { act, images, riddle, unite } from '../../../data/bosses/cap_twins';
import { Brains } from '../../registry';
import { defineBoss } from './core';
import { gape } from './strikes';

defineBoss({
  id: 'cap_twins',
  keep: 1.8, rest: [[1, 1.6], [0.7, 1.2]], speed: [1, 1.12], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'ha_lunge', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['ha_bow'] : []) }, { id: 'ha_bow', w: 3.5 }, { id: 'ha_shards', w: 3, min: 2 },
    { id: 'ha_split', w: 14, max: 99, when: (b) => b.now - b.m.introAt > 5 }, { id: 'ha_swap', w: 4, phases: [2], max: 16 },
  ],
  tick(b) { gape(b); return riddle(b.w, b.a); },
  onPhase: (b) => { if (b.m.split || images(b.w, b.a).length) unite(b.w, b.a, false); },
  onLeave: (w, a) => { if (a.mem.split) unite(w, a, false); },
  onEnd: (w, a) => { for (const s of images(w, a)) { w.emit({ type: 'fx', fx: 'mirror_fade', x: s.x, z: s.z, r: 1.4, element: 'arcane' }); w.removeActor(s.id); } },
});
/** Spiegelbild: tut, was Hanno ihm vorgibt; ohne ihn verblasst es. */
Brains.add('twin_image', (w, s) => { const o = w.actor(s.ownerId); if (!o || o.dead || !o.mem.split) { s.mem.life = 0; return; } const p = s.mem.part as { id: string | null; t: number } | undefined, t = p && w.actor(p.t); if (t) { act(w, s, p.id, t); p.id = null; } });
