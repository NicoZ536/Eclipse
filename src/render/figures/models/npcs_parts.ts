/** Gemeinsame Bauteile der Bewohner: Rumpfhüllen, Ärmel, Bärte, Hüte, Bücher, Laternen, Kleinkram. */
import type { Rig, V3 } from '../core/rig';
import { curve, type Paint, type Ring, type Sculpt, type Skin } from '../core/sculpt';
import { armFrame, headShape, leather, metal, type HeadOpt, type TorsoShape } from '../parts/body';
import { chainSkin } from '../parts/gear';
import type { ClipSet, StanceOverride } from '../anim/clips';

export const PI = Math.PI;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const DARK: Paint = { c: '#0a0a10', noise: 0, ao: false };

// ---------------------------------------------------------------- Rumpf
/** Fläche über dem Rumpf aus `torso` (gleiche Formangaben): t = 0 Hüfte … 1 Schulter, a = Azimut ab vorn Richtung +X. */
export function trunk(s: Sculpt, o: TorsoShape = {}) {
  const b = s.rig.body, h = b.hipH, sh = s.rig.at('armL')[1], c = (o.chest ?? 1) * (b.shW / 0.205), w = o.waist ?? 1, hp = (o.hip ?? 1) * (b.hipW / 0.105), d = o.depth ?? 1, be = o.belly ?? 0, bu = o.bust ?? 0;
  const T: [number, number, number, number][] = [[-0.24, 0.1 * hp, 0.085 * d, 0.085 * d], [-0.1, 0.152 * hp, 0.105 * d, 0.118 * d], [0.06, 0.147 * hp, 0.1 * d + be * 0.05, 0.106 * d], [0.26, 0.122 * w, 0.09 * d + be * 0.1, 0.084 * d], [0.45, 0.138 * c, 0.105 * d + be * 0.06, 0.098 * d], [0.66, 0.168 * c, (0.128 + bu * 0.016) * d, 0.115 * d], [0.84, 0.182 * c, (0.12 + bu * 0.01) * d, 0.114 * d], [0.97, 0.176 * c, 0.088 * d, 0.096 * d], [1.05, 0.125 * c, 0.068 * d, 0.07 * d], [1.13, 0.068, 0.058, 0.058], [1.2, 0.052, 0.052, 0.052]];
  return (a: number, t: number, grow = 0): V3 => {
    let i = 0; while (i < T.length - 2 && t > T[i + 1]![0]) i++;
    const A = T[i]!, B = T[i + 1]!, k = Math.min(1, Math.max(0, (t - A[0]) / (B[0] - A[0]))), q = k * k * (3 - 2 * k), sa = Math.sin(a), ca = Math.cos(a), e = 2 / 2.3;
    const rx = lerp(A[1], B[1], q) + grow, rz = (ca >= 0 ? lerp(A[2], B[2], q) : lerp(A[3], B[3], q)) + grow;
    return [Math.sign(sa) * Math.abs(sa) ** e * rx, h + (sh - h) * t, Math.sign(ca) * Math.abs(ca) ** e * rz];
  };
}
export interface WrapOpt { t0: number; t1: number; az?: [number, number]; grow?: number; /** zusätzliche Weite am unteren Rand */ flare?: number; hem?: Paint; edge?: Paint; edgeW?: number; hemW?: number; wear?: number; nu?: number; nv?: number; folds?: number; foldN?: number; skin?: Skin; hatch?: number; /** Randverlauf unten/oben je Azimut */ drop?: (a: number) => number; rise?: (a: number) => number }
/** Tuch- oder Lederhülle um den Rumpf: Weste, Mieder, Schurzlatz. */
export function wrap(s: Sculpt, p: Paint, body: ReturnType<typeof trunk>, o: WrapOpt) {
  const [a0, a1] = o.az ?? [0, 2 * PI], g = o.grow ?? 0.014, fo = o.folds ?? 0, n = o.foldN ?? 12;
  const fn = (u: number, v: number): V3 => { const a = lerp(a0, a1, u), t = lerp(o.t1 + (o.rise?.(a) ?? 0), o.t0 + (o.drop?.(a) ?? 0), v); return body(a, t, g + (o.flare ?? 0) * v * v + fo * Math.sin(a * n) * 0.008); };
  s.cloth(fn, p, { skin: o.skin ?? ['chest', 'spine', 'hips'], nu: o.nu ?? 14, nv: o.nv ?? 6, from: [0, body(0, (o.t0 + o.t1) / 2)[1], 0], thick: 0.012, crease: 65, ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.07 } : {}), ...(o.edge ? { edge: o.edge, edgeW: o.edgeW ?? 0.06 } : {}), wear: o.wear ?? 0, ...(o.hatch !== undefined ? { hatch: o.hatch } : {}), shade: (u, v) => 1 + fo * 0.22 * Math.sin(lerp(a0, a1, u) * n) - 0.12 * v });
  return fn;
}
/** Schmales Band auf einer Fläche, folgt (u, v)-Punkten: Riemen, Naht, Ruß, Narbe. */
export function band(s: Sculpt, fn: (u: number, v: number) => V3, pts: [number, number][], w: number, p: Paint, sk: Skin, from: V3, lift = 0.01) { s.crack((u, v) => fn(1 - u, v), pts.map(([u, v]) => [1 - u, v]), w, p, { skin: sk, from, lift }); } // gespiegelt, damit die Vorderseite nach außen zeigt

