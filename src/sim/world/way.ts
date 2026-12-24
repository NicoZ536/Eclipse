/** Wegweiser von Raum zu Raum. Eigene Datei, damit der Kartenhelfer (app/charts.worker) nicht die ganze Regie samt allen Gesprächen mitlädt. */
import type { MapRoom } from '../../contracts/sim';
import { hypot } from '../../core/math';
import type { World } from '../World';
import { roomById } from './encounters';

/** Nächster Raum auf dem kürzesten Weg von `from` zu einem der Ziele. */
export function nextRoom(w: World, from: number, targets: number[]): MapRoom | null {
  const rooms = w.map.rooms, prev = new Map<number, number>(), d = new Map<number, number>([[from, 0]]), open = new Set([from]);
  while (open.size) {
    let cur = -1, best = Infinity; for (const o of open) if (d.get(o)! < best) { best = d.get(o)!; cur = o; } open.delete(cur); const a = roomById(w, cur)!;
    if (targets.includes(cur)) { while (prev.has(cur) && prev.get(cur) !== from) cur = prev.get(cur)!; return roomById(w, cur)!; }
    for (const n of a.links) { const b = rooms.find((r) => r.id === n)!; if (b.type === 'secret') continue; const v = best + hypot(a.x - b.x, a.z - b.z) + (b.type === 'boss' && !targets.includes(n) ? 500 : 0); if (v < (d.get(n) ?? Infinity)) { d.set(n, v); prev.set(n, cur); open.add(n); } }
  }
  return null;
}
