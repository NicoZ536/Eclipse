import type { Actor, Zone } from '../../contracts/sim';
import type { SynergyDef } from '../../contracts/defs';
import type { StatusId } from '../../contracts/ids';
import type { World } from '../World';
import { statusGivers } from './status';
import { Synergies } from '../registry';
import { shapeHits } from './shapes';
import { fv, mulEffects, runEffects } from './effects';
import type { DamageSpec } from './damage';
import { partyOf } from '../party';

let cache: SynergyDef[] | null = null;
const covers = (z: Zone, a: Actor) => shapeHits(z.shape, z.x, z.z, z.rot, a.x, a.z, a.radius);
/** Held, dem ein Akteur zugerechnet wird: Geister zählen als ihr Rufer. */
const rootId = (w: World, id: number) => { const s = w.actor(id); return s?.kind === 'summon' ? s.ownerId : id; };
/** Erste Vorbereitung, die passt; eine von einem Mitstreiter geht vor, damit die eigene sie nicht verdeckt. */
function prefer<T>(w: World, list: T[], by: number, srcOf: (v: T) => number, fits: (v: T) => boolean): T | undefined {
  let own: T | undefined;
  for (const v of list) if (fits(v)) { const id = rootId(w, srcOf(v)); if (id && id !== by) return v; own ??= v; }
  return own;
}

/** Wem ein Status für `by` zugerechnet wird: vorrangig einem Mitstreiter, der ihn mit aufgetragen hat, auch wenn `by` ihn danach selbst erneuert hat (gleiche Klassen tragen dieselben Status auf). */
function mateOf(w: World, t: Actor, s: { id: StatusId; srcId: number }, by: number): number {
  const last = rootId(w, s.srcId); if (last && last !== by) return last; return statusGivers(w, t, s.id).find((id) => id !== by && !!w.actor(id)) ?? last;
}
/** Umstehende werden von derselben Entladung erfasst und reagieren erst nach halber Sperrzeit selbst – sonst zündete ein Flächentreffer je Gegner, und jede Zündung träfe wieder alle. */
const PACK = 5;
function shareLock(w: World, t: Actor, d: SynergyDef) {
  const until = w.state.time + d.cooldown * partyOf(w).synergyCooldown * 0.5;
  for (const b of w.query(t.x, t.z, PACK, (o) => o.team === t.team && o.id !== t.id)) { const l = (b.mem.syn ??= {}) as Record<string, number>; l[d.id] = Math.max(l[d.id] ?? 0, until); }
}

/** Prüft bei jedem direkten Treffer eines Helden, ob eine Kombination ausgelöst wird. */
export function checkSynergies(w: World, src: Actor, t: Actor, s: DamageSpec, amount: number) {
  if (src.team !== 'heroes' || t.team !== 'foes') return;
  if (cache?.length !== Synergies.ids().length) cache = Synergies.all();
  const by = rootId(w, src.id), ready: Record<string, number> = (t.mem.syn ??= {});
  for (const d of cache) {
    if ((ready[d.id] ?? 0) > w.state.time) continue;
    const tr = d.trigger;
    if ((tr.heavy && !s.heavy) || (tr.element && !tr.element.includes(s.element)) || (tr.tags && !tr.tags.some((x) => s.tags?.includes(x) || (x === 'heavy' && s.heavy)))) continue;
    let withId = 0, zone: Zone | undefined;
    if (d.setup.status) {
      const st = prefer(w, t.statuses, by, (x) => mateOf(w, t, x, by), (x) => d.setup.status!.includes(x.id)); if (!st) continue; withId = mateOf(w, t, st, by);
    } else if (d.setup.zoneTag) {
      zone = prefer(w, w.state.zones, by, (z) => z.ownerId, (z) => z.team === 'heroes' && z.t >= z.arm && z.tags.includes(d.setup.zoneTag!) && (covers(z, t) || covers(z, src))); if (!zone) continue; withId = rootId(w, zone.ownerId);
    }
    const duo = !!withId && withId !== by;
    if (d.coop && !duo) continue;
    ready[d.id] = w.state.time + d.cooldown * partyOf(w).synergyCooldown; shareLock(w, t, d);
    const owner = w.actor(by) ?? src, other = duo ? w.actor(withId) ?? null : null;
    w.mem.synPower = synergyPower(w, owner, other, d.id);
    w.emit({ type: 'synergy', id: d.id, name: d.name, x: t.x, z: t.z, byId: by, withId });
    d.apply({ w, by: owner, withId, target: t, amount, zone });
    runEffects(w, owner, 'onSynergy', { id: d.id, target: t, mateId: other?.id ?? 0 }); if (other) runEffects(w, other, 'onSynergy', { id: d.id, target: t, mateId: owner.id });
    if (t.dead) return;
  }
}

/** Gemeinsam gut doppelte Wirkung. Boni beider Beteiligten zählen, der höhere gewinnt. */
function synergyPower(w: World, by: Actor, other: Actor | null, id: string): number {
  const own = (1 + fv(by, `syn_${id}`) / 100) * mulEffects(w, by, 'synergy', { id });
  const their = other ? (1 + fv(other, `syn_${id}`) / 100) * mulEffects(w, other, 'synergy', { id }) : 0;
  return Math.max(own, their) * (other ? 2 : 0.8);
}
/** Schadensfaktor der gerade ausgelösten Synergie, für `SynergyDef.apply`. */
export const synPower = (w: World): number => w.mem.synPower ?? 1;
