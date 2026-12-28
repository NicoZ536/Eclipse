import { lick, rise, spread, swing, taut, type Move } from '../core/move';
import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, tube, type V3 } from '../geo/Part';
import type { Kit } from './kit';
import { stud } from './wear';

/** Bausteine für Licht- und Magiemodelle: Kristallsplitter, Flammenzungen, Runen, schwere Ketten, Schmiedeteile. */

/** Drei Flächentöne eines geschliffenen Körpers; der harte Wechsel macht die Facetten lesbar. */
export type Facets = [lit: Paint, mid: Paint, dark: Paint];
const surf = { surf: SURF.plain, vary: 0.1, edge: 0.3 };
/** Glanzlicht wandert von Facette zu Facette nach oben */
const facet = (a: number): Move => ({ kind: 'shine', a, d: 0.55, ph: (x, y, z, nx, _ny, nz) => y * 0.3 + nx * 0.28 + nz * 0.19 + (x + z) * 0.15 });
export const gem = (light: string, main: string, deep: string, g = 1): Facets => [
  { c: light, lo: main, vivid: true, glow: 0.46 * g, noAo: true, move: facet(Math.min(0.6, 0.6 * g)), ...surf }, { c: main, lo: deep, vivid: true, glow: 0.4 * g, move: facet(Math.min(0.5, 0.5 * g)), ...surf }, { c: deep, lo: deep, vivid: true, glow: 0.2 * g, move: facet(Math.min(0.35, 0.35 * g)), ...surf }];
export const BLUE_GEM = gem('#c8f2ff', '#3f9cff', '#1f4fc0'), VIOLET_GEM = gem('#efd4ff', '#a24dff', '#5a22b8');
/** blasser, nicht leuchtender Kristall des Abgrunds; dort trägt nur Magenta Licht */
export const PALE_GEM = gem('#d2c8dc', '#94889f', '#4d4460', 0.12), MAGENTA_GEM = gem('#ffd8f6', '#c94cc8', '#5c1f78');
/** schwarzes Glas mit Papierglanz auf den hellen Flächen */
export const glassFacets = (tint = '#6a5f7c', deep = '#17161c'): Facets => [{ c: tint, lo: deep, gloss: 0.9, ...surf, edge: 0.7 }, { c: deep, lo: '#0b0b0d', vivid: true, gloss: 0.9, ...surf, edge: 0.9 }, { c: '#0e0d11', lo: '#0b0b0d', vivid: true, gloss: 0.6, ...surf, edge: 0.9 }];

export interface ShardOpts { x?: number; y?: number; z?: number; /** Neigung */ tilt?: number; /** Neigungsrichtung */ dir?: number; sides?: number; /** Schulterhöhe 0..1 */ sh?: number; /** Fußradius als Faktor */ foot?: number; /** untere Spitze (schwebend), Länge als Faktor der Höhe */ under?: number; /** seitliche Abflachung */ flat?: number }
/** Kristallsplitter: Fuß, Schulterkranz, außermittige Spitze; Seiten reihum in drei Tönen. */
export function shard(k: Kit, h: number, r: number, f: Facets, o: ShardOpts = {}) {
  const n = o.sides ?? 6, sh = o.sh ?? k.rnd(0.58, 0.76), parts = [new Part(), new Part(), new Part()], off = k.rnd(0, 6.28), A: V3[] = [], B: V3[] = [], foot = o.foot ?? 0.72;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + off + k.rnd(-0.16, 0.16), q = r * k.rnd(0.84, 1.12), s = h * sh * k.rnd(0.9, 1.08); A.push([Math.sin(a) * q * foot, 0, Math.cos(a) * q * foot]); B.push([Math.sin(a) * q, s, Math.cos(a) * q]); }
  const tip: V3 = [k.rnd(-0.35, 0.35) * r, h, k.rnd(-0.35, 0.35) * r], low: V3 = [0, -h * (o.under ?? 0), 0], tone = [0, 1, 2, 1, 0, 2, 1];
  const tri = (p: Part, a: V3, b: V3, c: V3) => p.tri(p.vert(...a), p.vert(...b), p.vert(...c));
  for (let i = 0; i < n; i++) { const m = (i + 1) % n, p = parts[tone[i % 7]!]!, q = parts[(tone[i % 7]! + 2) % 3]!; tri(p, A[i]!, A[m]!, B[m]!); tri(p, A[i]!, B[m]!, B[i]!); tri(q, B[i]!, B[m]!, tip); if (o.under) tri(q, A[m]!, A[i]!, low); }
  const t = o.tilt ?? 0, d = o.dir ?? 0;
  parts.forEach((p, i) => { if (!p.f.length) return; p.autoUV(); if (o.flat) p.scale(1, 1, o.flat); p.rotX(t).rotY(d).move(o.x ?? 0, o.y ?? 0, o.z ?? 0); k.add(p, f[i]!); });
}
/** Splittergruppe: Hauptkristall, geneigter Kranz, kleine Sprosse, heller Kern am Fuß. */
export function cluster(k: Kit, f: Facets, core: string, o: { h: number; r: number; n: number; spread: number; x?: number; z?: number }, side: Facets = f) {
  const X = o.x ?? 0, Z = o.z ?? 0; shard(k, o.h, o.r, f, { x: X, y: -0.05, z: Z, tilt: k.rnd(-0.08, 0.08), dir: k.rnd(0, 6) });
  for (let i = 0; i < o.n; i++) { const a = (i / o.n) * 6.283 + k.rnd(-0.35, 0.35), big = i % 2 === 0, h = o.h * (big ? k.rnd(0.5, 0.74) : k.rnd(0.24, 0.42)), d = o.spread * (big ? 0.62 : 1); shard(k, h, o.r * (big ? 0.68 : 0.46), side, { x: X + Math.sin(a) * d, y: -0.06, z: Z + Math.cos(a) * d, tilt: (big ? 0.34 : 0.62) * k.rnd(0.8, 1.2), dir: a, sides: big ? 6 : 5 }); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6; k.add(ico(o.r * 0.42, 0).scale(1, 0.8, 1).move(X + Math.sin(a) * o.spread * 0.55, 0.05, Z + Math.cos(a) * o.spread * 0.55), k.glow(core)); }
}

