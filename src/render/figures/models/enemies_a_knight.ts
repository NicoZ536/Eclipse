/** Verfluchter Ritter: dunkle Schieferplatte mit Altgold, Kammhelm mit Knochenschnabel, geborstener Wappenschild, Flügelkolben; in den Brüchen glüht der Fluch. */
import { Quaternion, Vector3 } from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { ExtraCtx, FigureModel } from '../model';
import { knightHelm, knightMace, knightShield } from './enemies_a_knight_gear';
import { armFrame, bone, boot, cloth, foreFrame, glow, handFrame, leather, metal } from '../parts/body';
import { capeChains, chainSkin, skirtChains } from '../parts/gear';
import { PI, about, bump, lerp, limb, profile, rift, ropeRing, surface, tatter, type Surf } from './enemies_a_util';

/** Eigene Bewegungen: der Schild schlägt beim Stoß, beim Urteil und Taumeln steht er frei neben dem Körper, im Tod klappt er nach außen und bleibt neben der Hand liegen. */
const CLIPS: ClipSet = {
  thrust: { k: [
    { u: 0.7, L: [-0.12, -0.36, 0.42], dL: [-0.35, 0.3, 0.9], R: [-0.5, -0.62, -0.2], dR: [-0.3, 0.45, 0.8], hip: [-0.02, -0.14, -0.12], hipR: [0.06, 0.3, 0], spine: [0.1, 0.2, 0], chest: [0.04, 0.3, 0], head: [-0.15, -0.7, 0], fR: [-0.05, 0, -0.28, 0], fL: [0.04, 0.02, 0.04, -0.12] },
    { u: 0.92, L: [-0.12, -0.36, 0.38], dL: [-0.35, 0.3, 0.9], R: [-0.5, -0.62, -0.24], dR: [-0.3, 0.45, 0.8], hipR: [0.06, 0.34, 0], chest: [0.04, 0.34, 0], head: [-0.15, -0.76, 0] },
    { u: 1.15, L: [0.18, 0, 0.99], dL: [0.4, 0.36, 0.9], R: [-0.5, -0.66, -0.36], dR: [-0.35, 0.5, 0.75], hip: [0.03, -0.17, 0.22], hipR: [0.14, -0.2, 0], spine: [0.16, -0.12, 0], chest: [0.08, -0.18, 0], head: [-0.32, 0.5, 0], fR: [-0.04, 0, -0.4, 0.6], fL: [0.05, 0, 0.44] },
    { u: 1.85, L: [0.2, -0.04, 0.96], dL: [0.42, 0.36, 0.88], R: [-0.5, -0.66, -0.32], dR: [-0.35, 0.5, 0.75], hip: [0.02, -0.17, 0.2], hipR: [0.13, -0.18, 0], spine: [0.15, -0.1, 0], chest: [0.08, -0.16, 0], head: [-0.32, 0.45, 0], fR: [-0.04, 0, -0.38, 0.55], fL: [0.05, 0, 0.44] },
  ] },
  slam: { k: [
    { u: 0.6, R: [-0.12, 0.9, -0.12], dR: [0, 0.6, -0.8], L: [0.62, -0.3, 0.3], dL: [0.7, 0.2, 0.7], hip: [0, 0.02, -0.08], hipR: [-0.1, -0.1, 0], spine: [-0.14, -0.05, 0], chest: [-0.18, -0.1, 0], head: [0.1, 0.2, 0], fR: [-0.05, 0, -0.18, 0.35], fL: [0.05, 0, 0.1, 0.3] },
    { u: 0.88, R: [-0.12, 0.94, -0.2], dR: [0, 0.45, -0.9], L: [0.66, -0.28, 0.24], dL: [0.75, 0.2, 0.65], hip: [0, 0.05, -0.06], hipR: [-0.14, -0.12, 0], spine: [-0.18, -0.05, 0], chest: [-0.22, -0.12, 0], head: [0.12, 0.24, 0], fR: [-0.05, 0, -0.18, 0.5], fL: [0.05, 0, 0.1, 0.45] },
    { u: 1.12, R: [0.02, -0.16, 0.94], dR: [0, 0.15, 1], L: [0.6, -0.32, 0.32], dL: [0.85, 0.45, 0.35], hip: [0, -0.2, 0.08], hipR: [0.26, 0.06, 0], spine: [0.28, 0.05, 0], chest: [0.22, 0.08, 0], head: [-0.42, -0.1, 0], fR: [-0.1, 0, -0.26, 0.4], fL: [0.1, 0, 0.34] },
    { u: 1.35, R: [0.02, -0.52, 0.74], dR: [0, 0.1, 1], L: [0.58, -0.34, 0.36], dL: [0.85, 0.5, 0.3], hip: [0, -0.26, 0.08], hipR: [0.3, 0.08, 0], spine: [0.3, 0.05, 0], chest: [0.26, 0.08, 0], head: [-0.5, -0.12, 0], fR: [-0.1, 0, -0.26, 0.5], fL: [0.1, 0, 0.34] },
    { u: 2.2, R: [0.02, -0.52, 0.72], dR: [0, 0.12, 1], L: [0.58, -0.36, 0.36], dL: [0.85, 0.48, 0.32], hip: [0, -0.24, 0.08], hipR: [0.27, 0.06, 0], spine: [0.27, 0.05, 0], chest: [0.23, 0.08, 0], head: [-0.45, -0.1, 0], fR: [-0.1, 0, -0.26, 0.45], fL: [0.1, 0, 0.34] },
  ] },
  stagger: { o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 }, k: [
    { u: 0.1, hip: [0.03, -0.12, -0.2], hipR: [-0.24, 0.15, 0], spine: [-0.2, 0.1, 0.06], chest: [-0.24, 0.2, 0.08], head: [0.35, -0.2, 0], R: [-0.75, -0.3, 0.2], dR: [-0.6, 0.6, 0.3], L: [0.72, -0.3, 0.3], dL: [0.75, 0.05, 0.65], fR: [-0.05, 0, -0.42, 0.3], fL: [0.05, 0.06, 0.14, -0.2] },
    { u: 0.35, hip: [-0.05, -0.28, -0.1], hipR: [0.26, 0.1, 0.05], spine: [0.3, 0, 0.08], chest: [0.26, -0.1, 0.1], head: [0.1, 0, 0.1], R: [-0.5, -0.66, 0.4], dR: [-0.4, 0, 0.9], L: [0.52, -0.4, 0.38], dL: [0.85, 0.42, 0.35], fR: [-0.08, 0, -0.35, 0.5], fL: [0.08, 0, 0.2] },
    { u: 0.72, hip: [0.02, -0.25, -0.06], hipR: [0.26, 0, -0.03], spine: [0.3, 0, -0.05], chest: [0.24, 0.05, -0.06], head: [0.02, 0, -0.08], R: [-0.48, -0.66, 0.4], dR: [-0.35, 0.05, 0.9], L: [0.5, -0.42, 0.38], dL: [0.85, 0.4, 0.4], fR: [-0.08, 0, -0.32, 0.45], fL: [0.08, 0, 0.2] },
  ] },
  death: { o: { phased: false, dur: 1.2, hold: true, fullBody: true, blend: 0.06 }, k: [
    { u: 0.12, hip: [0, -0.08, -0.12], hipR: [-0.2, 0.2, 0], spine: [-0.26, 0.2, 0.05], chest: [-0.36, 0.25, 0.1], head: [0.4, 0, 0], R: [-0.8, -0.1, 0.1], dR: [-0.7, 0.5, 0.2], L: [0.85, 0, 0.15], dL: [0.75, 0.25, 0.6], fR: [-0.05, 0, -0.3, 0.2], fL: [0.05, 0.03, 0.1], root: [0, 0, 0, 0, 0] },
    { u: 0.42, hip: [0, -0.42, -0.05], hipR: [0.15, 0.25, 0.08], spine: [0.4, 0.1, 0.1], chest: [0.4, 0.05, 0.1], head: [0.6, 0, 0.1], R: [-0.5, -0.75, 0.3], dR: [-0.5, -0.2, 0.8], L: [0.8, -0.2, 0.3], dL: [0.95, -0.05, 0.25], fR: [-0.1, 0.03, -0.42, 1.3], fL: [0.1, 0.02, -0.3, 1.2], root: [0, 0, 0, 0, 0] },
    { u: 0.62, hip: [0, -0.46, -0.02], hipR: [0.2, 0.25, 0.1], spine: [0.45, 0.1, 0.1], chest: [0.4, 0, 0.12], head: [0.65, 0, 0.1], L: [0.8, -0.1, 0.3], dL: [1, 0, 0], fR: [-0.1, 0.03, -0.44, 1.4], fL: [0.1, 0.02, -0.36, 1.3], root: [0.1, 0.1, 0.05, 0, 0] },
    { u: 0.8, L: [0.85, 0.05, 0.2], dL: [0.85, 0.05, -0.5], fR: [-0.12, 0.05, -0.3, 1.2], fL: [0.12, 0.06, -0.2, 1.1] },
    { u: 1, hip: [0, -0.015, 0], hipR: [-0.02, 0, 0], spine: [0.03, -0.05, 0], chest: [-0.02, -0.08, 0.05], head: [0.05, 0.6, 0.1], R: [-0.78, 0.32, 0.4], dR: [-0.5, 0.86, -0.06], L: [0.76, 0.34, 0.2], dL: [-0.07, 0.12, -0.98], fR: [-0.12, -0.08, 0.0, 1.0], fL: [0.14, -0.06, 0.0, 1.0], root: [0.2, 1.5, 0, 0.2, 0] } ] },
};

