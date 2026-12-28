/**
 * Blattspitzen auf Kronen (`fringe`): Vereinfacht verliert Laub aus dem Generator seinen gezackten Rand und liest sich in der Spielansicht wie Fels.
 * Auf den Flanken der Laubmassen sitzen darum einzelne hängende Spitzen, ein Dreieck je Spitze, wie im Bauplan der Bäume (`leafCap`).
 */
import type { Vec3 } from './angaben';
import type { Mesh } from './netz';
import type { Stage } from './vereinfachen';

export interface Fringe { /** Länge einer Spitze (m) */ size: number; /** höchstens so viele Spitzen */ count: number; /** Abstand als Vielfaches der Länge, Standard 0,8 */ gap?: number }
/** Neigung der Flächen (Anteil nach oben), auf denen Spitzen sitzen: Scheitel und Unterseite bleiben ruhig */
const LOW = -0.6, HIGH = 0.85;

/** Länger wird keine Spitze (m), gleich wie groß der Baum ist: Größere lesen sich als Splitter, nicht als Blätter */
const LONGEST = 0.36;
/** Hängt die Spitzen an alle drei Stufen; `leafy` nennt die Farben, die Laub sind. */
export function addFringe(mesh: Mesh, stages: [Stage, Stage, Stage], leafy: (label: number) => boolean, wish: Fringe): { mesh: Mesh; stages: [Stage, Stage, Stage] } {
  const f = { ...wish, size: Math.min(LONGEST, wish.size) }, [near] = stages, P = Array.from(mesh.P), corner = (t: number, c: number): Vec3 => { const v = near.T[t * 3 + c]!; return [mesh.P[v * 3]!, mesh.P[v * 3 + 1]!, mesh.P[v * 3 + 2]!]; };
  let seed = 7; const next = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const spots: { p: Vec3; n: Vec3; label: number; rank: number }[] = [];
  for (let t = 0; t < near.label.length; t++) {
    if (!leafy(near.label[t]!)) continue;
    const [a, b, c] = [corner(t, 0), corner(t, 1), corner(t, 2)], u = b.map((x, k) => x - a[k]!) as Vec3, w = c.map((x, k) => x - a[k]!) as Vec3, n: Vec3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    if (l < 1e-6 || n[1] / l < LOW || n[1] / l > HIGH) continue;
    for (let i = Math.max(1, Math.round((l / 2 / f.size ** 2) * 6)); i > 0; i--) { let x = next(), y = next(); if (x + y > 1) { x = 1 - x; y = 1 - y; } spots.push({ p: a.map((q, k) => q + u[k]! * x + w[k]! * y) as Vec3, n: n.map((q) => q / l) as Vec3, label: near.label[t]!, rank: next() + Math.abs(n[1] / l + 0.1) * 0.8 }); }
  }
  spots.sort((a, b) => a.rank - b.rank); // zuerst der Saum, dann die Flanken
  const gap = f.size * (f.gap ?? 0.8), taken: Vec3[] = [], T: number[] = [], labels: number[] = [];
  for (const { p, n, label } of spots) {
    if (taken.length >= f.count) break; if (taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < gap)) continue; taken.push(p);
    // hangabwärts und etwas vom Laub weg; der Fuß steckt knapp in der Masse
    const fall = [n[1] * n[0], n[1] * n[1] - 1, n[1] * n[2]] as Vec3, l = Math.hypot(...fall) || 1, d = fall.map((x) => x / l) as Vec3, side: Vec3 = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]];
    const lift = n[1] > 0.45 ? 0.2 : 0.62 /* auf der Kuppe anliegend wie Schindeln, am Saum abstehend */, long = f.size * (0.75 + next() * 0.5), wide = f.size * 0.36, skew = (next() - 0.5) * 0.5, at = P.length / 3, put = (along: number, across: number, out: number) => P.push(...p.map((x, k) => x + d[k]! * along + side[k]! * across + n[k]! * out));
    put(-long * 0.25, -wide, -0.02); put(-long * 0.25, wide, -0.02); put(long * 0.72, skew * wide, long * lift);
    const [A, B, C] = [0, 1, 2].map((i) => [0, 1, 2].map((k) => P[(at + i) * 3 + k]!)) as [Vec3, Vec3, Vec3], e = B.map((x, k) => x - A[k]!), g = C.map((x, k) => x - A[k]!), m = [e[1]! * g[2]! - e[2]! * g[1]!, e[2]! * g[0]! - e[0]! * g[2]!, e[0]! * g[1]! - e[1]! * g[0]!];
    if (m[0]! * n[0] + m[1]! * n[1] + m[2]! * n[2] >= 0) T.push(at, at + 1, at + 2); else T.push(at, at + 2, at + 1); labels.push(label);
  }
  const grown = (s: Stage): Stage => ({ ...s, T: Uint32Array.from([...s.T, ...T]), label: Uint16Array.from([...s.label, ...labels]) });
  return { mesh: { ...mesh, P: Float64Array.from(P) }, stages: [grown(stages[0]), grown(stages[1]), grown(stages[2])] };
}
