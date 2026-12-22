/** Grundgehirne. Werden vom Paket „Gegner & KI“ durch rollenspezifisches Verhalten ersetzt. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Abilities, Brains, Companions, Enemies, Summons } from '../registry';
import { angleTo, dist } from '../../core/math';
import { canCast } from '../combat/actions';

function engage(w: World, a: Actor, t: Actor, abilities: string[], keep: number) {
  const d = dist(a.x, a.z, t.x, t.z), i = a.intent, dir = angleTo(a.x, a.z, t.x, t.z); i.face = dir; i.targetId = t.id; i.aimX = t.x; i.aimZ = t.z;
  if (a.action) return;
  for (const id of abilities) { const ab = Abilities.get(id); if (d <= ab.range + t.radius && canCast(w, a, ab) === 'ok' && (a.mem.next ?? 0) < w.state.time) { i.cast = id; a.mem.next = w.state.time + w.rng.range(0.6, 1.5); return; } }
  const s = d > keep ? 1 : d < keep * 0.6 ? -0.6 : 0; i.mx = Math.sin(dir) * s; i.mz = Math.cos(dir) * s;
}
Brains.add('basic', (w, a) => {
  if (a.kind === 'enemy') {
    const d = Enemies.get(a.defId); const t = w.nearest(a.x, a.z, a.mem.alert ? 30 : d.sense, (b) => b.team === 'heroes'); if (!t) return;
    a.mem.alert = true; engage(w, a, t, d.abilities, Math.max(d.keep, a.radius + 1)); return;
  }
  const def = a.kind === 'companion' ? Companions.get(a.defId) : Summons.get(a.defId), o = w.actor(a.ownerId), t = w.nearest(a.x, a.z, 12, (b) => b.team === 'foes');
  if (o && dist(a.x, a.z, o.x, o.z) > 14) { const p = w.freeSpot(o.x, o.z, a.radius); a.x = p.x; a.z = p.z; return; }
  if (t) return engage(w, a, t, def.abilities, 1.6);
  if (o && dist(a.x, a.z, o.x, o.z) > 3) { const dir = angleTo(a.x, a.z, o.x, o.z); a.intent.mx = Math.sin(dir); a.intent.mz = Math.cos(dir); }
});
Brains.add('dummy', () => {});
