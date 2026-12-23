/** Einzelteile des Aschefürsten: gebrochene Basaltsäulen, Ofenmaul mit Gitterflügeln, Schmiedehammer, Amboss, Dornenkrone. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { bone, glow, leather, metal, stone } from '../parts/body';
import { PI, hash, jag, lerp, relic, type Fn } from './bosses_b_parts';

const raw = { raw: true } as const;
// Drei klar getrennte Stoffe: Basalt warm und hell, Eisen kühl und dunkel, Schlacke dazwischen. Hellster Punkt ist das Gesicht.
export const BASALT = stone('#988d86', '#b8aa9c', { ...raw, noise: 0.3 }), CAP = stone('#d2c4b0', '#e6d8c0', { ...raw, noise: 0.25 }), SLAG = stone('#6a5048', '#8c6a56', { ...raw, noise: 0.45 }), CRUST = stone('#7c6e68', '#9c8b7e', { ...raw, noise: 0.4 }), ASHFACE = bone('#fff2d2', '#ecd8ae', { ...raw, noise: 0.06 });
export const IRON = metal('#66789c', '#4a5878', { ...raw, metal: 0.45, noise: 0.2 }), RIM = metal('#c8d2e0', '#98a4b8', { ...raw, metal: 0.5, noise: 0.2 }), GILT = metal('#dcb25c', '#a8803c', { ...raw, metal: 0.4, noise: 0.2 }), RUST = metal('#a8765a', '#74503c', { ...raw, metal: 0.45, noise: 0.45 }), EDGE: Paint = { c: '#cfd6e0', raw: true, metal: 0.3, noise: 0.35 }, SOOT: Paint = { c: '#211a1c', raw: true, noise: 0.2 };
const ANVIL = metal('#a4b0c4', '#7c88a0', { ...raw, metal: 0.25, noise: 0.35 });
export const GLUT = glow('#dc5508', 0.5, '#e86a10'), HOT = glow('#f29420', 0.6, '#ea6c10'), EMBER = glow('#b8480a', 0.42, '#d8620e'), CLEFT: Paint = { c: '#3a2c2a', raw: true, noise: 0.1, ao: false };

export interface Pillar { r: number; y0: number; y1: number; /** Ecken 4..7 */ sides: number; seed: number; /** Trommeln übereinander */ drums?: number; /** Höhe der Bruchstufe, 0 = eben */ step?: number; crack?: Paint }
type P2 = [number, number];
/** Basaltsäule entlang +Y: unregelmäßiger Querschnitt, versetzte Trommeln, oben entlang einer Bruchlinie gestuft und schräg gespalten. */
export function pillar(s: Sculpt, skin: Skin, o: Pillar) {
  s.later(() => {
    const { r, seed, sides: N } = o, h = (k: number) => hash(seed * 3.7 + k), step = o.step ?? r * 0.7, drums = o.drums ?? 1;
    const poly = Array.from({ length: N }, (_, i): P2 => { const a = ((i + 0.55 * (h(i) - 0.5)) / N) * 2 * PI, q = r * (0.8 + 0.36 * h(i + 9)); return [Math.cos(a) * q, Math.sin(a) * q]; });
    const slope = (k: number): ((p: P2) => number) => { const x = (h(k) - 0.5) * 0.75, z = (h(k + 1) - 0.5) * 0.75; return (p) => p[0] * x + p[1] * z; }, hiTop = slope(20), loTop = slope(24), base = o.y1 - step - r * 0.55;
    const part = s.begin({ skin, crease: 14 }), wall = (a: P2, b: P2, ya: number, yb: number, za: number, zb: number, k: number, c: number) => {
      const sh = 0.7 + 0.42 * h(c + 30), hat = 0.06 + 0.12 * h(c + 40), v = (p: P2, y: number, u: number, q: number, t: number) => s.vert([p[0] * q, y, p[1] * q], BASALT, skin, u, t, sh, [(c + u) * r, y, hat]);
      s.quad(v(a, ya, 0, k, 0.1), v(a, za, 0, k, 0.8), v(b, zb, 1, k, 0.8), v(b, yb, 1, k, 0.1)); };
    // Trommeln: leicht verschieden dick, darum bleibt an jeder Fuge ein Absatz
    for (let d = 0; d < drums; d++) { const k = 0.9 + 0.13 * h(d + 50), y = (q: number) => o.y0 + ((base - o.y0) * q) / drums, k1 = d + 1 < drums ? 0.9 + 0.13 * h(d + 51) : 1; poly.forEach((a, i) => { const b = poly[(i + 1) % N]!; wall(a, b, y(d), y(d), y(d + 1), y(d + 1), k, i + d * 3); const v = (p: P2, q: number) => s.vert([p[0] * q, y(d + 1), p[1] * q], CAP, skin, 0, 0, 0.8, [p[0], p[1], 0.8]); s.quad(v(a, k), v(a, k1), v(b, k1), v(b, k)); }); }
    // Bruchlinie teilt die Kuppe in eine hohe und eine tiefe Hälfte
    const m = Math.max(2, Math.floor(N / 2)), p0 = poly[0]!, pm = poly[m]!, mid: P2 = [(p0[0] + pm[0]) / 2 + (h(60) - 0.5) * r * 0.5, (p0[1] + pm[1]) / 2 + (h(61) - 0.5) * r * 0.5], halves: [P2[], (p: P2) => number, boolean][] = [[[...poly.slice(0, m + 1), mid], (p) => o.y1 + hiTop(p), true], [[...poly.slice(m), p0, mid], (p) => o.y1 - step + loTop(p), false]];
    for (const [ring, top, high] of halves) {
      const n = ring.length, c: P2 = [ring.reduce((q, p) => q + p[0], 0) / n, ring.reduce((q, p) => q + p[1], 0) / n], bev = r * 0.16, inn = ring.map((p): P2 => [lerp(c[0], p[0], 0.86), lerp(c[1], p[1], 0.86)]);
      ring.forEach((a, i) => { const j = (i + 1) % n, b = ring[j]!, cut = i >= n - 2, e = inn[i]!, f = inn[j]!, sh = 0.95 + 0.2 * h(i + 70);
        if (!cut) wall(a, b, base, base, top(a) - bev, top(b) - bev, 1, i + (high ? 0 : m)); else if (high) wall(a, b, base, base, top(a) - bev, top(b) - bev, 1, i + 5);
        const v = (p: P2, y: number, t: number, q: number) => s.vert([p[0], y, p[1]], CAP, skin, 0, t, q, [p[0], p[1], 0.8]); s.quad(v(a, top(a) - bev, 0, 0.85), v(e, top(e), 0.6, sh), v(f, top(f), 0.6, sh), v(b, top(b) - bev, 0, 0.85)); s.tri(v(c, top(c) + r * 0.05, 1, 1.12), v(f, top(f), 0.8, 1.05), v(e, top(e), 0.8, 1.05)); });
    }
    s.end(part);
    if (o.crack) for (const [pa, up] of [[[[0.1, 0.62], [0.36, 0.5], [0.52, 0.66], [0.84, 0.52]], 0], [[[0.36, 0.5], [0.3, 0.3], [0.42, 0.14]], 0]] as [P2[], number][]) { const [ring, top] = halves[0]!, c: P2 = [ring.reduce((q, p) => q + p[0], 0) / ring.length, ring.reduce((q, p) => q + p[1], 0) / ring.length], ax = Math.atan2(pm[1] - p0[1], pm[0] - p0[0]), at: Fn = (u, v) => { const x = (u - 0.5) * r * 1.5, z = (v - 0.5) * r * 0.9, p: P2 = [c[0] + Math.cos(ax) * x - Math.sin(ax) * z, c[1] + Math.sin(ax) * x + Math.cos(ax) * z]; return [p[0], top(p), p[1]]; }; s.crack(at, pa, r * 0.07, o.crack, { skin, side: -1, lift: r * 0.05 + 0.004 + up }); }
  });
}

