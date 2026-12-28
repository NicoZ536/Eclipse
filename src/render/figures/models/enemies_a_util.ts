/** Gemeinsame Helfer der Grundgegner: freie Flächen, Rumpfprofile, Lumpenstreifen, Finsternisrisse, Klauenhände, Steinblöcke. */
import type { V3 } from '../core/rig';
import { noise3, type Paint, type PartOpt, type Ring, type Sculpt, type Skin } from '../core/sculpt';
import { handFrame } from '../parts/body';

export const PI = Math.PI;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
export type Surf = (u: number, v: number) => V3;
/** Höhlungen und Schlünde */
export const VOID: Paint = { c: '#08080d', rough: 1, noise: 0, ao: false };

/** Zeichnet um den Punkt c vergrößert: übergroße Masken, Hauben und Fäuste, die in Spielgröße den Umriss tragen */
export const about = (s: Sculpt, c: V3, k: number, fn: () => void) => s.at([c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k)], [0, 0, 0], k, fn);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Einseitige Fläche mit freier Verschattung je Punkt; `from` = Punkt im Inneren, `inner` = Rückseite dazu, im Schatten. */
export function surface(s: Sculpt, fn: Surf, p: Paint, o: PartOpt & { nu: number; nv: number; from?: V3; flip?: boolean; shade?: (u: number, v: number) => number; min?: number; inner?: boolean }) {
  s.later(() => {
    const nu = s.seg(o.nu, o.min ?? 4), nv = s.seg(o.nv, 2), part = s.begin({ crease: 55, ...o }), id: number[][] = []; let SU = 0, SV = 0;
    for (let i = 0; i < 8; i++) { SU += Math.hypot(...sub(fn((i + 1) / 8, 0.5), fn(i / 8, 0.5))); SV += Math.hypot(...sub(fn(0.5, (i + 1) / 8), fn(0.5, i / 8))); }
    for (let j = 0; j <= nv; j++) { const r: number[] = []; for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; r.push(s.vert(fn(u, v), p, o.skin, u, v, o.shade ? o.shade(u, v) : 1, [u * SU, v * SV, o.hatch ?? 1.4])); } id.push(r); }
    let out = true; if (o.from) { let k = 0; for (const [u, v] of [[0.5, 0.5], [0.3, 0.6], [0.7, 0.4]] as const) { const n = cross(sub(fn(u + 0.04, v), fn(u - 0.04, v)), sub(fn(u, v + 0.04), fn(u, v - 0.04))); k += dot(unit(n), unit(sub(fn(u, v), o.from))); } out = k >= 0; }
    if (o.flip) out = !out;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j]![i]!, b = id[j]![i + 1]!, c = id[j + 1]![i + 1]!, d = id[j + 1]![i]!; if (out) s.quad(a, b, c, d); else s.quad(a, d, c, b); }
    s.end(part); if (!o.inner) return;
    const back = s.begin({ crease: 55, ...o, noOcc: true, line: false }), at = id.map((_, j) => Array.from({ length: nu + 1 }, (_, i) => { const u = i / nu, v = j / nv; return s.vert(fn(u, v), p, o.skin, u, v, 0.35, [u * SU, v * SV, o.hatch ?? 1.4]); }));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at[j]![i]!, b = at[j]![i + 1]!, c = at[j + 1]![i + 1]!, d = at[j + 1]![i]!; if (out) s.quad(a, d, c, b); else s.quad(a, b, c, d); }
    s.end(back);
  });
}

/** Körperprofil aus Höhenlinien [y, halbe Breite, vorn, hinten, z-Mitte], aufsteigend; liefert (Azimut ab +Z nach +X, Höhe, Zuwachs) → Punkt. */
export function profile(rows: number[][], n = 2.2) {
  const at = (y: number, k: number) => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1]![0]!) i++; const a = rows[i]!, b = rows[i + 1]!, h = b[0]! - a[0]!, t = clamp01((y - a[0]!) / h), tan = (j: number) => { const p = rows[Math.max(0, j - 1)]!, q = rows[Math.min(rows.length - 1, j + 1)]!; return ((q[k]! - p[k]!) / (q[0]! - p[0]! || 1)) * h; }, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k]! + (t3 - 2 * t2 + t) * tan(i) + (3 * t2 - 2 * t3) * b[k]! + (t3 - t2) * tan(i + 1); };
  const e = 2 / n;
  return (a: number, y: number, grow = 0): V3 => { const sa = Math.sin(a), ca = Math.cos(a); return [Math.sign(sa) * Math.abs(sa) ** e * (at(y, 1) + grow), y, at(y, 4) + Math.sign(ca) * Math.abs(ca) ** e * (at(y, ca >= 0 ? 2 : 3) + grow)]; };
}

