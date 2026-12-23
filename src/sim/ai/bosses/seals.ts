/** Siegel: Kreise, die Helden gleichzeitig besetzen müssen. Allein bleibt die Ladung eines verlassenen Siegels erhalten. */
import type { EnemyId, RegionId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { clearOrder, giveOrder, type Order } from '../orders';
import { activeHeroes } from '../util';
import { callMinions } from '../kit';
import { Enemies, Regions } from '../../registry';

export interface SealState { ids: number[]; hold: number; until: number }
const RADIUS = 1.9;
/** Legt Siegel aus und schickt den Begleiter los. Zustand: actor.mem.seals */
export function placeSeals(w: World, a: Actor, points: { x: number; z: number }[], hold: number, dur: number) {
  const ids = points.map((p) => w.spawnZone({ look: 'seal', element: 'arcane', team: 'heroes', ownerId: a.id, x: p.x, z: p.z, shape: { k: 'circle', r: RADIUS }, arm: 0, life: dur, tags: ['seal'], progress: 0 }).id);
  a.mem.seals = { ids, hold, until: w.state.time + dur } satisfies SealState; giveOrder(w, { kind: 'hold', points: points.map((p) => ({ x: p.x, z: p.z, r: RADIUS })), r: RADIUS, dur, by: a.id }); disturb(w, a);
}
/** Der billigste Schwarm- oder Plänklergegner des Gebiets stört am Siegel. */
export function disturber(region: RegionId): EnemyId | null { const pool = (Regions.find(region)?.enemies ?? []).map((e) => Enemies.get(e.id)).filter((d) => d.role === 'swarm' || d.role === 'skirmisher'); return pool.length ? pool.reduce((p, q) => (q.cost < p.cost ? q : p)).id : null; }
/** Wer in der Gruppe kein Siegel hält, schützt die Haltenden: je weiterem Helden ein schwacher Störer, höchstens zwei. */
function disturb(w: World, a: Actor) {
  const n = Math.min(2, activeHeroes(w).length - 2); if (n <= 0) return;
  const id = disturber(w.state.spec.regionId); if (!id) return;
  const first = w.state.actors.length; callMinions(w, a, id, n, 2, 3); for (const s of w.state.actors.slice(first)) s.hp = s.stats.maxHp *= 0.6;
}
/** Lädt besetzte Siegel. 'done', sobald alle voll und (außer ganz allein) im selben Moment besetzt sind; 'none' ohne aktive Siegel. */
export function tickSeals(w: World, a: Actor, dt: number): 'none' | 'open' | 'done' {
  const s = a.mem.seals as SealState | undefined; if (!s) return 'none'; const heroes = activeHeroes(w), alone = heroes.length < 2, order = w.mem.order as Order | undefined; let full = 0, manned = 0;
  s.ids.forEach((id, i) => {
    const z = w.state.zones.find((q) => q.id === id); if (!z) return; const was = z.progress ?? 0, held = heroes.some((h) => dist(h.x, h.z, z.x, z.z) <= RADIUS + 0.2); if (held) manned++;
    z.progress = Math.max(0, Math.min(1, was + (held ? dt / s.hold : was >= 1 || alone ? 0 : -dt / (s.hold * 2)))); if (z.progress >= 1) full++;
    if (was < 1 && z.progress >= 1) w.emit({ type: 'fx', fx: 'seal_complete', x: z.x, z: z.z, r: RADIUS, element: 'arcane' }); if (order?.kind === 'hold' && order.points[i]) order.points[i]!.done = alone && z.progress >= 1; // jeden Tick neu: Steht der Partner wieder auf, gilt erneut die Zwei-Personen-Regel
  });
  if (full < s.ids.length || !s.ids.length || !(alone || manned === s.ids.length)) return 'open'; removeSeals(w, a); return 'done';
}
export function removeSeals(w: World, a: Actor) { const s = a.mem.seals as SealState | undefined; if (!s) return; w.state.zones = w.state.zones.filter((z) => !s.ids.includes(z.id)); a.mem.seals = undefined; clearOrder(w); }
