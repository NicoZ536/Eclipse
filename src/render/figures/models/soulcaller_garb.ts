/** Kapuze und Schultern des Seelenrufers: Spitzkapuze mit Mittelfalte und hängendem Zipfel, gebrochenes Schulterblatt rechts, Dorn mit Fetzen links. */
import type { V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { armFrame, mantle } from '../parts/body';
import { PI, lerp } from './soulcaller_parts';

/** Kapuze: Spitzbogen im Querschnitt, scharfe Mittelfalte, Stirnschnabel über der Maske; hinten fällt ein schwerer Zipfel zur Seite. */
export function ragHood(s: Sculpt, p: Paint, edge: Paint, bead: Paint, r = 1.18) {
  const H = s.rig.body.head * r, h0 = s.rig.body.head, c = s.rig.at('head'), n = s.rig.at('neck'), cy = c[1] + h0 * 0.42;
  const fn = (u: number, v: number): V3 => {
    const a = (u - 0.5) * 4.5, q = Math.abs(a), top = Math.max(0, Math.cos(a)), low = 1 - top, k = Math.max(0.16, Math.sqrt(Math.max(0, 1 - v ** 2.4))) * (0.94 + 0.08 * Math.sin(Math.min(1, v * 2) * PI * 0.5)), crest = Math.max(0, 1 - q / 0.8) ** 1.7, beak = Math.exp(-((a / 0.5) ** 2)) * (1 - v) ** 3;
    const fold = 0.075 * Math.sin(q * 6.4 - v * 5.5) * Math.sin(Math.min(1, v * 1.6) * PI) * Math.min(1, q * 1.6); // Zugfalten vom Scheitel zum Kinn
    return [Math.sin(a) * 0.6 * H * k * (1 - 0.08 * top * top) * (1 + fold), cy + Math.cos(a) * 0.69 * H * k * (1 + fold) + crest * H * (0.2 + 0.12 * Math.sin(Math.min(1, v * 1.5) * PI)) * (1 - v * 0.4) - low * v * 0.12 * H + top * v * v * 0.05 * H - beak * 0.07 * H, c[2] + (0.5 * (1 - v) - 0.82 * v) * H - low * (1 - v) * 0.16 * H + beak * 0.2 * H];
  };
  s.cloth(fn, p, { skin: 'head', nu: 18, nv: 8, from: [0, cy, c[2] - H * 0.1], thick: 0.02, crease: 32, shade: (u, v) => { const q = Math.abs(u - 0.5) * 4.5; return 1.06 + 0.3 * Math.sin(q * 6.4 - v * 5.5) * Math.min(1, v * 2.5) * Math.min(1, q * 1.6) - 0.12 * v; } });
  const rim: V3[] = []; for (let i = 0; i <= 14; i++) rim.push(fn(i / 14, 0)); s.tube(rim, 0.013, edge, { skin: 'head', seg: 5, steps: 14 });
  const seam: V3[] = []; for (let i = 0; i <= 8; i++) { const q = fn(0.5, i / 9); seam.push([q[0], q[1] + 0.003, q[2]]); } s.tube(seam, 0.0105, edge, { skin: 'head', seg: 4, steps: 9, noOcc: true }); // Naht auf dem Grat
  // Zipfel: aus dem Hinterkopf nach hinten, dann schwer nach rechts unten
  const sk: Skin = (_x, _y, _z, _u, v) => ['head', 1 - 0.75 * v, 'chest', 0.75 * v], z = c[2], tail: [V3, number][] = [[[0, cy + H * 0.14, z - H * 0.42], 0.4], [[-0.012, cy + H * 0.26, z - H * 0.76], 0.31], [[-0.05, cy + H * 0.2, z - H * 1.1], 0.23], [[-0.1, cy - H * 0.1, z - H * 1.34], 0.17], [[-0.135, cy - H * 0.52, z - H * 1.36], 0.11], [[-0.145, cy - H * 0.9, z - H * 1.24], 0.04]];
  s.loft(tail.map(([q, w], i) => ({ p: q, r: [w * H, w * H * 0.9] as [number, number], f: (a: number) => 1 + 0.16 * Math.sin(a * 3 + i * 0.7) })), p, { skin: sk, seg: 8, crease: 38, caps: 'end', hatch: 0.1, shade: (a, v) => 1 + 0.25 * Math.sin(a * 3 + v * 4) - 0.15 * v });
  s.gem([-0.146, cy - H * 0.99, z - H * 1.21], 0.02, 0.034, bead, { skin: () => ['head', 0.25, 'chest', 0.75], noOcc: true });
  // Nackentuch verbindet Kapuze und Schultern
  s.cloth(mantle(cy - 0.02 * h0, n[1] - 0.03, (v, a) => [lerp(0.46 * H, s.rig.body.shW * 0.8, v ** 1.6), lerp(0.5 * H * (Math.cos(a) < 0 ? 1.05 : 0.8), 0.135, v)], 0.75, 2 * PI - 0.75, [0, c[2] - 0.05 * h0]), p, { skin: ['head', 'neck', 'chest'], nu: 14, nv: 4, from: [0, cy, c[2]], thick: 0.012, shade: (u, v) => 0.92 + 0.2 * Math.sin(u * 30 + v * 3) });
}

/** Schulterblatt (links gezeichnet): dreieckige Knochentafel mit Grat, Loch und abgebrochener Vorderkante; darunter zwei ungleiche Rippenspangen am Oberarm. */
export function scapula(s: Sculpt, bn: Paint, rim: Paint, k = 1) {
  const sk: Skin = () => ['shL', 0.78, 'armL', 0.22];
  // t: Halsseite → Spitze, w: −1 vorn … +1 hinten
  const at = (w: number, t: number): V3 => { const W = 0.158 * (1 - t) ** 0.75 + 0.03, bite = w > 0 ? 1 - 0.2 * Math.exp(-(((t - 0.42) / 0.1) ** 2)) * w : 1; return [lerp(-0.105, 0.19, t) - 0.02 * w * w * (1 - t), 0.118 - 0.01 * t - 0.11 * t * t - (0.085 - 0.03 * t) * Math.abs(w) ** 1.7 - 0.012 * Math.sin(Math.min(1, Math.abs(w) * 1.4) * PI), -0.03 - w * W * bite]; };
  const gap = (t: number) => 0.21 * Math.max(0, Math.sin(((t - 0.14) / 0.56) * PI)) * (t > 0.14 && t < 0.7 ? 1 : 0), mid = -0.3;
  s.at(s.rig.at('armL'), [0, 0, -0.06], k, () => {
    s.plate((u, v) => at(lerp(mid + gap(v), 1, u), v), bn, { skin: sk, trimPaint: rim, nu: 5, nv: 6, trim: 0.1, from: [0, -0.2, -0.03], thick: 0.02, hatch: 0.5, inner: true });
    s.plate((u, v) => { const t = v * (0.86 - 0.24 * u + 0.09 * Math.sin(u * 15)); return at(lerp(mid - gap(t), -1, u), t); }, bn, { skin: sk, trimPaint: rim, nu: 4, nv: 5, trim: 0.11, from: [0, -0.2, -0.03], thick: 0.02, hatch: 1.1 });
    // Schultergräte: kräftiger Grat, der über die Spitze hinaus als Haken aufsteigt
    const g = (t: number, up: number): V3 => { const q = at(0.12 - 0.1 * t, t); return [q[0], q[1] + up, q[2]]; };
    s.horn([g(0.02, 0.018), g(0.35, 0.05), g(0.72, 0.055), [0.215, 0.055, -0.035], [0.262, 0.125, -0.045]], 0.034, bn, { skin: sk, seg: 6, steps: 9, flat: 1.3, taper: 2.6, tip: 0.12, ribs: 0.05, noOcc: true });
  });
  armFrame(s, () => { for (const [y, l, d] of [[-0.09, 1, 0], [-0.155, 0.74, 0.02]] as const) s.horn([[0.02, y + 0.035, 0.112 * k], [0.105 * k, y, 0.075 * k], [0.128 * k, y - 0.03, -0.03 * l], [0.095 * k, y - 0.05, -0.12 * l], [0.05 + d, y - 0.075, -0.175 * l]], 0.032, bn, { skin: ['armL'], seg: 5, steps: 7, flat: 0.6, taper: 2.6, tip: 0.1 }); });
}

/** Gegenseite (links): zerrissene Tuchlagen über dem Oberarm, daraus ein einzelner krummer Dorn, mit Sehne festgebunden. */
export function thornRag(s: Sculpt, top: Paint, under: Paint, bn: Paint, wrap: Paint, o: { k?: number; hem?: Paint; second?: boolean }) {
  const k = o.k ?? 1, sk: Skin = () => ['shL', 0.7, 'armL', 0.3], low: Skin = (_x, _y, _z, _u, v) => ['shL', 0.7 - 0.45 * v, 'armL', 0.3 + 0.45 * v];
  armFrame(s, () => {
    const lay = (y0: number, len: number, r: number, ph: number, w: number) => (u: number, v: number): V3 => { const a = lerp(-w, w, u), q = lerp(0.05, r, Math.sin(Math.min(1, v * 1.25) * PI * 0.5)) * (1 + 0.1 * v * Math.sin(a * 6 + ph)); return [Math.cos(a) * q - 0.02, y0 - v * len + 0.05 * (1 - v) * (1 - v), Math.sin(a) * q * 1.12]; };
    for (const [y, l, r, ph, w, pa, wear] of [[0.02, 0.32, 0.135, 2, 2.3, under, 0.42], [0.05, 0.2, 0.142, 0.4, 2.1, top, 0.5]] as const) s.cloth(lay(y, l * k, r * k, ph, w), pa, { skin: low, nu: pa === under ? 11 : 13, nv: pa === under ? 3 : 4, from: [0, -0.15, 0], thick: 0.012, wear, crease: 60, ...(o.hem ? { hem: o.hem, hemW: 0.12 } : {}), shade: (u, v) => 1 + 0.34 * v * Math.sin(lerp(-w, w, u) * 6 + ph) });
    const th: V3[] = [[-0.03, 0.02, -0.01], [0.055, 0.1, -0.03], [0.15 * k, 0.17 * k, -0.075], [0.185 * k, 0.3 * k, -0.08], [0.13 * k, 0.42 * k, -0.03]]; s.horn(th, 0.05 * k, bn, { skin: sk, seg: 7, steps: 10, ribs: 0.06, taper: 1.7, flat: 0.85 });
    s.tube([curve(th, 0.2), curve(th, 0.32)], 0.056 * k, wrap, { skin: sk, seg: 7, steps: 2, noOcc: true });
    if (o.second) s.horn([[0.02, 0.03, 0.05], [0.09, 0.085, 0.1], [0.12, 0.17, 0.115]], 0.03, bn, { skin: sk, seg: 5, steps: 5 });
  });
}
