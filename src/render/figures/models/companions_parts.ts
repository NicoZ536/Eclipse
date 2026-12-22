/** Bausteine der Begleiter: Bart und Haar, Federhut, Köcher, Langbogen, Mondstab, Seelenstab, Schleier, Strahlenkranz. */
import type { Rig, V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { bone, glow, leather } from '../parts/body';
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

/** Hüftblätter: lange überlappende Tuchzungen unter dem Gürtel. */
export function hipPetals(s: Sculpt, paints: Paint[], names: string[], o: { n?: number; len?: number; w?: number; r?: [number, number]; y?: number }) {
  const n = o.n ?? 9, y = o.y ?? s.rig.body.hipH + 0.02, [rx, rz] = o.r ?? [0.16, 0.13], L = o.len ?? 0.3, ch = chainSkin(s.rig, names, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], drop = y - 0.07; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = ((i + 0.5 + k * 0.5) / n) * 2 * PI; if (Math.cos(a) > 0.93) continue; const sk: Skin = (_x, yy) => ch(0, 0, 0, a / (2 * PI) % 1, Math.max(0, (y - yy) / drop)); feather(s, [Math.sin(a) * rx * (1.02 + k * 0.05), y + k * 0.012, Math.cos(a) * rz * (1.02 + k * 0.05)], a, 1.36, L * (k ? 0.72 : 1), o.w ?? 0.062, paints[k % paints.length]!, sk, { curl: -0.05 }); }
}