/** Weg des Schilds im Tod relativ zur Hand (Brustsystem, z = zum Boden) und Drehung um die eigene Achse */
const SLIP = new Vector3(0.36, -0.1, 0.005), TWIST = -0.32, slip = new Vector3(), twist = new Quaternion(), FACE = new Vector3(0, 0, 1);
/** Tod: beim Aufschlag rutscht der Schild aus der Hand und bleibt flach neben ihr liegen. */
function dropShield(c: ExtraCtx) {
  if (c.clip !== 'death' || c.u < 0.72) return; const k = Math.min(1, (c.u - 0.72) / 0.28), e = k * k * (3 - 2 * k), w = B.wpnL;
  c.S.p[w]!.add(slip.copy(SLIP).multiplyScalar(e).applyQuaternion(c.S.q[B.chest]!)); c.S.q[w]!.multiply(twist.setFromAxisAngle(FACE, TWIST * e));
}

export function cursedKnight(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.245, hipW: 0.12, neckH: 0.2, neck: 0.07, head: 0.24, armU: 0.3, armL: 0.28, legU: 0.42, legL: 0.42 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  const cap = { y0: sh + 0.05, y1: 0.3, w0: 0.19, w1: 0.36, z0: -0.18, z1: -0.34, cols: 2, segs: 3 }, cn = capeChains(rig, { ...cap, stiff: 0.02, gravity: 14, drag: 6 });
  const coat = { y0: H + 0.02, y1: 0.36, r0: [0.165, 0.14] as [number, number], r1: [0.255, 0.26] as [number, number], n: 5, segs: 2, name: 'coat' }, sn = skirtChains(rig, coat);
  const s = new Sculpt(rig, detail);
  const slate: Paint = metal('#8d96b0', '#5c6382', { raw: true, metal: 0.5, noise: 0.3 }), gold: Paint = metal('#dcb862', '#a5813e', { raw: true, metal: 0.4, noise: 0.3 }), mail = metal('#565a74', '#3e4058', { raw: true, metal: 0.3, noise: 0.5 });
  const wine = cloth('#7a4478', '#50305a', { raw: true, noise: 0.25 }), wine2 = cloth('#5e3768', '#402a50', { raw: true, noise: 0.35 }), hide = leather('#4a4046', '#353039', { raw: true }), visorP = bone('#fbf0d6', '#e2d4b0', { raw: true, noise: 0.1 }), rot = glow('#a35cff', 0.85), eye = glow('#c78bff', 1);

  // Rumpf unter der Platte; Harnisch aus zwei Schalen mit Grat, darunter ein Schurz aus Lamellen
  const P = profile([[H - 0.13, 0.12, 0.1, 0.11, 0], [H, 0.155, 0.12, 0.13, 0], [H + 0.12, 0.15, 0.115, 0.115, 0], [H + 0.27, 0.205, 0.16, 0.145, 0], [sh - 0.04, 0.215, 0.15, 0.145, -0.01], [sh + 0.06, 0.16, 0.1, 0.12, -0.02], [sh + 0.13, 0.08, 0.075, 0.08, -0.015]], 2.3), tr: Skin = ['hips', 'spine', 'chest'];
  surface(s, (u, v) => P(u * 2 * PI + PI, lerp(H - 0.13, sh + 0.13, v)), mail, { skin: tr, nu: 12, nv: 7, from: [0, H + 0.2, 0], hatch: 1.4 });
  const shellP = (mid: number, w: number): Surf => (u, v) => { const a = mid + lerp(-w, w, u), e = Math.abs(u - 0.5) * 2; return P(a, lerp(sh + 0.01 - 0.05 * (1 - e * e), H + 0.13 + 0.05 * e, v), 0.012); };
  s.plate(shellP(0, 1.42), slate, { skin: ['spine', 'chest'], trimPaint: gold, nu: 8, nv: 4, trim: 0.075, from: [0, H + 0.25, 0], thick: 0.014, hatch: 0.6, ridge: (u, v) => 0.034 * bump(u, 0.5, 0.09) * (0.3 + v) });
  s.plate(shellP(PI, 1.4), slate, { skin: ['spine', 'chest'], trimPaint: gold, nu: 6, nv: 3, trim: 0.08, from: [0, H + 0.25, 0], thick: 0.012 });
  for (let i = 1; i >= 0; i--) s.plate((u, v) => { const a = lerp(-1.75, 1.75, u); return P(a, H + 0.135 - i * 0.068 - v * 0.09 - 0.02 * Math.cos(a), 0.012 + 0.012 * v + (1 - i) * 0.006); }, slate, { skin: ['spine', 'hips'], trimPaint: gold, nu: 6, nv: 1, trim: 0.14, from: [0, H, 0], thick: 0.01, hatch: 1.2 });
  const brust: Surf = (u, v) => P(lerp(-1.2, 1.2, u), lerp(H + 0.16, sh - 0.04, v), 0.012), rs = { skin: ['spine', 'chest'], from: [0, H + 0.2, 0] as V3, lift: 0.03 };
  rift(s, brust, [[0.74, 0.98], [0.64, 0.78], [0.72, 0.58], [0.57, 0.4], [0.6, 0.2], [0.44, 0.04]], 0.03, rot, rs); rift(s, brust, [[0.72, 0.58], [0.88, 0.48], [0.96, 0.54]], 0.018, rot, rs);

  s.both((sd) => {
    const U = rig.body.armU, F = rig.body.armL, h = rig.at('legL'), k = rig.at('shinL'), a = rig.at('footL');
    armFrame(s, () => limb(s, [[0.02, 0.06, -0.03], [-0.08, 0.07], [-U * 0.75, 0.052], [-U * 1.05, 0.05], [-U - F * 0.35, 0.052], [-U - F, 0.036]], mail, { skin: ['shL', 'armL', 'foreL'], seg: 7, cord: 0 }));
    // Panzerhandschuh: Faust mit gestuften Fingerplatten
    handFrame(s, () => { s.loft([{ p: [0, 0.02, 0], r: [0.034, 0.042] }, { p: [0.004, -0.03, 0], r: [0.036, 0.054], n: 3 }, { p: [0.004, -0.08, 0], r: [0.036, 0.056], n: 3 }, { p: [-0.008, -0.122, 0], r: [0.03, 0.05], n: 3 }], hide, { skin: 'handL', seg: 8, crease: 35, caps: 'end' }); s.plate((u, v) => { const q = lerp(-1.3, 1.3, u); return [Math.cos(q) * 0.044 + 0.002, 0.03 - v * 0.105, Math.sin(q) * 0.062]; }, slate, { skin: 'handL', trimPaint: gold, nu: 3, nv: 2, trim: 0.16, from: [0, -0.04, 0], thick: 0.01 }); });
    foreFrame(s, () => { s.plate((u, v) => { const q = lerp(-2.5, 2.5, u), r = lerp(0.075, 0.05, v); return [Math.cos(q) * r, 0.0 - v * F * 0.92 + 0.045 * Math.cos(q) * (1 - v), Math.sin(q) * r * 1.05]; }, slate, { skin: 'foreL', trimPaint: gold, nu: 6, nv: 2, trim: 0.12, from: [0, -F * 0.5, 0], thick: 0.012, ridge: (u) => 0.016 * bump(u, 0.5, 0.09) }); if (sd < 0) s.horn([[0.05, 0.02, -0.03], [0.09, 0.05, -0.07], [0.1, 0.13, -0.11]], 0.026, gold, { skin: 'foreL', seg: 5, steps: 3 }); });
    limb(s, [[h[1] + 0.04, 0.1, h[0]], [h[1] - 0.12, 0.092, h[0]], [k[1] + 0.02, 0.066, h[0]], [k[1] - 0.12, 0.066, h[0]], [a[1], 0.05, h[0]]], mail, { skin: ['legL', 'shinL'], seg: 7, cord: 0, flat: true });
    boot(s, slate, { shaft: 0.22, size: 1.24, toe: 0.3 });
    s.plate((u, v) => { const q = lerp(-1.9, 1.9, u), r = lerp(0.088, 0.066, v) * (1 + 0.18 * Math.max(0, v - 0.75)); return [k[0] + Math.sin(q) * r, k[1] - 0.05 - v * 0.33, Math.cos(q) * r * 1.12 - 0.004]; }, slate, { skin: 'shinL', trimPaint: gold, nu: 5, nv: 2, trim: 0.12, from: [k[0], k[1] - 0.2, 0], thick: 0.012, hatch: 1.0, ridge: (u) => 0.02 * bump(u, 0.5, 0.1) });
    s.plate((u, v) => { const q = lerp(-1.3, 1.3, u), e = lerp(1.0, -1.0, v); return [k[0] + Math.sin(q) * Math.cos(e) ** 0.5 * 0.088, k[1] + Math.sin(e) * (0.1 + 0.03 * Math.cos(q)), 0.004 + Math.cos(q) * Math.cos(e) ** 0.5 * 0.106]; }, slate, { skin: ['legL', 'shinL'], trimPaint: gold, nu: 4, nv: 2, trim: 0.16, from: k, thick: 0.014 });
    // Beinschurz: zwei hängende Platten je Seite
    for (const [a0, a1, len, sk] of [[0.35, 1.3, 0.27, ['hips', 0.45, 'legL', 0.55]], [1.42, 2.4, 0.22, ['hips', 0.65, 'legL', 0.35]]] as [number, number, number, (string | number)[]][]) s.plate((u, v) => { const q = lerp(a0, a1, u), r = 1 + 0.2 * v; return [Math.sin(q) * 0.19 * r, H + 0.0 - v * len - 0.035 * v * (1 - (2 * u - 1) ** 2) + 0.012 * noise3(u * 9, sd, 2) * v, Math.cos(q) * 0.162 * r]; }, slate, { skin: () => sk, trimPaint: gold, nu: 3, nv: 2, trim: 0.13, from: [0, H - 0.1, 0], thick: 0.013, inner: a0 < 1 });
  });

  // Schultern: rechts eine hohe Stachelplatte, links zwei flache, ausgebrochene Lamellen
  const plateArm = (k: number, n: number, up: number) => armFrame(s, () => {
    for (let i = n - 1; i >= 0; i--) { const y = 0.03 - i * 0.075 * k, r = (0.14 - i * 0.014) * k; s.plate((u, v) => { const a = lerp(-2.05, 2.05, u), c = Math.cos(a), nick = 0.024 * (noise3(u * 7, i * 3.3, 1) - 0.4) * v, fl = 1 + 0.1 * v, e = lerp(1.25, -0.2, v); return i ? [c * r * fl, y - v * 0.1 * k - c * 0.014 + nick, Math.sin(a) * r * 1.08 * fl] : [c * r * Math.cos(e) * fl - 0.01, y + Math.sin(e) * 0.12 * k * (1 + up * Math.max(0, c) * (1 - v)) + nick, Math.sin(a) * r * 1.08 * Math.cos(e) * fl]; }, slate, { skin: i > 1 ? 'armL' : ['armL', 'shL'], trimPaint: gold, nu: 7, nv: i ? 1 : 2, trim: 0.1, from: [0, y - 0.06, 0], thick: 0.015, hatch: 1.2 - i * 0.3, ridge: (u) => 0.02 * bump(u, 0.5, 0.08) }); }
  });
  plateArm(1.02, 3, 0); s.right(() => { plateArm(1.3, 2, 0.4); armFrame(s, () => { for (const [a, l] of [[0.15, 0.3], [-0.8, 0.2], [0.95, 0.22]] as const) s.horn([[Math.cos(a) * 0.08, 0.09, Math.sin(a) * 0.1], [Math.cos(a) * 0.15, 0.13 + l * 0.35, Math.sin(a) * 0.18], [Math.cos(a) * 0.17, 0.13 + l, Math.sin(a) * 0.22]], 0.036, gold, { skin: ['armL', 'shL'], seg: 5, steps: 3 }); }); });

  const paints = { slate, gold, hide, visor: visorP, rot, eye };
  const hd = rig.at('head'); about(s, [0, hd[1] - 0.06, hd[2] - 0.03], 1.22, () => knightHelm(s, paints)); // übergroß: heller Schnabel und Goldkamm tragen den Umriss
  tatter(s, mail, (u, v) => { const a = u * 2 * PI, n = rig.at('neck'); return [Math.sin(a) * lerp(0.115, 0.2, v), n[1] + 0.1 - v * 0.17, n[2] + Math.cos(a) * lerp(0.12, 0.165, v)]; }, { skin: ['chest', 'neck'], n: 6, nv: 2, from: [0, sh, 0], seed: 6, min: 0.8, tip: 0.3, hatch: 1.4 });

  // Zerrissener Waffenrock und Umhang
  tatter(s, wine, (u, v) => { const a = u * 2 * PI; return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v), lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v)]; }, { skin: chainSkin(rig, sn, true), n: 7, nv: 4, from: [0, 0.7, 0], seed: 9, min: 0.5, p2: wine2 });
  tatter(s, wine, (u, v) => { const x = u * 2 - 1; return [x * lerp(cap.w0, cap.w1, v), lerp(cap.y0, cap.y1, v) + 0.03 * (1 - v) * (1 - x * x), lerp(cap.z0, cap.z1, v ** 0.8) + x * x * 0.09 * (1 - v) + 0.02 * Math.sin(x * 7) * v]; }, { skin: chainSkin(rig, cn), n: 4, nv: 5, from: [0, 1, 0.3], seed: 4, min: 0.6, p2: wine2, over: 0.34, fray: 0.18, tip: 0.18 });
  ropeRing(s, P, () => H + 0.03, 0.022, hide, ['hips', 'spine'], 0.024, 12);

  knightShield(s, paints, bone('#efe0b8', '#c6b284', { raw: true, noise: 0.3 }), leather('#8b745c', '#6d5a4a', { raw: true, noise: 0.35 })); knightMace(s, paints, metal('#c9c6cc', '#f4eddc', { raw: true, metal: 0.4 }));
  return {
    key: 'cursed_knight', geometry: s.finish(), rig, style: 'shield', height: 2, clips: CLIPS,
    stance: { hip: [0, -0.08, 0], hipR: [0.05, -0.3, 0], spine: [0.15, 0.08, 0], chest: [0.12, 0.12, 0], head: [-0.24, 0.05, 0.03], R: [-0.44, -0.72, 0.2], dR: [-0.25, 0.3, 0.9], L: [0.2, -0.56, 0.58], dL: [0.2, 0.42, 0.9] },
    gait: { swingR: 0.35, swing: 0.2, sway: 1.1, bob: 1.5, lift: 0.8, stride: 0.9 }, opts: { handL: 'up', wide: 0.05, reach: 1.3 }, tip: [0, 0, 1.0], // reach: der Kolbenkopf ist dick, er soll aufliegen statt einsinken
    extra: dropShield,
  };
}
