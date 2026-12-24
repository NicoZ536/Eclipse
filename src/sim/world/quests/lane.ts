/**
 * Der Hauptweg eines Auftrags als Linie: vom Start über alle Zielräume zum Ende. Wagen, Schützlinge und Befreite gehen darauf voraus, niemand läuft zurück.
 * Entsteht in den ersten Takten aus dem Wegenetz, je Takt ein Stück: Auf jedem Gerät und nach einem Umzug kommt aus derselben Karte dieselbe Linie.
 */
import { clamp, dist } from '../../../core/math';
import { navOf } from '../../ai/nav';
import type { World } from '../../World';
import { endRoom, markRooms } from './index';

export interface Pt { x: number; z: number }
export interface Lane { pts: Pt[]; /** Strecke bis zu jedem Punkt, m */ far: number[]; /** Strecke bis zum Start, zu jedem Zielraum und zum Ende */ stops: number[]; length: number }
interface Draft { stops: Pt[]; legs: Pt[][] }

/** Platz, den ein Wagen samt Zugtier braucht; geht es nirgends so breit, genügt weniger */ const WIDTHS = [1.3, 0.8, 0.45];
const STEP = 1;

/** `null`, solange die Linie noch entsteht */
export function laneOf(w: World): Lane | null {
  const m = w.mem as { lane?: Lane; laneDraft?: Draft }; if (m.lane) return m.lane;
  if (!m.laneDraft) {
    const marks = markRooms(w), end = endRoom(w), rooms = marks.at(-1) === end ? marks : [...marks, end];
    m.laneDraft = { stops: [w.map.spawn, ...rooms].map((r) => w.freeSpot(r.x, r.z, WIDTHS[0]!)), legs: [] };
  }
  const { stops, legs } = m.laneDraft; if (legs.length < stops.length - 1) { legs.push(legOf(w, stops[legs.length]!, stops[legs.length + 1]!)); return null; }
  const pts: Pt[] = [stops[0]!], marks = [0]; for (const l of legs) { pts.push(...l.slice(1)); marks.push(pts.length - 1); }
  const far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1]! + dist(pts[i]!.x, pts[i]!.z, pts[i - 1]!.x, pts[i - 1]!.z));
  m.laneDraft = undefined; return (m.lane = { pts, far, stops: marks.map((i) => far[i]!), length: far.at(-1)! });
}
function legOf(w: World, a: Pt, b: Pt): Pt[] {
  const nav = navOf(w); for (const r of WIDTHS) { const l = nav.trace(a.x, a.z, b.x, b.z, r); if (l) return smooth(l, (x, z) => nav.fits(x, z, r)); } return even([a, b]);
}
/** Punkte in gleichem Abstand */
function even(l: Pt[]): Pt[] {
  const out = [l[0]!]; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.max(1, Math.round(dist(a.x, a.z, b.x, b.z) / STEP)); for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }); } return out;
}
/** Rundet die Ecken des Wegenetzes, soweit der Platz reicht: Ein Wagen biegt in Bögen ab. */
function smooth(l: Pt[], fits: (x: number, z: number) => boolean): Pt[] {
  let p = even(l); for (let k = 0; k < 10; k++) p = p.map((q, i) => { const a = p[i - 1], b = p[i + 1]; if (!a || !b) return q; const x = (a.x + 2 * q.x + b.x) / 4, z = (a.z + 2 * q.z + b.z) / 4; return fits(x, z) ? { x, z } : q; }); return p;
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
