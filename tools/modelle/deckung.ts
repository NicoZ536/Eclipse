/**
 * Unterkleid bleibt unter dem Kleid: Wo eine Schicht dicht unter einer zweiten liegt (Rock unterm Überwurf, Hose unterm Mantel) und in einer Bewegung durchstößt, fallen ihre verdeckten Dreiecke weg.
 * Zu sehen war dort nie etwas außer dem Fehler. Ränder bleiben stehen, damit an Schlitzen und Säumen niemand ins Leere blickt, und ebenso jedes Glied, das in einer Haltung ganz aus der Kleidung tritt (Bein im weiten Schritt): Sonst schwebte sein Ende allein. Gewichte und Lagen ändern sich nicht.
 */
import { opened, withWeights, type Pose } from './spannung';
import { encodeModel } from './schreiben';
import { THICK_STEP } from '../../src/render/imported/format';

/** Bis zu diesem Abstand (m) gilt eine Schicht als Deckschicht, so dick (m) darf sie selbst sein */
const REACH = 0.22, THICK = 0.06;
/** Unter diesem Anteil des Abstands der Ruhelage gilt eine Stelle als durchgestoßen */
const LEAST = 0.1;
/** So weit (m) muss eine Stelle vom nächsten unverdeckten Rand ihrer Schicht liegen; so weit geht um eine durchgestoßene Stelle mehr weg */
const EDGE = 0.035, GROW = 0.08;
/** Liegt die Deckschicht so dicht auf (m), nimmt der stehengebliebene Rand ihr Aussehen an */
const TIGHT = 0.07;
/** So weit (m) rückt ein stehengebliebener Rand nach innen */
const SINK = 0.035;

export interface Covered { file: Uint8Array; /** durchgestoßene Stellen über alle Haltungen, vorher und nachher */ before: number; after: number; /** entfernte Dreiecke je Stufe */ gone: number[]; /** größte Lücke in einem Bild, Promille der Figur */ open: number }
/** Treffer: Dreieck, Anteile seiner Ecken, Abstand */
interface Hit { t: number; u: number; v: number; far: number }

