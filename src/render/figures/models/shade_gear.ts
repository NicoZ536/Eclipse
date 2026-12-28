/** Ausrüstung des Schattenläufers: Zipfelkapuze, Maske, Schalwickel, Krähenschulter, Wurfmesser und Klingen. */
import type { V3 } from '../core/rig';
import { type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { armFrame, glow, metal } from '../parts/body';
import { strap } from '../parts/gear';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const VOID: Paint = { c: '#191226', rough: 1, noise: 0, ao: false, raw: true };
/** Einzige Leuchtfarbe der Klasse: grelles Violett, je Waffen- bzw. Rüstungsstufe kräftiger */
export const VIOLET = ['#8d7ab8', '#9a78dc', '#a35cff', '#a35cff', '#b06cff', '#bd80ff'];
const GOLD = ['#6d6370', '#8a765a', '#a98548', '#c29a4c', '#d8ac52', '#ecc56a'];
/** Fast schwarzes Leder; Ton bleibt unverändert, damit nur Schraffur und Goldkante ihn aufhellen */
export const dark = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => ({ c, ...(c2 ? { c2 } : {}), raw: true, rough: 0.8, noise: 0.25, ...o });
export const goldTrim = (t: number): Paint => (t ? metal(GOLD[t]!, undefined, { metal: 0.7 }) : dark('#6a6272'));
const grip = dark('#3a3246', '#51475f');

/**
 * Kapuze: Ringe laufen von der hinteren Spitze zur Öffnung (v = 1 vorn). Runder Schädel, dahinter ein langer Zipfel, der in den Nacken fällt;
 * die Öffnung weicht oben zurück, damit die Kamera von schräg oben das Gesicht sieht.
 */
export function shadeHood(s: Sculpt, p: Paint, o: { edge: Paint; seam: Paint }) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.44;
  // Stationen: z, Höhe der Achse, halbe Breite, oben, unten
  const st: [number, number, number, number, number][] = [[-1.5, -0.5, 0.03, 0.03, 0.03], [-0.84, 0.02, 0.15, 0.15, 0.16], [-0.6, 0.08, 0.46, 0.54, 0.54], [-0.2, 0.03, 0.63, 0.76, 0.66], [0.16, 0, 0.61, 0.78, 0.68], [0.44, 0, 0.53, 0.75, 0.7]];
  const at = (v: number) => { const f = Math.min(4.999, v * 5), i = Math.floor(f), k = f - i, e = k * k * (3 - 2 * k) * 0.5 + k * 0.5; return st[i]!.map((x, j) => lerp(x, st[i + 1]![j]!, e)); };
  const fn = (g: number) => (u: number, v: number): V3 => {
    const a = (u - 0.5) * 2 * PI, [z, yc, rx, up, dn] = at(v) as [number, number, number, number, number], ca = Math.cos(a), top = Math.max(0, ca), fr = v ** 5, peak = Math.exp(-((a / 0.4) ** 2));
    return [Math.sin(a) * rx * H * g * (1 - 0.14 * top * top) - 0.5 * H * (1 - Math.min(1, v * 3.4)) ** 2, cy + (yc + ca * (ca > 0 ? up : dn) + 0.07 * peak * (0.3 + 0.7 * v)) * H * g, c[2] + (z + fr * (0.1 * peak - 0.13 * top - 0.05 * Math.max(0, -ca))) * H];
  };
  // Knoten: bindet den Zipfel ab, damit der runde Hinterkopf für sich steht
  { const k = at(0.2), q = fn(1)(0.5, 0.2), y = cy + k[1]! * H; s.loft([[0.05, 0.13], [0.02, 0.2], [-0.08, 0.2], [-0.11, 0.13]].map(([z, e]) => ({ p: [q[0], y, c[2] + (k[0]! + z!) * H] as V3, r: e! * H })), o.edge, { skin: 'head', seg: 8, crease: 40, caps: true }); }
  const fold = (u: number, v: number) => Math.sin((u - 0.5) * 38 + v * 2) * (1 - v * 0.75) * 0.3 + Math.sin(Math.abs(u - 0.5) * 20 + v * 6) * 0.14 - 0.4 * Math.exp(-(((v - 0.83) / 0.05) ** 2));
  s.cloth(fn(1), p, { skin: 'head', nu: 20, nv: 10, from: [0, cy, c[2]], hem: o.edge, hemW: 0.085, thick: 0.016, crease: 62, hatch: 1.25, shade: (u, v) => 1.04 + fold(u, v) });
  // Scheitelband vom Zipfel bis zur Stirn
  const rim = fn(1.012); s.cloth((u, v) => { const q = rim(0.5 + (u - 0.5) * lerp(0.13, 0.075, v), 0.1 + v * 0.8); return [q[0], q[1] + 0.004, q[2]]; }, o.seam, { skin: 'head', nu: 3, nv: 9, from: [0, cy, c[2]], thick: 0.004, crease: 60, hatch: 1.4, shade: (_u, v) => 1 + 0.22 * Math.sin(v * 40) });
  // Innenfutter und Schattengesicht
  s.loft([{ p: [0, cy - 0.5 * H, c[2] - 0.02], r: [0.2 * H, 0.2 * H] }, { p: [0, cy - 0.3 * H, c[2] + 0.02], r: [0.35 * H, 0.33 * H] }, { p: [0, cy + 0.05 * H, c[2] + 0.02], r: [0.46 * H, 0.36 * H] }, { p: [0, cy + 0.42 * H, c[2] + 0.015], r: [0.38 * H, 0.32 * H] }, { p: [0, cy + 0.6 * H, c[2]], r: 0.05 * H }], VOID, { skin: 'head', seg: 12, flat: true, noOcc: true, crease: 80, line: false });
}
/** Halbmaske über Nase und Kinn mit Atemschlitzen, darüber große schräge Augen: der Lesepunkt der Figur auf Spielgröße. */
export function shadeMask(s: Sculpt, p: Paint, o: { trim: Paint; eyes: Paint; slits?: Paint }) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.44, z0 = c[2] + 0.02;
  const f = (u: number, v: number): V3 => { const a = lerp(-1.15, 1.15, u), pt = Math.exp(-((a / 0.3) ** 2)), y = lerp(-0.02 + 0.1 * pt - 0.05 * Math.abs(a), -0.46 - 0.08 * pt, v), r = 0.43 - 0.12 * v * v; return [Math.sin(a) * r * H * 0.98, cy + y * H, z0 + (Math.cos(a) * r * 0.94 + pt * 0.09 * (1 - v * 0.5)) * H]; };
  s.plate(f, p, { skin: 'head', trimPaint: o.trim, nu: 8, nv: 3, trim: 0.09, from: [0, cy, z0], thick: 0.006, raise: 0.004, hatch: 0.6 });
  s.both(() => { s.tube([[0.07 * H, cy + 0.12 * H, z0 + 0.41 * H], [0.2 * H, cy + 0.16 * H, z0 + 0.39 * H], [0.37 * H, cy + 0.29 * H, z0 + 0.27 * H]], (t) => H * 0.092 * (1 - t) ** 0.6 * (0.55 + 0.45 * Math.min(1, t * 4)) + 0.001, o.eyes, { skin: 'head', seg: 6, steps: 5, noOcc: true, flat: 0.8, line: false } as never);
    for (let i = 0; i < 3; i++) { const u = 0.62 + i * 0.075; s.crack(f, [[u, 0.42], [u + 0.015, 0.6], [u + 0.01, 0.78]], 0.006, o.slits ?? VOID, { skin: 'head', from: [0, cy, z0], lift: 0.0085 }); } });
}
/** Schalwickel: schräge, übereinanderliegende Lagen um Hals und Schultern. */
export function scarf(s: Sculpt, p: Paint, o: { edge?: Paint; k?: number } = {}) {
  const n = s.rig.at('neck'), k = o.k ?? 1, sh = s.rig.body.shW, sk: Skin = ['chest', 'neck'];
  // unterste Lage: Schulterkragen mit Zipfeln
  const lay = (y0: number, y1: number, r0: [number, number], r1: [number, number], tilt: number, ph: number, pt: number, hem?: Paint) => s.cloth((u, v) => { const a = u * 2 * PI, q = Math.sin(v * PI) * 0.026, fo = 0.009 * Math.sin(a * 7 + ph + v * 2) * (0.4 + v), z = Math.cos(a) * (lerp(r0[1], r1[1], v ** 0.8) * k + q + fo); return [Math.sin(a) * (lerp(r0[0], r1[0], v ** 0.8) * k + q + fo), lerp(y0, y1 - pt * Math.max(0, Math.cos(a - 0.35)) ** 4, v) + tilt * Math.sin(a + ph), z - 0.012]; },
    p, { skin: sk, nu: 22, nv: 4, from: [0, n[1] - 0.1, 0], thick: 0.014, crease: 60, hatch: 1.2, shade: (u, v) => 0.98 + 0.4 * Math.sin(u * 2 * PI * 7 + ph + v * 2) - 0.32 * Math.max(0, v - 0.7) * 3, ...(hem ? { hem, hemW: 0.16 } : {}) });
  lay(n[1] + 0.045, n[1] - 0.115, [0.1, 0.1], [sh * 1.06, 0.182], 0.008, 0.4, 0.1, o.edge);
  lay(n[1] + 0.078, n[1] - 0.045, [0.092, 0.096], [0.162, 0.158], -0.014, 2.1, 0.04);
  lay(n[1] + 0.112, n[1] + 0.02, [0.088, 0.1], [0.126, 0.132], 0.016, 4.2, 0);
}
/** Lanzettförmige Schuppe mit Mittelgrat. Rahmen: Ursprung am Ansatz, −Y zur Spitze, +X nach außen. */
export function lancet(s: Sculpt, p: Paint, trim: Paint, L: number, w: number, skin: Skin, bend = 0.05, nv = 3, tw = 0.16, both = false) {
  for (const side of both ? [-0.3, 0.45] : [-0.3]) s.plate((u, v) => { const x = (u - 0.5) * 2, e = w * (0.55 + 0.75 * v) * (v > 0.55 ? 1 - ((v - 0.55) / 0.45) ** 1.7 : 1) + 0.0012; return [bend * v * v + 0.012 * (1 - x * x), -v * L, x * e]; }, p, { skin, trimPaint: trim, nu: 2, nv, trim: tw, from: [side, -L * 0.5, 0], thick: 0.005, raise: 0.003, hatch: 0.5, noOcc: true, inner: !both, ridge: (u) => 0.006 * Math.exp(-(((u - 0.5) / 0.12) ** 2)) });
}
/** Krähenschulter (links): große, gestaffelte Schwungfedern aus Leder oder Stahl unter einer Kappe; nur die unterste Reihe trägt die helle Kante. */
export function crowShoulder(s: Sculpt, p: Paint, p2: Paint, trim: Paint, o: { rows: number; k?: number; flare?: number; glow?: Paint }) {
  const k = o.k ?? 1, fl = o.flare ?? 0.3, sk: Skin = () => ['armL', 0.62, 'shL', 0.38];
  armFrame(s, () => {
    for (let r = o.rows - 1; r >= 0; r--) { const n = r % 2 ? 4 : 3, R = (0.082 - r * 0.004) * k, y = (0.028 - r * 0.07) * k, L = (0.2 - r * 0.016) * k; for (let i = 0; i < n; i++) { const a = lerp(-1.25, 1.25, i / (n - 1)); s.at([Math.cos(a) * R, y, Math.sin(a) * R * 1.1], [0, -a, 0], 1, () => s.at([0, 0, 0], [0, 0, fl * (1 - r * 0.14)], 1, () => lancet(s, r % 2 ? p2 : p, r === o.rows - 1 || o.rows > 2 ? trim : p2, L, (n === 3 ? 0.062 : 0.05) * k, sk, 0.035))); } }
    s.plate((u, v) => { const a = lerp(-2.2, 2.2, u), e = lerp(1.35, -0.02 - 0.16 * Math.cos(a), v), c = Math.cos(e); return [(Math.cos(a) * c * 0.116 - 0.02) * k, Math.sin(e) * 0.085 * k + 0.012, Math.sin(a) * c * 0.122 * k]; }, p, { skin: sk, trimPaint: trim, nu: 7, nv: 3, trim: 0.1, from: [0, -0.05, 0], thick: 0.012, ridge: (u) => 0.014 * Math.exp(-(((u - 0.5) / 0.1) ** 2)) });
    if (o.glow) s.gem([0.112 * k, 0.045 * k, 0], 0.018, 0.03, o.glow, { skin: sk, rot: [0, 0, -0.5], noOcc: true });
  });
}
/** Aufragende Schwungklingen hinter der linken Schulter: halber Krähenflügel, je Klinge Länge und Neigung. */
export function halfWing(s: Sculpt, p: Paint, trim: Paint, n: number, k: number) {
  const sh = s.rig.at('armL'); for (let i = 0; i < n; i++) { const L = (0.56 - i * 0.06) * k, tilt = PI - 0.3 - i * 0.34; s.at([sh[0] * 0.62 + i * 0.022, sh[1] - 0.015 - i * 0.018, -0.105 - i * 0.012], [-0.95, 0.35, 0], 1, () => s.at([0, 0, 0], [0, 0, tilt], 1, () => s.at([0, 0, 0], [0, PI / 2, 0], 1, () => lancet(s, p, trim, L, 0.056 * k, ['chest', 'shL'], 0.13, 4, 0.14, true)))); }
}
/** Weiter Ärmel bis unter den Ellbogen mit gestauchten Falten (links). */
export function foldSleeve(s: Sculpt, p: Paint, o: { r?: number; to?: number } = {}) {
  const L = s.rig.body.armU + s.rig.body.armL, r = o.r ?? 1, to = o.to ?? 0.6, prof: [number, number][] = [[-0.2, 0.034], [-0.1, 0.062], [0.02, 0.074], [0.12, 0.076], [0.22, 0.07], [0.31, 0.072], [0.38, 0.063], [0.44, 0.068], [0.5, 0.06], [0.56, 0.066], [to, 0.05]];
  armFrame(s, () => s.loft(prof.map(([t, q], i) => ({ p: t < 0 ? [t * 0.36, 0.028 + t * 0.09, 0] : [0, -t * L, 0], r: [q * r, q * r * 1.08], f: (a: number) => 1 + 0.05 * Math.sin(a * 3 + i * 2.1) })), p, { skin: ['shL', 'armL', 'foreL'], seg: 11, crease: 60, caps: true, hatch: 1.15, shade: (a, v) => 1 + 0.42 * Math.sin(v * 30 + Math.sin(a) * 2.4) * Math.min(1, v * 2.2) + 0.14 * Math.sin(a * 4 + v * 9) }));
}
/** Weite Hose, über dem Knie und Schaft gestaucht (links). */
export function trousers(s: Sculpt, p: Paint, r = 1) {
  const b = s.rig.body, L = b.legU + b.legL, h = s.rig.at('legL'), prof: [number, number, number][] = [[-0.07, 0.088, 0], [0.05, 0.102, 0], [0.16, 0.1, 0.004], [0.27, 0.094, 0.006], [0.35, 0.09, 0.008], [0.41, 0.079, 0.008], [0.46, 0.082, 0.008], [0.52, 0.068, 0.004], [0.6, 0.072, -0.004], [0.7, 0.066, -0.01], [0.86, 0.048, -0.006]];
  s.loft(prof.map(([t, q, z], i) => ({ p: [h[0], h[1] - t * L, z], r: [q * r, q * r * 1.07], f: (a: number) => 1 + 0.045 * Math.sin(a * 3 + i * 1.7) })), p, { skin: ['legL', 'shinL'], seg: 11, crease: 60, flat: true, hatch: 1.2, shade: (a, v) => 1 + 0.38 * Math.sin(v * 26 + Math.cos(a) * 2.6) * Math.min(1, v * 1.6) + 0.18 * Math.sin(a * 4 + v * 6) - 0.25 * Math.max(0, -Math.cos(a)) * (v < 0.4 ? 1 : 0) });
}
/** Gewickeltes Lederwams: linke Bahn liegt schräg über der rechten, Rücken aus einem Stück. */
export function jerkin(s: Sculpt, p: Paint, p2: Paint, trim: Paint, o1: { back?: boolean; top?: number } = {}) {
  const tail = 0.03, top = o1.top ?? 0.88;
  const h = s.rig.body.hipH, sh = s.rig.at('armL')[1], k = s.rig.body.shW / 0.188, sk: Skin = ['chest', 'spine', 'hips'], Y = (t: number) => h + (sh - h) * t;
  const form = (a: number, t: number, g: number): V3 => { const ch = Math.exp(-(((t - 0.66) / 0.24) ** 2)), rx = lerp(0.136, 0.18, Math.min(1, Math.max(0, (t - 0.22) / 0.42))) * k * (t < 0.2 ? 1 + (0.2 - t) * 0.5 : 1) * (t > 0.78 ? 1 - (t - 0.78) * 0.9 : 1), rz = (0.103 + 0.034 * ch) * (t < 0.2 ? 1 + (0.2 - t) * 0.5 : 1) * (t > 0.78 ? 1 - (t - 0.78) * 0.7 : 1); return [Math.sin(a) * (rx + g), Y(t), Math.cos(a) * (rz + g)]; };
  const o = { skin: sk, trimPaint: trim, trim: 0.07, from: [0, Y(0.5), 0] as V3, thick: 0.009, nv: 5 };
  if (o1.back !== false) s.plate((u, v) => form(lerp(1.75, 2 * PI - 1.75, u), lerp(0.9, tail, v), 0.004), p, { ...o, nu: 7, hatch: 1.2 });
  s.plate((u, v) => form(lerp(-1.9, 0.35, u), lerp(top - 0.1 * u, tail, v), 0.002), p2, { ...o, nu: 6 });
  s.plate((u, v) => { const t = lerp(top, tail, v), in0 = lerp(0.12, -0.85, Math.min(1, v * 1.15)); return form(lerp(in0, 1.9, u), t - (1 - v) * 0.12 * (1 - u) ** 2, 0.013); }, p, { ...o, nu: 6, hatch: 0.9 });
}
/** Lederkappe der freien Schulter mit Naht und Schnalle (links). */
export function softCap(s: Sculpt, p: Paint, trim: Paint, k = 1) {
  const sk: Skin = () => ['armL', 0.6, 'shL', 0.4];
  armFrame(s, () => { for (const [y, r, h] of [[-0.045, 0.094, 0.075], [0, 0.102, 0]] as const) s.plate((u, v) => { const a = lerp(-1.95, 1.95, u), pt = Math.exp(-((a / 0.5) ** 2)); if (h) return [Math.cos(a) * r * k * (1 + v * 0.05), y * k - v * (h + 0.022 * pt) * k, Math.sin(a) * r * k * 1.06]; const e = lerp(1.35, -0.3 - 0.25 * pt, v), c = Math.cos(e); return [(Math.cos(a) * c * r - 0.012) * k, Math.sin(e) * 0.09 * k + 0.004, Math.sin(a) * c * r * 1.08 * k]; }, p, { skin: sk, trimPaint: trim, nu: 6, nv: h ? 1 : 3, trim: 0.1, from: [0, -0.05, 0], thick: 0.01, hatch: h ? 1.42 : 0.5 }); });
}
/** Bauchharnisch: drei übereinanderliegende Winkel aus gehärtetem Leder, Spitze zur Mitte; nur der unterste trägt die Metallkante */
export function lamellar(s: Sculpt, p: Paint, edge: Paint, trim: Paint, o: { n?: number; y0?: number; y1?: number; k?: number } = {}) {
  const h = s.rig.body.hipH, sh = s.rig.at('armL')[1], Y = (t: number) => h + (sh - h) * t, n = o.n ?? 3, k = o.k ?? s.rig.body.shW / 0.188, a0 = o.y0 ?? 0.6, a1 = o.y1 ?? 0.12;
  for (let i = n - 1; i >= 0; i--) { const t0 = lerp(a0, a1, i / n), t1 = t0 - (a0 - a1) / n * 1.5; s.plate((u, v) => { const a = lerp(-1.3, 1.3, u), m = 1 - Math.abs(a) / 1.3, t = lerp(t0, t1, v) - 0.1 * m ** 1.4 * v + 0.05 * (1 - m), w = Math.min(1, Math.max(0, (t - 0.18) / 0.45)), g = 0.021 + 0.006 * v + (n - i) * 0.0015; return [Math.sin(a) * (lerp(0.134, 0.176, w) * k + g), Y(t), Math.cos(a) * (lerp(0.101, 0.133, w) + g)]; }, p, { skin: ['spine', 'chest', 'hips'], trimPaint: i === n - 1 ? trim : edge, nu: 8, nv: 1, trim: 0.13, from: [0, Y((t0 + t1) / 2), 0], thick: 0.007, raise: 0.004, hatch: 0.7, studs: 3, ridge: (u) => 0.008 * Math.exp(-(((u - 0.5) / 0.09) ** 2)) }); }
}
/** Schulterriemen mit Wurfmessern: a oben, b unten; die Messer stecken quer in ledernen Schlaufen */
export function bandolier(s: Sculpt, p: Paint, blade: Paint, trim: Paint, a: V3, b: V3, o: { n: number; bulge: number; w?: number }) {
  strap(s, p, a, b, { w: o.w ?? 0.028, bulge: o.bulge, buckle: trim, at: 0.06 }); const dx = b[0] - a[0], dy = b[1] - a[1], ang = Math.atan2(dx, -dy), sk: Skin = ['chest', 'spine'];
  for (let i = 0; i < o.n; i++) { const t = 0.24 + (i / Math.max(1, o.n - 1)) * 0.52; s.at([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + o.bulge * Math.sin(t * PI) + 0.018], [0, 0.35 - t * 0.5, ang + 1.9], 0.95, () => throwKnife(s, sk, blade, trim, 1.05)); }
}
/** Riemen über Spann und Knöchel (links, Nahstufe) */
export function bootWraps(s: Sculpt, p: Paint) {
  const a = s.rig.at('footL'); for (const [y, z, r, q, tilt] of [[1.12, 0.0, 0.054, 0.062, 0.25], [0.62, 0.055, 0.053, 0.055, 1.0]] as const) s.at([a[0], a[1] * y, z], [tilt, 0, 0], 1, () => s.loft([[-0.012, 0.96], [-0.009, 1.06], [0.009, 1.06], [0.012, 0.96]].map(([d, e]) => ({ p: [0, d!, 0] as V3, r: [r * e!, q * e!] as [number, number] })), p, { skin: 'footL', seg: 9, crease: 30, noOcc: true }));
}
/** Messerscheide am Oberschenkel mit zwei Riemen (links) */
export function thighSheath(s: Sculpt, p: Paint, wrap: Paint, trim: Paint) {
  const h = s.rig.at('legL'), x = h[0] + 0.1, y = h[1] - 0.2, sk = 'legL'; for (const d of [0.055, -0.045]) s.loft([[-0.012, 0.96], [-0.009, 1.05], [0.009, 1.05], [0.012, 0.96]].map(([q, e]) => ({ p: [h[0], y + d + q!, 0.006] as V3, r: [0.1 * e! * (1 - d * -0.6), 0.107 * e! * (1 - d * -0.6)] as [number, number] })), wrap, { skin: sk, seg: 9, crease: 30, noOcc: true });
  s.at([x + 0.012, y, 0.02], [0, 0, 0.1], 1, () => { s.loft([{ p: [0, 0.09, 0], r: [0.014, 0.03], n: 3 }, { p: [0, 0.05, 0], r: [0.017, 0.034], n: 3 }, { p: [0, -0.08, 0], r: [0.013, 0.025], n: 3 }, { p: [0, -0.13, 0], r: [0.005, 0.008] }], p, { skin: sk, seg: 7, caps: true, crease: 45 }); s.loft([{ p: [0, 0.082, 0], r: [0.019, 0.036], n: 3 }, { p: [0, 0.1, 0], r: [0.019, 0.036], n: 3 }], trim, { skin: sk, seg: 7, caps: true, crease: 30, noOcc: true }); s.tube([[0, 0.1, 0], [0, 0.19, 0.006]], 0.0115, grip, { skin: sk, seg: 6, steps: 2, noOcc: true }); s.ball([0, 0.198, 0.006], 0.016, trim, { skin: sk, seg: 6, rows: 4, noOcc: true }); });
}
/** Wurfmesser: Ring, Griff, kurze Klinge. Rahmen: +Y Klinge. */
export function throwKnife(s: Sculpt, sk: Skin, blade: Paint, trim: Paint, k = 1, sheath?: Paint) {
  s.tube([[0, -0.07 * k, 0], [0, 0.0, 0]], 0.0085 * k, sheath ?? grip, { skin: sk, seg: 5, steps: 1, noOcc: true });
  s.gem([0, -0.082 * k, 0], 0.016 * k, 0.018 * k, trim, { skin: sk, seg: 6, noOcc: true, waist: 0.3 }); s.gem([0, 0.004 * k, 0], 0.021 * k, 0.012 * k, trim, { skin: sk, seg: 4, noOcc: true });
  s.loft([{ p: [0, 0.008 * k, 0], r: [0.014 * k, 0.004] }, { p: [0, 0.05 * k, 0], r: [0.02 * k, 0.005] }, { p: [0, 0.12 * k, 0], r: [0.001, 0.001] }], blade, { skin: sk, seg: 4, noOcc: true, crease: 20 });
}
/** Beinwickel (links): gekreuzte Riemen am Schienbein, Lederschiene und spitze Kniekappe je nach Stufe. */
export function wrapGreave(s: Sculpt, wrap: Paint, lea: Paint, trim: Paint, o: { shin: boolean; knee: boolean }) {
  const k = s.rig.at('shinL'), L = s.rig.body.legL, band = (d: number, r: number, h: number, sk: string, tilt: number) => s.loft([[-1, 0.96], [-0.7, 1.08], [0.7, 1.08], [1, 0.96]].map(([q, e]) => ({ p: [k[0] + tilt * q! * 0.4, k[1] - d + q! * h, -0.006] as V3, r: [r * e!, r * e! * 1.08] as [number, number] })), wrap, { skin: sk, seg: 9, crease: 30 });
  band(-0.17, 0.088, 0.02, 'legL', 0.03); if (!o.shin) for (let i = 0; i < 3; i++) band(0.12 + i * 0.07, 0.068 - i * 0.005, 0.017, 'shinL', i % 2 ? 0.03 : -0.03);
  if (o.shin) s.plate((u, v) => { const a = lerp(-1.5, 1.7, u), r = lerp(0.08, 0.06, v); return [k[0] + Math.sin(a) * r, k[1] - 0.06 - v * L * 0.62 - 0.03 * Math.cos(a) * v, -0.008 + Math.cos(a) * r * 1.14]; }, lea, { skin: 'shinL', trimPaint: trim, nu: 5, nv: 3, trim: 0.1, from: [k[0], k[1] - 0.2, 0], thick: 0.011, hatch: 0.7 });
  if (o.knee) s.plate((u, v) => { const a = lerp(-1.25, 1.25, u), pt = Math.exp(-((a / 0.45) ** 2)), e = lerp(0.75 + 0.45 * pt, -0.75 - 0.3 * pt, v); return [k[0] + Math.sin(a) * Math.cos(e) * 0.082, k[1] + Math.sin(e) * 0.095, 0.006 + Math.cos(a) * Math.cos(e) * 0.098]; }, lea, { skin: ['legL', 'shinL'], trimPaint: trim, nu: 5, nv: 3, trim: 0.13, from: k, thick: 0.013 });
}
