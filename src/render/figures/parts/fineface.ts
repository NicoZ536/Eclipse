/**
 * Feines Gesicht mit Mimik für Figuren, die im Film und im Gespräch ganz nah zu sehen sind.
 * Der Kopf ist eine Höhenfläche `front(x, y)` in Kopfmaßen (1 = Kopfhöhe, Ursprung Schädelbasis); Augen, Lider, Brauen, Lippen und Zähne sind dünne Auflagen darauf.
 * Lid, Blick, Brauen, Mundwinkel und Kiefer hängen an eigenen Knochen und werden nur verschoben: `faceBones` vor dem Zeichnen, `setMien` je Bild.
 */
import type { Rig, V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { blend, INK } from './face';

const PI = Math.PI, clamp = (x: number) => Math.min(1, Math.max(0, x)), soft = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); }, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const G = (x: number, y: number, cx: number, cy: number, w: number, h: number) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);

export interface FineFace {
  /** Hautton, Schattenton, Wangenton */ tone: string; deep: string; warm: string; /** Regenbogenhaut innen, Rand */ iris: string; rim: string; brow: string; lips: string; lipLow: string;
  /** 0 = erwachsen, 1 = Kind von sieben Jahren: große Augen, kleine Nase, runde Wangen, kurzes Kinn */ child?: number; /** Eigenhelle der Haut */ own?: number; lit?: number;
}
/** Breite, Vorder- und Rückkante des Schädels je Höhe */
const PROFILE: [y: number, w: number, zf: number, zb: number][] = [
  [-0.06, 0.03, 0.35, 0.27], [-0.049, 0.086, 0.39, 0.17], [-0.025, 0.132, 0.412, 0.05], [0.012, 0.178, 0.424, -0.06], [0.066, 0.228, 0.428, -0.15], [0.125, 0.27, 0.43, -0.23], [0.2, 0.311, 0.432, -0.32], [0.3, 0.343, 0.434, -0.4], [0.42, 0.357, 0.436, -0.455], [0.53, 0.36, 0.44, -0.48],
  [0.64, 0.354, 0.436, -0.48], [0.75, 0.332, 0.408, -0.455], [0.84, 0.288, 0.355, -0.4], [0.92, 0.21, 0.262, -0.3], [0.97, 0.125, 0.155, -0.19], [1, 0.004, 0.01, -0.03]];
