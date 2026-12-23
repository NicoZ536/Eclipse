/** Anatomische Grundkörper: Rumpf, Arme, Beine, Hände, Stiefel, Kopf, Haare. Maße folgen dem Skelett. */
import { ARM_OUT, type V3 } from '../core/rig';
import { curve, type Paint, type Ring, type Sculpt } from '../core/sculpt';

const PI = Math.PI;
/** Abkürzung für Leucht- und Stoffwerte */
export const cloth = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => ({ c, ...(c2 ? { c2 } : {}), rough: 0.92, noise: 0.18, ...o });
export const metal = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => ({ c, ...(c2 ? { c2 } : {}), metal: 0.9, rough: 0.42, noise: 0.14, ...o });
export const leather = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => ({ c, ...(c2 ? { c2 } : {}), rough: 0.7, noise: 0.22, ...o });
export const skin = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => ({ c, ...(c2 ? { c2 } : {}), rough: 0.68, noise: 0.08, stipple: true, ...o });
/** Stein, Fels, Kruste: punktierte Schatten */
export const stone = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => ({ c, ...(c2 ? { c2 } : {}), noise: 0.25, stipple: true, ...o });
export const bone = (c = '#cfc3a4', c2 = '#8d7c5c', o: Partial<Paint> = {}): Paint => ({ c, c2, rough: 0.75, noise: 0.2, ...o });
export const glow = (c: string, g = 0.8, c2?: string): Paint => ({ c, ...(c2 ? { c2 } : {}), glow: g, rough: 0.5, noise: 0.04, ao: false });
export const tinted = (c = '#8a8a96', c2 = '#4a4a55', k = 1, o: Partial<Paint> = {}): Paint => ({ c, c2, tint: k, rough: 0.9, noise: 0.16, ...o });

/** Ellipsoidstück: az ab +Z Richtung +X, el über dem Äquator (Radiant). */
export const shell = (c: V3, r: V3, az0: number, az1: number, el0: number, el1: number) => (u: number, v: number): V3 => { const a = az0 + (az1 - az0) * u, e = el0 + (el1 - el0) * v; return [c[0] + r[0] * Math.cos(e) * Math.sin(a), c[1] + r[1] * Math.sin(e), c[2] + r[2] * Math.cos(e) * Math.cos(a)]; };
/** Mantelstück um eine senkrechte Achse: Radius je v, az ab +Z Richtung +X. */
export const mantle = (y0: number, y1: number, r: (v: number, a: number) => number | [number, number], az0: number, az1: number, c: [number, number] = [0, 0]) => (u: number, v: number): V3 => { const a = az0 + (az1 - az0) * u, q = r(v, a), [rx, rz] = typeof q === 'number' ? [q, q] : q; return [c[0] + rx * Math.sin(a), y0 + (y1 - y0) * v, c[1] + rz * Math.cos(a)]; };

/** Rahmen des linken Oberarms: Ursprung Schulter, -Y zeigt den Arm hinab. */
export const armFrame = (s: Sculpt, fn: () => void) => s.at(s.rig.at('armL'), [0, 0, ARM_OUT], 1, fn);
export const foreFrame = (s: Sculpt, fn: () => void) => s.at(s.rig.at('foreL'), [0, 0, ARM_OUT], 1, fn);
export const handFrame = (s: Sculpt, fn: () => void) => s.at(s.rig.at('handL'), [0, 0, ARM_OUT], 1, fn);