/** Entfernt durchstoßende Stellen verdeckter Schichten. `poses` wie in spannung.ts. */
export function cover(file: Uint8Array, rig: ArrayLike<number>, poses: readonly Pose[], /** Alles dicht Verdeckte nimmt die Farbe der Deckschicht an, auch was stehen bleibt: für Überwürfe über einem Kleid, nicht über Beinen */ dye = false): Covered {
  const { d, m, net, W0 } = opened(file, rig), { n, P } = net, nodes = d.lists.map((l) => Uint32Array.from(l, (v) => net.node[d.place[v]!]!)), T = nodes[0]!, N = directions(P, T, n), F = faces(P, T);
  const used = new Uint8Array(n); for (const v of T) used[v] = 1;
  const { hidden, pairs } = coverPairs(P, T, N, F, used);
  const near: [number, number][][] = Array.from({ length: n }, () => []); net.edges.a.forEach((a, e) => { const b = net.edges.b[e]!, l = net.edges.length[e]!; near[a]!.push([b, l]); near[b]!.push([a, l]); });
  // Weg über das Netz zum nächsten Startpunkt
  const reach = (from: (i: number) => boolean, most: number) => { const out = new Float32Array(n).fill(Infinity); let edge: number[] = []; for (let i = 0; i < n; i++) if (used[i] && from(i)) { out[i] = 0; edge.push(i); } while (edge.length) { const next: number[] = []; for (const i of edge) for (const [j, l] of near[i]!) { const at = out[i]! + l; if (at < out[j]! && at <= most) { out[j] = at; next.push(j); } } edge = next; } return out; };
  const { bad, hits } = broken(P, T, W0, m, poses, pairs, n), rim = reach((i) => !hidden[i], 1), torn = Array.from({ length: n }, (_, i) => i).filter((i) => bad[i]);
  // Räumlich gemessen: Unter Stoff liegen oft lose Fetzen, die keine eigene Deckschicht finden
  const burst = Float32Array.from({ length: n }, (_, i) => torn.reduce((least, j) => Math.min(least, Math.hypot(P[i * 3]! - P[j * 3]!, P[i * 3 + 1]! - P[j * 3 + 1]!, P[i * 3 + 2]! - P[j * 3 + 2]!)), Infinity));
  // Ärmelzipfel, die in Ruhelage im Rumpf stecken, gehen ganz weg: Der Arm schwenkt sie sonst durch den Rücken
  const sleeve = d.bones!.map((b) => /^(fore|hand)[LR]$/.test(b)), inside = (i: number) => { let w = 0; for (let k = 0; k < m; k++) if (sleeve[k]) w += W0[i * m + k]!; return w > 0.5; };
  const main = Uint8Array.from({ length: n }, (_, i) => { let b = 0; for (let k = 1; k < m; k++) if (W0[i * m + k]! > W0[i * m + b]!) b = k; return b; });
  // Ein Stück Kleidung oder Bein: zusammenhängend, ein Knochen, eine Farbe. Ein einzelner Flicken bliebe als Fetzen stehen, ein ganzes Glied hielte auch Stoff fest, der nichts verdeckt.
  const under = (q: ArrayLike<number>, t: number) => goes(q[t]!) && goes(q[t + 1]!) && goes(q[t + 2]!), goes = (i: number) => !!hidden[i] && rim[i]! > (inside(i) ? 0 : EDGE) && burst[i]! <= GROW;
  const nodeOf = (l: Uint32Array, t: number) => net.node[d.place[l[t]!]!]!, sort = (l: Uint32Array, t: number) => `${main[nodeOf(l, t)]!} ${d.looks[d.look[l[t]!]!]!.c.map((c) => Math.round(c * 50)).join()}`, parent = new Map<string, string>();
  const root = (key: string): string => { let at = key; for (let up = parent.get(at)!; up !== at; up = parent.get(at)!) at = up; return at; };
  d.lists[0].forEach((_, t, l) => { if (t % 3 || !under(T, t)) return; const [a, b, c] = [0, 1, 2].map((e) => { const key = `${nodeOf(l, t + e)} ${sort(l, t)}`; if (!parent.has(key)) parent.set(key, key); return root(key); }) as [string, string, string]; parent.set(b, a); parent.set(root(c), a); });
  const pieceOf = (l: Uint32Array, t: number) => { for (let e = 0; e < 3; e++) { const key = `${nodeOf(l, t + e)} ${sort(l, t)}`; if (parent.has(key)) return root(key); } return ''; }, stays = new Set<string>(), falls = (k: number, t: number) => under(nodes[k]!, t) && !stays.has(pieceOf(d.lists[k]!, t));
  let open = 0; for (let round = 0; round < 12; round++) { const g = gaps(P, T, W0, m, poses, (t) => falls(0, t), (t) => pieceOf(d.lists[0], t)); open = g.most; if (g.most <= OPEN) break; for (const q of g.pieces) stays.add(q); }
  const keep = d.lists.map((l, k) => { const out: number[] = []; for (let t = 0; t < l.length; t += 3) if (!falls(k, t)) out.push(l[t]!, l[t + 1]!, l[t + 2]!); return Uint32Array.from(out); }) as [Uint32Array, Uint32Array, Uint32Array];
  const left = new Uint8Array(n); for (const v of keep[0]) left[net.node[d.place[v]!]!] = 1;
  const before = hits.reduce((s, h) => s + h, 0), after = hits.reduce((s, h, i) => s + (left[i] ? h : 0), 0), gone = keep.map((l, k) => (d.lists[k]!.length - l.length) / 3); if (!gone.some((g) => g)) return { file, before, after: before, gone, open };
  // Was als Rand stehen bleibt, rückt unter die Deckschicht zurück und trägt ihre Farbe: Blitzt es doch einmal vor, sieht man keinen Fleck
  // Nur die Schnittkante, nie ein Stück, das zu sehen bleiben soll
  const whole = new Uint8Array(n); keep.forEach((l) => { for (let t = 0; t < l.length; t += 3) if (stays.has(pieceOf(l, t))) for (let e = 0; e < 3; e++) whole[net.node[d.place[l[t + e]!]!]!] = 1; });
  const seam = new Uint8Array(n); nodes.forEach((q, k) => { for (let t = 0; t < q.length; t += 3) if (falls(k, t)) for (let e = 0; e < 3; e++) seam[q[t + e]!] = 1; });
  const moved = Float64Array.from(d.position), dyed = Uint16Array.from(d.look), lit = Uint8Array.from(d.shade);
  for (let v = 0; v < d.n; v++) { const i = net.node[d.place[v]!]!, h = pairs[i]; if (!hidden[i] || !h || h.far >= TIGHT || (!dye && (whole[i] || !seam[i] || burst[i]! > GROW))) continue; if (seam[i] && !whole[i] && burst[i]! <= GROW) for (let k = 0; k < 3; k++) moved[v * 3 + k]! -= N[i * 3 + k]! * SINK; const o = d.lists[0][h.t * 3]!; dyed[v] = d.look[o]!; lit[v] = Math.max(lit[v]!, d.shade[o]!); }
  const { n: _n, places: _p, origin: _o, step, place, position: _x, look: _c, shade: _d, thick, normal: _q, hatch: _h, skinIndex, skinWeight, lists: _l, ...head } = d;
  return { file: encodeModel({ head, step /* so fein wie gelesen, sonst rutschen gezeichnete Augen */, place, position: moved, look: dyed, shade: Float64Array.from(lit, (v) => (v / 255) * 1.4), thick: Float64Array.from(thick, (v) => v * THICK_STEP), skinIndex, skinWeight, near: keep[0], mid: keep[1], far: keep[2] }), before, after, gone, open };
}

