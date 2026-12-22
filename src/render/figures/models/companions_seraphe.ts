/** Bausteine der Seraphe: Flügelhaube mit Schleier, offener Lichtbogen, Hängeärmel, Mandelstab. */
import type { Rig, V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';
import { foreFrame, glow, leather } from '../parts/body';
import { capeChains, chainSkin } from '../parts/gear';
import { PI, lerp } from './soulcaller_parts';

/** Offener Bogen hinter dem Kopf: breite Sichel links, abgebrochenes Gegenstück rechts, in der Lücke ein Seelenlicht. Der Knochen neigt ihn zum Betrachter. */
export function openArch(s: Sculpt, gold: Paint, light: Paint, o: { r: number; bone: string }) {
  const r = o.r, sk = o.bone, opt = { skin: sk, noOcc: true };
  s.at(s.rig.at(sk), [0, 0, 0], 1, () => {
    const sickle = (a0: number, a1: number, w: number, p: number) => { const fn = (u: number, v: number): V3 => { const a = lerp(a0, a1, u), h = 0.005 + w * Math.sin(Math.min(1, u * p) * PI * 0.5) * Math.sin(Math.min(1, (1 - u) * 2.2) * PI * 0.5), q = r + lerp(-0.6, 1, v) * h; return [Math.sin(a) * q, Math.cos(a) * q * 1.08, 0]; };
      for (const sd of [1, -1] as const) s.plate(fn, gold, { ...opt, nu: 11, nv: 1, trim: 0.2, from: [Math.sin((a0 + a1) / 2) * r, Math.cos((a0 + a1) / 2) * r, -sd], thick: 0.008, hatch: 0 }); };
    sickle(2.5, -0.35, 0.05, 1.6); sickle(-2.45, -1.2, 0.036, 2.4);
    const a = -0.78, q = r * 1.03; s.gem([Math.sin(a) * q, Math.cos(a) * q * 1.08, 0], 0.03, 0.044, light, { ...opt, seg: 6, rot: [0, 0, -a], line: false });
    s.tube([[Math.sin(0.9) * r, Math.cos(0.9) * r, -0.004], [0.06, 0.02, 0.05]], 0.009, gold, { ...opt, seg: 4, steps: 1 });
  });
}

/** Schleier auf Ketten über Rücken und Schultern. */
export function veilChains(rig: Rig, y1: number): string[] { const c = rig.at('head'), H = rig.body.head; return capeChains(rig, { name: 'veil', parent: 'head', y0: c[1] + H * 0.4, y1, w0: 0.095, w1: 0.2, z0: c[2] - H * 0.5, z1: -0.3, cols: 3, segs: 4, stiff: 0.04, drag: 3.2, gravity: 6, pad: 0.08 }); }
/** Flügelhaube: enge Kappe mit Mittelgrat, zwei ungleich lange gestärkte Leinenflügel an den Schläfen, darunter fällt der Schleier. */
export function wingedVeil(s: Sculpt, names: string[], p: Paint, linen: Paint, hem: Paint, y1: number) {
  const c = s.rig.at('head'), H = s.rig.body.head, y0 = c[1] + H * 0.4, cy = c[1] + H * 0.46, fold = (u: number, v: number) => Math.sin(u * 2 * PI * 4.5 + v * 1.2) * 0.6 + Math.sin(u * 2 * PI * 8 - v * 2) * 0.4;
  s.cloth((u, v) => { const a = (u - 0.5) * 2 * 1.95, e = lerp(-0.1, 1, v), x = Math.sin(a), y = Math.cos(a), k = Math.sqrt(Math.max(0, 1 - Math.max(0, e) ** 2.6)), crest = Math.max(0, 1 - Math.abs(a) / 0.75) ** 1.4 * (1 - v * 0.7); return [x * H * 0.45 * (k * 0.9 + 0.1) * (1 + 0.1 * Math.max(0, -y)), cy + y * H * 0.63 * (k * 0.88 + 0.12) - (1 - y) * e * H * 0.08 + crest * H * 0.12, c[2] + H * (lerp(0.4 - 0.12 * Math.max(0, y), -0.56, v) + crest * 0.1)]; }, p, { skin: 'head', nu: 14, nv: 6, from: [0, cy, c[2]], thick: 0.012, crease: 36, hatch: 0.1, hem: p, shade: (u, v) => 1 + 0.16 * Math.sin(u * 40) * v });
  // Stirnband aus Leinen hält beide Flügel
  const band: V3[] = []; for (let i = 0; i <= 8; i++) { const a = lerp(-1.75, 1.75, i / 8); band.push([Math.sin(a) * H * 0.46, cy + Math.cos(a) * H * 0.66, c[2] + H * (0.32 - 0.12 * Math.max(0, Math.cos(a)))]); } s.tube(band, 0.017, linen, { skin: 'head', seg: 5, steps: 12, flat: 1.5 });
  const wing = (len: number, up: number) => s.cloth((u, v) => { const z = lerp(0.34, -0.5, u), k = Math.sin(v * PI * 0.5), blunt = v > 0.7 ? Math.sqrt(Math.max(0.02, 1 - ((v - 0.7) / 0.3) ** 2 * 0.98)) : 1, nar = (1 - 0.3 * v) * blunt; return [H * (0.36 + len * k), cy + H * (0.2 + 0.2 * Math.sin(v * PI * 0.75) + up * v + v * v * (0.3 * u - 0.42 * Math.abs(u - 0.4)) + 0.07 * Math.sin(u * PI * 3) * v), c[2] + H * (-0.08 + (z + 0.08) * nar - 0.5 * v ** 1.4)]; }, linen, { skin: 'head', nu: 7, nv: 6, from: [H * 0.6, cy - H, c[2]], thick: 0.012, crease: 34, hatch: 1.4, noOcc: true, shade: (u, v) => 1.04 + 0.22 * Math.sin(u * PI * 3) * v });
  wing(0.88, 0.1); s.right(() => wing(0.68, -0.16));
  s.cloth((u, v) => { const x = u * 2 - 1, w = lerp(0.112, 0.21, v); return [x * w, lerp(y0, y1 + 0.05 * Math.abs(x), v), lerp(c[2] - H * 0.5, -0.3, v ** 0.8) + 0.11 * Math.abs(x) ** 2.2 * (1 - 0.4 * v) + 0.02 * fold(u, v) * (0.25 + v)]; }, p, { skin: chainSkin(s.rig, names), nu: 14, nv: 8, side: 1, hem, hemW: 0.05, thick: 0.012, crease: 75, shade: (u, v) => 1 + 0.26 * fold(u, v) * (0.3 + v) - 0.1 * v });
}

/** Hängeärmel (links): am Handgelenk eng, darunter ein flacher Tuchbeutel; die Öffnung schaut nach unten, das Futter ist warm und hell. */
export function hangingSleeve(s: Sculpt, p: Paint, hem: Paint, lining: Paint) {
  const L = s.rig.body.armL, form = (g: number) => (u: number, v: number): V3 => { const a = (u - 0.5) * 2 * PI, low = 0.5 + 0.5 * Math.cos(a), q = v ** 1.5; // low = 1 an der Unterseite (−Z)
    return [Math.sin(a) * (lerp(0.06, 0.05, v) - 0.014 * q * low) * g, 0.035 - v * (L * lerp(0.92, 0.5, low * v) + 0.035), -Math.cos(a) * lerp(0.062, Math.cos(a) > 0 ? 0.2 : 0.054, q) * g]; };
  foreFrame(s, () => {
    s.cloth(form(1), p, { skin: ['foreL', 'armL'], nu: 14, nv: 5, from: [0, -L * 0.3, 0], thick: 0.01, hem, hemW: 0.13, crease: 70, shade: (u, v) => 1 + 0.26 * v * Math.sin(u * 2 * PI * 4 + 1) });
    s.cloth((u, v) => form(0.93)(u, lerp(0.3, 0.985, v)), lining, { skin: 'foreL', nu: 10, nv: 2, from: [0, -L * 0.4, -2], thick: 0.003, crease: 70, noOcc: true, line: false, hatch: 0.8 });
  });
}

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