/** Glutbett unter dem Säulenkamm: dunkle Glut mit heißen Adern, darin halb versunkene Schlackebrocken. Wird sichtbar, wo sich die Säulen heben. */
export function emberBed(s: Sculpt, c: V3, r: V3, skin: Skin) {
  const at = (a: number, e: number, k = 1): V3 => [c[0] + Math.sin(a) * Math.cos(e) * r[0] * k, c[1] + Math.sin(e) * r[1] * k, c[2] - Math.cos(a) * Math.cos(e) * r[2] * k], o = { skin, noOcc: true, line: false };
  s.loft([-1.1, -0.7, -0.35, 0, 0.35, 0.7, 1.1, 1.4].map((e) => ({ p: [c[0], c[1] + Math.sin(e) * r[1], c[2]] as V3, r: [r[0] * Math.cos(e), r[2] * Math.cos(e)] as [number, number], f: (a: number) => 1 + 0.05 * Math.sin(a * 5 + e * 6) })), { ...EMBER, c: '#9c3c08', c2: '#c4520a' }, { ...o, seg: 16, caps: true, flat: true, crease: 20 });
  const face: Fn = (u, v) => at(lerp(-1.5, 1.5, u), lerp(1.2, -0.7, v), 1.03);
  for (const w of [[[0.5, 0], [0.42, 0.22], [0.53, 0.42], [0.44, 0.66], [0.5, 0.96]], [[0.53, 0.42], [0.68, 0.5], [0.8, 0.42], [0.96, 0.5]], [[0.42, 0.22], [0.26, 0.34], [0.16, 0.56], [0.03, 0.6]], [[0.68, 0.5], [0.72, 0.74], [0.66, 0.95]], [[0.26, 0.34], [0.3, 0.6], [0.24, 0.9]]] as P2[][]) s.crack(face, w, 0.044, HOT, { skin, from: c, lift: 0.01 });
  for (let i = 0; i < 9; i++) { const a = -1.25 + i * 0.31 + 0.1 * hash(i), p = at(a, 0.62 - 1.1 * hash(i * 3 + 5), 1.0), k = 0.05 + 0.045 * hash(i + 8); s.at(p, [hash(i) * 3, i, hash(i + 2) * 2], [k, k * 0.7, k * 1.2], () => s.gem([0, 0, 0], 1, 1, i % 3 ? SOOT : CRUST, { skin, seg: 5, waist: 0.35, noOcc: true })); }
}

