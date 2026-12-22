/** Bausteine der Begleiter: Bart und Haar, Federhut, Köcher, Langbogen, Mondstab, Seelenstab, Schleier, Strahlenkranz. */
import type { Rig, V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { bone, glow, leather, metal } from '../parts/body';
import { capeChains, chainSkin } from '../parts/gear';
import { TIER_GLOW } from '../parts/weapons';
import { HOLLOW, PI, feather, lerp, pick } from './soulcaller_parts';

/** Vollbart: gestaffelte Strähnen vom Kiefer, Schnurrbart; Mitte am längsten. */
export function beard(s: Sculpt, p: Paint, len = 0.2) {
  const H = s.rig.body.head, c = s.rig.at('head'), y = c[1] + H * 0.14;
  for (let r = 1; r >= 0; r--) for (let i = 0; i < 9; i++) { const a = lerp(-1.45, 1.45, i / 8) * (1 - r * 0.14), m = Math.cos(a) ** 1.5, q = pick(i, r), l = len * (0.42 + 0.62 * m) * (r ? 1 : 0.7) * (0.88 + q * 0.2), x = Math.sin(a) * H * 0.31, z = c[2] + H * (0.1 + 0.27 * Math.cos(a)), y0 = y + (1 - m) * H * 0.3 - r * 0.012 + (r ? 0 : 0.012);
    s.horn([[x, y0, z], [x * 1.12, y0 - l * 0.4, z + 0.028 * m + 0.008], [x * 0.62 + (q - 0.5) * 0.02, y0 - l, z + 0.012 - r * 0.012]], 0.027, p, { skin: ['head', 'neck'], seg: 5, steps: 4, flat: 0.62, taper: 2 }); }
  s.both(() => s.horn([[0.004, c[1] + H * 0.275, c[2] + H * 0.455], [0.034, c[1] + H * 0.25, c[2] + H * 0.44], [0.062, c[1] + H * 0.14, c[2] + H * 0.36], [0.066, c[1] + H * 0.0, c[2] + H * 0.33]], 0.017, p, { skin: 'head', seg: 5, steps: 5, taper: 1.8 }));
}
/** Nach hinten gestrichenes Haar mit Bund im Nacken. */
export function sweptHair(s: Sculpt, p: Paint, tie: Paint) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.5;
  for (let i = 0; i < 13; i++) { const a = lerp(-1.5, 1.5, i / 12), q = pick(i, 7), x = Math.sin(a) * H * 0.37, up = Math.cos(a); s.horn([[x * 0.92, cy + H * (0.16 + 0.3 * up), c[2] + H * (0.27 - 0.12 * Math.abs(a))], [x * 1.12, cy + H * (0.2 + 0.4 * up), c[2] + H * 0.02], [x * 1.02, cy + H * (0.02 + 0.24 * up), c[2] - H * 0.42], [x * 0.24, c[1] + H * (0.12 - q * 0.05), c[2] - H * 0.5]], 0.034, p, { skin: 'head', seg: 5, steps: 6, flat: 0.55, tip: 0.35, taper: 2.4 }); }
  s.loft([{ p: [0, c[1] + H * 0.18, c[2] - H * 0.5], r: 0.02 }, { p: [0, c[1] + H * 0.1, c[2] - H * 0.52], r: 0.03 }, { p: [0, c[1] + H * 0.04, c[2] - H * 0.53], r: 0.022 }], tie, { skin: 'head', seg: 7 });
  for (const x of [-0.02, 0.0, 0.02]) s.horn([[x * 0.4, c[1] + H * 0.08, c[2] - H * 0.52], [x, c[1] - H * 0.2, c[2] - H * 0.62], [x * 1.4, c[1] - H * 0.62, c[2] - H * 0.56]], 0.026, p, { skin: ['head', 'neck'], seg: 5, steps: 4 });
}

