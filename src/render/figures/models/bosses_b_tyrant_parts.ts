/** Einzelteile des Aschefürsten: Basaltsäulen, Ofenmaul mit Gitterflügeln, Schmiedehammer, Amboss, Dornenkrone. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { glow, leather, metal, stone } from '../parts/body';
import { PI, hash, jag, lerp, relic, type Fn } from './bosses_b_parts';

const raw = { raw: true } as const;
export const BASALT: Paint = { c: '#47454f', c2: '#6e6a70', raw: true, noise: 0.3 }, CAP: Paint = { c: '#8e8a8b', c2: '#a8a29e', raw: true, noise: 0.35 }, SLAG = stone('#4b464d', '#6a635f', { ...raw, noise: 0.45 }), ASHFACE = stone('#d3c8b2', '#a3978a', { ...raw, noise: 0.18 });
export const IRON = metal('#454552', '#30303b', { ...raw, metal: 0.6, noise: 0.25 }), RIM = metal('#8b8787', '#6b676a', { ...raw, noise: 0.2 }), RUST = metal('#7a6250', '#564638', { ...raw, metal: 0.45, noise: 0.45 }), EDGE: Paint = { c: '#a09a96', raw: true, metal: 0.3, noise: 0.35 }, SOOT: Paint = { c: '#211a1c', raw: true, noise: 0.2 };
export const GLUT = glow('#dc5508', 0.5, '#e86a10'), HOT = glow('#f29420', 0.6, '#ea6c10');

/** Sechskantsäule entlang +Y: Längsrisse an den Flanken, gebrochene Kante, helle schräge Kuppe. */
export function column(s: Sculpt, r: number, y0: number, y1: number, p: Paint, cap: Paint, skin: Skin, seed: number) {
  const N = 6, sx = (hash(seed) - 0.5) * 0.7, sz = (hash(seed + 3) - 0.5) * 0.7, pt = (i: number, k: number): [number, number] => { const a = (i / N) * 2 * PI, q = r * k * (0.9 + 0.2 * hash(seed + (i % N))); return [Math.cos(a) * q, Math.sin(a) * q]; }, y = (x: number, z: number) => y1 + x * sx + z * sz;
  const part = s.begin({ skin, crease: 12 }), len = y1 - y0;
  for (let i = 0; i < N; i++) {
    const a = pt(i, 0.86), b = pt(i + 1, 0.86), c = pt(i + 1, 1), d = pt(i, 1), e = pt(i, 0.76), f = pt(i + 1, 0.76), w = i * r, w1 = w + r, hat = 0.06 + 0.1 * hash(i + seed), bev = r * 0.26, sh = 0.8 + 0.3 * hash(seed + i * 2);
    const v = [s.vert([a[0], y0, a[1]], p, skin, 0, 0, 0.45, [w, 0, hat]), s.vert([b[0], y0, b[1]], p, skin, 1, 0, 0.45, [w1, 0, hat]), s.vert([c[0], y(c[0], c[1]) - bev, c[1]], p, skin, 1, 0.6, sh, [w1, len, hat]), s.vert([d[0], y(d[0], d[1]) - bev, d[1]], p, skin, 0, 0.6, sh, [w, len, hat])] as const;
    s.quad(v[0], v[3], v[2], v[1]);
    const u = [s.vert([d[0], y(d[0], d[1]) - bev, d[1]], cap, skin, 0, 0, 0.9, [w, 0, 1.4]), s.vert([c[0], y(c[0], c[1]) - bev, c[1]], cap, skin, 1, 0, 0.9, [w1, 0, 1.4]), s.vert([f[0], y(f[0], f[1]), f[1]], cap, skin, 1, 0.3, 1.1, [w1, bev, 1.4]), s.vert([e[0], y(e[0], e[1]), e[1]], cap, skin, 0, 0.3, 1.1, [w, bev, 1.4])] as const;
    s.quad(u[0], u[3], u[2], u[1]); s.tri(s.vert([0, y1, 0], cap, skin, 0, 0, 1.15, [0, 0, 0.8]), s.vert([f[0], y(f[0], f[1]), f[1]], cap, skin, 1, 0, 1.15, [f[0], f[1], 0.8]), s.vert([e[0], y(e[0], e[1]), e[1]], cap, skin, 0, 0, 1.15, [e[0], e[1], 0.8]));
  }
  s.end(part);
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
  s.tube([[0, -0.52, 0], [0, L, 0]], 0.034, IRON, { ...w, seg: 7, steps: 4 }); for (const [a, b] of [[-0.32, 0.14], [0.52, 0.74]] as const) s.tube([[0, a, 0], [0, b, 0]], (t) => 0.043 + 0.005 * Math.sin(t * 50), leather('#6a5344', '#443630', raw), { ...w, seg: 7, steps: 9 });
  for (const y of [-0.52, 0.42, 0.98]) s.loft([{ p: [0, y - 0.035, 0], r: 0.04 }, { p: [0, y - 0.02, 0], r: 0.064 }, { p: [0, y + 0.02, 0], r: 0.064 }, { p: [0, y + 0.035, 0], r: 0.04 }], RIM, { ...w, seg: 7, caps: true, crease: 25 });
  s.at([0, L, 0], [0, 0, -PI / 2], 1, () => { // +Y = Schlagseite
    const box = (y0: number, y1: number, r0: number, r1: number, p: Paint, n = 6) => s.loft([{ p: [0, y0, 0], r: [r0 * 0.88, r0 * 0.84], n }, { p: [0, y0 + 0.025, 0], r: [r0, r0 * 0.95], n }, { p: [0, y1 - 0.03, 0], r: [r1, r1 * 0.95], n }, { p: [0, y1, 0], r: [r1 * 0.86, r1 * 0.82], n }], p, { ...w, seg: 12, caps: true, crease: 20, hatch: 1.3 });
    box(-0.16, 0.16, 0.155, 0.155, IRON); box(-0.05, 0.05, 0.176, 0.176, RUST); box(0.13, 0.27, 0.17, 0.225, IRON); box(0.25, 0.48, 0.24, 0.245, IRON); box(0.33, 0.39, 0.262, 0.262, RIM); box(0.47, 0.52, 0.215, 0.205, RIM);
    box(-0.3, -0.14, 0.13, 0.17, IRON); s.horn([[0, -0.26, 0], [0.02, -0.46, 0], [0.12, -0.66, 0], [0.27, -0.76, 0]], 0.135, IRON, { ...w, seg: 5, steps: 5, crease: 20 });
    for (const sd of [1, -1] as const) { const face: Fn = (u, v) => [(u - 0.5) * 0.4, 0.26 + v * 0.22, sd * 0.236]; s.crack(face, [[0.08, 0.1], [0.28, 0.5], [0.46, 0.3], [0.7, 0.75], [0.94, 0.55]], 0.016, GLUT, { skin: sk, side: -sd as 1 | -1, lift: 0.003 }); }
  });
  return L + 0.24;
}

