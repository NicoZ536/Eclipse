/** Ausrüstung des Verfluchten Ritters: Kammhelm mit Knochenschnabel, geborstener Wappenschild mit schwarzer Sonne, Flügelkolben. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';
import { PI, VOID, bump, lerp, rift, surface, type Surf } from './enemies_a_util';

/** Farben der Rüstung */
export interface KnightPaints { slate: Paint; gold: Paint; hide: Paint; visor: Paint; rot: Paint; eye: Paint }

/** Helm: gedrungene, facettierte Haube mit zackigem Kamm, vorspringender Braue und langem Knochenschnabel; die Kammspitze ist abgebrochen. */
export function knightHelm(s: Sculpt, { slate, gold, visor: visorP, rot, eye }: KnightPaints) {
  const c = s.rig.at('head'), h = s.rig.body.head * 1.2, cy = c[1] + s.rig.body.head * 0.42, cz = c[2] + 0.005, mid: V3 = [0, cy + h * 0.2, cz - 0.1 * h];
  s.loft([{ p: [0, cy - 0.17, cz - 0.02], r: 0.08 }, { p: [0, cy, cz - 0.01], r: [0.09, 0.1] }, { p: [0, cy + 0.08, cz - 0.01], r: [0.08, 0.09] }], VOID, { skin: ['neck', 'head'], seg: 7, flat: true });
  // Haube: zwei Schalen, nach hinten gezogen
  const bowl = (a: number, v: number): V3 => { const r = Math.max(0.04, 1 - v ** 2.3) ** 0.62; return [Math.sin(a) * 0.44 * h * r, cy + lerp(0.06, 0.8, v) * h, cz + (Math.cos(a) * 0.52 * r - 0.3 * v ** 1.6) * h]; };
  for (const sg of [1, -1]) s.plate((u, v) => bowl(sg * u * PI, v), slate, { skin: 'head', trimPaint: gold, nu: 4, nv: 3, trim: 0.075, from: mid, thick: 0.012, hatch: 0.5, crease: 24 });
  // Kamm: fünf ungleiche Zacken von der Braue bis in den Nacken, die höchste gebrochen
  for (const [v, a, l, back, tip] of [[0.42, 0, 0.13, 0.5, 0], [0.75, 0, 0.27, 0.62, 0], [0.98, 0, 0.36, 0.78, 0.42], [0.8, PI, 0.34, 1.05, 0], [0.5, PI, 0.2, 1.5, 0]] as const) {
    const q = bowl(a, v), d = (k: number, lift = 0): V3 => [0.012 * Math.sin(v * 9) * k, q[1] + Math.cos(back) * l * k + lift, q[2] - Math.sin(back) * l * k];
    s.horn([[0, q[1] - 0.03, q[2] + 0.015], d(0.45, 0.012), d(1)], 0.03, gold, { skin: 'head', seg: 4, steps: 2, flat: 3.4, taper: 1.5, tip, crease: 20, hatch: 0.3 });
  }
  // Nackenschirm: zwei gestufte, ausgestellte Lamellen
  for (let i = 1; i >= 0; i--) s.plate((u, v) => { const a = lerp(1.45, 2 * PI - 1.45, u), w = v + i * 0.75, k = 1 + 0.05 * i + 0.26 * v + 0.12 * i * v; return [Math.sin(a) * 0.45 * h * k, cy + (0.1 - 0.3 * w - 0.05 * v * Math.cos(a * 3)) * h, cz + Math.cos(a) * 0.52 * h * k]; }, slate, { skin: 'head', trimPaint: gold, nu: 5, nv: 1, trim: 0.11, from: [0, cy, cz], thick: 0.012, hatch: 0.9 });

  // Knochenschnabel: schmal, unten spitz, an der rechten Wange ausgebrochen
  const low = (u: number) => -0.3 - 0.42 * bump(u, 0.5, 0.2) + 0.2 * bump(u, 0.16, 0.09) + 0.05 * Math.sin(u * 24);
  const visor: Surf = (u, v) => { const a = lerp(-1.28, 1.28, u), f = Math.exp(-((a / 0.5) ** 2)); return [Math.sin(a) * h * (0.46 - 0.1 * v - 0.16 * v * f), cy + lerp(0.34, low(u), v) * h, cz + (Math.cos(a) * 0.52 + f * 0.6 * bump(v, 0.75, 0.5)) * h]; };
  const vf: V3 = [0, cy - 0.1 * h, cz - 0.05];
  s.plate(visor, visorP, { skin: 'head', nu: 8, nv: 5, trim: 0.06, from: vf, thick: 0.014, hatch: 0.15, crease: 26, ridge: (u, v) => 0.02 * bump(u, 0.5, 0.06) - 0.02 * bump(Math.abs(u - 0.5), 0.19, 0.1) * bump(v, 0.38, 0.14) + 0.012 * bump(Math.abs(u - 0.5), 0.3, 0.08) * bump(v, 0.66, 0.12) });
  s.both(() => {
    const e = [0.585, 0.68, 0.79].map((u, i): V3 => { const q = visor(u, 0.42 - i * 0.07); return [q[0] * 1.03, q[1], q[2] + 0.013]; });
    s.tube(e, (t) => 0.032 * (1 - t * 0.5), VOID, { skin: 'head', seg: 5, steps: 3, flat: 0.5, noOcc: true, line: false }); s.tube(e.map((q): V3 => [q[0] * 1.02, q[1], q[2] + 0.009]), (t) => 0.018 * (1 - t * 0.6), eye, { skin: 'head', seg: 4, steps: 3, flat: 0.7, noOcc: true, line: false });
    rift(s, visor, [[0.6, 0.56], [0.585, 0.7], [0.57, 0.86]], 0.009, null, { skin: 'head', from: vf, lift: 0.03 });
  });
  // Braue: vorspringendes, zornig zur Mitte gesenktes Stirnblech, unter dem das Visier verschwindet
  s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), f = Math.max(0, Math.cos(a)), k = 1 + 0.02 * (1 - v) + 0.16 * v * f; return [Math.sin(a) * 0.46 * h * k, cy + (lerp(0.52, 0.27, v) - 0.1 * f ** 3 * v + 0.05 * f) * h, cz + (Math.cos(a) * 0.52 * k - 0.05 * (1 - v)) * h]; }, slate, { skin: 'head', trimPaint: gold, nu: 6, nv: 1, trim: 0.15, from: [0, cy + 0.3 * h, cz - 0.05], thick: 0.014, hatch: 1.2, crease: 24 });
  rift(s, (u, v) => bowl(lerp(-0.2, 1.6, u), v), [[0.45, 0.3], [0.62, 0.45], [0.5, 0.62], [0.68, 0.84]], 0.026, rot, { skin: 'head', from: mid, lift: 0.02 });
}

