/** Der Wanderhändler: krumm unter einem turmhohen Rucksack mit Teppichen, Töpfen, zwei Laternen und einem Käfig voll Falterlicht; rostroter Zipfelhut mit Glöckchen, petrolfarbener Schal, Knotenstab. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Ring } from '../core/sculpt';
import { boot, fist, glow, torso } from '../parts/body';
import { dye, eased, fullBeard, hairOf, hairShell, live, moustache, person, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, cowl, skirt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { PI, add, box, hat, hoop, iron, lantern, lathe, lerp, poised, scroll, sleeve, trouser, trunk } from './npcs_parts';

const WARM = glow('#ffc266', 0.9), MOTH = glow('#8fe8c8', 0.85), SOLE = dye('#241a16');
const FACE: Person = { tone: '#cf9871', deep: '#84513c', warm: '#c9664c', iris: '#a8742f', rim: '#3a2414', brow: '#ded8ca', lips: '#a2614f', lipLow: '#b0705c', age: 1, own: 0.5,
  build: { wide: 0.03, jaw: 0.02, nose: [1.65, 1.6, 0.6], ridge: 0.6, cheek: 1.2, gaunt: 0.4, open: 0.8, eyeTilt: -0.05, bare: true, lidOut: 0.006, lip: 0.8, browW: 1.7, browTilt: -0.4, browUp: 0.012 } };

export const merchant: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.195, hipW: 0.11, spine: 0.13, chest: 0.17, neckH: 0.21, neck: 0.065, head: 0.255, armU: 0.28, armL: 0.265, legU: 0.41, legL: 0.4 })), h = rig.body.hipH, n = rig.at('neck'), c = rig.at('head'), H = rig.body.head;
  const coat = { name: 'coat', y0: h + 0.05, y1: 0.24, r0: [0.16, 0.14] as [number, number], r1: [0.27, 0.27] as [number, number], n: 7, segs: 3, az: [0.25, 2 * PI - 0.25] as [number, number] }, cc = skirtChains(rig, coat);
  const hookL: V3 = [0.38, 1.62, -0.2], hookR: V3 = [-0.34, 1.48, -0.16]; for (const [k, p] of [['lampa', hookL], ['lampb', hookR]] as const) rig.chain(k, 'chest', [p, add(p, [0, -0.2, 0])], { stiff: 0.02, gravity: 9, drag: 1.2, collide: false }); faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.88)), form = { chest: 0.98, waist: 1.2, depth: 1.08, belly: 0.4 }, core = trunk(s, form);
  const olive = dye('#7c7350', '#575138', { noise: 0.28 }), ochre = dye('#c58c40', '#8f6028', { noise: 0.2 }), sack = dye('#c4ab7e', '#8f7a56', { noise: 0.3 }), lth = dye('#5d412f', '#3e2b20', { noise: 0.24 }), teal = dye('#3f8280', '#2b5c5e', { noise: 0.2 }), cream = dye('#efe0ba', '#c4b083'), wd = dye('#a0733f', '#6e4d2b', { noise: 0.3 }), copper = plateOf('#cf7f4a', '#8a4e2a'), grey = hairOf('#c8c2b4', '#f0eadc'), brass = plateOf('#d9ab4f', '#96692c'), rust = dye('#a35a38', '#743c25'), thread: Paint = { c: '#efe0ba', raw: true, noise: 0, ao: false };
  const tanGlove = dye('#8f6a45', '#66492e', { noise: 0.24 });
  torso(s, olive, form); s.both(() => { trouser(s, dye('#6b6258', '#4a433e'), { r: 1.02 }); boot(s, lth, { shaft: 0.42, size: 1.16, sole: SOLE, cuff: rust }); sleeve(s, olive, { r0: 0.08, r1: 0.062, puff: 0.12, cuff: ochre, cuffLen: 0.09, cuffR: 0.016 }); fist(s, tanGlove, { size: 1.05 }); });
  skirt(s, cc, olive, { ...coat, folds: 0.9, foldN: 7, nu: 17, nv: 5, wear: 0.12, edge: ochre, hem: ochre, bulge: 0.14 }); belt(s, lth, { y: h + 0.07, r: [0.17, 0.16], h: 0.028, buckle: brass, pouch: ochre, pouches: 1 });
  // Schulterkragen und dicker Schal, ein Ende hängt vorn herab
  cowl(s, ochre, { w: 1.25, drop: 0.24, h: 0.05, edge: cream });
  const wind = (rings: readonly (readonly [y: number, r: number])[], thick: number) => {
    for (const [y, r] of rings) {
      const pts: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2 * PI; pts.push([Math.sin(a) * r * 1.08, n[1] + y + 0.014 * Math.sin(a * 3 + y * 40), Math.cos(a) * r]); }
      s.tube(pts, thick, teal, { skin: ['chest', 'neck'], seg: 5, steps: 11, caps: false });
    }
  };
  wind([[0.03, 0.1], [-0.02, 0.122]], 0.038);
  // Über dem weiten Schal der Modelldatei: zwei Lagen eng um den Hals
  s.plug(() => wind([[0.03, 0.098], [-0.025, 0.125], [-0.07, 0.14]], 0.042));
  s.cloth((u, v) => [0.06 + (u - 0.5) * 0.12, n[1] - 0.02 - v * 0.36, 0.14 + 0.07 * Math.sin(v * 2.4)], teal, { skin: ['chest', 'spine'], nu: 3, nv: 5, side: -1, hem: cream, hemW: 0.18, wear: 0.12, thick: 0.014 });
  // Kopf: vorn aufgebogener Spitzhut lässt das Gesicht frei
  s.keep(() => {
    person(s, FACE); hairShell(s, FACE, grey, { line: (a) => lerp(0.82, 0.34, Math.min(1, a / 1.4) ** 1.5), grow: 0.05, n: 9, rib: 0.022, nu: 22, nv: 5 }); s.both((g) => { for (const [a, y] of [[1.2, 0.18], [1.7, 0.08], [2.3, 0.04]] as const) tress(s, FACE, grey, [[a - 0.1, 0.6, 0.05], [a, 0.42, 0.1], [a + 0.1 * g, y + 0.08, 0.14], [a + 0.2, y, 0.19]], 0.1); }); fullBeard(s, FACE, grey, { len: 0.17, n: 8, r: 0.125, belly: 0.055, taper: 0.55, curl: 0.02 }); moustache(s, FACE, grey, { len: 1.5, r: 0.07, droop: 0.5 });
    hat(s, rust, { r: 0.12, y: 0.74, rot: [-0.24, 0, 0.07], nu: 22, edge: lth, brim: (a) => [0.29 + 0.02 * Math.sin(a * 3) - 0.03 * Math.cos(a), -0.035 + 0.045 * Math.max(0, Math.cos(a)) + 0.018 * Math.sin(a * 5)], crown: [{ p: [0, -0.02, 0], r: 0.12 }, { p: [0, 0.05, 0], r: [0.108, 0.112] }, { p: [0.012, 0.12, -0.01], r: [0.08, 0.086] }, { p: [0.034, 0.19, -0.035], r: [0.05, 0.054] }, { p: [0.08, 0.225, -0.085], r: [0.028, 0.03] }, { p: [0.12, 0.2, -0.13], r: 0.01 }], band: teal, bandY: [0.014, 0.024, 0.124] });
    { const q: V3 = [0.12, c[1] + H * 0.74 + 0.17, c[2] - 0.125]; s.ball(q, 0.022, brass, { skin: 'head', seg: 8, rows: 5, noOcc: true }); } s.patch((u, v) => { const a = -0.5 + (u - 0.5) * 0.9, r = 0.118 - v * 0.03; return [Math.sin(a) * r - 0.006, c[1] + H * 0.74 + 0.05 + (1 - v) * 0.055, c[2] + Math.cos(a) * r + 0.028]; }, [0.5, 0.5], [[0, 0], [0, 1], [1, 1], [1, 0]], teal, { skin: 'head', from: [0, c[1] + H, c[2]], lift: 0.004 }); // Glöckchen am Zipfel, Flicken
  });
  s.keep(() => {
    // ---- Rucksack: Traggestell, Sack, Aufbauten
    const pk = 'chest', bz = -0.36, y0 = 0.86;
    s.both(() => { s.tube([[0.2, y0 - 0.02, -0.17], [0.205, 1.3, -0.17], [0.19, 1.98, -0.24]], 0.018, wd, { skin: pk, seg: 5, steps: 3 }); s.tube([core(0.55, 0.98, 0.05), core(0.62, 0.7, 0.045), core(1.2, 0.42, 0.04), [0.2, h + 0.16, -0.15]], 0.021, lth, { skin: ['chest', 'spine'], seg: 5, steps: 6, flat: 1.7 }); });
    const lump = (a: number, q: number) => 1 + 0.14 * (noise3(Math.cos(a) * 2 + 5, q * 4, Math.sin(a) * 2) - 0.5) + 0.03 * Math.sin(a * 6 + q * 5);
    s.loft(([[0, 0.16, 0.11], [0.06, 0.235, 0.17], [0.25, 0.268, 0.2], [0.42, 0.25, 0.185], [0.56, 0.262, 0.19], [0.7, 0.225, 0.165], [0.78, 0.13, 0.1], [0.8, 0.05, 0.05]] as const).map(([y, a, b]): Ring => ({ p: [y * 0.03, y0 + y, bz], r: [a, b], n: 3, f: (q) => lump(q, y) })), sack, { skin: pk, seg: 12, caps: true, crease: 55, flat: true, hatch: 0.2, shade: (a, v) => 1 + 0.12 * Math.sin(a * 6 + v * 4) });
    for (const y of [0.17, 0.5]) s.loft([-0.02, 0.02].map((d): Ring => ({ p: [0, y0 + y + d, bz], r: [0.278, 0.209], n: 3 })), lth, { skin: pk, seg: 12, flat: true, crease: 40, noOcc: true });
    for (const x of [0.12, -0.12]) { s.tube([[x, y0 + 0.02, bz - 0.17], [x, y0 + 0.28, bz - 0.218], [x, y0 + 0.56, bz - 0.208], [x, y0 + 0.78, bz - 0.09]], 0.015, lth, { skin: pk, seg: 5, steps: 5, flat: 0.5 }); box(s, [x, y0 + 0.34, bz - 0.218], [0.027, 0.029, 0.009], brass, pk); }
    s.cloth((u, v) => [-0.05 + u * 0.16, y0 + 0.47 - v * 0.17 - 0.02 * u, bz - 0.224 - 0.004 * Math.sin(u * 3)], teal, { skin: pk, nu: 3, nv: 2, from: [0, y0 + 0.4, bz], thick: 0.004, hatch: 1.3, noOcc: true });
    for (const [y, z, r, l, p, t] of [[0.84, -0.43, 0.08, 0.36, ochre, cream], [0.85, -0.28, 0.072, 0.31, teal, brass], [0.965, -0.36, 0.068, 0.27, cream, ochre]] as const) s.at([0.02, y0 + y, z], [0, 0.05 * l, PI / 2 + (r - 0.07) * 6], 1, () => {
      s.loft([-1, -0.97, 0.97, 1].map((q): Ring => ({ p: [0, q * l, 0], r: r * (Math.abs(q) === 1 ? 0.85 : 1) })), p, { skin: pk, seg: 7, caps: true, crease: 50, hatch: 1.4 });
      for (const q of [-0.82, 0.82]) s.loft([-0.025, 0.025].map((d): Ring => ({ p: [0, q * l + d, 0], r: r * 1.03 })), t, { skin: pk, seg: 7, crease: 50, noOcc: true }); for (const q of [-0.42]) s.loft([-0.013, 0.013].map((d): Ring => ({ p: [0, q * l + d, 0], r: r * 1.12 })), lth, { skin: pk, seg: 7, crease: 50, noOcc: true }); });
    // Kiste, Töpfe, Schriftrollen, Schirm
    box(s, [0, y0 - 0.1, bz - 0.01], [0.21, 0.085, 0.13], wd, pk, { hatch: 0.05, occ: true }); for (const x of [0.15, -0.15]) box(s, [x, y0 - 0.1, bz - 0.01], [0.021, 0.09, 0.135], iron, pk); box(s, [0, y0 - 0.07, bz - 0.142], [0.03, 0.034, 0.009], brass, pk);
    const pot = (p: V3, k: number, rot: V3, pa: typeof copper) => lathe(s, p, [[0.03, -0.075], [0.072, -0.06], [0.086, -0.02], [0.074, 0.035], [0.056, 0.05], [0.07, 0.068], [0.045, 0.04]], pa, pk, { rot, k, seg: 7, caps: 'start', inner: true });
    pot([0.33, 1.1, bz + 0.03], 1.2, [0.3, 0, -0.5], copper); pot([-0.31, 1.0, bz - 0.04], 0.95, [-0.4, 0, 0.8], iron);
    for (const [x, z, l, t] of [[-0.2, -0.5, 0.22, 0.1], [-0.14, -0.53, 0.16, 0.0]] as const) scroll(s, [x, y0 + 0.8, z], 0.03, l, pk, { rot: [-0.15, 0, t], tie: teal });
    s.tube([[0.25, y0 + 0.16, bz - 0.13], [0.27, y0 + 0.78, bz - 0.12]], (t) => 0.013 + 0.033 * Math.sin(t * PI) ** 0.6, teal, { skin: pk, seg: 6, steps: 4 }); hoop(s, [0.272, y0 + 0.84, bz - 0.105], [0.026, 0.05], 0.011, wd, pk, { arc: [-PI, PI * 0.6], n: 6 });
    for (const [k, p, z] of [['lampa', hookL, 1.55], ['lampb', hookR, 1.2]] as const) { const g = Math.sign(p[0]); s.tube([[g * 0.17, p[1] + 0.02, -0.24], [g * 0.28, p[1] + 0.075, -0.22], [p[0], p[1] + 0.05, p[2]], [p[0], p[1] - 0.005, p[2]]], 0.014, iron, { skin: pk, seg: 4, steps: 5, noOcc: true }); lantern(s, p, z, iron, WARM, k + '0'); }
    // Käfig mit Leuchtfalter ganz oben, Flicken auf dem Sack, Preisschilder an der Ware
    s.at([-0.13, y0 + 1.07, bz], [0, 0.3, 0.05], 1, () => { lathe(s, [0, 0, 0], [[0.085, -0.012], [0.092, 0], [0.085, 0.012]], brass, pk, { seg: 10 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI, x = Math.sin(a), z = Math.cos(a); s.tube([[x * 0.082, 0.01, z * 0.082], [x * 0.084, 0.1, z * 0.084], [x * 0.055, 0.17, z * 0.055], [0, 0.198, 0]], 0.0058, brass, { skin: pk, seg: 4, steps: 5, noOcc: true }); } hoop(s, [0, 0.215, 0], 0.02, 0.006, brass, pk, { n: 8 }); s.gem([0, 0.085, 0], 0.024, 0.036, MOTH, { skin: pk, noOcc: true, line: false }); for (const g of [1, -1]) s.gem([g * 0.03, 0.1, 0.008], 0.022, 0.034, MOTH, { skin: pk, noOcc: true, line: false, rot: [0, 0, g * -0.9], waist: 0.3 }); });
    for (const [a, y, p] of [[2.6, 0.24, rust], [3.6, 0.5, ochre]] as const) { const f = (u: number, v: number): V3 => { const q = a + (u - 0.5) * 0.5, e = 2 / 3, sa = Math.sin(q), ca = Math.cos(q); return [Math.sign(sa) * Math.abs(sa) ** e * 0.272, y0 + y + (0.5 - v) * 0.15, bz + Math.sign(ca) * Math.abs(ca) ** e * 0.206]; }; s.cloth(f, p, { skin: pk, nu: 3, nv: 2, from: [0, y0 + y, bz], thick: 0.004, noOcc: true, hatch: 1.3 }); s.fine(() => { for (let i = 0; i < 5; i++) for (const v of [0.02, 0.98]) s.crack(f, [[0.1 + i * 0.2, v - 0.09], [0.1 + i * 0.2, v + 0.09]], 0.0035, thread, { skin: pk, from: [0, y0 + y, bz], lift: 0.01, even: true }); }); }
    for (const [x, y, z, t] of [[0.36, 1.0, bz + 0.08, 0.2], [-0.33, 0.92, bz + 0.02, -0.3], [0.24, y0 - 0.06, bz + 0.12, 0.1]] as const) { s.tube([[x, y + 0.06, z], [x, y, z]], 0.003, cream, { skin: pk, seg: 4, steps: 1, noOcc: true, line: false }); box(s, [x, y - 0.024, z], [0.022, 0.028, 0.004], cream, pk, { rot: [0, 0.4, t], taper: 0.7, hatch: 0 }); }
  });
  // Knotenstab
  s.weapon('R', (k) => { s.tube([[0, -0.95, 0], [0.012, -0.5, 0.01], [-0.008, 0, 0], [0.016, 0.35, 0.0], [-0.01, 0.6, 0.01], [0.07, 0.76, 0.01], [0.14, 0.68, 0.0], [0.09, 0.58, 0]], (t) => 0.022 + 0.006 * Math.sin(t * 31) + 0.006 * t, wd, { skin: k, seg: 5, steps: 12, noOcc: true }); lathe(s, [0, -0.93, 0], [[0.012, -0.03], [0.028, -0.02], [0.028, 0.03]], iron, k, { seg: 6 }); lathe(s, [0.004, 0.1, 0], [[0.024, -0.06], [0.032, -0.04], [0.032, 0.04], [0.024, 0.06]], teal, k, { seg: 6 }); });
  return { key: 'npc_merchant', geometry: s.finish({ ao: 0.85 }), rig, style: 'staff', height: 1.95, bound: 2.4, tip: [0, 0, 0.7], gait: { sway: 1.5, bob: 1.2, swing: 0.3, swingR: 0.2, stride: 0.75, lean: 0.4 }, opts: { reach: 0 }, extra: (x) => live(x, { seed: 8.6, smile: 0.35, beam: 0.7, lids: 0.24, brows: 0.3, tilt: 0.3 }),
    ...poised({ hip: [0, -0.07, -0.06], hipR: [0.1, -0.05, 0], spine: [0.2, 0, 0.02], chest: [0.14, 0.03, 0.03], head: [-0.36, 0.04, 0.05], R: [-0.36, -0.3, 0.62], dR: [-0.06, 0.93, -0.34], L: [0.0, -0.4, 0.4], dL: [-0.5, 0.6, 0.3], fR: [-0.03, 0, -0.02], fL: [0.03, 0, 0.12] }, { L: [0.3, -0.2, 0.62], dL: [0.2, 0.6, 0.8], spine: [0.28, 0.06, 0.02], head: [-0.42, -0.04, -0.06] }, 2.8, { L: [0.16, -0.3, 0.6], head: [-0.26, -0.04, -0.08] }) };
};