// ---------------------------------------------------------------- Ärmel
export interface SleeveOpt { /** Bereich in Armlängen */ from?: number; to?: number; r0?: number; r1?: number; /** hängende Weite am Handgelenk */ bell?: number; puff?: number; cuff?: Paint; cuffLen?: number; cuffR?: number; folds?: number; lining?: Paint }
/** Weiter Ärmel (links). Die Weite hängt nach hinten; bei angewinkeltem Arm also nach unten. */
export function sleeve(s: Sculpt, p: Paint, o: SleeveOpt = {}) {
  const b = s.rig.body, L = b.armU + b.armL, t0 = o.from ?? -0.16, t1 = o.to ?? 0.94, r0 = o.r0 ?? 0.07, r1 = o.r1 ?? 0.058, be = o.bell ?? 0, pf = o.puff ?? 0, fo = o.folds ?? 1, sk: Skin = ['shL', 'armL', 'foreL'];
  const ring = (t: number, g = 0): Ring => { const k = Math.max(0, (t - t0) / (t1 - t0)), e = k ** 2.4, sh = t < 0.04 ? Math.sqrt(Math.max(0.12, 1 - ((0.04 - t) / 0.215) ** 2)) : 1, r = lerp(r0, r1, k) * (1 + pf * Math.sin(k * PI)) * sh + g; return { p: t < 0 ? [t * 0.36, 0.012 + t * 0.03, 0] : [0, -t * L - be * e * 0.12, -be * e * 0.55], r: [r * (1 + be * e * 1.2), r + be * e * 0.7], f: (a) => 1 + fo * 0.05 * Math.sin(a * 5 + k * 5) * k }; };
  armFrame(s, () => {
    const n = 7, rings: Ring[] = t0 < 0 ? [-0.16, -0.12, -0.05].map((t) => ring(t)) : [], q0 = Math.max(t0, 0.03); for (let i = 0; i <= n; i++) rings.push(ring(lerp(q0, t1, i / n)));
    s.loft(rings, p, { skin: sk, seg: 10, crease: 60, caps: 'start', hatch: 0.25, shade: (a, v) => 1 + fo * 0.16 * Math.sin(a * 5 + v * 5) - 0.1 * Math.exp(-(((v - 0.52) / 0.07) ** 2)) });
    if (o.cuff) { const l = o.cuffLen ?? 0.12, g = o.cuffR ?? 0.012, a = ring(t1 - l, g), c = ring(t1 - l * 0.92, g + 0.006), d = ring(t1 + 0.01, g + 0.014), e = ring(t1 + 0.012, g - 0.004); s.loft([a, c, d, e], o.cuff, { skin: ['foreL', 'armL'], seg: 10, crease: 40 }); }
    const e = ring(t1 + 0.005, -0.004); s.loft([{ ...ring(t1 - 0.04, -0.012) }, e], o.lining ?? DARK, { skin: ['armL', 'foreL'], seg: 10, caps: 'end', noOcc: true, line: false });
  });
}
/** Umgeschlagener Ärmelwulst an Position t (Armlängen). */
export function armBand(s: Sculpt, p: Paint, t: number, r: number, h: number) { const L = s.rig.body.armU + s.rig.body.armL; armFrame(s, () => s.loft([[-1, 0.86], [-0.7, 1.03], [0.6, 1.08], [1, 0.9]].map(([y, q]): Ring => ({ p: [0, -t * L - y! * h, 0], r: r * q! })), p, { skin: ['armL', 'foreL'], seg: 9, crease: 45 })); }

