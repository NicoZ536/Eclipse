/** Rettung aus Taschen: Rückstoß oder Versetzen kann jemanden hinter eng stehende Hindernisse bringen, wo kein Weg hinausführt. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { flood, reached, walkMask } from './gen/validate';

/** vom Start aus erreichbare Halbmeterzellen (Tore offen gedacht); einmal je Karte berechnet */
const maps = new WeakMap<World['map'], Uint8Array>();
function reachable(w: World): Uint8Array { let m = maps.get(w.map); if (!m) maps.set(w.map, (m = flood(walkMask(w.map, 0.45), w.map.w, w.map.spawn.x, w.map.spawn.z))); return m; }
/** Steckt der Akteur an einer Stelle fest, von der kein Weg wegführt? */
export const isTrapped = (w: World, a: { x: number; z: number }) => !reached(reachable(w), w.map.w, a.x, a.z, 0.7);
/** Nächste erreichbare Stelle */
function wayOut(w: World, a: Actor): { x: number; z: number } | null {
  const seen = reachable(w), W = w.map.w * 2; let best: { x: number; z: number } | null = null, bd = Infinity;
  for (let j = Math.floor((a.z - 8) * 2); j <= (a.z + 8) * 2; j++) for (let i = Math.floor((a.x - 8) * 2); i <= (a.x + 8) * 2; i++) { if (i < 0 || i >= W || !seen[j * W + i]) continue; const x = (i + 0.5) / 2, z = (j + 0.5) / 2, d = Math.hypot(x - a.x, z - a.z); if (d < bd) { bd = d; best = { x, z }; } }
  return best;
}
const EVERY = 0.5, PATIENCE = 1.5;
export function updateRescue(w: World, dt: number) {
  if ((w.mem.rescueT = (w.mem.rescueT ?? 0) - dt) > 0) return; w.mem.rescueT = EVERY;
  for (const a of w.state.actors) {
    if (a.dead || a.boss || a.kind === 'summon' || a.action?.id === 'dodge') continue; if (!isTrapped(w, a)) { a.mem.trapT = 0; continue; }
    if ((a.mem.trapT = (a.mem.trapT ?? 0) + EVERY) < PATIENCE) continue; const p = wayOut(w, a); if (!p) continue; const q = w.freeSpot(p.x, p.z, a.radius), to = isTrapped(w, q) ? p : q;
    a.x = a.px = to.x; a.z = a.pz = to.z; a.vx = a.vz = a.kx = a.kz = 0; a.mem.trapT = 0; w.emit({ type: 'fx', fx: 'blink', x: to.x, z: to.z, r: 1, element: 'arcane' });
  }
}