function faces(P: Float32Array, T: Uint32Array): Float32Array {
  const F = new Float32Array(T.length);
  for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [T[t]! * 3, T[t + 1]! * 3, T[t + 2]! * 3], ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!; F[t] = uy * vz - uz * vy; F[t + 1] = uz * vx - ux * vz; F[t + 2] = ux * vy - uy * vx; }
  return F;
}
function directions(P: Float32Array, T: Uint32Array, n: number): Float32Array {
  const F = faces(P, T), N = new Float32Array(n * 3);
  T.forEach((v, i) => { const t = i - (i % 3); for (let k = 0; k < 3; k++) N[v * 3 + k]! += F[t + k]!; });
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3]!, N[i * 3 + 1]!, N[i * 3 + 2]!) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k]! /= l; }
  return N;
}
/** Umkreis (m), in dem sich die Gewichte beider Schichten angleichen, und Umkreis um durchgestoßene Stellen, in dem das geschieht */
const BLEND = 0.12, AROUND = 0.16;
/** Für Überwürfe, deren Unterkleid ringsum zu sehen ist: Beide Schichten bekommen dort räumlich gemittelte Gewichte. Was dicht aufeinanderliegt, geht dann denselben Weg. */
export function soften(file: Uint8Array, rig: ArrayLike<number>, poses: readonly Pose[]): { file: Uint8Array; before: number; after: number } {
  const { d, m, net, W0 } = opened(file, rig), { n, P } = net, T = Uint32Array.from(d.lists[0], (v) => net.node[d.place[v]!]!), N = directions(P, T, n), F = faces(P, T), used = new Uint8Array(n); for (const v of T) used[v] = 1;
  const { pairs } = coverPairs(P, T, N, F, used, false), arm = d.bones!.map((b) => /^(arm|fore|hand|sh|head|neck)[LR]?$/.test(b)), body = Array.from({ length: n }, (_, i) => { let w = 0; for (let k = 0; k < m; k++) if (!arm[k]) w += W0[i * m + k]!; return w > 0.7; });
  const far = (i: number, j: number) => Math.hypot(P[i * 3]! - P[j * 3]!, P[i * 3 + 1]! - P[j * 3 + 1]!, P[i * 3 + 2]! - P[j * 3 + 2]!), first = broken(P, T, W0, m, poses, pairs, n), total = (h: Uint32Array) => h.reduce((s, v, i) => s + (body[i] ? v : 0), 0), before = total(first.hits);
  let W = W0, after = before; const bad = Array.from({ length: n }, (_, i) => i).filter((i) => first.bad[i] && body[i]);
  for (let round = 0; round < 3; round++) {
    const next = Float32Array.from(W);
    for (let i = 0; i < n; i++) {
      if (!body[i]) continue; let near = Infinity; for (const j of bad) near = Math.min(near, far(i, j)); const l = Math.min(1, Math.max(0, (AROUND - near) / (AROUND / 2))); if (!l) continue;
      const row = new Float64Array(m); let sum = 0; for (let j = 0; j < n; j++) { if (!body[j]) continue; const r = far(i, j); if (r >= BLEND) continue; const w = (1 - (r / BLEND) ** 2) ** 2; sum += w; for (let k = 0; k < m; k++) row[k]! += w * W[j * m + k]!; }
      for (let k = 0; k < m; k++) next[i * m + k] = W[i * m + k]! * (1 - l) + (l * row[k]!) / sum;
    }
    const now = total(broken(P, T, next, m, poses, pairs, n).hits); if (now >= after) break; W = next; after = now;
  }
  return { file: after < before ? withWeights(file, d, (o) => { const i = net.node[o]!; return W.subarray(i * m, i * m + m); }) : file, before, after };
}