/** Hosenbein (links): Stofffall längs, Falten an Knie und Leiste. */
export function trouser(s: Sculpt, p: Paint, o: { r?: number; baggy?: number; to?: number; patch?: Paint } = {}) {
  const b = s.rig.body, L = b.legU + b.legL, hip = s.rig.at('legL'), k = o.r ?? 1, bg = o.baggy ?? 0, end = o.to ?? 0.8, n = 9, rings: Ring[] = [];
  const rad = (t: number) => (lerp(0.104, 0.064, Math.min(1, Math.max(0, t) / 0.55)) + 0.006 * Math.sin(Math.max(0, t - 0.5) * 9)) * k * (1 + bg * (0.4 + t));
  for (let i = 0; i <= n; i++) { const t = lerp(-0.08, end, i / n); rings.push({ p: [hip[0] + 0.004, hip[1] - t * L, t > 0.5 ? -0.01 * (t - 0.5) * 2 : 0.004], r: [rad(t), rad(t) * 1.07], f: (a) => 1 + 0.035 * Math.sin(a * 4 + t * 9) }); }
  s.loft(rings, p, { skin: ['legL', 'shinL'], seg: 10, crease: 60, flat: true, hatch: 0.12, shade: (a, v) => 1 + 0.16 * Math.sin(a * 4 + v * 9) - 0.22 * Math.exp(-(((v - 0.6) / 0.05) ** 2)) * (Math.sin(a) < 0 ? 1 : 0.4) });
  if (o.patch) { const y = hip[1] - b.legU, r = rad(0.5) + 0.01; s.cloth((u, v) => { const a = lerp(-0.8, 0.8, u); return [hip[0] + Math.sin(a) * r, y + 0.07 - v * 0.14, Math.cos(a) * r * 1.07]; }, o.patch, { skin: ['legL', 'shinL'], nu: 3, nv: 3, from: [hip[0], y, 0], thick: 0.004, hatch: 1.2 }); }
}
// ---------------------------------------------------------------- Kopf
/** Punkt auf der Gesichtsfläche: Azimut ab vorn, y = -1 Kinn … 1 Scheitel, mit Abstand nach außen. */
export function onHead(s: Sculpt, o: HeadOpt, out = 0) { const f = headShape(s, o), c = add(s.rig.at('head'), [0, s.rig.body.head * 0.46, 0]); return (az: number, y: number): V3 => { const p = f((az + PI) / (2 * PI), Math.asin(Math.max(-0.99, Math.min(0.99, y))) / PI + 0.5), d: V3 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], l = Math.hypot(...d) || 1; return [p[0] + (d[0] / l) * out, p[1] + (d[1] / l) * out, p[2] + (d[2] / l) * out]; }; }
/** Linie auf dem Gesicht (Narbe, Ruß, Sternlinie) entlang von [Azimut, Höhe]. */
export function faceLine(s: Sculpt, o: HeadOpt, pts: [number, number][], w: number, p: Paint, lift = 0.004) { const f = headShape(s, o), H = s.rig.body.head; s.crack(f, pts.map(([a, y]) => [(a + PI) / (2 * PI), Math.asin(y) / PI + 0.5]), w, p, { skin: 'head', from: add(s.rig.at('head'), [0, H * 0.46, 0]), lift }); }
/** Voller Bart aus gestaffelten Locken, dazu Schnurrbart. */
export function beard(s: Sculpt, p: Paint, o: HeadOpt, k: { len: number; n?: number; rows?: number; w?: number; fork?: number; moustache?: number; r?: number; wide?: number }) {
  const H = s.rig.body.head, at = onHead(s, o, 0.004), rows = k.rows ?? 3, r = k.r ?? 0.03, wd = k.wide ?? 1.25, c = s.rig.at('head'); let id = 0;
  s.ball([0, c[1] - H * 0.02, c[2] + H * 0.26], [H * 0.24, H * 0.2, H * 0.16], p, { skin: 'head', seg: 9, rows: 5, noOcc: true });
  for (let row = 0; row < rows; row++) { const t = rows > 1 ? row / (rows - 1) : 0, n = (k.n ?? 7) - row; for (let i = 0; i < n; i++) { const x = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, a = x * wd * (1 - t * 0.35), y = -0.82 + t * 0.32 + Math.abs(x) * 0.42 * (1 - t * 0.4), q = at(a, y), l = k.len * (1 - Math.abs(x) * 0.62) * (1 - t * 0.42) * (0.92 + 0.16 * Math.sin(++id * 2.7)), f = (k.fork ?? 0) * Math.sign(x || 0.2) * l * 0.3;
    s.horn([q, [q[0] * 1.02, q[1] - l * 0.4, q[2] + 0.03 * (1 - Math.abs(x)) + 0.006 + t * 0.012], [q[0] * (k.w ?? 0.55) + f, q[1] - l, q[2] + 0.012 + 0.03 * t]], r * (1 - Math.abs(x) * 0.2), p, { skin: 'head', seg: 5, steps: 4, flat: 0.55, taper: 1.7, noOcc: t > 0 }); } }
  const m = k.moustache ?? 1; if (m) s.both(() => { const q = at(0.05, -0.36); s.horn([[H * 0.01, q[1] + H * 0.0, q[2] + 0.006], [H * 0.12, q[1] - H * 0.03, q[2] + 0.004], [H * 0.24 * m, q[1] - H * 0.16 * m, q[2] - H * 0.09], [H * 0.27 * m, q[1] - H * 0.32 * m, q[2] - H * 0.12]], H * 0.062, p, { skin: 'head', seg: 5, steps: 5, flat: 0.7, taper: 2, noOcc: true }); });
}
/** Zopf: ineinandergreifende Schuppen entlang einer Linie. */
export function braid(s: Sculpt, p: Paint, pts: V3[], r: number, sk: Skin, o: { n?: number; tie?: Paint; tail?: number } = {}) {
  const n = o.n ?? 9; s.tube(pts, (q) => r * 0.72 * (1 - q * 0.45), p, { skin: sk, seg: 5, steps: 8, noOcc: true }); for (let i = 0; i < n; i++) { const a = curve(pts, (i / n) * 0.9), b = curve(pts, Math.min(0.97, (i + 1.55) / n) * 0.9), sg = i % 2 ? 1 : -1, q = r * (1 - (i / n) * 0.35); s.horn([[a[0] + sg * q * 0.75, a[1], a[2]], [(a[0] + b[0]) / 2 + sg * q * 0.35, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - q * 0.2], [b[0] - sg * q * 0.35, b[1], b[2]]], q * 0.95, p, { skin: sk, seg: 5, steps: 3, flat: 0.8, taper: 2.4 }); }
  const e = curve(pts, 0.88), f = pts[pts.length - 1]!; if (o.tie) s.tube([curve(pts, 0.85), curve(pts, 0.92)], r * 0.62, o.tie, { skin: sk, seg: 6, steps: 1 }); s.horn([e, f, [f[0], f[1] - (o.tail ?? 0.05), f[2]]], r * 0.62, p, { skin: sk, seg: 5, steps: 3, flat: 0.7 });
}

