/**
 * Swantje Falk, Bootsbauerin von Heringsholm: um die 40, kräftig und geradeheraus. Aufgekrempelte Leinenärmel, seegrüne Weste, Arbeitsschurz und ein Werkzeuggürtel, aus dem Stemmeisen und Holzhammer ragen; über der linken Schulter Werg und Tau.
 * In der Rechten hält sie den Dechsel, ein ockergelbes Tuch bindet das dicke braune Haar, hinter dem Ohr steckt ein Stück Kreide.
 */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Skin } from '../core/sculpt';
import { arm, boot, fist, torso } from '../parts/body';
import { dye, eased, fleshOf, hairOf, hairShell, live, mark, person, plait, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, chainSkin, skirt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { gest, stay } from './guests_kit';
import { PI, add, armBand, box, hoop, lathe, lerp, poised, sleeve, trouser, trunk, wrap } from './npcs_parts';
import { coil } from './wardens_b_kit';

const FACE: Person = { tone: '#cf9c78', deep: '#8a583f', warm: '#cb7a5c', iris: '#6f7f4e', rim: '#2f3620', brow: '#5a3b26', lips: '#aa6656', lipLow: '#b97868', scalp: '#4a3020', age: 0.18, own: 0.5, throat: 1.1, build: { wide: 0.03, jaw: 0.1, chin: 0.3, nose: [1.05, 1.15, 0.3], ridge: 0.45, cheek: 0.9, open: 0.92, browW: 1.05, browTilt: -0.12, lip: 1.05 } };

export const swantje: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.222, hipW: 0.118, spine: 0.125, chest: 0.17, neckH: 0.225, neck: 0.045, head: 0.24, armU: 0.285, armL: 0.265, legU: 0.43, legL: 0.42 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const apron = { name: 'schurz', y0: h + 0.05, y1: 0.44, r0: [0.165, 0.145] as [number, number], r1: [0.235, 0.225] as [number, number], n: 4, segs: 2, az: [-1.25, 1.25] as [number, number] }, ap = skirtChains(rig, { ...apron, stiff: 0.15 }), tail: V3[] = [[0.02, c[1] + H * 0.26, c[2] - H * 0.52], [0.07, c[1] - 0.09, c[2] - 0.17], [0.13, c[1] - 0.24, c[2] - 0.13], [0.15, c[1] - 0.38, c[2] - 0.06]]; rig.chain('zopf', 'head', tail, { hair: true, stiff: 0.07, gravity: 7, drag: 3, pad: 0.12, radial: [0.4, 0, -1] }); faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.92)), form = { chest: 1.0, waist: 1.02, hip: 1.1, bust: 0.7, depth: 1.02 }, core = trunk(s, form), linen = dye('#e6d9b8', '#bba983', { noise: 0.2 }), sea = dye('#5c8a7c', '#3f665b', { noise: 0.22 }), hide = dye('#8f6a47', '#664a31', { noise: 0.3 }), dark = dye('#4b382c', '#33261e', { noise: 0.24 }), slate = dye('#5a666a', '#414c50'), ochre = dye('#d8a24a', '#a97730', { noise: 0.2 }), hair = hairOf('#6e4a30', '#94694a'), wood = dye('#bb8f5a', '#8a6539', { noise: 0.32 }), steel = plateOf('#a7b0b2', '#6e7a7e'), edge = plateOf('#d9dedb', '#a9b3b2'), brass = plateOf('#cfa04c', '#8f6b2c'), tow = dye('#cdb98c', '#a08d63', { noise: 0.35 }), skin = fleshOf(FACE), mid: V3 = [0, h + 0.2, 0], thread: Paint = { c: '#efe3c2', raw: true, noise: 0, ao: false };
  torso(s, linen, form);
  s.both((g) => { trouser(s, slate, { r: 1.12, baggy: 0.16, to: 0.74, ...(g > 0 ? { patch: hide } : {}) }); boot(s, dark, { shaft: 0.52, size: 1.16, sole: dye('#241b16'), cuff: hide }); });
  wrap(s, slate, core, { t0: -0.27, t1: 0.1, grow: 0.036, nu: 20, nv: 5, folds: 0.5, foldN: 6, skin: ['hips', 'legL', 'legR'] }); // Hosenbund
  // Arme: hoch gekrempelt, bis zum Handgelenk braun gebrannt; links Lederband
  s.both((g) => { arm(s, skin, { r: 1.24, muscle: 1.24, from: 0.2 }); sleeve(s, linen, { to: 0.4, r0: 0.086, r1: 0.082, puff: 0.16, folds: 1.5 }); armBand(s, linen, 0.4, 0.092, 0.034); armBand(s, linen, 0.46, 0.082, 0.02); if (g > 0) { armBand(s, hide, 0.86, 0.052, 0.036); } fist(s, skin, { size: 1.12 }); });
  // Weste, vorn geschnürt, Hemdkragen offen
  wrap(s, sea, core, { t0: 0.12, t1: 1.0, az: [0.26, 2 * PI - 0.26], grow: 0.022, nu: 18, nv: 7, folds: 0.4, foldN: 9, edge: dark, edgeW: 0.025, rise: (a) => -0.16 * Math.exp(-(((Math.min(a, 2 * PI - a) - 0.26) / 0.35) ** 2)) });
  s.fine(() => { for (let i = 0; i < 4; i++) { const t = 0.26 + i * 0.12; for (const g of [1, -1]) s.tube([core(g * 0.27, t, 0.034), core(-g * 0.27, t + 0.08, 0.034)], 0.0055, thread, { skin: ['chest', 'spine'], seg: 4, steps: 1, noOcc: true, line: false }); } });
  s.both(() => s.cloth((u, v) => core(lerp(0.22, 2.9, u), lerp(1.12, 0.97 - 0.2 * (1 - u) ** 2, v), lerp(0.012, 0.03, v)), linen, { skin: ['chest', 'neck'], nu: 8, nv: 2, from: [0, h + 0.4, 0], thick: 0.012 })); wrap(s, skin, core, { t0: 0.84, t1: 1.12, az: [-0.36, 0.36], grow: 0.009, nu: 5, nv: 3, drop: (a) => 0.3 * Math.abs(a) });
  // Schurz und Werkzeuggürtel
  const sk = skirt(s, ap, hide, { ...apron, hem: dark, edge: dark, wear: 0.05, folds: 0.5, foldN: 5, nu: 12, nv: 5, bulge: 0.06 }); s.patch(sk.fn, [0.3, 0.6], [[0.2, 0.46], [0.4, 0.48], [0.39, 0.76], [0.21, 0.74]], dye('#77583c', '#5b4430'), { skin: sk.skin, from: [0, h - 0.2, 0], lift: 0.009 });
  belt(s, dark, { y: h + 0.075, r: [0.178, 0.158], h: 0.034, buckle: brass }); const P = (a: number, y: number, g = 0): V3 => [Math.sin(a) * (0.185 + g), h + y, Math.cos(a) * (0.165 + g)];
  s.at(P(-0.62, 0.0, 0.025), [0.06, -0.62, 0], 1, () => { box(s, [0, 0, 0], [0.075, 0.07, 0.02], dark, 'hips', { hatch: 1.2 }); box(s, [0, 0.055, 0.006], [0.078, 0.012, 0.022], hide, 'hips'); for (const [x, l, p] of [[-0.048, 0.085, wood], [0.0, 0.11, wood], [0.046, 0.075, ochre]] as const) { lathe(s, [x, 0.06, 0.004], [[0.013, 0], [0.016, l * 0.4], [0.013, l * 0.8], [0.017, l]], p, 'hips', { seg: 6 }); lathe(s, [x, 0.052, 0.004], [[0.014, 0], [0.014, 0.012]], steel, 'hips', { seg: 6 }); } }); // Stemmeisen
  s.at(P(0.95, -0.02, 0.03), [0.1, 0.95, 0.12], 1, () => { hoop(s, [0, 0.05, 0], [0.034, 0.03], 0.01, hide, 'hips', { rot: [PI / 2, 0, 0], n: 8 }); s.tube([[0, 0.07, 0], [0, -0.2, 0.01]], 0.0165, wood, { skin: 'hips', seg: 6, steps: 3, noOcc: true }); lathe(s, [0, 0.105, 0], [[0.044, -0.045], [0.05, -0.035], [0.05, 0.035], [0.044, 0.045]], wood, 'hips', { rot: [0, 0, PI / 2], seg: 9, k: 1.35 }); }); // Holzhammer
  s.at(P(0.3, -0.05, 0.04), [0.05, 0.3, 0], 1, () => { box(s, [0, 0, 0], [0.05, 0.055, 0.024], hide, 'hips', { hatch: 1.2 }); box(s, [0, 0.03, 0.016], [0.053, 0.024, 0.014], dark, 'hips'); s.ball([0, 0.014, 0.034], 0.009, brass, { skin: 'hips', seg: 6, rows: 3, noOcc: true }); });
  // Tau und Werg über der linken Schulter
  s.keep(() => {
    s.at([0.215, rig.at('armL')[1] - 0.05, 0.0], [0, PI / 2, 0.1], 1, () => coil(s, [0.115, 0.175], 0.019, 4, tow, ['chest', 'shL'], { depth: 0.1, loose: 0.08 })); s.tube([core(0.95, 0.96, 0.05), core(0.4, 0.72, 0.05), core(-0.5, 0.44, 0.04), core(-1.5, 0.3, 0.04)], 0.014, tow, { skin: ['chest', 'spine'], seg: 5, steps: 9, hatch: 0.9 });
  });
  // Kopf: Haar unter dem Tuch, Zopf nach vorn über die Schulter, Sommersprossen
  s.keep(() => {
    person(s, FACE); const spot: Paint = { c: '#a9684a', raw: true, noise: 0, ao: false, glow: 0.45 }; s.fine(() => { for (const [x, y] of [[0.1, 0.36], [0.15, 0.33], [0.19, 0.37], [0.13, 0.395], [0.03, 0.39]] as const) for (const g of [1, -1]) mark(s, FACE, [[g * x, y], [g * x + 0.006, y + 0.003]], 0.009, spot, 0.004); });
    hairShell(s, FACE, hair, { line: (a) => lerp(0.8, 0.34, Math.min(1, a / 1.35) ** 1.5) - 0.2 * Math.max(0, a - 1.6), grow: 0.022, n: 11, rib: 0.012, nu: 26, nv: 7 }); for (const g of [1, -1]) tress(s, FACE, hair, [[0.35 * g, 0.78, 0.045], [0.9 * g, 0.62, 0.09], [1.2 * g, 0.42, 0.09], [1.15 * g, 0.24, 0.07]], 0.065, { flat: 0.5 });
    { const at = (u: number, v: number): V3 => { const a = u * 2 * PI, f = 0.5 + 0.5 * Math.cos(a), low = -0.36 + 0.92 * f ** 1.5, e = PI / 2 + (low - PI / 2) * v, r = 1.25 + 0.03 * Math.sin(a * 5 + v * 3) * v; return [c[0] + Math.sin(a) * Math.cos(e) * 0.36 * H * r, c[1] + H * 0.48 + Math.sin(e) * 0.52 * H * r, c[2] + (Math.cos(a) * Math.cos(e) * 0.45 - 0.02) * H * r]; }; s.cloth(at, ochre, { skin: 'head', nu: 22, nv: 6, from: [c[0], c[1] + H * 0.46, c[2]], thick: 0.012, crease: 60, hatch: 0.2, shade: (u, v) => 1 + 0.14 * Math.sin(u * 2 * PI * 5 + v * 3) }); s.tube(Array.from({ length: 17 }, (_, i) => at(i / 16, 0.985)), 0.0135, dye('#b98434'), { skin: 'head', seg: 5, steps: 20, caps: false });
      const k = at(0.5, 0.98); s.ball(k, [0.032, 0.026, 0.026], ochre, { skin: 'head', seg: 7, rows: 4, noOcc: true }); for (const g of [1, -1]) s.horn([k, add(k, [g * 0.05, -0.03, -0.05]), add(k, [g * 0.075, -0.12, -0.05])], 0.03, ochre, { skin: 'head', seg: 5, steps: 4, flat: 0.45, taper: 2, noOcc: true }); }
    { const zs = chainSkin(rig, ['zopf']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], hang: Skin = (_x, y) => { const v = Math.min(1, Math.max(0, (tail[0]![1] - y) / (tail[0]![1] - tail[3]![1]))); return v < 0.03 ? ['head', 1] : zs(0, 0, 0, 0, v); }; plait(s, hair, (t) => curve(tail, t), 0.044, hang, { n: 7, tie: ochre, tuft: 0.07 }); }
    s.tube([[H * 0.375, c[1] + H * 0.5, c[2] + H * 0.14], [H * 0.4, c[1] + H * 0.56, c[2] - H * 0.2]], 0.0115, dye('#f0ead8'), { skin: 'head', seg: 6, steps: 1, noOcc: true });
  });
  // Dechsel: Blatt quer zum Stiel, Schneide zu ihr hin
  s.weapon('R', (k) => { s.tube([[0.0, -0.22, 0], [0.008, -0.05, 0], [-0.006, 0.2, 0], [0.012, 0.42, 0]], (t) => 0.0185 + (t < 0.1 ? 0.006 : 0), wood, { skin: k, seg: 7, steps: 9, flat: 1.2, noOcc: true }); box(s, [0.0, 0.43, 0], [0.034, 0.036, 0.032], steel, k, { hatch: 1.3 }); box(s, [-0.05, 0.435, 0], [0.022, 0.024, 0.022], steel, k, { hatch: 0.4 });
    for (const [x0, x1, p] of [[0.025, 0.155, steel], [0.155, 0.19, edge]] as const) s.plate((u, v) => { const x = lerp(x0, x1, u), q = (x - 0.025) / 0.165; return [x, 0.445 - 0.075 * q ** 1.8, (v - 0.5) * lerp(0.05, 0.135, q ** 0.8)]; }, p, { skin: k, nu: 4, nv: 2, trim: 0.06, side: 1, thick: 0.01, inner: true, noOcc: true, hatch: 0.6 }); });
  return { key: 'npc_swantje', geometry: s.finish({ ao: 0.85 }), rig, style: 'sword', height: 1.82, tip: [0, 0, 0.45], gait: { sway: 1.15, bob: 1, swing: 0.7, swingR: 0.35 }, opts: { wide: 0.05, toeOut: 0.3 }, extra: (x) => live(x, { seed: 5.2, smile: 0.5, beam: 0.95, lids: 0.08, brows: 0.25, tilt: 0.2, gaze: 1.1 }),
    rest: [
      gest(4, ...stay({ u: 0.6, R: [0.08, -0.16, 0.6], dR: [0.75, 0.6, 0.2], L: [0.12, -0.26, 0.56], dL: [-0.6, 0.4, 0.5], head: [0.26, 0.04, 0.06], chest: [0.05, 0, 0] }, 1.6, { L: [0.2, -0.2, 0.56], head: [0.24, 0.08, -0.06] }), { u: 2.1, R: [-0.06, -0.06, 0.62], dR: [0.3, 0.9, 0.3], head: [0.1, -0.05, -0.12] }, { u: 2.7, R: [-0.24, -0.5, 0.5], L: [0.32, -0.6, 0.3], head: [-0.03, 0.05, 0] }), // prüft mit dem Daumen die Schneide
      gest(3.4, { u: 0.5, L: [0.24, 0.1, 0.36], dL: [-0.3, 0.9, 0], head: [0.06, -0.1, 0.08] }, ...stay({ u: 0.85, L: [0.04, 0.3, 0.36], dL: [-0.8, 0.5, 0], head: [0.16, -0.05, 0.1] }, 1.3, { L: [-0.08, 0.3, 0.38], head: [0.16, 0.1, 0.02] }), { u: 1.8, L: [0.36, -0.4, 0.36], head: [-0.1, 0, 0], chest: [-0.08, 0, 0] }, { u: 2.4, chest: [-0.04, 0, 0], head: [0, 0.1, 0] }), // wischt sich mit dem Unterarm die Stirn
      gest(4.2, ...stay({ u: 0.7, L: [0.4, -0.02, 0.76], dL: [0, 0.6, 0.8], head: [-0.04, 0.16, 0.14], chest: [0, 0.1, 0.03], hip: [0.03, -0.03, 0.03] }, 1.5, { head: [-0.04, 0.1, 0.22] }), ...stay({ u: 2, L: [0.12, 0.0, 0.76], head: [0, 0.0, -0.1] }, 2.6, { L: [0.1, -0.1, 0.74] }), { u: 3.2, L: [0.32, -0.56, 0.34], head: [0.12, 0.05, 0] }), // peilt über den Daumen, ob der Steg gerade ist
    ],
    ...poised({ hip: [0.025, -0.025, 0], hipR: [0, 0.1, -0.03], spine: [-0.03, -0.02, 0.02], chest: [-0.03, -0.03, 0.02], head: [0.03, -0.05, 0.03], R: [-0.24, -0.56, 0.44], dR: [0.12, 0.72, 0.6], L: [0.42, -0.5, -0.02], dL: [-0.8, -0.1, 0.5], fR: [-0.04, 0, -0.03], fL: [0.05, 0, 0.08] }, { R: [-0.28, -0.34, 0.6], dR: [0.2, 0.7, 0.6], head: [-0.04, 0.02, -0.04], chest: [-0.05, 0.05, 0] }, 3, { L: [0.4, -0.3, 0.52], dL: [0.2, 0.3, 0.9], R: [-0.24, -0.44, 0.56], head: [0.06, 0.02, 0.05] }) };
};
