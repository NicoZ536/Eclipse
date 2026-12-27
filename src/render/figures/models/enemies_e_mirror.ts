/** Spiegelträger: ein Verlorener hinter einem mannshohen Turmspiegel. Vorn poliertes Messing, in dem sich Nachthimmel und Sand spiegeln, oben eine halbe Sonne, eine Ecke ausgebrochen; hinten sieht man Bretter und Riemen und den dunklen Mann dahinter. In Deckung steht der Spiegel vor ihm, sonst trägt er ihn zur Seite. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import type { FigureModel } from '../model';
import { arm, leg } from '../parts/body';
import { skirt, skirtChains } from '../parts/gear';
import { hand } from './enemies_b_bits';
import { profile, surface } from './enemies_a_util';
import { LAST, PI, W, armWraps, bind, blow, bump, deed, dryFace, hide, lerp, raw, scene, soft, tail, tower, type Surf } from './desert_kit';
import { grip } from './grip';

/** Spitze und Ende des Kurzspeers */ const TIP = 0.92, END = -0.46;
/** Halbe Höhe des Spiegels, halbe Breite */ const HH = 0.86, WW = 0.43;
const NIGHT: Paint = { c: '#6f8d97', c2: '#a9bdb6', raw: true, noise: 0.06, metal: 0.35 }, DUNE: Paint = { c: '#e9cd8f', c2: '#d5b06a', raw: true, noise: 0.06, metal: 0.4 }, GLINT: Paint = { c: '#fdf3d6', raw: true, noise: 0, glow: 0.45, ao: false };
/** Umriss: unten gerade, oben Bogen; u quer −1..1, v 0 oben .. 1 unten */
const outline = (v: number) => WW * (v < 0.3 ? Math.sqrt(Math.max(0, 1 - ((0.3 - v) / 0.3) ** 2)) * 0.94 + 0.06 : 1 - 0.1 * ((v - 0.3) / 0.7) ** 2);
const face = (k = 1, z = 0): Surf => (u, v) => { const x = (u * 2 - 1) * outline(v) * k; return [x, lerp(HH, -HH, v) * k, 0.12 + z - 0.3 * x * x]; };