// ---------------------------------------------------------------- Gegenstände
/** Quader mit eigener Schraffur; `taper` verjüngt die Oberseite. */
export function box(s: Sculpt, p: V3, h: V3, paint: Paint, sk: Skin, o: { rot?: V3; taper?: number; hatch?: number; line?: boolean; occ?: boolean } = {}) {
  s.at(p, o.rot ?? [0, 0, 0], 1, () => { const part = s.begin({ skin: sk, crease: 20, noOcc: !o.occ, ...(o.line === false ? { line: false } : {}) }), [x, y, z] = h, k = o.taper ?? 1, ha = o.hatch ?? 0.2;
    const c = (sx: number, sy: number, sz: number): V3 => [sx * x * (sy > 0 ? k : 1), sy * y, sz * z * (sy > 0 ? k : 1)];
    const F: [V3, V3, V3, V3][] = [[c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], [c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1)], [c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1)], [c(-1, -1, -1), c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1)], [c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1), c(-1, 1, -1)], [c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1)]];
    F.forEach((f, i) => { const d = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), U = d(f[0], f[1]), V = d(f[1], f[2]), id = f.map((q, j) => s.vert(q, paint, sk, j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0, i === 4 ? 1.12 : i === 5 ? 0.6 : 1, [j === 1 || j === 2 ? U : 0, j > 1 ? V : 0, ha])); s.quad(id[0]!, id[1]!, id[2]!, id[3]!); }); s.end(part); });
}
/** Drehkörper aus [Radius, Höhe]-Profil. */
export function lathe(s: Sculpt, p: V3, prof: [number, number][], paint: Paint, sk: Skin, o: { rot?: V3; seg?: number; caps?: boolean | 'start' | 'end'; crease?: number; k?: number; line?: boolean; inner?: boolean } = {}) { const k = o.k ?? 1; s.at(p, o.rot ?? [0, 0, 0], 1, () => s.loft(prof.map(([r, y]): Ring => ({ p: [0, y * k, 0], r: r * k })), paint, { skin: sk, seg: o.seg ?? 8, caps: o.caps ?? true, crease: o.crease ?? 35, flat: true, noOcc: true, ...(o.line === false ? { line: false } : {}), ...(o.inner ? { inner: true } : {}) })); }
/** Geschlossener Reif in der x-y-Ebene. */
export function hoop(s: Sculpt, p: V3, r: number | [number, number], w: number, paint: Paint, sk: Skin, o: { rot?: V3; n?: number; seg?: number; arc?: [number, number]; flat?: number; line?: boolean } = {}) { const [rx, ry] = typeof r === 'number' ? [r, r] : r, n = o.n ?? 12, [a0, a1] = o.arc ?? [0, 2 * PI]; s.at(p, o.rot ?? [0, 0, 0], 1, () => { const pts: V3[] = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); pts.push([Math.sin(a) * rx, Math.cos(a) * ry, 0]); } s.tube(pts, w, paint, { skin: sk, seg: o.seg ?? 4, steps: n, caps: !!o.arc, noOcc: true, ...(o.flat ? { flat: o.flat } : {}), ...(o.line === false ? { line: false } : {}) }); }); }
/** Kette aus flachen Gliedern entlang einer Linie. */
export function links(s: Sculpt, pts: V3[], n: number, r: number, paint: Paint, sk: Skin) { for (let i = 0; i < n; i++) { const a = curve(pts, i / n), b = curve(pts, (i + 1) / n), m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; s.at(m, [Math.atan2(d[2], Math.hypot(d[0], d[1])) * -1, i % 2 ? 0.9 : -0.5, Math.atan2(-d[0], d[1])], 1, () => { const q: V3[] = []; for (let k = 0; k <= 6; k++) { const w = (k / 6) * 2 * PI; q.push([Math.sin(w) * r, Math.cos(w) * l * 0.66, 0]); } s.tube(q, r * 0.42, paint, { skin: sk, seg: 4, steps: 6, caps: false, noOcc: true }); }); } }
export const PAGE: Paint = { c: '#efe6cc', c2: '#d8c9a2', noise: 0.1 };
/** Geschlossenes Buch: Deckel, Rücken, Buchblock, Schließe. Rücken zeigt nach -X. */
export function book(s: Sculpt, p: V3, h: V3, cover: Paint, sk: Skin, o: { rot?: V3; clasp?: Paint } = {}) { s.at(p, o.rot ?? [0, 0, 0], 1, () => { const [x, y, z] = h; box(s, [0.004, 0, 0], [x * 0.93, y * 0.93, z * 0.74], PAGE, sk, { hatch: 0 }); for (const g of [1, -1]) box(s, [0, 0, g * z * 0.87], [x, y, z * 0.16], cover, sk, { hatch: 0.6 }); box(s, [-x * 1.0, 0, 0], [x * 0.09, y, z * 1.02], cover, sk); if (o.clasp) { box(s, [x * 0.95, 0, 0], [x * 0.12, y * 0.14, z * 1.12], o.clasp, sk); for (const g of [1, -1]) box(s, [-x * 0.9, g * y * 0.72, 0], [x * 0.14, y * 0.07, z * 1.1], o.clasp, sk); } }); }
/** Aufgeschlagenes Buch, Seiten nach +Y, Lesende(r) bei -Z. */
export function openBook(s: Sculpt, k: number, cover: Paint, sk: Skin, ink: Paint) {
  const page = (sg: number, h: number) => (u: number, v: number): V3 => [sg * u * 0.15 * k, (h + 0.03 * Math.sin(Math.min(1, u * 1.15) * PI) - u * 0.012) * k, sg * (0.5 - v) * 0.23 * k];
  for (const g of [1, -1]) { box(s, [g * 0.08 * k, -0.004 * k, 0], [0.083 * k, 0.006 * k, 0.125 * k], cover, sk, { rot: [0, 0, g * 0.1] }); const f = page(g, 0.016); s.cloth(f, PAGE, { skin: sk, nu: 5, nv: 1, side: 1, thick: 0.02 * k, crease: 70, noOcc: true, hatch: 0 }); for (let i = 0; i < 5; i++) { const v = 0.18 + i * 0.15; s.crack(f, [[0.2, v], [0.45, v], [i % 2 ? 0.88 : 0.72, v]], 0.005 * k, ink, { skin: sk, side: 1, lift: 0.004 }); } }
  s.horn([[0, 0.02 * k, 0.11 * k], [0.012 * k, 0.01 * k, 0.15 * k], [0.02 * k, -0.07 * k, 0.17 * k]], 0.008 * k, { c: '#5f6f86', noise: 0.1 }, { skin: sk, seg: 4, steps: 4, flat: 0.4, noOcc: true });
}
/** Schriftrolle entlang +Y. */
export function scroll(s: Sculpt, p: V3, r: number, l: number, sk: Skin, o: { rot?: V3; tie?: Paint; paint?: Paint } = {}) { s.at(p, o.rot ?? [0, 0, 0], 1, () => { s.loft([-1, -0.94, 0.94, 1].map((y): Ring => ({ p: [0, y * l, 0], r: r * (Math.abs(y) === 1 ? 0.84 : 1) })), o.paint ?? PAGE, { skin: sk, seg: 7, caps: true, crease: 35, noOcc: true, hatch: 0 }); s.loft([{ p: [0, l, 0], r: r * 0.45 }, { p: [0, l + 0.002, 0], r: r * 0.3 }], { c: '#6d5a3c' }, { skin: sk, seg: 6, caps: 'end', noOcc: true, line: false }); if (o.tie) s.loft([-0.012, 0.012].map((y): Ring => ({ p: [0, y, 0], r: r * 1.12 })), o.tie, { skin: sk, seg: 7, caps: true, noOcc: true }); }); }
/** Laterne, hängt mit dem Bügel im Ursprung. */
export function lantern(s: Sculpt, p: V3, k: number, frame: Paint, fire: Paint, sk: Skin) { s.at(p, [0, 0, 0], k, () => { hoop(s, [0, -0.022, 0], 0.024, 0.0045, frame, sk, { n: 8 }); lathe(s, [0, -0.05, 0], [[0.052, -0.022], [0.056, -0.016], [0.03, 0.006], [0.012, 0.014]], frame, sk, { seg: 6 }); lathe(s, [0, -0.115, 0], [[0.034, -0.045], [0.04, 0], [0.034, 0.044]], fire, sk, { seg: 6 }); lathe(s, [0, -0.175, 0], [[0.03, -0.014], [0.052, -0.006], [0.054, 0.012], [0.046, 0.016]], frame, sk, { seg: 6 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.5, x = Math.sin(a) * 0.045, z = Math.cos(a) * 0.045; s.tube([[x, -0.17, z], [x, -0.07, z]], 0.0055, frame, { skin: sk, seg: 4, steps: 1, noOcc: true }); } }); }
/** Feder: gebogener Kiel mit gefiederter Fahne. */
export function feather(s: Sculpt, pts: V3[], w: number, p: Paint, sk: Skin, o: { side?: V3; quill?: Paint; n?: number; wear?: number } = {}) {
  const sd = o.side ?? [0, 0, 1], fn = (u: number, v: number): V3 => { const t = lerp(0.12, 1, v), c = curve(pts, t), x = u * 2 - 1, q = w * Math.sin(Math.min(1, t * 1.02) ** 0.75 * PI) ** 0.7 * x, sw = Math.abs(x) * 0.02; const e = curve(pts, Math.max(0, t - sw * 3)); return [e[0] + sd[0] * q, e[1] + sd[1] * q - (c[1] - e[1]) * 0.2, e[2] + sd[2] * q]; };
  s.cloth(fn, p, { skin: sk, nu: 4, nv: o.n ?? 9, thick: 0.006, noOcc: true, hatch: 0.9, crease: 60, shade: (u, v) => 0.86 + 0.3 * Math.abs(Math.sin(v * 17 + Math.abs(u - 0.5) * 6)) });
  s.tube(pts, (t) => w * 0.12 * (1.1 - t), o.quill ?? { c: '#d8ceb4' }, { skin: sk, seg: 4, steps: 6, noOcc: true });
}
/** Hut: gewellte Krempe plus Krone; `wave` verformt die Krempe je Azimut (Höhe, Weite). */
export function hat(s: Sculpt, p: Paint, o: { r: number; y?: number; brim: (a: number) => [number, number]; crown: Ring[]; rot?: V3; band?: Paint; bandY?: [number, number, number]; edge?: Paint; nu?: number; /** Größe und Versatz nach hinten (m), wo der fertige Kopf voller ist als der Bauplan */ size?: number; back?: number }) {
  const H = s.rig.body.head, c = s.rig.at('head'); s.at([c[0], c[1] + H * (o.y ?? 0.72), c[2] - (o.back ?? 0)], o.rot ?? [0, 0, 0], o.size ?? 1, () => {
    const f = (u: number, v: number): V3 => { const a = u * 2 * PI, [r1, h1] = o.brim(a), r0 = o.r, r = lerp(r0 * 0.93, r1, v); return [Math.sin(a) * r * 0.94, h1 * v ** 1.5, Math.cos(a) * r]; };
    s.cloth(f, p, { skin: 'head', nu: o.nu ?? 22, nv: 3, side: -1, thick: 0.014, crease: 60, hatch: 0.15, ...(o.edge ? { hem: o.edge, hemW: 0.12 } : {}), shade: (u, v) => 0.86 + 0.22 * v + 0.06 * Math.sin(u * 40) }); s.loft(o.crown, p, { skin: 'head', seg: 12, caps: 'end', crease: 50, hatch: 1.3 });
    if (o.band) { const [y, h, r] = o.bandY ?? [0.02, 0.018, o.r * 1.02]; s.loft([{ p: [0, y - h, 0], r: [r * 0.94, r] }, { p: [0, y + h, 0], r: [r * 0.92, r * 0.98] }], o.band, { skin: 'head', seg: 12, crease: 30, noOcc: true }); } });
}
export const wood = (c = '#7a5c3e', c2 = '#5a4230'): Paint => leather(c, c2, { noise: 0.32 });
export const bronze: Paint = metal('#a5763a', '#7a5228', { noise: 0.2 });
export const gold: Paint = metal('#b8923f', '#856428', { noise: 0.15 });
export const iron: Paint = metal('#5c5a5c', '#3c3b40', { noise: 0.25 });
/** Papierbahn an einer Kette: heller Streifen mit wenigen, gut lesbaren Schriftzeilen. */
export function writ(s: Sculpt, name: string, pts: V3[], w: number, ink: Paint, o: { hem?: Paint; lines?: number; wear?: number } = {}) {
  const sk = chainSkin(s.rig, [name]), n = o.lines ?? 6, fn = (u: number, v: number): V3 => { const x = u * 2 - 1, c = curve(pts, v); return [c[0] + x * w, c[1], c[2] + 0.012 * Math.cos(x * 4)]; };
  s.cloth(fn, PAGE, { skin: sk, nu: 3, nv: 9, side: -1, thick: 0.01, hatch: 0, wear: o.wear ?? 0, ...(o.hem ? { hem: o.hem } : {}) });
  for (let i = 0; i < n; i++) { const v = 0.14 + (i / n) * 0.76, e = i % 3 === 2 ? 0.55 : 0.86; s.crack((q, r) => fn(1 - q, r), [[0.88, v], [0.84, v], [(1.86 - e) / 2, v + 0.003], [1.02 - e, v], [0.98 - e, v]], 0.0055, ink, { skin: sk, side: 1, lift: 0.006 }); }
}
/** Glatter Reif quer um eine senkrechte Achse (Gürtelkordel, Saumreif). */
export function girdle(s: Sculpt, y: number, r: [number, number], w: number, paint: Paint, sk: Skin) { hoop(s, [0, y, 0], r, w, paint, sk, { rot: [PI / 2, 0, 0], n: 16, seg: 5 }); }
// ---------------------------------------------------------------- Schulterumhang
export interface MantleShape { name: string; /** Azimutbereich ab vorn Richtung +X */ az: [number, number]; /** Saumhöhe, je Azimut verschiebbar */ y1: number; cut?: (u: number) => number; /** Saumweite gegenüber der Schulter */ flare?: number; grow?: number; /** Tiefe am Rücken: Schulter, Zuwachs am Saum */ deep?: [number, number]; cols?: number; segs?: number; /** Höhe des Halsansatzes über dem Halsknochen */ lift?: number; /** hebt die Schulterlinie, wenn der Körper darunter höher ist als der Bauplan */ up?: number }
const YOKE = 0.26;
/** Punkt des Schulterumhangs: v < YOKE liegt über Hals und Schulter auf, darunter fällt er frei. */
function mantleAt(rig: Rig, o: MantleShape) {
  const n = rig.at('neck'), sy = rig.at('armL')[1], sw = rig.body.shW + 0.075 + (o.grow ?? 0), [sd, sx] = [(o.deep?.[0] ?? 0.145) + (o.grow ?? 0), o.deep?.[1] ?? 0.05], fl = o.flare ?? 1.25;
  return (u: number, v: number): V3 => {
    const a = lerp(o.az[0], o.az[1], u), sa = Math.sin(a), ca = Math.cos(a), top = sy + 0.03 + (o.up ?? 0) - 0.045 * (1 - sa * sa); if (v < YOKE) { const k = v / YOKE, q = Math.sin((k * PI) / 2); return [sa * lerp(0.08, sw, q), lerp(n[1] + (o.lift ?? 0.05), top, 1 - Math.cos((k * PI) / 2)), ca * lerp(0.08, sd, q) - 0.012]; }
    const k = (v - YOKE) / (1 - YOKE), y1 = o.y1 + (o.cut?.(u) ?? 0), g = lerp(1, fl, k ** 0.8); return [sa * sw * g, lerp(top, y1, k), ca * (sd * g + sx * k) - 0.012];
  };
}
export function mantleChains(rig: Rig, o: MantleShape): string[] {
  const f = mantleAt(rig, o), n = o.cols ?? 4, segs = o.segs ?? 3, out: string[] = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1), a = lerp(o.az[0], o.az[1], u), pts: V3[] = []; for (let k = 0; k <= segs; k++) pts.push(f(u, YOKE + (1 - YOKE) * (k / segs))); const nm = o.name + String.fromCharCode(97 + i); rig.chain(nm, 'chest', pts, { stiff: 0.07, gravity: 7, drag: 3, pad: 0.05, radial: [Math.sin(a), 0, Math.cos(a)], ...(i ? { side: out[i - 1]! } : {}) }); out.push(nm); }
  return out;
}
/** Umhang über Schulter und Rücken; bei einseitigem Azimutbereich ein Halbmantel. */
export function mantleCloth(s: Sculpt, names: string[], p: Paint, o: MantleShape & { hem?: Paint; hemW?: number; edge?: Paint; wear?: number; folds?: number; foldN?: number; nu?: number; nv?: number; hatch?: number }) {
  const f = mantleAt(s.rig, o), fall = chainSkin(s.rig, names), fo = o.folds ?? 1, m = o.foldN ?? 4, wave = (u: number, v: number) => fo * v * (Math.sin(u * 2 * PI * m + v) * 0.62 + Math.sin(u * 2 * PI * m * 1.7 + 1.4) * 0.38);
  const fn = (u: number, v: number): V3 => { const q = f(u, v), a = lerp(o.az[0], o.az[1], u), w = 0.03 * wave(u, v); return [q[0] + Math.sin(a) * w, q[1], q[2] + Math.cos(a) * w]; }, skin: Skin = (x, y, z, u, v) => (v < YOKE || typeof fall !== 'function' ? ['chest', 1] : fall(x, y, z, u, (v - YOKE) / (1 - YOKE)));
  s.cloth(fn, p, { skin, nu: o.nu ?? 16, nv: o.nv ?? 9, from: [0, s.rig.at('chest')[1], 0], thick: 0.014, crease: 70, wear: o.wear ?? 0, hatch: o.hatch ?? 0.08, ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.06 } : {}), ...(o.edge ? { edge: o.edge, edgeW: 0.05 } : {}), shade: (u, v) => 1 + 0.3 * wave(u, v) - 0.08 * v });
  return { fn, skin };
}
// ---------------------------------------------------------------- Haltung und Gespräch
/** Ruhehaltung samt Gesprächsgeste: `interact` läuft als ruhige Schleife von der Haltung zur Geste (über `via`) und zurück, statt sich zu bücken. */
export function poised(stance: StanceOverride, mid: StanceOverride, dur = 3.2, via: StanceOverride = {}): { stance: StanceOverride; clips: ClipSet } {
  const names = Object.keys({ ...mid, ...via }) as (keyof StanceOverride)[], rest = Object.fromEntries(names.map((n) => [n, stance[n] ?? (n === 'two' ? 0 : [0, 0, 0])])) as StanceOverride;
  return { stance, clips: { interact: { o: { phased: false, dur, loop: true, blend: 0.25 }, k: [{ u: 0, ...rest }, { u: 0.28, ...mid }, { u: 0.5, ...mid, ...via }, { u: 0.7, ...mid }, { u: 1, ...rest }] } } };
}
