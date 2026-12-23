import { hash2, Rng } from '../../../core/rng';
import type { EnvCtx, Placed } from '../types';

/** Räumliches Raster mit Radien: Poisson-Abstände und Freihalteflächen. */
export class Spacing {
  private cells = new Map<number, number[]>(); private big: number[] = [];
  constructor(private size = 3) {}
  private key(x: number, z: number) { return Math.floor(x / this.size) + 64 + (Math.floor(z / this.size) + 64) * 4096; }
  add(x: number, z: number, r: number) { if (r > this.size) { this.big.push(x, z, r); return; } const k = this.key(x, z); let c = this.cells.get(k); if (!c) this.cells.set(k, (c = [])); c.push(x, z, r); }
  /** Abstand zu allen eingetragenen Kreisen mindestens r + deren Radius */
  free(x: number, z: number, r: number): boolean {
    const n = Math.ceil((r + this.size) / this.size), hit = (c: number[]) => { for (let i = 0; i < c.length; i += 3) { const dx = c[i]! - x, dz = c[i + 1]! - z, d = r + c[i + 2]!; if (dx * dx + dz * dz < d * d) return true; } return false; };
    if (hit(this.big)) return false;
    for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) { const c = this.cells.get(this.key(x + dx * this.size, z + dz * this.size)); if (c && hit(c)) return false; }
    return true;
  }
}

/** Arbeitszustand eines Randaufbaus: Zufall, Freihalteflächen, Kurzschreibweisen. */
export class BorderKit {
  readonly r: Rng; /** Requisiten, Tore und Objekte der Karte */ readonly keep = new Spacing(4); private readonly end: number = Infinity;
  constructor(readonly c: EnvCtx, /** Innenraum hinter einer vereisten Tür: Dort streut keine Landschaft */ hall?: { z: number }) { if (hall) this.end = Math.floor(hall.z - 26) * c.map.w;
    const m = c.map; this.r = new Rng(hash2(m.seed, 0x51ab));
    for (const p of m.props) this.keep.add(p.x, p.z, p.kind.startsWith('b_') ? 4.6 : Math.max(0.5, p.collide));
    for (const i of m.interactables) this.keep.add(i.x, i.z, i.kind === 'building' ? 3 : i.kind === 'ice_door' ? 1.9 : Math.max(0.8, i.radius * 0.7));
    for (const g of m.gates) for (let t = -g.len / 2; t <= g.len / 2; t += 1) this.keep.add(g.x + Math.cos(g.rot) * t, g.z - Math.sin(g.rot) * t, 0.7);
  }
  sd(x: number, z: number) { return this.c.field.sdAt(x, z); }
  /** Einheitsvektor in die Füllung hinein */
  grad(x: number, z: number, e = 0.8): [number, number] { const f = this.c.field, a = f.sdAt(x + e, z) - f.sdAt(x - e, z), b = f.sdAt(x, z + e) - f.sdAt(x, z - e), l = Math.hypot(a, b); return l < 1e-4 ? [0, 1] : [a / l, b / l]; }
  /** Drehung, bei der die Modellvorderseite (+Z) zur begehbaren Fläche zeigt */
  facing(x: number, z: number, e = 0.8) { const [a, b] = this.grad(x, z, e); return Math.atan2(-a, -b); }
  /** Größte Höhe, die an dieser Stelle keine begehbare Fläche verdeckt: die Kamera blickt fest von +x+z her, 55° geneigt. */
  headroom(x: number, z: number) { for (let d = 0.8; d < 8; d += 0.8) if (this.sd(x - d * 0.707, z - d * 0.707) < -0.25) return 0.7 + d * 1.35; return 99; }
  place(kind: string, x: number, z: number, o: Partial<Placed> = {}) { this.c.place({ kind, variant: this.r.int(0, 999), x, z, rot: this.r.range(0, 6.283), ...o }); }
  /** Alle Füllungszellen einer Art mit Randabstand in [a, b), deterministisch gemischt */
  cells(fill: number, a: number, b: number): { x: number; z: number; s: number }[] {
    const { w, sd, near } = this.c.field, solid = this.c.map.solid, o: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < Math.min(sd.length, this.end); i++) if (near[i] === fill && solid[i] && sd[i]! >= a && sd[i]! < b) o.push({ x: (i % w) + 0.5, z: ((i / w) | 0) + 0.5, s: sd[i]! });
    return this.r.shuffle(o);
  }
  /** Poisson-Streuung: je Zelle ein Versuch; radius(s) = halber Mindestabstand, put liefert false zum Verwerfen */
  scatter(cells: { x: number; z: number; s: number }[], sp: Spacing, radius: (s: number) => number, chance: number, put: (x: number, z: number, s: number) => boolean | void, keep = 0.6) {
    for (const c of cells) {
      if (this.r.next() > chance) continue; const x = c.x + this.r.range(-0.5, 0.5), z = c.z + this.r.range(-0.5, 0.5), rad = radius(c.s);
      if (!sp.free(x, z, rad) || !this.keep.free(x, z, keep)) continue; if (put(x, z, this.sd(x, z)) !== false) sp.add(x, z, rad);
    }
  }
}

