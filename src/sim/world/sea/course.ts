/** Kurs übers Wasser: Entfernungsfeld vom Ziel aus, einmal je Anleger und Wasserstand. Der Wegweiser zeigt damit um Inseln, Bänke und Felsen herum. */
import type { LevelMap } from '../../../contracts/sim';
import { SOLID } from '../../../contracts/ids';
import { hypot } from '../../../core/math';
import { float, waterOf } from './boat';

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
/** Kommt das Boot auf gerader Linie dorthin, ohne irgendwo anzustoßen? Am Start zählt es nicht: Dort darf es schon am Ufer liegen. */
function clear(map: LevelMap, flood: boolean, from: { x: number; z: number }, x: number, z: number): boolean {
  const d = hypot(x - from.x, z - from.z), steps = Math.ceil(d); for (let k = 2; k < steps; k++) if (float(map, flood, from.x + ((x - from.x) * k) / steps, from.z + ((z - from.z) * k) / steps).hit) return false; return true;
}
/** Befahrbare Zelle unter dem Boot. Dicht am Ufer ist die eigene gesperrt: Dann gilt die nächste, zu der das Boot frei hinüberkommt. -1 = keine */
function cellOf(map: LevelMap, flood: boolean, from: { x: number; z: number }, { w, far }: Course): number {
  const at = Math.floor(from.z / CELL) * w + Math.floor(from.x / CELL); if ((far[at] ?? -1) >= 0) return at; let best = -1, bd = Infinity;
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const i = at + dz * w + dx; if ((far[i] ?? -1) < 0) continue; const x = ((i % w) + 0.5) * CELL, z = (Math.floor(i / w) + 0.5) * CELL, d = hypot(x - from.x, z - from.z) + (clear(map, flood, from, x, z) ? 0 : 50); if (d < bd) { bd = d; best = i; } }
  return best;
}
/** Nächster Punkt auf dem Weg zum Liegeplatz `n`, immer ohne Land dazwischen; das Ziel selbst, wenn es nah ist oder kein Weg gefunden wird. */
export function courseTo(map: LevelMap, flood: boolean, from: { x: number; z: number }, n: Goal): { x: number; z: number } {
  const p = goalOf(map, n), to = { x: p.x, z: p.z }, course = field(map, flood, n), { w, far } = course, start = cellOf(map, flood, from, course); if (start < 0) return to; let at = start, seen = start;
  for (let gone = 0; gone < AHEAD; gone += CELL) {
    let next = at; for (const o of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) if ((far[at + o] ?? -1) >= 0 && far[at + o]! < far[next]!) next = at + o; if (next === at) break; at = next;
    if (gone < CELL * 2 || clear(map, flood, from, ((at % w) + 0.5) * CELL, (Math.floor(at / w) + 0.5) * CELL)) seen = at; else break; // Der Pfeil zeigt geradeaus: Hinter einer Landspitze führte er sonst ans Ufer
  }
  return far[seen]! < 3 ? to : { x: ((seen % w) + 0.5) * CELL, z: (Math.floor(seen / w) + 0.5) * CELL };
}
/** Länge des Kurses in m; Infinity, wenn keiner hinführt */
export function courseLength(map: LevelMap, flood: boolean, from: { x: number; z: number }, n: Goal): number { const c = field(map, flood, n), i = cellOf(map, flood, from, c); return i < 0 ? Infinity : c.far[i]! * CELL; }