/** Schädelfläche in Kopfmaßen, gemeinsam für Gesicht und Haar */
export function skull(child = 0) {
  const at = (y: number): [number, number, number] => { let i = 0; while (i < PROFILE.length - 2 && y > PROFILE[i + 1]![0]) i++; const a = PROFILE[Math.max(0, i - 1)]!, b = PROFILE[i]!, c = PROFILE[i + 1]!, d = PROFILE[Math.min(PROFILE.length - 1, i + 2)]!, k = clamp((y - b[0]) / (c[0] - b[0])); return [1, 2, 3].map((j) => { const m0 = ((c[j]! - a[j]!) / (c[0] - a[0] || 1)) * (c[0] - b[0]), m1 = ((d[j]! - b[j]!) / (d[0] - b[0] || 1)) * (c[0] - b[0]), k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * b[j]! + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * c[j]! + (k3 - k2) * m1; }) as [number, number, number]; };
  const wide = (y: number) => Math.max(0.002, at(y)[0] * (1 + child * (0.07 * G(y, 0, 0.24, 0, 0.17, 1) + 0.03)));
  const front = (x: number, y: number): number => {
    const [, zf, zb] = at(y), W = wide(y), a = Math.min(1, Math.abs(x) / W), zc = (zf + zb) / 2, d = (zf - zb) / 2, n = 2.2, f = 1 - a ** 4, X = Math.abs(x), nose = 1 - 0.4 * child;
    let z = zc + d * (1 - a ** n) ** (1 / n);
    const ny = y > 0.33 ? soft((0.585 - y) / 0.255) ** 1.25 : 1 - soft((0.33 - y) / 0.062), nw = lerp(0.036, 0.056, soft((0.46 - y) / 0.12));
    z += f * (0.014 * G(X, y, 0.15, 0.6, 0.13, 0.045) - 0.05 * G(X, y, 0.152, 0.49, 0.085, 0.062) - 0.012 * G(X, y, 0.3, 0.56, 0.07, 0.1) + nose * (0.112 * ny * Math.exp(-((x / nw) ** 2)) + 0.042 * G(X, y, 0.063, 0.3, 0.028, 0.03))
      + (0.03 + 0.012 * child) * G(X, y, 0.205, 0.315, 0.1, 0.095) - 0.014 * G(X, y, 0.13, 0.225, 0.03, 0.05) + 0.02 * G(X, y, 0, 0.19, 0.12, 0.07) + 0.012 * G(X, y, 0, 0.205, 0.08, 0.02) + 0.014 * G(X, y, 0, 0.158, 0.075, 0.022) - 0.02 * G(X, y, 0, 0.11, 0.1, 0.022) + (0.032 - 0.01 * child) * G(X, y, 0, 0.034, 0.1, 0.05));
    return z;
  };
  /** Punkt auf dem Schädel: Azimut ab vorn Richtung +X, Höhe, Abstand nach außen */
  const around = (az: number, y: number, g = 0): V3 => { const [, zf, zb] = at(Math.min(1, y)), W = wide(Math.min(1, y)), zc = (zf + zb) / 2, d = (zf - zb) / 2; return [Math.sin(az) * (W + g), y + g * soft((y - 0.72) / 0.28), zc + Math.cos(az) * (d + g)]; };
  return { at, wide, front, around };
}

const BONES = ['x_lid', 'x_gaze', 'x_squint', 'x_mouthL', 'x_mouthR', 'x_jaw', 'x_browL', 'x_browR'] as const;
/** Mimikknochen anlegen; alle sitzen im Kopf und werden nur verschoben */
export function faceBones(rig: Rig) { const c = rig.at('head'), H = rig.body.head; for (const b of BONES) rig.bone(b, 'head', [c[0] + (b.endsWith('L') ? 0.12 : b.endsWith('R') ? -0.12 : 0) * H, c[1] + (b.startsWith('x_mouth') || b === 'x_jaw' ? 0.18 : 0.5) * H, c[2] + 0.4 * H]); }

/** Lidspalte: Höhe der oberen und unteren Kante über der Achse, t = 0 innen … 1 außen */
const lidUp = (t: number, c: number) => (0.056 + 0.01 * c) * Math.sin(PI * clamp(t) ** 0.88) ** 0.66, lidLow = (t: number, c: number) => (0.034 + 0.008 * c) * Math.sin(PI * clamp(t) ** 1.12) ** 0.78;
const EYE = { x0: 0.072, x1: 0.234, y: 0.488, tilt: 0.01 }, OPEN = 0.092, MOUTH = 0.183;

