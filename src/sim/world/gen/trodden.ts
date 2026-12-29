/**
 * Fußspuren entstehen vor den letzten Handgriffen am Kartenbau und kürzen zwischen ihren Stützpunkten gerade ab. Hier werden sie auf der fertigen Karte nachgezogen:
 * Wo ein Tritt in Zelt, Baum, Kiste oder über eine Kante fiele, führt die Spur außen herum. Alles andere bleibt Punkt für Punkt gleich, gewürfelt wird nicht.
 */
import type { LevelMap } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { loose } from './mingle';
import { SIZE, propSpot, thingSpot, type Spot } from './outline';
import { exact } from '../../../core/exact';
import { RES, walkMask } from './walk';

interface Pt { x: number; z: number }
/** Ein Tritt samt seinem Abstand von der Mitte der Spur */ const FOOT = 0.35, /** So weit sucht der Umweg um das Stück herum (Felder) */ ROOM = 14, /** und so lang ist ein Stück davon höchstens (Meter) */ STEP = 1.5, /** So lange Schleifen (Meter) werden abgekürzt */ LOOP = 24;
/** Darüber geht man hinweg */ const FLAT = /^(rail_track|plinth|fur_rug|straw_mat|jetty|hammer_pad|chain_link|bridge_rail)$/;