/** Blickrichtungen: waagerecht, schräg und steil von oben. Von unten sieht im Spiel niemand auf eine Figur. */
const VIEWS = [0, 0.5, 1].flatMap((up) => Array.from({ length: up === 1 ? 5 : 12 }, (_, i, l = up === 1 ? 5 : 12) => { const a = ((i + up) / l) * Math.PI * 2, c = Math.cos(up * 1.15), y = Math.sin(up * 1.15); return [Math.cos(a) * c, y, Math.sin(a) * c]; }));
/** So weit (m) liegt höchstens, was eine Stelle verdeckt */
const SHADE = 0.6;
/** Flacher als so (Kosinus) blickt niemand auf eine Fläche: Sonst gälte alles als offen, was durch den Spalt zwischen zwei Schichten zu ahnen ist */
const GRAZE = 0.4;
/** Verdeckt ist ein Knoten, den in Ruhelage aus keiner Blickrichtung jemand sieht. Dazu die nächste Deckschicht: nach außen zeigend, höchstens `REACH` entfernt. */
function coverPairs(P: Float32Array, T: Uint32Array, N: Float32Array, F: Float32Array, used: Uint8Array, /** nur ringsum Verdecktes */ strict = true): { hidden: Uint8Array; pairs: (Hit | null)[] } {
  const n = used.length, hidden = new Uint8Array(n), pairs: (Hit | null)[] = new Array<Hit | null>(n).fill(null), count = T.length / 3;
  for (let i = 0; i < n; i++) {
    if (!used[i]) continue; const o = [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!], normal = [N[i * 3]!, N[i * 3 + 1]!, N[i * 3 + 2]!], along = (r: number[]) => r[0]! * normal[0]! + r[1]! * normal[1]! + r[2]! * normal[2]!;
    let seen = false, best: Hit | null = null;
    for (const r of [normal, ...VIEWS]) {
      if (r !== normal && (!strict || along(r) < GRAZE)) continue; const hits: (Hit & { out: boolean })[] = [];
      for (let t = 0; t < count; t++) { if (T[t * 3] === i || T[t * 3 + 1] === i || T[t * 3 + 2] === i) continue; const h = strike(P, T, t, o, r); if (h && h.far > 0.002 && h.far < SHADE) { const l = Math.hypot(F[t * 3]!, F[t * 3 + 1]!, F[t * 3 + 2]!) || 1; hits.push({ ...h, out: (F[t * 3]! * r[0]! + F[t * 3 + 1]! * r[1]! + F[t * 3 + 2]! * r[2]!) / l > 0.35 }); } }
      if (!hits.length) { if (r !== normal || normal[1]! > -0.5) { seen = true; break; } continue; }
      hits.sort((a, b) => a.far - b.far); const h = hits.find((e) => e.out); if (h && h.far < REACH && h.far - hits[0]!.far <= THICK && (!best || h.far < best.far)) best = h;
    }
    if (!seen) { hidden[i] = 1; pairs[i] = best; }
  }
  return { hidden, pairs };
}
function strike(P: Float32Array, T: Uint32Array, t: number, o: number[], r: number[]): Hit | null {
  const a = T[t * 3]! * 3, b = T[t * 3 + 1]! * 3, c = T[t * 3 + 2]! * 3, e1 = [P[b]! - P[a]!, P[b + 1]! - P[a + 1]!, P[b + 2]! - P[a + 2]!], e2 = [P[c]! - P[a]!, P[c + 1]! - P[a + 1]!, P[c + 2]! - P[a + 2]!];
  const p = [r[1]! * e2[2]! - r[2]! * e2[1]!, r[2]! * e2[0]! - r[0]! * e2[2]!, r[0]! * e2[1]! - r[1]! * e2[0]!], det = e1[0]! * p[0]! + e1[1]! * p[1]! + e1[2]! * p[2]!; if (Math.abs(det) < 1e-12) return null;
  const s = [o[0]! - P[a]!, o[1]! - P[a + 1]!, o[2]! - P[a + 2]!], u = (s[0]! * p[0]! + s[1]! * p[1]! + s[2]! * p[2]!) / det; if (u < 0 || u > 1) return null;
  const q = [s[1]! * e1[2]! - s[2]! * e1[1]!, s[2]! * e1[0]! - s[0]! * e1[2]!, s[0]! * e1[1]! - s[1]! * e1[0]!], v = (r[0]! * q[0]! + r[1]! * q[1]! + r[2]! * q[2]!) / det; if (v < 0 || u + v > 1) return null;
  return { t, u, v, far: (e2[0]! * q[0]! + e2[1]! * q[1]! + e2[2]! * q[2]!) / det };
}
/** Knoten, die in irgendeiner Haltung durch ihre Deckschicht treten; `hits` zählt jede Haltung */
function broken(P: Float32Array, T: Uint32Array, W: Float32Array, m: number, poses: readonly Pose[], pairs: readonly (Hit | null)[], n: number): { bad: Uint8Array; hits: Uint32Array } {
  const bad = new Uint8Array(n), hits = new Uint32Array(n), Q = new Float32Array(n * 3);
  for (const M of poses) {
    bent(P, W, m, M, Q);
    for (let i = 0; i < n; i++) {
      const h = pairs[i]; if (!h) continue; const a = T[h.t * 3]! * 3, b = T[h.t * 3 + 1]! * 3, c = T[h.t * 3 + 2]! * 3, w = 1 - h.u - h.v;
      const ux = Q[b]! - Q[a]!, uy = Q[b + 1]! - Q[a + 1]!, uz = Q[b + 2]! - Q[a + 2]!, vx = Q[c]! - Q[a]!, vy = Q[c + 1]! - Q[a + 1]!, vz = Q[c + 2]! - Q[a + 2]!, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
      const off = ((Q[a]! * w + Q[b]! * h.u + Q[c]! * h.v - Q[i * 3]!) * x + (Q[a + 1]! * w + Q[b + 1]! * h.u + Q[c + 1]! * h.v - Q[i * 3 + 1]!) * y + (Q[a + 2]! * w + Q[b + 2]! * h.u + Q[c + 2]! * h.v - Q[i * 3 + 2]!) * z) / l;
      if (off < h.far * LEAST) bad[i] = 1; if (off < 0) hits[i]!++;
    }
  }
  return { bad, hits };
}