/** Unterer Rücken: zusammengebackene Schlacke mit Schollenrelief; Glutadern verzweigen sich vom Kamm abwärts, breitere liegen auf `vein` und treten ab Phase 2 hervor. */
export function slagBack(s: Sculpt, Y: (t: number) => number, skin: Skin, vein: string) {
  const cell = (u: number, v: number) => { let d1 = 9, d2 = 9, id = 0; for (let i = 0; i < 11; i++) { const d = Math.hypot((u - hash(i + 2)) * 1.7, v - hash(i * 2 + 31)); if (d < d1) { d2 = d1; d1 = d; id = i; } else if (d < d2) d2 = d; } return 0.055 * hash(id + 4) - 0.035 * Math.max(0, 1 - (d2 - d1) / 0.09); };
  const sheet: Fn = (u, v) => { const a = lerp(-1.42, 1.42, u), q = 1 - 0.14 * v; return [Math.sin(a) * 0.435 * q, Y(lerp(0.66, -0.12, v)) - 0.05 * Math.cos(a), -Math.cos(a) * 0.4 * q - 0.02 * Math.sin(v * PI)]; }, from: V3 = [0, Y(0.3), 0];
  s.plate(sheet, CRUST, { skin, from, nu: 13, nv: 7, trim: 0.04, trimPaint: { ...CAP, c: '#9a8f84', c2: '#9a8f84' }, thick: 0.02, raise: 0.002, crease: 24, ridge: cell });
  const web: P2[][] = [[[0.5, 0.02], [0.46, 0.2], [0.54, 0.38], [0.47, 0.58], [0.52, 0.8], [0.48, 0.97]], [[0.54, 0.38], [0.66, 0.46], [0.72, 0.62], [0.86, 0.68]], [[0.46, 0.2], [0.34, 0.3], [0.28, 0.5], [0.15, 0.54]], [[0.28, 0.5], [0.33, 0.7], [0.27, 0.92]], [[0.66, 0.46], [0.75, 0.32], [0.88, 0.28]], [[0.72, 0.62], [0.7, 0.8], [0.76, 0.95]]];
  for (const w of web) { s.crack(sheet, w, 0.022, EMBER, { skin, from, lift: 0.082 }); s.crack(sheet, w.map(([u, v], i): P2 => [u + 0.006 * (i % 2 ? 1 : -1), v]), 0.05, HOT, { skin: vein, from, lift: 0.088 }); }
}

