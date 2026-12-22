/** Beschworene Verbündete: greifen das Ziel ihres Rufers an und bleiben in seiner Nähe. */
import { Abilities, Brains, Summons } from '../registry';
import { angleTo, dist } from '../../core/math';
import { canCast } from '../combat/actions';
import { walkTo } from './nav';
import { leaderFocus } from './companions';
import { seen } from './senses';

Brains.add('summon_melee', (w, a) => {
  const o = w.actor(a.ownerId), m = a.mem, i = a.intent, now = w.state.time; if (a.action) return;
  if (now >= (m.thinkAt ?? 0)) {
    m.thinkAt = now + 0.3; const focus = o ? leaderFocus(w, o) : null, cx = o?.x ?? a.x, cz = o?.z ?? a.z;
    m.target = (focus && dist(focus.x, focus.z, cx, cz) < 15 ? focus : w.nearest(a.x, a.z, 11, (b) => seen(w, a, b) && dist(b.x, b.z, cx, cz) < 15))?.id ?? 0;
  }
  const t = m.target ? w.actor(m.target) : undefined;
  if (w.isAlive(t)) {
    const d = dist(a.x, a.z, t.x, t.z), dir = angleTo(a.x, a.z, t.x, t.z);
    for (const id of Summons.get(a.defId).abilities) { const ab = Abilities.get(id); if (d - t.radius <= ab.range && canCast(w, a, ab) === 'ok') { i.cast = id; i.targetId = t.id; i.aimX = t.x; i.aimZ = t.z; return; } }
    i.face = d < 4 ? dir : null; if (d - t.radius - a.radius > 0.5) walkTo(w, a, t.x, t.z, 1, t.id); return;
  }
  if (o && dist(a.x, a.z, o.x, o.z) > 2.6) { if (!walkTo(w, a, o.x, o.z, 1, o.id) || dist(a.x, a.z, o.x, o.z) > 22) { const p = w.freeSpot(o.x, o.z, a.radius); a.x = a.px = p.x; a.z = a.pz = p.z; } }
});