/** Amboss: Fuß, Taille, Bahn und Horn; Ursprung in der Mitte, Horn zeigt nach +X. */
export function anvil(s: Sculpt, p: V3, rot: V3, k: number, skin: Skin) {
  s.at(p, rot, k, () => { const o = { skin, crease: 22 };
    s.loft([{ p: [0, -0.52, 0], r: [0.52, 0.34], n: 5 }, { p: [0, -0.38, 0], r: [0.5, 0.32], n: 5 }, { p: [0, -0.2, 0], r: [0.27, 0.22], n: 4 }, { p: [0, -0.02, 0], r: [0.27, 0.22], n: 4 }, { p: [0, 0.1, 0], r: [0.54, 0.3], n: 5 }, { p: [0, 0.32, 0], r: [0.58, 0.32], n: 5 }], IRON, { ...o, seg: 12, caps: true, flat: true });
    s.loft([{ p: [0, 0.3, 0], r: [0.6, 0.34], n: 5 }, { p: [0, 0.4, 0], r: [0.6, 0.34], n: 5 }, { p: [0, 0.43, 0], r: [0.55, 0.3], n: 5 }], RIM, { ...o, seg: 12, caps: true, flat: true });
    s.loft([{ p: [0.48, 0.2, 0], r: [0.19, 0.27] }, { p: [0.8, 0.24, 0], r: [0.15, 0.19] }, { p: [1.08, 0.33, 0], r: [0.08, 0.1] }, { p: [1.28, 0.42, 0], r: [0.01, 0.01] }], IRON, { ...o, seg: 8, caps: true }); s.loft([{ p: [-0.52, 0.27, 0], r: [0.12, 0.29], n: 4 }, { p: [-0.84, 0.29, 0], r: [0.09, 0.24], n: 4 }], IRON, { ...o, seg: 8, caps: true }); });
}