/** Ofenmaul in der XY-Ebene (+Z nach vorn): eiserner Bogen, Glutbett mit gezeichneten Zungen, zwei Gitterflügel auf eigenen Knochen. */
export function furnace(s: Sculpt, W: number, H: number, o: { skin: Skin; bed: string; doorL: string }) {
  const arch = (a: number, k = 1): V3 => { const x = Math.sin(a), y = Math.cos(a); return [x * W * k * (y < 0 ? 1.0 - 0.1 * y * y : 1), y * H * k * (y < 0 ? 0.86 : 1), 0]; }, ring = (k: number, z: number, n = 20) => Array.from({ length: n + 1 }, (_, i): V3 => { const q = arch((i / n) * 2 * PI, k); return [q[0], q[1], z - q[0] * q[0] * 0.55]; });
  // Schlund: dunkle Wölbung, davor das Glutbett
  s.ball([0, 0, -0.1], [W * 1.05, H * 1.0, 0.12], SOOT, { skin: o.skin, seg: 12, rows: 6, noOcc: true });
  const part = s.begin({ skin: o.bed, noOcc: true, line: false, crease: 20 }), hub = s.vert([0, -H * 0.12, 0.05], GLUT, o.bed), n = 18, in1: number[] = [], in2: number[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, k = 0.5 + 0.12 * hash(i + 3), p1 = arch(a, k), p2 = arch(a, 0.95); in1.push(s.vert([p1[0], p1[1] - H * 0.05, 0.04 + 0.02 * hash(i)], GLUT, o.bed, 0, 1)); in2.push(s.vert([p2[0], p2[1], -0.02 - p2[0] * p2[0] * 0.5], { ...GLUT, c: '#b04208' }, o.bed, 0, 0)); }
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; s.tri(hub, in1[k]!, in1[i]!); s.quad(in1[i]!, in1[k]!, in2[k]!, in2[i]!); } s.end(part);
  for (const [x, l, w] of [[-0.52, 0.62, 0.05], [-0.18, 1.0, 0.065], [0.2, 0.8, 0.058], [0.54, 0.5, 0.045]] as const) s.horn([[x * W, -H * 0.6, 0.02], [x * W + 0.03, -H * 0.6 + l * H * 0.45, 0.06], [x * W - 0.02, -H * 0.6 + l * H * 0.95, 0.06], [x * W + 0.025, -H * 0.6 + l * H * 1.3, 0.045]], w, HOT, { skin: o.bed, seg: 5, steps: 5, flat: 0.5, noOcc: true, taper: 1.6 });
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) / 2.8; s.at([x * W * 0.92, -H * (0.66 - x * x * 0.3) + 0.02 * (i % 2), 0.05 - x * x * 0.03], [hash(i) * 3, i, 0], 1, () => s.gem([0, 0, 0], 0.05, 0.05, SOOT, { skin: o.skin, seg: 5, waist: 0.3, noOcc: true })); }
  // Bogen aus schwerem Eisen mit Nieten
  s.loft(ring(1.1, 0.02).map((p) => ({ p, r: [0.055, 0.045] as [number, number], n: 4 })), IRON, { skin: o.skin, seg: 6, crease: 25 });
  s.loft(ring(1.0, 0.055).map((p) => ({ p, r: [0.018, 0.022] as [number, number], n: 3 })), RIM, { skin: o.skin, seg: 5, crease: 30 });
  for (let i = 0; i < 8; i++) { const p = arch((i / 8) * 2 * PI + 0.39, 1.13); s.gem([p[0], p[1], 0.06 - p[0] * p[0] * 0.55], 0.024, 0.018, RIM, { skin: o.skin, rot: [PI / 2, 0, 0], seg: 6 }); }
  // Gitterflügel: gebogene Zahnstangen, außen ein Blechrest; rechts fehlt die unterste Angel
  s.both((sd) => {
    const k = o.doorL, z = (x: number) => 0.085 - x * x * 0.5, top = (x: number) => H * Math.sqrt(1 - (x / W) ** 2) * 0.96;
    for (const x of [0.06, 0.6 * W]) { const t = top(x), m = 0.15 + 0.12 * hash(x * 9 + sd); s.horn([[x, t, z(x)], [x + 0.008, lerp(t, 0, 0.6), z(x) + 0.045], [x, -t * (0.62 + m), z(x) + 0.01]], 0.038, IRON, { skin: k, seg: 5, steps: 5, crease: 20, taper: 3 }); }
    s.tube([[0.03, H * 0.42, z(0) + 0.04], [W * 0.5, H * 0.4, z(W * 0.5) + 0.04], [W * 0.98, H * 0.3, z(W)]], 0.022, RIM, { skin: k, seg: 5, steps: 4 });
    if (sd > 0) relic(s, (u, v) => { const x = lerp(W * 0.5, W * 1.0, u); return [x, lerp(H * 0.34, -H * 0.42, v), z(x) + 0.03]; }, IRON, { skin: k, from: [0, 0, -1], nu: 2, nv: 3, edge: EDGE, thick: 0.014, inner: true, cut: { u0: jag(5, 0.45, 3), v1: jag(8, 0.4, 2) } });
  });
}

