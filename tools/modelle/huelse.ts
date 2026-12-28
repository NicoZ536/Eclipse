/**
 * Bringt eine Röhre aus dem Generator (Beinschutz, Stiefel, Stulpe) auf das Nennmaß ihres Glieds, für das render/figures/gear/frames.ts rechnet. Die Vorlagen sind zu schmal, oval und laufen spitz zu.
 * Je Höhe wird die Grundfläche unter Riemen und Zier gemessen und auf die Haut gelegt; was darauf sitzt, behält seinen Abstand im Maßstab des Stücks.
 */
import type { Vec3 } from './angaben';

export interface Sleeve {
  limb: 'thigh' | 'shin' | 'fore';
  /** so viel der Vorlage bleibt, als Anteile ihrer Höhe von unten: schneidet lange Spitzen ab */ cut?: [number, number];
  /** Höhen im Rahmen des Glieds, auf die unterstes und oberstes Ende kommen (m) */ y: [number, number];
  /** Halbschale: Die Vorlage ist hinten offen und legt sich nur vorn um das Bein; so weit reicht sie nach jeder Seite (Grad) */ half?: number;
  /** Aufsatz über dem Rand (Kristalle, Horn, Federn): ab diesem Anteil der Höhe rückt alles so weit nach vorn (m), denn in der Vorlage steckt er dort, wo am Helden das Knie ist */ crown?: [from: number, z: number];
  /** Maßstab der Zier gegenüber der Röhre, Standard 1 */ relief?: number;
}
/** Haut im Nennmaß je Höhe unter dem Gelenk, dieselben Werte wie SKIN in frames.ts */
const SKIN = { fore: (y: number) => 0.056 + 0.036 * Math.min(0.03, y), thigh: (y: number) => 0.101 + 0.06 * Math.min(0.02, y), shin: (y: number) => (y > -0.34 ? 0.0655 + 0.045 * Math.min(0, y) : 0.0502 + (-0.34 - y) * 0.09) };
/** Schuh im Nennmaß, dieselben Werte wie FOOT in frames.ts */
const FOOT = { x: 0.064, z0: -0.08, z1: 0.205, top: -0.43, blend: 0.05 };
/** So hoch liegt die Röhre über der Haut (m) */
const OVER = { fore: 0.012, thigh: 0.02, shin: 0.02 };
const ROWS = 48, TURN = 32;
const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const middle = (l: number[], k: number) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * k)]!;

