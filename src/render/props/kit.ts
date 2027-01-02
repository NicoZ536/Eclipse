import type { PropKind } from '../../contracts/ids';
import { Rng } from '../../core/rng';
import { noise3 } from '../core/noise';
import type { Theme } from '../environment/theme';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { blade, box, ico, Part, tube, type V3 } from '../geo/Part';
import { flutter, lick, taut, type Move } from '../core/move';
import { capMarks, leafCap, shadeFrom } from './foliage';

/** Schnee- und Eisfarben der Winterrequisiten (./frost). In der Wüste liegt dort Sand, Zapfen und Eis entfallen */
const WINTER = new Set(['#e8eef5']), FROZEN = new Set(['#dcecf6', '#96bdd8', '#4c7199', '#a9cbe0']);
/** Werkzeugkasten eines Modellbauers: Geometrie, Farbwelt, Zufall. */
export class Kit {
  r: Rng; /** Winterrequisit ohne Eis und Zapfen (Spielarten ab THAWED) */ thaw = false; constructor(public g: Geo, public t: Theme, seed: number, public v: number) { this.r = new Rng(seed); }
  // ---- Anstriche
  stone(o: Partial<Paint> = {}): Paint { return { c: this.t.stone, lo: this.t.stoneLo, top: this.t.moss, topAmt: this.t.mossAmt * 0.75, vary: 0.2, edge: 0.55, surf: SURF.stone, ...o }; }
  rock(o: Partial<Paint> = {}): Paint { return { c: this.t.rock, lo: this.t.rockLo, top: this.t.moss, topAmt: this.t.mossAmt, vary: 0.16, edge: 0.5, surf: SURF.stone, ...o }; }
  wood(o: Partial<Paint> = {}): Paint { return { c: this.t.wood, lo: this.t.woodLo, vary: 0.22, edge: 0.4, surf: SURF.wood, ...o }; }
  bark(o: Partial<Paint> = {}): Paint { return { c: this.t.bark, lo: this.t.barkLo, top: this.t.moss, topAmt: this.t.mossAmt * 0.6, vary: 0.2, edge: 0.55, surf: SURF.wood, ...o }; }
  metal(o: Partial<Paint> = {}): Paint { return { c: this.t.metal, lo: '#1d1f26', vary: 0.12, edge: 0.8, surf: SURF.metal, ...o }; }
  cloth(o: Partial<Paint> = {}): Paint { return { c: this.t.cloth, lo: '#120f1c', vary: 0.1, edge: 0.2, surf: SURF.cloth, vivid: true, ...o }; }
  leaf(o: Partial<Paint> = {}): Paint { return { c: this.t.leafB, lo: this.t.leafLo, vary: 0.16, edge: 0, surf: SURF.foliage, noAo: true, gloss: 0.05, sway: 0.035, ...o }; }
  glow(c = this.t.glow, k = 1, o: Partial<Paint> = {}): Paint { return { c, lo: c, vary: 0.1, edge: 0, glow: k, ...o }; }
  bone(o: Partial<Paint> = {}): Paint { return { c: this.t.bone, lo: '#4a4132', vary: 0.12, edge: 0.4, surf: SURF.stone, ...o }; }
  // ---- Bausteine
  rnd(a: number, b: number) { return this.r.range(a, b); }
  add(p: Part, k: Paint): this { if (this.thaw && FROZEN.has(k.c)) return this; if (this.t.id === 'lightsands' && WINTER.has(k.c)) return this.add(p, { ...k, c: '#dab77a', lo: '#8a6250' }); /* aus Schnee wird Sand */ if (this.t.id === 'lightsands' && FROZEN.has(k.c)) return this; if (this.t.id === 'lightsands' && k.top && WINTER.has(k.top)) k = { ...k, top: '#dab77a' }; this.g.add(p, this.t.id === 'lightsands' && k.vivid !== false ? { ...k, vivid: true, rich: true } : k); return this; }
  /** alles, was fn anfügt, bewegt sich nach m (Teile mit eigener Bewegung behalten sie) */
  moving(m: Move, fn: () => void) { const o = this.g.motion; this.g.motion = m; fn(); this.g.motion = o; return this; }
  /** Funken (oder langsame Sporen) als kleine Rauten: steigen von (x, y, z) bis h auf, streuen um r und erlöschen. Zwei Dreiecke je Stück, eigener Lebenslauf auf der Grafikkarte. */
  sparks(n: number, x: number, y: number, z: number, o: { r?: number; h?: number; s?: number; c?: string; slow?: boolean; seed?: number } = {}) {
    const s = o.s ?? 0.07; for (let i = 0; i < n; i++) { const p = new Part(), a = i * 2.4 + (o.seed ?? 0), d = (o.r ?? 0.12) * Math.sqrt((i + 0.5) / n), q = s * (0.7 + ((i * 0.618) % 1) * 0.6), v = (u: number, w: number) => { p.vert(x + Math.sin(a) * d, y, z + Math.cos(a) * d); return [u * q, w * q]; }, r = v(0.5, 0), t = v(0, 1.3), l = v(-0.5, 0), b = v(0, -1.3); p.f.push(0, 1, 2, 2, 3, 0); for (const e of [r, t, l, l, b, r]) p.uv.push(...e);
      this.g.add(p, { ...this.glow(o.c ?? '#ffb840', 1), surf: SURF.air, noAo: true, move: { kind: o.slow ? 'spore' : 'spark', a: (o.r ?? 0.12) * 0.8 + 0.04, ph: (i * 0.618 + (o.seed ?? 0) * 0.17) % 1, d: (o.h ?? 1.2) * (0.75 + ((i * 0.377) % 1) * 0.5) } }); } return this;
  }
  /** Rauch als einzelne gezeichnete Schwaden: geschwungene, spitz auslaufende Striche mit Licht- und Schattenseite, die aufsteigen, sich strecken und vergehen. (x, y, z) = Austritt, h = Steighöhe, w = halbe Strichbreite. 32 Dreiecke je Schwade */
  smoke(x: number, y: number, z: number, h: number, w = 0.06, c = '#e6dfe0', lo = '#665c74') {
    const S = 8, n = Math.max(3, Math.round(h * 1.7)), air: Paint = { c, lo: c, vary: 0, edge: 0, noAo: true, glow: 0.12, surf: SURF.air, y0: y - 9, y1: y };
    for (let i = 0; i < n; i++) { const move: Move = { kind: 'smoke', a: w * (0.75 + ((i * 0.618) % 1) * 0.6), ph: i / n, d: h };
      for (const [c1, x0, x1] of [[c, -1, 0.1], [lo, 0.1, 1]] as const) { const p = new Part(); for (let j = 0; j < S; j++) { const b = p.v.length / 3, u = j / S, q = (j + 1) / S; for (let e = 0; e < 4; e++) p.vert(x, y, z); p.f.push(b, b + 1, b + 2, b, b + 2, b + 3); p.uv.push(x0, u, x1, u, x1, q, x0, u, x1, q, x0, q); } this.g.add(p, { ...air, c: c1, lo: c1, move }); } }
    // leeres Dreieck in Endhöhe: hält die Bildkugel groß genug, solange oben noch Schwaden stehen
    const e = new Part(); for (let q = 0; q < 3; q++) e.vert(x, y + h, z); e.f.push(0, 1, 2); e.uv.push(0, 0, 0, 0, 0, 0); this.g.add(e, { ...air, move: { kind: 'smoke', a: 0, d: h } }); return this;
  }
  /** verwitterter Quader; x/z Mitte, y Unterkante */
  block(w: number, h: number, d: number, x: number, y: number, z: number, k: Paint, o: { ry?: number; rx?: number; rz?: number; bevel?: number; rough?: number; segs?: number } = {}) {
    const p = box(w, h, d, o.bevel ?? 0.05, o.segs ?? 1); if (o.rough) p.rough(o.rough, 2.3, this.r.int(0, 999)); if (o.rx) p.rotX(o.rx); if (o.rz) p.rotZ(o.rz); if (o.ry) p.rotY(o.ry); this.g.add(p.move(x, y, z), k); return this;
  }
  /** Mauerwerk aus einzelnen Steinen entlang x; top(x) = Höhe der Abbruchkante */
  masonry(w: number, h: number, d: number, k: Paint, o: { x?: number; y?: number; z?: number; ry?: number; bh?: number; bw?: number; top?: (x: number) => number; hole?: (x: number, y: number) => boolean; jitter?: number } = {}) {
    const bh = o.bh ?? 0.42, bw = o.bw ?? 0.78, rows = Math.max(1, Math.round(h / bh)), H = h / rows, part = new Part(), j = o.jitter ?? 0.03;
    for (let r = 0; r < rows; r++) { let x = -w / 2 - (r % 2 ? bw * 0.5 : 0); while (x < w / 2 - 0.02) { let L = bw * this.rnd(0.8, 1.2); const a = Math.max(x, -w / 2); let b = Math.min(x + L, w / 2); if (w / 2 - b < 0.18) b = w / 2; x = b; L = b - a; if (L < 0.1) continue; const cx = (a + b) / 2, cy = r * H; if (o.top && cy + H * 0.5 > o.top(cx)) continue; if (o.hole?.(cx, cy + H / 2)) continue;
      part.add(box(L - 0.02, H - 0.02, d * this.rnd(0.93, 1.06), 0.045).rotZ(this.rnd(-1, 1) * j * 0.6).rotY(this.rnd(-1, 1) * j).rough(0.018, 3, r * 31 + (a * 10 | 0)).move(cx + this.rnd(-1, 1) * j * 0.3, cy, this.rnd(-1, 1) * j)); } }
    if (part.f.length) this.g.add(part.rotY(o.ry ?? 0).move(o.x ?? 0, o.y ?? 0, o.z ?? 0), k); return this;
  }
  /** lose Trümmer um einen Punkt */
  debris(n: number, r: number, k: Paint, s0 = 0.1, s1 = 0.32, x = 0, z = 0) { for (let i = 0; i < n; i++) { const a = this.rnd(0, 6.283), d = Math.sqrt(this.r.next()) * r, s = this.rnd(s0, s1); this.g.add(box(s * this.rnd(0.8, 1.6), s, s * this.rnd(0.8, 1.3), s * 0.18).rough(s * 0.15, 4, i).rotX(this.rnd(-0.4, 0.4)).rotY(a * 3).rotZ(this.rnd(-0.4, 0.4)).move(x + Math.sin(a) * d, -s * 0.2, z + Math.cos(a) * d), k); } return this; }
  /** verzweigter Ast; ruft leaf am Ende jeder Spitze auf */
  branch(p0: V3, dir: V3, len: number, rad: number, depth: number, k: Paint, o: { gnarl: number; up: number; split: number; sides?: number; tip?: (p: V3, d: V3, s: number) => void }): void {
    const n = depth > 1 ? 5 : 3, path: V3[] = [p0], radii = [rad]; let [x, y, z] = p0, [dx, dy, dz] = dir; const s = this.r.int(0, 999);
    for (let i = 1; i <= n; i++) { const g = o.gnarl; dx += (noise3(i * 0.9, s, 1) - 0.5) * g; dy += (noise3(i * 0.9, s, 2) - 0.5) * g * 0.6 + o.up * 0.12; dz += (noise3(i * 0.9, s, 3) - 0.5) * g; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const st = len / n; x += dx * st; y += dy * st; z += dz * st; path.push([x, y, z]); radii.push(rad * (1 - (i / n) * (depth ? 0.55 : 0.93))); }
    this.g.add(tube(path, radii, o.sides ?? (depth > 1 ? 7 : depth ? 5 : 4), 0.18, s), k);
    if (!depth) { o.tip?.([x, y, z], [dx, dy, dz], len); return; }
    for (let i = 0; i < o.split; i++) { const at = i ? path[Math.max(1, n - i)]! : path[n]!, a = this.rnd(0, 6.283) + i * 2.2, sp = this.rnd(0.55, 1); const d: V3 = [dx + Math.cos(a) * sp, dy * 0.7 + this.rnd(-0.1, 0.35), dz + Math.sin(a) * sp], l = Math.hypot(...d); this.branch(at, [d[0] / l, d[1] / l, d[2] / l], len * this.rnd(0.55, 0.75), radii[Math.max(1, n - i)]! * 0.72, depth - 1, k, o); }
  }
  /** Wolkige Laubmasse aus n/4 Schuppen (≈ 45 Dreiecke je Schuppe), die in Reihen wie Schindeln überlappen: helle, gezackte Ränder über schraffierten Mulden. size = Länge der Randblätter. core füllt das Innere dunkel. */
  clump(x: number, y: number, z: number, rx: number, ry: number, n: number, size: number, k: Paint, core = true) {
    const m = Math.max(3, Math.round(n / 4)), a0 = this.rnd(0, 6.283), rn = () => this.r.next(), marks = new Part(), C: number[][] = [], tops = m > 9 ? 2 : 1, mid = Math.round((m - tops) * (m < 6 ? 1 : 0.42));
    if (core) this.g.add(ico(1, 0).scale(rx * 0.66, ry * 0.62, rx * 0.66).move(x, y - ry * 0.15, z), { ...k, lo: '#000000', top: undefined, sway: 0, y0: y - ry, y1: y + ry * 5 });
    for (let i = 0; i < m; i++) { const row = i < tops ? 0 : i < tops + mid ? 1 : 2, c = row === 0 ? tops : row === 1 ? mid : m - tops - mid, q = row === 0 ? i : row === 1 ? i - tops : i - tops - mid, a = a0 + row * 0.9 + (q / c) * 6.283 + this.rnd(-0.16, 0.16), u = [0.95, 0.42, -0.22][row]! + this.rnd(-0.08, 0.08), d = row ? [0, 0.56, 0.74][row]! * this.rnd(0.92, 1.12) : tops > 1 ? 0.26 : 0.05;
      C.push([x + Math.sin(a) * d * rx, y + u * ry * 0.85, z + Math.cos(a) * d * rx, rx * [0.6, 0.52, 0.5][row]! * (m < 6 ? 1.2 : m > 9 ? 0.92 : 1.02) * this.rnd(0.9, 1.1), a, [0.12, 0.5, 0.72][row]! + this.rnd(-0.1, 0.1), row]); }
    C.forEach(([X, Y, Z, r, a, th, row], i) => { const h = Math.min(r! * 0.62, ry * 0.62), teeth = 2 * Math.max(4, Math.min(7, Math.round((r! * 6.283) / (size * 1.45)))), i0 = this.g.tone.length, lit = [1.12, 1, 0.86][row!]!;
      this.g.add(leafCap(r!, h, teeth, size * 0.85, this.r.int(0, 999)).rotX(th!).rotY(a!).move(X!, Y!, Z!), { top: this.t.leafB, topAmt: 0.22, smooth: true, ...k, vary: 0.05 });
      // Mulden: was unter dem Rand einer höheren Schuppe liegt, wird dicht schraffiert
      shadeFrom(this.g, i0, (px, py, pz) => { let o = 0; for (let j = 0; j < m; j++) { const c = C[j]!; if (j === i || c[1]! < Y! + 0.02) continue; const d = Math.hypot(px - c[0]!, pz - c[2]!) / c[3]!; if (py < c[1]! + 0.1) o = Math.max(o, Math.min(1, Math.max(0, (1.45 - d) * 2.2))); } return lit * (1 - 0.68 * o); });
      if (row! < 2 || i % 2) marks.add(capMarks(r!, h, row ? 3 : 5, Math.min(0.17, size * 0.46), rn).rotX(th!).rotY(a!).move(X!, Y!, Z!)); });
    this.g.add(marks, { c: '#0a0d1a', glow: 0.51, sway: k.sway, vary: 0, gloss: 0 }); return this;
  }
  /** Ranken, die an einer Fläche herabhängen */
  vine(x: number, y: number, z: number, len: number, k: Paint = this.leaf({ sway: 0 })) { const p = new Part(); for (let q = 0; q < len; q += 0.13) p.add(blade(0.16, 0.12, 1, 2).rotX(1.9).rotY(this.rnd(-1.2, 1.2)).move(x + Math.sin(q * 3) * 0.05, y - q, z)); this.g.add(p, { move: flutter(y, len, 0, x * 0.37 + y * 0.21, Math.min(0.07, 0.02 + len * 0.03)), ...k }); return this; }
  candle(x: number, y: number, z: number, h: number, lit = true) {
    this.g.add(tube([[x, y, z], [x, y + h, z]], [0.045, 0.038], 6), { c: '#d8cba4', lo: '#6b5c3e', surf: 0, vary: 0.08 }); if (lit) this.flame(x, y + h, z, 0.13); return this;
  }
  flame(x: number, y: number, z: number, s: number, c = this.t.warm) { this.g.add(ico(1, 0).scale(s * 0.34, s, s * 0.34).taper(-s, s, 1.2, 0.15).move(x, y + s * 0.9, z), { ...this.glow(c, 1, { flicker: true }), move: lick(y, s * 1.9, s * 0.3, x * 0.73 + z * 0.41, 0.75) }); return this; }
  chain(a: V3, b: V3, sag: number, k = this.metal()) { k = { move: taut(a, b, 0.012 + sag * 0.06), ...k }; const n = Math.max(4, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.17)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, ring: V3[] = []; for (let q = 0; q <= 6; q++) { const w = (q / 6) * 6.283; ring.push([Math.cos(w) * 0.05, Math.sin(w) * 0.09, 0]); } this.g.add(tube(ring, [0.018], 3).rotY(i % 2 ? 1.57 : 0).move(x, y, z), k); } return this; }
  /** Tuch: gewelltes Rechteck, oben befestigt; torn = ausgefranst. Weht wie flutter(y, h, ry, drapePh(x, z)). */
  drape(w: number, h: number, x: number, y: number, z: number, ry: number, k: Paint, torn = 0) {
    k = { move: flutter(y, h, ry, drapePh(x, z)), ...k };
    const p = new Part(), nx = 6, ny = 7, s = this.r.int(0, 999); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, q = j / ny, cut = torn ? noise3(u * 5, s, 0) * torn : (Math.abs(u - 0.5) * 2) ** 1.5 * -0.12 + 0.12; p.vert((u - 0.5) * w * (1 - q * 0.05), -q * h * (1 - cut * q), Math.sin(u * 9 + q * 2 + s) * 0.05 * (0.3 + q) + Math.sin(q * 4 + s) * 0.05); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; if (torn && noise3(i * 1.3, j * 0.9, s) > 1.02 - torn * 0.42 * (j / ny)) continue; p.quad(a, a + nx + 1, a + nx + 2, a + 1); } this.g.add(p.rotY(ry).move(x, y, z), { smooth: true, ...k }); return this;
  }
}
export const drapePh = (x: number, z: number) => x * 0.37 + z * 0.61;
export interface PropDef { /** Zahl unterschiedlicher Modelle */ n: number; /** kann Figuren verdecken → Sichtfenster */ tall?: boolean; build(k: Kit, v: number): void }
export const PropDefs = {} as Record<PropKind, PropDef>;
/** Baupläne für Zusatzmodelle, die mit einem nachgeladenen Teil kommen (./plans); wer sie anmeldet, liegt schon im Programm */ export const lateBuilds: Record<string, (k: Kit) => void> = {};
export const def = (kind: PropKind, n: number, build: PropDef['build'], tall = false) => { PropDefs[kind] = { n, build, tall }; };
