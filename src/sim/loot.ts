import type { World } from './World';
import { dist } from '../core/math';
/** Aufsammeln. Beutewürfe (rollDrops) ergänzt das Paket „Fortschritt & Beute“. */
export function updatePickups(w: World, dt: number) {
  const s = w.state; if (!s.pickups.length) return;
  for (const p of s.pickups) {
    p.t += dt; if (p.t < 0.45) continue;
    for (const a of w.players) {
      if (!w.isAlive(a) || (p.ownerId && p.ownerId !== a.id)) continue; const d = dist(a.x, a.z, p.x, p.z);
      if (d < 3.2 && d > 0.7) { const k = Math.min(1, (dt * 9) / d); p.x += (a.x - p.x) * k; p.z += (a.z - p.z) * k; }
      if (d <= 0.9) { const l = w.lootOf(a.id); if (p.kind === 'health') w.heal(null, a, a.stats.maxHp * p.amount); else if (p.kind === 'potion') a.potions++; else if (p.kind === 'item' && p.item) l.items.push(p.item); else if (p.resource) l.resources[p.resource] = (l.resources[p.resource] ?? 0) + p.amount;
        w.emit({ type: 'pickup', playerId: a.id, kind: p.kind, item: p.item, resource: p.resource, amount: p.amount }); p.t = -1e9; break; }
    }
  }
  s.pickups = s.pickups.filter((p) => p.t > -1e6);
}
/** Wird vom Director bei jedem Gegnertod aufgerufen. */
export function rollDrops(w: World, enemyId: string, x: number, z: number, rank: 'normal' | 'elite' | 'boss') {
  const n = rank === 'boss' ? 30 : rank === 'elite' ? 12 : 4;
  for (const p of w.players) w.spawnPickup({ kind: 'resource', resource: 'gold', amount: w.rng.int(n, n * 2), ownerId: p.id, x: x + w.rng.range(-0.6, 0.6), z: z + w.rng.range(-0.6, 0.6) });
}
