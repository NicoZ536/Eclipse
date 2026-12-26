/** Schneegänger: erfrorener Reisender, gegen einen Wind gebeugt, der längst nicht mehr weht. Mantel und Schal stehen noch in der letzten Bö, der rechte Arm steckt in einem Eiskeil, auf dem Rücken trägt er Bündel und Schneeschuh. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import type { Key } from '../anim/pose';
import { armFrame, cloth, foreFrame, leather } from '../parts/body';
import { chainSkin, skirt, skirtChains } from '../parts/gear';
import { hand } from './enemies_b_bits';
import { rift } from './enemies_a_util';
import { DARK, FROST, PI, bump, icicles, lean, lerp, shard, tuft } from './enemies_c_bits';

const T: Skin = ['hips', 'spine', 'chest'], RAW = { raw: true, noise: 0.3 };
const COAT = cloth('#4a5873', '#6d8199', RAW), LINING = cloth('#5d6f8b', '#a9c0d0', RAW), HIDE = leather('#6d675f', '#53504f', RAW), SCARF = cloth('#b0935a', '#cdbb8d', { ...RAW, noise: 0.2 }), ROLL = cloth('#8a8577', '#6d6a63', RAW), FUR = leather('#66666c', '#a3a8ad', RAW), WOOL = cloth('#5f6672', '#4a505d', RAW), ROPE = leather('#b7a67e', undefined, RAW), WOOD = leather('#8d7455', '#a78c67', RAW);
/** Beugung des Oberkörpers im Stand */ const BENT = 0.86;
const up = (x: number, y: number, z: number) => lean(BENT, x, y, z);

