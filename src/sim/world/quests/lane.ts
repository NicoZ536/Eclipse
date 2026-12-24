/**
 * Der Hauptweg eines Auftrags als Linie: vom Start über alle Zielräume zum Ende. Wagen, Schützlinge und Befreite gehen darauf voraus, niemand läuft zurück.
 * Entsteht in den ersten Takten aus dem Wegenetz, je Takt ein Stück: Auf jedem Gerät und nach einem Umzug kommt aus derselben Karte dieselbe Linie.
 */
import { clamp, dist } from '../../../core/math';
import { navOf } from '../../ai/nav';
import { resolveAt } from '../../movement';
import type { World } from '../../World';
import { endRoom, markRooms } from './index';

export interface Pt { x: number; z: number }
export interface Lane { pts: Pt[]; /** Strecke bis zu jedem Punkt, m */ far: number[]; /** Strecke bis zum Start, zu jedem Zielraum und zum Ende */ stops: number[]; length: number }
interface Draft { stops: Pt[]; legs: Pt[][] }

/** Freier Halbmesser, den ein Wagen samt Zugtier braucht, m */ const ROOM = 1.15;
/** Was ein Schritt kostet, je nach freiem Halbmesser: Der Weg bleibt in der Mitte breiter Gassen und zwängt sich nur durch, wo es nicht anders geht. */
const TOLL: [number, number][] = [[1.6, 1], [1.3, 1.25], [0.95, 3], [0.7, 8], [0.45, 20]];
const STEP = 1;

/** `null`, solange die Linie noch entsteht */
export function laneOf(w: World): Lane | null {
  const m = w.mem as { lane?: Lane; laneDraft?: Draft }; if (m.lane) return m.lane;
  if (!m.laneDraft) {
    const marks = markRooms(w), end = endRoom(w), rooms = marks.at(-1) === end ? marks : [...marks, end];
    m.laneDraft = { stops: [w.map.spawn, ...rooms].map((r) => w.freeSpot(r.x, r.z, ROOM)), legs: [] };
  }
  const { stops, legs } = m.laneDraft; if (legs.length < stops.length - 1) { legs.push(legOf(w, stops[legs.length]!, stops[legs.length + 1]!)); return null; }
  const pts: Pt[] = [stops[0]!], marks = [0]; for (const l of legs) { pts.push(...l.slice(1)); marks.push(pts.length - 1); }
  const far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1]! + dist(pts[i]!.x, pts[i]!.z, pts[i - 1]!.x, pts[i - 1]!.z));
  m.laneDraft = undefined; return (m.lane = { pts, far, stops: marks.map((i) => far[i]!), length: far.at(-1)! });
}
/** Kürzester Weg über das Raster nach Schrittkosten */
function legOf(w: World, a: Pt, b: Pt): Pt[] {
  const nav = navOf(w), { w: W, h: H } = w.map, cell = (p: Pt) => Math.floor(p.z) * W + Math.floor(p.x), from = cell(a), to = cell(b), cost = new Float64Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1), heap: [number, number][] = [[0, from]]; cost[from] = 0;
  const toll = (i: number) => { if (i === to) return 1; const c = nav.clearance((i % W) + 0.5, Math.floor(i / W) + 0.5); for (const [room, k] of TOLL) if (c >= room) return k; return Infinity; };
  while (heap.length) {
    const [c, i] = pop(heap); if (i === to) break; if (c > cost[i]!) continue; const x = i % W, z = Math.floor(i / W);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, nz = z + dz; if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = nz * W + nx, slant = dx && dz, t = Math.max(toll(n), slant ? toll(z * W + nx) : 0, slant ? toll(nz * W + x) : 0), v = c + t * (slant ? Math.SQRT2 : 1); if (v < cost[n]!) { cost[n] = v; prev[n] = i; push(heap, [v, n]); } }
  }
  if (cost[to] === Infinity) return even([a, b]); const out: Pt[] = [b]; for (let i = prev[to]!; i >= 0 && i !== from; i = prev[i]!) out.push({ x: (i % W) + 0.5, z: Math.floor(i / W) + 0.5 }); return smooth(w, [...out, a].reverse());
}
/** Halde nach Kosten, bei Gleichstand nach Feld: überall dieselbe Reihenfolge */
const less = (a: [number, number], b: [number, number]) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
function push(h: [number, number][], v: [number, number]) { let i = h.push(v) - 1; for (; i > 0;) { const p = (i - 1) >> 1; if (!less(v, h[p]!)) break; h[i] = h[p]!; i = p; } h[i] = v; }
function pop(h: [number, number][]): [number, number] { const top = h[0]!, v = h.pop()!; if (!h.length) return top; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && less(h[c + 1]!, h[c]!)) c++; if (!less(h[c]!, v)) break; h[i] = h[c]!; i = c; } h[i] = v; return top; }
/** Punkte in gleichem Abstand */
function even(l: Pt[]): Pt[] {
  const out = [l[0]!]; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.max(1, Math.round(dist(a.x, a.z, b.x, b.z) / STEP)); for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }); } return out;
}
/** Rundet die Stufen des Rasters und rückt dabei von Mauern und Requisiten ab, zuletzt nur noch so weit, wie der Wagen wirklich braucht. */
function smooth(w: World, l: Pt[]): Pt[] {
  let p = even(l); for (let k = 0; k < 24; k++) { const room = k < 14 ? ROOM : k < 20 ? 0.95 : 0.8; p = p.map((q, i) => { const a = p[i - 1], b = p[i + 1]; if (!a || !b) return q; const c = resolveAt(w.map, w.state.gates, (a.x + 2 * q.x + b.x) / 4, (a.z + 2 * q.z + b.z) / 4, room); return { x: c.x, z: c.z }; }); } return even(p);
}
/** Punkt nach `s` Metern */
export function along(l: Lane, s: number): Pt {
  s = clamp(s, 0, l.length); let lo = 0, hi = l.far.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (l.far[m]! <= s) lo = m; else hi = m; }
  const a = l.pts[lo]!, b = l.pts[hi]!, d = l.far[hi]! - l.far[lo]!, t = d > 0 ? (s - l.far[lo]!) / d : 0; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
/** Strecke, nach der die Linie diesem Ort am nächsten ist; mit `from` und `to` nur auf diesem Stück */
export function nearestOn(l: Lane, at: Pt, from = 0, to = l.length): number {
  let best = from, bd = Infinity; for (let i = 0; i < l.pts.length; i++) { const s = l.far[i]!; if (s < from || s > to) continue; const d = dist(l.pts[i]!.x, l.pts[i]!.z, at.x, at.z); if (d < bd - 1e-6) { bd = d; best = s; } } return best;
}
/** Wie weit der vorderste Held ist, auf dem Stück um `s` herum gemessen: Führt der Weg nah an sich selbst vorbei, zählt nicht das falsche Ende. */
export function leadOf(w: World, l: Lane, s: number, behind = 40, ahead = 60): number {
  let best = 0; for (const p of w.players) if (w.isAlive(p) && !p.mem.absent) best = Math.max(best, nearestOn(l, p, Math.max(0, s - behind), Math.min(l.length, s + ahead))); return best;
}
