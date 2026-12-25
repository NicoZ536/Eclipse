/** Steuermann für Tests: sucht einen Weg übers Wasser und rudert ihn ab. */
import type { Interactable, LevelMap } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { dist } from '../src/core/math';
import { boatOf, float, waterOf } from '../src/sim/world/sea/boat';
import { input } from './helpers';

const STEP = 2;
/** Punkte alle zwei Meter vom Start bis zum Ziel; leer, wenn kein Weg breit genug ist. `clear` = Abstand zu Ufer und Felsen */
export function seaRoute(map: LevelMap, flood: boolean, from: { x: number; z: number }, to: { x: number; z: number }, clear = 3, avoid: { x: number; z: number; r: number }[] = []): { x: number; z: number }[] {
  waterOf(map); const W = Math.floor(map.w / STEP), H = Math.floor(map.h / STEP), at = (p: { x: number; z: number }) => Math.round(p.z / STEP) * W + Math.round(p.x / STEP), s = at(from), g = at(to), prev = new Int32Array(W * H).fill(-1), q = [s]; prev[s] = s;
  const open = (i: number) => { const x = (i % W) * STEP, z = Math.floor(i / W) * STEP, off = Math.min(dist(x, z, to.x, to.z), dist(x, z, from.x, from.z)), end = off < 6; if (off < 3) return !float(map, flood, x, z, 0.6).hit; if (avoid.some((a) => dist(a.x, a.z, x, z) < a.r)) return false; return !float(map, flood, x, z, end ? 1.5 : clear).hit; };
  for (let k = 0; k < q.length; k++) { const i = q[k]!; if (i === g) break; const x = i % W, z = Math.floor(i / W); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nx = x + dx, nz = z + dz, j = nz * W + nx; if (nx < 1 || nz < 1 || nx >= W - 1 || nz >= H - 1 || prev[j] !== -1) continue; if (!open(j)) { prev[j] = -2; continue; } prev[j] = i; q.push(j); } }
  if (prev[g]! < 0) return []; const out: { x: number; z: number }[] = []; for (let i = g; i !== s; i = prev[i]!) out.unshift({ x: (i % W) * STEP, z: Math.floor(i / W) * STEP }); out.push({ x: to.x, z: to.z }); return out;
}
/** Ziel einer Fahrt: Liegeplatz oder eine Stelle auf dem Wasser */ type Goal = number | { x: number; z: number };
const spotOf = (w: World, n: Goal) => { if (typeof n !== 'number') return { bx: n.x, bz: n.z }; return w.map.sea!.landings[n]!; };
interface Helm { key: string; flood: boolean; way: { x: number; z: number }[]; k: number }
/** Ein Ruderschlag zum Ziel, ohne die Welt weiterzudrehen. Den Weg sucht er neu, wenn sich Ziel oder Wasserstand ändern. */
export function steer(w: World, n: Goal, rowers: readonly { id: number }[] = w.players): boolean {
  const b = boatOf(w) as Interactable, l = spotOf(w, n), sea = w.state.run.sea!, key = `${Math.round(l.bx)},${Math.round(l.bz)}`; let m = w.mem.botHelm as Helm | undefined;
  if (!m || m.key !== key || m.flood !== sea.flood) {
    const pools = w.state.zones.filter((z) => z.look === 'whirlpool').map((z) => ({ x: z.x, z: z.z, r: (z.shape as { r: number }).r + 2 })); let way = seaRoute(w.map, false, b, { x: l.bx, z: l.bz }, 3.6, pools); for (const c of [2.8, 2]) if (!way.length) way = seaRoute(w.map, sea.flood, b, { x: l.bx, z: l.bz }, c, pools); m = w.mem.botHelm = { key, flood: sea.flood, way, k: 0 };
  }
  if (dist(b.x, b.z, l.bx, l.bz) < 3.5) { w.mem.botHelm = undefined; for (const h of rowers) input(w, h.id, { mx: 0, mz: 0 }); return true; }
  const back = w.state.zones.find((z) => (z.look === 'sea_back' || z.look === 'cannon_fall') && z.t < z.arm + 0.2 && dist(z.x, z.z, b.x, b.z) < 9); const { way } = m; while (m.k < way.length - 1 && dist(way[m.k]!.x, way[m.k]!.z, b.x, b.z) < 3.2) m.k++; const p = way[Math.min(m.k, way.length - 1)] ?? { x: l.bx, z: l.bz }; let a = Math.atan2(p.x - b.x, p.z - b.z), pull = 1; if (back) { const off = Math.atan2(back.x - b.x, back.z - b.z); const side = Math.atan2(Math.sin(off - a), Math.cos(off - a)); if (Math.abs(side) < 1) { const s = side > 0 ? -1 : 1, t2 = [off + s * 1.3, off - s * 1.3, off + Math.PI].find((q) => !float(w.map, sea.flood, b.x + Math.sin(q) * 5, b.z + Math.cos(q) * 5, 1.6).hit); if (t2 !== undefined) a = t2; else pull = 0; } } const turn = Math.cos(a - b.rot); if (turn < 0.8) pull = turn < 0.3 ? 0.2 : 0.45; if ((b.data.v as number) > 4.5 && dist(l.bx, l.bz, b.x, b.z) < 12) pull = 0;
  if (!back && w.state.run.quest?.kind === 'pilot' && float(w.map, sea.flood, b.x + Math.sin(a) * 3, b.z + Math.cos(a) * 3, 2.4).hit && (b.data.v as number) > 3) pull = 0; // vor Engstellen auslaufen lassen, wie jeder, der schon einmal angestoßen ist
  for (const h of rowers) input(w, h.id, { mx: Math.sin(a) * pull, mz: Math.cos(a) * pull }); return false;
}
/** Rudert bis zum Ziel. Liefert die Sekunden der Fahrt oder -1. */
export function sailTo(w: World, n: Goal, each?: () => void, max = 150): number {
  const b = boatOf(w) as Interactable; w.mem.botHelm = undefined; for (let t = 0; t < max; t += 1 / 60) { if (b.state !== 1) return -1; if (steer(w, n)) return t; w.step(); each?.(); } return -1;
}