/** Kopf mit Augen, Brauen, Nase und Mund. Hals und Haar kommen getrennt dazu. */
export function fineFace(s: Sculpt, o: FineFace) {
  const c = s.rig.at('head'), H = s.rig.body.head, ch = o.child ?? 0, own = o.own ?? 0.42, lit = o.lit ?? 1.3, { front, wide, around } = skull(ch), tones = new Map<string, Paint>();
  const P = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H], skin = (col: string): Paint => { let p = tones.get(col); if (!p) tones.set(col, (p = { c: col, raw: true, noise: 0.03, stipple: true, ao: false, glow: own })); return p; }, flat = (col: string, g = 0.3): Paint => ({ c: col, raw: true, noise: 0, ao: false, glow: g });
  /** Gewichte der Mundpartie; `low` = Unterlippe und Kinn */
  const mimic = (x: number, y: number, low: boolean, lip = 0): (string | number)[] => {
    const X = Math.abs(x), side = x < 0 ? 'x_mouthR' : 'x_mouthL', k = Math.min(1, (0.95 * G(X, y, 0.118, 0.19, 0.05, 0.06) + 0.42 * G(X, y, 0.2, 0.3, 0.1, 0.08)) * soft(X / 0.05)), j = low ? soft((MOUTH + 0.004 - y) / 0.012) * Math.exp(-((X / 0.235) ** 4)) * (1 - k) : 0, u = lip * (1 - k) * 0.5, out: (string | number)[] = [];
    if (k > 0.01) out.push(side, k); if (j > 0.01) out.push('x_jaw', j); if (u > 0.01) out.push('x_mouthL', u, 'x_mouthR', u); const w = k + j + u * 2; if (w < 0.995) out.push('head', 1 - w); return out;
  };
  /** Auflage auf dem Gesicht: (u, v) → [x, y, Abstand, Tiefe statt Höhenfläche?] */
  type Bind = (u: number, v: number, x: number, y: number) => (string | number)[];
  const patch = (nu: number, nv: number, fn: (u: number, v: number) => [number, number, number, number?], paint: Paint | ((u: number, v: number) => Paint), bind: Bind | string, shade: (u: number, v: number) => number = () => 1) => s.later(() => {
    const here: (string | number)[][] = [], sk: Skin = typeof bind === 'string' ? bind : (_x, _y, _z, u, v) => here[Math.round(v * nv) * (nu + 1) + Math.round(u * nu)]!, part = s.begin({ skin: sk, crease: 80, noOcc: true, line: false }), id: number[] = [], q: [number, number][] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, [x, y, up, z] = fn(u, v); q.push([x, y]); if (typeof bind !== 'string') here.push(bind(u, v, x, y)); id.push(s.vert(P(x, y, (z ?? front(x, y)) + up), typeof paint === 'function' ? paint(u, v) : paint, sk, u, v, shade(u, v))); }
    let area = 0; const N = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = q[j * N + i]!, b = q[j * N + i + 1]!, d = q[(j + 1) * N + i]!; area += (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j * N + i]!, b = id[j * N + i + 1]!, e = id[(j + 1) * N + i + 1]!, d = id[(j + 1) * N + i]!; if (area > 0) s.quad(a, b, e, d); else s.quad(a, d, e, b); } s.end(part);
  });

  // Schädel und Gesichtsfläche
  s.later(() => {
    const near = s.close, F = [0, 0.055, 0.11, 0.17, 0.235, 0.31, 0.4, 0.5, 0.61, 0.72, 0.83, 0.92, 0.975].filter((_, i) => near || i % 2 === 0), back = near ? [PI / 2, 1.85, 2.2, 2.65, PI] : [PI / 2, 2.1, PI], half: [number, boolean][] = [...F.map((f): [number, boolean] => [f, false]), ...back.map((a): [number, boolean] => [a, true])], cols: [number, boolean, number][] = [...half.slice(1).reverse().map(([a, b]): [number, boolean, number] => [a, b, -1]), ...half.map(([a, b]): [number, boolean, number] => [a, b, 1])];
    const Y = [-0.06, -0.049, -0.025, 0.002, 0.03, 0.06, 0.09, 0.115, 0.14, 0.162, 0.18, 0.187, 0.21, 0.235, 0.258, 0.275, 0.292, 0.31, 0.33, 0.36, 0.4, 0.44, 0.475, 0.51, 0.545, 0.585, 0.63, 0.69, 0.76, 0.84, 0.92, 0.97, 1].filter((y, i) => near || i % 2 === 0 || y === 1), q8 = (k: number) => Math.round(clamp(k) * 16) / 16;
    const sk: Skin = (x, y, z) => { const X = (x - c[0]) / H, yy = (y - c[1]) / H, zz = (z - c[2]) / H; return zz > 0.08 && yy < 0.42 ? mimic(X, yy, yy < MOUTH) : ['head', 1]; }, part = s.begin({ skin: sk, crease: 80 }), id: number[][] = [];
    Y.forEach((y, j) => { const W = wide(y); id.push(cols.map(([a, b, g], i) => {
      const x = b ? 0 : g * W * a, p: V3 = b ? around(g * a, y) : [x, y, front(x, y) - 0.04 * Math.max(0, 1 - (x / 0.125) ** 2) * Math.exp(-(((y - 0.176) / 0.018) ** 2))], X = Math.abs(p[0]), f = b ? 0 : 1, socket = f * G(X, y, 0.155, 0.535, 0.1, 0.045), blush = f * (0.62 * G(X, y, 0.225, 0.325, 0.1, 0.07) + 0.3 * G(X, y, 0, 0.32, 0.05, 0.03)), jaw = f * soft((X / W - 0.72) / 0.28) * soft((0.34 - y) / 0.2) + soft((-0.03 - y) / 0.05), wing = f * 0.55 * G(X, y, 0.082, 0.285, 0.014, 0.024);
      return s.vert(P(...p), skin(blend(blend(o.tone, o.warm, q8(blush * 0.85)), o.deep, q8(Math.max(socket * 0.42, jaw * 0.5, wing)))), sk, i / (cols.length - 1), j / (Y.length - 1), f ? lit * (1 - 0.1 * socket) : 1); })); });
    for (let j = 0; j + 1 < id.length; j++) for (let i = 0; i + 1 < cols.length; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(part);
  });
  const line = blend(o.deep, INK.c as string, 0.5), E = EYE;
  for (const g of [1, -1] as const) {
    // Auge: Weiß, Iris, Pupille, Glanz auf gemeinsamer Wölbung
    const ex = (t: number) => lerp(E.x0, E.x1 + 0.012 * ch, t), ey = (t: number) => E.y + E.tilt * (t - 0.35), za = front(ex(0), ey(0)) - 0.004, zb = front(ex(1), ey(1)) + 0.004, ball = (x: number, y: number) => { const t = (x - E.x0) / (E.x1 - E.x0); return Math.max(front(x, y), lerp(za, zb, t) + 0.034 * Math.max(0, 1 - (2 * t - 1) ** 2) * (1 - ((y - E.y) / 0.16) ** 2)); }, on = (x: number, y: number, up: number): [number, number, number, number] => [g * x, y, up, ball(x, y)];
    const white = flat('#e8dfcf', 0.34); patch(s.seg(10, 6), 3, (u, v) => on(ex(u), ey(u) + lerp(-lidLow(u, ch), lidUp(u, ch), v), 0.004), (_u, v) => (v > 0.9 ? flat('#c3b5aa', 0.3) : white), 'head');
    const ix = lerp(E.x0, E.x1, 0.49), iy = E.y + 0.008, R = 0.0505 + 0.008 * ch, disc = (r: number, up: number, p: Paint | ((u: number, v: number) => Paint), n: number, dx = 0, dy = 0, sy = 1.04) => patch(n, 1, (u, v) => on(ix + dx + Math.cos(u * 2 * PI) * r * (1 - v), iy + dy + Math.sin(u * 2 * PI) * r * sy * (1 - v), up), p, 'x_gaze');
    disc(R, 0.0055, flat(o.rim, 0.25), s.seg(14, 8)); disc(R * 0.82, 0.0068, (_u, v) => flat(v ? blend(o.iris, '#c08a48', 0.45) : o.iris, 0.42), s.seg(14, 8)); disc(R * 0.42, 0.008, flat('#17110f', 0), s.seg(10, 6)); s.fine(() => { disc(0.011, 0.0105, flat('#fff8ea', 0.8), 6, 0.015, 0.017); disc(0.006, 0.0105, flat('#e9dcc0', 0.5), 5, -0.016, -0.016); });
    // Oberlid: Haut von der Falte bis zur Wimpernkante. Je Punkt so viel Gewicht am Lidknochen, wie die Spalte dort hoch ist: Es schließt überall zugleich
    const fall = (t: number) => (lidUp(t, ch) + lidLow(t, ch)) / OPEN, edge = (t: number) => ey(t) + lidUp(t, ch), follow = (k: number): (string | number)[] => (k < 0.01 ? ['head', 1] : k > 0.995 ? ['x_lid', 1] : ['x_lid', Math.min(1, k), 'head', 1 - k]);
    patch(s.seg(10, 6), 4, (u, v) => { const t = lerp(-0.03, 1.04, u), y = edge(t) + v ** 1.2 * 0.034; return on(ex(t), y, 0.0125 * (1 - v * 0.6)); }, (_u, v) => skin(blend(o.tone, o.deep, v < 0.3 ? 0.42 : 0.3)), (u, v) => follow(fall(clamp(lerp(-0.03, 1.04, u))) * (1 - v) ** 0.8), () => lit * 0.98);
    patch(s.seg(10, 6), 1, (u, v) => { const t = lerp(-0.03, 1.1, u), k = Math.sin(PI * clamp(u * 0.9 + 0.08)) ** 0.7; return on(ex(t), (t > 1 ? edge(1) + (t - 1) * 0.06 : edge(t)) + (v - 0.35) * (0.004 + 0.019 * k * (0.55 + 0.45 * u)), 0.0155); }, flat('#1f1517', 0.05), (u) => follow(fall(clamp(lerp(-0.03, 1.1, u)))));
    s.fine(() => { for (const [t, l] of [[0.6, 0.011], [0.74, 0.015], [0.87, 0.018], [0.98, 0.018]] as const) patch(1, 1, (u, v) => { const w = (u - 0.5) * 0.013 * (1 - v); return on(ex(t) + w + v * l * (0.35 + t * 0.6), edge(t) + 0.006 + v * l * 0.8 - w * 0.4, 0.0165 + v * 0.012); }, flat('#1f1517', 0.05), () => follow(fall(t))); // Wimpern
      patch(8, 1, (u, v) => { const t = lerp(0.04, 1.02, u); return on(ex(t), edge(t) + 0.026 * Math.sin(PI * clamp(u * 0.92 + 0.06)) ** 0.5 + 0.004 + (v - 0.5) * 0.006 * Math.sin(PI * u), 0.0105); }, flat(blend(o.deep, line, 0.45), 0.25), 'head'); });
    // Unterlid: hebt sich beim Lächeln, feiner Strich darunter
    patch(s.seg(8, 5), 2, (u, v) => { const t = lerp(0, 1.02, u); return on(ex(t), ey(t) - lidLow(t, ch) - v * 0.026, 0.0095 * (1 - v * 0.75)); }, (_u, v) => skin(blend(blend(o.tone, o.warm, 0.35), o.deep, v < 0.5 ? 0.24 : 0.12)), (u, v) => { const k = Math.sin(PI * clamp(u)) * (1 - v); return k < 0.01 ? ['head', 1] : ['x_squint', k, 'head', 1 - k]; }, () => lit);
    s.fine(() => patch(8, 1, (u, v) => { const t = lerp(0.18, 1.03, u); return on(ex(t), ey(t) - lidLow(t, ch) + (v - 0.8) * 0.007 * Math.sin(PI * u), 0.0145); }, flat(line, 0.15), (u) => { const k = Math.sin(PI * clamp(lerp(0.18, 1, u))); return ['x_squint', k, 'head', 1 - k]; }));
    // Braue: kräftig, fast gerade, außen spitz auslaufend
    const bx = (t: number) => lerp(0.07, 0.288, t), by = (t: number) => 0.604 + 0.026 * soft(t / 0.66) - 0.034 * soft((t - 0.58) / 0.42) ** 1.2, bh = (t: number) => (0.038 - 0.006 * ch) * Math.min(1, 0.4 + t * 3) * (1 - 0.9 * soft((t - 0.42) / 0.6)) + 0.003;
    patch(s.seg(10, 6), 2, (u, v) => [g * bx(u), by(u) + (v - 0.5) * bh(u) + (v > 0.6 ? 0.004 * Math.sin(u * 34) * (1 - u) : 0), 0.0085], (u) => flat(u < 0.07 ? blend(o.brow, o.tone, 0.3) : o.brow, 0.12), g > 0 ? 'x_browL' : 'x_browR');
    // Nasenloch und Schattenkante des Flügels
    patch(4, 1, (u, v) => { const k = Math.sin(PI * u); return [g * lerp(0.018, 0.057, u), 0.277 + 0.008 * k * (1 - ch * 0.3) + (v - 0.5) * 0.014 * k, 0.006]; }, flat(blend(line, '#2a1518', 0.5), 0.1), 'head');
  }
  // Mund: dunkler Grund, Zahnreihe, Lippen. Geschlossen liegen Grund und Zähne hinter den Lippen
  const w = 0.122 - 0.02 * ch, mx = (u: number) => (u * 2 - 1) * w, ml = (u: number) => MOUTH + 0.017 * (u * 2 - 1) ** 2 - 0.004, hu = (u: number) => { const t = Math.abs(u * 2 - 1); return 0.039 * (1 - 0.2 * ch) * (1 - t ** 2.1) ** 0.85 * (1 - 0.2 * Math.exp(-((t / 0.13) ** 2))); }, hl = (u: number) => 0.047 * (1 - 0.15 * ch) * (1 - (u * 2 - 1) ** 2) ** 0.72, n = s.seg(12, 6), inside = (u: number) => lerp(0.05, 0.95, u);
  patch(n, 1, (u, v) => [mx(inside(u)), ml(inside(u)) + lerp(-0.006, 0.005, v), 0.0012], flat('#4d1f24', 0.12), (_u, v, x) => mimic(x, v ? MOUTH + 0.02 : MOUTH - 0.03, !v, v));
  patch(n, 1, (u, v) => [mx(inside(u)), ml(inside(u)) + lerp(-0.004, 0.007, v), 0.0028], (u) => flat(Math.abs(u - 0.5) > 0.42 ? '#d9cbb8' : '#f3ecdf', 0.42), (_u, v, x) => { if (v) return mimic(x, MOUTH + 0.02, false, 1); const a = mimic(x, MOUTH - 0.03, true), out: (string | number)[] = []; let rest = 0; for (let i = 0; i < a.length; i += 2) if (a[i] === 'x_jaw') { out.push('x_jaw', (a[i + 1] as number) * 0.68); rest = (a[i + 1] as number) * 0.32; } else out.push(a[i]!, a[i + 1]!); if (rest) out.push('x_mouthL', rest / 2, 'x_mouthR', rest / 2); return out; });
  patch(n, 3, (u, v) => [mx(u), ml(u) + v * hu(u), 0.005 + 0.013 * Math.sin(PI * (v * 0.8 + 0.1)) * Math.sin(PI * u)], (_u, v) => flat(v < 0.2 ? blend(o.lips, INK.c as string, 0.2) : o.lips, 0.32), (_u, _v, x) => mimic(x, MOUTH + 0.02, false, 1));
  patch(n, 3, (u, v) => [mx(u), ml(u) - (1 - v) * hl(u), 0.005 + 0.018 * Math.sin(PI * (v * 0.8 + 0.1)) * Math.sin(PI * u)], (_u, v) => flat(v > 0.3 && v < 0.7 ? blend(o.lipLow, '#ffd9c8', 0.16) : o.lipLow, 0.36), (_u, _v, x) => mimic(x, MOUTH - 0.03, true));
  patch(n, 1, (u, v) => [mx(u) * 1.05, ml(u) + (v - 0.45) * (0.004 + 0.008 * Math.sin(PI * u)), 0.0195 * Math.sin(PI * u) ** 0.6 + 0.004], flat(blend(o.lips, INK.c as string, 0.72), 0.08), (_u, _v, x) => mimic(x, MOUTH + 0.02, false, 1));
}
/** Punkt auf dem Gesicht in Modellmaßen, `up` = Abstand in Kopfmaßen */
export const onFace = (s: Sculpt, child = 0) => { const f = skull(child).front, c = s.rig.at('head'), H = s.rig.body.head; return (x: number, y: number, up = 0): V3 => [c[0] + x * H, c[1] + y * H, c[2] + (f(x, y) + up) * H]; };

