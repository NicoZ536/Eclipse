/** Beschworene Verbündete: greifen das Ziel ihres Rufers an und bleiben in seiner Nähe. */
import { Abilities, Brains, Summons } from '../registry';
import { angleTo, dist } from '../../core/math';
import { canCast } from '../combat/actions';
import { engaged, leaderFocus } from './companions';
import { navOf, walkTo } from './nav';
import { seen } from './senses';
import { insight } from './insight';
import { rangeOf } from './temper';

Brains.add('summon_melee', (w, a) => {
  const o = w.actor(a.ownerId), m = a.mem, i = a.intent, now = w.state.time; if (!o && w.mem.ghostsFade) { m.life = 0; return; } if (a.action) return; // Rufer hat die Gruppe verlassen
  const toOwner = () => { const p = w.freeSpot(o!.x, o!.z, a.radius); a.x = a.px = p.x; a.z = a.pz = p.z; m.navUntil = 0; };
  if (now >= (m.thinkAt ?? 0)) {
    m.thinkAt = now + 0.3; const focus = o ? leaderFocus(w, o) : null, cx = o?.x ?? a.x, cz = o?.z ?? a.z;
    m.target = (focus && dist(focus.x, focus.z, cx, cz) < 15 ? focus : w.nearest(a.x, a.z, 11, (b) => engaged(b) && seen(w, a, b) && dist(b.x, b.z, cx, cz) < 15))?.id ?? 0; insight.ear?.target(a, w.actor(m.target) ?? null, false);
  }
  const t = m.target ? w.actor(m.target) : undefined;
  if (w.isAlive(t)) {
    const d = dist(a.x, a.z, t.x, t.z), dir = angleTo(a.x, a.z, t.x, t.z);
    for (const id of Summons.get(a.defId).abilities) { const ab = Abilities.get(id); const can = canCast(w, a, ab), range = rangeOf(a, ab); insight.ear?.weigh(a, id, d - t.radius > range ? 'far' : can === 'none' ? 'disabled' : can, d - t.radius, range); if (d - t.radius <= range && can === 'ok') { i.cast = id; i.targetId = t.id; i.aimX = t.x; i.aimZ = t.z; return; } }
    insight.ear?.does(a, 'approach', t); i.face = d < 4 ? dir : null; if (d - t.radius - a.radius > 0.5 && !walkTo(w, a, t.x, t.z, 1, t.id) && o && !navOf(w).waypoint(a.x, a.z, o.x, o.z, a.radius, o.id)) toOwner(); return;
  }
  if (o && dist(a.x, a.z, o.x, o.z) > 2.6) { insight.ear?.does(a, 'follow', o); if (!walkTo(w, a, o.x, o.z, 1, o.id) || dist(a.x, a.z, o.x, o.z) > 22) toOwner(); }
});
