/**
 * Stoff über Beinen: Die GLB gibt Schürze, Futter und dem Bein darunter oft verschiedene Hautgewichte, beim Laufen sticht dann das Knie durch.
 * Hier übernimmt jede Lage zwischen Hüfte und Saum die Gewichte der Lage unter ihr, das Futter die seines Stoffs.
 */
import { pointNormals, type Mesh } from './netz';

/** so weit (m) darf der Stoff vom Bein abstehen, so dick ist er höchstens */
const REACH = 0.12, THICK = 0.03, ROUNDS = 14, HIDE = 0.02;
/** Punkt, Gewicht, liegt er wirklich darunter (nicht nur in derselben Falte) */
type Hit = [number, number, boolean?];
export interface Range { /** Saum und Hüfthöhe (m) */ low: number; high: number }

/** `W` = Punkte × `m` Knochen, `core` = so viele Knochen gehören zum Körper; was an Tuchknochen hängt, bleibt dort. Liefert je Punkt, wohin verdeckte Lagen ausweichen (m). */
export function followBelow(mesh: Mesh, W: Float64Array, m: number, core: number, { low, high }: Range): Float64Array {
  const { P, T } = mesh, N = pointNormals(mesh), n = P.length / 3, inside = (v: number) => P[v * 3 + 1]! > low && P[v * 3 + 1]! < high;
  const cell = (x: number) => Math.floor(x / REACH), key = (x: number, y: number, z: number) => `${x},${y},${z}`, grid = new Map<string, number[]>();
  for (let v = 0; v < n; v++) if (P[v * 3 + 1]! > low - REACH && P[v * 3 + 1]! < high + REACH) { const k = key(cell(P[v * 3]!), cell(P[v * 3 + 1]!), cell(P[v * 3 + 2]!)), l = grid.get(k); if (l) l.push(v); else grid.set(k, [v]); }
  /** Punkte hinter `v`, in Blickrichtung gleich (`facing` 1) oder entgegengesetzt (−1), der nächste an der Achse zählt am meisten */
  const behind = (v: number, reach: number, facing: 1 | -1): Hit[] => {
    const o = v * 3, at = [0, 1, 2].map((k) => cell(P[o + k]!)) as [number, number, number], found: Hit[] = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const u of grid.get(key(at[0] + x, at[1] + y, at[2] + z)) ?? []) {
      const q = u * 3, d = [P[q]! - P[o]!, P[q + 1]! - P[o + 1]!, P[q + 2]! - P[o + 2]!] as const, deep = -(d[0] * N[o]! + d[1] * N[o + 1]! + d[2] * N[o + 2]!); if (deep < 0.004 || deep > reach) continue;
      const side = Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - deep * deep)), turn = N[o]! * N[q]! + N[o + 1]! * N[q + 1]! + N[o + 2]! * N[q + 2]!;
      if (side < 0.4 * deep + 0.012 && turn * facing > 0.3) found.push([u, 1 / (0.01 + side), deep > 0.015 && side < 0.15 * deep + 0.006]);
    }
    return found;
  };
  /** Körperanteil von `v` nach dem Vorbild anderer Punkte neu verteilen */
  const take = (from: Float64Array, v: number, list: readonly Hit[]) => {
    let own = 0, sum = 0; const mix = new Float64Array(core);
    for (let b = 0; b < core; b++) own += from[v * m + b]!;
    for (const [u, w] of list) for (let b = 0; b < core; b++) { const x = from[u * m + b]! * w; mix[b]! += x; sum += x; }
    if (own && sum) for (let b = 0; b < core; b++) W[v * m + b] = (mix[b]! * own) / sum;
  };
  const cloth = new Set<number>(), body = new Set<number>();
  let before = W.slice();
  for (let v = 0; v < n; v++) if (inside(v)) { const list = behind(v, REACH, 1); if (list.length) { cloth.add(v); take(before, v, list); for (const [u, , under] of list) if (under) body.add(u); } }
  for (const v of cloth) body.delete(v);
  // Zwischen den Beinen liegt nichts darunter: Dort gleicht sich der Stoff seinen Nachbarn an
  const near = Array.from({ length: n }, () => new Set<number>());
  T.forEach((v, i) => { const f = i - (i % 3); for (let k = 0; k < 3; k++) if (T[f + k] !== v) near[v]!.add(T[f + k]!); });
  const lining = new Map<number, Hit[]>(); for (let v = 0; v < n; v++) if (inside(v) && !cloth.has(v)) { const list = behind(v, THICK, -1).filter(([u]) => cloth.has(u)); if (list.length) lining.set(v, list); }
  const smooth = Array.from({ length: n }, (_, v) => v).filter((v) => inside(v) && (cloth.has(v) || !body.has(v)) && !lining.has(v));
  for (let r = 0; r < ROUNDS; r++) { before = W.slice(); for (const v of smooth) if (near[v]!.size) take(before, v, [[v, 1], ...[...near[v]!].map((u): Hit => [u, 1])]); }
  before = W.slice(); for (const [v, list] of lining) take(before, v, list);
  // Verdecktes rückt vom Stoff weg, damit grobe Dreiecke beim Beugen nicht durchstechen; am Rand klingt das weich aus
  let amount = new Float64Array(n); for (const v of body) if (inside(v)) amount[v] = -HIDE; for (const v of lining.keys()) amount[v] = HIDE;
  for (let r = 0; r < 6; r++) amount = amount.map((x, v) => (cloth.has(v) || !near[v]!.size ? 0 : (x + [...near[v]!].reduce((sum, u) => sum + amount[u]!, 0)) / (1 + near[v]!.size)));
  return N.map((x, i) => x * amount[(i / 3) | 0]!);
}
