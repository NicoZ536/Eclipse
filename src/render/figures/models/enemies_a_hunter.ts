/** Schattenjäger: geduckter Dämon auf Sprungbeinen, Unterarme laufen in lange Sichelklingen aus, Hörner und Schattenfahnen nach hinten. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, bone, cloth, foreFrame, glow, metal, skin } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { PI, VOID, about, bump, clamp01, lerp, profile, rift, surface, tatter } from './enemies_a_util';

/** Taumeln: beide Klingen bleiben erhoben, statt wie Krücken im Boden zu stecken. */
const CLIPS: ClipSet = { stagger: { o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 }, k: [
  { u: 0.1, hip: [0.03, -0.2, -0.2], hipR: [-0.2, 0.15, 0], spine: [-0.2, 0.1, 0.06], chest: [-0.24, 0.2, 0.08], head: [0.4, -0.2, 0], R: [-0.75, -0.2, 0.2], dR: [-0.8, 0.5, 0.3], L: [0.8, -0.1, 0.25], dL: [0.8, 0.5, 0.3], fR: [-0.05, 0, -0.42, 0.3], fL: [0.05, 0.06, 0.14, -0.2] },
  { u: 0.35, hip: [-0.05, -0.34, -0.1], hipR: [0.3, 0.1, 0.05], spine: [0.38, 0, 0.08], chest: [0.32, -0.1, 0.1], head: [0, 0, 0.1], R: [-0.62, -0.4, 0.46], dR: [-0.42, 0.84, 0.32], L: [0.5, -0.36, 0.6], dL: [0.55, 0.72, 0.35], fR: [-0.08, 0, -0.35, 0.5], fL: [0.08, 0, 0.2] },
  { u: 0.72, hip: [0.02, -0.3, -0.06], hipR: [0.28, 0, -0.03], spine: [0.36, 0, -0.05], chest: [0.28, 0.05, -0.06], head: [-0.15, 0, -0.08], R: [-0.58, -0.4, 0.48], dR: [-0.36, 0.84, 0.4], L: [0.48, -0.36, 0.6], dL: [0.4, 0.74, 0.45], fR: [-0.08, 0, -0.32, 0.45], fL: [0.08, 0, 0.2] },
] } };
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), q0 = new THREE.Quaternion(), qi = new THREE.Quaternion();
/** Klingen im Lauf seitlich nach hinten legen wie angelegte Schwingen; keine Spitze taucht in den Boden. */
/** Hand, Klinge, Seite und Länge */ const HANDS = [[B.handR, B.wpnR, -1, 0.92], [B.handL, B.wpnL, 1, 0.8]] as const;
function trailBlades({ S, speed, clip, u }: ExtraCtx) {
  const k = clamp01((speed - 0.42) / 0.25) * (clip ? clamp01(1 - u * 4) : 1);
  for (const [hand, wpn, side, y] of HANDS) {
    const q = S.q[wpn]!, tip = v0.set(0, -0.26, y), len = tip.length(); tip.applyQuaternion(q).divideScalar(len);
    if (k > 0) { q0.setFromUnitVectors(tip, v1.set(side * 0.72, 0.16, -0.68).normalize()); qi.identity().slerp(q0, k); q.premultiply(qi); tip.applyQuaternion(qi); qi.identity().slerp(q0, k * 0.45); S.q[hand]!.premultiply(qi); }
    const low = Math.min(0.9, (0.05 - S.p[wpn]!.y) / len); if (tip.y < low) { const h = Math.hypot(tip.x, tip.z) || 1, w = Math.sqrt(1 - low * low) / h; q.premultiply(q0.setFromUnitVectors(tip, v1.set(tip.x * w, low, tip.z * w))); }
  }
}