/** Zerrissener Stoff: das Tuch zerfällt in n überlappende Bahnen ungleicher Länge mit ausgefransten Spitzen. `skin` erhält die Koordinaten des ganzen Tuchs. */
export function tatter(s: Sculpt, p: Paint, fn: Surf, o: { skin: Skin; n: number; nv?: number; from: V3; /** Anteil ungeteilter Stoff oben */ seed?: number; min?: number; lift?: number; tip?: number; over?: number; p2?: Paint; shade?: number; hatch?: number; /** Zacken je Bahn */ fray?: number }) {
  const { n, from } = o, sd = o.seed ?? 1, sk = o.skin, tip = o.tip ?? 0.3;
  for (let i = 0; i < n; i++) {
    const q = noise3(i * 1.37 + sd, sd * 2.1, 0.5), len = lerp(o.min ?? 0.6, 1, clamp01((q - 0.2) * 1.7)), ov = (o.over ?? 0.16) / n, u0 = i / n - ov, u1 = (i + 1) / n + ov, k = i % 2 ? (o.lift ?? 0.05) : 0, skew = (noise3(i * 2.3, sd, 4) - 0.5) * 0.7;
    const mu = (u: number, v: number) => clamp01(lerp(u0, u1, 0.5 + (u - 0.5) * (1 - 0.45 * v ** 3) + skew * 0.4 * v ** 3)), mv = (u: number, v: number) => v * len * (1 - tip * Math.abs((u - 0.5 - skew * 0.4) * 2) ** 1.4 * v);
    s.cloth((u, v) => { const w = mv(u, v), c = fn(mu(u, v), w), r = 1 + k * (0.3 + w) + 0.02 * Math.cos((u - 0.5) * 5); return [from[0] + (c[0] - from[0]) * r, c[1], from[2] + (c[2] - from[2]) * r]; }, i % 3 === 1 && o.p2 ? o.p2 : p,
      { skin: typeof sk === 'function' ? (x, y, z, u, v) => sk(x, y, z, mu(u, v), mv(u, v)) : sk, nu: o.fray ? 5 : 3, wear: o.fray ?? 0, nv: o.nv ?? 5, from, thick: 0.009, crease: 70, hatch: o.hatch ?? 0.08, shade: (u, v) => (o.shade ?? 1) * (0.86 + 0.26 * Math.cos((u - 0.5) * 6 + i) - 0.25 * bump(v, 0, 0.18)) });
  }
}

/** Glied als Schlauch aus Stationen [Höhe, Halbmesser, x, z] in Knochenrichtung, mit gezeichneten Sehnen (`cord` = Stärke). */
export function limb(s: Sculpt, st: number[][], p: Paint, o: PartOpt & { seg?: number; cord?: number; deep?: number; caps?: boolean | 'start' | 'end'; flat?: boolean }) {
  s.loft(st.map(([y, r, x, z]): Ring => ({ p: [x ?? 0, y!, z ?? 0], r: [r!, r! * (o.deep ?? 1.1)] })), p, { skin: o.skin, seg: o.seg ?? 8, caps: o.caps ?? false, flat: !!o.flat, crease: 60, hatch: o.hatch ?? 1.25, ...(o.noOcc ? { noOcc: true } : {}), shade: (a, v) => 1 + (o.cord ?? 0.3) * (Math.cos(a * 3 + v * 5) * 0.5 - 0.35 * Math.cos(v * PI * 4) * Math.max(0, Math.sin(a))) });
}