/** Flammenzungen als gestochene Bänder: heller Fuß, Glut, rote Spitze. n = Zungen im Kranz. */
export function flames(k: Kit, x: number, y: number, z: number, h: number, r: number, n = 5, tone: [string, string, string] = ['#ffbe48', '#f77414', '#cf2c08']) {
  const cols = tone.map((c, i) => k.glow(c, [0.68, 0.6, 0.58][i]!, { flicker: true }));
  for (let i = 0; i <= n; i++) {
    const main = i === n, a = (i / n) * 6.283 + k.rnd(-0.3, 0.3), H = main ? h : h * k.rnd(0.42, 0.74), R = main ? r * 0.56 : r * k.rnd(0.26, 0.36), d = main ? 0 : r * 0.72, s = k.rnd(0, 6), S = 5, move = lick(y, H, H * 0.12 + R * 0.2, i * 0.37 + x * 0.2 + z * 0.3);
    const prof: [number, number][] = [[0.6, 0], [1, 0.2], [0.8, 0.44], [0.42, 0.72], [0, 1]];
    for (let b = 0; b < 3; b++) { const seg = b === 0 ? prof.slice(0, 3) : b === 1 ? prof.slice(2, 4) : prof.slice(3); const p = lathe(seg.map(([q, t]) => [q * R, t * H] as [number, number]), S, 0, false);
      p.map((px, py, pz) => { const t = py / H, c = Math.sin(t * 3.6 + s) * R * 0.85 * t; return [px + c + (main ? 0 : Math.sin(a) * (0.1 - t * 0.14) * r * 3 * t), py, pz + Math.cos(t * 3 + s) * R * 0.6 * t]; }); k.add(p.move(x + Math.sin(a) * d, y, z + Math.cos(a) * d), { ...cols[b]!, move }); }
  }
  k.sparks(Math.min(5, n - 1), x, y + h * 0.4, z, { r: r * 0.8, h: h * 1.5, s: 0.055 + r * 0.04, c: tone[0], seed: x + z });
}
/** Glutbett: dunkle Brocken über leuchtendem Grund */
export function coals(k: Kit, x: number, y: number, z: number, r: number, n = 9) {
  k.add(lathe([[r, 0], [r * 0.6, r * 0.16], [0, r * 0.22]], 9).move(x, y, z), k.glow('#f0520e', 0.56, { flicker: true, move: spread(0.4, 0.9, x, z, 1.4) }));
  for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * Math.sqrt((i + 0.5) / n) * 0.85, s = r * k.rnd(0.18, 0.27); k.add(ico(s, 0).rough(s * 0.3, 5, i).scale(1.2, 0.75, 1).rotY(a).move(x + Math.sin(a) * d, y + r * 0.16, z + Math.cos(a) * d), { c: '#5a4a46', lo: '#0b0807', vary: 0.3, edge: 0.4 }); }
}

