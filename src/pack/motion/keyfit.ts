/**
 * Aus einer dicht abgetasteten Bewegung werden wenige Haltungen: gemeinsame Zeiten für alle Knochen, dazwischen Bézier-Griffe, die der Bewegung folgen.
 * Reicht das für einen Knochen nicht, bekommt nur er zusätzliche Schlüssel. Reine Zahlen, ohne Bild und ohne Spiel.
 */
import type { Prop, Track } from '../shape/clips';
import { type Handle, type Key, valuesAt } from '../shape/keys';

export interface FitOptions {
  /** Bilder je Sekunde der Abtastung */ fps: number; /** größte erlaubte Abweichung: Drehung in Grad, Lage in Metern */ deg: number; m: number;
  /** Zeiten, die auf jeden Fall eine Haltung bekommen: Ausholen, Treffer, Ende, Fußkontakte */ must?: number[]; /** Anfang und Ende sind dieselbe Haltung */ loop?: boolean;
  /** Schleife: Länge eines Durchlaufs, falls die Abtastung kurz davor endet */ dur?: number;
  /** wenigste und meiste Haltungen; ohne Angabe nach der Länge */ min?: number; max?: number;
  /** strengere Grenze (Grad) für einzelne Knochen, an denen viel hängt */ strict?: Readonly<Record<string, number>>;
}
/** dicht abgetastet, ein Wert je Bild; alle Spuren zu denselben Zeiten */ export interface Sampled { dur: number; tracks: Track[] }
export interface Fit { tracks: Track[]; /** Zeiten der Haltungen */ poses: number[]; /** größte Abweichung an den abgetasteten Stellen */ worst: { deg: number; m: number; bone: string } }

const RAD = Math.PI / 180, round = (x: number) => Math.round(x * 1e4) / 1e4 + 0;
/** Längen der Griffe als Anteil des Abschnitts. Die ersten drei genügen, um Haltungen zu wählen; für die fertige Kurve zählen alle. */
const SHAPES: readonly (readonly [number, number])[] = [[1 / 3, 1 / 3], [0.55, 0.55], [0.15, 0.15], [0.6, 0.2], [0.2, 0.6], [0.75, 0.4], [0.4, 0.75], [0.8, 0.8], [0.1, 0.45], [0.45, 0.1], [0.9, 0.55], [0.55, 0.9]], ROUGH = 3;
/** So viele Stellen je Abschnitt genügen beim Wählen der Haltungen */ const PROBES = 14;
/** Längere Bewegungen (Filme) werden stückweise gerechnet */ const CHUNK = 220;
/** So viel zählt ein zusätzlicher Schlüssel eines einzelnen Knochens gegen einen Schlüssel in einer Haltung */ const EXTRA = 2.6;

interface Line { track: Track; n: number; /** Werte: Bild × Teilwert */ v: Float64Array; tol: number; turn: boolean; /** bewegt sich überhaupt */ moves: boolean }
/** Zeitanteile eines Abschnitts auf der Bézier-Kurve, einmal je Form gelöst */
interface Basis { shape: readonly [number, number]; at: Int32Array; /** je Stelle: Anteil des Anfangswerts, des ersten und zweiten Griffs */ a: Float64Array; b: Float64Array; c: Float64Array; /** Inverse der Normalgleichung */ i11: number; i12: number; i22: number }
const WEIGHT = 2e-3;

