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

export interface TorsoShape { /** Breitenfaktor Schulter/Brust */ chest?: number; waist?: number; hip?: number; depth?: number; belly?: number; /** Rippen und Sehnen einziehen */ gaunt?: number; bust?: number }
export function torso(s: Sculpt, p: Paint, o: TorsoShape = {}) {
  const b = s.rig.body, h = b.hipH, sh = s.rig.at('armL')[1], c = (o.chest ?? 1) * (b.shW / 0.205), w = o.waist ?? 1, hp = (o.hip ?? 1) * (b.hipW / 0.105), d = o.depth ?? 1, belly = o.belly ?? 0, g = o.gaunt ?? 0, bu = o.bust ?? 0, y = (t: number) => h + (sh - h) * t;
  const rib = (k: number) => (a: number) => 1 - g * 0.1 * (0.5 + 0.5 * Math.cos(a * 2)) * k;
  const pec = (a: number) => 1 + (0.07 + bu * 0.16) * Math.max(0, Math.sin(a)) * Math.abs(Math.cos(a)) * 2 - 0.03 * Math.max(0, Math.sin(a)) * (1 - Math.abs(Math.cos(a)));
  s.loft([
    { p: [0, y(-0.24), 0], r: [0.1 * hp, 0.085 * d], n: 2.3 }, { p: [0, y(-0.1), -0.005], r: [0.152 * hp, 0.105 * d], back: 0.118 * d, n: 2.3 }, { p: [0, y(0.06), 0], r: [0.147 * hp, 0.1 * d + belly * 0.05], back: 0.106 * d },
    { p: [0, y(0.26), 0.006], r: [0.122 * w * (1 - g * 0.18), 0.09 * d + belly * 0.1], back: 0.084 * d * (1 - g * 0.15), f: rib(0.5) }, { p: [0, y(0.45), 0.004], r: [0.138 * c, 0.105 * d + belly * 0.06], back: 0.098 * d, f: rib(1) },
    { p: [0, y(0.66), 0.004], r: [0.168 * c, 0.122 * d], back: 0.115 * d, n: 2.2, f: pec }, { p: [0, y(0.84), -0.004], r: [0.182 * c, 0.115 * d], back: 0.114 * d, n: 2.4, f: pec }, { p: [0, y(0.97), -0.01], r: [0.176 * c, 0.088 * d], back: 0.096 * d, n: 2.4 },
    { p: [0, y(1.05), -0.014], r: [0.125 * c, 0.068 * d], n: 2.1 }, { p: [0, y(1.13), -0.012], r: [0.068, 0.058] }, { p: [0, y(1.2), -0.01], r: [0.052, 0.052] }], p, { skin: ['hips', 'spine', 'chest'], seg: 14, crease: 50, flat: true });
}
/** Arm von der Schulter bis zum Handgelenk (links; über s.both spiegeln). */
export function arm(s: Sculpt, p: Paint, o: { r?: number; sleeve?: number; from?: number; to?: number; muscle?: number } = {}) {
  const b = s.rig.body, U = b.armU, L = U + b.armL, r = o.r ?? 1, m = o.muscle ?? 1, sl = o.sleeve ?? 0, prof: [number, number][] = [[-0.2, 0.034], [-0.1, 0.058], [0.02, 0.067], [0.14, 0.066 * m], [0.32, 0.056 * m], [0.47, 0.045], [0.53, 0.046], [0.64, 0.052 * m], [0.8, 0.043], [1, 0.032]];
  armFrame(s, () => s.loft(prof.filter(([t]) => t >= (o.from ?? -1) && t <= (o.to ?? 1)).map(([t, q]): Ring => ({ p: t < 0 ? [t * 0.36, 0.028 + t * 0.09, 0] : [0, -t * L, 0], r: [q * r * (1 + sl * 0.3), q * r * (1 + sl * 0.45)] })), p, { skin: ['shL', 'armL', 'foreL'], seg: 9, crease: 55, caps: true }));
}
/** Bein von der Hüfte bis zum Knöchel (links). */
export function leg(s: Sculpt, p: Paint, o: { r?: number; muscle?: number; baggy?: number; to?: number } = {}) {
  const b = s.rig.body, L = b.legU + b.legL, r = o.r ?? 1, m = o.muscle ?? 1, bg = 1 + (o.baggy ?? 0), hip = s.rig.at('legL');
  const prof: [number, number, number][] = [[-0.07, 0.085, 0], [0.06, 0.094 * m * bg, 0], [0.22, 0.084 * m * bg, 0.006], [0.4, 0.066 * bg, 0.006], [0.5, 0.056 * bg, 0.008], [0.58, 0.058, 0], [0.7, 0.061 * m, -0.012], [0.86, 0.044, -0.006], [1, 0.037, 0]];
  s.loft(prof.filter(([t]) => t <= (o.to ?? 1)).map(([t, q, z]): Ring => ({ p: [hip[0] + (t < 0.1 ? 0.004 : 0), hip[1] - t * L, z], r: [q * r, q * r * 1.06] })), p, { skin: ['legL', 'shinL'], seg: 9, crease: 55, flat: true });
}
/** Faust um einen Griff (links). Finger liegen um die Achse +Z der Hand. */
export function fist(s: Sculpt, p: Paint, o: { size?: number; open?: number; claw?: Paint; clawLen?: number } = {}) {
  const k = o.size ?? 1, op = o.open ?? 0;
  handFrame(s, () => {
    s.loft([{ p: [0, 0.012 * k, 0], r: [0.024 * k, 0.03 * k] }, { p: [0.004, -0.022 * k, 0.004], r: [0.026 * k, 0.04 * k] }, { p: [0.008 * k, -0.06 * k, 0.006], r: [0.023 * k, 0.045 * k], n: 2.6 }, { p: [0.006 * k, -0.084 * k, 0.006], r: [0.018 * k, 0.042 * k], n: 2.6 }], p, { skin: 'handL', seg: 8, crease: 50, caps: true });
    for (let i = 0; i < 4; i++) { const z = (0.038 - i * 0.022) * k, l = (1 - Math.abs(i - 1.3) * 0.08) * k; const c: V3[] = op > 0.5 ? [[0.004 * k, -0.078 * k, z], [0.0, -0.11 * l, z * 1.15], [-0.016 * k, -0.138 * l, z * 1.25], [-0.034 * k, -0.158 * l, z * 1.3]] : [[0.008 * k, -0.078 * k, z], [-0.004 * k, -0.106 * l, z], [-0.034 * k, -0.1 * l, z], [-0.04 * k, -0.074 * l, z]]; s.tube(c, (t) => (0.0125 - t * 0.003) * k, p, { skin: 'handL', seg: 5, steps: 4 });
      if (o.claw) { const e = c[3]!, q = o.clawLen ?? 0.05; s.horn(op > 0.5 ? [e, [e[0] - q * 0.45, e[1] - q * 0.6, e[2]], [e[0] - q * 0.95, e[1] - q * 0.7, e[2]]] : [c[1]!, [c[1]![0] - q * 0.3, c[1]![1] - q * 0.7, z], [c[1]![0] - q, c[1]![1] - q, z]], 0.011 * k, o.claw, { skin: 'handL', seg: 4, steps: 3 }); } }
    s.tube([[-0.006 * k, -0.03 * k, 0.04 * k], [-0.02 * k, -0.056 * k, 0.056 * k], [-0.036 * k, -0.082 * k, (op > 0.5 ? 0.06 : 0.034) * k]], (t) => (0.014 - t * 0.003) * k, p, { skin: 'handL', seg: 5, steps: 3 });
  });
}
/** Stiefel mit Sohle und Schaft (links). */
export function boot(s: Sculpt, p: Paint, o: { sole?: Paint; shaft?: number; cuff?: Paint; size?: number; toe?: number; heel?: number } = {}) {
  const b = s.rig.body, a = s.rig.at('footL'), k = o.size ?? 1, f = b.foot, H = a[1], w = 0.047 * k, sk = (_x: number, _y: number, z: number): (string | number)[] => { const t = Math.min(1, Math.max(0, (z - f * 0.42) / (f * 0.4))); return ['footL', 1 - t, 'toeL', t]; };
  s.loft([{ p: [a[0], H * 0.5, -0.075 * k], r: [w * 0.55, H * 0.42], n: 2.6 }, { p: [a[0], H * 0.56, -0.05 * k], r: [w * 0.95, H * 0.56], n: 2.8 }, { p: [a[0], H * 0.62, 0.02], r: [w, H * 0.62], n: 2.6 }, { p: [a[0] + 0.002, H * 0.46, f * 0.45], r: [w * 1.12, H * 0.46], n: 2.8 }, { p: [a[0] + 0.004, H * 0.34, f * 0.8], r: [w * 1.12, H * 0.34], n: 2.7 }, { p: [a[0], H * (0.28 + (o.toe ?? 0) * 0.5), f * 1.12 + (o.toe ?? 0) * 0.05], r: [w * 0.62, H * 0.22], n: 2.4 }], p, { skin: sk, seg: 10, crease: 48, caps: true });
  if (o.sole) s.loft([{ p: [a[0], 0.012, -0.078 * k], r: [w * 0.8, 0.012], n: 5 }, { p: [a[0], 0.012, 0.0], r: [w * 1.08, 0.012], n: 5 }, { p: [a[0] + 0.002, 0.012, f * 0.5], r: [w * 1.22, 0.012], n: 5 }, { p: [a[0] + 0.004, 0.012, f * 0.86], r: [w * 1.16, 0.012], n: 5 }, { p: [a[0], 0.014, f * 1.14], r: [w * 0.62, 0.012], n: 5 }], o.sole, { skin: sk, seg: 8, caps: true });
  const sh = o.shaft ?? 0.5, top = H + b.legL * sh;
  s.loft([{ p: [a[0], H * 0.7, 0], r: [0.046 * k, 0.05 * k] }, { p: [a[0], H + 0.05, -0.002], r: [0.047 * k, 0.05 * k] }, { p: [a[0], H + (top - H) * 0.55, -0.008], r: [0.06 * k, 0.064 * k] }, { p: [a[0], top, -0.008], r: [0.07 * k, 0.074 * k] }, { p: [a[0], top + 0.004, -0.008], r: [0.058 * k, 0.062 * k] }], p, { skin: ['shinL', 'footL'], seg: 9, crease: 50, flat: true });
  if (o.cuff) s.loft([{ p: [a[0], top - 0.045, -0.008], r: [0.07 * k, 0.074 * k] }, { p: [a[0], top - 0.03, -0.008], r: [0.08 * k, 0.084 * k] }, { p: [a[0], top + 0.012, -0.008], r: [0.083 * k, 0.087 * k] }, { p: [a[0], top + 0.016, -0.008], r: [0.064 * k, 0.068 * k] }], o.cuff, { skin: 'shinL', seg: 9, crease: 40, flat: true });
}

