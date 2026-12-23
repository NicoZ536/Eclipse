/** Hakon: zieht mit der Leine heran und stampft Löcher ins Eis. Beim Gehen macht er einen Bogen darum, beim Sturmlauf nicht. */
import { angleTo, dist } from '../../../core/math';
import { HOLE, holes } from '../../world/doors/boathouse';
import { defineBoss, stalk, type Boss } from './core';
/** Führt der nächste Schritt in ein Loch, geht er außen herum. */
function skirt(b: Boss) {
  const { a, w } = b, i = a.intent, l = Math.hypot(i.mx, i.mz); if (l < 0.05) return;
  for (const h of holes(w)) {
    if (h.tags.includes('taken') || dist(h.x, h.z, a.x, a.z) > HOLE + a.radius + 0.7) continue; const to = angleTo(a.x, a.z, h.x, h.z), sx = Math.sin(to), sz = Math.cos(to); if (i.mx * sx + i.mz * sz <= 0) continue;
    const side = i.mx * sz - i.mz * sx >= 0 ? 1 : -1; i.mx = sz * side * l; i.mz = -sx * side * l; return;
  }
}
/** Liegt zwischen ihm und seinem Ziel ein offenes Loch? */
const lured = (b: Boss) => holes(b.w).some((h) => { if (h.t < h.arm || h.tags.includes('taken')) return false; const dx = h.x - b.a.x, dz = h.z - b.a.z, along = dx * Math.sin(b.dir) + dz * Math.cos(b.dir); return along > 1 && along < 10 && Math.abs(dx * Math.cos(b.dir) - dz * Math.sin(b.dir)) < HOLE - 0.4; });
defineBoss({
  id: 'boat_warden', intro: 'Ich bin Hakon, der Harpunier. Kein Boot verlässt diesen Steg, und kein Fischer dieses Haus!', lines: ['Das Eis trägt mich schon, solange ich nicht zu fest zuschlage!'], death: 'Ich habe ihre Boote zerschlagen, und dann saßen wir alle hier fest. … Helft ihnen, neue zu bauen.',
  keep: 1.7, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'bo_jab', w: 4 }, { id: 'bo_swing', w: 3, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['bo_jab'] : []) }, { id: 'bo_harpoon', w: 5, min: 2, then: (b) => (b.w.rng.chance(0.5) ? ['bo_swing'] : []) },
    { id: 'bo_stomp', w: 5 }, { id: 'bo_rush', w: 5, min: 3 }, /* ein Loch auf dem Weg übersieht er */ { id: 'bo_rush', w: 14, min: 1.6, max: 9, when: lured }, /* aus der Nähe seltener: er stürmt durch die Gruppe hindurch */ { id: 'bo_rush', w: 2 }, { id: 'bo_net', w: 4, phases: [2] },
  ],
  move(b) { stalk(b, 1.7, b.phase > 1 ? 1.15 : 1); skirt(b); },
});