function basis(T: Float64Array, from: number, to: number, shape: readonly [number, number], most: number): Basis {
  const n = to - from - 1, m = Math.min(n, most), at = new Int32Array(m), a = new Float64Array(m), b = new Float64Array(m), c = new Float64Array(m), t0 = T[from]!, span = T[to]! - t0, x1 = shape[0], x2 = 1 - shape[1]; let s11 = WEIGHT, s12 = 0, s22 = WEIGHT;
  for (let k = 0; k < m; k++) {
    const j = from + 1 + (m === n ? k : Math.round((k * (n - 1)) / (m - 1))), x = (T[j]! - t0) / span; at[k] = j; let lo = 0, hi = 1, s = x; for (let it = 0; it < 30; it++) { const r = 1 - s, X = 3 * r * r * s * x1 + 3 * r * s * s * x2 + s * s * s; if (Math.abs(X - x) < 1e-7) break; if (X < x) lo = s; else hi = s; const d = 3 * r * r * x1 + 6 * r * s * (x2 - x1) + 3 * s * s * (1 - x2), next = d > 1e-6 ? s - (X - x) / d : -1; s = next > lo && next < hi ? next : (lo + hi) / 2; }
    const r = 1 - s, B1 = 3 * r * r * s, B2 = 3 * r * s * s; a[k] = r * r * r + B1; b[k] = B1; c[k] = B2; s11 += B1 * B1; s12 += B1 * B2; s22 += B2 * B2;
  }
  const det = s11 * s22 - s12 * s12; return { shape, at, a, b, c, i11: s22 / det, i12: -s12 / det, i22: s11 / det };
}
/** Steigung der abgetasteten Kurve an einem Bild, nach innen gemessen */
const lean = (T: Float64Array, l: Line, j: number, c: number, way: 1 | -1) => { const k = j + way; return (l.v[k * l.n + c]! - l.v[j * l.n + c]!) / (T[k]! - T[j]!); };
const err = new Float64Array(4);
/** Passt beide Griffe an und nennt die größte Abweichung. Alle Teilwerte teilen sich eine Form: So heben sich auch dort, wo zwei Achsen fast zusammenfallen, ihre Fehler auf. */
function press(T: Float64Array, l: Line, from: number, to: number, B: Basis, out: Float64Array): number {
  const { n, v } = l, span = T[to]! - T[from]!, m = B.at.length;
  for (let c = 0; c < n; c++) {
    const y0 = v[from * n + c]!, y3 = v[to * n + c]!, g1 = lean(T, l, from, c, 1) * span * B.shape[0], g2 = -lean(T, l, to, c, -1) * span * B.shape[1]; let r1 = WEIGHT * g1, r2 = WEIGHT * g2;
    for (let k = 0; k < m; k++) { const y = v[B.at[k]! * n + c]! - y0 * B.a[k]! - y3 * (1 - B.a[k]!); r1 += B.b[k]! * y; r2 += B.c[k]! * y; } out[c * 2] = B.i11 * r1 + B.i12 * r2; out[c * 2 + 1] = B.i12 * r1 + B.i22 * r2;
  }
  let worst = 0; for (let k = 0; k < m; k++) { const j = B.at[k]!; for (let c = 0; c < n; c++) err[c] = v[from * n + c]! * B.a[k]! + v[to * n + c]! * (1 - B.a[k]!) + out[c * 2]! * B.b[k]! + out[c * 2 + 1]! * B.c[k]! - v[j * n + c]!; const e = off(l, j); if (e > worst) worst = e; } return Math.sqrt(worst);
}
/** Quadrat der Abweichung in `err`; bei Drehungen der wirkliche Winkel zwischen beiden Lagen, nicht die Summe der Achsen */
function off(l: Line, j: number): number { const { n } = l; let e = 0; for (let c = 0; c < n; c++) e += err[c]! * err[c]!; if (l.turn) e -= 2 * Math.sin(l.v[j * n]! * RAD) * err[1]! * err[2]!; return Math.max(0, e); }