const FRONT = { L: [-0.2, -0.42, 0.68] as V3, dL: [0.04, 0.02, 1] as V3 }, ASIDE = { L: [0.46, -0.52, 0.36] as V3, dL: [0.72, 0.04, 0.7] as V3 };
const spear = (low: number) => blow([
  { u: 0.42, R: [-0.5, -0.36, -0.1], dR: [0.1, 0.06, 1], ...FRONT, hip: [0, -0.14, -0.06], hipR: [0.04, -0.3, 0], spine: [0.08, -0.12, 0], chest: [0.05, -0.16, 0], head: [-0.1, 0.4, 0], fR: [-0.06, 0, -0.24], fL: [0.05, 0, 0.12] },
  { u: 0.86, R: [-0.52, -0.26, -0.46], dR: [0.06, 0.04, 1], L: [0.1, -0.44, 0.7], dL: [0.4, 0.02, 0.92], hip: [-0.02, -0.18 - low, -0.16], hipR: [0.02, -0.5, 0], spine: [0.04, -0.22, 0], chest: [0, -0.3, 0], head: [-0.06, 0.8, 0], fL: [0.05, 0.08, 0.1, -0.2] },
  { u: 1.06, R: [-0.26, -0.16 - low * 0.4, 0.94], dR: [-0.6, 0.02, 0.8], L: [0.56, -0.46, 0.2], dL: [0.9, 0.04, 0.44], hip: [0.02, -0.2 - low, 0.18], hipR: [0.12, 0.3, 0], spine: [0.12, 0.14, 0], chest: [0.08, 0.2, 0], head: [-0.24, -0.4, 0], fR: [-0.06, 0, -0.34, 0.6], fL: [0.06, 0, 0.46] },
  { u: 1.36, R: [-0.3, -0.16 - low * 0.4, 0.94], dR: [-0.73, 0, 0.68], L: [0.6, -0.46, 0.06], dL: [0.95, 0.04, 0.3], hip: [0.02, -0.22 - low, 0.22], hipR: [0.12, 0.38, 0], chest: [0.1, 0.3, 0] },
  { u: 1.9, R: [-0.24, -0.4, 0.5], dR: [0, 0.2, 1], ...ASIDE, hip: [0, -0.16, 0.1], hipR: [0.06, 0, 0], fR: [-0.06, 0, -0.28, 0.3], fL: [0.06, 0, 0.36] },
], 0.55);
/** Der Spiegel steigt dem Licht entgegen, zittert unter dem Glanz und kippt nach vorn: Die Bahn liegt vor ihm */
const flash = deed([
  { u: 0.24, L: [-0.12, -0.2, 0.64], dL: [0, 0.4, 0.9], R: [-0.56, -0.5, 0.1], dR: [-0.2, 0.7, 0.6], hip: [0, -0.1, -0.05], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.1, 0.05, 0], fR: [-0.07, 0, -0.2], fL: [0.06, 0, 0.16] },
  { u: 0.5, L: [-0.16, 0.12, 0.62], dL: [0.1, 0.86, 0.5], R: [-0.6, -0.4, 0.12], hip: [0, -0.06, -0.12], hipR: [-0.1, 0, 0], spine: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [0.14, 0.2, 0.16] }, { u: 0.9, L: [-0.16, 0.16, 0.6], dL: [0.04, 0.9, 0.42], R: [-0.6, -0.36, 0.1], hip: [0, -0.1, -0.15], hipR: [-0.12, 0, 0], spine: [-0.1, 0, 0], chest: [-0.22, 0, 0], head: [0.2, 0.24, 0.2] },
  { u: 1.04, L: [-0.22, -0.2, 0.84], dL: [0, -0.1, 1], R: [-0.6, -0.5, -0.1], dR: [-0.3, 0.3, 0.9], hip: [0, -0.26, 0.12], hipR: [0.16, 0, 0], spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [0, 0.2, 0.1], fR: [-0.08, 0, -0.34, 0.5], fL: [0.07, 0, 0.32] }, { u: 1.6, L: [-0.22, -0.24, 0.82], dL: [0, -0.08, 1], hip: [0, -0.26, 0.1], hipR: [0.14, 0, 0], spine: [0.12, 0, 0], chest: [0.1, 0, 0], fR: [-0.08, 0, -0.34, 0.5], fL: [0.07, 0, 0.32] },
  { u: 2.5, L: [0.3, -0.5, 0.5], dL: [0.6, 0.02, 0.8], hip: [0, -0.1, 0.02], R: [-0.4, -0.62, 0.3], dR: [0, 0.4, 0.9] },
], { add: (p, t, u) => { const k = bump(u, 0.75, 0.2); p[C.L + 1]! += 0.012 * Math.sin(t * 46) * k; p[C.dL]! += 0.03 * Math.sin(t * 39) * k; } });
const CLIPS: ClipSet = {
  thrust: { ...spear(0), more: [spear(0.1)] }, attack1: spear(0), cast: flash,
  guard: { o: { phased: false, dur: 2.2, loop: true, blend: 0.14 }, k: [0, 0.5, 1].map((u) => ({ u, ...FRONT, L: [-0.2, u === 0.5 ? -0.4 : -0.42, 0.68] as V3, R: [-0.56, -0.34, 0.02] as V3, dR: [0.16, 0.16, 0.96] as V3, hip: [0, -0.17, 0.02] as V3, hipR: [0.06, -0.24, 0] as V3, spine: [0.12, 0.08, 0] as V3, chest: [0.08, 0.12, 0] as V3, head: [-0.06, 0.12, u === 0.5 ? 0.04 : -0.02] as V3, fR: [-0.06, 0, -0.26, 0.1], fL: [0.05, 0, 0.26] })) },
  // Der Spiegel wird ihm zu schwer: Er sinkt dahinter auf die Knie und wird darunter begraben
  // Auftritt: hockt hinter dem Spiegel im Sand und stemmt sich daran hoch
  spawn: scene(0.9, [{ u: 0, hip: [0, -0.5, 0], hipR: [0.05, 0, 0], spine: [0.2, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0], L: [-0.1, -0.02, 0.9], dL: [0, 0.05, 1], fR: [-0.06, 0, -0.34, 1], fL: [0.06, 0, 0.16] }, { u: 0.4, hip: [0, -0.34, 0.02], hipR: [0.05, 0, 0], spine: [0.18, 0, 0], chest: [0.1, 0, 0], head: [-0.1, 0.1, 0], L: [-0.1, -0.12, 0.86], dL: [0, 0.05, 1], fR: [-0.06, 0, -0.26, 0.6], fL: [0.06, 0, 0.16] }, { u: 0.72, hip: [0, -0.05, 0], hipR: [0, 0, 0], spine: [0.05, 0, 0], chest: [0, 0, 0], head: [-0.2, 0, 0.1] }], { blend: 0.01 }),
  death: scene(1.4, [{ u: 0.14, hip: [0, -0.06, -0.14], hipR: [-0.12, 0, 0], chest: [-0.2, 0.1, 0], head: [-0.2, 0.2, 0.2], L: [0.1, -0.3, 0.6], dL: [0.2, 0.3, 0.9], R: [-0.7, -0.1, 0.2], fR: [-0.08, 0, -0.26, 0.2] }, { u: 0.5, hip: [0, -0.5, -0.08], hipR: [0.06, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [0.24, 0, 0], L: [-0.05, -0.2, 0.7], dL: [0, 0.2, 0.98], R: [-0.6, -0.6, 0.2], dR: [-0.8, 0, 0.5], fR: [-0.08, 0.02, -0.5, 1.3], fL: [0.08, 0.02, -0.44, 1.3] },
    { u: 0.86, hip: [0, -0.54, -0.1], hipR: [0.12, 0, 0.04], spine: [0.24, 0, 0.04], chest: [0.16, 0, 0.04], head: [0.1, 0.1, 0.1], L: [-0.08, 0.26, 0.7], dL: [0, 0.3, 0.95], R: [-0.6, -0.5, 0.3], dR: [-0.8, 0, 0.6] }, { u: 1.1, hip: [0, -0.56, -0.06], hipR: [0.26, 0, 0.06], spine: [0.32, 0, 0.05], chest: [0.24, 0, 0.05], head: [0.3, 0.2, 0.14], L: [-0.1, 0.48, 0.6], dL: [0.04, 0.3, 0.95], R: [-0.6, -0.3, 0.5], fR: [-0.08, 0.02, -0.5, 1.3], fL: [0.08, 0.02, -0.44, 1.3] }, { u: 1.4, hip: [0, -0.57, -0.06], hipR: [0.28, 0, 0.06], head: [0.36, 0.24, 0.16], L: [-0.1, 0.5, 0.58], dL: [0.04, 0.32, 0.94] }], LAST),
};

export function mirrorBearer(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.45, legL: 0.45, hipW: 0.105, shW: 0.215, armU: 0.31, armL: 0.3, head: 0.25, neckH: 0.235, neck: 0.075 })), H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), Y = (t: number) => H + (sh - H) * t; rig.pos[3 * 3 + 2] = 0.02; rig.pos[4 * 3 + 2] = 0.045;
  const sk = { y0: H + 0.04, y1: 0.24, r0: [0.17, 0.14] as [number, number], r1: [0.3, 0.29] as [number, number], n: 7, segs: 2, name: 'rock' }, cn = skirtChains(rig, { ...sk, stiff: 0.08, gravity: 8, drag: 3.4, pad: 0.05 });
  const TK: V3[] = [[0.03, sh + 0.24, -0.1], [0.05, sh + 0.02, -0.2], [0.05, sh - 0.24, -0.23], [0.06, sh - 0.44, -0.24]]; rig.chain('tuch', 'head', TK, { stiff: 0.035, gravity: 9, drag: 2.8, pad: 0.05, radial: [0, 0, -1] }); const flare = rig.bone('x_glanz', 'wpnL', rig.at('wpnL'));
  const s = new Sculpt(rig, detail), T: Skin = ['hips', 'spine', 'chest'], mid: V3 = [0, Y(0.5), 0];
  const P = profile([[Y(-0.2), 0.12, 0.1, 0.11, 0], [Y(0), 0.15, 0.12, 0.13, 0], [Y(0.28), 0.135, 0.11, 0.115, 0], [Y(0.58), 0.175, 0.14, 0.14, 0], [Y(0.84), 0.195, 0.135, 0.15, -0.005], [Y(1), 0.175, 0.1, 0.125, -0.01], [Y(1.14), 0.08, 0.07, 0.08, 0.005]]);
  surface(s, (u, v) => P(u * 2 * PI + PI, lerp(Y(-0.2), Y(1.14), v)), W.umber, { skin: T, nu: 12, nv: 6, from: mid, hatch: 0.1 });
  skirt(s, cn, W.umber, { ...sk, hem: W.dye, hemRows: 2, wear: 0.14, folds: 1, foldN: 7, nu: 14, nv: 4 });
  // Schuppenkoller aus Messingplättchen: vorn zwei, hinten drei Reihen, versetzt
  for (const [m, rows] of [[0, 2], [PI, 3]] as const) for (let r = rows - 1; r >= 0; r--) for (let i = 0; i < 5; i++) { const a = m + (i - 2 + (r % 2) * 0.5) * 0.44, y0 = Y(0.94 - r * 0.2); if ((r * 7 + i * 3 + (m ? 1 : 0)) % 11 === 4) continue; s.plate((u, v) => { const q = P(a + (u - 0.5) * 0.46, y0 - v * 0.115 - 0.02 * (1 - (u * 2 - 1) ** 2), 0.018 + 0.016 * v); return q; }, (r + i) % 3 ? W.brass : W.brassD, { skin: ['chest', 'spine'], nu: 2, nv: 1, trim: 0.14, trimPaint: W.brassL, from: mid, thick: 0.012, crease: 24, noOcc: true }); }
  s.loft([[-0.045, 0.158], [-0.038, 0.182], [0.038, 0.18], [0.045, 0.155]].map(([d, r]) => ({ p: [0, H + 0.05 + d!, 0] as V3, r: [r!, r! * 0.85] as [number, number] })), W.dye, { skin: ['hips', 'spine'], seg: 12, flat: true, crease: 34 }); tower(s, [0, H + 0.05, 0.152], 0.055, [0, 0, 0], ['hips', 'spine']); tail(s, [[-0.1, H + 0.04, 0.14], [-0.13, H - 0.14, 0.2], [-0.13, H - 0.34, 0.24]], 0.05, W.dye, 'hips');
  s.both((g) => { arm(s, W.umberL, { r: 1.05, sleeve: 0.25, to: 0.62 }); arm(s, W.dry, { r: 0.86, from: 0.5 }); armWraps(s, [0.6, 0.69, 0.78, 0.87], (t) => lerp(0.055, 0.043, (t - 0.6) / 0.3), 0.032); hand(s, W.dry, { k: 1.18 });
    leg(s, W.dry, { r: 0.86, from: 0.15 }); const f = rig.at('footL'); for (let i = 0; i < 4; i++) bind(s, [f[0], f[1] + 0.05 + i * 0.075, -0.006], [0.05 + i * 0.004, 0.056 + i * 0.004], 0.036, [i % 2 ? 0.16 : -0.14, i % 2 ? 0.2 : -0.16], i % 2 ? W.linenD : W.linen, 'shinL', 7);
    s.loft([{ p: [f[0], 0.05, -0.06], r: [0.034, 0.045] }, { p: [f[0], 0.055, 0.03], r: [0.044, 0.052] }, { p: [f[0], 0.036, 0.12], r: [0.05, 0.034] }, { p: [f[0], 0.022, 0.19], r: [0.036, 0.018] }], W.strapD, { skin: ['footL', 'toeL'], seg: 7, caps: true, crease: 50 });
    if (g > 0) s.at(rig.at('armL'), [0, 0, 0.32], 1, () => { for (let i = 1; i >= 0; i--) s.plate((u, v) => { const a = lerp(-1.7, 1.7, u), r = (0.115 - i * 0.008) * (0.55 + 0.45 * Math.min(1, v * 1.6 + i)); return [Math.cos(a) * r * 1.05, 0.075 - i * 0.075 - v * 0.095, Math.sin(a) * r * 1.12]; }, i ? W.brassD : W.brass, { skin: () => ['armL', 0.35 + i * 0.25, 'shL', 0.65 - i * 0.25], inner: true, trimPaint: W.brassL, nu: 6, nv: 1, trim: 0.14, from: [0, -0.05, 0], thick: 0.014, crease: 26 }); }); });
  // Haupt: gewickeltes Kopftuch mit Nackenfahne, darunter das Knochengesicht
  s.at([0, hd[1] * -0.16, hd[2] * -0.16], [0, 0, 0], 1.16, () => { dryFace(s, { eye: W.sun, cover: 0.42 }); const q = rig.at('head'); for (const [y, rx, rz, w, tx, tz, p] of [[0.2, 0.128, 0.142, 0.036, -0.2, 0.18, W.dye], [0.238, 0.124, 0.136, 0.036, 0.1, -0.2, W.dyeD], [0.272, 0.104, 0.114, 0.034, -0.1, 0.1, W.dye]] as const) s.at([0, q[1] + y, q[2] - 0.012], [tx, 0, tz], 1, () => s.loft([[-w, 0.86], [-w * 0.6, 1.02], [w * 0.5, 1.02], [w, 0.84]].map(([d, k]) => ({ p: [0, d!, 0] as V3, r: [rx * k!, rz * k!] as [number, number] })), p, { skin: 'head', seg: 11, flat: true, crease: 45, hatch: 1.2 })); s.ball([0, q[1] + 0.285, q[2] - 0.012], [0.09, 0.05, 0.098], W.dyeD, { skin: 'head', seg: 9, rows: 4 }); s.ball([0, q[1] + 0.215, q[2] + 0.135], [0.022, 0.026, 0.014], W.brassL, { skin: 'head', seg: 6, rows: 3, noOcc: true }); });
  s.cloth((u, v) => { const n = TK.length - 1, f = Math.min(n - 1e-6, v * n), i = Math.floor(f), k = f - i, a = TK[i]!, b = TK[i + 1]!, w = lerp(0.1, 0.13, v) * (u * 2 - 1); return [lerp(a[0], b[0], k) + w, lerp(a[1], b[1], k) + 0.02 * Math.sin(u * 5) * v, lerp(a[2], b[2], k) + 0.018 * Math.sin(u * 9) - 0.02 * (u * 2 - 1) ** 2]; }, W.dye, { skin: (_x, _y, _z, _u, v) => { if (v < 0.06) return ['head', 1]; const r = v * 3 - 0.5, a = Math.max(0, Math.min(2, Math.floor(r))), k = Math.max(0, Math.min(1, r - a)); return ['tuch' + a, 1 - k, 'tuch' + Math.min(2, a + 1), k]; }, nu: 4, nv: 5, side: 1, thick: 0.012, hem: W.linen, hemW: 0.08, wear: 0.16, crease: 60, hatch: 0.05 });
  // Spiegel
  s.held('L', (k) => {
    const o = { skin: k, noOcc: true } as const, from: V3 = [0, 0, -1], F = face(0.955), H0 = 0.44; // Horizont
    surface(s, (u, v) => F(u, v * H0), NIGHT, { ...o, nu: 4, nv: 6, from, hatch: 0.8, crease: 60, shade: () => 1.25 }); surface(s, (u, v) => { const q = F(u, lerp(H0, 1, v)); return [q[0], q[1] + (v === 0 ? 0.035 * Math.sin(u * 7) : 0), q[2]]; }, DUNE, { ...o, nu: 4, nv: 4, from, hatch: 1.45, crease: 60, shade: (_u, v) => 1.3 - 0.35 * bump(v, 0.35, 0.12) - 0.3 * bump(v, 0.75, 0.1) });
    // gespiegelte Sonne am Horizont und schräge Glanzstreifen
    const G = face(0.955, 0.012); s.patch((u, v) => G(1 - u, v), [0.42, 0.36], Array.from({ length: 10 }, (_, i): [number, number] => { const a = (i / 10) * 2 * PI; return [0.42 + Math.sin(a) * 0.17, 0.36 - Math.cos(a) * 0.078]; }), W.sun, { ...o, line: false, from, lift: 0.002 }); for (const [u, w] of [[0.62, 0.02], [0.72, 0.034], [0.2, 0.016]] as const) s.crack((a, v) => G(1 - a, v), [[1 - u - 0.18, 0.12], [1 - u, 0.42], [1 - u + 0.12, 0.62]], w, GLINT, { ...o, from, lift: 0.004 });
    // Rahmen: breites Band, unten rechts ausgebrochen, oben halbe Sonne mit Strahlen
    const edge = (kk: number, z: number) => [...Array.from({ length: 11 }, (_, i): V3 => face(kk, z)(0, 1 - i / 10)), ...Array.from({ length: 9 }, (_, i): V3 => face(kk, z)(1, i / 10))]; const E = edge(1, 0.015); s.tube([E[0]!, ...E, [0.28, -HH * 0.72, 0.1], [0.32, -HH * 0.86, 0.1], [0.12, -HH * 0.93, 0.13], [0.06, -HH, 0.135], E[0]!], 0.038, W.brass, { ...o, seg: 5, steps: 36, crease: 36, hatch: 1.4, caps: false });
    for (let i = 0; i < 7; i++) { const a = lerp(-1.35, 1.35, i / 6), r = i % 2 ? 0.2 : 0.28; s.loft([{ p: [Math.sin(a) * 0.11, HH + 0.0 + Math.cos(a) * 0.11, 0.12], r: [0.03, 0.018] }, { p: [Math.sin(a) * (0.11 + r * 0.5), HH + Math.cos(a) * (0.11 + r * 0.5), 0.12], r: [0.022, 0.014] }, { p: [Math.sin(a) * (0.11 + r), HH + Math.cos(a) * (0.11 + r), 0.12], r: 0.004 }], i === 5 ? W.brassD : W.brassL, { ...o, seg: 4, crease: 20, caps: true }); } s.ball([0, HH - 0.005, 0.13], [0.125, 0.125, 0.05], W.brass, { ...o, seg: 9, rows: 5 }); s.ball([0, HH, 0.165], [0.06, 0.06, 0.03], W.sun, { ...o, seg: 7, rows: 4, line: false });
    for (const [u, v] of [[0.03, 0.42], [0.97, 0.42], [0.04, 0.72], [0.96, 0.6]] as const) { const q = face(1, 0.03)(u, v); s.ball(q, 0.055, W.brassD, { ...o, seg: 6, rows: 3 }); }
    // Rückseite: Bretter, Querhölzer, Riemen
    surface(s, (u, v) => { const q = face(0.97, -0.02)(u, v); return [q[0], q[1], q[2] - 0.004]; }, W.wood, { ...o, nu: 2, nv: 9, from: [0, 0, 2], hatch: 0, crease: 30, shade: (u) => 0.85 + 0.3 * Math.abs(Math.sin(u * PI * 4)) }); for (const y of [0.42, -0.4]) s.tube([[-0.37, y, 0.03], [0, y, 0.075], [0.37, y, 0.03]], 0.032, W.strapD, { ...o, seg: 5, steps: 3, caps: true, crease: 30 }); s.tube([[0.02, 0.4, 0.06], [0.01, 0.12, -0.02], [0, 0, -0.03], [0.01, -0.14, -0.01], [0.02, -0.4, 0.06]], 0.018, W.strap, { ...o, seg: 5, steps: 6 });
    // Blendung: heller Schein über der ganzen Fläche
    surface(s, (u, v) => face(0.9, 0.03)(u, lerp(0.05, 0.95, v)), W.hot, { skin: 'x_glanz', noOcc: true, line: false, nu: 4, nv: 4, from, crease: 60 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.2, L = i % 2 ? 0.75 : 1.15; s.loft([{ p: [Math.sin(a) * 0.2, Math.cos(a) * 0.35, 0.18], r: [0.07, 0.02] }, { p: [Math.sin(a) * L * 0.75, Math.cos(a) * L * 1.05, 0.2], r: 0.006 }], W.hot, { skin: 'x_glanz', seg: 4, caps: true, noOcc: true, line: false }); }
  });
  // Kurzspeer
  grip(s, 'R', '#8a644c', { size: 1.2, wrist: 0.045 });
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, END, 0], [0, 0.1, 0], [0, TIP - 0.3, 0]], 0.024, W.wood, { ...o, seg: 6, steps: 3, hatch: 0 }); for (const y of [-0.06, 0.02, TIP - 0.34]) s.loft([[-0.03, 0.026], [-0.02, 0.038], [0.02, 0.038], [0.03, 0.026]].map(([d, r]) => ({ p: [0, y + d!, 0] as V3, r: r! })), y > 0.3 ? W.brass : W.strapD, { ...o, seg: 6, crease: 30 }); s.blade([{ y: TIP - 0.3, w: 0.03, t: 0.026 }, { y: TIP - 0.2, w: 0.09, t: 0.028 }, { y: TIP - 0.05, w: 0.05, t: 0.02 }, { y: TIP + 0.06, w: 0.004, t: 0.005 }], W.brass, W.brassL, o); s.ball([0, END, 0], 0.036, W.brassD, { ...o, seg: 6, rows: 3 }); tail(s, [[0.03, TIP - 0.32, 0], [0.1, TIP - 0.42, 0.02], [0.13, TIP - 0.58, 0.01]], 0.035, W.dye, k); });
  const K = soft();
  return {
    key: 'mirror_bearer', geometry: s.finish(), rig, style: 'shield', height: 1.95, bound: 2.6, tip: [0, 0, TIP], clips: CLIPS, dissolve: '#f0d08a', wind: 0.6, capsules: [{ a: 0, b: 2, r: 0.16 }, { a: 15, b: 16, r: 0.1 }, { a: 19, b: 20, r: 0.1 }], opts: { handL: 'up', wide: 0.04, reach: TIP },
    stance: { hip: [0, -0.08, 0], hipR: [0.05, -0.1, 0], spine: [0.1, 0.03, 0], chest: [0.07, 0.05, 0], head: [-0.16, 0.04, 0.02], R: [-0.36, -0.66, 0.3], dR: [-0.04, 0.5, 0.86], ...ASIDE, fR: [-0.05, 0, -0.14], fL: [0.05, 0, 0.16] }, gait: { swing: 0.05, swingR: 0.25, sway: 1.2, bob: 1.1, lift: 0.85 },
    // Blitz auf dem Glas; der schwere Spiegel steht auf dem Boden, statt darin zu versinken
    extra: (c) => { const k = K(c, 'glanz', c.clip === 'cast' ? (c.u < 1 ? 0.55 * bump(c.u, 0.8, 0.22) : bump(c.u, 1.1, 0.24)) : 0, 40, 12); if (k < 0.12) hide(c, flare, 9); else c.S.s[flare] = 0.55 + 0.5 * k; const w = c.S.p[9]!, a = c.S.q[9]!, low = w.y - HH * Math.abs(1 - 2 * (a.x * a.x + a.z * a.z)) - WW * 0.8 * Math.abs(2 * (a.x * a.y + a.z * a.w)) - 0.16 * Math.abs(2 * (a.y * a.z - a.x * a.w)); if (low < 0.02) { w.y += 0.02 - low; c.S.p[flare]!.y += 0.02 - low; } },
  };
}
