/**
 * Schattennetze ausdünnen: Kanten zusammenziehen, solange sich die Oberfläche dabei um weniger als einen Punkt der Schattenkarte bewegt (Fehlerquadriken nach Garland und Heckbert; der gemeinsame Punkt rückt dorthin, wo er den alten Flächen am nächsten liegt, sonst würde alles Runde schmaler).
 * Das Raster davor (figures/core/shadow.ts, simplify.ts) fasst nur Nahes zusammen und lässt auf glatten Flächen ein Dreieck neben dem anderen stehen. Bei Figuren wird nur innerhalb eines Hauptknochens zusammengezogen: Gelenke bleiben, wo sie sind, und jeder
 * übrige Punkt behält seine Gewichte.
 */
import { borrowTable, returnTable, type Steps } from '../figures/core/tables';

/** Zahlen je Quadrik: zehn Werte der symmetrischen Matrix und die Fläche */ const Q = 11, /** Ein offener Rand zählt so viel mehr als seine Fläche */ RIM = 4, /** weiter darf sich kein Dreieck drehen (Kosinus) */ TURN = 0.3, /** Runden höchstens */ ROUNDS = 12, /** Zug zur Mitte der Kante */ PULL = 0.002, /** Heben sich die Richtungen der Flächen um einen Punkt so weit auf, sitzt er auf einer Spitze oder dünnen Kante (Klinge, Zipfel, Horn): Er darf kaum wandern, sonst würde sie kürzer */ SHARP = 0.6, TIP = 1.5;