export function trodden(m: LevelMap): LevelMap {
  const trails = m.interactables.filter((i) => i.kind === 'beat' && i.data.trail && Array.isArray(i.data.pts)); if (!trails.length) return m;
  const W = m.w * RES, mask = walkMask(m, FOOT), at = (x: number, z: number) => Math.floor(z * RES) * W + Math.floor(x * RES);
  for (const p of m.props) if (!p.hidden && !loose(p.kind) && !FLAT.test(p.kind)) cover(mask, W, propSpot(p));
  for (const i of m.interactables) if (i.kind === 'breakable' || i.kind === 'resource' || i.kind === 'lore' || i.kind === 'chest' || i.kind === 'quest') cover(mask, W, thingSpot(i));
  const clear = (a: Pt, b: Pt) => { const n = Math.max(1, Math.ceil(hypot(b.x - a.x, b.z - a.z) * 4)); for (let k = 0; k <= n; k++) if (mask[at(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)]) return false; return true; };
  const round = (q: Pt): Pt => ({ x: Math.round(q.x * 100) / 100, z: Math.round(q.z * 100) / 100 });
  /** Nächste freie Stelle; dieselbe Stelle rückt in jedem Teilstück gleich, die Spur bleibt lückenlos */
  const free = (q: Pt): Pt | null => { if (!mask[at(q.x, q.z)]) return q; let best: Pt | null = null, far = 1e9; const X = Math.floor(q.x * RES), Z = Math.floor(q.z * RES); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const p = { x: (X + i + 0.5) / RES, z: (Z + j + 0.5) / RES }, d = hypot(p.x - q.x, p.z - q.z); if (d < far && !mask[(Z + j) * W + X + i]) { far = d; best = p; } } return best; };
  const next = new Map<LevelMap['interactables'][number], number[]>();
  for (const t of trails) {
    const raw = t.data.pts as number[], pts: Pt[] = []; for (let k = 0; k + 1 < raw.length; k += 2) pts.push({ x: raw[k]!, z: raw[k + 1]! }); if (pts.every((q, k) => !k || clear(pts[k - 1]!, q))) continue;
    const out: Pt[] = []; for (const q of pts.map((p) => free(p) ?? p)) { const a = out[out.length - 1]; if (a && !clear(a, q)) out.push(...detour(mask, W, a, q, clear)); out.push(q); }
    // Ein Stützpunkt hinter dem Hindernis zöge die Spur einmal ganz herum: Geht es zwischen zwei Stellen deutlich kürzer, nimmt sie den kurzen Weg
    for (let i = 0; i < out.length - 2; i++) { let j = i, way = 0; while (j + 1 < out.length && way < LOOP) { way += span(out[j]!, out[j + 1]!); j++; } for (; j > i + 1; way -= span(out[j - 1]!, out[j]!), j--) { const a = out[i]!, b = out[j]!; if (way < 4 || way < span(a, b) * 1.4) continue; const mid = clear(a, b) ? straight(a, b) : detour(mask, W, a, b, clear), short = [a, ...mid, b].reduce((n, q, k, l) => (k ? n + span(l[k - 1]!, q) : 0), 0); if ((mid.length || span(a, b) < STEP * 2) && way > short * 1.4) { out.splice(i + 1, j - i - 1, ...mid); break; } } }
    next.set(t, out.map(round).flatMap((q) => [q.x, q.z]));
  }
  return next.size ? { ...m, interactables: m.interactables.map((i) => { const pts = next.get(i); return pts ? { ...i, data: { ...i.data, pts } } : i; }) } : m;
}
const span = (a: Pt, b: Pt) => hypot(b.x - a.x, b.z - a.z);
/** Zwischenpunkte einer geraden Strecke */
const straight = (a: Pt, b: Pt): Pt[] => { const n = Math.ceil(span(a, b) / 2.5); return Array.from({ length: Math.max(0, n - 1) }, (_, k) => ({ x: a.x + ((b.x - a.x) * (k + 1)) / n, z: a.z + ((b.z - a.z) * (k + 1)) / n })); };
/** Trägt den Fuß eines Modells samt Trittbreite ins Raster ein */
function cover(mask: Uint8Array, W: number, s: Spot | null) {
  if (!s) return; const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape, half = 0.25 / RES;
  for (let i = 0; i < S.bits.length; i++) if (S.bits[i]! & 7) { const x = s.x + S.xs[i]! * c + S.zs[i]! * n, z = s.z + S.zs[i]! * c - S.xs[i]! * n; for (const [a, b] of [[SIZE + half, 0], [-SIZE - half, 0], [0, SIZE + half], [0, -SIZE - half]] as const) { const k = Math.floor((z + b) * RES) * W + Math.floor((x + a) * RES); if (k >= 0 && k < mask.length) mask[k] = 1; } }
}
/** Kürzester Umweg im Fenster um beide Punkte, in kurzen geraden Stücken; ohne Durchkommen bleibt die Spur gerade */
function detour(mask: Uint8Array, W: number, a: Pt, b: Pt, clear: (a: Pt, b: Pt) => boolean): Pt[] {
  const cell = (q: Pt) => [Math.floor(q.x * RES), Math.floor(q.z * RES)] as const, [ax, az] = cell(a), [bx, bz] = cell(b), x0 = Math.min(ax, bx) - ROOM, z0 = Math.min(az, bz) - ROOM, w = Math.abs(ax - bx) + ROOM * 2 + 1, h = Math.abs(az - bz) + ROOM * 2 + 1;
  const prev = new Int32Array(w * h).fill(-1), from = (az - z0) * w + ax - x0, to = (bz - z0) * w + bx - x0, queue = [from], open = (i: number) => !mask[(Math.floor(i / w) + z0) * W + (i % w) + x0]; prev[from] = from;
  for (let k = 0; k < queue.length && prev[to]! < 0; k++) { const i = queue[k]!, x = i % w, z = Math.floor(i / w), turn = (x + z) % 2; for (const [dx, dz] of turn ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = x + dx!, Z = z + dz!, j = Z * w + X; if (X < 0 || Z < 0 || X >= w || Z >= h || prev[j]! >= 0 || (!open(j) && j !== to)) continue; prev[j] = i; queue.push(j); } }
  if (prev[to]! < 0) return []; const way: Pt[] = []; for (let i = to; i !== from; i = prev[i]!) way.unshift({ x: ((i % w) + x0 + 0.5) / RES, z: (Math.floor(i / w) + z0 + 0.5) / RES });
  const out: Pt[] = []; let last = a; for (let k = 0; k < way.length - 1; k++) if (!clear(last, way[k + 1]!) || hypot(way[k + 1]!.x - last.x, way[k + 1]!.z - last.z) > STEP) out.push((last = way[k]!)); return out;
}
