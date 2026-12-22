import type { Actor, Zone } from '../../contracts/sim';
import type { SynergyDef } from '../../contracts/defs';
import type { World } from '../World';
import { Synergies } from '../registry';
import { shapeHits } from './shapes';
import { fv, mulEffects, runEffects } from './effects';
import type { DamageSpec } from './damage';

let cache: SynergyDef[] | null = null;
const covers = (z: Zone, a: Actor) => shapeHits(z.shape, z.x, z.z, z.rot, a.x, a.z, a.radius);
const rootId = (w: World, id: number) => { const s = w.actor(id); return s?.kind === 'summon' ? s.ownerId : id; };

/** Prüft bei jedem direkten Treffer eines Helden, ob eine Kombination ausgelöst wird. */
export function checkSynergies(w: World, src: Actor, t: Actor, s: DamageSpec, amount: number) {
  if (src.team !== 'heroes' || t.team !== 'foes') return;
  if (cache?.length !== Synergies.ids().length) cache = Synergies.all();
  const by = rootId(w, src.id), ready: Record<string, number> = (t.mem.syn ??= {});
  for (const d of cache) {
    if ((ready[d.id] ?? 0) > w.state.time) continue;
    const tr = d.trigger;
    if ((tr.heavy && !s.heavy) || (tr.element && !tr.element.includes(s.element)) || (tr.tags && !tr.tags.some((x) => s.tags?.includes(x)))) continue;
    let withId = 0, zone: Zone | undefined;
    if (d.setup.status) {
      const st = t.statuses.find((x) => d.setup.status!.includes(x.id)); if (!st) continue; withId = rootId(w, st.srcId);
    } else if (d.setup.zoneTag) {
      zone = w.state.zones.find((z) => z.team === 'heroes' && z.t >= z.arm && z.tags.includes(d.setup.zoneTag!) && (covers(z, t) || covers(z, src))); if (!zone) continue; withId = rootId(w, zone.ownerId);
    }
    const duo = !!withId && withId !== by;
    if (d.coop && !duo) continue;
    ready[d.id] = w.state.time + d.cooldown;
    const owner = w.actor(by) ?? src, other = duo ? w.actor(withId) ?? null : null;
    w.mem.synPower = synergyPower(w, owner, other, d.id);
    w.emit({ type: 'synergy', id: d.id, name: d.name, x: t.x, z: t.z, byId: by, withId });
    d.apply({ w, by: owner, withId, target: t, amount, zone });
    runEffects(w, owner, 'onSynergy', { id: d.id, target: t }); if (other) runEffects(w, other, 'onSynergy', { id: d.id, target: t });
    if (t.dead) return;
  }
}

/** Zu zweit volle Wirkung, allein 60 %. Boni beider Beteiligten zählen, der höhere gewinnt. */
function synergyPower(w: World, by: Actor, other: Actor | null, id: string): number {
  const own = (1 + fv(by, `syn_${id}`) / 100) * mulEffects(w, by, 'synergy', { id });
  const their = other ? (1 + fv(other, `syn_${id}`) / 100) * mulEffects(w, other, 'synergy', { id }) : 0;
  return Math.max(own, their) * (other ? 1 : 0.6);
}
/** Schadensfaktor der gerade ausgelösten Synergie, für `SynergyDef.apply`. */
export const synPower = (w: World): number => w.mem.synPower ?? 1;