export interface TorsoShape { /** Breitenfaktor Schulter/Brust */ chest?: number; waist?: number; hip?: number; depth?: number; belly?: number; /** Rippen und Sehnen einziehen */ gaunt?: number; bust?: number; /** Muskelzeichnung 0..2 (Brust, Sägemuskel, Latissimus, Rückenrinne) */ muscle?: number }
/** Glockenkurve */
const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
/** Rumpf: Becken, Taille, Rippenbogen, Brust- und Rückenmuskeln, Schlüsselbein und Trapez bis zum Hals. */
export function torso(s: Sculpt, p: Paint, o: TorsoShape = {}) {
  const b = s.rig.body, h = b.hipH, sh = s.rig.at('armL')[1], c = (o.chest ?? 1) * (b.shW / 0.205), w = o.waist ?? 1, hp = (o.hip ?? 1) * (b.hipW / 0.105), d = o.depth ?? 1, belly = o.belly ?? 0, g = o.gaunt ?? 0, bu = o.bust ?? 0, m = o.muscle ?? 1, y = (t: number) => h + (sh - h) * t;
  // φ: 0 = vorn, π/2 = Seite, π = hinten; beide Körperhälften gleich
  const form = (f: (q: number) => number) => (a: number) => f(Math.atan2(Math.abs(Math.cos(a)), Math.sin(a)));
  const rib = (k: number) => form((q) => 1 - g * 0.1 * k * (0.5 + 0.5 * Math.cos(q * 4)) - 0.03 * m * bump(q, 0, 0.2) * (1 - belly) - 0.05 * m * bump(q, PI, 0.3)), back = (q: number) => 0.055 * m * bump(q, 2.25, 0.5) - 0.06 * m * bump(q, PI, 0.28);
  const pec = (k: number) => form((q) => 1 + (0.075 * m * k + bu * 0.17) * bump(q, 0.62, 0.42) - (0.03 * m + bu * 0.05) * bump(q, 0, 0.17) + back(q)), seat = form((q) => 1 + 0.05 * bump(q, 2.45, 0.45) - 0.05 * bump(q, PI, 0.25));
  s.loft([
    { p: [0, y(-0.24), 0], r: [0.098 * hp, 0.084 * d], n: 2.3 }, { p: [0, y(-0.1), -0.005], r: [0.152 * hp, 0.103 * d], back: 0.122 * d, n: 2.3, f: seat }, { p: [0, y(0.06), 0], r: [0.146 * hp, 0.1 * d + belly * 0.05], back: 0.106 * d, f: seat },
    { p: [0, y(0.25), 0.006], r: [0.12 * w * (1 - g * 0.18), 0.088 * d + belly * 0.1], back: 0.082 * d * (1 - g * 0.15), f: rib(0.5) }, { p: [0, y(0.44), 0.004], r: [0.137 * c, 0.102 * d + belly * 0.06], back: 0.096 * d, f: rib(1) },
    { p: [0, y(0.58), 0.004], r: [0.16 * c, 0.114 * d], back: 0.11 * d, n: 2.15, f: pec(0.5) }, { p: [0, y(0.7), 0.005], r: [0.173 * c, 0.124 * d], back: 0.117 * d, n: 2.2, f: pec(1.1) }, { p: [0, y(0.86), -0.004], r: [0.182 * c, 0.113 * d], back: 0.114 * d, n: 2.4, f: pec(0.7) },
    { p: [0, y(0.97), -0.01], r: [0.174 * c, 0.09 * d], back: 0.097 * d, n: 2.35, f: form((q) => 1 + 0.05 * m * bump(q, 0.75, 0.35) - 0.05 * m * bump(q, 0, 0.3)) }, { p: [0, y(1.05), -0.014], r: [0.128 * c, 0.068 * d], back: 0.075 * d, n: 2.1 }, { p: [0, y(1.12), -0.013], r: [0.074 + 0.006 * m, 0.058] }, { p: [0, y(1.2), -0.01], r: [0.052, 0.052] }], p, { skin: ['hips', 'spine', 'chest'], seg: 14, crease: 55, flat: true });
}
/** Arm von der Schulter bis zum Handgelenk (links; über s.both spiegeln): Deltamuskel, Bizeps vorn, Trizeps hinten, Ellbogen, Unterarmbauch, flaches Handgelenk. */
export function arm(s: Sculpt, p: Paint, o: { r?: number; sleeve?: number; from?: number; to?: number; muscle?: number } = {}) {
  const b = s.rig.body, L = b.armU + b.armL, r = o.r ?? 1, m = o.muscle ?? 1, sl = o.sleeve ?? 0;
  // Lauf, Halbmesser außen/innen, vorn/hinten, Versatz nach außen, nach vorn
  const prof: [number, number, number, number, number][] = [[-0.2, 0.034, 0.034, 0, 0], [-0.1, 0.058, 0.06, 0, 0], [0.03, 0.069, 0.07, 0.003, 0], [0.13, 0.066 * m, 0.069, 0.004 * m, 0], [0.3, 0.053, 0.06 * m, 0, 0.003 * m], [0.42, 0.045, 0.05, 0, 0], [0.505, 0.044, 0.046, 0, -0.003], [0.59, 0.052 * m, 0.049, 0.004 * m, 0.001], [0.7, 0.049 * m, 0.047, 0.003 * m, 0.001], [0.86, 0.036, 0.04, 0, 0], [1, 0.028, 0.034, 0, 0]];
  armFrame(s, () => s.loft(prof.filter(([t]) => t >= (o.from ?? -1) && t <= (o.to ?? 1)).map(([t, x, z, dx, dz]): Ring => ({ p: t < 0 ? [t * 0.36, 0.028 + t * 0.09, 0] : [dx, -t * L, dz], r: [x * r * (1 + sl * 0.3), z * r * (1 + sl * 0.45)] })), p, { skin: ['shL', 'armL', 'foreL'], seg: 9, crease: 58, caps: true }));
}
/** Bein von der Hüfte bis zum Knöchel (links): Oberschenkel vorn gewölbt, Kniescheibe, Wade hinten, schmaler Knöchel. */
export function leg(s: Sculpt, p: Paint, o: { r?: number; muscle?: number; baggy?: number; to?: number; from?: number } = {}) { // from: unter Roben tiefer ansetzen, sonst steht die Hüfte über den Bund
  const b = s.rig.body, L = b.legU + b.legL, r = o.r ?? 1, m = o.muscle ?? 1, bg = 1 + (o.baggy ?? 0), hip = s.rig.at('legL');
  const prof: [number, number, number, number][] = [[-0.07, 0.085, 0.09, 0], [0.06, 0.094 * m * bg, 0.1 * m * bg, 0], [0.22, 0.082 * m * bg, 0.09 * m * bg, 0.009], [0.38, 0.064 * bg, 0.072 * bg, 0.01], [0.47, 0.055 * bg, 0.061 * bg, 0.01], [0.53, 0.053, 0.06, 0.006], [0.6, 0.056, 0.062, -0.008], [0.71, 0.058 * m, 0.067 * m, -0.017], [0.85, 0.043, 0.049, -0.008], [1, 0.035, 0.042, 0]];
  s.loft(prof.filter(([t]) => t <= (o.to ?? 1) && t >= (o.from ?? -1)).map(([t, x, q, z]): Ring => ({ p: [hip[0] + (t < 0.1 ? 0.004 : t > 0.55 && t < 0.8 ? 0.003 : 0), hip[1] - t * L, z], r: [x * r, q * r] })), p, { skin: ['legL', 'shinL'], seg: 9, crease: 58, flat: true });
}
/** Hand (links), standardmäßig um einen Griff geschlossen: Handrücken mit Knöcheln, vier gegliederte Finger um die Achse +Z, Daumen mit Ballen darüber. `open` streckt die Finger. */
export function fist(s: Sculpt, p: Paint, o: { size?: number; open?: number; claw?: Paint; clawLen?: number } = {}) {
  const k = o.size ?? 1, op = o.open ?? 0, near = s.close, sk = 'handL', q = (x: number, y: number, z: number): V3 => [x * k, y * k, z * k];
  handFrame(s, () => {
    s.loft([{ p: q(0, 0.014, 0), r: [0.023 * k, 0.031 * k] }, { p: q(0.004, -0.012, 0.001), r: [0.024 * k, 0.035 * k], n: 2.3 }, { p: q(0.008, -0.045, 0.005), r: [0.023 * k, 0.044 * k], n: 2.7 }, { p: q(0.01, -0.073, 0.006), r: [0.021 * k, 0.046 * k], n: 2.8 }, { p: q(0.006, -0.088, 0.006), r: [0.015 * k, 0.042 * k], n: 2.8 }], p, { skin: sk, seg: 9, crease: 52, caps: true });
    for (let i = 0; i < 4; i++) {
      const z = 0.039 - i * 0.0225, l = 1 - Math.abs(i - 1.3) * 0.08, c: V3[] = op > 0.5 ? [q(0.006, -0.078, z), q(0.002, -0.112 * l, z * 1.15), q(-0.014, -0.14 * l, z * 1.25), q(-0.032, -0.16 * l, z * 1.3)] : [q(0.011, -0.074, z), q(0.0, -0.108 * l, z), q(-0.034, -0.104 * l, z), q(-0.042, -0.074 * l, z), q(-0.03, -0.062 * l, z)];
      s.tube(c, (t) => (0.0128 - t * 0.003 + (near ? 0.0016 * Math.cos(t * 3 * 2 * PI) : 0)) * k * (i === 3 ? 0.88 : 1), p, { skin: sk, seg: near ? 6 : 5, steps: near ? 8 : 4 });
      if (o.claw) { const e = c[op > 0.5 ? 3 : 1]!, n = o.clawLen ?? 0.05; s.horn(op > 0.5 ? [e, [e[0] - n * 0.45, e[1] - n * 0.6, e[2]], [e[0] - n * 0.95, e[1] - n * 0.7, e[2]]] : [e, [e[0] - n * 0.3, e[1] - n * 0.7, e[2]], [e[0] - n, e[1] - n, e[2]]], 0.011 * k, o.claw, { skin: sk, seg: 4, steps: 3 }); }
    }
    s.tube([q(0, -0.012, 0.028), q(-0.012, -0.036, 0.046), q(-0.028, -0.062, op > 0.5 ? 0.06 : 0.05), q(-0.044, -0.084, op > 0.5 ? 0.064 : 0.03)], (t) => (0.0165 - t * 0.0055) * k, p, { skin: sk, seg: near ? 6 : 5, steps: near ? 6 : 4 });
  });
}
/** Stiefel mit Sohle und Schaft (links). */
export function boot(s: Sculpt, p: Paint, o: { sole?: Paint; shaft?: number; cuff?: Paint; size?: number; toe?: number; heel?: number } = {}) {
  const b = s.rig.body, a = s.rig.at('footL'), k = o.size ?? 1, f = b.foot, H = a[1], w = 0.047 * k, sk = (_x: number, _y: number, z: number): (string | number)[] => { const t = Math.min(1, Math.max(0, (z - f * 0.42) / (f * 0.4))); return ['footL', 1 - t, 'toeL', t]; };
  // Ferse, Knöchel, Spann, Ballen, Spitze; der Ballen liegt außen breiter
  s.loft([{ p: [a[0], H * 0.44, -0.08 * k], r: [w * 0.5, H * 0.36], n: 2.5 }, { p: [a[0], H * 0.54, -0.058 * k], r: [w * 0.88, H * 0.54], n: 2.7 }, { p: [a[0], H * 0.64, 0.004], r: [w * 0.92, H * 0.64], n: 2.4 }, { p: [a[0] + 0.001, H * 0.55, f * 0.3], r: [w * 0.98, H * 0.55], n: 2.5 }, { p: [a[0] + 0.004, H * 0.4, f * 0.62], r: [w * 1.16, H * 0.4], n: 2.7 }, { p: [a[0] + 0.005, H * 0.33, f * 0.88], r: [w * 1.08, H * 0.33], n: 2.7 }, { p: [a[0], H * (0.27 + (o.toe ?? 0) * 0.5), f * 1.13 + (o.toe ?? 0) * 0.05], r: [w * 0.6, H * 0.21], n: 2.4 }], p, { skin: sk, seg: 10, crease: 52, caps: true });
  if (o.sole) s.loft([{ p: [a[0], 0.012, -0.078 * k], r: [w * 0.8, 0.012], n: 5 }, { p: [a[0], 0.012, 0.0], r: [w * 1.08, 0.012], n: 5 }, { p: [a[0] + 0.002, 0.012, f * 0.5], r: [w * 1.22, 0.012], n: 5 }, { p: [a[0] + 0.004, 0.012, f * 0.86], r: [w * 1.16, 0.012], n: 5 }, { p: [a[0], 0.014, f * 1.14], r: [w * 0.62, 0.012], n: 5 }], o.sole, { skin: sk, seg: 8, caps: true });
  const sh = o.shaft ?? 0.5, top = H + b.legL * sh;
  s.loft([{ p: [a[0], H * 0.7, 0], r: [0.046 * k, 0.05 * k] }, { p: [a[0], H + 0.05, -0.002], r: [0.047 * k, 0.05 * k] }, { p: [a[0], H + (top - H) * 0.55, -0.008], r: [0.06 * k, 0.064 * k] }, { p: [a[0], top, -0.008], r: [0.07 * k, 0.074 * k] }, { p: [a[0], top + 0.004, -0.008], r: [0.058 * k, 0.062 * k] }], p, { skin: ['shinL', 'footL'], seg: 9, crease: 50, flat: true });
  if (o.cuff) s.loft([{ p: [a[0], top - 0.045, -0.008], r: [0.07 * k, 0.074 * k] }, { p: [a[0], top - 0.03, -0.008], r: [0.08 * k, 0.084 * k] }, { p: [a[0], top + 0.012, -0.008], r: [0.083 * k, 0.087 * k] }, { p: [a[0], top + 0.016, -0.008], r: [0.064 * k, 0.068 * k] }], o.cuff, { skin: 'shinL', seg: 9, crease: 40, flat: true });
}