/** Verschiebt die Punkte (Dreiecksliste, Blick +z) und nennt die Dreiecke, die bleiben: Was abgeschnitten ist oder als Innenwand am Bein läge, fällt weg. */
export function sleeve(P: { [i: number]: number; length: number }, s: Sleeve): Uint32Array {
  let low = Infinity, high = -Infinity; for (let i = 1; i < P.length; i += 3) { low = Math.min(low, P[i]!); high = Math.max(high, P[i]!); }
  const [from, to] = (s.cut ?? [0, 1]).map((k) => low + (high - low) * k) as [number, number], k = (s.y[1] - s.y[0]) / (to - from), shin = s.limb === 'shin';
  for (let i = 1; i < P.length; i += 3) P[i] = s.y[0] + (P[i]! - from) * k;
  if (shin) { aim(P, s.y[0]); flatten(P, s.y[0]); }
  const top = s.crown ? s.y[0] + (low + (high - low) * s.crown[0] - from) * k : Infinity, kept = (f: number) => { const y = (P[f * 9 + 1]! + P[f * 9 + 4]! + P[f * 9 + 7]!) / 3; return y >= s.y[0] && y <= s.y[1]; }, faces = P.length / 9;
  if (s.half) return halfShell(P, s, kept, (s.half * Math.PI) / 180);
  // Zwischen den Ecken liegen auch bei dichten Vorlagen kaum 5 mm, die Ecken genügen zum Messen
  const bottom = shin ? FOOT.top : s.y[0], step = (s.y[1] - bottom) / ROWS, row = (y: number) => Math.min(ROWS - 1, Math.max(0, Math.floor((y - bottom) / step)));
  const points: number[][] = Array.from({ length: ROWS }, () => []); for (let f = 0; f < faces; f++) if (kept(f)) for (let c = 0; c < 3; c++) { const i = f * 9 + c * 3; if (P[i + 1]! >= bottom && P[i + 1]! < top) points[row(P[i + 1]!)]!.push(i); }
  /** äußerster Halbmesser je Winkel einer Scheibe */
  const rim = (list: number[], x: number, z: number, flat: number) => { const r = new Array<number>(TURN).fill(0); for (const i of list) { const dx = P[i]! - x, dz = (P[i + 2]! - z) * flat, t = Math.floor(((Math.atan2(dx, dz) / (2 * Math.PI) + 1) % 1) * TURN); r[t] = Math.max(r[t]!, Math.hypot(dx, dz)); } return r; };
  // Mitte je Scheibe: Gegenüberliegende Ränder sollen gleich weit sein; die Hälfte der Winkel mit Zier zählt nicht
  const mids = points.map((list) => {
    if (list.length < 30) return null; let x = middle(list.map((i) => P[i]!), 0.5), z = middle(list.map((i) => P[i + 2]!), 0.5);
    for (let n = 0; n < 12; n++) { const r = rim(list, x, z, 1), lean = (a: number) => { const off = [-3, -2, -1, 0, 1, 2, 3].flatMap((d) => { const p = r[(a + d + TURN) % TURN]!, q = r[(a + d + TURN / 2 + TURN) % TURN]!; return p && q ? [(p - q) / 2] : []; }); return off.length ? middle(off, 0.5) : 0; }; x += lean(TURN / 4) * 0.6; z += lean(0) * 0.6; }
    return [x, z] as const;
  });
  const known = mids.flatMap((m, i) => (m ? [[i, m[0], m[1]] as const] : [])); if (known.length < ROWS / 3) throw new Error('`sleeve`: Dort ist keine Röhre');
  /** Gerade durch die Mitten nach Theil und Sen: einzelne Ausreißer durch Schleifen und Federn ziehen sie nicht schief */
  const line = (e: 1 | 2) => { const slopes: number[] = []; known.forEach((a, i) => known.slice(i + 6).forEach((b) => slopes.push((b[e] - a[e]) / (b[0] - a[0])))); const m = middle(slopes, 0.5), c = middle(known.map((q) => q[e] - m * q[0]), 0.5); return (y: number) => c + m * ((y - bottom) / step - 0.5); };
  const cx = line(1), cz = line(2), at = (i: number) => bottom + (i + 0.5) * step;
  // Oval rund ziehen
  const wide: number[] = []; points.forEach((list, i) => { if (list.length < 30) return; const r = rim(list, cx(at(i)), cz(at(i)), 1), pair = (a: number) => r[a]! + r[(a + TURN / 2) % TURN]!; if (pair(0) && pair(TURN / 4)) wide.push(pair(TURN / 4) / pair(0)); }); const flat = middle(wide, 0.5);
  // Grundfläche: der schmale Teil des Umfangs, dann das Schmalste der Umgebung, damit Riemen und Reifen erhaben bleiben
  const raw = points.map((list, i) => { const r = rim(list, cx(at(i)), cz(at(i)), flat).filter((v) => v > 0); return r.length > TURN / 2 ? middle(r, 0.3) : 0; }), near = Math.round(0.035 / step);
  const around = (l: number[], i: number, n: number) => l.slice(Math.max(0, i - n), i + n + 1).filter((v) => v > 0);
  const filled = raw.map((_, i) => { for (let n = near; ; n++) { const l = around(raw, i, n); if (l.length) return Math.min(...l); if (n > ROWS) throw new Error('`sleeve`: Röhre ohne Fläche'); } }), base = filled.map((_, i) => { const l = around(filled, i, near); return l.reduce((a, b) => a + b, 0) / l.length; });
  const baseAt = (y: number) => { const t = Math.min(ROWS - 1, Math.max(0, (y - bottom) / step - 0.5)), i = Math.floor(t), j = Math.min(ROWS - 1, i + 1); return base[i]! + (base[j]! - base[i]!) * (t - i); };
  const skin = SKIN[s.limb], grow = middle(base.map((b, i) => (skin(at(i)) + OVER[s.limb]) / b), 0.5) * (s.relief ?? 1);
  // Sporn, Ring und Schnalle stehen über den Schuh hinaus und zählen nicht zu seinen Maßen
  const low3 = shin ? Array.from({ length: P.length / 3 }, (_, e) => e * 3).filter((e) => P[e + 1]! < FOOT.top - 0.02) : [], span = (e: 0 | 2, a: number, b: number) => { const l = low3.map((q) => P[q + e]!).sort((p, q) => p - q); return [l[Math.floor((l.length - 1) * a)] ?? 0, l[Math.floor((l.length - 1) * b)] ?? 1] as const; }, foot = [...span(0, 0.03, 0.97), ...span(2, 0.04, 0.998)];
  const keep = Uint32Array.from({ length: faces }, (_, f) => f).filter((f) => {
    if (!kept(f)) return false; let inner = P[f * 9 + 1]! < top;
    for (let c = 0; c < 3; c++) { const i = f * 9 + c * 3, y = P[i + 1]!; if ((shin && y < FOOT.top + 0.02) || Math.hypot(P[i]! - cx(y), (P[i + 2]! - cz(y)) * flat) > baseAt(y) * 0.93) inner = false; }
    if (!inner) return true;
    const [ax, az, bx, bz, qx, qz] = [0, 1, 2].flatMap((c) => [P[f * 9 + c * 3]!, P[f * 9 + c * 3 + 2]!]) as [number, number, number, number, number, number], [ay, by, qy] = [1, 4, 7].map((e) => P[f * 9 + e]!) as Vec3;
    const nx = (by - ay) * (qz - az) - (bz - az) * (qy - ay), nz = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax); return nx * ((ax + bx + qx) / 3 - cx(ay)) + nz * ((az + bz + qz) / 3 - cz(ay)) > 0; // Innenwand zeigt zur Achse
  });
  for (let i = 0; i < P.length; i += 3) {
    if (P[i + 1]! >= top) { P[i] = (P[i]! - cx(top)) * grow; P[i + 2] = (P[i + 2]! - cz(top)) * grow + s.crown![1]; continue; } // starr, sonst bläht es sich zur Röhre auf
    const y = P[i + 1]!, dx = P[i]! - cx(y), dz = (P[i + 2]! - cz(y)) * flat, r = Math.hypot(dx, dz) || 1e-9, b = baseAt(y), over = r - b, far = Math.max(0.01, skin(y) + OVER[s.limb] + over * grow), t = shin ? ease((FOOT.top + FOOT.blend - y) / FOOT.blend) : 0;
    const x = (dx / r) * far, z = (dz / r) * far; if (!t) { P[i] = x; P[i + 2] = z; continue; }
    const fx = ((P[i]! - foot[0]!) / (foot[1]! - foot[0]!) - 0.5) * 2 * FOOT.x, fz = FOOT.z0 + ((P[i + 2]! - foot[2]!) / (foot[3]! - foot[2]!)) * (FOOT.z1 - FOOT.z0); P[i] = x + (fx - x) * t; P[i + 2] = z + (fz - z) * t;
  }
  return keep;
}
/** Stellt den Schuh platt auf den Boden: Unter einem Absatz mit Hohlraum schaute sonst die Ferse des Körpers hervor */
function flatten(P: { [i: number]: number; length: number }, sole: number) {
  const SLICES = 14; let back = Infinity, front = -Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 1]! < FOOT.top) { back = Math.min(back, P[i + 2]!); front = Math.max(front, P[i + 2]!); }
  const at = (z: number) => Math.min(SLICES - 1, Math.max(0, ((z - back) / (front - back)) * SLICES - 0.5)), low = new Array<number>(SLICES).fill(FOOT.top); for (let i = 0; i < P.length; i += 3) if (P[i + 1]! < FOOT.top) { const r = Math.round(at(P[i + 2]!)); low[r] = Math.min(low[r]!, P[i + 1]!); }
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1]!; if (y >= FOOT.top) continue; const r = at(P[i + 2]!), r0 = Math.floor(r), l = low[r0]! + (low[Math.min(SLICES - 1, r0 + 1)]! - low[r0]!) * (r - r0); if (l < FOOT.top - 0.02) P[i + 1] = Math.max(sole, FOOT.top - ((FOOT.top - y) / (FOOT.top - l)) * (FOOT.top - sole)); }
}
/** Dreht einen Stiefel, der schräg im Bild steht, mit der Spitze nach vorn */
function aim(P: { [i: number]: number; length: number }, sole: number) {
  const mean = (lo: number, hi: number) => { let x = 0, z = 0, n = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1]! > sole + lo && P[i + 1]! < sole + hi) { x += P[i]!; z += P[i + 2]!; n++; } return [x / (n || 1), z / (n || 1)] as const; };
  const foot = mean(0, 0.06), leg = mean(0.14, 0.3), a = Math.atan2(foot[0] - leg[0], foot[1] - leg[1]); if (Math.abs(a) < 0.14 || Math.abs(a) > 1.2) return;
  const c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < P.length; i += 3) { const x = P[i]!, z = P[i + 2]!; P[i] = x * c - z * n; P[i + 2] = x * n + z * c; }
}

