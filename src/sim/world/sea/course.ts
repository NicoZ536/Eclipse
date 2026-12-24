/** Kurs übers Wasser: Entfernungsfeld vom Ziel aus, einmal je Anleger und Wasserstand. Der Wegweiser zeigt damit um Inseln, Bänke und Felsen herum. */
import type { LevelMap } from '../../../contracts/sim';
import { SOLID } from '../../../contracts/ids';
import { hypot } from '../../../core/math';
import { waterOf } from './boat';

/** Kante einer Zelle in m */ const CELL = 2, /** Wasser, das der Rumpf ringsum braucht */ ROOM = 3, /** so weit voraus liegt der Wegpunkt */ AHEAD = 22;
interface Course { w: number; h: number; far: Int32Array }
const courses = new WeakMap<LevelMap, Map<string, Course>>();

/** Zellen, in denen das Boot Platz hat; am Ziel selbst genügt der Liegeplatz. */
function chart(map: LevelMap, flood: boolean): Uint8Array {
  const v = waterOf(map), w = Math.floor(map.w / CELL), h = Math.floor(map.h / CELL), open = new Uint8Array(w * h).fill(1), wide = Math.ceil(ROOM / CELL), shut = (x: number, z: number, r: number) => { for (let j = Math.max(0, Math.floor((z - r) / CELL)); j <= Math.min(h - 1, Math.floor((z + r) / CELL)); j++) for (let i = Math.max(0, Math.floor((x - r) / CELL)); i <= Math.min(w - 1, Math.floor((x + r) / CELL)); i++) if (hypot((i + 0.5) * CELL - x, (j + 0.5) * CELL - z) < r) open[j * w + i] = 0; };
  for (let z = 0; z < map.h; z++) for (let x = 0; x < map.w; x++) { const c = v.cell[z * map.w + x]; if (c === 1 || (c === 2 && flood)) continue; shut(x + 0.5, z + 0.5, ROOM); } for (const b of v.rocks) shut(b.x, b.z, b.r + ROOM);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (i < wide || j < wide || i >= w - wide || j >= h - wide) open[j * w + i] = 0; return open;
}
/** Ziel eines Kurses: ein Anleger oder eine Stelle auf dem Wasser */ export type Goal = number | { x: number; z: number };
const goalOf = (map: LevelMap, n: Goal) => { if (typeof n !== 'number') return n; const l = map.sea!.landings[n]!; return { x: l.bx, z: l.bz }; };
function field(map: LevelMap, flood: boolean, n: Goal): Course {
  let all = courses.get(map); if (!all) courses.set(map, (all = new Map())); const to = goalOf(map, n), key = `${typeof n === 'number' ? n : `${Math.floor(to.x / CELL)},${Math.floor(to.z / CELL)}`}${flood}`; let c = all.get(key); if (c) return c;
  const w = Math.floor(map.w / CELL), h = Math.floor(map.h / CELL), open = chart(map, flood), far = new Int32Array(w * h).fill(-1), at = (x: number, z: number) => Math.floor(z / CELL) * w + Math.floor(x / CELL), q: number[] = [];
  for (const p of [...map.sea!.landings, ...(typeof n === 'number' ? [] : [{ bx: to.x, bz: to.z }])]) for (let dz = -6; dz <= 6; dz += CELL) for (let dx = -6; dx <= 6; dx += CELL) { const i = at(p.bx + dx, p.bz + dz), mx = (i % w) * CELL + CELL / 2, mz = Math.floor(i / w) * CELL + CELL / 2; if (map.fill[Math.floor(mz) * map.w + Math.floor(mx)] === SOLID.water) open[i] = 1; } // am Anleger ist es enger
  const s = at(to.x, to.z); far[s] = 0; q.push(s); for (let k = 0; k < q.length; k++) for (const o of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) { const i = q[k]! + o; if (i >= 0 && i < far.length && open[i] && far[i] === -1) { far[i] = far[q[k]!]! + 1; q.push(i); } }
  all.set(key, (c = { w, h, far })); return c;
}
/** Nächster Punkt auf dem Weg zum Liegeplatz `n`; das Ziel selbst, wenn es nah ist oder kein Weg gefunden wird. */
export function courseTo(map: LevelMap, flood: boolean, from: { x: number; z: number }, n: Goal): { x: number; z: number } {
  const p = goalOf(map, n), to = { x: p.x, z: p.z }, { w, far } = field(map, flood, n); let at = Math.floor(from.z / CELL) * w + Math.floor(from.x / CELL);
  if (far[at] === undefined) return to; if (far[at]! < 0) { let best = -1, bd = 99; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const i = at + dz * w + dx; if ((far[i] ?? -1) >= 0 && hypot(dx, dz) < bd) { bd = hypot(dx, dz); best = i; } } if (best < 0) return to; at = best; }
  for (let gone = 0; gone < AHEAD; gone += CELL) { let next = at; for (const o of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) if ((far[at + o] ?? -1) >= 0 && far[at + o]! < far[next]!) next = at + o; if (next === at) return to; at = next; }
  return far[at]! < 3 ? to : { x: ((at % w) + 0.5) * CELL, z: (Math.floor(at / w) + 0.5) * CELL };
}
/** Länge des Kurses in m; Infinity, wenn keiner hinführt */
export function courseLength(map: LevelMap, flood: boolean, from: { x: number; z: number }, n: Goal): number { const { w, far } = field(map, flood, n), v = far[Math.floor(from.z / CELL) * w + Math.floor(from.x / CELL)] ?? -1; return v < 0 ? Infinity : v * CELL; }