export function shadowHunter(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.4, legL: 0.42, ankle: 0.24, foot: 0.2, hipW: 0.1, spine: 0.15, chest: 0.19, shW: 0.2, shH: 0.2, neckH: 0.2, neck: 0.13, armU: 0.31, armL: 0.3, head: 0.25 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  // drei Schattenfahnen von den Schulterblättern, die mittlere schmal und neben der Wirbelsäule; Schwanz
  const veils = ([['va', 0.15, 0.06], ['vb', -0.075, 0], ['vc', -0.17, 0.06]] as const).map(([n, x, d]) => { rig.chain(n, 'chest', [[x, sh + 0.05 - d * 0.5, -0.12], [x * 1.25, sh - 0.14, -0.2 + d * 0.5], [x * 1.5, sh - 0.38, -0.25 + d * 0.5], [x * 1.7, sh - 0.7, -0.24 + d]] as V3[], { stiff: 0.05, gravity: 3, drag: 2.4, pad: 0.05 }); return n; });
  const tail: V3[] = [[0, H + 0.02, -0.08], [0, H - 0.06, -0.26], [0, H - 0.22, -0.42], [0, H - 0.36, -0.62], [0, H - 0.38, -0.86]]; rig.chain('tail', 'hips', tail, { stiff: 0.12, gravity: 2.5, drag: 3 });
  const s = new Sculpt(rig, detail), hide: Paint = skin('#7d72a4', '#564b7e', { raw: true, noise: 0.2 }), carap: Paint = metal('#a59cbb', '#6f6690', { raw: true, metal: 0.4 }), rim: Paint = { c: '#d8cfe0', c2: '#a89fba', raw: true }, ivory = bone('#f2e6c8', '#c2b08c', { raw: true }), veil = cloth('#654c98', '#40306c', { raw: true }), veil2 = cloth('#8c74bc', '#5c4690', { raw: true }), rot = glow('#a35cff', 0.8), eye = glow('#c78bff', 1);
  const Y = (t: number) => H + (sh - H) * t, P = profile([[Y(-0.22), 0.07, 0.06, 0.07, 0], [Y(-0.04), 0.118, 0.085, 0.1, -0.005], [Y(0.22), 0.082, 0.07, 0.076, 0], [Y(0.45), 0.118, 0.1, 0.095, 0], [Y(0.72), 0.165, 0.125, 0.118, 0], [Y(0.94), 0.165, 0.085, 0.11, -0.01], [Y(1.08), 0.09, 0.06, 0.075, -0.005], [Y(1.2), 0.05, 0.05, 0.05, 0]], 2.3);
  surface(s, (u, v) => P(u * 2 * PI + PI, Y(lerp(-0.22, 1.2, v))), hide, { skin: ['hips', 'spine', 'chest'], nu: 14, nv: 12, from: [0, Y(0.5), 0], hatch: 1.25, shade: (u, v) => 0.8 + 0.25 * Math.abs(Math.cos(u * 2 * PI)) - 0.3 * bump(v, 0.3, 0.12) });
  // Panzerrippen greifen vom Rückgrat um den Leib, vorn klafft ein Leuchtspalt
  s.both(() => { for (let i = 3; i >= 0; i--) { const t = 0.86 - i * 0.18, w = 1.28 - i * 0.05; s.plate((u, v) => { const a = lerp(2.95, 0.16 + (i % 2) * 0.1, u), drop = 0.1 * (1 - Math.cos(a)) * 0.5; return P(a, Y(t + drop - 0.02 - v * 0.205 * (1 - 0.45 * u ** 3) - 0.11 * u ** 2 * w * 0.6), 0.008 + 0.013 * v + (4 - i) * 0.003); }, carap, { skin: ['spine', 'chest'], trimPaint: rim, nu: 5, nv: 1, trim: 0.13, from: [0, Y(t), 0], thick: 0.008, raise: 0.004, hatch: 0.3 }); } });
  rift(s, (u, v) => P(lerp(-0.5, 0.5, u), Y(lerp(0.1, 1, v)), 0.006), [[0.5, 0.02], [0.45, 0.3], [0.55, 0.5], [0.48, 0.75], [0.5, 0.98]], 0.026, rot, { skin: ['spine', 'chest'], from: [0, Y(0.5), 0] });
  // Rückendornen: helle, nach unten kürzere Knochenreihe, die von oben die Rückenlinie zeichnet
  const spike = bone('#ece0c2', '#c2b393', { raw: true });
  for (let i = 0; i < 6; i++) { const t = 1.0 - i * 0.18, q = P(PI, Y(t)), l = 0.19 * (1 - Math.abs(i - 1) * 0.13); s.horn([[0, q[1] + 0.03, q[2] + 0.03], [0, q[1] + 0.04, q[2] - l * 0.6], [0, q[1] - l * 0.25, q[2] - l * 1.25]], 0.036, spike, { skin: i < 3 ? 'chest' : i < 5 ? 'spine' : 'hips', seg: 5, steps: 3, flat: 1.5 }); }

  s.both((sd) => {
    const U = rig.body.armU, F = rig.body.armL;
    armFrame(s, () => { s.loft([[-0.03, 0.045], [0.02, 0.066], [0.09, 0.062], [0.2, 0.044], [0.31, 0.038]].map(([y, r]) => ({ p: [y! < 0 ? -0.05 : 0, -y!, 0] as V3, r: [r! * 1.18, r! * 1.28] as [number, number] })), hide, { skin: ['shL', 'armL', 'foreL'], seg: 8, caps: true, hatch: 1.2 });
      // Schulter: drei gestaffelte, nach hinten ausgezogene Klingenplatten
      for (let i = 2; i >= 0; i--) { const k = (1 - i * 0.1) * (sd > 0 ? 1.12 : 1); s.plate((u, v) => { const a = lerp(-2.3, 1.5, u), e = lerp(1.15 - i * 0.1, -0.2 - i * 0.12, v), c = Math.cos(e), back = Math.max(0, -Math.sin(a)); return [Math.cos(a) * c * 0.096 * k + 0.004, Math.sin(e) * 0.09 * k + 0.012 - i * 0.05 + back ** 2 * v * 0.06, Math.sin(a) * c * (0.1 + back ** 3 * v * 0.13) * k]; }, carap, { skin: ['armL', 'shL'], trimPaint: rim, nu: 7, nv: 2, trim: 0.11, from: [0, -0.05 - i * 0.05, 0], thick: 0.01, hatch: 0.5 + i * 0.4 }); } });
    foreFrame(s, () => { s.loft([[-0.02, 0.036], [0.05, 0.05], [0.14, 0.044], [0.24, 0.032], [0.33, 0.026], [0.37, 0.02]].map(([y, r]) => ({ p: [0, -y!, 0] as V3, r: [r! * 1.35, r! * 1.45] as [number, number] })), hide, { skin: ['foreL', 'handL'], seg: 8, caps: true, hatch: 1.2 });
      s.plate((u, v) => { const a = lerp(-1.75, 1.75, u), r = lerp(0.074, 0.052, v); return [Math.cos(a) * r, 0.02 - v * F * 1.02 + 0.04 * Math.cos(a) * (1 - v), Math.sin(a) * r * 1.15]; }, carap, { skin: 'foreL', trimPaint: rim, nu: 5, nv: 3, trim: 0.11, from: [0, -0.15, 0], thick: 0.01, hatch: 0.4, ridge: (u) => 0.014 * bump(u, 0.5, 0.1) });
      s.horn([[0.03, 0.02, -0.02], [0.06, 0.08, -0.08], [0.05, 0.19, -0.11]], 0.026, ivory, { skin: 'foreL', seg: 5, steps: 4 }); });
    // Bein: kräftiger Schenkel, Sprunggelenk, langer Mittelfuß, zwei Zehen und Sporn
    const h = rig.at('legL'), a = rig.at('footL'), f = rig.body.foot; void U;
    s.loft([[-0.03, 0.07, 0, 1.2], [0.05, 0.088, 0.01, 1.35], [0.16, 0.08, 0.016, 1.3], [0.29, 0.054, 0.006, 1.2], [0.39, 0.042, -0.006, 1.2], [0.46, 0.047, 0.008, 1.25], [0.55, 0.045, 0.012, 1.2], [0.68, 0.03, 0.004, 1.1], [0.8, 0.026, -0.004, 1.2]].map(([y, r, z, q]) => ({ p: [h[0], h[1] - y!, z!] as V3, r: [r! * 1.2, r! * q! * 1.15] as [number, number] })), hide, { skin: ['legL', 'shinL'], seg: 9, flat: true, hatch: 1.25 });
    s.loft([{ p: [a[0], a[1] + 0.045, -0.025], r: [0.022, 0.026] }, { p: [a[0], a[1] - 0.005, -0.02], r: [0.032, 0.038] }, { p: [a[0], a[1] * 0.5, f * 0.25], r: [0.025, 0.03] }, { p: [a[0], 0.055, f * 0.56], r: [0.04, 0.032] }, { p: [a[0], 0.03, f * 0.72], r: [0.036, 0.022] }], hide, { skin: 'footL', seg: 7, caps: true, hatch: 1.3 });
    for (const x of [-1, 1]) s.horn([[a[0] + x * 0.018, 0.045, f * 0.55], [a[0] + x * 0.042, 0.065, f * 0.9], [a[0] + x * 0.056, 0.035, f * 1.35], [a[0] + x * 0.06, 0.004, f * 1.62]], 0.027, ivory, { skin: 'toeL', seg: 5, steps: 5 });
    s.horn([[a[0], a[1] + 0.02, -0.03], [a[0], a[1] + 0.05, -0.1], [a[0], a[1] - 0.02, -0.16]], 0.022, ivory, { skin: 'footL', seg: 5, steps: 3 });
    const k = rig.at('shinL'); for (const [y0, len, r0, r1, sk] of [[h[1] - 0.05, 0.27, 0.098, 0.062, 'legL'], [k[1] + 0.01, 0.3, 0.062, 0.042, 'shinL']] as const) s.plate((u, v) => { const q = lerp(-1.3, 1.55, u), r = lerp(r0, r1, v); return [a[0] + Math.sin(q) * r, y0 - v * len - 0.05 * Math.cos(q) * v + 0.02 * Math.cos(q), 0.012 + Math.cos(q) * r * 1.25]; }, carap, { skin: sk, trimPaint: rim, nu: 5, nv: 2, trim: 0.12, from: [a[0], y0 - len / 2, 0], thick: 0.009, hatch: 0.35, ridge: (u) => 0.014 * bump(u, 0.46, 0.1) });
  });

  // Sichelklingen: Bein am Ansatz, heller Stahl, violette Schneide
  for (const hand of ['R', 'L'] as const) s.weapon(hand, (k) => {
    const L = hand === 'R' ? 0.98 : 0.86, st = [0, 0.08, 0.2, 0.36, 0.54, 0.72, 0.88, 1].map((v) => ({ y: -0.06 + v * L, x: 0.03 - 0.13 * Math.sin(v * 2.2) + 0.34 * v ** 2.6, w: 0.001, t: 0.05 * (1 - v * 0.6) }));
    st.forEach((q, i) => { q.w = [0.036, 0.062, 0.09, 0.1, 0.094, 0.076, 0.045, 0.001][i]!; }); s.blade(st, metal('#dcd9e8', '#f6f3f4', { raw: true }), glow('#b06bff', 0.7), { skin: k, noOcc: true, fuller: metal('#aaa3c4', undefined, { raw: true }) });
    s.horn([[0.01, -0.1, 0], [-0.035, 0.06, 0], [-0.07, 0.2, 0], [-0.13, 0.3, 0]], 0.05, ivory, { skin: k, seg: 6, steps: 5, noOcc: true }); s.horn([[0.0, -0.06, 0], [0.055, 0.06, 0], [0.06, 0.15, 0]], 0.028, ivory, { skin: k, seg: 5, steps: 3, noOcc: true });
  });

  // Kopf: knöcherne Keilmaske, schräge Augenschlitze, Unterkieferdornen, lange Hörner
  const c = rig.at('head'), h = rig.body.head, my = c[1] + h * 0.45, mz = c[2] + 0.03;
  s.loft([{ p: [0, c[1] - 0.12, -0.02], r: 0.055 }, { p: [0, c[1] - 0.01, 0.0], r: 0.046 }, { p: [0, c[1] + 0.05, 0.01], r: 0.05 }], hide, { skin: ['chest', 'neck', 'head'], seg: 8 });
  about(s, [0, my - h * 0.35, mz - h * 0.4], 1.32, () => { // übergroß: der bleiche Keil trägt in Spielgröße den Blick
  s.ball([0, my, mz - 0.03], [h * 0.31, h * 0.42, h * 0.44], hide, { skin: 'head', seg: 10, rows: 7, hatch: 0.6 });
  const mask = (u: number, v: number): V3 => { const a = lerp(-1.45, 1.45, u), f = Math.cos(a), y = lerp(0.42, -0.52 - 0.0 * f, v), w = v < 0.45 ? 0.36 - 0.12 * (0.45 - v) : lerp(0.36, 0.1, ((v - 0.45) / 0.55) ** 1.1), z = 0.42 + 0.2 * bump(v, 0.72, 0.4) * f; return [Math.sin(a) * w * h, my + y * h + (1 - f) * 0.05 * h, mz + (Math.max(0, f) ** 0.75 * z - 0.04) * h - bump(v, 0, 0.25) * 0.12 * h]; };
  s.plate(mask, bone('#f0e6cc', '#dccfae', { raw: true, noise: 0.1 }), { skin: 'head', nu: 8, nv: 6, trim: 0.06, from: [0, my, mz - 0.1], thick: 0.012, hatch: 0.25, ridge: (u, v) => 0.022 * bump(u, 0.5, 0.07) * (1 - v * 0.4) + 0.016 * bump(v, 0.28, 0.07) * Math.min(1, Math.abs(u - 0.5) * 6) });
  s.both((sd) => { const e = [0.6, 0.68, 0.78].map((u, i): V3 => { const q = mask(u, 0.44 - i * 0.07); return [q[0] * 1.05, q[1], q[2] + 0.016]; }); s.tube(e, (t) => 0.021 * (1 - t * 0.55), VOID, { skin: 'head', seg: 5, steps: 3, flat: 0.5, noOcc: true, line: false }); s.tube(e.map((q): V3 => [q[0], q[1], q[2] + 0.008]), (t) => 0.0135 * (1 - t * 0.5), eye, { skin: 'head', seg: 5, steps: 3, flat: 0.7, noOcc: true, line: false });
    const horn = bone('#e8dcbc', '#a08a78', { raw: true }); // rechts abgebrochen
    if (sd > 0) s.horn([[h * 0.22, my + h * 0.3, mz], [h * 0.48, my + h * 0.66, mz - h * 0.45], [h * 0.78, my + h * 0.66, mz - h * 1.3], [h * 0.98, my + h * 1.06, mz - h * 2.1]], 0.048, horn, { skin: 'head', seg: 6, steps: 9, ribs: 0.07 });
    else s.horn([[h * 0.22, my + h * 0.3, mz], [h * 0.42, my + h * 0.62, mz - h * 0.45], [h * 0.55, my + h * 0.66, mz - h * 0.95]], 0.044, horn, { skin: 'head', seg: 6, steps: 5, ribs: 0.07, tip: 0.55 });
    s.horn([[h * 0.3, my + h * 0.05, mz - 0.01], [h * 0.52, my + h * 0.08, mz - h * 0.4], [h * 0.6, my - h * 0.02, mz - h * 0.85]], 0.04, bone('#e8dcbc', '#a08a78', { raw: true }), { skin: 'head', seg: 5, steps: 5 });
    s.horn([[h * 0.17, my - h * 0.36, mz + h * 0.14], [h * 0.2, my - h * 0.56, mz + h * 0.32], [h * 0.09, my - h * 0.72, mz + h * 0.5]], 0.02, ivory, { skin: 'head', seg: 5, steps: 3 }); });

  // Nackenpanzer und Kiele vom Hinterkopf bis zwischen die Schultern
  for (let i = 0; i < 3; i++) s.plate((u, v) => { const g = lerp(-1.25, 1.25, u), k = 1 - i * 0.1; return [Math.sin(g) * h * 0.36 * k, my + h * (0.12 - i * 0.3 + 0.4 * Math.cos(g) * k * (1 - 0.35 * v)), mz - h * (0.02 + i * 0.12 + 0.42 * v + 0.12 * Math.cos(g) * v)]; }, carap, { skin: i < 2 ? 'head' : ['head', 'neck'], trimPaint: rim, nu: 5, nv: 1, trim: 0.14, from: [0, my - h * 0.3, mz - h * 0.2], thick: 0.01, hatch: 0.3 });
  for (const [x, y, l] of [[0, 0.42, 0.2], [0.1, 0.3, 0.15], [-0.1, 0.3, 0.15], [0, 0.1, 0.16]] as const) s.horn([[x * h, my + h * y, mz - h * 0.3], [x * h * 1.5, my + h * (y + 0.12), mz - h * 0.55 - l * 0.4], [x * h * 1.8, my + h * (y - 0.02), mz - h * 0.55 - l]], 0.022, ivory, { skin: 'head', seg: 4, steps: 3 });
  });

  // Schwanz mit Widerhaken, Schattenfahnen, Hüftfetzen
  s.tube(tail, (t) => 0.05 * (1 - t) + 0.012, hide, { skin: chainSkin(rig, ['tail']), seg: 6, steps: 9, hatch: 1.4 }); s.horn([[0, H - 0.37, -0.76], [0, H - 0.34, -0.9], [0, H - 0.42, -1.04]], 0.034, ivory, { skin: 'tail3', seg: 5, steps: 5, flat: 1.5 });
  veils.forEach((n, i) => { const def = rig.chains.find((q) => q.name === n)!, pts = [0, 1, 2].map((j) => rig.at(n + j)).concat([def.tip]); tatter(s, veil, (u, v) => { const f = Math.min(2.999, v * 3), j = Math.floor(f), t = f - j, a = pts[j]!, b = pts[j + 1]!, x = u * 2 - 1; return [lerp(a[0], b[0], t) + x * lerp(0.09, 0.15, v) * (i === 1 ? 0.6 : 1), lerp(a[1], b[1], t) + 0.03 * Math.cos(x * 2) - 0.03, lerp(a[2], b[2], t)]; }, { skin: chainSkin(rig, [n]), n: 2, nv: 6, from: [0, 0.4, 0.2], seed: i * 3 + 2, min: 0.7, tip: 0.5, over: 0.3, p2: veil2 }); });
  tatter(s, veil, (u, v) => { const a = u * 2 * PI, q = P(a, Y(0.06), 0.012 + v * 0.05); return [q[0], Y(0.08) - v * 0.32 * (0.6 + 0.4 * Math.abs(Math.cos(a))), q[2]]; }, { skin: (x, _y, _z, _u, v) => ['hips', 1 - v * 0.5, x > 0 ? 'legL' : 'legR', v * 0.5], n: 6, nv: 3, from: [0, H, 0], seed: 4, min: 0.6 });

  return { key: 'shadow_hunter', geometry: s.finish(), rig, style: 'dual', height: 1.6, clips: CLIPS, extra: trailBlades, stance: { hip: [0, -0.2, -0.05], hipR: [0.22, -0.18, 0], spine: [0.3, 0.05, 0], chest: [0.22, 0.1, 0], head: [-0.55, 0.05, 0], R: [-0.42, -0.42, 0.5], dR: [0.24, 0.66, 0.7], L: [0.42, -0.34, 0.56], dL: [-0.36, 0.76, 0.6], fR: [-0.06, 0, -0.16], fL: [0.05, 0, 0.2] }, gait: { lean: 1.7, lift: 1.25, stride: 1.15, swing: 0.5, swingR: 0.5, bob: 1.2 }, opts: { digi: true, toeOut: 0.12, wide: 0.05 }, tip: [0, 0, 0.9], wind: 1.6 };
}
