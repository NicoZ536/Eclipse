/** Ertrunkener Matrose: Ringelhemd, Südwester, zerrissenes Ölzeug nur noch über der linken Schulter. Der linke Unterarm endet in einem Enterhaken an der Leine, rechts schleift das Entermesser. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import type { Key } from '../anim/pose';
import { armFrame, foreFrame } from '../parts/body';
import { skirt, skirtChains } from '../parts/gear';
import { grip } from './grip';
import { hand } from './enemies_b_bits';
import { profile, surface } from './enemies_a_util';
import { tuck } from './bosses_b_parts';
import { coil } from './wardens_b_kit';
import { PI, SEA, barnacle, bow, bump, hawser, kelp, lean, lerp, pallid, ramp } from './enemies_e_bits';

const T: Skin = ['hips', 'spine', 'chest'], BENT = 0.6, up = (x: number, y: number, z: number) => lean(BENT, x, y, z);

export function wreckSailor(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.41, ankle: 0.08, shW: 0.22, hipW: 0.11, neckH: 0.2, neck: 0.08, head: 0.26, armU: 0.31, armL: 0.3 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  const coat = { y0: H + 0.1, y1: 0.36, r0: [0.215, 0.19] as [number, number], r1: [0.36, 0.38] as [number, number], n: 4, segs: 2, name: 'oel', az: [0.7, PI + 0.9] as [number, number] }, cn = skirtChains(rig, { ...coat, stiff: 0.1, drag: 4, gravity: 7 });
  const F = rig.at('foreL'), L = rig.body.armL, hook = rig.bone('x_haken', 'foreL', [F[0] + 0.31 * (L * 0.62), F[1] - 0.95 * (L * 0.62), 0]);
  const s = new Sculpt(rig, detail);
  // Ringelhemd: jeder Streifen ein eigenes Band
  const P = profile([[H - 0.12, 0.15, 0.12, 0.13, 0], [H + 0.02, 0.18, 0.15, 0.16, 0], [H + 0.16, 0.17, 0.155, 0.15, 0], [H + 0.32, 0.215, 0.165, 0.17, 0], [sh, 0.205, 0.125, 0.155, -0.01], [sh + 0.08, 0.12, 0.085, 0.1, -0.015], [sh + 0.14, 0.075, 0.07, 0.07, -0.01]], 2.3), N = 7;
  for (let i = 0; i < N; i++) { const y0 = lerp(H - 0.08, sh + 0.13, i / N), y1 = lerp(H - 0.08, sh + 0.13, (i + 1) / N); surface(s, (u, v) => { const a = u * 2 * PI + PI; return P(a, lerp(y0, y1, v) + 0.014 * Math.sin(a * 3 + i), i % 2 ? 0.004 : 0); }, i % 2 ? SEA.cream : SEA.wool, { skin: T, nu: 12, nv: 1, from: [0, (y0 + y1) / 2, 0], crease: 60, hatch: 0.1, shade: (u) => 1 - 0.2 * Math.abs(Math.sin(u * 19)) }); }
  s.loft([{ p: [0, H - 0.16, 0], r: [0.13, 0.12] }, { p: [0, H - 0.1, 0], r: [0.17, 0.15] }, { p: [0, H + 0.04, 0], r: [0.192, 0.17] }], SEA.hide, { skin: 'hips', seg: 10, flat: true, caps: 'start' });
  hawser(s, Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.205, H + 0.05 + 0.02 * Math.sin(a), Math.cos(a) * 0.185]; }), 0.026, SEA.rope, ['hips', 'spine'], 12, 5); s.at([0.2, H - 0.1, 0.1], [0, 1.1, 0.1], 1, () => coil(s, [0.1, 0.14], 0.022, 3, SEA.rope, 'hips', { depth: 0.09, loose: 0.1 }));
  // Ölzeug: Rücken und linke Seite, rechts ist es abgerissen
  s.cloth((u, v) => { const a = lerp(0.62, PI + 0.95, u), y = lerp(sh + 0.1, H + 0.05, v); return P(a, y, 0.035 + 0.02 * v); }, SEA.oil, { skin: T, nu: 10, nv: 5, from: [0, H + 0.2, 0], thick: 0.02, crease: 60, edge: SEA.oilD, edgeW: 0.05, shade: (u, v) => 1 + 0.18 * v * Math.sin(u * 17) });
  skirt(s, cn, SEA.oil, { ...coat, hem: SEA.oilL, hemRows: 2, wear: 0.34, folds: 1.1, foldN: 3, nu: 9, nv: 5, bulge: 0.04 });
  const cape = (u: number, v: number): V3 => { const a = lerp(0.35, PI + 1.05, u), out = bump(a, 1.6, 0.8), r = lerp(0.1, 0.27 + 0.08 * out, v ** 0.8); return [Math.sin(a) * r, sh + 0.13 - v ** 1.5 * (0.24 - 0.04 * out), Math.cos(a) * r * 0.82 - 0.01]; };
  s.cloth(cape, SEA.oil, { skin: (x, _y, _z, _u, v) => { const w = 0.5 * Math.min(1, Math.max(0, (x - 0.14) / 0.12)) * v; return ['chest', 1 - w, 'armL', w]; }, nu: 11, nv: 3, from: [0, sh - 0.12, 0], hem: SEA.oilL, hemRows: 2, wear: 0.16, thick: 0.022, shade: (u, v) => 1 + 0.2 * Math.sin(u * 26) * v });
  s.right(() => { for (const [p, r] of [[[0.2, sh + 0.06, 0.02], 0.062], [[0.25, sh + 0.0, 0.08], 0.045], [[0.24, sh + 0.02, -0.07], 0.05]] as [V3, number][]) barnacle(s, p, [0.7, 0.9, p[2] * 5], r, ['chest', 'armL']); });
  for (const [x, z, l, w] of [[0.18, 0.13, 0.4, 0.05], [0.29, -0.04, 0.32, 0.045]] as const) kelp(s, [[x * 0.7, sh + 0.13, z * 0.6], [x, sh + 0.06, z], [x * 1.12, sh - l * 0.45, z * 1.3], [x * 1.05, sh - l, z * 1.2]], w, SEA.kelp, ['chest']);
  legs(s); arms(s); headgear(s);
  return {
    key: 'wreck_sailor', geometry: s.finish(), rig, style: 'sword', height: 1.7, bound: 1.8, dissolve: '#9fc9b8', tip: [0, 0, 0.66], opts: { toeOut: 0.26, wide: 0.05 }, gait: { swing: 0.3, swingR: 0.15, lean: 0.8, sway: 1.7, stride: 0.85, bob: 1.1 },
    stance: { hip: [0.02, -0.09, 0], hipR: [0.12, 0.12, 0.05], spine: [0.26, -0.05, 0.05], chest: [0.22, 0.05, 0.06], head: [-0.5, -0.12, -0.2], R: up(-0.42, -0.8, 0.16), dR: [-0.14, -0.1, 1], L: up(0.38, -0.62, 0.5), dL: [-0.2, 0.2, 1], fR: [-0.04, 0, -0.17, 0.1], fL: [0.04, 0, 0.16] },
    clips: { attack1: { k: slash, o: { strike: true, heft: 0.5, gaze: 0.5 } }, throw: { k: cast, o: { blend: 0.18, fullBody: true } } },
    // Der Haken fliegt mit dem Wurf davon und kommt an der Leine zurück
    extra: (c) => { const u = c.clip === 'throw' ? c.u : 0, back = ramp(u, 2.0, 2.45); if (u > 1.02 && u < 2.0) tuck(c.S, hook, 7); else if (back > 0 && back < 1) c.S.s[hook] = 0.3 + 0.7 * back; },
  };
}
/** Hieb mit dem Entermesser: der ganze Leib fällt in den Schlag */
const slash: Key[] = [
  { u: 0.5, hip: [-0.03, -0.1, -0.06], hipR: [0.08, -0.3, 0.02], spine: [0.14, -0.2, -0.05], chest: [0.06, -0.3, -0.06], head: [-0.3, 0.6, -0.1], R: [-0.72, 0.1, -0.2], dR: [-0.5, 0.7, -0.4], L: [0.3, -0.5, 0.6] },
  { u: 0.86, hip: [-0.05, -0.08, -0.12], hipR: [0, -0.42, 0], spine: [0.02, -0.3, -0.1], chest: [-0.08, -0.42, -0.1], head: [-0.05, 0.9, -0.1], R: [-0.56, 0.72, -0.3], dR: [-0.3, 0.6, -0.75], L: [0.36, -0.3, 0.7], fL: [0.04, 0.06, 0.12, -0.2] },
  { u: 0.97, hip: [0, -0.1, 0.04], hipR: [0.16, 0, 0], spine: [0.16, -0.05, 0], chest: [0.1, -0.1, 0], R: [-0.52, 0.5, 0.6], dR: [-0.2, 0.7, 0.6], fL: [0.05, 0.02, 0.36] },
  { u: 1.06, hip: [0.02, -0.16, 0.14], hipR: [0.26, 0.22, 0], spine: [0.3, 0.14, 0.04], chest: [0.22, 0.16, 0.04], head: [-0.6, -0.3, -0.1], R: [-0.14, 0.12, 0.96], dR: [0.1, -0.05, 1], L: [0.6, -0.4, 0], fL: [0.05, 0, 0.4], fR: [-0.05, 0, -0.26, 0.35] },
  { u: 1.36, hip: [0.03, -0.2, 0.17], hipR: [0.32, 0.36, 0.03], spine: [0.38, 0.26, 0.06], chest: [0.3, 0.4, 0.08], head: [-0.7, -0.6, -0.1], R: [0.36, -0.4, 0.7], dR: [0.8, -0.3, 0.4], L: [0.7, -0.3, -0.2] },
  { u: 2, hip: [0.02, -0.17, 0.1], hipR: [0.26, 0.24, 0.03], spine: [0.34, 0.14, 0.06], chest: [0.28, 0.2, 0.06], head: [-0.6, -0.4, -0.15], R: [0.12, -0.6, 0.6], dR: [0.5, -0.3, 0.8], L: [0.56, -0.5, 0.2], fL: [0.05, 0, 0.36], fR: [-0.05, 0, -0.26, 0.3] },
];
/** Hakenwurf mit links: der Arm schwingt weit zurück, dann reißt er den Leib nach vorn; danach zieht er ein */
const cast: Key[] = [
  { u: 0.4, hip: [0.04, -0.12, -0.06], ...bow(0.14, 0.2, 0.1, -0.4, 0.5), L: [0.7, -0.5, -0.4], dL: [0.4, -0.3, -0.8], R: [-0.36, -0.7, 0.4], fL: [0.05, 0, -0.18, 0.2], fR: [-0.04, 0, 0.14] },
  { u: 0.86, hip: [0.06, -0.12, -0.14], ...bow(-0.02, -0.02, -0.12, -0.1, 0.95), L: [0.62, 0.62, -0.46], dL: [0.3, 0.7, -0.6], R: [-0.2, -0.3, 0.78], dR: [0, 0.2, 1], fL: [0.05, 0, -0.26, 0.3], fR: [-0.05, 0.05, 0.16, -0.2] },
  { u: 1.02, hip: [0, -0.16, 0.12], ...bow(0.24, 0.26, 0.2, -0.5, -0.4), L: [0.12, 0.3, 0.94], dL: [0, 0.05, 1], R: [-0.6, -0.5, -0.1], fL: [0.05, 0, -0.28, 0.5], fR: [-0.05, 0, 0.36] },
  { u: 1.6, hip: [-0.02, -0.2, 0.16], ...bow(0.3, 0.3, 0.24, -0.6, -0.55), L: [0.06, 0.02, 0.98], dL: [0, 0, 1], R: [-0.64, -0.5, -0.2] },
  { u: 2.05, hip: [0, -0.18, 0.08], ...bow(0.24, 0.28, 0.2, -0.5, -0.3), L: [0.1, 0.0, 0.94], dL: [0, 0, 1], fL: [0.05, 0, -0.28, 0.4], fR: [-0.05, 0, 0.36] },
  { u: 2.4, hip: [0.04, -0.14, -0.1], ...bow(0.06, 0.1, 0, -0.3, 0.6), L: [0.4, -0.3, 0.3], dL: [0, 0.3, 0.9], R: [-0.3, -0.6, 0.4] },
];
function legs(s: Sculpt) {
  const l = s.rig.at('legL'), k = s.rig.at('shinL'), f = s.rig.at('footL');
  s.both((sd) => {
    s.loft([{ p: [l[0] * 0.85, l[1] + 0.04, 0], r: [0.095, 0.105] }, { p: [l[0], l[1] - 0.16, 0], r: [0.1, 0.11] }, { p: [k[0], k[1], 0.005], r: [0.078, 0.084] }, { p: [k[0], k[1] - 0.1, -0.01], r: [0.09, 0.096] }, { p: [k[0], k[1] - (sd > 0 ? 0.17 : 0.24), -0.01], r: [0.1, 0.1], f: (a) => 1 + 0.12 * Math.sin(a * 5) }], SEA.sail, { skin: ['legL', 'shinL'], seg: 8, flat: true, crease: 60, hatch: 0.1, caps: 'end' });
    // links Seestiefel, rechts nackter Fuß mit Tang
    const p: Paint = sd > 0 ? SEA.hide : SEA.flesh; s.loft([{ p: [f[0], k[1] - 0.12, -0.012], r: sd > 0 ? [0.082, 0.088] : [0.046, 0.05] }, { p: [f[0], f[1] + 0.06, 0], r: sd > 0 ? [0.062, 0.07] : [0.036, 0.042] }, { p: [f[0], 0.07, 0.03], r: [0.058, 0.095] }, { p: [f[0], 0.02, 0.055], r: [0.066, 0.14], n: 2.6 }, { p: [f[0], 0, 0.055], r: [0.062, 0.135], n: 2.6 }], p, { skin: ['shinL', 'footL'], seg: 8, flat: true, crease: 45 });
    if (sd < 0) kelp(s, [[f[0] + 0.05, k[1] - 0.16, 0.04], [f[0] + 0.08, k[1] - 0.26, 0.05], [f[0] + 0.07, 0.03, 0.08]], 0.036, SEA.kelpD, 'shinL');
  });
}
function arms(s: Sculpt) {
  const L = s.rig.body.armL, U = s.rig.body.armU, all = U + L;
  // Ärmel geringelt; rechts bis zum Ellbogen aufgekrempelt, links endet er am Tauverband
  s.both((sd) => armFrame(s, () => { const y1 = sd > 0 ? U + L * 0.2 : U + L * 0.12, n = 5, r = (t: number) => lerp(0.084, 0.062, t); for (let i = 0; i < n; i++) { const a = (i / n) * y1 - 0.02, b = ((i + 1) / n) * y1 - 0.02; s.loft([{ p: [0, -a, 0], r: [r(i / n), r(i / n) * 1.08] }, { p: [0, -b, 0], r: [r((i + 1) / n), r((i + 1) / n) * 1.08] }], i % 2 ? SEA.cream : SEA.wool, { skin: ['shL', 'armL', 'foreL'], seg: 7, crease: 60, caps: i === n - 1 ? 'end' : i ? false : 'start', hatch: 0.1 }); } }));
  s.right(() => { armFrame(s, () => s.loft([{ p: [0, -U - 0.02, 0], r: 0.05 }, { p: [0, -U - L * 0.4, 0], r: [0.05, 0.054] }, { p: [0, -all, 0], r: [0.034, 0.04] }], SEA.flesh, { skin: ['armL', 'foreL'], seg: 7 })); hand(s, SEA.flesh, { k: 1.15, fat: 1.3 }); });
  grip(s, 'R', '#8fb8a4', { size: 1.1, wrist: 0.034, bare: true });
  s.weapon('R', (k) => {
    const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.12, 0], [0, 0.09, 0]], 0.024, SEA.hide, { ...o, seg: 6, steps: 2 }); s.ball([0, -0.13, 0], 0.034, SEA.brass, { ...o, seg: 6, rows: 4 });
    s.blade([{ y: 0.08, w: 0.045, t: 0.018 }, { y: 0.28, w: 0.062, x: 0.006, t: 0.018 }, { y: 0.5, w: 0.08, x: 0.03, t: 0.016 }, { y: 0.6, w: 0.06, x: 0.055, t: 0.013 }, { y: 0.7, w: 0.008, x: 0.1, t: 0.006 }], SEA.iron, SEA.ironL, o);
    s.tube([[0, 0.1, 0], [0.09, 0.07, 0], [0.12, -0.02, 0], [0.07, -0.11, 0], [0, -0.13, 0]], 0.018, SEA.brass, { ...o, seg: 5, steps: 6, flat: 1.8 }); kelp(s, [[0.01, 0.3, 0.02], [-0.07, 0.26, 0.03], [-0.12, 0.12, 0.02], [-0.1, 0.0, 0.03]], 0.03, SEA.kelp, k);
  });
  s.keep(() => foreFrame(s, () => {
    for (let i = 0; i < 4; i++) { const y = -L * (0.2 + i * 0.12); s.loft([[-0.018, 0.058], [0, 0.074], [0.018, 0.058]].map(([d, r]) => ({ p: [0, y + d!, 0.004 * (i % 2)] as V3, r: r! })), SEA.rope, { skin: 'foreL', seg: 8, crease: 60, hatch: 0.9 }); }
    s.loft([{ p: [0, -L * 0.1, 0], r: 0.05 }, { p: [0, -L * 0.7, 0], r: 0.055 }], SEA.fleshD, { skin: 'foreL', seg: 6, caps: 'end' });
    // Enterhaken: Tülle, Schaft, großer Bogen mit Widerhaken, Öse mit Leine
    const y0 = -L * 0.62, o = { skin: 'x_haken', noOcc: true } as const; s.loft([[0.02, 0.05], [0, 0.07], [-0.09, 0.056], [-0.1, 0.03]].map(([y, r]) => ({ p: [0, y0 + y!, 0] as V3, r: r! })), SEA.iron, { ...o, seg: 8, caps: true, crease: 30 });
    s.horn([[0, y0 - 0.06, 0], [-0.005, y0 - 0.22, 0.01], [0, y0 - 0.38, 0.09], [0, y0 - 0.42, 0.25], [0, y0 - 0.3, 0.36], [0, y0 - 0.13, 0.35]], 0.05, SEA.ironL, { ...o, seg: 6, steps: 9, taper: 3.4, tip: 0.2, crease: 40 }); s.horn([[0, y0 - 0.17, 0.37], [0, y0 - 0.26, 0.27], [0, y0 - 0.3, 0.22]], 0.034, SEA.ironL, { ...o, seg: 4, steps: 2 }); s.horn([[0, y0 - 0.1, 0], [0, y0 - 0.26, -0.03], [0, y0 - 0.44, -0.05]], 0.034, SEA.iron, { ...o, seg: 5, steps: 3 });
  }));
}
/** Kopf hängt schief; Südwester mit langem Nackenschirm, darunter Tang statt Haar; das rechte Auge haben Seepocken geschlossen */
function headgear(s: Sculpt) {
  const { P, H } = pallid(s, { blind: true, jaw: 0.1 }), sk = 'head';
  s.cloth((u, v) => { const a = u * 2 * PI, b = 0.5 - 0.5 * Math.cos(a), f = Math.max(0, Math.cos(a)) ** 2, r = lerp(0.5, 0.74 + 0.62 * b ** 1.4, v) * (1 + 0.04 * Math.sin(a * 5) * v); return P(Math.sin(a) * r * 0.95, 0.86 + (0.12 * f - 0.44 * b ** 1.2) * v ** 1.5, Math.cos(a) * r - 0.04); }, SEA.oilL, { skin: sk, nu: 14, nv: 3, side: -1, thick: 0.024, hem: SEA.oil, hemRows: 2, crease: 60, shade: (u, v) => 0.95 + 0.14 * v * Math.sin(u * 31) });
  s.loft([[0.76, 0.54], [1.0, 0.54], [1.24, 0.42], [1.4, 0.2], [1.43, 0.03]].map(([y, r]) => ({ p: P(0.02, y!, -0.06), r: [r! * H, r! * H * 1.06] as [number, number], f: (a: number) => 1 + 0.06 * Math.sin(a * 4 + 1) })), SEA.oilL, { skin: sk, seg: 9, flat: true, crease: 45, hatch: 1.2 });
  barnacle(s, P(-0.34, 1.22, 0.12), [-0.7, 0.8, 0.3], 0.17 * H, sk); barnacle(s, P(-0.2, 1.36, -0.12), [-0.3, 1, -0.1], 0.13 * H, sk);
  for (const [x, z, y] of [[0.42, 0.12, -0.5], [-0.44, 0.02, -0.35], [0.36, -0.3, -0.6], [-0.3, -0.34, -0.7]] as const) kelp(s, [P(x * 0.9, 0.72, z), P(x * 1.15, 0.36, z * 1.05), P(x * 1.15, y, z * 1.2)], 0.034, x > 0 ? SEA.kelp : SEA.kelpD, sk);
  for (let i = 0; i < 4; i++) { const x = -0.36 + i * 0.25; kelp(s, [P(x * 0.9, 0.6, -0.46), P(x * 1.2, 0.1, -0.7), P(x * 1.3, -0.5 - 0.25 * (i % 2), -0.82), P(x * 1.2, -1.0 - 0.3 * (i % 2), -0.8)], 0.055, i % 2 ? SEA.kelp : SEA.kelpD, [sk, 'neck']); }
}