/** Legt eine Halbschale um das Glied: Ihre Innenseite trägt keine Zier und wird zur Haut, die Breite wird zum Winkel */
function halfShell(P: { [i: number]: number; length: number }, s: Sleeve, kept: (f: number) => boolean, reach: number): Uint32Array {
  const COLS = 24, faces = P.length / 9, step = (s.y[1] - s.y[0]) / ROWS, row = (y: number) => Math.min(ROWS - 1, Math.max(0, (y - s.y[0]) / step - 0.5));
  const left = new Array<number>(ROWS).fill(Infinity), right = new Array<number>(ROWS).fill(-Infinity), each = (fn: (i: number, r: number) => void) => { for (let f = 0; f < faces; f++) if (kept(f)) for (let c = 0; c < 3; c++) { const i = f * 9 + c * 3; fn(i, Math.round(row(P[i + 1]!))); } };
  each((i, r) => { left[r] = Math.min(left[r]!, P[i]!); right[r] = Math.max(right[r]!, P[i]!); });
  const soft = (l: number[]) => l.map((_, r) => middle(l.slice(Math.max(0, r - 4), r + 5).filter(Number.isFinite), 0.5)), lo = soft(left), hi = soft(right);
  const u = (i: number) => { const r = Math.round(row(P[i + 1]!)); return Math.min(1, Math.max(-1, (2 * P[i]! - lo[r]! - hi[r]!) / (hi[r]! - lo[r]!))); };
  const back = Array.from({ length: ROWS }, () => new Array<number>(COLS + 1).fill(Infinity)); each((i, r) => { const c = Math.round(((u(i) + 1) / 2) * COLS); back[r]![c] = Math.min(back[r]![c]!, P[i + 2]!); });
  // über die Nachbarn mitteln, leere Felder füllen sich dabei
  const inner = back.map((_, r) => Array.from({ length: COLS + 1 }, (_, c) => { for (let n = 1; n < ROWS; n++) { const l = back.slice(Math.max(0, r - n), r + n + 1).flatMap((q) => q.slice(Math.max(0, c - 1), c + 2)).filter(Number.isFinite); if (l.length > 3) return middle(l, 0.3); } throw new Error('`sleeve`: Halbschale ohne Innenseite'); }));
  const innerAt = (i: number) => { const r = row(P[i + 1]!), c = ((u(i) + 1) / 2) * COLS, r0 = Math.floor(r), c0 = Math.floor(c), r1 = Math.min(ROWS - 1, r0 + 1), c1 = Math.min(COLS, c0 + 1), a = r - r0, b = c - c0; return (inner[r0]![c0]! * (1 - b) + inner[r0]![c1]! * b) * (1 - a) + (inner[r1]![c0]! * (1 - b) + inner[r1]![c1]! * b) * a; };
  const skin = SKIN[s.limb], grow = middle(lo.map((l, r) => (2 * Math.sin(Math.min(reach, Math.PI / 2)) * skin(s.y[0] + r * step)) / (hi[r]! - l)), 0.5) * (s.relief ?? 1);
  const keep = Uint32Array.from({ length: faces }, (_, f) => f).filter((f) => {
    if (!kept(f)) return false; const [a, b, c] = [f * 9, f * 9 + 3, f * 9 + 6] as [number, number, number], nz = (P[b]! - P[a]!) * (P[c + 1]! - P[a + 1]!) - (P[b + 1]! - P[a + 1]!) * (P[c]! - P[a]!);
    return nz > 0 || [a, b, c].some((i) => (P[i + 2]! - innerAt(i)) * grow > 0.006);
  });
  const next = new Float64Array(P.length); for (let i = 0; i < P.length; i += 3) { const a = u(i) * reach, r = skin(P[i + 1]!) + Math.max(0, P[i + 2]! - innerAt(i)) * grow; next[i] = Math.sin(a) * r; next[i + 1] = P[i + 1]!; next[i + 2] = Math.cos(a) * r; }
  for (let i = 0; i < P.length; i++) P[i] = next[i]!;
  return keep;
}
