/** Hirne der Kette: Der Kettenwurm lauert auf eine freie Bahn, der Flickgeselle kümmert sich zuerst um die Bolzen. */
import type { Interactable } from '../../contracts/sim';
import { angleDiff, angleTo, dist } from '../../core/math';
import { brain, press } from './enemies';
import { navOf, walkTo } from './nav';
import { keepDistance, orbit, releaseSlot, requestSlot, retreat, sidestep, use, weakestAlly, approach, type Ctx } from './tactics';

brain('link_crawler', (c) => {
  const { w, a } = c, m = a.mem; if (c.now < (m.spent ?? 0)) { a.intent.mx = a.intent.mz = 0; return; }
  if (m.lastCast === 'crawler_spring') { m.lastCast = ''; m.offUntil = c.now + w.rng.range(0.5, 1.1); releaseSlot(a); }
  if (c.now < (m.offUntil ?? 0)) { if (c.gap < 3 && retreat(c)) return; return orbit(c, 4.2, 0.8); }
  if (c.gap < 2 && requestSlot(c) && use(c, 'crawler_lash', [0.6, 1.3])) return;
  if (c.gap > 2.4 && c.gap < 7.6 && navOf(w).walkable(a.x, a.z, c.t.x, c.t.z, a.radius) && requestSlot(c) && use(c, 'crawler_spring', [0.8, 1.6])) return;
  if (c.gap > 7) return approach(c); if (requestSlot(c) && (a.cooldowns.crawler_spring ?? 0) > 2) return press(c, 2); orbit(c, 4.6, 0.75);
});

/** Gelöster Bolzen im eigenen Raum, um den sich noch keiner kümmert */
function bolt(c: Ctx): Interactable | undefined {
  const { w, a } = c, l = w.state.interactables.filter((i) => i.kind === 'chain_bolt' && i.state === 2 && i.data.on && i.roomId === a.mem.roomId && !w.state.actors.some((b) => b !== a && !b.dead && b.mem.bolt === i.id));
  return l.sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0];
}
brain('link_mender', (c) => {
  const { w, a } = c, b = (a.cooldowns.mender_fix ?? 0) <= 1 ? bolt(c) : undefined;
  if (b) {
    a.mem.bolt = b.id; const d = dist(a.x, a.z, b.x, b.z); if (d < 1.9) { const dir = angleTo(a.x, a.z, b.x, b.z); a.intent.face = dir; if (Math.abs(angleDiff(a.facing, dir)) < 0.6) use(c, 'mender_fix', [0.4, 0.9], { aim: b, sight: false }); return; } if (walkTo(w, a, b.x, b.z, 1.1)) return;
  } else a.mem.bolt = 0;
  if (c.gap < 1.6 && requestSlot(c) && use(c, 'mender_wrench', [0.6, 1.2])) return; const ally = weakestAlly(c, 8, 0.9) ?? w.nearest(a.x, a.z, 8, (o) => o.team === a.team && o !== a && o.shield <= 0);
  if (ally && use(c, 'mender_weld', [0.6, 1.2], { target: ally })) return; if (sidestep(c, false)) return; if (requestSlot(c, true) && use(c, 'mender_rivet', [0.6, 1.4])) return; keepDistance(c);
});