export interface Contour { pts: [number, number][]; closed: boolean }
/** Höhenlinie sd = iso als orientierte Züge (Füllung liegt auf der Seite (-dz, dx)). Marching Squares auf den Zellmitten. */
export function contours(c: EnvCtx, iso: number): Contour[] {
  const { w, h, sd } = c.field, next = new Map<number, number>(), pos = new Map<number, [number, number]>(), into = new Set<number>();
  const v = (x: number, z: number) => (sd[z * w + x] ?? 40) - iso, H = (x: number, z: number) => (z * w + x) * 2, V = (x: number, z: number) => (z * w + x) * 2 + 1;
  const edge = (id: number) => { let p = pos.get(id); if (!p) { const i = id >> 1, x = i % w, z = (i / w) | 0; if (id & 1) { const a = v(x, z), b = v(x, z + 1); p = [x + 0.5, z + 0.5 + a / (a - b)]; } else { const a = v(x, z), b = v(x + 1, z); p = [x + 0.5 + a / (a - b), z + 0.5]; } pos.set(id, p); } return p; };
  const link = (a: number, b: number) => { next.set(a, b); into.add(b); edge(a); edge(b); };
  for (let z = 0; z < h - 1; z++) for (let x = 0; x < w - 1; x++) {
    const a = v(x, z) > 0, b = v(x + 1, z) > 0, d = v(x + 1, z + 1) > 0, e = v(x, z + 1) > 0, k = (a ? 1 : 0) | (b ? 2 : 0) | (d ? 4 : 0) | (e ? 8 : 0); if (!k || k === 15) continue;
    const T = H(x, z), R = V(x + 1, z), B = H(x, z + 1), L = V(x, z);
    // Umlaufsinn einheitlich: Füllung bei (-dz, dx)
    switch (k) { case 1: link(T, L); break; case 2: link(R, T); break; case 3: link(R, L); break; case 4: link(B, R); break; case 5: link(T, L); link(B, R); break; case 6: link(B, T); break; case 7: link(B, L); break;
      case 8: link(L, B); break; case 9: link(T, B); break; case 10: link(R, T); link(L, B); break; case 11: link(R, B); break; case 12: link(L, R); break; case 13: link(T, R); break; case 14: link(L, T); break; }
  }
  const out: Contour[] = [], used = new Set<number>(); const walk = (s: number, closed: boolean) => { const pts: [number, number][] = []; let i: number | undefined = s; while (i !== undefined && !used.has(i)) { used.add(i); pts.push(edge(i)); i = next.get(i); } if (pts.length > 2) out.push({ pts, closed }); };
  for (const s of next.keys()) if (!into.has(s)) walk(s, false); for (const s of next.keys()) if (!used.has(s)) walk(s, true); return out;
}
/** Douglas-Peucker */
export function simplify(p: [number, number][], eps: number): [number, number][] {
  if (p.length < 3) return p.slice(); const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st: [number, number][] = [[0, p.length - 1]];
  while (st.length) { const [a, b] = st.pop()!, A = p[a]!, B = p[b]!, dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz); let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const q = p[i]!, d = l < 1e-6 ? Math.hypot(q[0] - A[0], q[1] - A[1]) : Math.abs((q[0] - A[0]) * dz - (q[1] - A[1]) * dx) / l; if (d > m) { m = d; k = i; } } if (m > eps) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
}
/** Kontur in Abschnitte gleicher Füllung zerlegen */
export function runsOf(c: EnvCtx, line: Contour, fill: number): Contour[] {
  const n = line.pts.length, ok = line.pts.map((p, i) => { const q = line.pts[(i + 1) % n]!, o = line.pts[(i + n - 1) % n]!, dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1; return c.field.fillAt(p[0] - (dz / l) * 0.8, p[1] + (dx / l) * 0.8) === fill; });
  if (ok.every(Boolean)) return [line]; const out: Contour[] = []; const st = line.closed ? ok.indexOf(false) : 0; let cur: [number, number][] = [];
  for (let k = 0; k < n; k++) { const i = (st + k) % n; if (ok[i]) cur.push(line.pts[i]!); else { if (cur.length > 2) out.push({ pts: cur, closed: false }); cur = []; } } if (cur.length > 2) out.push({ pts: cur, closed: false }); return out;
}
/** Gleichabständige Punkte entlang eines Zugs mit Laufrichtung */
export function* along(line: Contour, step: () => number): Generator<{ x: number; z: number; dx: number; dz: number; d: number }> {
  const p = line.closed ? [...line.pts, line.pts[0]!] : line.pts; let next = step() * 0.5, d = 0;
  for (let i = 0; i < p.length - 1; i++) { const a = p[i]!, b = p[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; while (next <= d + l) { const t = (next - d) / l; yield { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, d: next }; next += Math.max(0.2, step()); } d += l; }
}
