/** Frostweberin: hohe, schmale Gestalt im Kleid aus gefrorenem Wasserfall. Hinter dem Haupt steht wie ein Kragen ihr Webrahmen aus Eiszapfen, das halbfertige Reiftuch fällt daraus über den Rücken; zwischen den langen Fingern spannt sich ein Faden. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, bone, cloth, foreFrame, glow, neck, skin } from '../parts/body';
import { chainSkin, skirtChains } from '../parts/gear';
import { PI, VOID, bump, clamp01, clawHand, lerp, profile, surface, type Surf } from './enemies_a_util';
import { icicle, sway } from './enemies_d_glacier';

type SkinFn = (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
const flat = { phased: true, blend: 0.2 } as const;
/** Weben: Die Hände führen den Faden, der Rahmen antwortet. Der Leib bleibt hoch und still. */
const CLIPS: ClipSet = {
  // Faden aus der linken Hand ziehen, spannen, von sich schnellen
  cast: { o: flat, k: [
    { u: 0.45, hip: [0, -0.05, -0.05], hipR: [0, -0.3, 0], spine: [0, -0.18, 0], chest: [-0.06, -0.22, 0], head: [0.08, 0.6, 0], R: [-0.66, 0.1, 0.02], dR: [-0.2, 0.8, 0.3], L: [0.2, -0.05, 0.74], dL: [0, 0.6, 0.8] },
    { u: 0.92, hip: [0, -0.06, -0.08], hipR: [0, -0.38, 0], spine: [-0.03, -0.22, 0], chest: [-0.12, -0.3, 0.04], head: [0.12, 0.8, 0], R: [-0.76, 0.24, -0.2], dR: [-0.3, 0.9, 0], L: [0.22, 0.02, 0.8], dL: [0, 0.6, 0.8] },
    { u: 1.06, hip: [0, -0.1, 0.1], hipR: [0.04, 0.22, 0], spine: [0.08, 0.16, 0], chest: [0.08, 0.2, 0], head: [-0.08, -0.4, 0], R: [-0.02, 0.02, 0.98], dR: [0, 0, 1], L: [0.55, -0.3, 0.3], dL: [0.4, 0.2, 0.8], fL: [0.03, 0, 0.24], fR: [-0.03, 0, -0.2, 0.3] },
    { u: 1.8, hip: [0, -0.09, 0.09], hipR: [0.04, 0.26, 0], spine: [0.08, 0.18, 0], chest: [0.08, 0.24, 0], head: [-0.08, -0.45, 0], R: [0.1, -0.06, 0.94], dR: [0.1, -0.1, 1], L: [0.58, -0.36, 0.24], fL: [0.03, 0, 0.24], fR: [-0.03, 0, -0.2, 0.3] } ] },
  // Rahmen anrufen: beide Hände fahren am Gewebe hinauf und öffnen sich über dem Haupt
  castUp: { o: flat, k: [
    { u: 0.5, hip: [0, -0.1, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [0.2, 0, 0], R: [-0.14, -0.4, 0.6], dR: [0.3, 0.2, 0.9], L: [0.14, -0.46, 0.56], dL: [-0.3, 0.2, 0.9] },
    { u: 1.06, hip: [0, 0.02, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.24, 0, 0], R: [-0.44, 0.86, 0.12], dR: [-0.2, 1, 0], L: [0.5, 0.8, 0.12], dL: [0.2, 1, 0], fR: [-0.02, 0, -0.06, 0.3], fL: [0.02, 0, 0.08, 0.3] },
    { u: 2.05, hip: [0, 0.02, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.22, 0, 0], R: [-0.56, 0.78, 0.06], dR: [-0.3, 1, 0], L: [0.62, 0.72, 0.06], dL: [0.3, 1, 0], fR: [-0.02, 0, -0.06, 0.3], fL: [0.02, 0, 0.08, 0.3] } ] },
  // Fäden in den Boden legen: tief herab, die Finger spreizen sich über dem Schnee
  castGround: { o: flat, k: [
    { u: 0.55, hip: [0, 0.0, -0.05], hipR: [-0.04, 0, 0], spine: [-0.12, 0, 0], chest: [-0.16, 0, 0], head: [0.05, 0, 0], R: [-0.3, 0.6, 0.4], dR: [0, 1, 0.2], L: [0.34, 0.52, 0.42], dL: [0, 1, 0.2] },
    { u: 1.06, hip: [0, -0.3, 0.05], hipR: [0.26, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.5, 0, 0], R: [-0.42, -0.62, 0.66], dR: [-0.2, -0.6, 0.8], L: [0.46, -0.6, 0.66], dL: [0.2, -0.6, 0.8], fR: [-0.05, 0, -0.26, 0.5], fL: [0.05, 0, 0.22] },
    { u: 2.1, hip: [0, -0.28, 0.05], hipR: [0.24, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.48, 0, 0], R: [-0.6, -0.58, 0.54], dR: [-0.3, -0.6, 0.7], L: [0.64, -0.56, 0.54], dL: [0.3, -0.6, 0.7], fR: [-0.05, 0, -0.26, 0.5], fL: [0.05, 0, 0.22] } ] },
  // anhaltend weben: Die Hände kreuzen sich im Takt des Schiffchens
  channel: { o: { ...flat, add: (p, t, u) => { const k = clamp01((u - 0.4) * 2) * clamp01((2.7 - u) * 2), a = Math.sin(t * 5.2); p[15]! += 0.2 * a * k; p[16]! += 0.16 * Math.cos(t * 5.2) * k; p[21]! += 0.2 * a * k; p[22]! -= 0.16 * Math.cos(t * 5.2) * k; p[10]! += 0.09 * a * k; p[14]! += 0.06 * a * k; } }, k: [
    { u: 0.6, hip: [0, -0.04, 0], spine: [0.02, 0, 0], chest: [-0.04, 0, 0], head: [0.1, 0, 0], R: [-0.34, 0.1, 0.66], dR: [0.1, 0.6, 0.8], L: [0.34, 0.04, 0.66], dL: [-0.1, 0.6, 0.8] },
    { u: 2.3, hip: [0, -0.03, 0], spine: [0, 0, 0], chest: [-0.08, 0, 0], head: [0.06, 0, 0], R: [-0.36, 0.22, 0.64], dR: [0.1, 0.7, 0.7], L: [0.36, 0.16, 0.64], dL: [-0.1, 0.7, 0.7] } ] },
};
/** Leuchten des Rahmens je Clip: steigt beim Ausholen, klingt nach dem Wirken ab */
const WEAVES: ReadonlySet<string> = new Set(['cast', 'castUp', 'castGround', 'channel', 'summon', 'throw']);

export function frostWeaver(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.52, legL: 0.5, hipW: 0.08, shW: 0.15, shH: 0.21, spine: 0.15, chest: 0.19, neckH: 0.22, neck: 0.14, armU: 0.36, armL: 0.38, head: 0.225 })), H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head;
  const robe = { y0: H + 0.06, y1: 0.03, r0: [0.11, 0.092] as [number, number], r1: [0.37, 0.4] as [number, number], n: 6, segs: 2 }, rn = skirtChains(rig, { ...robe, stiff: 0.24, gravity: 3, drag: 5 });
  // Rahmen: Pfosten, Querholz und Fäden drehen sich um den Schulteransatz
  const F0: V3 = [0, sh + 0.02, -0.15], xFrame = rig.bone('x_rahmen', 'chest', F0), xGlow = rig.bone('x_faeden', 'chest', F0), xSpan = rig.bone('x_spann', 'chest', [0, 0, 0]);
  const TL: V3 = [0.5, sh + 0.76, -0.42], TR: V3 = [-0.45, sh + 0.56, -0.36], BL: V3 = [0.23, sh - 0.12, -0.2], BR: V3 = [-0.22, sh - 0.12, -0.19];
  const fall = [-1, 0, 1].map((x, i) => { const n = 'tuch' + 'abc'[i], pts = [0, 1, 2, 3].map((k): V3 => [x * lerp(0.2, 0.33, k / 3) + 0.03, lerp(sh - 0.08, 0.1, k / 3), lerp(-0.2, -0.54, (k / 3) ** 0.8)]); rig.chain(n, 'chest', pts, { stiff: 0.05, gravity: 7, drag: 4, pad: 0.06, radial: [0, 0, -1], ...(i ? { side: 'tuch' + 'abc'[i - 1] } : {}) }); return n; });
  const s = new Sculpt(rig, detail);
  const deep = cloth('#4c6584', '#3b5273', { raw: true, noise: 0.25 }), mid = cloth('#587896', '#7fa2bd', { raw: true, noise: 0.2 }), pale = cloth('#87a8c0', '#c3d8e4', { raw: true, noise: 0.15 }), ice: Paint = { c: '#a9c8dc', c2: '#dcebf2', raw: true, noise: 0.12 }, iceD: Paint = { c: '#6f97b6', c2: '#b4d1e2', raw: true, noise: 0.18 };
  const hand = skin('#93a9ba', '#4b617a', { raw: true }), mask = bone('#f4efdf', '#dfe4e6', { raw: true, noise: 0.05, stipple: true, glow: 0.34, ao: false }), hair = cloth('#27364c', '#5d7a96', { raw: true, noise: 0.2 }), cold = glow('#9fe4ff', 0.9);

  // Leib: schmales Mieder, von Eiszungen umschlossen
  const Y = (t: number) => H + (sh - H) * t, P = profile([[Y(-0.2), 0.1, 0.085, 0.09, 0], [Y(0), 0.106, 0.084, 0.092, 0], [Y(0.3), 0.074, 0.064, 0.07, 0], [Y(0.68), 0.112, 0.098, 0.092, 0], [Y(0.95), 0.122, 0.07, 0.09, -0.012], [Y(1.1), 0.062, 0.052, 0.06, -0.012], [Y(1.24), 0.04, 0.04, 0.04, -0.006]]);
  surface(s, (u, v) => P(u * 2 * PI + PI, Y(lerp(-0.2, 1.24, v))), deep, { skin: ['hips', 'spine', 'chest'], nu: 14, nv: 8, from: [0, Y(0.5), 0], hatch: 0.15, shade: (u) => 0.9 + 0.25 * Math.cos(u * 2 * PI * 6) });
  for (const [a, y0, y1, w] of [[-0.62, 1.02, 0.36, 0.07], [0.1, 0.92, 0.02, 0.06], [0.7, 1.0, 0.22, 0.075], [-0.25, 0.7, -0.05, 0.05]] as const) s.plate((u, v) => P(a + (u - 0.5) * 2 * w * 7 * (1 - v ** 2) * (0.6 + 0.6 * Math.sin(Math.min(1, v * 2) * PI / 2)), Y(lerp(y0, y1, v)), 0.012), mid, { skin: ['spine', 'chest'], trimPaint: ice, nu: 2, nv: 4, trim: 0.13, from: [0, Y(0.5), 0], thick: 0.014, hatch: 0 });
  s.both((sd) => {
    arm(s, deep, { r: 0.82, sleeve: 0.2 }); clawHand(s, hand, { len: 0.34, r: 0.0145, k: 1.1, curl: 0.75, spread: 1.25, seg: 4 });
    foreFrame(s, () => { const L = rig.body.armL; // Ärmelkante: Zapfen hängen vom Unterarm wie von einem Dachrand
      s.cloth((u, v) => { const a = lerp(-2.2, 2.2, u), r = lerp(0.055, 0.075, v); return [Math.cos(a) * r, 0.04 - v * L * 0.86, Math.sin(a) * r * 1.1]; }, mid, { skin: ['armL', 'foreL'], nu: 6, nv: 3, from: [0, -L * 0.4, 0], hem: ice, hemW: 0.12, thick: 0.012, hatch: 0 });
      const n = sd > 0 ? 5 : 4; for (let i = 0; i < n; i++) { const y = -0.02 - (i / (n - 1)) * L * 0.8, l = (sd > 0 ? 0.3 : 0.19) * (0.6 + 0.4 * Math.sin((i + 0.6) * 1.3)); icicle(s, [0, y, -0.05], [0.02, y - 0.05, -0.05 - l], 0.024, i % 2 ? iceD : ice, 'foreL'); } });
  });

  // Kleid: drei gefrorene Fälle übereinander, jeder bricht in Zapfen ab; hinten links läuft er in eine lange Schleppe aus
  const rob = (k: number, flare = 0): Surf => (u, v) => { const a = u * 2 * PI, col = 0.15 * Math.abs(Math.sin(a * 5.5 + 0.4)) + 0.05 * Math.abs(Math.sin(a * 9 + 1)), f = 1 + (0.25 + v) * col + (0.42 * Math.max(0, Math.cos(a - 2.6)) ** 2 + flare) * v ** 2, b = 0.2 * Math.sin(v * PI); return [Math.sin(a) * (lerp(robe.r0[0], robe.r1[0], v ** 1.35) + k) * f * (1 - b), lerp(robe.y0, robe.y1, v), Math.cos(a) * (lerp(robe.r0[1], robe.r1[1], v ** 1.35) + k) * f * (1 - b)]; };
  const rs = chainSkin(rig, rn, true) as SkinFn, col = (u: number) => 0.8 + 0.4 * Math.abs(Math.sin(u * 2 * PI * 5.5 + 0.4));
  s.cloth(rob(0), deep, { skin: rs, nu: 26, nv: 5, from: [0, 0.6, 0], wear: 0.1, thick: 0.014, crease: 36, hatch: 0, shade: (u) => col(u) });
  const tier = (k: number, v0: number, v1: number, p: Paint, n: number, len: number, a0: number, a1: number, seed: number) => { const g = rob(k, 0.04), U = (u: number) => lerp(a0, a1, u);
    s.cloth((u, v) => g(U(u), lerp(v0, v1, v)), p, { skin: (x, y, z, u, v) => rs(x, y, z, (U(u) + 1) % 1, lerp(v0, v1, v)), nu: Math.round((a1 - a0) * 24), nv: 3, from: [0, 0.6, 0], thick: 0.016, crease: 34, hatch: 0, shade: (u, v) => col(U(u)) * (1.05 - 0.12 * v) });
    for (let i = 0; i < n; i++) { const u = U((i + 0.5) / n), q = g(u, v1 - 0.02), e = g(u, v1 + 0.1), l = len * (0.45 + 0.9 * noise3(i * 1.7, seed, 3)), o = rn[(Math.round(u * 6) + 6) % 6]! + (v1 > 0.55 ? 1 : 0); icicle(s, [q[0], q[1] + 0.03, q[2]], [lerp(q[0], e[0], 0.7), Math.max(0.02, q[1] - l), lerp(q[2], e[2], 0.7)], 0.055, i % 3 ? p : ice, o); } };
  tier(0.014, 0.4, 0.74, mid, 12, 0.3, 0, 1, 2); tier(0.034, 0.0, 0.42, pale, 9, 0.4, -0.16, 0.62, 5); tier(0.05, 0.0, 0.24, ice, 4, 0.34, 0.62, 0.9, 8);

  // Kopf: schmale helle Maske mit gesenkten Lidern, das Haar zum hohen Knoten gesteckt, zwei Webnadeln schräg darin
  neck(s, hand, 0.68); const mc: V3 = [0, c[1] + h * 0.5, c[2] + 0.03]; s.ball([0, mc[1], c[2] - 0.005], [h * 0.4, h * 0.56, h * 0.48], hair, { skin: 'head', seg: 9, rows: 5 });
  s.loft([{ p: [0, mc[1] + 0.05, mc[2] - 0.08], r: [0.075, 0.07] }, { p: [0.012, mc[1] + 0.14, mc[2] - 0.12], r: [0.06, 0.055] }, { p: [0.03, mc[1] + 0.2, mc[2] - 0.15], r: [0.074, 0.068] }, { p: [0.045, mc[1] + 0.27, mc[2] - 0.17], r: [0.045, 0.04] }, { p: [0.055, mc[1] + 0.31, mc[2] - 0.18], r: 0.008 }], hair, { skin: 'head', seg: 8, twist: 1.2, crease: 40, hatch: 0.2 });
  const WID = [[0, 0.05], [0.14, 0.1], [0.36, 0.112], [0.55, 0.106], [0.76, 0.072], [1, 0.022]] as const, wide = (v: number) => { let i = 0; while (i < WID.length - 2 && v > WID[i + 1]![0]) i++; const a = WID[i]!, b = WID[i + 1]!; return lerp(a[1], b[1], clamp01((v - a[0]) / (b[0] - a[0]))); };
  const mf: V3 = [0, mc[1], mc[2] - 0.2], face: Surf = (u, v) => { const y = lerp(0.15, -0.19, v), a = ((u * 2 - 1) * wide(v)) / 0.125; return [Math.sin(a) * 0.125, mc[1] + y, mc[2] - 0.004 + Math.cos(a) * 0.112 - 2.2 * Math.max(0, y) ** 2 - 1.2 * Math.min(0, y + 0.05) ** 2]; };
  s.plate(face, mask, { skin: 'head', nu: 8, nv: 8, trim: 0.05, from: mf, thick: 0.016, raise: 0.002, hatch: 0.1, crease: 30, ridge: (u, v) => { const d = Math.abs(u - 0.5); return 0.03 * bump(d, 0, 0.07) * bump(v, 0.5, 0.16) + 0.016 * bump(v, 0.3 + d * 0.16, 0.05) * Math.min(1, d * 7) - 0.014 * bump(d, 0.24, 0.13) * bump(v, 0.43, 0.06) + 0.01 * bump(d, 0, 0.12) * bump(v, 0.79, 0.03); } });
  s.both((sd) => { const e = [0.6, 0.74, 0.88].map((u, i): V3 => { const q = face(u, 0.45 + 0.02 * i - 0.03 * (i === 1 ? -1 : 0)); return [q[0], q[1], q[2] + 0.016]; }); s.tube(e, (t) => 0.017 * Math.sin(lerp(0.4, 2.8, t)), VOID, { skin: 'head', seg: 5, steps: 5, flat: 0.6, noOcc: true, line: false }); s.tube(e.map((q): V3 => [q[0], q[1] - 0.003, q[2] + 0.008]), (t) => 0.0085 * Math.sin(t * PI), cold, { skin: 'head', seg: 4, steps: 5, noOcc: true, line: false });
    if (sd > 0) s.crack(face, [[0.76, 0.52], [0.74, 0.66], [0.7, 0.82]], 0.007, iceD, { skin: 'head', from: mf, lift: 0.02 }); }); // gefrorene Träne links
  icicle(s, [-0.1, mc[1] + 0.1, mc[2] - 0.08], [0.27, mc[1] + 0.34, mc[2] - 0.17], 0.013, ice, 'head', 1.6); icicle(s, [0.1, mc[1] + 0.14, mc[2] - 0.12], [-0.2, mc[1] + 0.31, mc[2] - 0.15], 0.012, iceD, 'head', 1.6);

  // Webrahmen: zwei ungleiche Pfosten, Querholz mit stehenden und hängenden Zapfen
  s.keep(() => {
    const fk: Skin = 'x_rahmen', bar = (t: number): V3 => curve([[TL[0] + 0.16, TL[1] - 0.05, TL[2]], TL, [0.04, sh + 0.8, -0.43], TR, [TR[0] - 0.13, TR[1] - 0.09, TR[2]]], t), low = (t: number): V3 => [lerp(BL[0], BR[0], t), BL[1] - 0.03 * Math.sin(t * PI), BL[2] - 0.05 * Math.sin(t * PI)];
    s.loft([0, 0.16, 0.36, 0.6, 0.82, 1].map((t, i) => ({ p: curve([BL, [0.4, sh + 0.22, -0.3], TL, [TL[0] + 0.07, TL[1] + 0.2, TL[2] - 0.03]], t), r: [0.034, 0.05, 0.04, 0.048, 0.034, 0.006][i]! })), iceD, { skin: fk, seg: 6, crease: 14, caps: true, hatch: 0 });
    s.loft([0, 0.2, 0.45, 0.72, 1].map((t, i) => ({ p: curve([BR, [-0.37, sh + 0.18, -0.27], TR, [TR[0] - 0.03, TR[1] + 0.12, TR[2] - 0.02]], t), r: [0.03, 0.044, 0.036, 0.04, 0.006][i]! })), iceD, { skin: fk, seg: 6, crease: 14, caps: true, hatch: 0 });
    s.loft([0, 0.1, 0.25, 0.42, 0.58, 0.75, 0.9, 1].map((t, i) => ({ p: bar(t), r: [0.006, 0.036, 0.052, 0.04, 0.052, 0.042, 0.03, 0.006][i]! })), ice, { skin: fk, seg: 6, crease: 14, caps: true, hatch: 0 });
    s.tube([0, 0.33, 0.66, 1].map(low), 0.028, iceD, { skin: fk, seg: 5, steps: 3, crease: 14 });
    for (const [t, l, x] of [[0.24, 0.2, 0.02], [0.36, 0.34, 0.03], [0.5, 0.24, 0], [0.62, 0.14, -0.02]] as const) { const q = bar(t); icicle(s, q, [q[0] + x * 2, q[1] + l, q[2] - 0.07], 0.036, ice, fk); }
    for (const [t, l] of [[0.07, 0.34], [0.14, 0.2], [0.86, 0.17], [0.93, 0.27]] as const) { const q = bar(t); icicle(s, [q[0], q[1] + 0.01, q[2]], [q[0] + (q[0] > 0 ? 0.03 : -0.03), q[1] - l, q[2] - 0.01], 0.03, iceD, fk); }
    // Kettfäden, links schon zu Reiftuch verwoben; davor dieselben Fäden als Licht
    const web: Surf = (u, v) => { const a = bar(lerp(0.27, 0.73, u)), b = low(u), k = Math.sin(v * PI) * 0.03; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), lerp(a[2], b[2], v) - k]; };
    s.cloth((u, v) => web(u * 0.7, lerp(0.05 + 0.3 * u ** 1.5, 1, v)), deep, { skin: fk, nu: 7, nv: 5, from: [0, sh + 0.3, 0.6], thick: 0.01, wear: 0, crease: 50, hatch: PI / 2, shade: (u, v) => 0.95 + 0.25 * Math.cos(u * 22) * Math.cos(v * 16) });
    for (let i = 0; i < 6; i++) { const u = 0.06 + i * 0.176, a = web(u, 0.02), b = web(u, 0.98), m = web(u, 0.5); s.tube([a, m, b], 0.011, pale, { skin: fk, seg: 3, steps: 2, noOcc: true, line: false }); s.tube([a, m, b].map((q): V3 => [q[0], q[1], q[2] + 0.028]), (t) => 0.017 - 0.008 * Math.abs(t - 0.5), cold, { skin: 'x_faeden', seg: 3, steps: 3, noOcc: true, line: false }); }
    for (const [v, u0, u1] of [[0.28, 0.02, 0.6], [0.52, 0.0, 0.98], [0.76, 0.1, 0.8]] as const) s.tube([0, 0.5, 1].map((k): V3 => { const q = web(lerp(u0, u1, k), v + 0.04 * Math.sin(k * 6)); return [q[0], q[1], q[2] + 0.034]; }), 0.012, cold, { skin: 'x_faeden', seg: 3, steps: 4, noOcc: true, line: false });
  });
  // Das Reiftuch fällt vom unteren Holz als Schleppe herab
  s.cloth((u, v) => { const x = u * 2 - 1; return [x * lerp(0.21, 0.36, v) + 0.03, lerp(sh - 0.1, 0.08, v), lerp(-0.22, -0.56, v ** 0.8) + 0.12 * Math.abs(x) ** 2 * (1 - v * 0.4) + 0.035 * (0.3 + v) * Math.sin(u * 17)]; }, mid, { skin: chainSkin(rig, fall), nu: 11, nv: 6, side: 1, wear: 0.34, thick: 0.014, crease: 45, hem: pale, hemW: 0.22, hatch: 0, shade: (u, v) => 1.02 - 0.32 * Math.sin(u * 17) * (0.4 + v) });
  // gespannter Faden, eine Einheit lang entlang +Y; `extra` legt ihn zwischen die Hände
  s.keep(() => {
    s.later(() => { const pts: V3[] = [[0, 0, 0], [0, 0.5, 0], [0, 1, 0]]; s.tube(pts, 0.016, cold, { skin: 'x_spann', seg: 3, steps: 2, noOcc: true, line: false }); });
  });

  const bend = sway(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), lit = new WeakMap<object, number>();
  const extra = (cx: ExtraCtx) => {
    const S = cx.S, on = WEAVES.has(cx.clip) ? clamp01(cx.u * 1.5) * clamp01((3 - cx.u) * 1.4) : 0, w = bend(cx), pulse = 0.93 + 0.07 * Math.sin(cx.t * 11); let k = lit.get(S) ?? 0; k += (on - k) * (1 - Math.exp(-9 * cx.dt)); lit.set(S, k);
    q.setFromEuler(e.set(w.x * 0.8 - 0.12 * k + 0.02 * Math.sin(cx.t * 1.1), w.y * 0.5, w.z + 0.03 * Math.sin(cx.t * 0.83 + 1))); S.q[xFrame]!.multiply(q); S.q[xGlow]!.multiply(q); S.s[xGlow] = k < 0.02 ? 0.001 : (0.55 + 0.45 * k) * (0.98 + 0.02 * pulse);
    // Faden zwischen den Mittelfingern; reißt beim Sterben
    a.set(0.05, -0.2, 0.03).applyQuaternion(S.q[B.handL]!).add(S.p[B.handL]!); b.set(-0.05, -0.2, 0.03).applyQuaternion(S.q[B.handR]!).add(S.p[B.handR]!); b.sub(a); const l = b.length(); S.p[xSpan]!.copy(a); S.q[xSpan]!.setFromUnitVectors(up, b.divideScalar(l || 1)); S.s[xSpan] = cx.clip === 'death' || l > 1.15 ? 0.001 : l;
  };
  return {
    key: 'frost_weaver', geometry: s.finish(), rig, style: 'focus', height: 2.2, extra, clips: CLIPS, dissolve: '#9fdcff', wind: 0.6, bound: 2.7, tip: [0, 0, 0.18],
    stance: { hip: [0, 0, 0], hipR: [0, 0.04, 0], spine: [0.02, 0.02, 0.01], chest: [0.02, 0.02, 0.02], head: [0.12, 0.02, -0.06], R: [-0.24, -0.34, 0.52], dR: [0.1, 0.5, 0.8], L: [0.26, -0.24, 0.56], dL: [-0.1, 0.5, 0.8], fR: [-0.01, 0, -0.04], fL: [0.01, 0, 0.06] },
    gait: { swing: 0.12, swingR: 0.12, sway: 0.5, bob: 0.35, stride: 0.7, lift: 0.45 }, capsules: [{ a: B.hips, b: B.chest, r: 0.12 }, { a: B.legL, b: B.shinL, r: 0.09 }, { a: B.legR, b: B.shinR, r: 0.09 }],
  };
}