/** Ausdruck eines Bildes, alle Werte 0..1, Blick und Brauen −1..1 */
export interface Mien { lids?: number; smile?: number; /** ein Mundwinkel höher */ smirk?: number; /** Mund offen */ talk?: number; look?: [number, number]; brows?: number; /** nur eine Braue */ arch?: number }
/** Mimik über die Knochen aus `faceBones`; in `extra` des Modells aufrufen */
export function setMien(c: ExtraCtx, m: Mien) {
  const { S, rig } = c, H = rig.body.head, q = S.q[rig.id('head')]!, sm = m.smile ?? 0, tk = m.talk ?? 0, k = clamp((m.lids ?? 0) + 0.14 * soft(sm)), [lx, ly] = m.look ?? [0, 0], br = m.brows ?? 0;
  const put = (n: string, x: number, y: number, z: number) => { const p = S.p[rig.id(n)]!, X = x * H, Y = y * H, Z = z * H, tx = 2 * (q.y * Z - q.z * Y), ty = 2 * (q.z * X - q.x * Z), tz = 2 * (q.x * Y - q.y * X); p.x += X + q.w * tx + q.y * tz - q.z * ty; p.y += Y + q.w * ty + q.z * tx - q.x * tz; p.z += Z + q.w * tz + q.x * ty - q.y * tx; };
  put('x_lid', 0, -OPEN * (k + 0.1 * ly * -1 * (1 - k)), 0.012 * k); put('x_gaze', 0.016 * lx, 0.012 * ly, 0); put('x_squint', 0, 0.013 * sm + 0.004 * k, 0.003 * sm);
  const wide = sm * (1 - 0.35 * tk), up = m.smirk ?? 0; put('x_mouthL', 0.034 * wide - 0.012 * tk, 0.036 * wide + 0.016 * up, -0.012 * wide); put('x_mouthR', -0.034 * wide + 0.012 * tk, 0.036 * wide - 0.004 * up, -0.012 * wide);
  put('x_jaw', 0, -0.052 * soft((sm - 0.45) / 0.55) - 0.05 * tk, -0.006 * tk); put('x_browL', 0, 0.016 * br + 0.022 * (m.arch ?? 0) + 0.004 * sm, 0); put('x_browR', 0, 0.016 * br + 0.004 * sm, 0);
}
/** Unregelmäßiger Lidschlag aus der Zeit, ohne Zustand: alle 2,4 bis 5,5 s, manchmal doppelt */
export function blinkAt(t: number, seed = 0): number {
  const n = Math.floor((t + seed) / 3.9), r = (i: number) => { const x = Math.sin((n + i) * 12.9898 + seed) * 43758.5453; return x - Math.floor(x); }, at = n * 3.9 + 0.4 + r(1) * 2.9, one = (d: number) => (d < -0.07 || d > 0.17 ? 0 : d < 0 ? 1 + d / 0.07 : d < 0.05 ? 1 : 1 - (d - 0.05) / 0.12), d = t + seed - at; return Math.max(one(d), r(2) > 0.78 ? one(d - 0.27) : 0);
}