export function rimeWalker(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.4, legL: 0.4, ankle: 0.08, shW: 0.2, hipW: 0.1, neckH: 0.2, neck: 0.08, head: 0.25, armU: 0.3, armL: 0.29 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  // Mantelschöße: vorn offen, hinten vom Wind aufgeworfen und so gefroren
  const coat = { y0: H + 0.05, y1: 0.3, r0: [0.185, 0.165] as [number, number], r1: [0.3, 0.42] as [number, number], n: 5, segs: 2, name: 'coat', az: [0.75, 2 * PI - 0.5] as [number, number] }, cn = skirtChains(rig, { ...coat, stiff: 0.22, drag: 5, gravity: 3 });
  rig.bone('x_scarf', 'chest', [0.07, sh + 0.07, -0.06]);
  const s = new Sculpt(rig, detail);
  const Y = (t: number) => H + (sh - H) * t;
  s.loft([[-0.12, 0.16, 0.14], [0.08, 0.18, 0.16], [0.3, 0.165, 0.145], [0.62, 0.205, 0.16], [0.88, 0.205, 0.135], [1.08, 0.12, 0.09], [1.18, 0.06, 0.06]].map(([t, x, z]) => ({ p: [0, Y(t!), 0] as V3, r: [x!, z!] as [number, number], n: 2.3 })), COAT, { skin: T, seg: 10, flat: true, crease: 60, hatch: 0.1, shade: (a, v) => 1 - 0.3 * bump(a, PI / 2 - 0.3, 0.1) - 0.2 * bump(v, 0.2, 0.05) });
  const hem = skirt(s, cn, COAT, { ...coat, hem: FROST.rime, hemRows: 3, wear: 0.2, folds: 1.2, foldN: 6, nu: 12, nv: 4, bulge: 0.05 });
  const sk = chainSkin(rig, cn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
  icicles(s, FROST.ice, (t) => hem.fn(t, 0.87), 9, 0.24, 0.026, (t: number): Skin => () => sk(0, 0, 0, t, 0.95), [0, -0.96, -0.28], 1); // Zapfen am Saum
  s.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.19, H + 0.06 + 0.012 * Math.sin(a * 2), Math.cos(a) * 0.17] as V3; }), 0.02, ROPE, { skin: ['hips', 'spine'], seg: 4, steps: 8, caps: false });
  legs(s); mantle(s, sh); arms(s); face(s); s.keep(() => pack(s, sh)); scarf(s, sh);
  const xs = rig.id('x_scarf');
  return {
    key: 'rime_walker', geometry: s.finish(), rig, style: 'claw', height: 1.6, bound: 1.7, size: 1.02, dissolve: '#a9d8f0', tip: [0, -0.62, 0], opts: { toeOut: 0.22, wide: 0.04 }, gait: { swing: 0.25, swingR: 0.35, lean: 0.9, sway: 1.4, stride: 0.8, bob: 1.1 },
    stance: { hip: [0, -0.1, -0.02], hipR: [0.2, 0.14, 0.03], spine: [0.36, -0.04, 0.05], chest: [0.3, 0.04, 0.03], head: [-0.86, -0.1, -0.1], R: lean(BENT, -0.42, -0.82, 0.12), dR: [-1, 0, 0.1], L: lean(BENT, -0.12, -0.12, 0.62), dL: [-0.7, 0.4, 0.6], fR: [-0.03, 0, -0.2, 0.15], fL: [0.03, 0, 0.16] },
    clips: { attack1: { k: hew, o: { strike: true, heft: 0.7 } }, slam: { k: drive, o: { strike: true, heft: 1 } } },
    extra: (c) => { const q = c.S.q[xs]!, a = 0.03 * Math.sin(c.t * 7.3) * (0.4 + c.speed); q.x += a; q.normalize(); }, // steif gefroren, er zittert nur
  };
}
/** Hieb: der Eiskeil hängt schwer, er schleudert ihn aus der Hüfte schräg über die Schulter vor sich nieder */
const hew: Key[] = [
  { u: 0.5, hip: [-0.03, -0.12, -0.08], hipR: [0.14, -0.3, 0], spine: [0.2, -0.24, -0.08], chest: [0.1, -0.34, -0.08], head: [-0.3, 0.6, 0], R: [-0.72, -0.1, -0.34], L: [0.24, -0.4, 0.6], fL: [0.03, 0, 0.12], fR: [-0.04, 0, -0.22, 0.1] },
  { u: 0.86, hip: [-0.05, -0.12, -0.12], hipR: [0.06, -0.42, 0], spine: [0.02, -0.34, -0.12], chest: [-0.08, -0.5, -0.12], head: [-0.05, 0.9, 0], R: [-0.62, 0.62, -0.42], L: [0.36, -0.2, 0.7], fL: [0.03, 0.08, 0.1, -0.2] },
  { u: 0.97, hip: [0, -0.12, 0.04], hipR: [0.18, 0, 0], spine: [0.2, -0.1, 0], chest: [0.1, -0.2, 0], R: [-0.62, 0.42, 0.62], fL: [0.05, 0.02, 0.36] },
  { u: 1.06, hip: [0.02, -0.18, 0.14], hipR: [0.3, 0.24, 0], spine: [0.34, 0.16, 0.04], chest: [0.24, 0.16, 0.04], head: [-0.56, -0.3, 0], R: lean(0.88, -0.1, -0.42, 0.9), L: [0.5, -0.4, 0.1], fL: [0.05, 0, 0.4], fR: [-0.05, 0, -0.26, 0.35] },
  { u: 1.36, hip: [0.03, -0.22, 0.18], hipR: [0.36, 0.34, 0.03], spine: [0.42, 0.3, 0.06], chest: [0.32, 0.4, 0.08], head: [-0.7, -0.6, 0], R: lean(1.1, 0.34, -0.78, 0.52), L: [0.6, -0.3, -0.24], fR: [-0.05, 0, -0.28, 0.6] },
  { u: 2, hip: [0.02, -0.2, 0.12], hipR: [0.32, 0.24, 0.03], spine: [0.42, 0.16, 0.06], chest: [0.34, 0.24, 0.06], head: [-0.7, -0.4, 0], R: lean(1.08, 0.1, -0.86, 0.4), L: [0.44, -0.4, 0.2], fL: [0.05, 0, 0.38], fR: [-0.05, 0, -0.28, 0.4] },
];
/** Rammstoß: er richtet sich krachend auf, umfasst den Keil und wirft sein ganzes Gewicht in den Boden */
const drive: Key[] = [
  { u: 0.4, hip: [0, -0.2, -0.06], hipR: [0.3, 0, 0], spine: [0.4, 0, 0], chest: [0.3, 0, 0], head: [-0.7, 0, 0], R: lean(1, -0.16, -0.7, 0.4), L: lean(1, 0.16, -0.6, 0.44) },
  { u: 0.76, hip: [0, 0.0, -0.12], hipR: [-0.12, -0.1, 0], spine: [-0.14, -0.06, 0], chest: [-0.24, -0.1, 0], head: [0.1, 0.1, 0], R: [-0.24, 0.78, 0.0], L: [0.1, 0.74, 0.3], fR: [-0.07, 0, -0.24, 0.4], fL: [0.07, 0.06, 0.1, -0.2] },
  { u: 0.88, hip: [0, 0.01, -0.12], hipR: [-0.16, -0.12, 0], spine: [-0.18, -0.08, 0], chest: [-0.3, -0.12, 0], head: [0.16, 0.1, 0], R: [-0.24, 0.84, -0.12], L: [0.1, 0.78, 0.2], root: [0, 0, 0, 0.06, 0] },
  { u: 0.98, hip: [0, -0.08, 0.02], hipR: [0.14, 0, 0], spine: [0.14, 0, 0], chest: [0.04, 0, 0], head: [-0.2, 0, 0], R: [-0.16, 0.58, 0.72], L: [0.12, 0.5, 0.7], root: [0, 0, 0, 0.05, 0] },
  { u: 1.06, hip: [0, -0.3, 0.12], hipR: [0.4, 0.05, 0], spine: [0.44, 0.05, 0], chest: [0.3, 0.05, 0], head: [-0.64, 0, 0], R: lean(1.14, -0.1, -0.66, 0.66), L: lean(1.14, 0.12, -0.52, 0.62), fR: [-0.1, 0, -0.3, 0.45], fL: [0.09, 0, 0.36], root: [0, 0, 0, 0, 0] },
  { u: 1.3, hip: [0, -0.38, 0.13], hipR: [0.46, 0.05, 0], spine: [0.5, 0.05, 0], chest: [0.36, 0.05, 0], head: [-0.8, 0, 0], R: lean(1.32, -0.1, -0.74, 0.6), L: lean(1.32, 0.14, -0.6, 0.56) },
  { u: 1.95, hip: [0, -0.34, 0.1], hipR: [0.42, 0, 0], spine: [0.46, 0, 0], chest: [0.34, 0, 0], head: [-0.76, 0, 0], R: lean(1.22, -0.1, -0.74, 0.58), L: lean(1.22, 0.14, -0.6, 0.5), fR: [-0.1, 0, -0.3, 0.45], fL: [0.09, 0, 0.36] },
  { u: 2.3, hip: [0, -0.2, 0], chest: [0.2, -0.16, 0.1], R: lean(1, -0.3, -0.8, 0.3), root: [0, 0, 0, 0, 0] },
];
function legs(s: Sculpt) {
  const l = s.rig.at('legL'), k = s.rig.at('shinL'), f = s.rig.at('footL');
  s.both((sd) => {
    s.loft([{ p: [l[0] * 0.9, l[1] + 0.04, 0], r: [0.09, 0.1] }, { p: [l[0], l[1] - 0.16, 0], r: [0.092, 0.1] }, { p: [k[0], k[1], 0.005], r: [0.066, 0.072] }, { p: [k[0], k[1] - 0.14, -0.01], r: [0.064, 0.072] }], WOOL, { skin: ['legL', 'shinL'], seg: 7, flat: true, crease: 60, hatch: 0.1 });
    // Fellstiefel, mit Strick gewickelt, bis zur Wade verreift
    s.loft([{ p: [f[0], k[1] - 0.1, -0.012], r: [0.07, 0.078] }, { p: [f[0], k[1] - 0.13, -0.012], r: [0.088, 0.096] }, { p: [f[0], f[1] + 0.06, 0], r: [0.062, 0.07] }, { p: [f[0], 0.075, 0.03], r: [0.064, 0.1] }, { p: [f[0], 0.02, 0.05], r: [0.07, 0.14], n: 2.6 }, { p: [f[0], 0, 0.05], r: [0.066, 0.135], n: 2.6 }], FUR, { skin: ['shinL', 'footL'], seg: 8, flat: true, crease: 45 });
    icicles(s, FROST.ice, (t) => { const a = t * 5 + (sd > 0 ? 0.6 : 1.4); return [f[0] + Math.sin(a) * 0.085, k[1] - 0.12, -0.012 + Math.cos(a) * 0.094]; }, 4, 0.1, 0.017, 'shinL', [0, -1, 0], sd);
  });
}
/** Schulterkragen des Reisemantels: links hat ihn die Bö hochgeschlagen, dort steht er als Eisplatte ab */
function mantle(s: Sculpt, sh: number) {
  const fn = (u: number, v: number): V3 => { const a = lerp(0.35, 2 * PI - 0.35, u), lift = bump(a, 1.9, 0.75), r = lerp(0.1, 0.285 + 0.1 * lift, v ** 0.8) * (1 + 0.05 * Math.sin(a * 6) * v); return [Math.sin(a) * r, sh + 0.12 - v ** 1.4 * (0.3 + 0.08 * Math.cos(a + 0.8)) + lift * 0.2 * v * v, Math.cos(a) * r * 0.8 - 0.01]; };
  const sk = (x: number, _y: number, _z: number, _u: number, v: number): (string | number)[] => { const w = 0.5 * Math.min(1, Math.max(0, (Math.abs(x) - 0.12) / 0.14)) * v; return ['chest', 1 - w, x > 0 ? 'armL' : 'armR', w]; };
  s.cloth(fn, LINING, { skin: sk, nu: 14, nv: 4, from: [0, sh - 0.12, 0], hem: FROST.rime, hemRows: 2, hemW: 0.09, wear: 0.24, thick: 0.02, hatch: 0.1, shade: (u, v) => 1 + 0.25 * Math.sin(u * 32) * v });
  icicles(s, FROST.ice, (t) => fn(lerp(0.1, 0.92, t), 0.94), 7, 0.15, 0.021, sk as Skin, up(0, -1, -0.1), 2);
}
function arms(s: Sculpt) {
  const L = s.rig.body.armL, U = s.rig.body.armU;
  s.both((sd) => armFrame(s, () => s.loft([{ p: [-0.05, 0.03, 0], r: 0.05 }, { p: [0, -0.02, 0], r: [0.078, 0.084] }, { p: [0, -U * 0.6, 0], r: [0.066, 0.07] }, { p: [0, -U * 1.02, 0], r: [0.058, 0.06] }, ...(sd > 0 ? [{ p: [0, -U - L * 0.5, 0] as V3, r: [0.062, 0.068] as [number, number] }, { p: [0, -U - L * 0.86, 0] as V3, r: [0.078, 0.09] as [number, number] }] : [])], COAT, { skin: ['shL', 'armL', 'foreL'], seg: 7, crease: 60, caps: 'start', hatch: 0.1 })));
  foreFrame(s, () => icicles(s, FROST.ice, (t) => [0.01, -L * 0.84, lerp(-0.08, 0.06, t)], 3, 0.13, 0.02, 'foreL', [0.4, -0.75, -0.5], 0.4)); hand(s, HIDE, { k: 1.1, fat: 1.3, open: true });
  // Rechts: der Unterarm steckt in einem gewachsenen Eiskeil, seitlich brechen Nebensplitter aus
  s.keep(() => s.right(() => foreFrame(s, () => {
    const o = { skin: 'foreL', seg: 6, crease: 9, hatch: 0.1 } as const, w: [number, number, number, number, number][] = [[0.07, 0.05, 0.06, 0, 0], [-0.02, 0.085, 0.1, 0, 0.005], [-0.24, 0.092, 0.15, 0.006, 0.02], [-0.5, 0.066, 0.115, -0.004, 0.012], [-0.74, 0.036, 0.066, -0.01, 0], [-0.92, 0.003, 0.004, -0.016, -0.03]];
    s.loft(w.map(([y, a, b, x, z], i) => ({ p: [x, y, z] as V3, r: [a, b] as [number, number], f: (q: number) => 1 + 0.13 * Math.cos(q * 2 + i * 1.3) })), FROST.ice, o);
    for (const [a, b, r, p] of [[[0.05, -0.02, -0.05], [0.19, 0.24, -0.16], 0.055, FROST.deep], [[0.02, -0.1, 0.09], [0.1, 0.12, 0.27], 0.045, FROST.ice], [[-0.03, -0.24, -0.11], [-0.03, -0.5, -0.25], 0.045, FROST.deep], [[0.04, -0.3, 0.1], [0.08, -0.62, 0.2], 0.04, FROST.deep]] as [V3, V3, number, Paint][]) shard(s, p, a, b, r, 'foreL');
    rift(s, (u, v) => { const a = lerp(-1.1, 1.1, u), r = lerp(0.1, 0.07, v); return [Math.cos(a) * r, lerp(-0.02, -0.66, v), Math.sin(a) * r * 1.5]; }, [[0.5, 0.02], [0.42, 0.24], [0.56, 0.46], [0.46, 0.7], [0.52, 0.98]], 0.022, FROST.glow, { skin: 'foreL', from: [0, -0.3, 0], lift: 0.012 });
  })));
}
/** Verreiftes Gesicht: bleiche, eingefallene Maske, tiefe Höhlen mit eisblauem Punkt, Bart aus Zapfen, darüber eine Pelzkappe mit Schnee */
function face(s: Sculpt) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head', from = P(0, 0.45, 0);
  s.loft([{ p: P(0, -0.3, -0.06), r: 0.26 * H }, { p: P(0, 0.1, 0), r: [0.36 * H, 0.36 * H] }, { p: P(0, 0.5, -0.02), r: [0.44 * H, 0.42 * H] }, { p: P(0, 0.85, -0.04), r: [0.4 * H, 0.4 * H] }], HIDE, { skin: ['neck', 'head'], seg: 8, flat: true, hatch: 0.1 });
  const f = (u: number, v: number): V3 => { const a = lerp(-1.25, 1.25, u), t = 1 - v, x = Math.abs(a), eye = bump(x, 0.5, 0.27) * bump(t, 0.58, 0.15), brow = bump(x, 0.45, 0.5) * bump(t, 0.8, 0.09), nose = bump(a, 0, 0.18) * bump(t, 0.42, 0.2), hollow = bump(x, 0.75, 0.25) * bump(t, 0.22, 0.14), k = 1 - 0.2 * eye + 0.1 * brow + 0.26 * nose - 0.1 * hollow; return P(Math.sin(a) * 0.52 * k * (0.56 + 0.44 * Math.sin(Math.min(1, t * 1.3) * PI * 0.5)), -0.1 + t * 1.02, 0.05 + Math.cos(a) * 0.54 * k); };
  s.plate(f, FROST.mask, { skin: sk, trimPaint: FROST.rime, nu: 8, nv: 7, trim: 0.05, from, thick: 0.016, crease: 50, hatch: 0.08 });
  // Höhlen hängen nach außen, links weiter aufgerissen; darin nur ein kaltes Glimmen
  s.both((sd) => {
    const e = f(0.72, 0.36), k = sd > 0 ? 1.15 : 0.92; s.at([e[0], e[1], e[2] + 0.016], [0, 0.4, -0.4], 1, () => { s.ball([0, 0, 0], [0.2 * H * k, 0.155 * H * k, 0.09 * H], DARK, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.gem([-0.002, -0.002, 0.022], 0.042 * H * k, 0.055 * H * k, FROST.glow, { skin: sk, seg: 5, noOcc: true, waist: 0.3 }); });
    s.tube([P(0.05, 0.66, 0.66), P(0.26, 0.8, 0.62), P(0.5, 0.66, 0.36)], (t) => H * (0.05 + 0.03 * Math.sin(t * PI)), FROST.mask, { skin: sk, seg: 5, steps: 3, hatch: 0.1 }); // Brauenbogen
    s.tube([P(0.1, 0.2, 0.55), P(0.28, 0.29, 0.5), P(0.46, 0.4, 0.26)], (t) => H * (0.03 + 0.045 * Math.sin(t * PI)), FROST.mask, { skin: sk, seg: 5, steps: 3, hatch: 0.1 }); // Jochbein
  });
  s.horn([P(0.01, 0.66, 0.58), P(0.015, 0.45, 0.72), P(-0.01, 0.3, 0.68)], 0.07 * H, FROST.mask, { skin: sk, seg: 5, steps: 3, tip: 0.8, hatch: 0.1 });
  icicles(s, FROST.ice, (t) => { const a = lerp(-1, 1, t); return P(Math.sin(a) * 0.44, 0.08 + 0.12 * Math.abs(a), 0.1 + Math.cos(a) * 0.52); }, 9, 0.3, 0.03, sk, [0, -1, 0.05], 0.9);
  // Kappe: Lederkuppel, Pelzrand, ein Ohrlappen hochgeweht
  s.loft([{ p: P(0, 0.76, -0.03), r: [0.52 * H, 0.54 * H] }, { p: P(0, 1.02, -0.07), r: [0.47 * H, 0.5 * H] }, { p: P(0, 1.22, -0.12), r: [0.27 * H, 0.3 * H] }, { p: P(0, 1.28, -0.13), r: 0.03 * H }], COAT, { skin: sk, seg: 8, flat: true, crease: 50 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + 0.2, q = 0.5 + 0.06 * Math.sin(i * 2.3), z = 0.54, fr = Math.cos(a) > 0.5; tuft(s, FUR, [P(Math.sin(a) * q, fr ? 0.88 : 0.8, Math.cos(a) * z - 0.03), P(Math.sin(a) * (q + 0.13), fr ? 1 : 0.9, Math.cos(a) * (z + 0.13) - 0.03), P(Math.sin(a + 0.3) * (q + 0.14), fr ? 1.08 : 0.58, Math.cos(a + 0.3) * (z + 0.12) - 0.03)], 0.052, sk, { flat: 0.6 }); }
  s.loft([{ p: P(0.03, 1.1, -0.1), r: [0.42 * H, 0.44 * H], f: (a) => 1 + 0.1 * Math.sin(a * 3) }, { p: P(0.02, 1.27, -0.12), r: [0.32 * H, 0.34 * H] }, { p: P(0.02, 1.35, -0.12), r: 0.03 * H }], FROST.snow, { skin: sk, seg: 7, flat: true, crease: 60 });
  tuft(s, FUR, [P(0.44, 0.7, -0.05), P(0.72, 0.78, -0.2), P(0.98, 1.02, -0.5)], 0.06, sk, { flat: 0.5 }); tuft(s, FUR, [P(-0.44, 0.7, -0.02), P(-0.52, 0.3, 0.0), P(-0.44, -0.12, 0.08)], 0.06, sk, { flat: 0.5 });
}
/** Reisebündel: Rucksack, quer darüber die Schlafrolle, rechts ein Schneeschuh, alles unter Schnee */
function pack(s: Sculpt, sh: number) {
  const o = { skin: 'chest' } as const;
  s.at([0.01, sh - 0.12, -0.27], [-0.12, 0, 0.08], 1, () => {
    s.loft([{ p: [0, -0.24, 0], r: [0.13, 0.08], n: 4 }, { p: [0, -0.2, -0.01], r: [0.175, 0.125], n: 4 }, { p: [0, 0.02, -0.02], r: [0.19, 0.145], n: 3.4 }, { p: [0, 0.16, 0], r: [0.16, 0.11], n: 3 }], HIDE, { ...o, seg: 8, flat: true, crease: 40, caps: true, hatch: 0.8 });
    for (const x of [-0.09, 0.08]) s.tube([[x, 0.17, 0.02], [x * 1.05, 0.06, -0.15], [x * 1.05, -0.12, -0.165], [x, -0.25, -0.03]], 0.014, ROPE, { ...o, seg: 4, steps: 5 });
    s.at([-0.02, 0.24, 0.0], [0, 0.1, PI / 2 + 0.12], 1, () => { s.loft([[-0.33, 0.085], [-0.32, 0.105], [-0.12, 0.112], [-0.1, 0.092], [-0.08, 0.112], [0.12, 0.112], [0.14, 0.092], [0.16, 0.112], [0.32, 0.1], [0.33, 0.07]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), ROLL, { ...o, seg: 8, flat: true, crease: 40, caps: true, hatch: 0.1 }); });
    s.loft([{ p: [0.02, 0.26, -0.03], r: [0.27, 0.115], f: (a) => 1 + 0.12 * Math.sin(a * 4 + 1) }, { p: [0.0, 0.35, -0.03], r: [0.2, 0.08], f: (a) => 1 + 0.1 * Math.sin(a * 3) }, { p: [0, 0.385, -0.03], r: [0.05, 0.02] }], FROST.snow, { ...o, seg: 10, flat: true, crease: 60 });
    // Schneeschuh: ovaler Rahmen mit Geflecht, steht rechts über die Silhouette hinaus
    s.at([-0.21, 0.06, -0.09], [0.1, 0.5, 0.42], 1, () => { const ring: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2 * PI; ring.push([Math.sin(a) * 0.115 * (1 + 0.25 * Math.cos(a)), 0.07 + Math.cos(a) * 0.3, 0]); } s.tube(ring, 0.017, WOOD, { ...o, seg: 4, steps: 12, caps: false }); s.tube([[0, -0.22, 0], [0, -0.42, 0]], 0.018, WOOD, { ...o, seg: 4, steps: 1 }); for (const y of [-0.06, 0.08, 0.22]) s.tube([[-0.12, y - 0.03, 0], [0.12, y + 0.03, 0]], 0.009, ROPE, { ...o, seg: 3, steps: 1, caps: false }); s.tube([[0, -0.2, 0.004], [0, 0.36, 0.004]], 0.009, ROPE, { ...o, seg: 3, steps: 1, caps: false }); });
  });
}
/** Schal: dicke Wicklung vor dem Kinn; beide Enden stehen waagerecht nach hinten, wie die letzte Bö sie warf */
function scarf(s: Sculpt, sh: number) {
  const ring: V3[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * 2 * PI; ring.push([Math.sin(a) * 0.125, sh + 0.115 + 0.02 * Math.sin(a + 1), Math.cos(a) * 0.115]); } s.tube(ring, 0.052, SCARF, { skin: ['chest', 'neck'], seg: 6, steps: 9, caps: false, hatch: 0.8 });
  const b: V3 = [0.07, sh + 0.07, -0.06], add = (q: V3): V3 => [b[0] + q[0], b[1] + q[1], b[2] + q[2]];
  for (const [side, l, w, y] of [[0.3, 0.82, 0.075, 0.12], [0.62, 0.56, 0.06, 0.02]] as const) {
    const fn = (u: number, v: number): V3 => { const q = (u - 0.5) * 2 * w * (0.75 + 0.45 * v), z = -l * v; return add(up(0.05 + side * v * l * 0.8 + q * 0.75, y + 0.1 * v + 0.075 * Math.sin(v * 7.5 + side * 3) * (0.4 + v) + q * 0.7, z)); };
    s.cloth(fn, SCARF, { skin: 'x_scarf', nu: 3, nv: 6, from: add(up(0, -0.6, -0.3)), hem: FROST.rime, hemRows: 2, hemW: 0.1, thick: 0.024, wear: 0.12, shade: (_u, v) => 1 + 0.25 * Math.sin(v * 15) });
    icicles(s, FROST.ice, (t) => fn(0.08, lerp(0.3, 0.98, t)), 4, 0.17, 0.02, 'x_scarf', up(0, -1, 0), side * 9);
  }
}