/** Turmschild: Knochenfeld mit schwarzer Sonne, die innere obere Ecke tief ausgebrochen, damit das Gesicht frei bleibt; hinten Bretter und Riemen. */
export function knightShield(s: Sculpt, { slate, gold, hide, rot }: KnightPaints, field: Paint, wood: Paint) {
  s.held('L', (k) => {
    // Bruchkante in Stufen: x < 0 zeigt zur Körpermitte
    const W = 0.32, gone = (x: number) => { const t = Math.max(0, (0.12 - x) / 1.12); return 0.5 * t ** 0.7 + 0.07 * Math.sin(x * 17 + 1) * Math.min(1, t * 6); }, top = (x: number) => 0.52 - 0.05 * x * x - gone(x);
    const fn: Surf = (u, v) => { const x = u * 2 - 1, y = lerp(top(x), -0.6 + 0.14 * x * x, v); return [x * W * (1 - 0.14 * v * v), y, 0.13 - 0.14 * x * x - 0.02 * (y * 2) ** 2]; }, f: Surf = (u, v) => { const q = fn(u, v); return [q[0], q[1], q[2] + 0.02]; };
    s.plate(fn, field, { skin: k, trimPaint: gold, nu: 8, nv: 4, trim: 0.1, side: -1, thick: 0.018, raise: 0.016, noOcc: true, hatch: 0.05 });
    surface(s, (u, v) => { const q = fn(u, v); return [q[0], q[1], q[2] - 0.004]; }, wood, { skin: k, nu: 8, nv: 3, from: [0, 0, 1], noOcc: true, hatch: 0, shade: (u) => 0.95 + 0.35 * Math.cos(u * PI * 8) });
    // innen: Querholz, Armriemen und Griff
    for (const [y0, y1, r, p] of [[0.1, 0.17, 0.021, slate], [-0.3, -0.27, 0.021, slate], [-0.1, -0.02, 0.026, hide]] as const) s.tube([[-W * 0.86, y0, 0.0], [0, (y0 + y1) / 2, p === hide ? 0.04 : 0.095], [W * 0.86, y1, 0.0]], r, p, { skin: k, seg: 4, steps: 3, caps: false, noOcc: true });
    s.plate((u, w) => f(lerp(0.04, 0.96, u), 0.86 + (w - 0.5) * 0.08), gold, { skin: k, nu: 4, nv: 1, trim: 0.16, side: -1, thick: 0.01, noOcc: true });
    // schwarze Sonne: Scheibe mit Dorn, darum gemalte, ungleiche Strahlen
    const sun: V3 = [0.02, -0.1, 0.125], at = (r: number, a: number): V3 => { const x = sun[0] + Math.sin(a) * r, y = sun[1] + Math.cos(a) * r; return [x, y, 0.153 - 0.14 * (x / W) ** 2 - 0.02 * (y * 2) ** 2]; };
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI + 0.2, l = [0.29, 0.21, 0.26][i % 3]!; if (sun[1] + Math.cos(a) * l > top((sun[0] + Math.sin(a) * l) / W) - 0.05) continue; s.crack((u, w) => at(lerp(0.12, l, u), a + (w - 0.5) * 0.3), [[0.02, 0.5], [0.3, 0.5], [0.98, 0.5]], 0.05, { ...slate, metal: 0, c: '#2e2838', c2: '#2e2838' }, { skin: k, side: -1, lift: 0.004 }); }
    s.loft([[0.15, 0.0], [0.13, 0.035], [0.06, 0.06]].map(([r, z]) => ({ p: [sun[0], sun[1], sun[2] + z!] as V3, r: r! })), { ...slate, c: '#33303f', c2: '#23202d' }, { skin: k, seg: 9, caps: 'end', noOcc: true, crease: 24 }); s.horn([[sun[0], sun[1], sun[2] + 0.04], [sun[0], sun[1] + 0.01, sun[2] + 0.12], [sun[0], sun[1] - 0.01, sun[2] + 0.21]], 0.042, gold, { skin: k, seg: 4, steps: 2, noOcc: true, crease: 20 });
    const ro = { skin: k, side: -1 as const, lift: 0.012 }; rift(s, f, [[0.4, 0.03], [0.52, 0.1], [0.44, 0.2], [0.55, 0.3]], 0.034, rot, ro); rift(s, f, [[0.62, 0.66], [0.72, 0.74], [0.64, 0.84], [0.76, 0.97]], 0.03, rot, ro);
  });
}

