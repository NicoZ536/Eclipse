/** Bausteine der Begleiter: Bart und Haar, Spitzhut, Köcher, Langbogen, Armillarstab; Seraphes Teile in companions_seraphe.ts. */
import { Quaternion, Vector3 } from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { B, type Rig, type V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { bone, glow, leather, metal } from '../parts/body';
import { capeChains, chainSkin } from '../parts/gear';
import { TIER_GLOW } from '../parts/weapons';
import { HOLLOW, PI, feather, lerp, pick } from './soulcaller_parts';

/** Schlüssel eines Begleitermodells: Figur, Waffe und Stufen */
export const keyOf = (id: string, l: FigureLook) => `${id}|${l.weapon}|${l.armorTier}|${l.weaponTier}`;

/** Hüftblätter: lange überlappende Tuchzungen unter dem Gürtel. */
export function hipPetals(s: Sculpt, paints: Paint[], names: string[], o: { n?: number; len?: number; w?: number; r?: [number, number]; y?: number }) {
  const n = o.n ?? 9, y = o.y ?? s.rig.body.hipH + 0.02, [rx, rz] = o.r ?? [0.16, 0.13], L = o.len ?? 0.3, ch = chainSkin(s.rig, names, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], drop = y - 0.07; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = ((i + 0.5 + k * 0.5) / n) * 2 * PI; if (Math.cos(a) > 0.93) continue; const sk: Skin = (_x, yy) => ch(0, 0, 0, a / (2 * PI) % 1, Math.max(0, (y - yy) / drop)); feather(s, [Math.sin(a) * rx * (1.02 + k * 0.05), y + k * 0.012, Math.cos(a) * rz * (1.02 + k * 0.05)], a, 1.36, L * (k ? 0.72 : 1), o.w ?? 0.062, paints[k % paints.length]!, sk, { curl: -0.05 }); }
}