/** Strichlisten der Runen im Feld 0..1 × 0..1,5 */
const GLYPHS = [[0.2, 0, 0.2, 1.5, 0.2, 1.4, 0.85, 1, 0.85, 1, 0.2, 0.7], [0.5, 0, 0.5, 1.5, 0.05, 1.05, 0.5, 1.5, 0.95, 1.05, 0.5, 1.5], [0.15, 0, 0.15, 1.5, 0.85, 0, 0.85, 1.5, 0.15, 1, 0.85, 0.5], [0.5, 0, 0.5, 1.5, 0.1, 0.55, 0.9, 0.95], [0.1, 0.1, 0.9, 1.4, 0.1, 1.4, 0.9, 0.1], [0.5, 1.5, 0.05, 0.75, 0.05, 0.75, 0.5, 0, 0.5, 0, 0.95, 0.75, 0.95, 0.75, 0.5, 1.5], [0.2, 0, 0.2, 1.5, 0.2, 1.45, 0.9, 1.05, 0.2, 0.95, 0.9, 0.55], [0.85, 1.5, 0.15, 0.95, 0.15, 0.95, 0.85, 0.55, 0.85, 0.55, 0.15, 0]];
/** ebener Strich in der x/y-Ebene, Vorderseite +z */
export function stroke(p: Part, x1: number, y1: number, x2: number, y2: number, w: number, z: number) {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, ux = (dx / l) * w * 0.5, uy = (dy / l) * w * 0.5; x1 -= ux; y1 -= uy; x2 += ux; y2 += uy;
  p.quad(p.vert(x1 + uy, y1 - ux, z), p.vert(x2 + uy, y2 - ux, z), p.vert(x2 - uy, y2 + ux, z), p.vert(x1 - uy, y1 + ux, z));
}
/** Runenzeile/-spalte: gibt Leuchtstriche und breitere dunkle Vertiefung getrennt zurück. */
export interface Carving { lit: Part; cut: Part }
export const carving = (): Carving => ({ lit: new Part(), cut: new Part() });
export function rune(c: Carving, id: number, x: number, y: number, h: number, z: number, w = 0.06) {
  const g = GLYPHS[((id % GLYPHS.length) + GLYPHS.length) % GLYPHS.length]!, s = h / 1.5; for (let i = 0; i < g.length; i += 4) { const a: [number, number, number, number] = [x + (g[i]! - 0.5) * s, y + g[i + 1]! * s, x + (g[i + 2]! - 0.5) * s, y + g[i + 3]! * s]; stroke(c.cut, ...a, w * 2.1, z); stroke(c.lit, ...a, w, z + 0.012); }
}
/** Kreisbogen aus Strichen */
export function arc(c: Carving, x: number, y: number, r: number, a0: number, a1: number, z: number, w = 0.06, n = 12) {
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, q: [number, number, number, number] = [x + Math.sin(a) * r, y + Math.cos(a) * r, x + Math.sin(b) * r, y + Math.cos(b) * r]; stroke(c.cut, ...q, w * 1.9, z); stroke(c.lit, ...q, w, z + 0.012); }
}
/** Gravur mit gemeinsamer Verformung auf den Stein bringen; both = auch gespiegelt auf die Rückseite */
export function applyCarving(k: Kit, c: Carving, glow: string, fn: (p: Part) => Part, both = true) {
  for (const back of both ? [false, true] : [false]) { const L = c.lit.clone(), D = c.cut.clone(); if (back) { L.rotY(Math.PI); D.rotY(Math.PI); } k.add(fn(D), { c: '#2a2636', lo: '#0c0a14', vivid: true, vary: 0, edge: 0, noAo: true, move: { kind: 'shine', a: 0 } /* gehört zur Schrift, siehe props/imported.ts */ }); k.add(fn(L), k.glow(glow, 1, { move: rise(0.5) })); }
}