/** Riss: breite Finsternis, darin ein schmaler Leuchtfaden. Flächen, deren Normale nach innen zeigt, werden gespiegelt abgetastet, weil `crack` nur in eine Richtung sichtbar zeichnet. */
export function rift(s: Sculpt, fn: Surf, pts: [number, number][], w: number, gl: Paint | null, o: PartOpt & { from?: V3; side?: 1 | -1; lift?: number }) {
  let sd: number = o.side ?? 1; if (o.side === undefined && o.from) sd = dot(cross(sub(fn(0.55, 0.5), fn(0.45, 0.5)), sub(fn(0.5, 0.55), fn(0.5, 0.45))), sub(fn(0.5, 0.5), o.from));
  const inv = sd < 0, f: Surf = inv ? (u, v) => fn(1 - u, v) : fn, q = inv ? pts.map(([u, v]): [number, number] => [1 - u, v]) : pts, { from: _f, ...rest } = o, l = o.lift ?? 0.006; void _f;
  s.crack(f, q, w, VOID, { ...rest, side: 1, lift: l }); if (gl) s.crack(f, q, w * 0.42, gl, { ...rest, side: 1, lift: l + 0.004 });
}

/** Offene Klauenhand (links): Handteller, Finger laufen in dunkle Krallen aus. */
export function clawHand(s: Sculpt, p: Paint, o: { len?: number; k?: number; n?: number; r?: number; curl?: number; spread?: number; thumb?: boolean; seg?: number } = {}) {
  const k = o.k ?? 1, L = o.len ?? 0.17, n = o.n ?? 4, r = (o.r ?? 0.013) * k, c = o.curl ?? 1, sp = o.spread ?? 1;
  handFrame(s, () => {
    s.loft([{ p: [0, 0.02, 0], r: [0.02 * k, 0.026 * k] }, { p: [0.005, -0.03 * k, 0.003], r: [0.02 * k, 0.04 * k] }, { p: [0.006, -0.078 * k, 0.004], r: [0.016 * k, 0.044 * k], n: 2.6 }], p, { skin: 'handL', seg: 7, crease: 50, caps: 'end' });
    for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : 0.5, z = lerp(0.038, -0.036, f) * k, l = L * (1 - Math.abs(f - 0.4) * 0.35), y = -0.07 * k; s.horn([[0.004, y, z], [0.016, y - l * 0.36, z * (1 + 0.5 * sp)], [0.002, y - l * 0.72, z * (1 + 0.8 * sp)], [-0.055 * c, y - l, z * (1 + 0.7 * sp)]], r, p, { skin: 'handL', seg: o.seg ?? 5, steps: (o.seg ?? 5) < 5 ? 4 : 5, taper: 1.7 }); }
    if (o.thumb !== false) s.horn([[0, -0.02 * k, 0.03 * k], [-0.012, -0.05 * k, 0.07 * k], [-0.03, -0.05 * k - L * 0.42, 0.085 * k]], r * 1.05, p, { skin: 'handL', seg: o.seg ?? 5, steps: 3, taper: 1.7 });
  });
}

