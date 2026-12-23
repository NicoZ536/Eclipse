/** Der Oberpriester: hält Abstand, legt Becken und bricht sie auf. Nach der Wendung steht die Tempelwache vor ihm. */
import { defineMidboss, every, force, stalk } from './core';
import { basinsOf } from '../../../data/midbosses/high_priest';
import { navOf } from '../nav';

defineMidboss({
  id: 'high_priest', keep: 4, rest: [[0.9, 1.5], [0.7, 1.2]], speed: [1, 1.05], dusk: 0.4,
  moves: [
    { id: 'hp_lances', w: 4, min: 1 }, { id: 'hp_staff', w: 7 }, { id: 'hp_basins', w: 5, then: (b) => (b.w.rng.chance(b.phase > 1 ? 0.8 : 0.5) ? ['hp_surge'] : []) },
    { id: 'hp_surge', w: 9, when: (b) => basinsOf(b.w, b.a).filter((z) => z.t > z.arm).length > 0 }, { id: 'hp_tide', w: 5, max: 7 },
  ],
  onSettle(b) { force(b, 'hp_guard', b.a); b.m.ev_guard = b.now + 28; b.m.next = b.now + 1.9; },
  tick(b) { if (b.phase < 2 || b.a.action || b.m.queue.length || b.m.exposed > b.now || !every(b, 'guard', 28)) return; force(b, 'hp_guard', b.a); b.m.next = b.now + 2; return true; },
  // Zu nah: schreitet er zurück, solange hinter ihm Platz ist; dann kreist er.
  move(b) {
    const { w, a, arena } = b, x = a.x - Math.sin(b.dir) * 1.6, z = a.z - Math.cos(b.dir) * 1.6;
    if (b.gap < 2.6 && Math.hypot(x - arena.x, z - arena.z) < arena.r - 1.5 && navOf(w).walkable(a.x, a.z, x, z, a.radius)) { a.intent.mx = -Math.sin(b.dir); a.intent.mz = -Math.cos(b.dir); a.intent.speed = 0.62; a.intent.face = b.dir; return; } stalk(b, 4, 1);
  },
});
