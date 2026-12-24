/** Gemeinsames der vier Bosse im Nebelmeer: Felsen und Rümpfe als Deckung, Bahnen über den ganzen Kampfplatz. */
import { angleTo, dist } from '../../core/math';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { arenaOf } from '../../sim/ai/bosses/core';

export interface Spot { x: number; z: number; r: number }
/** Große Felsen im Kampfplatz, hinter denen eine ganze Gruppe Platz hat, höchstens vier */
export function stones(w: World, a: Actor): Spot[] {
  const c = arenaOf(w, a), near = `${Math.round(c.x)},${Math.round(c.z)}`; if (a.mem.stonesOf === near) return a.mem.stones; a.mem.stonesOf = near;
  const all = w.map.props.filter((p) => p.collide >= 0.6 && dist(p.x, p.z, c.x, c.z) > 3 && dist(p.x, p.z, c.x, c.z) < c.r - 1.6).sort((p, q) => q.collide - p.collide), out: Spot[] = [];
  for (const p of all) if (out.length < 4 && !out.some((o) => dist(o.x, o.z, p.x, p.z) < 4)) out.push({ x: p.x, z: p.z, r: p.collide }); return (a.mem.stones = out);
}
/** Schallschatten: der Platz hinter dem Stein, von der Quelle aus gesehen */
export const lee = (from: { x: number; z: number }, s: Spot, r = 2) => { const d = angleTo(from.x, from.z, s.x, s.z), k = s.r + r * 0.75; return { x: s.x + Math.sin(d) * k, z: s.z + Math.cos(d) * k, r }; };
/** Bahn quer über den Platz durch den Punkt (x, z): Anfang am Rand und Länge */
export function lane(c: { x: number; z: number; r: number }, x: number, z: number, dir: number) { const ux = Math.sin(dir), uz = Math.cos(dir), along = (x - c.x) * ux + (z - c.z) * uz, off = Math.abs((x - c.x) * uz - (z - c.z) * ux), half = Math.sqrt(Math.max(4, c.r * c.r - off * off)); return { x: x - ux * (along + half), z: z - uz * (along + half), l: half * 2 }; }
/** Liegt einer der Punkte auf der Linie von `a` nach `h`? */
export function between(a: { x: number; z: number }, h: { x: number; z: number }, list: { x: number; z: number; r: number }[]): boolean {
  const l = Math.max(0.1, dist(a.x, a.z, h.x, h.z)), ux = (h.x - a.x) / l, uz = (h.z - a.z) / l; return list.some((s) => { const t = (s.x - a.x) * ux + (s.z - a.z) * uz; return t > 0.4 && t < l && Math.abs((s.x - a.x) * uz - (s.z - a.z) * ux) < s.r; });
}