const TOL: Partial<Record<Prop, number>> = { scale: 0.01, color: 0.02, opacity: 0.02, fov: 0.15, roll: 0.3 };
/** Rechnet in kleinen Schritten, damit die Oberfläche dazwischen weiterläuft; `keyPoses` macht dasselbe am Stück. */
export function* fitting(s: Sampled, o: FitOptions): Generator<void, Fit> {
  const long = s.tracks.reduce<Track | null>((a, t) => (t.prop !== 'visible' && t.keys.length > (a?.keys.length ?? 0) ? t : a), null); if (!long || long.keys.length < 2) return { tracks: structuredClone(s.tracks), poses: [0], worst: { deg: 0, m: 0, bone: '' } };
  // Gemeinsame Zeiten. Eine Schleife wird bis zu ihren Enden ergänzt und geschlossen, damit sie beim Neubeginn nicht springt.
  const times = long.keys.map((k) => k.t), end = o.dur ?? s.dur, head = o.loop && times[0]! > 1e-4, tail = o.loop && end - times[times.length - 1]! > 1e-4, gap = end - times[times.length - 1]! + times[0]!, T = Float64Array.from([...(head ? [0] : []), ...times, ...(tail ? [end] : [])]), N = T.length;
  const lines: Line[] = [], steps: Track[] = [];
  for (const track of s.tracks) {
    if (track.prop === 'visible') { steps.push({ ...track, keys: track.keys.filter((k, i) => !i || k.v[0]! >= 0.5 !== track.keys[i - 1]!.v[0]! >= 0.5).map((k) => ({ t: k.t, v: [...k.v], e: 'step' as const })) }); continue; } if (!track.keys.length) continue;
    const n = track.keys[0]!.v.length, v = new Float64Array(N * n), turn = track.prop === 'rot', tol = turn ? Math.min(o.deg, o.strict?.[track.bone] ?? o.deg) : track.prop === 'pos' ? o.m : TOL[track.prop] ?? 0.02, same = track.keys.length === times.length; for (let j = 0; j < times.length; j++) { const x = same ? track.keys[j]!.v : valuesAt(track.keys, times[j]!); for (let c = 0; c < n; c++) v[(j + (head ? 1 : 0)) * n + c] = x[c]!; }
    if (o.loop && N > 3) close(v, n, N, turn, head ? 1 : 0, tail ? N - 2 : N - 1, times[0]!, gap, T); let far = 0; for (let j = 1; j < N; j++) for (let c = 0; c < n; c++) far = Math.max(far, Math.abs(v[j * n + c]! - v[c]!)); lines.push({ track, n, v, tol, turn, moves: far > tol * 0.2 });
  }
  const live = lines.filter((l) => l.moves), must = [...new Set((o.must ?? []).map((t) => nearest(T, t)))].filter((i) => i > N * 0.06 && i < N - 1 - N * 0.06), secs = (N - 1) / o.fps, most = o.max ?? 8 + Math.max(0, Math.round((secs - 2) * 1.5)), least = o.min ?? 2;
  let poses = [0, N - 1]; if (live.length) { const cuts = split(N, must), all = new Set<number>([0, N - 1]); for (let k = 0; k + 1 < cuts.length; k++) { const a = cuts[k]!, b = cuts[k + 1]!, part = (b - a) / (N - 1); for (const i of yield* choose(T, live, a, b, must.filter((x) => x > a && x < b), Math.max(2, Math.round((least - 1) * part) + 1), Math.max(2, Math.round((most - 1) * part) + 1))) all.add(i); } poses = [...all].sort((a, b) => a - b); }
  // Kurven je Spur: an jeder Haltung ein Schlüssel, dazwischen weitere, wo es sonst nicht stimmt
  const tables = new Map<number, Basis[]>(), shapesOf = (a: number, b: number) => { const id = a * N + b; let l = tables.get(id); if (!l) tables.set(id, (l = SHAPES.map((x) => basis(T, a, b, x, N)))); return l; }, out: Track[] = [], buf = new Float64Array(8), best = new Float64Array(8);
  const fit = (l: Line, a: number, b: number): { e: number; h: Float64Array; shape: readonly [number, number] } => { let e = Infinity, shape = SHAPES[0]!; for (const B of shapesOf(a, b)) { const x = press(T, l, a, b, B, buf); if (x < e - 1e-9) { e = x; shape = B.shape; best.set(buf); if (e < l.tol * 0.25 || b - a < 3) break; } } return { e, h: best.slice(), shape }; };
  type Seg = { a: number; b: number; h: Float64Array; shape: readonly [number, number] };
  const refine = (l: Line, a: number, b: number): Seg[] => { const f = fit(l, a, b); if (f.e <= l.tol || b - a < 2) return [{ a, b, h: f.h, shape: f.shape }]; let at = (a + b) >> 1, low = Infinity; const step = Math.max(1, Math.floor((b - a) / 14)); for (let k = a + 1; k < b; k += step) { const e = Math.max(rough(T, l, a, k, tables, N), rough(T, l, k, b, tables, N)); if (e < low) { low = e; at = k; } } return [...refine(l, a, at), ...refine(l, at, b)]; };
  let worst = { deg: 0, m: 0, bone: '' }, share = 0;
  for (const l of lines) {
    const value = (j: number) => Array.from(l.v.subarray(j * l.n, j * l.n + l.n), round), segs = l.moves ? poses.slice(1).flatMap((b, i) => refine(l, poses[i]!, b)) : null, keys: Key[] = [];
    if (!segs) for (const j of poses) keys.push({ t: round(T[j]!), v: value(0) }); else { keys.push({ t: round(T[0]!), v: value(0) }); for (const g of segs) { const span = T[g.b]! - T[g.a]!, was = keys[keys.length - 1]!; was.e = 'bezier'; was.o = Array.from({ length: l.n }, (_, c): Handle => [round(span * g.shape[0]), round(g.h[c * 2]!)]); keys.push({ t: round(T[g.b]!), v: value(g.b), i: Array.from({ length: l.n }, (_, c): Handle => [-round(span * g.shape[1]), round(g.h[c * 2 + 1]!)]) }); } }
    out.push({ ...l.track, keys });
    // gemessen wird die fertige, gerundete Kurve
    let e2 = 0; for (let j = 0; j < N; j++) { const x = valuesAt(keys, T[j]!); for (let c = 0; c < l.n; c++) err[c] = x[c]! - l.v[j * l.n + c]!; e2 = Math.max(e2, off(l, j)); } const e = Math.sqrt(e2), deg = l.turn ? e : 0, m = l.track.prop === 'pos' ? e : 0; if (e / l.tol > share) { share = e / l.tol; worst = { ...worst, bone: l.track.bone }; } worst.deg = Math.max(worst.deg, deg); worst.m = Math.max(worst.m, m); yield;
  }
  return { tracks: [...out, ...steps], poses: poses.map((j) => round(T[j]!)), worst };
}
export function keyPoses(s: Sampled, o: FitOptions): Fit { const g = fitting(s, o); for (;;) { const r = g.next(); if (r.done) return r.value; } }