/** schwere Kette mit gut lesbaren Gliedern entlang eines Pfads */
export function heavyChain(k: Kit, pts: V3[], size = 0.15, paint: Paint = k.metal({ c: '#8d93a2' }), move?: Move) {
  let carry = 0, n = 0; const pitch = size * 1.6, p = new Part();
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i]!, b = pts[i + 1]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), yaw = Math.atan2(dx, dz), pit = Math.acos(Math.max(-1, Math.min(1, dy / (l || 1))));
    for (; carry < l; carry += pitch) { const t = carry / l, ring: V3[] = []; for (let q = 0; q <= 5; q++) { const w = (q / 5) * 6.283; ring.push([Math.cos(w) * size * 0.52, Math.sin(w) * size, 0]); } p.add(tube(ring, [size * 0.21], 3).rotY(n++ % 2 ? 1.45 : 0.1).rotX(pit).rotY(yaw).move(a[0] + dx * t, a[1] + dy * t, a[2] + dz * t)); } carry -= l; }
  if (p.f.length) k.add(p, move ? { ...paint, move } : paint);
}
/** durchhängende Kette; free = b hängt lose und pendelt */
export const sagChain = (k: Kit, a: V3, b: V3, sag: number, size = 0.15, free = false) => { const pts: V3[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); } heavyChain(k, pts, size, undefined, free ? swing(a[1], 0.11, a[0] * 0.4 + a[2] * 0.3) : taut(a, b, 0.02 + sag * 0.09)); };

/** Laternenkörper mit Glasprisma, Eckstreben, Dach; Ursprung = Aufhängung oben, daran pendelt er */
export function lanternBody(k: Kit, x: number, y: number, z: number, s: number, glow = k.t.warm) { k.moving(swing(y, 0.1, x * 0.4 + z * 0.3), () => lanternParts(k, x, y, z, s, glow)); }
function lanternParts(k: Kit, x: number, y: number, z: number, s: number, glow: string) {
  const m = k.metal({ c: '#6e7482' }), H = 0.36 * s, W = 0.15 * s;
  k.add(lathe([[W * 1.25, 0], [W * 1.3, 0.05 * s], [W * 0.9, 0.07 * s]], 6).move(x, y - H - 0.24 * s, z), m); k.add(lathe([[W * 0.82, 0], [W, H * 0.35], [W * 0.86, H]], 6).move(x, y - H - 0.18 * s, z), k.glow(glow, 1, { flicker: true }));
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.283; k.add(tube([[x + Math.sin(a) * W * 1.08, y - H - 0.2 * s, z + Math.cos(a) * W * 1.08], [x + Math.sin(a) * W * 1.08, y - 0.17 * s, z + Math.cos(a) * W * 1.08]], [0.022 * s], 3), m); }
  // zweistufiges Blechdach mit Lüfterhaube, Zapfen an den Traufecken
  const drops = new Part(); k.add(lathe([[W * 1.62, -0.01 * s], [W * 1.48, 0.035 * s], [W * 0.72, 0.105 * s]], 6, 0, false).move(x, y - 0.2 * s, z), m); k.add(lathe([[W * 0.62, 0.085 * s], [W * 1.02, 0.1 * s], [W * 0.98, 0.13 * s], [W * 0.3, 0.19 * s], [W * 0.36, 0.215 * s], [0, 0.25 * s]], 6, 0, false).rotY(0.524).move(x, y - 0.2 * s, z), k.metal({ c: '#8b909c' }));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; stud(drops, [x + Math.sin(a) * W * 1.5, y - 0.19 * s, z + Math.cos(a) * W * 1.5], [Math.sin(a), -0.7, Math.cos(a)], 0.034 * s, 0.075 * s); } k.add(drops, m);
}
/** gebogene, spitz zulaufende Zinke/Kralle */
export const horn = (a: V3, b: V3, c: V3, r: number, sides = 5): Part => { const pts: V3[] = []; for (let i = 0; i <= 5; i++) { const t = i / 5, u = 1 - t; pts.push([0, 1, 2].map((q) => a[q]! * u * u + 2 * b[q]! * u * t + c[q]! * t * t) as V3); } return tube(pts, [r, r * 0.92, r * 0.78, r * 0.6, r * 0.38, r * 0.06], sides); };
/** schwebende Felsscholle mit abgebrochener Unterseite */
export const floe = (s: number, seed: number): Part => box(s * 1.5, s * 0.62, s * 1.15, s * 0.16, 2).rough(s * 0.22, 1.6 / s, seed).map((x, y, z) => { const t = Math.max(0, 1 - y / (s * 0.45)); return [x * (1 - t * 0.55), y - t * s * 0.35, z * (1 - t * 0.55)]; });