/** Knoten in einer Haltung */
function bent(P: Float32Array, W: Float32Array, m: number, M: Pose, Q: Float32Array): void {
  for (let v = 0; v < P.length / 3; v++) { const x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!; let a = 0, b = 0, c = 0; for (let k = 0; k < m; k++) { const w = W[v * m + k]!; if (w < 0.004) continue; const o = k * 12; a += w * (M[o]! * x + M[o + 1]! * y + M[o + 2]! * z + M[o + 3]!); b += w * (M[o + 4]! * x + M[o + 5]! * y + M[o + 6]! * z + M[o + 7]!); c += w * (M[o + 8]! * x + M[o + 9]! * y + M[o + 10]! * z + M[o + 11]!); } Q[v * 3] = a; Q[v * 3 + 1] = b; Q[v * 3 + 2] = c; }
}
/** Kantenlänge der kleinen Bilder in Punkten */
const SIZE = 128;
/** Blick: Drehung als Einheitskreis, Neigung von oben */
type View = readonly [number, number, number];
const LEVEL: readonly View[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], AROUND_ALL: readonly View[] = [0, 0.8].flatMap((up) => Array.from({ length: 8 }, (_, i): View => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4), up]));
/** Kleine Bilder, ohne Angabe beide Seiten, vorn, hinten: vorderstes Dreieck je Bildpunkt, −1 = leer. Rückseiten sind wie im Spiel unsichtbar. */
function seenFrom(Q: Float32Array, T: Uint32Array, skip?: (t: number) => boolean, views = LEVEL): Int32Array[] {
  let low = Infinity, high = -Infinity, wide = 0; for (const v of T) { low = Math.min(low, Q[v * 3 + 1]!); high = Math.max(high, Q[v * 3 + 1]!); wide = Math.max(wide, Math.abs(Q[v * 3]!), Math.abs(Q[v * 3 + 2]!)); }
  const mid = (low + high) / 2, step = Math.max(high - low, wide * 2) / SIZE;
  return views.map(([ax, az, up]) => {
    const cos = Math.cos(up), sin = Math.sin(up);
    const depth = new Float32Array(SIZE * SIZE).fill(-Infinity), kind = new Int32Array(SIZE * SIZE).fill(-1);
    for (let t = 0; t < T.length; t += 3) {
      if (skip?.(t)) continue;
      const [A, B, C] = [0, 1, 2].map((e) => { const v = T[t + e]! * 3, y = Q[v + 1]! - mid, z = Q[v + 2]! * ax - Q[v]! * az; return [(Q[v]! * ax + Q[v + 2]! * az) / step + SIZE / 2, (y * cos - z * sin) / step + SIZE / 2, z * cos + y * sin] as const; }) as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (area <= 1e-6) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))); y <= Math.min(SIZE - 1, Math.max(A[1], B[1], C[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))); x <= Math.min(SIZE - 1, Math.max(A[0], B[0], C[0])); x++) {
        const u = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / area, w = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / area; if (u < 0 || w < 0 || u + w > 1) continue;
        const z = A[2] + (B[2] - A[2]) * u + (C[2] - A[2]) * w, i = y * SIZE + x; if (z > depth[i]!) { depth[i] = z; kind[i] = t; }
      }
    }
    return kind;
  });
}
/** So viel Leere (Promille der Figur) darf in einem Bild entstehen; ab diesem Anteil daran bleibt ein Stück ganz stehen */
const OPEN = 2.5, PART = 0.2;
/** Wo fehlte etwas: Vorher war dort Bein, danach wäre der Hintergrund zu sehen. Schlimmstes Bild in Promille und die Stücke, die dort fehlen. */
export function gaps(P: Float32Array, T: Uint32Array, W: Float32Array, m: number, poses: readonly Pose[], falls: (t: number) => boolean, piece: (t: number) => string): { most: number; pieces: Set<string> } {
  const Q = new Float32Array(P.length), gone = new Uint8Array(T.length), pieces = new Set<string>(); let most = 0, some = false; for (let t = 0; t < T.length; t += 3) if (falls(t)) { gone[t] = 1; some = true; }
  if (some) poses.forEach((M, p) => {
    if (p % 2) return; bent(P, W, m, M, Q);
    const less = seenFrom(Q, T, (t) => !!gone[t]);
    seenFrom(Q, T).forEach((kind, view) => { const lost = new Map<string, number>(), rest = less[view]!; let all = 0, empty = 0; for (let i = 0; i < kind.length; i++) { const t = kind[i]!; if (t < 0) continue; all++; if (rest[i]! < 0) { empty++; const q = piece(t); lost.set(q, (lost.get(q) ?? 0) + 1); } } const share = (empty / Math.max(1, all)) * 1000; most = Math.max(most, share); if (share > OPEN) { const top = Math.max(...lost.values()); for (const [q, c] of lost) if (c > empty * PART || c === top) pieces.add(q); } });
  });
  return { most, pieces };
}