export interface HeadOpt { eyes?: Paint; brow?: Paint; jaw?: number; cheek?: number; nose?: number; browRidge?: number; age?: number; neck?: Paint; gaunt?: number; lips?: string; long?: number; ears?: boolean; earPoint?: number }
/** Kopf als verformte Kugel mit Augenhöhlen, Nase, Wangen, Kinn. Ursprung ist der Kopfknochen (Schädelbasis). */
export function headShape(s: Sculpt, o: HeadOpt = {}) {
  const H = s.rig.body.head, c = s.rig.at('head'), jaw = o.jaw ?? 1, g = (x: number, y: number, cx: number, cy: number, w: number, h: number) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
  const cy = c[1] + H * 0.46, lg = o.long ?? 1;
  return (u: number, v: number): V3 => { // u: Azimut 0..1 ab hinten über +X, v: 0 unten .. 1 oben
    const a = u * 2 * PI - PI, e = (v - 0.5) * PI, ca = Math.cos(e), x = Math.sin(a) * ca, y = Math.sin(e), z = Math.cos(a) * ca, ax = Math.abs(x), f = Math.max(0, z);
    let rx = 0.36, rz = 0.44, ry = 0.54 * lg; const low = Math.max(0, -y); rx *= 1 - 0.2 * low * low * (1.6 - jaw * 0.6); const back = z < 0 ? 1.06 : 1; rz *= back * (1 - 0.18 * low * (z < 0 ? 1.6 : 0.3));
    let px = x * rx, py = y * ry, pz = z * rz + 0.02; if (y < -0.2 && z < 0.2) py = py * 0.86;
    const fx = ax, k = f > 0.15 ? 1 : 0;
    pz += k * (0.12 * (o.nose ?? 1) * g(fx, y, 0, -0.17, 0.11, 0.1) + 0.05 * (o.nose ?? 1) * g(fx, y, 0, 0, 0.085, 0.15) + 0.05 * (o.browRidge ?? 1) * g(fx, y, 0.26, 0.2, 0.26, 0.07) - 0.085 * g(fx, y, 0.32, 0.04, 0.15, 0.1) + 0.035 * (o.cheek ?? 1) * g(fx, y, 0.5, -0.16, 0.16, 0.13) - 0.05 * (o.gaunt ?? 0) * g(fx, y, 0.46, -0.42, 0.16, 0.16) + 0.03 * g(fx, y, 0, -0.44, 0.16, 0.05) + 0.028 * g(fx, y, 0, -0.55, 0.16, 0.05) - 0.03 * g(fx, y, 0, -0.495, 0.2, 0.025) + 0.06 * jaw * g(fx, y, 0, -0.78, 0.3, 0.16));
    px *= 1 + 0.06 * (o.cheek ?? 1) * g(y, 0, -0.12, 0, 0.16, 1) - 0.08 * (o.gaunt ?? 0) * g(y, 0, -0.45, 0, 0.2, 1);
    return [c[0] + px * H, cy + py * H, c[2] + pz * H];
  };
}
export function head(s: Sculpt, p: Paint, o: HeadOpt = {}) {
  const fn = headShape(s, o), H = s.rig.body.head, c = s.rig.at('head'), nu = s.seg(26, 12), nv = s.seg(20, 9), part = s.begin({ skin: 'head', crease: 70 }), id: number[][] = [], G = (x: number, y: number, cx: number, cy: number, w: number, h: number) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
  for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i <= nu; i++) { const q = i / nu, a0 = (q - 0.5) * 2, u = 0.5 + 0.5 * Math.sign(a0) * Math.abs(a0) ** 1.35, v = Math.min(0.995, Math.max(0.005, j / nv)), a = u * 2 * PI - PI, e = (v - 0.5) * PI, x = Math.abs(Math.sin(a) * Math.cos(e)), y = Math.sin(e), z = Math.cos(a) * Math.cos(e); // vorn dichter
      const sh = z > 0 ? 1 - 0.5 * G(x, y, 0.32, 0.05, 0.15, 0.1) - 0.22 * G(x, y, 0, -0.495, 0.2, 0.03) + 0.1 * G(x, y, 0, -0.1, 0.07, 0.2) - 0.12 * (o.age ?? 0) * G(x, y, 0.4, -0.4, 0.14, 0.2) : 1; row.push(s.vert(fn(u, v), p, 'head', u, 1 - v, sh)); } id.push(row); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(part);
  const ey = c[1] + H * (0.46 + 0.54 * 0.06), ez = c[2] + H * 0.375;
  s.both(() => { // Augapfel, Iris, Lid, Braue
    s.ball([H * 0.125, ey, ez - H * 0.022], [H * 0.066, H * 0.046, H * 0.05], { c: '#cfcabd', rough: 0.3, ao: false, noise: 0 }, { skin: 'head', seg: 7, rows: 5, noOcc: true });
    s.ball([H * 0.12, ey - H * 0.002, ez + H * 0.02], [H * 0.032, H * 0.036, H * 0.014], o.eyes ?? { c: '#141a26', rough: 0.2, ao: false }, { skin: 'head', seg: 7, rows: 3, noOcc: true });
    s.tube([[H * 0.055, ey + H * 0.026, ez + H * 0.022], [H * 0.125, ey + H * 0.05, ez + H * 0.03], [H * 0.2, ey + H * 0.024, ez - H * 0.025]], (t) => H * 0.013 * (1 - t * 0.3), { ...p, c: typeof p.c === 'string' ? p.c : p.c, ao: true }, { skin: 'head', seg: 4, steps: 4, noOcc: true });
    s.tube([[H * 0.045, ey + H * 0.09, ez + H * 0.062], [H * 0.12, ey + H * 0.115, ez + H * 0.05], [H * 0.21, ey + H * 0.085, ez - H * 0.02]], (t) => H * 0.02 * (1 - t * 0.55), o.brow ?? { c: '#2b2018' }, { skin: 'head', seg: 4, steps: 4, noOcc: true });
    if (o.ears !== false) s.loft([{ p: [H * 0.34, c[1] + H * 0.36, c[2] + H * 0.0], r: [H * 0.02, H * 0.035] }, { p: [H * 0.38, c[1] + H * 0.45, c[2] - H * 0.02], r: [H * 0.03, H * 0.06] }, { p: [H * (0.385 + (o.earPoint ?? 0) * 0.12), c[1] + H * (0.55 + (o.earPoint ?? 0) * 0.16), c[2] - H * (0.04 + (o.earPoint ?? 0) * 0.08)], r: [H * 0.014, H * 0.03] }], p, { skin: 'head', seg: 6, caps: true });
  });
  if (o.lips) s.tube([[-H * 0.07, c[1] + H * 0.19, c[2] + H * 0.4], [0, c[1] + H * 0.186, c[2] + H * 0.44], [H * 0.07, c[1] + H * 0.19, c[2] + H * 0.4]], H * 0.015, { c: o.lips, rough: 0.5 }, { skin: 'head', seg: 4, steps: 4 });
  neck(s, o.neck ?? p);
}
export function neck(s: Sculpt, p: Paint, r = 1) { const n = s.rig.at('neck'), h = s.rig.at('head'); s.loft([{ p: [0, n[1] - 0.05, n[2] - 0.008], r: 0.06 * r }, { p: [0, (n[1] + h[1]) / 2, (n[2] + h[2]) / 2 - 0.006], r: 0.05 * r }, { p: [0, h[1] + 0.035, h[2] - 0.004], r: 0.056 * r }], p, { skin: ['neck', 'head', 'chest'], seg: 9, flat: true }); }