/** Schmiedehammer: gewaltiger Eisenblock mit gestufter Schlagfläche, hinten ein gekrümmter Keil. Liefert die Reichweite. */
export function forgeHammer(s: Sculpt, sk: string): number {
  const L = 1.34, w = { skin: sk, noOcc: true };
  s.tube([[0, -0.52, 0], [0, L, 0]], 0.05, IRON, { ...w, seg: 7, steps: 4 }); for (const [a, b] of [[-0.32, 0.14], [0.52, 0.74]] as const) s.tube([[0, a, 0], [0, b, 0]], (t) => 0.06 + 0.006 * Math.sin(t * 50), leather('#a06a48', '#6c4434', raw), { ...w, seg: 7, steps: 9 });
  for (const y of [-0.52, 0.42, 0.98]) s.loft([{ p: [0, y - 0.035, 0], r: 0.056 }, { p: [0, y - 0.02, 0], r: 0.082 }, { p: [0, y + 0.02, 0], r: 0.082 }, { p: [0, y + 0.035, 0], r: 0.056 }], RIM, { ...w, seg: 7, caps: true, crease: 25 });
  s.at([0, L, 0], [0, 0, -PI / 2], 1, () => { // +Y = Schlagseite
    const box = (y0: number, y1: number, r0: number, r1: number, p: Paint, n = 6) => s.loft([{ p: [0, y0, 0], r: [r0 * 0.88, r0 * 0.84], n }, { p: [0, y0 + 0.025, 0], r: [r0, r0 * 0.95], n }, { p: [0, y1 - 0.03, 0], r: [r1, r1 * 0.95], n }, { p: [0, y1, 0], r: [r1 * 0.86, r1 * 0.82], n }], p, { ...w, seg: 12, caps: true, crease: 20, hatch: 1.3 });
    box(-0.16, 0.16, 0.155, 0.155, IRON); box(-0.05, 0.05, 0.176, 0.176, RUST); box(0.13, 0.27, 0.17, 0.225, IRON); box(0.25, 0.48, 0.24, 0.245, IRON); box(0.33, 0.39, 0.262, 0.262, RIM); box(0.47, 0.52, 0.215, 0.205, RIM);
    box(-0.3, -0.14, 0.13, 0.17, IRON); s.horn([[0, -0.26, 0], [0.02, -0.46, 0], [0.12, -0.66, 0], [0.27, -0.76, 0]], 0.135, IRON, { ...w, seg: 5, steps: 5, crease: 20 });
    for (const sd of [1, -1] as const) { const face: Fn = (u, v) => [(u - 0.5) * 0.4, 0.26 + v * 0.22, sd * 0.236]; s.crack(face, [[0.08, 0.1], [0.28, 0.5], [0.46, 0.3], [0.7, 0.75], [0.94, 0.55]], 0.036, HOT, { skin: sk, side: -sd as 1 | -1, lift: 0.003 }); }
  });
  return L + 0.24;
}