/** Behauener Steinblock um den lokalen Ursprung: gefaste Kanten, leicht verzogene Ecken, einzelne Bruchkanten. */
export function block(s: Sculpt, size: V3, p: Paint, o: PartOpt & { seed?: number; bevel?: number; jitter?: number; chip?: number; /** eigene, hellere Farbe der abgekanteten Grate */ edge?: Paint; /** wie weit Bruchecken stehen bleiben */ keep?: number }) {
  s.later(() => {
    const sd = o.seed ?? 1, [X, Y, Z] = size, b = (o.bevel ?? 0.16) * Math.min(X, Y, Z), J = o.jitter ?? 0.1, part = s.begin({ crease: 14, ...o });
    // jede der acht Ecken wandert ein wenig; Bruchecken rücken weit nach innen
    const corner = (x: number, y: number, z: number): V3 => { const h = (q: number) => noise3(x * 1.9 + sd * 3.1 + 5, y * 1.7 + q * 2.3 + 5, z * 1.3 + sd + 5) - 0.5, ch = noise3(x + sd * 1.7, y * 2 + sd, z * 3) > 1 - (o.chip ?? 0.25) ? (o.keep ?? 0.72) : 1; return [x * X * ch * (1 + J * h(1) * 2), y * Y * ch * (1 + J * h(2) * 2), z * Z * ch * (1 + J * h(3) * 2)]; };
    const axes: [V3, V3, V3][] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];
    const pt = (n: V3, u: V3, w: V3, sn: number, a: number, c: number): V3 => { const q = corner(n[0] * sn + u[0] * a + w[0] * c, n[1] * sn + u[1] * a + w[1] * c, n[2] * sn + u[2] * a + w[2] * c); return [q[0] - (u[0] * a + w[0] * c) * b, q[1] - (u[1] * a + w[1] * c) * b, q[2] - (u[2] * a + w[2] * c) * b]; };
    const put = (list: V3[], n: V3, sh: number, pa = p) => { const c = list.reduce<V3>((a, q) => [a[0] + q[0] / list.length, a[1] + q[1] / list.length, a[2] + q[2] / list.length], [0, 0, 0]), e = unit(sub(list[1]!, list[0]!)), t = unit(cross(n, e)), id = list.map((q) => s.vert(q, pa, o.skin, 0, clamp01(0.5 - q[1] / Y / 2), sh, [dot(sub(q, c), e) + sd, dot(sub(q, c), t), o.hatch ?? 0.7])), nn = cross(sub(list[1]!, list[0]!), sub(list[2]!, list[0]!)), pos = dot(nn, n) > 0; for (let i = 1; i + 1 < id.length; i++) if (pos) s.tri(id[0]!, id[i]!, id[i + 1]!); else s.tri(id[0]!, id[i + 1]!, id[i]!); };
    for (const [n, u, w] of axes) for (const sn of [1, -1]) put([pt(n, u, w, sn, -1, -1), pt(n, u, w, sn, 1, -1), pt(n, u, w, sn, 1, 1), pt(n, u, w, sn, -1, 1)], [n[0] * sn, n[1] * sn, n[2] * sn], sn * n[1]! > 0 ? 1.15 : 1);
    // Fasen entlang der zwölf Kanten und acht Ecken
    for (const [n, u, w] of axes) for (const sn of [1, -1]) for (const su of [1, -1]) put([pt(n, u, w, sn, su, -1), pt(n, u, w, sn, su, 1), pt(u, w, n, su, 1, sn), pt(u, w, n, su, -1, sn)], [n[0] * sn + u[0] * su, n[1] * sn + u[1] * su, n[2] * sn + u[2] * su], 1.3, o.edge);
    const [n, u, w] = axes[0]!; for (const a of [1, -1]) for (const c of [1, -1]) for (const d of [1, -1]) put([pt(n, u, w, a, c, d), pt(u, w, n, c, d, a), pt(w, n, u, d, a, c)], [a, c, d], 1.3, o.edge);
    s.end(part);
  });
}

/** Findling: unregelmäßig abgeflachter, facettierter Stein mit den Halbmaßen `size` um den lokalen Ursprung. */
export function boulder(s: Sculpt, size: V3, p: Paint, o: PartOpt & { seed?: number; nu?: number; nv?: number; rough?: number }) {
  const sd = o.seed ?? 1, k = o.rough ?? 0.3; surface(s, (u, v) => { const a = u * 2 * PI + sd, e = (v - 0.5) * PI, x = Math.cos(e) * Math.sin(a), y = Math.sin(e), z = Math.cos(e) * Math.cos(a), m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), r = (0.55 + 0.45 / m) * 0.92 * (1 - k / 2 + k * noise3(x * 1.6 + sd * 3.7, y * 1.6 + 9, z * 1.6 + sd)); return [x * size[0] * r, y * size[1] * r, z * size[2] * r]; },
    p, { crease: 24, hatch: 0.7, ...o, nu: o.nu ?? 9, nv: o.nv ?? 6, from: [0, 0, 0], shade: (_u, v) => 0.92 + 0.3 * v });
}

/** Geschlossener Ring aus Riemen oder Seil um ein Profil. */
export function ropeRing(s: Sculpt, P: (a: number, y: number, g?: number) => V3, y: (a: number) => number, r: number, p: Paint, skin: Skin, grow = 0.004, steps = 14) { const pts: V3[] = []; for (let i = 0; i <= steps; i++) { const a = (i / steps) * 2 * PI; pts.push(P(a, y(a), grow)); } s.tube(pts, r, p, { skin, seg: 5, steps, caps: false }); }