/** Breitkrempiger Jägerhut, eine Seite aufgeschlagen, lange Feder. */
export function hat(s: Sculpt, p: Paint, band: Paint, plume: Paint[]) {
  const H = s.rig.body.head, c = s.rig.at('head'), sk = 'head', y = c[1] + H * 0.72, z = c[2] - 0.005;
  s.at([0, y, z], [-0.2, 0.12, -0.1], 1, () => {
    const brim = (u: number, v: number): V3 => { const a = u * 2 * PI, r = lerp(0.082, 0.225 + 0.02 * Math.max(0, Math.cos(a)), v), up = Math.max(0, Math.sin(a + 0.35)) ** 2; return [Math.sin(a) * r * (1 - 0.3 * v * up), 0.004 + v * v * (0.11 * up - 0.028 * Math.max(0, -Math.cos(a)) + 0.012 * Math.max(0, Math.cos(a)) + 0.012 * Math.sin(a * 5)), Math.cos(a) * r * 1.06]; };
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
    for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i ? 0.03 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.75, h = 0.35 + pick(i, 2) * 0.08; s.tube([[x, 0.18, z], [x * 1.5, h + 0.02, z * 1.5]], 0.005, bone('#b79f74'), { ...o, seg: 4, steps: 1, noOcc: true }); for (let k = 0; k < 3; k++) s.at([x * 1.4, h - 0.1, z * 1.4], [0, k * 2.1 + i, 0], 1.9, () => s.blade([{ y: 0, w: 0.003, x: 0.003, t: 0.003 }, { y: 0.02, w: 0.013, x: 0.013, t: 0.003 }, { y: 0.07, w: 0.012, x: 0.012, t: 0.003 }, { y: 0.085, w: 0.002, x: 0.004, t: 0.002 }], fletch[i % fletch.length]!, fletch[i % fletch.length]!, { ...o, noOcc: true, line: false })); }
  });
}
/** Langbogen in der linken Hand (Rahmen weapon('L'): +Y Bogenlängsachse, +X vom Körper weg). Sehnenmitte hängt am Knochen `nock`. */
export function longbow(s: Sculpt, sk: string, t: number, nock: string, ribbon: Paint): void {
  const wood = leather('#7d5d3c', '#5c4028', { noise: 0.3 }), hornP = bone('#d6c8a6', '#9c8762'), o = { skin: sk, noOcc: true }, L = 0.87, limb: V3[] = [[0.0, 0.07, 0], [0.036, 0.28, 0], [0.0, 0.54, 0], [-0.12, 0.75, 0], [-0.12, L, 0]];
  s.tube([[-0.004, -0.09, 0], [0.012, 0, 0], [-0.004, 0.09, 0]], (v) => 0.026 - 0.003 * Math.sin(v * PI), leather('#4a3426', '#6b4d38'), { ...o, seg: 7, steps: 6 });
  for (const y of [1, -1]) { const m = (p: V3): V3 => [p[0], p[1] * y, p[2]]; s.tube(limb.map(m), (v) => 0.027 * (1 - v * 0.5), wood, { ...o, seg: 6, steps: 10, flat: 1.25 }); s.horn([m([-0.118, 0.83, 0]), m([-0.12, 0.9, 0]), m([-0.05, 0.98, 0])], 0.022, hornP, { ...o, seg: 5, steps: 4 });
    for (const v of [0.12, 0.42, 0.74]) { const q = m(curve(limb, v)), k = 0.032 * (1 - v * 0.45); s.loft([{ p: [q[0], q[1] - 0.014, 0], r: k * 0.8 }, { p: [q[0], q[1] - 0.01, 0], r: k * 1.12 }, { p: [q[0], q[1] + 0.01, 0], r: k * 1.12 }, { p: [q[0], q[1] + 0.014, 0], r: k * 0.8 }], v === 0.42 ? hornP : ribbon, { ...o, seg: 6, flat: true, crease: 25 }); }
    if (t >= 1) for (let i = 0; i < 2; i++) { const q = m(curve(limb, 0.52 + i * 0.12)); s.gem([q[0] + 0.014, q[1], 0], 0.011, 0.028, glow(TIER_GLOW[t]!, 0.8), { ...o, seg: 5 }); }
    if (t >= 3) s.horn([m(curve(limb, 0.45)), m([0.085, 0.58, 0]), m([0.07, 0.7, 0])], 0.017, hornP, { ...o, seg: 4 }); }
  const yN = s.rig.at(sk)[2]; s.loft([{ p: [-0.12, -L, 0], r: 0.0045 }, { p: [-0.12, 0, 0], r: 0.0045 }, { p: [-0.12, L, 0], r: 0.0045 }], bone('#efe8d2', '#efe8d2', { ao: false }), { skin: (_x, _y, z) => (Math.abs(z - yN) < 0.2 ? [nock, 1] : [sk, 1]), noOcc: true, seg: 3, flat: true });
  feather(s, [-0.12, 0.84, 0], PI / 2 + PI, 1.2, 0.22, 0.026, ribbon, sk);
}
/** Strahlenkranz aus Metall hinter dem Kopf; der Knochen neigt ihn zum Betrachter, damit er von oben als Ring lesbar bleibt. */
export function halo(s: Sculpt, gold: Paint, gl: Paint, o: { r?: number; rays?: number; /** Knochen in der Scheibenmitte */ bone: string }) {
  const r = o.r ?? 0.19, n = o.rays ?? 11, sk = o.bone;
  s.at(s.rig.at(sk), [0, 0, 0], 1, () => {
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
/** Haut im Gesicht: kleine Eigenhelligkeit, damit Züge trotz Gegenlicht (Sonne steht hinten links) lesbar bleiben. */
export const faceSkin = (c: string, c2: string): Paint => ({ c, c2, noise: 0.05, stipple: true, ao: false, glow: 0.5 });

// ---------------------------------------------------------------- Aldric
/** Großer gevierter Rundschild mit Eisenrand, Buckel und ausgebrochener Kante. Rahmen held('L'): +Z Vorderseite. */
export function roundShield(s: Sculpt, sk: string, R: number, a: Paint, b: Paint, iron: Paint) {
  const o = { skin: sk, noOcc: true }, rim = (w: number) => R * (1 + 0.012 * Math.sin(w * 7) - 0.13 * Math.exp(-(((w - 0.62) / 0.13) ** 2)) - 0.06 * Math.exp(-(((w - 3.9) / 0.1) ** 2))), at = (w: number, v: number): V3 => { const r = lerp(R * 0.2, rim(w), v); return [Math.sin(w) * r, Math.cos(w) * r, 0.085 - 0.1 * (r / R) ** 2]; };
  for (let i = 0; i < 4; i++) s.plate((u, v) => at((i + u) * PI * 0.5, v), i % 2 ? b : a, { ...o, trimPaint: iron, nu: 5, nv: 3, trim: 0.075, side: 1, thick: 0.014, raise: 0.012, hatch: i % 2 ? 0.2 : 1.3 });
  const back = s.begin({ ...o }), pa = leather('#54402f'), mid = s.vert([0, 0, 0.05], pa, sk); let prev = -1; for (let i = 0; i <= 18; i++) { const w = (i / 18) * 2 * PI, q = at(w, 0.99), id = s.vert([q[0], q[1], q[2] - 0.004], pa, sk); if (prev >= 0) s.tri(mid, id, prev); prev = id; } s.end(back);
  s.at([0, 0, 0.07], [PI / 2, 0, 0], 1, () => s.loft([{ p: [0, 0, 0], r: R * 0.27 }, { p: [0, 0.018, 0], r: R * 0.27 }, { p: [0, 0.024, 0], r: R * 0.19 }, { p: [0, 0.06, 0], r: R * 0.15 }, { p: [0, 0.085, 0], r: R * 0.05 }], iron, { ...o, seg: 12, caps: 'end', crease: 28 }));
  for (let i = 0; i < 4; i++) { const q = at(PI / 4 + i * PI * 0.5, 0.72); s.gem([q[0], q[1], q[2] + 0.018], 0.024, 0.016, iron, { ...o, rot: [PI / 2, 0, 0], seg: 6 }); }
}

// ---------------------------------------------------------------- Ilvara
/** Hoher Pferdeschwanz auf Ketten: steigt am Hinterkopf auf und fällt lang über den Rücken. */
export function tailChains(rig: Rig, y1: number): string[] { const c = rig.at('head'), H = rig.body.head; return capeChains(rig, { name: 'hair', parent: 'head', y0: c[1] + H * 1.02, y1, w0: 0.02, w1: 0.075, z0: c[2] - H * 0.72, z1: c[2] - H * 1.35, cols: 2, segs: 5, stiff: 0.13, drag: 5, gravity: 8, pad: 0.1 }); }
export function ponytail(s: Sculpt, names: string[], p: Paint, tie: Paint, y1: number) {
  const c = s.rig.at('head'), H = s.rig.body.head, y0 = c[1] + H * 1.02, base: V3 = [0, c[1] + H * 0.86, c[2] - H * 0.36], sk = chainSkin(s.rig, names) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
  const follow: Skin = (x, y, z) => { const v = (y0 - y) / (y0 - y1); return v < 0.04 || z > c[2] - H * 0.55 ? ['head', 1] : sk(x, y, z, Math.min(1, Math.max(0, 0.5 + x * 5)), Math.min(1, v)); };
  // Strähnenbündel: Mitte voll, Ränder spitz auslaufend
  for (let i = 0; i < 7; i++) { const x = (i - 3) / 3, q = pick(i, 5), l = 1 - 0.3 * Math.abs(x) - q * 0.12, yy = (v: number) => lerp(y0, y1, v * l);
    s.horn([base, [x * 0.03, y0 + 0.02, c[2] - H * 0.66], [x * 0.062, yy(0.2), c[2] - H * (1.0 - 0.12 * Math.abs(x))], [x * 0.085 + 0.012 * q, yy(0.52), c[2] - H * (1.18 - 0.16 * Math.abs(x))], [x * 0.07 + 0.03 * (q - 0.5), yy(0.8), c[2] - H * 1.28], [x * 0.03, yy(1), c[2] - H * 1.2]], 0.036, p, { skin: follow, seg: 5, steps: 11, flat: 0.8, taper: 3.2 }); }
  s.at(base, [-0.95, 0, 0], 1, () => s.loft([{ p: [0, -0.02, 0], r: 0.034 }, { p: [0, -0.012, 0], r: 0.047 }, { p: [0, 0.03, 0], r: 0.043 }, { p: [0, 0.036, 0], r: 0.03 }], tie, { skin: 'head', seg: 8, noOcc: true, crease: 25 }));
}
/** Sternkundigenstab: feste Meridianringe, darin dreht sich am Knochen `orb` ein schräger Ring mit Stern und Planet. */
export function armillary(s: Sculpt, sk: string, t: number, orb: string, metalP: Paint): number {
  const gl = glow(TIER_GLOW[Math.max(2, t)]!, 0.9), o = { skin: sk, noOcc: true }, top = 0.7, r = 0.17 + t * 0.004, cy = top + r + 0.03;
  const hoop = (q: number, w: number, p: Paint, k: string, a0 = 0, a1 = 2 * PI) => { const pts: V3[] = []; for (let i = 0; i <= 16; i++) { const a = lerp(a0, a1, i / 16); pts.push([Math.sin(a) * q, -Math.cos(a) * q, 0]); } s.tube(pts, w, p, { skin: k, noOcc: true, seg: 5, steps: 16, caps: a1 - a0 < 6 }); };
  s.tube([[0, -1.02, 0], [0, 0, 0], [0, top, 0]], (v) => 0.018 + 0.003 * Math.sin(v * PI), leather('#4e566b', '#77829a'), { ...o, seg: 6, steps: 6 }); s.tube([[0, -0.1, 0], [0, 0.1, 0]], 0.025, leather('#39445e'), { ...o, seg: 7, steps: 3 });
  for (const [y, q] of [[-0.98, 0.032], [0.13, 0.034], [top - 0.01, 0.044]] as const) s.loft([{ p: [0, y - 0.022, 0], r: 0.018 }, { p: [0, y, 0], r: q }, { p: [0, y + 0.022, 0], r: 0.018 }], metalP, { ...o, seg: 7, caps: true, crease: 20 });
  s.at([0, cy, 0], [0, 0, 0], 1, () => { hoop(r, 0.017, metalP, sk); s.at([0, 0, 0], [0, PI / 2, 0], 1, () => hoop(r * 0.985, 0.012, metalP, sk, 0, PI * 1.25)); s.horn([[0, r, 0], [0.01, r + 0.07, 0], [0, r + 0.15, 0]], 0.022, metalP, { ...o, seg: 5, steps: 2 });
    s.at([0, 0, 0], [1.15, 0, 0.35], 1, () => { hoop(r * 0.72, 0.01, metalP, orb); s.gem([r * 0.72, 0, 0], 0.032, 0.034, metalP, { skin: orb, noOcc: true, seg: 7 }); });
    s.gem([0, 0, 0], 0.045, 0.085, gl, { skin: orb, noOcc: true, seg: 6 }); s.gem([0, 0, 0], 0.045, 0.07, gl, { skin: orb, noOcc: true, seg: 6, rot: [0, 0, PI / 2] }); });
  return cy;
}

// ---------------------------------------------------------------- Seraphe
/** Prozessionsstab: spitzer Mandelrahmen um eine warme Flamme, darunter Querholz mit Glocke und Tuchfahne. */
export function mandorlaStaff(s: Sculpt, sk: string, t: number, gold: Paint, ribbon: Paint, orb: string): number {
  const o = { skin: sk, noOcc: true }, top = 0.6, h = 0.34 + t * 0.008, w = 0.115, cy = top + 0.05 + h * 0.5, light = glow('#74efc6', 0.95, '#d6ffe9');
  s.tube([[0, -1.02, 0], [0.004, 0, 0], [0, top + 0.06, 0]], (v) => 0.018 + 0.003 * Math.sin(v * 19), leather('#b3a589', '#8d7e63'), { ...o, seg: 6, steps: 10 }); s.tube([[0, -0.1, 0], [0, 0.1, 0]], 0.025, ribbon, { ...o, seg: 7, steps: 3 });
  for (const [y, q] of [[-0.98, 0.032], [0.14, 0.034], [top + 0.04, 0.042]] as const) s.loft([{ p: [0, y - 0.022, 0], r: 0.019 }, { p: [0, y, 0], r: q }, { p: [0, y + 0.022, 0], r: 0.019 }], gold, { ...o, seg: 7, caps: true, crease: 20 });
  for (const x of [1, -1]) { s.horn([[x * 0.01, cy - h * 0.5, 0], [x * w * 0.9, cy - h * 0.2, 0], [x * w, cy + h * 0.12, 0], [x * w * 0.45, cy + h * 0.42, 0], [-x * 0.012, cy + h * (x > 0 ? 0.74 : 0.6), 0]], 0.022, gold, { ...o, seg: 5, steps: 10, taper: 3, flat: 0.8 }); for (const v of [-0.05, 0.22]) s.horn([[x * w * 0.98, cy + h * v, 0], [x * (w + 0.075), cy + h * (v + 0.14), 0]], 0.018, gold, { ...o, seg: 4, steps: 2, flat: 0.6 }); }
  s.loft([{ p: [0, cy - 0.1, 0], r: 0.006 }, { p: [0, cy - 0.065, 0], r: 0.04 }, { p: [0, cy - 0.015, 0], r: 0.054 }, { p: [0, cy + 0.05, 0], r: 0.03 }, { p: [0.01, cy + 0.12, 0], r: 0.004 }], light, { skin: orb, noOcc: true, seg: 8, flat: true, crease: 70 });
  // Querholz quer zum Stab: links Fahne, rechts Glocke
  const y = top - 0.04; s.tube([[0, y, -0.17], [0, y + 0.012, 0], [0, y - 0.006, 0.15]], 0.013, gold, { ...o, seg: 5, steps: 4 });
  s.cloth((u, v) => [0.012 * Math.sin(v * 5 + u * 3), y - 0.01 - v * (0.34 - 0.1 * Math.abs(u - 0.5) * 2), 0.03 + u * 0.11], ribbon, { ...o, nu: 4, nv: 5, side: 1, hem: gold, hemW: 0.09, thick: 0.007, shade: (u, v) => 1 + 0.2 * Math.sin(u * 9 + v * 3) });
  s.tube([[0, y, -0.145], [0, y - 0.05, -0.145]], 0.005, gold, { ...o, seg: 4, steps: 1 }); s.loft([{ p: [0, y - 0.045, -0.145], r: 0.008 }, { p: [0, y - 0.062, -0.145], r: 0.028 }, { p: [0, y - 0.1, -0.145], r: 0.034 }, { p: [0, y - 0.125, -0.145], r: 0.047 }, { p: [0, y - 0.13, -0.145], r: 0.02 }], gold, { ...o, seg: 8, flat: true, crease: 40, caps: true });
  return cy;
}