const nearest = (T: Float64Array, t: number) => { let at = 0; for (let j = 1; j < T.length; j++) if (Math.abs(T[j]! - t) < Math.abs(T[at]! - t)) at = j; return at; };
/** Schließt die Schleife: ergänzt die Ränder und verteilt den Rest, um den das Ende vom Anfang abweicht, je zur Hälfte auf das erste und das letzte Viertel. */
function close(v: Float64Array, n: number, N: number, turn: boolean, a: number, b: number, lead: number, gap: number, T: Float64Array) {
  for (let c = 0; c < n; c++) {
    /* ganze Umdrehungen bleiben: Ein Wirbel endet 360 Grad weiter */ const whole = turn ? 360 * Math.round((v[b * n + c]! - v[a * n + c]!) / 360) : 0, first = v[a * n + c]!, last = v[b * n + c]! - whole, k = gap > 1e-6 ? lead / gap : 0, seam = first + (last - first) * k;
    if (a > 0) v[c] = seam; if (b < N - 1) { v[(N - 1) * n + c] = seam + whole; continue; }
    const rest = v[c]! + whole - v[(N - 1) * n + c]!, span = (T[N - 1]! - T[0]!) * 0.25, ease = (x: number) => { const k = Math.max(0, x); return k * k * (3 - 2 * k); }; for (let j = 0; j < N; j++) v[j * n + c]! += (rest / 2) * (ease(1 - (T[N - 1]! - T[j]!) / span) - ease(1 - (T[j]! - T[0]!) / span));
  }
}
/** Teilt lange Bewegungen an Pflichtstellen oder gleichmäßig. */
function split(N: number, must: readonly number[]): number[] { const out = [0]; while (N - 1 - out[out.length - 1]! > CHUNK) { const a = out[out.length - 1]!, left = N - 1 - a, want = a + left / Math.ceil(left / CHUNK), near = must.filter((m) => Math.abs(m - want) < CHUNK * 0.15 && m > a).sort((x, y) => Math.abs(x - want) - Math.abs(y - want))[0]; out.push(near ?? Math.round(want)); } out.push(N - 1); return out; }
const tmp = new Float64Array(8);
function rough(T: Float64Array, l: Line, a: number, b: number, tables: Map<number, Basis[]>, N: number): number { const id = -(a * N + b) - 1; let B = tables.get(id); if (!B) tables.set(id, (B = SHAPES.slice(0, ROUGH).map((x) => basis(T, a, b, x, PROBES)))); let e = Infinity; for (const x of B) { e = Math.min(e, press(T, l, a, b, x, tmp)); if (e < l.tol * 0.5) break; } return e; }