/** Anteil der Bildpunkte (Promille), an denen in Bewegung etwas zuvorderst liegt, das in Ruhelage niemand sieht: von vorn, hinten und beiden Seiten, im schlimmsten Bild und im Mittel. Jedes Wievielte der Haltungen zählt. */
export function glimpse(file: Uint8Array, rig: ArrayLike<number>, poses: readonly Pose[], every = 6): { most: number; mean: number; at: number } {
  const { d, m, net, W0 } = opened(file, rig), { n, P } = net, T = Uint32Array.from(d.lists[1], (v) => net.node[d.place[v]!]!), full = Uint32Array.from(d.lists[0], (v) => net.node[d.place[v]!]!), used = new Uint8Array(n); for (const v of full) used[v] = 1;
  const { hidden } = coverPairs(P, full, directions(P, full, n), faces(P, full), used), color = d.lists[1].map((v) => d.look[v]!), Q = new Float32Array(n * 3); let most = 0, sum = 0, count = 0, at = 0;
  poses.forEach((M, p) => {
    if (p % every) return;
    bent(P, W0, m, M, Q);
    for (const kind of seenFrom(Q, T)) {
      // Nur was sich von der Farbe ringsum abhebt, fällt auf
      let all = 0, odd = 0; for (let i = 0; i < kind.length; i++) { const t = kind[i]!; if (t < 0) continue; all++; if (!(hidden[T[t]!] && hidden[T[t + 1]!] && hidden[T[t + 2]!])) continue; const own = d.looks[color[t]!]!.c; let other = 0; for (const j of [i - 3, i + 3, i - 3 * SIZE, i + 3 * SIZE]) { const s = kind[j]; if (s === undefined || s < 0) continue; const c = d.looks[color[s]!]!.c; if (Math.hypot(c[0] - own[0], c[1] - own[1], c[2] - own[2]) > 0.09) other++; } if (other) odd++; }
      const share = (odd / Math.max(1, all)) * 1000; if (share > most) { most = share; at = p; } sum += share; count++;
    }
  });
  return { most, mean: sum / count, at };
}
/** Löcher: Bildpunkte (Promille der Figur), an denen nur Rückseiten liegen. Das Spiel zeichnet sie nicht, man sähe dort durch die Figur hindurch. Innenseiten aus `rueckseiten.mjs` stehen in einer eigenen Liste (`lining`), das Spiel zeichnet sie mit, also zählen sie hier als geschlossen. Mittel über alle Bilder und schlimmstes Bild. */
export function holes(file: Uint8Array, rig: ArrayLike<number>, poses: readonly Pose[], every = 6): { most: number; mean: number } {
  const { d, m, net, W0 } = opened(file, rig), { n, P } = net, T = Uint32Array.from([...d.lists[0], ...(d.lining?.[0] ?? [])], (v) => net.node[d.place[v]!]!), back = Uint32Array.from(T, (_, i) => T[i - (i % 3) + [0, 2, 1][i % 3]!]!), Q = new Float32Array(n * 3); let most = 0, sum = 0, count = 0;
  poses.forEach((M, p) => {
    if (p % every) return; bent(P, W0, m, M, Q); const inner = seenFrom(Q, back);
    seenFrom(Q, T).forEach((front, view) => { let all = 0, open = 0; front.forEach((t, i) => { if (t >= 0) all++; else if (inner[view]![i]! >= 0) open++; }); const share = (open / Math.max(1, all)) * 1000; most = Math.max(most, share); sum += share; count++; });
  });
  return { most, mean: sum / count };
}

