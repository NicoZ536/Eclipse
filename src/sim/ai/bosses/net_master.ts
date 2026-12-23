/** Tjark: Netze, Haken und das Schleppnetz. Bei Ebbe liegt Schlick frei, in dem er sich festrennt; bei Flut ist der Hof überspült. */
import { ebbing } from '../../../data/enemies/mistsea';
import type { Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { aliveHeroes } from '../util';
import { area } from '../kit';
import { arenaPoint, defineBoss, type Boss } from './core';

const slog = (w: World, z: Zone) => { if (z.t < (z.mem.next ?? 0)) return; z.mem.next = z.t + 0.4; for (const h of aliveHeroes(w)) if (dist(h.x, h.z, z.x, z.z) < 2.6) w.status(h, 'slow', 0.6); };
/** Drei Stellen Schlick, solange Ebbe ist. Eine verbrauchte Stelle wächst nach einer Weile nach. */
function mud(b: Boss) {
  const { w, a, m } = b, mine = w.state.zones.filter((z) => z.ownerId === a.id && z.look === 'mud_flat'); if (!ebbing(w)) { for (const z of mine) z.mem.done = true; m.mudAt = b.now + 2; return; }
  if (mine.length >= 3 || b.now < (m.mudAt ?? 0)) return; m.mudAt = b.now + (mine.length ? 9 : 0.4); m.mudN = (m.mudN ?? 0) + 1;
  for (let k = 0; k < 5; k++) { const p = arenaPoint(b, m.mudN * 2.2 + k * 1.3, b.arena.r * 0.58); if (mine.some((z) => dist(z.x, z.z, p.x, p.z) < 5) || dist(p.x, p.z, a.x, a.z) < 3.4) continue; area(w, a, { x: p.x, z: p.z, shape: { k: 'circle', r: 2.6 }, look: 'mud_flat', element: 'physical', arm: 0.6, life: 60, tags: ['mark'], mem: { onTick: slog } }); break; }
  if (!m.mudTold) { m.mudTold = true; for (const p of w.players) w.toast(p.id, 'Es ist Ebbe, der Schlick liegt frei. Lockt Tjark mit seinem Schleppnetz hinein!', 'info'); }
}
defineBoss({
  id: 'net_master',
  keep: 1.5, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.2], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'nm_hook', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.45) ? ['nm_swing'] : []) }, { id: 'nm_swing', w: 3 }, { id: 'nm_net', w: 4, then: (b) => (b.w.rng.chance(0.35) ? ['nm_drag'] : []) },
    { id: 'nm_drag', w: 5, min: 3 }, { id: 'nm_rows', w: 6, phases: [2], max: 99 },
  ],
  tick: mud,
});