/** Aschebleiches Steingesicht unter der Eisendornenkrone; der Bart besteht aus kurzen Basaltsäulen am Kieferknochen. */
export function tyrantHead(s: Sculpt, jaw: string) {
  const hd = s.rig.at('head'), H = s.rig.body.head, c: V3 = [0, hd[1] + H * 0.44, hd[2] + 0.02], sk = 'head', at = (x: number, y: number, z: number): V3 => [x * H, c[1] + y * H, c[2] + z * H];
  s.loft([[-0.5, 0.26, 0.28, 0.06], [-0.26, 0.38, 0.4, 0.03], [0.02, 0.42, 0.42, 0.0], [0.2, 0.44, 0.48, 0], [0.42, 0.4, 0.44, -0.02], [0.6, 0.22, 0.26, -0.03]].map(([y, x, z, d]) => ({ p: at(0, y!, d!), r: [x! * H, z! * H] as [number, number], n: 2.8 })), ASHFACE, { skin: sk, seg: 12, caps: true, flat: true, crease: 26, shade: (a, v) => 0.85 + 0.25 * Math.max(0, Math.sin(a)) * v });
  s.both((sd) => {
    s.ball(at(0.19, 0.03, 0.36), [0.14 * H, 0.09 * H, 0.09 * H], SOOT, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.tube([at(0.09, 0.0, 0.45), at(0.19, 0.035, 0.45), at(0.29, 0.07, 0.36)], (t) => H * 0.045 * (1 - t * 0.5), HOT, { skin: sk, seg: 5, steps: 3, noOcc: true, line: false });
    s.loft([{ p: at(0.0, 0.13, 0.47), r: [0.09 * H, 0.1 * H], n: 4 }, { p: at(0.2, 0.2, 0.47), r: [0.1 * H, 0.1 * H], n: 4 }, { p: at(0.42, 0.25, 0.27), r: [0.07 * H, 0.08 * H], n: 4 }], ASHFACE, { skin: sk, seg: 6, caps: true, crease: 20 }); // Brauenwulst
    s.loft([{ p: at(0.14, -0.2, 0.4), r: 0.07 * H, n: 3 }, { p: at(0.3, -0.12, 0.35), r: 0.1 * H, n: 3 }, { p: at(0.43, 0.02, 0.1), r: 0.07 * H, n: 3 }], ASHFACE, { skin: sk, seg: 6, caps: true, crease: 20 });
    for (const [x, y, z, l, r] of [[0.07, -0.42, 0.4, 0.34, 0.1], [0.22, -0.4, 0.34, sd > 0 ? 0.42 : 0.26, 0.105], [0.36, -0.32, 0.2, 0.24, 0.095]] as const) s.at(at(x, y, z), [-0.3, 0, PI + x * 0.35], 1, () => column(s, r * H, -0.1 * H, l * H, BASALT, CAP, jaw, x * 50 + sd));
  });
  s.loft([{ p: at(0, 0.12, 0.46), r: [0.06 * H, 0.06 * H], n: 3 }, { p: at(0, -0.14, 0.55), r: [0.09 * H, 0.1 * H], n: 3 }, { p: at(0, -0.2, 0.44), r: [0.08 * H, 0.06 * H], n: 3 }], ASHFACE, { skin: sk, seg: 6, caps: true, crease: 20 });
  s.ball(at(0, -0.3, 0.3), [0.2 * H, 0.05 * H, 0.14 * H], SOOT, { skin: sk, seg: 8, rows: 3, noOcc: true, line: false });
  // Krone: schwerer Reif, lange ungleiche Eisendornen, zwei davon gebrochen
  const cy = c[1] + H * 0.36; s.plate((u, v) => { const a = u * 2 * PI + PI; return [Math.sin(a) * H * (0.47 + 0.04 * v), cy + v * 0.085 - 0.02 * Math.cos(a), c[2] - 0.01 + Math.cos(a) * H * (0.52 + 0.04 * v)]; }, IRON, { skin: sk, trimPaint: RIM, nu: 14, nv: 1, trim: 0.22, closedU: true, from: [0, cy, c[2]], thick: 0.026 });
  const spikes = [0.24, 0.36, 0.16, 0.44, 0.3, 0.2, 0.4]; spikes.forEach((l, i) => {
    const a = (i / spikes.length) * 2 * PI + 0.5, x = Math.sin(a) * H * 0.51, z = Math.cos(a) * H * 0.55, y = cy + 0.05 - 0.02 * Math.cos(a), w = 0.08 * (hash(i) - 0.5), broken = i === 2;
    s.horn([[x, y, c[2] + z], [x * 1.42 + w, y + l * 0.5, c[2] + z * 1.42], [x * 1.3 - w, y + l, c[2] + z * 1.36]], 0.05, IRON, { skin: sk, seg: 5, steps: 4, crease: 22, ...(broken ? { tip: 0.5 } : {}) });
    if (!broken && i % 2) s.horn([[x * 1.25, y + l * 0.35, c[2] + z * 1.25], [x * 1.75, y + l * 0.52, c[2] + z * 1.7]], 0.022, RIM, { skin: sk, seg: 4, steps: 1 });
  });
}
