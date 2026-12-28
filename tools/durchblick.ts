/**
 * Sucht Stellen, an denen man durch ein Modell hindurchschaut: Figuren und Ausrüstung zeichnen nur Vorderseiten, eine Fläche ohne Rückseite ist von hinten offen.
 * Gerastert wird aus allen Richtungen, aus denen die Kamera blicken kann; gezählt wird, wo die vorderste Fläche ihre Rückseite zeigt.
 */
export interface Gap { /** Größte zusammenhängende offene Fläche in cm² */ area: number; yaw: number; el: number; /** Mitte der offenen Stelle */ at: [number, number, number]; /** das dort am häufigsten getroffene Dreieck */ tri: number }

/** Blickhöhen: Gespräch, halb, Spielansicht */ export const HEIGHTS = [0.05, 0.5, 0.96];
/** Blickrichtungen ringsum und Bildpunkte je Seite */
const YAWS = 10, MOST = 420, SLACK = 0.01;

/** Zusammenhängende offene Stelle eines Blicks */
export interface Patch extends Gap { /** Bildpunkte je Dreieck */ votes: Map<number, number> }

/** `end`: Ende des Bereichs der Dreiecksliste (ohne Umrisshülle). `cell`: Kantenlänge eines Bildpunkts in Metern. Meldet jede offene Stelle; Stellen unter `least` cm² entfallen. */
export function scan(P: ArrayLike<number>, I: ArrayLike<number>, end: number, visit: (p: Patch) => void, { cell = 0.008, heights = HEIGHTS, yaws = YAWS, least = 0, most = MOST, slack = SLACK }: { cell?: number; heights?: readonly number[]; yaws?: number; least?: number; most?: number; /** Liegt so dicht (m) hinter der Rückseite eine Vorderseite, sieht man diese und kein Loch: Das Spiel lässt Rückseiten einfach weg */ slack?: number } = {}): void {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let t = 0; t < end; t++) for (let k = 0; k < 3; k++) { const v = P[I[t]! * 3 + k]!; lo[k] = Math.min(lo[k]!, v); hi[k] = Math.max(hi[k]!, v); }
  const mid = lo.map((v, k) => (v + hi[k]!) / 2), R = Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2 + cell, c = Math.max(cell, (2 * R) / most), W = Math.ceil((2 * R) / c) + 1;
  const depth = new Float32Array(W * W), who = new Int32Array(W * W), n = P.length / 3, U = new Float32Array(n), V = new Float32Array(n), D = new Float32Array(n), stack: number[] = [];
  for (const el of heights) for (let y = 0; y < yaws; y++) {
    const yaw = (y / yaws) * Math.PI * 2, d = [Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [-Math.sin(yaw) * Math.sin(el), Math.cos(el), -Math.cos(yaw) * Math.sin(el)];
    for (let i = 0; i < n; i++) { const a = P[i * 3]! - mid[0]!, b = P[i * 3 + 1]! - mid[1]!, e = P[i * 3 + 2]! - mid[2]!; U[i] = (a * r[0]! + e * r[2]! + R) / c; V[i] = (a * u[0]! + b * u[1]! + e * u[2]! + R) / c; D[i] = a * d[0]! + b * d[1]! + e * d[2]!; }
    depth.fill(-Infinity); who.fill(0);
    for (let t = 0; t < end; t += 3) {
      const i = I[t]!, j = I[t + 1]!, k = I[t + 2]!, x0 = U[i]!, y0 = V[i]!, x1 = U[j]!, y1 = V[j]!, x2 = U[k]!, y2 = V[k]!, A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(A) < 1e-6) continue;
      const mark = A > 0 ? t / 3 + 1 : -(t / 3 + 1), X1 = Math.min(W - 1, Math.floor(Math.max(x0, x1, x2) - 0.5)), Y1 = Math.min(W - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
      for (let py = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5)); py <= Y1; py++) for (let px = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - 0.5)); px <= X1; px++) {
        const fx = px + 0.5, fy = py + 0.5, a = ((x1 - fx) * (y2 - fy) - (x2 - fx) * (y1 - fy)) / A, b = ((x2 - fx) * (y0 - fy) - (x0 - fx) * (y2 - fy)) / A, g = 1 - a - b; if (a < 0 || b < 0 || g < 0) continue;
        const z = a * D[i]! + b * D[j]! + g * D[k]! + (mark > 0 ? slack : 0), q = py * W + px; if (z > depth[q]!) { depth[q] = z; who[q] = mark; }
      }
    }
    for (let q = 0; q < who.length; q++) if (who[q]! < 0) {
      let count = 0, sx = 0, sy = 0, sz = 0; const votes = new Map<number, number>();
      const take = (s: number) => { const t = -who[s]! - 1; votes.set(t, (votes.get(t) ?? 0) + 1); who[s] = 0; stack.push(s); };
      take(q);
      while (stack.length) { const s = stack.pop()!; count++; sx += s % W; sy += Math.floor(s / W); sz += depth[s]!; for (const e of [s - 1, s + 1, s - W, s + W]) if (e >= 0 && e < who.length && who[e]! < 0) take(e); }
      const area = count * c * c * 1e4; if (area < least) continue;
      const a = (sx / count + 0.5) * c - R, b = (sy / count + 0.5) * c - R, z = sz / count, at = [0, 1, 2].map((k) => mid[k]! + a * r[k]! + b * u[k]! + z * d[k]!) as [number, number, number];
      let tri = -1, top = 0; for (const [t, m] of votes) if (m > top) { top = m; tri = t; }
      visit({ area, yaw, el, at, tri, votes });
    }
  }
}
/** Größte offene Stelle über alle Blicke */
export function gapOf(P: ArrayLike<number>, I: ArrayLike<number>, end: number, cell = 0.008, heights: readonly number[] = HEIGHTS, slack = SLACK): Gap {
  let best: Gap = { area: 0, yaw: 0, el: 0, at: [0, 0, 0], tri: -1 };
  scan(P, I, end, ({ votes: _, ...gap }) => { if (gap.area > best.area) best = gap; }, { cell, heights, slack });
  return best;
}