/** Flügelkolben: sechs ungleiche Schlagblätter um einen glühenden Kern, eines davon ausgebrochen. */
export function knightMace(s: Sculpt, { slate, gold, hide, rot }: KnightPaints, steel: Paint) {
  s.weapon('R', (k) => {
    const o = { skin: k, noOcc: true };
    s.tube([[0, -0.26, 0], [0.012, 0.25, 0], [0, 0.72, 0]], (t) => 0.032 + 0.002 * Math.sin(t * 60), hide, { ...o, seg: 5, steps: 5 });
    for (const y of [-0.26, 0.12, 0.64]) s.loft([{ p: [0, y - 0.03, 0], r: 0.034 }, { p: [0, y, 0], r: 0.054 }, { p: [0, y + 0.03, 0], r: 0.034 }], gold, { ...o, seg: 6, caps: true, crease: 20 });
    s.at([0, 0.84, 0], [0, 0, 0], 1, () => {
      s.loft([{ p: [0, -0.14, 0], r: 0.035 }, { p: [0, -0.1, 0], r: 0.06 }, { p: [0, 0.12, 0], r: 0.062 }, { p: [0, 0.17, 0], r: 0.045 }], rot, { ...o, seg: 6, caps: true, line: false });
      s.loft([{ p: [0, 0.13, 0], r: 0.085 }, { p: [0, 0.18, 0], r: 0.06 }, { p: [0.012, 0.25, 0], r: 0.006 }], slate, { ...o, seg: 5, caps: 'start', crease: 20 });
      for (let i = 0; i < 6; i++) { const l = [1.12, 0.86, 1.02, 0.5, 1.2, 0.92][i]!, up = [0.02, -0.03, 0.04, -0.05, 0, 0.03][i]!; s.at([0, up, 0], [0, (i * PI) / 3 + 0.12 * Math.sin(i * 2.6), 0], 1, () => s.blade([{ y: -0.13, w: 0.02, x: 0.045 }, { y: -0.01, w: 0.07 * l, x: 0.045 + 0.07 * l }, { y: 0.08, w: 0.108 * l, x: 0.045 + 0.108 * l }, { y: 0.135, w: 0.05 * l, x: 0.05 + 0.05 * l }].map((q) => ({ ...q, t: 0.042 })), slate, steel, o)); }
    });
  });
}