/** Haarsträhnen: jede läuft vom Ansatz über Stützpunkte aus. */
export function strands(s: Sculpt, p: Paint, list: { pts: V3[]; r: number; flat?: number }[], sk: import('../core/sculpt').Skin = 'head') { for (const l of list) s.horn(l.pts, l.r, p, { skin: sk, seg: 5, steps: l.pts.length + 2, flat: l.flat ?? 0.45, taper: 1.6 }); }
/** Haarkappe über dem Schädel; `front` hebt den Haaransatz. */
export function hairCap(s: Sculpt, p: Paint, o: { r?: number; front?: number; back?: number; part?: number } = {}) {
  const H = s.rig.body.head, c = s.rig.at('head'), r = o.r ?? 1.08, cy = c[1] + H * 0.46, part = s.begin({ skin: 'head', crease: 34 }), nu = s.seg(20, 10), nv = s.seg(7, 4), id: number[][] = [];
  for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i < nu; i++) { const a = (i / nu) * 2 * PI, f = 0.5 + 0.5 * Math.cos(a), lowE = -0.5 * (o.back ?? 1) + (1.12 + (o.front ?? 0)) * f ** 2.2 + 0.1 * Math.sin(a * 5) * (1 - f), e = PI / 2 + (lowE - PI / 2) * (j / nv), q = r + 0.05 * (i % 2) * (j / nv) + (j === nv ? -0.05 : 0); row.push(s.vert([c[0] + Math.sin(a) * Math.cos(e) * 0.37 * H * q, cy + Math.sin(e) * 0.55 * H * q, c[2] + (Math.cos(a) * Math.cos(e) * 0.45 + 0.01) * H * q], p, 'head', i / nu, j / nv, i % 2 ? 1.12 : 0.88)); } id.push(row); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = (i + 1) % nu; s.quad(id[j]![i]!, id[j + 1]![i]!, id[j + 1]![k]!, id[j]![k]!); } s.end(part);
}
export { curve };