/** Sucht die Zeiten, mit denen am wenigsten Schlüssel nötig sind: Für jeden möglichen Abschnitt wird gerechnet, was er kostet, dann die beste Kette gewählt. */
function* choose(T: Float64Array, live: readonly Line[], from: number, to: number, must: readonly number[], least: number, most: number): Generator<void, number[]> {
  const room = Math.max(3, Math.round((to - from) * 0.045)), stride = Math.max(1, Math.ceil((to - from) / 110)), spots = [...new Set([from, ...Array.from({ length: Math.floor((to - from) / stride) }, (_, i) => from + i * stride), ...must, to])].sort((a, b) => a - b), n = spots.length, held = new Set(must), cost = new Float64Array(n * n).fill(Infinity), tables = new Map<number, Basis[]>();
  for (let a = 0; a < n - 1; a++) {
    for (let b = a + 1; b < n; b++) {
      /* Zu dicht beieinander sind es keine zwei Haltungen */ let c = spots[b]! - spots[a]! < room && !(held.has(spots[a]!) && held.has(spots[b]!)) ? live.length * 6 : 0; for (const l of live) { const e = rough(T, l, spots[a]!, spots[b]!, tables, T.length) / l.tol; c += e * e < 0.5 ? 0.12 * e * e : e <= 1 ? 0.06 + (e * e - 0.5) * 0.3 : EXTRA * Math.min(40, Math.sqrt(e) - 0.6); } cost[a * n + b] = c; tables.clear(); if (held.has(spots[b]!)) break;
    } yield;
  }
  const deep = Math.max(most, must.length + 2) - 1, sum: Float64Array[] = [], came: Int32Array[] = []; let last = new Float64Array(n).fill(Infinity); last[0] = 0;
  for (let k = 0; k < deep; k++) { const next = new Float64Array(n).fill(Infinity), by = new Int32Array(n); for (let b = 1; b < n; b++) for (let a = 0; a < b; a++) { const c = last[a]! + cost[a * n + b]!; if (c < next[b]!) { next[b] = c; by[b] = a; } } sum.push(next); came.push(by); last = next; }
  let pick = deep - 1, low = Infinity; for (let k = 0; k < deep; k++) { const c = sum[k]![n - 1]! + (k + 1) * live.length * 0.25 + (k + 2 < least ? 1e6 : 0); if (c < low) { low = c; pick = k; } }
  const out = [to]; for (let k = pick, b = n - 1; k >= 0; k--) { b = came[k]![b]!; out.push(spots[b]!); } return out.reverse();
}