/** Spitzer Jägerhut: Krempe vorn zum Schnabel gezogen, hinten und links hochgeschlagen, gefalteter Keil als Krone, eine kurze Feder. */
export function hat(s: Sculpt, p: Paint, band: Paint, trim: Paint, plume: Paint) {
  const H = s.rig.body.head, c = s.rig.at('head'), sk = 'head', y = c[1] + H * 0.72, z = c[2] - 0.005;
  s.at([0, y, z], [-0.16, 0.16, -0.12], 1, () => {
    const brim = (u: number, v: number): V3 => { const a = u * 2 * PI, f = Math.max(0, Math.cos(a)), b = Math.max(0, -Math.cos(a)), left = Math.max(0, Math.sin(a)), right = Math.max(0, -Math.sin(a)), up = Math.min(1, b ** 0.8 * 0.85 + left ** 2), r = lerp(0.084, 0.126 + 0.185 * f ** 3.4 + 0.02 * b + 0.022 * right, v); return [Math.sin(a) * r * (1 - 0.28 * v * up), 0.004 + 0.115 * up * v ** 1.6 - 0.03 * v * right + 0.012 * v * v * f, Math.cos(a) * r * (1 - 0.16 * v * b)]; };
    s.cloth(brim, p, { skin: sk, nu: 24, nv: 3, from: [0, -0.5, 0], thick: 0.012, crease: 60, hatch: PI / 2, hem: trim, hemW: 0.14, shade: (u, v) => 1 - 0.18 * v + 0.1 * Math.sin(u * 30) });
    // Krone: Keil mit Längsgrat, nach hinten ansteigend, rechts eingedrückt
    s.loft([{ p: [0, -0.005, 0], r: [0.092, 0.108] }, { p: [0, 0.035, 0], r: [0.089, 0.106] }, { p: [-0.004, 0.085, -0.012], r: [0.064, 0.099], n: 1.8 }, { p: [-0.008, 0.132, -0.034], r: [0.032, 0.082], n: 1.6 }, { p: [-0.01, 0.165, -0.056], r: [0.007, 0.05] }], p, { skin: sk, seg: 12, caps: 'end', crease: 34, shade: (a, v) => 0.98 + 0.18 * Math.sin(a * 2 + v * 3) });
    s.loft([{ p: [0, 0.004, 0], r: [0.094, 0.11] }, { p: [0, 0.008, 0], r: [0.0985, 0.115] }, { p: [0, 0.034, 0], r: [0.0965, 0.112] }, { p: [0, 0.038, 0], r: [0.088, 0.104] }], band, { skin: sk, seg: 12, crease: 25, flat: true });
    s.gem([0.108, 0.05, 0.02], 0.018, 0.022, bone(), { skin: sk, noOcc: true }); feather(s, [0.112, 0.05, 0.015], PI - 0.35, -0.75, 0.23, 0.036, plume, sk, { curl: 0.55, roll: -0.9 });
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
/** Haut im Gesicht: kleine Eigenhelligkeit, damit Züge trotz Gegenlicht (Sonne steht hinten links) lesbar bleiben. */
export const faceSkin = (c: string, c2: string): Paint => ({ c, c2, noise: 0.05, stipple: true, ao: false, glow: 0.5 });

// ---------------------------------------------------------------- Ilvara
/** Hoher Pferdeschwanz auf Ketten: steigt am Hinterkopf auf und fällt lang über den Rücken. */
/** Pferdeschwanz: schwingt aus, stellt sich aber nie über den Kopf (`lift`) */
export function tailChains(rig: Rig, y1: number): string[] { const c = rig.at('head'), H = rig.body.head; return capeChains(rig, { name: 'hair', parent: 'head', y0: c[1] + H * 1.02, y1, w0: 0.02, w1: 0.075, z0: c[2] - H * 0.72, z1: c[2] - H * 1.35, cols: 2, segs: 5, stiff: 0.13, drag: 5, gravity: 8, pad: 0.1, lift: 1.3 }); }
export function ponytail(s: Sculpt, names: string[], p: Paint, tie: Paint, y1: number) {
  const c = s.rig.at('head'), H = s.rig.body.head, y0 = c[1] + H * 1.02, base: V3 = [0, c[1] + H * 0.86, c[2] - H * 0.36], sk = chainSkin(s.rig, names) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
  const follow: Skin = (x, y, z) => { const v = (y0 - y) / (y0 - y1); return v < 0.04 || z > c[2] - H * 0.55 ? ['head', 1] : sk(x, y, z, Math.min(1, Math.max(0, 0.5 + x * 5)), Math.min(1, v)); };
  // Strähnenbündel: Mitte voll, Ränder spitz auslaufend
  for (let i = 0; i < 7; i++) { const x = (i - 3) / 3, q = pick(i, 5), l = 1 - 0.3 * Math.abs(x) - q * 0.12, yy = (v: number) => lerp(y0, y1, v * l);
    s.horn([base, [x * 0.03, y0 + 0.02, c[2] - H * 0.66], [x * 0.062, yy(0.2), c[2] - H * (1.0 - 0.12 * Math.abs(x))], [x * 0.085 + 0.012 * q, yy(0.52), c[2] - H * (1.18 - 0.16 * Math.abs(x))], [x * 0.07 + 0.03 * (q - 0.5), yy(0.8), c[2] - H * 1.28], [x * 0.03, yy(1), c[2] - H * 1.2]], 0.04, i % 3 === 1 && p.c2 ? { ...p, c: p.c2 } : p, { skin: follow, seg: 5, steps: 11, flat: 0.8, taper: 3.2 }); }
  s.at(base, [-0.95, 0, 0], 1, () => s.loft([{ p: [0, -0.02, 0], r: 0.034 }, { p: [0, -0.012, 0], r: 0.047 }, { p: [0, 0.03, 0], r: 0.043 }, { p: [0, 0.036, 0], r: 0.03 }], tie, { skin: 'head', seg: 8, noOcc: true, crease: 25 }));
}
/** Sternkundigenstab: fester Meridianring, darin dreht sich am Knochen `orb` ein schräger Ring mit Stern und Planet. */
export function armillary(s: Sculpt, sk: string, t: number, orb: string, metalP: Paint): number {
  const gl = glow(TIER_GLOW[Math.max(2, t)]!, 0.9), o = { skin: sk, noOcc: true }, top = 0.7, r = 0.18 + t * 0.004, cy = top + r + 0.03, pale = metal('#d8bd92', '#a9855a', { metal: 0.6 });
  const hoop = (q: number, w: number, p: Paint, k: string) => { const pts: V3[] = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * 2 * PI; pts.push([Math.sin(a) * q, -Math.cos(a) * q, 0]); } s.tube(pts, w, p, { skin: k, noOcc: true, seg: 6, steps: 16, caps: false, line: false }); };
  s.tube([[0, -1.02, 0], [0, 0, 0], [0, top, 0]], (v) => 0.018 + 0.003 * Math.sin(v * PI), leather('#4e566b', '#77829a'), { ...o, seg: 6, steps: 6 }); s.tube([[0, -0.1, 0], [0, 0.1, 0]], 0.025, leather('#39445e'), { ...o, seg: 7, steps: 3 });
  for (const [y, q] of [[-0.98, 0.032], [0.13, 0.034], [top - 0.01, 0.044]] as const) s.loft([{ p: [0, y - 0.022, 0], r: 0.018 }, { p: [0, y, 0], r: q }, { p: [0, y + 0.022, 0], r: 0.018 }], metalP, { ...o, seg: 7, caps: true, crease: 20 });
  // nur zwei kräftige Ringe und ein großer Stern, ohne Tuscherand: im Spielbild sonst eine schwarze Scheibe
  s.at([0, cy, 0], [0, 0, 0], 1, () => { hoop(r, 0.03, metalP, sk); s.horn([[0, r, 0], [0.01, r + 0.07, 0], [0, r + 0.16, 0]], 0.036, metalP, { ...o, seg: 5, steps: 2 });
    s.at([0, 0, 0], [1.2, 0, 0.4], 1, () => { hoop(r * 0.8, 0.022, pale, orb); s.gem([r * 0.8, 0, 0], 0.046, 0.05, metalP, { skin: orb, noOcc: true, seg: 7, line: false }); });
    for (const a of [0, PI / 2]) s.gem([0, 0, 0], 0.07 - a * 0.008, 0.13 - a * 0.02, gl, { skin: orb, noOcc: true, seg: 6, rot: [0, 0, a], line: false }); });
  return cy;
}
const qa = new Quaternion(), va = new Vector3(), UP = new Vector3(0, 0, 1);
/** Ringe bzw. Flamme drehen sich und wippen entlang des Stabs. */
export function spinOrb(x: ExtraCtx, i: number, w: number) { const S = x.S; if (x.clip === 'death') S.s[i]! *= Math.max(0.001, 1 - x.u * 2.2); /* Licht verlischt */ S.q[i]!.multiply(qa.setFromAxisAngle(UP, x.t * w)); S.p[i]!.add(va.set(0, 0, 0.01 * Math.sin(x.t * 2.3)).applyQuaternion(S.q[B.wpnR]!)); }