/** Dieser Anteil der offenen Bildpunkte bekommt ein Futter, die auffälligsten Dreiecke zuerst; mehr als `MOST` der Dreiecke kommen nicht dazu */
const SHUT = 0.93, /** doppelte Fläche (m²), ab der ein Dreieck im kleinen Bild sicher aufgefallen wäre */ PLAIN = 0.0006, MOST = 0.22;
/** Futter: Wo man in eine offene Schale blickt (Kapuze, Panzerrand, Flügelwurzel), bekommt sie ihre Innenseite. Es kommen nur Dreiecke dazu, keine Punkte. Dafür fallen höchstens ebenso viele weg, die in keiner Haltung und aus keiner Richtung je zu sehen waren. */
export function line(file: Uint8Array, rig: ArrayLike<number>, poses: readonly Pose[], every = 3): { file: Uint8Array; added: number[] } {
  const { d, m, net, W0 } = opened(file, rig), { n, P } = net, Q = new Float32Array(n * 3), flip = (l: Uint32Array, t: number) => [l[t]!, l[t + 2]!, l[t + 1]!];
  const lists = d.lists.map((l) => {
    const T = Uint32Array.from(l, (v) => net.node[d.place[v]!]!), F = faces(P, T), back = new Uint32Array(T.length), bare = new Uint32Array(T.length), seen = new Uint8Array(T.length); for (let t = 0; t < T.length; t += 3) back.set(flip(T, t), t);
    poses.forEach((M, p) => { if (p % every) return; bent(P, W0, m, M, Q); const inner = seenFrom(Q, back, undefined, AROUND_ALL); seenFrom(Q, T, undefined, AROUND_ALL).forEach((front, view) => front.forEach((t, i) => { const b = inner[view]![i]!; if (t >= 0) seen[t] = 1; else if (b >= 0) bare[b]!++; })); });
    const order = Array.from({ length: l.length / 3 }, (_, i) => i * 3).filter((t) => bare[t]!).sort((a, b) => bare[b]! - bare[a]!).slice(0, Math.ceil((l.length / 3) * MOST)), all = bare.reduce((s, v) => s + v, 0), lining: number[] = [], out: number[] = []; let shut = 0;
    for (const t of order) { if (shut >= all * SHUT) break; shut += bare[t]!; lining.push(...flip(l, t)); }
    let spare = lining.length; for (let t = 0; t < l.length; t += 3) { if (spare > 0 && !seen[t] && !bare[t] && Math.hypot(F[t]!, F[t + 1]!, F[t + 2]!) > PLAIN) { spare -= 3; continue; } out.push(l[t]!, l[t + 1]!, l[t + 2]!); }
    return Uint32Array.from([...out, ...lining]);
  });
  const added = lists.map((l, k) => (l.length - d.lists[k]!.length) / 3); if (!added.some((a) => a)) return { file, added };
  const { n: _n, places: _p, origin: _o, step: _s, place, position, look, shade, thick, normal: _q, hatch: _h, skinIndex, skinWeight, lists: _l, ...head } = d;
  return { file: encodeModel({ head, place, position: Float64Array.from(position), look, shade: Float64Array.from(shade, (v) => (v / 255) * 1.4), thick: Float64Array.from(thick, (v) => v * THICK_STEP), skinIndex, skinWeight, near: lists[0]!, mid: lists[1]!, far: lists[2]! }), added };
}
