/** Ausrüstung des Schattenläufers: Schnabelkapuze, Maske, Schalwickel, Krähenschulter, Wurfmesser und Klingen. */
import type { V3 } from '../core/rig';
import { type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { armFrame, glow, leather, metal } from '../parts/body';
import { TIER_GLOW, edgeFor, grip, steelFor, trimFor } from '../parts/weapons';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const VOID: Paint = { c: '#07070c', rough: 1, noise: 0, ao: false };

/** Kapuze: Ringe laufen von der hinteren Spitze zur Öffnung (v = 1 vorn), Schnabel über der Stirn, Mittelnaht. */
export function shadeHood(s: Sculpt, p: Paint, o: { edge: Paint; seam: Paint; beak?: number }) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.44, bk = o.beak ?? 1;
  // Stationen: z, Höhe der Achse, halbe Breite, oben, unten
  const st: [number, number, number, number, number][] = [[-1.14, 0.3, 0.05, 0.05, 0.05], [-0.86, 0.36, 0.22, 0.24, 0.32], [-0.5, 0.16, 0.42, 0.52, 0.6], [-0.1, 0.02, 0.54, 0.72, 0.66], [0.26, 0, 0.52, 0.72, 0.66], [0.52, 0, 0.45, 0.66, 0.62]];
  const at = (v: number) => { const f = Math.min(4.999, v * 5), i = Math.floor(f), k = f - i, e = k * k * (3 - 2 * k) * 0.5 + k * 0.5; return st[i]!.map((x, j) => lerp(x, st[i + 1]![j]!, e)); };
  const fn = (g: number, dz = 0) => (u: number, v: number): V3 => {
    const a = (u - 0.5) * 2 * PI, [z, yc, rx, up, dn] = at(v) as [number, number, number, number, number], ca = Math.cos(a), top = Math.max(0, ca), fr = v ** 5, peak = Math.exp(-((a / 0.42) ** 2));
    return [Math.sin(a) * rx * H * g * (1 - 0.14 * top * top), cy + (yc + ca * (ca > 0 ? up : dn) + 0.07 * peak * (0.3 + 0.7 * v)) * H * g - peak * fr * 0.16 * H * bk, c[2] + (z + fr * (0.34 * bk * Math.exp(-((a / 0.75) ** 2)) - 0.2 * Math.max(0, -ca) - 0.04)) * H + dz];
  };
  const fold = (u: number, v: number) => Math.sin((u - 0.5) * 38 + v * 2) * (1 - v * 0.75) * 0.34 + Math.sin(Math.abs(u - 0.5) * 20 + v * 6) * 0.16 - 0.45 * Math.exp(-(((v - 0.83) / 0.05) ** 2));
  s.cloth(fn(1), p, { skin: 'head', nu: 20, nv: 10, from: [0, cy, c[2]], hem: o.edge, hemW: 0.085, thick: 0.016, crease: 62, hatch: 1.25, shade: (u, v) => 1.04 + fold(u, v) });
  // Scheitelband von der Spitze bis zum Schnabel
  const rim = fn(1.012); s.cloth((u, v) => { const q = rim(0.5 + (u - 0.5) * lerp(0.13, 0.075, v), 0.1 + v * 0.8); return [q[0], q[1] + 0.004, q[2]]; }, o.seam, { skin: 'head', nu: 3, nv: 9, from: [0, cy, c[2]], thick: 0.004, crease: 60, hatch: 1.4, shade: (_u, v) => 1 + 0.22 * Math.sin(v * 40) });
  // Innenfutter und Schattengesicht
  s.loft([{ p: [0, cy - 0.5 * H, c[2] - 0.02], r: [0.2 * H, 0.2 * H] }, { p: [0, cy - 0.3 * H, c[2] + 0.02], r: [0.33 * H, 0.33 * H] }, { p: [0, cy + 0.05 * H, c[2] + 0.02], r: [0.42 * H, 0.36 * H] }, { p: [0, cy + 0.42 * H, c[2] + 0.015], r: [0.32 * H, 0.32 * H] }, { p: [0, cy + 0.56 * H, c[2]], r: 0.05 * H }], VOID, { skin: 'head', seg: 12, flat: true, noOcc: true, crease: 80, line: false });
}
/** Halbmaske über Nase und Kinn mit Atemschlitzen, darüber schräge Augen. */
export function shadeMask(s: Sculpt, p: Paint, o: { trim: Paint; eyes: Paint; slits?: Paint }) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.44, z0 = c[2] + 0.02;
  const f = (u: number, v: number): V3 => { const a = lerp(-1.15, 1.15, u), pt = Math.exp(-((a / 0.3) ** 2)), y = lerp(0.0 + 0.1 * pt - 0.05 * Math.abs(a), -0.44 - 0.08 * pt, v), r = 0.4 - 0.11 * v * v; return [Math.sin(a) * r * H * 0.98, cy + y * H, z0 + (Math.cos(a) * r * 0.94 + pt * 0.09 * (1 - v * 0.5)) * H]; };
  s.plate(f, p, { skin: 'head', trimPaint: o.trim, nu: 8, nv: 3, trim: 0.09, from: [0, cy, z0], thick: 0.006, raise: 0.004, hatch: 0.6 });
  s.both(() => { s.tube([[0.07 * H, cy + 0.12 * H, z0 + 0.4 * H], [0.18 * H, cy + 0.145 * H, z0 + 0.375 * H], [0.31 * H, cy + 0.22 * H, z0 + 0.28 * H]], (t) => H * 0.05 * (1 - t * 0.7), o.eyes, { skin: 'head', seg: 5, steps: 4, noOcc: true, flat: 0.8, line: false } as never);
    for (let i = 0; i < 3; i++) { const u = 0.62 + i * 0.075; s.crack(f, [[u, 0.42], [u + 0.015, 0.6], [u + 0.01, 0.78]], 0.006, o.slits ?? VOID, { skin: 'head', from: [0, cy, z0], lift: 0.0085 }); } });
}
/** Schalwickel: schräge, übereinanderliegende Lagen um Hals und Schultern. */
export function scarf(s: Sculpt, p: Paint, o: { edge?: Paint; k?: number } = {}) {
  const n = s.rig.at('neck'), k = o.k ?? 1, sh = s.rig.body.shW, sk: Skin = ['chest', 'neck'];
  // unterste Lage: Schulterkragen mit Zipfeln
  const lay = (y0: number, y1: number, r0: [number, number], r1: [number, number], tilt: number, ph: number, pt: number, hem?: Paint) => s.cloth((u, v) => { const a = u * 2 * PI, q = Math.sin(v * PI) * 0.014, fo = 0.006 * Math.sin(a * 7 + ph + v * 2) * (0.4 + v), z = Math.cos(a) * (lerp(r0[1], r1[1], v ** 0.8) * k + q + fo); return [Math.sin(a) * (lerp(r0[0], r1[0], v ** 0.8) * k + q + fo), lerp(y0, y1 - pt * Math.max(0, Math.cos(a - 0.35)) ** 4, v) + tilt * Math.sin(a + ph), z - 0.012]; },
    p, { skin: sk, nu: 22, nv: 4, from: [0, n[1] - 0.1, 0], thick: 0.014, crease: 60, hatch: 1.2, shade: (u, v) => 0.98 + 0.26 * Math.sin(u * 2 * PI * 7 + ph + v * 2) - 0.2 * Math.max(0, 0.25 - v) * 4, ...(hem ? { hem, hemW: 0.16 } : {}) });
  lay(n[1] + 0.045, n[1] - 0.115, [0.1, 0.1], [sh * 1.06, 0.182], 0.008, 0.4, 0.1, o.edge);
  lay(n[1] + 0.078, n[1] - 0.045, [0.092, 0.096], [0.162, 0.158], -0.014, 2.1, 0.04);
  lay(n[1] + 0.112, n[1] + 0.02, [0.088, 0.1], [0.126, 0.132], 0.016, 4.2, 0);
}
/** Lanzettförmige Schuppe mit Mittelgrat. Rahmen: Ursprung am Ansatz, −Y zur Spitze, +X nach außen. */
export function lancet(s: Sculpt, p: Paint, trim: Paint, L: number, w: number, skin: Skin, bend = 0.05, nv = 3, tw = 0.16) {
  s.plate((u, v) => { const x = (u - 0.5) * 2, e = w * (0.55 + 0.75 * v) * (v > 0.55 ? 1 - ((v - 0.55) / 0.45) ** 1.7 : 1) + 0.0012; return [bend * v * v + 0.012 * (1 - x * x), -v * L, x * e]; }, p, { skin, trimPaint: trim, nu: 2, nv, trim: tw, from: [-0.3, -L * 0.5, 0], thick: 0.005, raise: 0.003, hatch: 0.5, noOcc: true, ridge: (u) => 0.006 * Math.exp(-(((u - 0.5) / 0.12) ** 2)) });
}
/** Krähenschulter (links): große, gestaffelte Schwungfedern aus Leder oder Stahl unter einer Kappe; nur die unterste Reihe trägt die helle Kante. */
export function crowShoulder(s: Sculpt, p: Paint, p2: Paint, trim: Paint, o: { rows: number; k?: number; flare?: number; glow?: Paint }) {
  const k = o.k ?? 1, fl = o.flare ?? 0.3, sk: Skin = () => ['armL', 0.62, 'shL', 0.38];
  armFrame(s, () => {
    for (let r = o.rows - 1; r >= 0; r--) { const n = r % 2 ? 4 : 3, R = (0.082 - r * 0.004) * k, y = (0.028 - r * 0.07) * k, L = (0.2 - r * 0.016) * k; for (let i = 0; i < n; i++) { const a = lerp(-1.25, 1.25, i / (n - 1)); s.at([Math.cos(a) * R, y, Math.sin(a) * R * 1.1], [0, -a, 0], 1, () => s.at([0, 0, 0], [0, 0, fl * (1 - r * 0.14)], 1, () => lancet(s, r % 2 ? p2 : p, r === o.rows - 1 || r === 0 ? trim : p2, L, (n === 3 ? 0.062 : 0.05) * k, sk, 0.035))); } }
    s.plate((u, v) => { const a = lerp(-2.2, 2.2, u), e = lerp(1.35, -0.02 - 0.16 * Math.cos(a), v), c = Math.cos(e); return [(Math.cos(a) * c * 0.116 - 0.02) * k, Math.sin(e) * 0.085 * k + 0.012, Math.sin(a) * c * 0.122 * k]; }, p, { skin: sk, trimPaint: trim, nu: 7, nv: 3, trim: 0.1, from: [0, -0.05, 0], thick: 0.012, ridge: (u) => 0.014 * Math.exp(-(((u - 0.5) / 0.1) ** 2)) });
    if (o.glow) s.gem([0.112 * k, 0.045 * k, 0], 0.018, 0.03, o.glow, { skin: sk, rot: [0, 0, -0.5], noOcc: true });
  });
}
/** Aufragende Schwungklingen hinter der linken Schulter: halber Krähenflügel, je Klinge Länge und Neigung. */
export function halfWing(s: Sculpt, p: Paint, trim: Paint, n: number, k: number) {
  const sh = s.rig.at('armL'); for (let i = 0; i < n; i++) { const L = (0.44 - i * 0.055) * k, tilt = PI - 0.22 - i * 0.3; s.at([sh[0] * 0.62 + i * 0.022, sh[1] - 0.015 - i * 0.018, -0.105 - i * 0.012], [-0.42, 0.5, 0], 1, () => s.at([0, 0, 0], [0, 0, tilt], 1, () => s.at([0, 0, 0], [0, PI / 2, 0], 1, () => lancet(s, p, trim, L, 0.044 * k, ['chest', 'shL'], 0.11, 4, 0.1)))); }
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
/** Wurfmesser: Ring, Griff, kurze Klinge. Rahmen: +Y Klinge. */
export function throwKnife(s: Sculpt, sk: Skin, blade: Paint, trim: Paint, k = 1, sheath?: Paint) {
  s.tube([[0, -0.07 * k, 0], [0, 0.0, 0]], 0.0085 * k, sheath ?? grip, { skin: sk, seg: 5, steps: 1, noOcc: true });
  s.gem([0, -0.082 * k, 0], 0.016 * k, 0.018 * k, trim, { skin: sk, seg: 6, noOcc: true, waist: 0.3 }); s.gem([0, 0.004 * k, 0], 0.021 * k, 0.012 * k, trim, { skin: sk, seg: 4, noOcc: true });
  s.loft([{ p: [0, 0.008 * k, 0], r: [0.014 * k, 0.004] }, { p: [0, 0.05 * k, 0], r: [0.02 * k, 0.005] }, { p: [0, 0.12 * k, 0], r: [0.001, 0.001] }], blade, { skin: sk, seg: 4, noOcc: true, crease: 20 });
}
/** Wurfmesser auf einem Schultergurt; Lage wie strap(a, b, bulge). */
export function bandolier(s: Sculpt, a: V3, b: V3, bulge: number, ts: number[], blade: Paint, trim: Paint, lea: Paint, wrap: Paint) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const t of ts) { const z = bulge * Math.sin(t * PI) + 0.012; s.at([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + z], [0, 0, ang + PI + 0.35], 1, () => {
    s.loft([{ p: [0, -0.02, 0], r: [0.021, 0.0125], n: 4 }, { p: [0, -0.016, 0], r: [0.023, 0.014], n: 4 }, { p: [0, 0.016, 0], r: [0.023, 0.014], n: 4 }, { p: [0, 0.02, 0], r: [0.021, 0.0125], n: 4 }], lea, { skin: ['chest', 'spine'], seg: 6, noOcc: true, caps: true }); s.at([0, -0.022, 0.004], [0, 0, 0], [1.15, 1.05, 1.6], () => throwKnife(s, ['chest', 'spine'], blade, trim, 1, wrap)); }); }
}