/** Amboss: Fuß, Taille, Bahn und Horn; Ursprung in der Mitte, Horn zeigt nach +X. */
export function anvil(s: Sculpt, p: V3, rot: V3, k: number, skin: Skin) {
  s.at(p, rot, k, () => { const o = { skin, crease: 22 };
    s.loft([{ p: [0, -0.52, 0], r: [0.52, 0.34], n: 5 }, { p: [0, -0.38, 0], r: [0.5, 0.32], n: 5 }, { p: [0, -0.2, 0], r: [0.27, 0.22], n: 4 }, { p: [0, -0.02, 0], r: [0.27, 0.22], n: 4 }, { p: [0, 0.1, 0], r: [0.54, 0.3], n: 5 }, { p: [0, 0.32, 0], r: [0.58, 0.32], n: 5 }], IRON, { ...o, seg: 12, caps: true, flat: true });
    s.loft([{ p: [0, 0.3, 0], r: [0.6, 0.34], n: 5 }, { p: [0, 0.4, 0], r: [0.6, 0.34], n: 5 }, { p: [0, 0.43, 0], r: [0.55, 0.3], n: 5 }], ANVIL, { ...o, seg: 12, caps: true, flat: true });
    const bahn: Fn = (u, v) => [(u - 0.5) * 1.05, 0.431, (v - 0.5) * 0.56]; for (const w of [[[0.02, 0.3], [0.2, 0.42], [0.34, 0.3], [0.52, 0.5]], [[0.34, 0.3], [0.4, 0.06]], [[0.62, 0.94], [0.7, 0.66], [0.9, 0.58]]] as P2[][]) s.crack(bahn, w, 0.035, CLEFT, { skin, side: -1, lift: 0.004 }); // Risse in der Bahn
    s.loft([{ p: [0.48, 0.2, 0], r: [0.19, 0.27] }, { p: [0.8, 0.24, 0], r: [0.15, 0.19] }, { p: [1.08, 0.33, 0], r: [0.08, 0.1] }, { p: [1.28, 0.42, 0], r: [0.01, 0.01] }], IRON, { ...o, seg: 8, caps: true }); s.loft([{ p: [-0.52, 0.27, 0], r: [0.12, 0.29], n: 4 }, { p: [-0.84, 0.29, 0], r: [0.09, 0.24], n: 4 }], IRON, { ...o, seg: 8, caps: true }); });
}