/** Langes offenes Haar: Ketten vom Hinterkopf bis zur Hüfte. Vor dem Zeichnen aufrufen. */
export function hairChains(rig: Rig, y1: number): string[] { const c = rig.at('head'), H = rig.body.head; return capeChains(rig, { name: 'hair', parent: 'head', y0: c[1] + H * 0.5, y1, w0: 0.075, w1: 0.12, z0: c[2] - H * 0.42, z1: -0.24, cols: 3, segs: 4, stiff: 0.05, drag: 3, pad: 0.075 }); }
export function longHair(s: Sculpt, names: string[], p: Paint, y1: number) {
  const c = s.rig.at('head'), H = s.rig.body.head, sk = chainSkin(s.rig, names) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], y0 = c[1] + H * 0.5, lock = (u: number) => 0.5 + 0.5 * Math.cos(u * 2 * PI * 6);
  const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, w = lerp(0.088, 0.105, v) + 0.03 * Math.sin(v * PI), wav = 0.012 * Math.sin(v * 9 + u * 7) * v; return [x * w + wav, lerp(y0, y1 + 0.1 * x * x, v), lerp(c[2] - H * 0.36, -0.235, v ** 0.7) + 0.085 * x * x * (1 - v * 0.55) - 0.02 * lock(u) * (0.3 + v)]; };
  s.cloth(fn, p, { skin: sk, nu: 13, nv: 8, side: 1, wear: 0.16, thick: 0.02, crease: 50, hatch: 0, shade: (u, v) => 0.62 + 0.5 * lock(u) - v * 0.1 });
  for (let i = 0; i < 5; i++) { const u = 0.1 + i * 0.2, pts: V3[] = [0.05, 0.35, 0.7, 1.05].map((v) => { const q = fn(u, Math.min(1, v)); return [q[0] * 1.03, q[1] - Math.max(0, v - 1) * 0.6, q[2] - 0.016]; }); s.horn(pts, 0.021, p, { skin: (x, y, z) => sk(x, y, z, u, Math.min(1, (y0 - y) / (y0 - y1))), seg: 5, steps: 7, flat: 0.6, taper: 2.2 }); }
}
/** Hochstehender Kragen aus zwei Flügeln neben dem Kopf, hinten offen für das Haar. */
export function wingCollar(s: Sculpt, p: Paint, trim: Paint, h = 0.2) {
  const c = s.rig.at('neck'); s.both(() => { for (let i = 1; i >= 0; i--) { const a0 = 0.75 + i * 0.72, a1 = a0 + 0.86; s.plate((u, v) => { const a = lerp(a0, a1, u), r = 0.09 + v * (0.07 + 0.045 * i), pk = 1 - Math.abs(2 * u - 1.15) ** 1.7; return [Math.sin(a) * r * 1.12, c[1] - 0.015 + v * h * (0.62 + 0.3 * i) * (0.72 + 0.28 * pk), c[2] + Math.cos(a) * r]; }, p, { skin: ['chest', 'neck'], trimPaint: trim, nu: 3, nv: 3, trim: 0.1, from: [0, c[1] + 0.1, c[2]], thick: 0.008, inner: true, hatch: 0.1 }); } });
}
/** Hüftblätter: lange überlappende Tuchzungen unter dem Gürtel. */
export function hipPetals(s: Sculpt, paints: Paint[], names: string[], o: { n?: number; len?: number; w?: number; r?: [number, number]; y?: number }) {
  const n = o.n ?? 9, y = o.y ?? s.rig.body.hipH + 0.02, [rx, rz] = o.r ?? [0.16, 0.13], L = o.len ?? 0.3, ch = chainSkin(s.rig, names, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], drop = y - 0.07; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = ((i + 0.5 + k * 0.5) / n) * 2 * PI; if (Math.cos(a) > 0.93) continue; const sk: Skin = (_x, yy) => ch(0, 0, 0, a / (2 * PI) % 1, Math.max(0, (y - yy) / drop)); feather(s, [Math.sin(a) * rx * (1.02 + k * 0.05), y + k * 0.012, Math.cos(a) * rz * (1.02 + k * 0.05)], a, 1.36, L * (k ? 0.72 : 1), o.w ?? 0.062, paints[k % paints.length]!, sk, { curl: -0.05 }); }
}