const edge = (t: number) => (t >= 4 ? edgeFor(t) : metal('#dfe6f2', '#f6f9ff'));
/** Dolch mit Blattklinge und Fangparier; liefert die Länge bis zur Spitze. */
export function dagger(s: Sculpt, sk: string, t: number, o: { len?: number; w?: number; guard?: number } = {}): number {
  const L = o.len ?? 0.4, w = (o.w ?? 0.034) * (1 + t * 0.03), tr = trimFor(t), g = o.guard ?? 0.075;
  s.tube([[0, -0.075, 0], [0, 0.06, 0]], (v) => 0.015 + 0.003 * Math.sin(v * 24), grip, { skin: sk, seg: 6, steps: 6, noOcc: true });
  for (const x of [1, -1]) s.horn([[0, 0.066, 0], [x * g * 0.7, 0.07, 0], [x * g * 1.15, 0.12 + t * 0.006, 0]], 0.018, tr, { skin: sk, seg: 5, steps: 4, noOcc: true });
  s.gem([0, 0.07, 0], 0.024, 0.026, t >= 2 ? glow(TIER_GLOW[t]!, 0.8) : tr, { skin: sk, noOcc: true }); s.gem([0, -0.092, 0], 0.022, 0.028, tr, { skin: sk, noOcc: true, waist: 0.3 });
  const pr: [number, number][] = [[0, 0.75], [0.1, 0.6], [0.32, 1.02], [0.58, 1], [0.82, 0.62], [1, 0.02]];
  s.blade(pr.map(([v, q]) => ({ y: 0.08 + v * L, w: w * q, t: 0.014 * (1 - v * 0.6), x: 0.012 * Math.sin(v * PI) })), steelFor(t), edge(t), { skin: sk, noOcc: true, fuller: t >= 2 ? glow(TIER_GLOW[t]!, 0.3 + t * 0.11) : metal('#4a5262') });
  if (t >= 4) s.horn([[w * 0.7, 0.16, 0], [w * 1.9, 0.2, 0], [w * 1.7, 0.3, 0]], 0.012, tr, { skin: sk, seg: 4, noOcc: true });
  return 0.08 + L;
}
/** Kurzschwert: breite, vorn schwere Hiebklinge mit Rückenhaken. */
export function shortsword(s: Sculpt, sk: string, t: number): number {
  const L = 0.62, w = 0.04 * (1 + t * 0.03), tr = trimFor(t);
  s.tube([[0, -0.095, 0], [0, 0.07, 0]], (v) => 0.016 + 0.003 * Math.sin(v * 24), grip, { skin: sk, seg: 6, steps: 7, noOcc: true });
  s.tube([[-0.05, 0.088, 0], [0.03, 0.078, 0], [0.085, 0.045, 0], [0.09, -0.03, 0], [0.04, -0.095, 0]], (v) => 0.013 * (1 - v * 0.4), tr, { skin: sk, seg: 5, steps: 8, noOcc: true }); // Handbügel
  s.gem([0, 0.08, 0], 0.028, 0.032, t >= 2 ? glow(TIER_GLOW[t]!, 0.8) : tr, { skin: sk, noOcc: true }); s.gem([0, -0.11, 0], 0.024, 0.03, tr, { skin: sk, noOcc: true, waist: 0.3 });
  const pr: [number, number, number][] = [[0, 0.8, 0], [0.12, 0.7, 0.002], [0.4, 0.86, 0.006], [0.68, 1.12, 0.012], [0.86, 0.86, 0.004], [1, 0.02, -0.03]];
  s.blade(pr.map(([v, q, x]) => ({ y: 0.09 + v * L, w: w * q, t: 0.016 * (1 - v * 0.55), x })), steelFor(t), edge(t), { skin: sk, noOcc: true, fuller: t >= 2 ? glow(TIER_GLOW[t]!, 0.28 + t * 0.11) : metal('#4a5262') });
  s.horn([[-w * 0.6, 0.09 + L * 0.6, 0], [-w * 1.5, 0.09 + L * 0.72, 0], [-w * 1.7, 0.09 + L * 0.86, 0]], 0.013, tr, { skin: sk, seg: 4, flat: 0.5, noOcc: true });
  if (t >= 4) s.horn([[w * 0.7, 0.15, 0], [w * 1.8, 0.2, 0], [w * 1.6, 0.31, 0]], 0.013, tr, { skin: sk, seg: 4, noOcc: true });
  return 0.09 + L;
}
/** Sichelförmige Schattenklinge: dunkler Kern, leuchtende Schneide, vom Rücken lösen sich Fetzen. */
export function shadowblade(s: Sculpt, sk: string, t: number): number {
  const L = 0.66, w = 0.036 * (1 + t * 0.04), tr = trimFor(t), vio = ['#8a6bd0', '#9468e6', '#a35cff', '#b05cff', '#c45cff', '#ff4dc0'][t]!, core: Paint = { c: '#33264f', c2: '#1c1430', raw: true, rough: 1, noise: 0.3 }, edge = glow(vio, 0.62 + t * 0.05), wisp = glow('#5b34a8', 0.42, '#9a62ff');
  const bow = (v: number) => 0.13 * v * v - 0.05 * v, X = (v: number) => -bow(v);
  s.tube([[0, -0.085, 0], [0, 0.06, 0]], (v) => 0.015 + 0.003 * Math.sin(v * 24), leather('#3a2c44', '#54405f'), { skin: sk, seg: 6, steps: 6, noOcc: true });
  s.horn([[0, 0.066, 0], [0.055, 0.075, 0], [0.095, 0.04, 0]], 0.019, tr, { skin: sk, seg: 5, steps: 4, noOcc: true }); s.horn([[0, 0.066, 0], [-0.05, 0.075, 0], [-0.075, 0.13, 0]], 0.017, tr, { skin: sk, seg: 5, steps: 4, noOcc: true });
  s.gem([0, 0.07, 0], 0.026, 0.03, glow(vio, 0.9), { skin: sk, noOcc: true }); s.horn([[0, -0.08, 0], [0.012, -0.115, 0], [0.034, -0.135, 0]], 0.016, tr, { skin: sk, seg: 5, steps: 3, noOcc: true });
  const pr: [number, number][] = [[0, 0.62], [0.12, 0.8], [0.35, 1.04], [0.6, 1], [0.8, 0.74], [0.93, 0.36], [1, 0.02]];
  s.blade(pr.map(([v, q]) => ({ y: 0.08 + v * L, w: w * q, t: 0.013 * (1 - v * 0.6), x: X(v) })), core, edge, { skin: sk, noOcc: true });
  for (const [v, l] of [[0.22, 0.1], [0.42, 0.14], [0.62, 0.13], [0.8, 0.1]] as const) { const x = X(v) - w * 0.7, y = 0.08 + v * L; s.horn([[x, y, 0], [x - 0.022 - l * 0.12, y + l * 0.35, 0.004], [x - 0.02 - l * 0.35, y + l * (1 + t * 0.05), -0.004]], 0.015, wisp, { skin: sk, seg: 4, steps: 4, flat: 0.45, noOcc: true, line: false }); }
  return 0.08 + L;
}