/** Aschebleiches Steingesicht unter der Eisendornenkrone; der Bart besteht aus kurzen Basaltsäulen am Kieferknochen. */
export function tyrantHead(s: Sculpt, jaw: string) {
  const hd = s.rig.at('head'), H = s.rig.body.head, c: V3 = [0, hd[1] + H * 0.44, hd[2] + 0.02], sk = 'head', at = (x: number, y: number, z: number): V3 => [x * H, c[1] + y * H, c[2] + z * H];
  s.loft([[-0.5, 0.26, 0.28, 0.06], [-0.26, 0.38, 0.4, 0.03], [0.02, 0.42, 0.42, 0.0], [0.2, 0.44, 0.48, 0], [0.42, 0.4, 0.44, -0.02], [0.6, 0.22, 0.26, -0.03]].map(([y, x, z, d]) => ({ p: at(0, y!, d!), r: [x! * H, z! * H] as [number, number], n: 2.8 })), ASHFACE, { skin: sk, seg: 12, caps: true, flat: true, crease: 26, hatch: 0.15, shade: (a, v) => 0.85 + 0.25 * Math.max(0, Math.sin(a)) * v });
  s.both((sd) => {
    s.ball(at(0.19, 0.03, 0.36), [0.14 * H, 0.09 * H, 0.09 * H], SOOT, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.tube([at(0.09, 0.0, 0.45), at(0.19, 0.035, 0.45), at(0.29, 0.07, 0.36)], (t) => H * 0.065 * (1 - t * 0.5), HOT, { skin: sk, seg: 5, steps: 3, noOcc: true, line: false });
    s.loft([{ p: at(0.0, 0.13, 0.47), r: [0.09 * H, 0.1 * H], n: 4 }, { p: at(0.2, 0.2, 0.47), r: [0.1 * H, 0.1 * H], n: 4 }, { p: at(0.42, 0.25, 0.27), r: [0.07 * H, 0.08 * H], n: 4 }], ASHFACE, { skin: sk, seg: 6, caps: true, crease: 20, hatch: 0.2 }); // Brauenwulst
    s.loft([{ p: at(0.14, -0.2, 0.4), r: 0.07 * H, n: 3 }, { p: at(0.3, -0.12, 0.35), r: 0.1 * H, n: 3 }, { p: at(0.43, 0.02, 0.1), r: 0.07 * H, n: 3 }], ASHFACE, { skin: sk, seg: 6, caps: true, crease: 20, hatch: 0.2 });
    for (const [x, y, z, l, r] of [[0.07, -0.42, 0.4, 0.34, 0.1], [0.22, -0.4, 0.34, sd > 0 ? 0.42 : 0.26, 0.105], [0.36, -0.32, 0.2, 0.24, 0.095]] as const) s.at(at(x, y, z), [-0.3, 0, PI + x * 0.35], 1, () => pillar(s, jaw, { r: r * H, y0: -0.1 * H, y1: l * H, sides: 5, seed: x * 50 + sd, step: r * H * 0.8 }));
  });
  s.loft([{ p: at(0, 0.12, 0.46), r: [0.06 * H, 0.06 * H], n: 3 }, { p: at(0, -0.14, 0.55), r: [0.09 * H, 0.1 * H], n: 3 }, { p: at(0, -0.2, 0.44), r: [0.08 * H, 0.06 * H], n: 3 }], ASHFACE, { skin: sk, seg: 6, caps: true, crease: 20, hatch: 0.2 });
  s.ball(at(0, -0.3, 0.3), [0.2 * H, 0.05 * H, 0.14 * H], SOOT, { skin: sk, seg: 8, rows: 3, noOcc: true, line: false });
  s.loft([[0.36, 0.44, 0.48], [0.5, 0.4, 0.44], [0.64, 0.27, 0.31], [0.71, 0.1, 0.12]].map(([y, x, z]) => ({ p: at(0, y!, -0.03), r: [x! * H, z! * H] as [number, number], f: (a: number) => 1 + 0.06 * Math.sin(a * 5 + y! * 9) })), CRUST, { skin: sk, seg: 11, caps: 'end', flat: true, crease: 24 }); // verkrusteter Scheitel, damit nur das Gesicht hell bleibt
  // Krone: breiter Reif aus Altgold, vorn nur zwei kurze Zacken neben der Stirn, hinten lange ungleiche Eisendornen
  const cy = c[1] + H * 0.4; s.plate((u, v) => { const a = u * 2 * PI + PI; return [Math.sin(a) * H * (0.46 + 0.05 * v), cy + v * 0.075 - 0.02 * Math.cos(a), c[2] - 0.02 + Math.cos(a) * H * (0.5 + 0.05 * v)]; }, GILT, { skin: sk, trimPaint: { ...GILT, c: '#dcbc78', c2: '#b8944e' }, nu: 14, nv: 1, trim: 0.2, closedU: true, from: [0, cy, c[2]], thick: 0.028 });
  for (const [a, l, r] of [[0.78, 0.12, 0.034], [-0.74, 0.16, 0.036], [1.6, 0.3, 0.05], [-1.62, 0.22, 0.046], [2.45, 0.42, 0.056], [-2.4, 0.5, 0.058], [3.25, 0.24, 0.05]] as const) { // Winkel ab Stirn, Länge, Stärke
    const x = Math.sin(a) * H * 0.51, z = Math.cos(a) * H * 0.54, y = cy + 0.04 - 0.02 * Math.cos(a), w = 0.05 * Math.sin(a * 7), broken = l === 0.24;
    s.horn([[x, y, c[2] + z], [x * 1.45 + w, y + l * 0.5, c[2] + z * 1.45], [x * 1.36 - w, y + l, c[2] + z * 1.4]], r * 1.35, IRON, { skin: sk, seg: 5, steps: 4, crease: 22, ...(broken ? { tip: 0.5 } : {}) });
    if (l > 0.4) s.horn([[x * 1.3, y + l * 0.35, c[2] + z * 1.3], [x * 1.85, y + l * 0.55, c[2] + z * 1.75]], 0.036, IRON, { skin: sk, seg: 4, steps: 1 });
  }
}