/** Nach so vielen Ecken darf das Bild weiterlaufen */ const PAUSE = 1800;
/** Dreiecke aus `list` (Länge `len`) über den Punkten `P` mit Hauptknochen `bone`; liefert die neue Länge, `list` wird überschrieben, `move` bekommt die neuen Orte der übrigen Punkte. `limit` = erlaubte Abweichung in Modellmetern */
export function* collapseSteps(list: Int32Array, len: number, P: ArrayLike<number>, bone: (v: number) => number, limit: number, move: (v: number, x: number, y: number, z: number) => void): Steps<number> {
  const table = borrowTable(len), back: number[] = []; for (let i = 0; i < len; i++) { const v = list[i]!, q = table.id(v); if (q === back.length) back.push(v); list[i] = q; }
  const n = back.length, X = new Float64Array(n * 3), K = new Int32Array(n), quad = new Float64Array(n * Q); for (let v = 0; v < n; v++) { for (let k = 0; k < 3; k++) X[v * 3 + k] = P[back[v]! * 3 + k]!; K[v] = bone(back[v]!); }
  const plane = (v: number, x: number, y: number, z: number, d: number, w: number) => { const o = v * Q; quad[o]! += w * x * x; quad[o + 1]! += w * x * y; quad[o + 2]! += w * x * z; quad[o + 3]! += w * x * d; quad[o + 4]! += w * y * y; quad[o + 5]! += w * y * z; quad[o + 6]! += w * y * d; quad[o + 7]! += w * z * z; quad[o + 8]! += w * z * d; quad[o + 9]! += w * d * d; quad[o + 10]! += w; };
  const N = new Float64Array(3), normal = (a: number, b: number, c: number): number => { const ax = X[b * 3]! - X[a * 3]!, ay = X[b * 3 + 1]! - X[a * 3 + 1]!, az = X[b * 3 + 2]! - X[a * 3 + 2]!, bx = X[c * 3]! - X[a * 3]!, by = X[c * 3 + 1]! - X[a * 3 + 1]!, bz = X[c * 3 + 2]! - X[a * 3 + 2]!; N[0] = ay * bz - az * by; N[1] = az * bx - ax * bz; N[2] = ax * by - ay * bx; const l = Math.sqrt(N[0] ** 2 + N[1] ** 2 + N[2] ** 2); if (l > 0) { N[0]! /= l; N[1]! /= l; N[2]! /= l; } return l / 2; };
  table.clear(); const uses = new Uint8Array(len), key = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
  for (let i = 0; i < len; i += 3) { if (i % PAUSE === PAUSE - 3) yield; const v = list[i]!, w = normal(v, list[i + 1]!, list[i + 2]!), d = -(N[0]! * X[v * 3]! + N[1]! * X[v * 3 + 1]! + N[2]! * X[v * 3 + 2]!); for (let k = 0; k < 3; k++) { plane(list[i + k]!, N[0]!, N[1]!, N[2]!, d, w); const e = table.id(key(list[i + k]!, list[i + ((k + 1) % 3)]!)); if (uses[e]! < 2) uses[e]!++; } }
  // Offene Ränder halten eine gedachte Wand quer zur Fläche
  for (let i = 0; i < len; i += 3) { if (i % PAUSE === PAUSE - 3) yield; for (let k = 0; k < 3; k++) { const a = list[i + k]!, b = list[i + ((k + 1) % 3)]!; if (uses[table.id(key(a, b))] !== 1) continue; const w = normal(list[i]!, list[i + 1]!, list[i + 2]!), ex = X[b * 3]! - X[a * 3]!, ey = X[b * 3 + 1]! - X[a * 3 + 1]!, ez = X[b * 3 + 2]! - X[a * 3 + 2]!, x = ey * N[2]! - ez * N[1]!, y = ez * N[0]! - ex * N[2]!, z = ex * N[1]! - ey * N[0]!, l = Math.hypot(x, y, z); if (!(l > 0)) continue; const d = -(x * X[a * 3]! + y * X[a * 3 + 1]! + z * X[a * 3 + 2]!) / l; for (const v of [a, b]) plane(v, x / l, y / l, z / l, d, w * RIM); } }
  yield;
  /** Bester gemeinsamer Ort von a und b, leicht zu ihrer Mitte gezogen, damit ebene Flächen ihn nicht offen lassen; liefert die Abweichung (m) */
  const at = new Float64Array(3), merge = (a: number, b: number): number => {
    const o = a * Q, p = b * Q, q = (i: number) => quad[o + i]! + quad[p + i]!, w = q(10) * PULL, mx = (X[a * 3]! + X[b * 3]!) / 2, my = (X[a * 3 + 1]! + X[b * 3 + 1]!) / 2, mz = (X[a * 3 + 2]! + X[b * 3 + 2]!) / 2, A = q(0), B = q(1), C = q(2), D = q(3), E = q(4), F = q(5), G = q(6), H = q(7), I = q(8), a1 = A + w, e1 = E + w, h1 = H + w, r = w * mx - D, s = w * my - G, t = w * mz - I;
    const c0 = e1 * h1 - F * F, c1 = C * F - B * h1, c2 = B * F - C * e1, det = a1 * c0 + B * c1 + C * c2; let x = mx, y = my, z = mz; if (Math.abs(det) > 1e-30) { x = (c0 * r + c1 * s + c2 * t) / det; y = (c1 * r + (a1 * h1 - C * C) * s + (B * C - a1 * F) * t) / det; z = (c2 * r + (B * C - a1 * F) * s + (a1 * e1 - B * B) * t) / det; }
    at[0] = x; at[1] = y; at[2] = z; return Math.sqrt(Math.max(0, A * x * x + 2 * B * x * y + 2 * C * x * z + 2 * D * x + E * y * y + 2 * F * y * z + 2 * G * y + H * z * z + 2 * I * z + q(9)) / Math.max(1e-12, q(10)));
  };
  const first = new Int32Array(n + 1), around = new Int32Array(len), /** Nach jeder Runde: Hier hat sich etwas geändert. Zwischen zwei unberührten Punkten fiele jede Prüfung aus wie in der Runde davor */ busy = new Uint8Array(n).fill(1), /** Wünsche: beide Punkte und die Abweichung */ one = new Int32Array(len), two = new Int32Array(len), cost = new Float64Array(len), to = new Int32Array(n);
  const tip = (v: number): boolean => { let x = 0, y = 0, z = 0, n = 0; for (let j = first[v]!; j < first[v + 1]!; j++) { const t = around[j]! * 3; if (!(normal(list[t]!, list[t + 1]!, list[t + 2]!) > 0)) continue; x += N[0]!; y += N[1]!; z += N[2]!; n++; } return Math.sqrt(x * x + y * y + z * z) < n * SHARP; };
  for (let round = 0; round < ROUNDS; round++) {
    first.fill(0); for (let i = 0; i < len; i++) first[list[i]! + 1]!++; for (let v = 0; v < n; v++) first[v + 1]! += first[v]!; const fill = first.slice(0, n); for (let i = 0; i < len; i++) around[fill[list[i]!]!++] = (i / 3) | 0;
    table.clear(); let many = 0; for (let i = 0; i < len; i++) { if (i % PAUSE === PAUSE - 1) yield; const a = list[i]!, b = list[i - (i % 3) + ((i + 1) % 3)]!; if (K[a] !== K[b] || !(busy[a] || busy[b])) continue; const fresh = table.size; if (table.id(key(a, b)) !== fresh) continue; const c = merge(a, b); if (c < limit) { one[many] = a; two[many] = b; cost[many++] = c; } }
    yield; const wish = Int32Array.from({ length: many }, (_, i) => i).sort((x, y) => cost[x]! - cost[y]! || one[x]! - one[y]! || two[x]! - two[y]!); busy.fill(0); for (let v = 0; v < n; v++) to[v] = v; let moved = 0;
    for (let i = 0; i < many; i++) {
      if (i % 300 === 299) yield;
      const a = one[wish[i]!]!, b = two[wish[i]!]!; if (busy[a] || busy[b]) continue; merge(a, b); const x = at[0]!, y = at[1]!, z = at[2]!; let fine = true;
      for (let v = a, s = 0; fine && s < 2; v = b, s++) if (Math.hypot(x - X[v * 3]!, y - X[v * 3 + 1]!, z - X[v * 3 + 2]!) > limit * TIP && tip(v)) fine = false;
      for (let v = a, s = 0; s < 2; v = b, s++) for (let j = first[v]!; fine && j < first[v + 1]!; j++) {
        const t = around[j]! * 3, p = list[t]!, q = list[t + 1]!, r = list[t + 2]!; if ((p === a || q === a || r === a) && (p === b || q === b || r === b)) continue; if (!(normal(p, q, r) > 0)) continue; const nx = N[0]!, ny = N[1]!, nz = N[2]!, px = X[v * 3]!, py = X[v * 3 + 1]!, pz = X[v * 3 + 2]!; X[v * 3] = x; X[v * 3 + 1] = y; X[v * 3 + 2] = z; if (!(normal(p, q, r) > 0) || nx * N[0]! + ny * N[1]! + nz * N[2]! < TURN) fine = false; X[v * 3] = px; X[v * 3 + 1] = py; X[v * 3 + 2] = pz;
      }
      if (!fine) continue; to[a] = b; X[b * 3] = x; X[b * 3 + 1] = y; X[b * 3 + 2] = z; for (let i = 0; i < Q; i++) quad[b * Q + i]! += quad[a * Q + i]!; for (let v = a, s = 0; s < 2; v = b, s++) for (let j = first[v]!; j < first[v + 1]!; j++) for (let k = 0; k < 3; k++) busy[list[around[j]! * 3 + k]!] = 1; moved++;
    }
    if (!moved) break; let m = 0; table.clear();
    for (let i = 0; i < len; i += 3) { if (i % PAUSE === PAUSE - 3) yield; const a = to[list[i]!]!, b = to[list[i + 1]!]!, c = to[list[i + 2]!]!; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), hi = Math.max(a, b, c), e = (lo * n + (a + b + c - lo - hi)) * n + hi; const fresh = table.size; if (table.id(e) !== fresh) continue; list[m] = a; list[m + 1] = b; list[m + 2] = c; m += 3; }
    len = m; yield; if (moved < 4) break;
  }
  returnTable(table); for (let i = 0; i < len; i++) { const v = list[i]!; list[i] = back[v]!; move(back[v]!, X[v * 3]!, X[v * 3 + 1]!, X[v * 3 + 2]!); } return len;
}
