import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Synergies } from '../registry';
import { shapeHits } from './actions';
import type { DamageSpec } from './damage';

/** Prüft bei jedem direkten Treffer eines Helden, ob eine Kombination ausgelöst wird. */
export function checkSynergies(w: World, src: Actor, t: Actor, s: DamageSpec, amount: number) {
  if (src.team !== 'heroes' || t.team !== 'foes') return;
  const by = src.kind === 'summon' ? src.ownerId : src.id, cds: Record<string, number> = (t.mem.syn ??= {});
  for (const d of Synergies.all()) {
    if ((cds[d.id] ?? 0) > w.state.time) continue; const tr = d.trigger;
    if (tr.heavy && !s.heavy) continue; if (tr.element && !tr.element.includes(s.element)) continue; if (tr.tags && !tr.tags.some((x) => s.tags?.includes(x))) continue;
    let withId = 0, zone;
    if (d.setup.status) { const st = t.statuses.find((x) => d.setup.status!.includes(x.id)); if (!st) continue; const sa = w.actor(st.srcId); withId = sa?.kind === 'summon' ? sa.ownerId : st.srcId; }
    else if (d.setup.zoneTag) { zone = w.state.zones.find((z) => z.team === 'heroes' && z.t >= z.arm && z.tags.includes(d.setup.zoneTag!) && (shapeHits(z.shape, z.x, z.z, z.rot, t.x, t.z, t.radius) || shapeHits(z.shape, z.x, z.z, z.rot, src.x, src.z, src.radius))); if (!zone) continue; withId = zone.ownerId; }
    if (d.coop && (withId === by || !withId)) continue;
    cds[d.id] = w.state.time + d.cooldown; w.emit({ type: 'synergy', id: d.id, name: d.name, x: t.x, z: t.z, byId: by, withId }); d.apply({ w, by: src, withId, target: t, amount, zone });
  }
}