/** Breitkrempiger Jägerhut, eine Seite aufgeschlagen, lange Feder. */
export function hat(s: Sculpt, p: Paint, band: Paint, plume: Paint[]) {
  const H = s.rig.body.head, c = s.rig.at('head'), sk = 'head', y = c[1] + H * 0.72, z = c[2] - 0.005;
  s.at([0, y, z], [0.06, 0.12, -0.1], 1, () => {
    const brim = (u: number, v: number): V3 => { const a = u * 2 * PI, r = lerp(0.082, 0.205 + 0.045 * Math.max(0, Math.cos(a)), v), up = Math.max(0, Math.sin(a + 0.35)) ** 2; return [Math.sin(a) * r * (1 - 0.3 * v * up), 0.004 + v * v * (0.11 * up - 0.028 * Math.abs(Math.cos(a)) + 0.012 * Math.sin(a * 5)), Math.cos(a) * r * 1.06]; };
    s.cloth(brim, p, { skin: sk, nu: 22, nv: 3, from: [0, -0.5, 0], thick: 0.012, crease: 60, hatch: PI / 2, hem: { ...p, c: p.c2 ?? p.c }, hemW: 0.12, shade: (u, v) => 1 - 0.18 * v + 0.1 * Math.sin(u * 30) });
    s.loft([{ p: [0, -0.005, 0], r: [0.092, 0.106] }, { p: [0, 0.03, 0], r: [0.09, 0.103] }, { p: [0, 0.085, -0.008], r: [0.077, 0.088] }, { p: [0, 0.125, -0.016], r: [0.056, 0.068], f: (a) => 1 - 0.24 * Math.max(0, Math.sin(a)) }, { p: [0, 0.128, -0.02], r: [0.02, 0.03] }], p, { skin: sk, seg: 12, caps: 'end', crease: 55, flat: true, shade: (a, v) => 0.95 + 0.14 * Math.sin(a * 3 + v * 4) });
    s.loft([{ p: [0, 0.004, 0], r: [0.094, 0.108] }, { p: [0, 0.008, 0], r: [0.0985, 0.113] }, { p: [0, 0.03, 0], r: [0.0965, 0.11] }, { p: [0, 0.034, 0], r: [0.09, 0.103] }], band, { skin: sk, seg: 12, crease: 25, flat: true });
    s.gem([0.095, 0.022, 0.028], 0.016, 0.02, bone(), { skin: sk, noOcc: true });
    feather(s, [0.092, 0.026, 0.02], PI - 0.6, -0.95, 0.42, 0.042, plume[0]!, sk, { curl: 0.5, roll: -0.8 }); feather(s, [0.088, 0.03, 0.0], PI - 0.2, -0.85, 0.28, 0.032, plume[1]!, sk, { curl: 0.4, roll: -0.6 });
  });
}
/** Köcher schräg auf dem Rücken mit Pfeilen über der rechten Schulter. */
export function quiver(s: Sculpt, p: Paint, trim: Paint, fletch: Paint[]) {
  s.at([-0.045, 1.24, -0.235], [0.1, 0, 0.42], 1, () => {
    const o = { skin: 'chest' }; s.loft([{ p: [0, -0.27, 0], r: [0.02, 0.018] }, { p: [0, -0.255, 0], r: [0.044, 0.036] }, { p: [0, 0.0, 0], r: [0.056, 0.044] }, { p: [0, 0.2, 0], r: [0.068, 0.052] }, { p: [0, 0.205, 0], r: [0.054, 0.04] }], p, { ...o, seg: 9, crease: 40, hatch: 0.15 }); s.loft([{ p: [0, 0.202, 0], r: [0.055, 0.041] }, { p: [0, 0.195, 0], r: [0.01, 0.01] }], HOLLOW, { ...o, seg: 8, noOcc: true });
    for (const y of [-0.2, -0.02, 0.17]) s.loft([{ p: [0, y - 0.018, 0], r: [0.056 + y * 0.055, 0.045 + y * 0.04] }, { p: [0, y - 0.014, 0], r: [0.062 + y * 0.055, 0.051 + y * 0.04] }, { p: [0, y + 0.014, 0], r: [0.064 + y * 0.055, 0.053 + y * 0.04] }, { p: [0, y + 0.018, 0], r: [0.056 + y * 0.055, 0.045 + y * 0.04] }], trim, { ...o, seg: 9, crease: 25 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i ? 0.03 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.75, h = 0.35 + pick(i, 2) * 0.08; s.tube([[x, 0.18, z], [x * 1.5, h + 0.02, z * 1.5]], 0.005, bone('#b79f74'), { ...o, seg: 4, steps: 1, noOcc: true }); for (let k = 0; k < 3; k++) s.at([x * 1.4, h - 0.1, z * 1.4], [0, k * 2.1 + i, 0], 1.45, () => s.blade([{ y: 0, w: 0.003, x: 0.003, t: 0.003 }, { y: 0.02, w: 0.013, x: 0.013, t: 0.003 }, { y: 0.07, w: 0.012, x: 0.012, t: 0.003 }, { y: 0.085, w: 0.002, x: 0.004, t: 0.002 }], fletch[i % fletch.length]!, fletch[i % fletch.length]!, { ...o, noOcc: true, line: false })); }
  });
}
/** Langbogen in der linken Hand (Rahmen weapon('L'): +Y Bogenlängsachse, +X vom Körper weg). Sehnenmitte hängt am Knochen `nock`. */
export function longbow(s: Sculpt, sk: string, t: number, nock: string, ribbon: Paint): void {
  const wood = leather('#7d5d3c', '#5c4028', { noise: 0.3 }), hornP = bone('#d6c8a6', '#9c8762'), o = { skin: sk, noOcc: true }, L = 0.74, limb: V3[] = [[0.0, 0.07, 0], [0.03, 0.24, 0], [0.0, 0.46, 0], [-0.1, 0.64, 0], [-0.1, L, 0]];
  s.tube([[-0.004, -0.09, 0], [0.012, 0, 0], [-0.004, 0.09, 0]], (v) => 0.021 - 0.003 * Math.sin(v * PI), leather('#4a3426', '#6b4d38'), { ...o, seg: 7, steps: 6 });
  for (const y of [1, -1]) { const m = (p: V3): V3 => [p[0], p[1] * y, p[2]]; s.tube(limb.map(m), (v) => 0.0215 * (1 - v * 0.55), wood, { ...o, seg: 6, steps: 10, flat: 1.25 }); s.horn([m([-0.098, 0.7, 0]), m([-0.1, 0.77, 0]), m([-0.045, 0.83, 0])], 0.017, hornP, { ...o, seg: 5, steps: 4 });
    for (const v of [0.12, 0.42, 0.74]) { const q = m(curve(limb, v)), k = 0.026 * (1 - v * 0.45); s.loft([{ p: [q[0], q[1] - 0.014, 0], r: k * 0.8 }, { p: [q[0], q[1] - 0.01, 0], r: k * 1.12 }, { p: [q[0], q[1] + 0.01, 0], r: k * 1.12 }, { p: [q[0], q[1] + 0.014, 0], r: k * 0.8 }], v === 0.42 ? hornP : ribbon, { ...o, seg: 6, flat: true, crease: 25 }); }
    if (t >= 1) for (let i = 0; i < 2; i++) { const q = m(curve(limb, 0.52 + i * 0.12)); s.gem([q[0] + 0.014, q[1], 0], 0.008, 0.022, glow(TIER_GLOW[t]!, 0.8), { ...o, seg: 5 }); }
    if (t >= 3) s.horn([m(curve(limb, 0.45)), m([0.07, 0.5, 0]), m([0.06, 0.6, 0])], 0.013, hornP, { ...o, seg: 4 }); }
  const yN = s.rig.at(sk)[2]; s.loft([{ p: [-0.1, -L, 0], r: 0.0035 }, { p: [-0.1, 0, 0], r: 0.0035 }, { p: [-0.1, L, 0], r: 0.0035 }], bone('#efe8d2', '#efe8d2', { ao: false }), { skin: (_x, _y, z) => (Math.abs(z - yN) < 0.2 ? [nock, 1] : [sk, 1]), noOcc: true, seg: 3, flat: true });
  feather(s, [-0.1, 0.72, 0], PI / 2 + PI, 1.2, 0.14, 0.018, ribbon, sk);
}
/** Mondstab: heller Schaft, Doppelsichel, schwebender Kristall am Knochen `orb`. */
export function moonstaff(s: Sculpt, sk: string, t: number, orb: string): number {
  const silver = metal('#a9b4c6', '#7e8ba3'), gl = glow(TIER_GLOW[t]!, 0.85), o = { skin: sk, noOcc: true }, top = 0.78, cy = top + 0.19;
  s.tube([[0, -1.02, 0], [0, 0, 0], [0, top, 0]], (v) => 0.0145 + 0.003 * Math.sin(v * PI), leather('#4e566b', '#77829a'), { ...o, seg: 6, steps: 6 }); s.tube([[0, -0.1, 0], [0, 0.1, 0]], (v) => 0.02 + 0.003 * Math.sin(v * 26), leather('#39445e'), { ...o, seg: 7, steps: 7 });
  for (const [y, r] of [[-0.98, 0.026], [-0.13, 0.03], [0.13, 0.03], [0.5, 0.027], [top, 0.034]] as const) s.loft([{ p: [0, y - 0.02, 0], r: 0.016 }, { p: [0, y, 0], r }, { p: [0, y + 0.02, 0], r: 0.016 }], silver, { ...o, seg: 7, caps: true, crease: 20 });
  const moon = (r: number, a0: number, a1: number, w: number, dz: number, p: Paint) => { for (const f of [0, 1]) { const pts: V3[] = []; for (let i = 0; i <= 6; i++) { const a = lerp(a0, f ? a1 : -a1 + 2 * a0, i / 6); pts.push([Math.sin(a) * r, cy - Math.cos(a) * r, dz]); } s.horn(pts, w, p, { ...o, seg: 6, steps: 9, flat: 0.6, taper: 1.5 }); } };
  moon(0.165, 0, 2.55, 0.036, 0, silver); if (t >= 2) moon(0.105, 0.5, 2.4, 0.017, 0, metal('#c9b684', '#9b8450')); for (const a of [0.9, -0.9, 0]) s.horn([[Math.sin(a) * 0.17, cy - Math.cos(a) * 0.17, 0], [Math.sin(a) * 0.235, cy - Math.cos(a) * 0.235, 0]], a ? 0.017 : 0.001, silver, { ...o, seg: 4, steps: 2 });
  for (const [z, l] of [[1, 0.13], [-1, 0.1]] as const) { s.tube([[0.155 * z, cy - 0.06, 0], [0.155 * z, cy - 0.06 - l, 0]], 0.003, silver, { ...o, seg: 3, steps: 1 }); s.gem([0.155 * z, cy - 0.085 - l, 0], 0.012, 0.03, gl, { ...o, seg: 5 }); }
  s.at([0, cy + 0.01, 0], [0, 0, 0], 1, () => { s.gem([0, 0, 0], 0.052, 0.1, gl, { skin: orb, noOcc: true, seg: 6 }); }); return cy + 0.05;
}
/** Heilerstab: Metallring mit Strahlen, darin ein warmes Seelenlicht, Klangglöckchen. */
export function haloStaff(s: Sculpt, sk: string, t: number, gold: Paint, ribbon: Paint, orb: string): number {
  const o = { skin: sk, noOcc: true }, top = 0.74, r = 0.13, cy = top + r + 0.02, light = glow('#74efc6', 0.95, '#ffe3a1'), warm = glow('#ffd98a', 0.8);
  s.tube([[0, -1.02, 0], [0.004, 0, 0], [0, top, 0]], (v) => 0.0155 + 0.003 * Math.sin(v * 19), leather('#b3a589', '#8d7e63'), { ...o, seg: 6, steps: 12 }); s.tube([[0, -0.1, 0], [0, 0.1, 0]], 0.021, ribbon, { ...o, seg: 7, steps: 3 });
  for (const [y, q] of [[-0.98, 0.027], [-0.13, 0.03], [0.13, 0.03], [0.56, 0.026], [top, 0.036]] as const) s.loft([{ p: [0, y - 0.02, 0], r: 0.017 }, { p: [0, y, 0], r: q }, { p: [0, y + 0.02, 0], r: 0.017 }], gold, { ...o, seg: 7, caps: true, crease: 20 });
  const ring: V3[] = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * 2 * PI; ring.push([Math.sin(a) * r, cy - Math.cos(a) * r, 0]); } s.tube(ring, 0.0165, gold, { ...o, seg: 6, steps: 16, caps: false });
  for (let i = 0; i < 7; i++) { const a = lerp(0.9, 2 * PI - 0.9, i / 6), l = i % 2 ? 0.05 : 0.09 + t * 0.006, x = Math.sin(a), y = -Math.cos(a); s.horn([[x * r, cy + y * r, 0], [x * (r + l), cy + y * (r + l), 0]], 0.016, gold, { ...o, seg: 4, steps: 2, flat: 0.6 }); }
  s.loft([{ p: [0, cy - 0.075, 0], r: 0.006 }, { p: [0, cy - 0.045, 0], r: 0.042 }, { p: [0, cy - 0.005, 0], r: 0.05 }, { p: [0, cy + 0.045, 0], r: 0.026 }, { p: [0.008, cy + 0.09, 0], r: 0.004 }], light, { skin: orb, noOcc: true, seg: 8, flat: true, crease: 70 }); for (const a of [0, 2.1, 4.2]) s.horn([[Math.sin(a) * 0.05, cy - 0.07, Math.cos(a) * 0.05], [Math.sin(a) * 0.07, cy - 0.01, Math.cos(a) * 0.07], [Math.sin(a) * 0.03, cy + 0.07, Math.cos(a) * 0.03]], 0.008, warm, { skin: orb, noOcc: true, seg: 4, steps: 3 });
  for (const x of [1, -1]) { s.tube([[x * r, cy - 0.02, 0], [x * (r + 0.012), cy - 0.12, 0]], 0.003, gold, { ...o, seg: 3, steps: 1 }); s.loft([{ p: [x * (r + 0.012), cy - 0.115, 0], r: 0.006 }, { p: [x * (r + 0.012), cy - 0.135, 0], r: 0.018 }, { p: [x * (r + 0.012), cy - 0.165, 0], r: 0.026 }, { p: [x * (r + 0.012), cy - 0.168, 0], r: 0.012 }], gold, { ...o, seg: 6, flat: true, crease: 40 }); }
  return cy;
}
/** Strahlenkranz aus Metall hinter dem Kopf, leicht nach hinten geneigt (von oben als Ring lesbar). */
export function halo(s: Sculpt, gold: Paint, gl: Paint, o: { r?: number; rays?: number; tilt?: number } = {}) {
  const c = s.rig.at('head'), H = s.rig.body.head, r = o.r ?? 0.19, n = o.rays ?? 11, sk = 'head';
  s.at([0, c[1] + H * 0.62, c[2] - H * 0.52], [o.tilt ?? -0.42, 0, 0], 1, () => {
    const band = (r0: number, r1: number, z: number) => (u: number, v: number): V3 => { const a = u * 2 * PI, q = lerp(r0, r1, v); return [Math.sin(a) * q, Math.cos(a) * q, z]; }; for (const sd of [1, -1] as const) s.plate(band(r - 0.022, r + 0.016, 0), gold, { skin: sk, nu: 20, nv: 1, trim: 0.25, closedU: true, from: [0, r, -sd], thick: 0.007, noOcc: true, hatch: 0 });
    for (let i = 0; i < n; i++) { const a = lerp(-2.25, 2.25, i / (n - 1)), l = i % 2 ? 0.055 : 0.105 - Math.abs(a) * 0.012, x = Math.sin(a), y = Math.cos(a); s.horn([[x * (r + 0.01), y * (r + 0.01), 0], [x * (r + l * 0.5), y * (r + l * 0.5), 0], [x * (r + l), y * (r + l), 0]], i % 2 ? 0.013 : 0.02, gold, { skin: sk, seg: 4, steps: 2, flat: 0.5, noOcc: true }); if (!(i % 2)) s.gem([x * (r - 0.003), y * (r - 0.003), 0.016], 0.011, 0.012, gl, { skin: sk, seg: 5, noOcc: true, rot: [PI / 2, 0, 0], line: false }); }
    for (const a of [2.6, -2.6, 0]) s.tube([[Math.sin(a) * r, Math.cos(a) * r, 0], [Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0.03]], 0.007, gold, { skin: sk, seg: 4, steps: 1, noOcc: true });
  });
}
/** Schleier über Scheitel und Rücken auf Ketten, Saum in zweiter Farbe. */
export function veilChains(rig: Rig, y1: number): string[] { const c = rig.at('head'), H = rig.body.head; return capeChains(rig, { name: 'veil', parent: 'head', y0: c[1] + H * 0.4, y1, w0: 0.095, w1: 0.2, z0: c[2] - H * 0.5, z1: -0.3, cols: 3, segs: 4, stiff: 0.04, drag: 3.2, gravity: 6, pad: 0.08 }); }
export function veil(s: Sculpt, names: string[], p: Paint, hem: Paint, y1: number) {
  const c = s.rig.at('head'), H = s.rig.body.head, y0 = c[1] + H * 0.4, cy = c[1] + H * 0.46, fold = (u: number, v: number) => Math.sin(u * 2 * PI * 4.5 + v * 1.2) * 0.6 + Math.sin(u * 2 * PI * 8 - v * 2) * 0.4;
  // Haube: Kopfkappe mit Stirnsaum, geht seitlich in den Fall über
  s.cloth((u, v) => { const a = (u - 0.5) * 2 * 1.95, e = lerp(-0.1, 1, v), x = Math.sin(a), y = Math.cos(a), k = Math.sqrt(Math.max(0, 1 - Math.max(0, e) ** 2.6)); return [x * H * 0.45 * (k * 0.9 + 0.1) * (1 + 0.1 * Math.max(0, -y)), cy + y * H * 0.63 * (k * 0.88 + 0.12) - (1 - y) * e * H * 0.08, c[2] + H * lerp(0.4 - 0.12 * Math.max(0, y), -0.56, v)]; }, p, { skin: 'head', nu: 14, nv: 6, from: [0, cy, c[2]], thick: 0.012, crease: 65, hatch: 0.1, shade: (u, v) => 1 + 0.08 * Math.sin(u * 40) * v });
  s.cloth((u, v) => { const x = u * 2 - 1, w = lerp(0.112, 0.2, v); return [x * w, lerp(y0, y1 + 0.05 * Math.abs(x), v), lerp(c[2] - H * 0.5, -0.3, v ** 0.8) + 0.11 * Math.abs(x) ** 2.2 * (1 - 0.4 * v) + 0.02 * fold(u, v) * (0.25 + v)]; }, p, { skin: chainSkin(s.rig, names), nu: 14, nv: 8, side: 1, hem, hemW: 0.05, thick: 0.012, crease: 75, shade: (u, v) => 1 + 0.26 * fold(u, v) * (0.3 + v) - 0.1 * v });
}
/** Überlappende Tuchblätter um die Schultern (Pelerine). */
export function petals(s: Sculpt, paints: Paint[], skin: Skin, o: { rows?: number; len?: number; n?: number } = {}) {
  const n0 = s.rig.at('neck'), rows = o.rows ?? 2; for (let r = rows - 1; r >= 0; r--) { const n = o.n ?? 10; for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5) / n) * 2 * PI, side = Math.abs(Math.sin(a)); feather(s, [Math.sin(a) * (0.07 + r * 0.03), n0[1] + 0.055 - r * 0.022 - (1 - side) * 0.012, Math.cos(a) * (0.066 + r * 0.02) - 0.014], a, 0.42 + (1 - side) * 0.62, (o.len ?? 0.18) * (0.86 + r * 0.22), 0.066, paints[r % paints.length]!, skin, { curl: 0.3 }); } }
}