/** Hals mit seitlichen Kopfwendern, unten breiter in die Schultern */
export function neck(s: Sculpt, p: Paint, r = 1) { const n = s.rig.at('neck'), h = s.rig.at('head'), f = (a: number) => 1 + 0.06 * Math.abs(Math.cos(a)) - 0.05 * Math.max(0, Math.sin(a)) ** 4; s.loft([{ p: [0, n[1] - 0.055, n[2] - 0.01], r: [0.074 * r, 0.062 * r] }, { p: [0, n[1] + 0.012, n[2] - 0.008], r: 0.055 * r, f }, { p: [0, (n[1] + h[1]) / 2 + 0.01, (n[2] + h[2]) / 2 - 0.006], r: 0.05 * r, f }, { p: [0, h[1] + 0.035, h[2] - 0.004], r: 0.056 * r }], p, { skin: ['neck', 'head', 'chest'], seg: 9, flat: true }); }

/** Haarsträhnen: Jede entspringt schmal, füllt sich und läuft spitz aus; der Querschnitt ist linsenförmig, die Linien laufen mit dem Haar. */
export function strands(s: Sculpt, p: Paint, list: { pts: V3[]; r: number; flat?: number }[], sk: import('../core/sculpt').Skin = 'head') { for (const l of list) lock(s, p, l.pts, l.r, { skin: sk, flat: l.flat ?? 0.5 }); }
/** Einzelne Strähne entlang einer Kurve */
export function lock(s: Sculpt, p: Paint, pts: V3[], r: number, o: { skin?: import('../core/sculpt').Skin; steps?: number; flat?: number; /** Anteil der Dicke am Ansatz */ root?: number } = {}) {
  const n = s.seg(o.steps ?? pts.length + 3, 3), root = o.root ?? 0.45, rings: Ring[] = []; for (let i = 0; i <= n; i++) { const t = i / n, q = r * (Math.min(1, root + t * 3.2) * (1 - t ** 2.4) + 0.03); rings.push({ p: curve(pts, t), r: [q, q * (o.flat ?? 0.6)], v: t }); }
  s.loft(rings, p, { skin: o.skin ?? 'head', seg: 6, crease: 60, noOcc: true, hatch: 0.05 });
}
/** Haarkappe über dem Schädel; `front` hebt den Haaransatz. */
export function hairCap(s: Sculpt, p: Paint, o: { r?: number; front?: number; back?: number; part?: number } = {}) {
  const H = s.rig.body.head, c = s.rig.at('head'), r = o.r ?? 1.08, cy = c[1] + H * 0.46, part = s.begin({ skin: 'head', crease: 34 }), nu = s.seg(20, 10), nv = s.seg(7, 4), id: number[][] = [];
  for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i < nu; i++) { const a = (i / nu) * 2 * PI, f = 0.5 + 0.5 * Math.cos(a), lowE = -0.5 * (o.back ?? 1) + (1.12 + (o.front ?? 0)) * f ** 2.2 + 0.1 * Math.sin(a * 5) * (1 - f), e = PI / 2 + (lowE - PI / 2) * (j / nv), q = r + 0.05 * (i % 2) * (j / nv) + (j === nv ? -0.05 : 0); row.push(s.vert([c[0] + Math.sin(a) * Math.cos(e) * 0.37 * H * q, cy + Math.sin(e) * 0.55 * H * q, c[2] + (Math.cos(a) * Math.cos(e) * 0.45 + 0.01) * H * q], p, 'head', i / nu, j / nv, i % 2 ? 1.12 : 0.88)); } id.push(row); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = (i + 1) % nu; s.quad(id[j]![i]!, id[j + 1]![i]!, id[j + 1]![k]!, id[j]![k]!); } s.end(part);
}
export { curve };
export { head, headShape, type HeadOpt } from './face';
