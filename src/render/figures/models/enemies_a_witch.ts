/** Nebelhexe: Mondmaske in einem Kranz aus Reisig, darüber ein langer Tropfenschleier; schieferdunkles Gewand, das unten in Nebelbahnen zerfasert, Hakenrute mit fahlem Licht. */
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { FigureModel } from '../model';
import { arm, bone, cloth, foreFrame, glow, leather, neck, skin } from '../parts/body';
import { chainSkin, skirtChains } from '../parts/gear';
import { about, PI, VOID, bump, clamp01, clawHand, lerp, profile, rift, ropeRing, surface, tatter, type Surf } from './enemies_a_util';

type SkinFn = (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
/** Knorriger Ast mit Seitentrieben; jede Gabel wird dünner. */
function branch(s: Sculpt, pts: V3[], r: number, p: Paint, sk: Skin, twigs: [number, V3, number][]) {
  s.horn(pts, r, p, { skin: sk, seg: 6, steps: pts.length * 3, ribs: 0.12, taper: 1.5, hatch: 0, noOcc: true });
  for (const [t, d, k] of twigs) { const o = curve(pts, t); s.horn([o, [o[0] + d[0] * 0.5, o[1] + d[1] * 0.35, o[2] + d[2] * 0.5], [o[0] + d[0], o[1] + d[1], o[2] + d[2]]], r * k, p, { skin: sk, seg: 4, steps: 3, taper: 1.5, hatch: 0, noOcc: true }); }
}
/** Taumeln: sie klammert sich an den aufgesetzten Stab, die Maske bleibt sichtbar und der Schleier fällt über den Rücken. */
const CLIPS: ClipSet = { stagger: { o: { phased: false, dur: 1.1, fullBody: true, blend: 0.05 }, k: [
  { u: 0.1, hip: [0.03, -0.1, -0.16], hipR: [-0.2, 0.15, 0], spine: [-0.18, 0.1, 0.06], chest: [-0.2, 0.2, 0.08], head: [0.3, -0.2, 0], R: [-0.46, -0.1, 0.55], dR: [-0.1, 1, 0.1], L: [0.75, -0.1, 0.25], dL: [0.4, 0.4, 0.8], fR: [-0.05, 0, -0.4, 0.3], fL: [0.05, 0.06, 0.14, -0.2] },
  { u: 0.35, hip: [-0.05, -0.24, -0.05], hipR: [0.22, 0.1, 0.05], spine: [0.3, 0, 0.08], chest: [0.26, -0.1, 0.1], head: [-0.1, 0.1, 0.16], R: [-0.22, 0.2, 0.62], dR: [-0.08, 0.72, -0.64], L: [0.02, -0.18, 0.72], dL: [-0.3, 0.6, 0.7], fR: [-0.08, 0, -0.34, 0.5], fL: [0.08, 0, 0.2] },
  { u: 0.72, hip: [0.02, -0.21, -0.03], hipR: [0.2, 0, -0.03], spine: [0.28, 0, -0.05], chest: [0.24, 0.05, -0.06], head: [-0.16, 0, -0.12], R: [-0.22, 0.18, 0.62], dR: [-0.06, 0.76, -0.6], L: [0.04, -0.2, 0.72], dL: [-0.3, 0.6, 0.7], fR: [-0.08, 0, -0.32, 0.45], fL: [0.08, 0, 0.2] },
] } };

export function mistWitch(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.47, legL: 0.46, hipW: 0.085, shW: 0.158, shH: 0.2, neckH: 0.21, neck: 0.12, armU: 0.31, armL: 0.32, head: 0.225 })), H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head;
  const robe = { y0: H + 0.05, y1: 0.04, r0: [0.115, 0.095] as [number, number], r1: [0.34, 0.37] as [number, number], n: 6, segs: 3 }, rn = skirtChains(rig, { ...robe, gravity: 4, drag: 3 });
  // Schleier: Mittellinie vom Kranz über den Hinterkopf den Rücken hinab
  const mc: V3 = [0, c[1] + h * 0.5, c[2] + 0.035], line: V3[] = [[0.01, mc[1] + 0.02, 0.03], [0.035, mc[1] + 0.05, -0.17], [0.05, sh + 0.02, -0.29], [0.04, sh - 0.3, -0.33], [0.02, H - 0.08, -0.36], [0.0, H - 0.4, -0.42]];
  rig.chain('ve', 'head', line.slice(1), { stiff: 0.016, gravity: 24, drag: 9, pad: 0.07 }); // schwer und weich: fällt auch bei gebeugtem Kopf
  for (const [S, m] of [['L', 1], ['R', -1]] as const) { const a = rig.at('hand' + S), f = rig.at('fore' + S); rig.chain('slv' + S, 'fore' + S, [[lerp(f[0], a[0], 0.7), lerp(f[1], a[1], 0.7), -0.02], [a[0] + m * 0.02, a[1] - 0.12, -0.05], [a[0] + m * 0.02, a[1] - 0.34, -0.07]], { stiff: 0.05, gravity: 7, drag: 3, pad: 0.02 }); }
  const s = new Sculpt(rig, detail);
  const slate = cloth('#4d7f8a', '#33586a', { raw: true, noise: 0.3 }), slate2 = cloth('#5f98a0', '#9cc8c0', { raw: true, noise: 0.25 }), mist = cloth('#86b4b4', '#dcebdc', { raw: true, noise: 0.2 }), veilP = cloth('#dfe8d8', '#a5c4bc', { raw: true, noise: 0.18 });
  const pale = skin('#bcc6ae', '#8d9c8c', { raw: true }), wet: Paint = cloth('#34505e', '#4f7078', { raw: true, noise: 0.3 }), bark = leather('#8a6846', '#b8925e', { raw: true, noise: 0.35 }), moss = cloth('#7f9048', '#a3b062', { raw: true, noise: 0.35 }), mask = bone('#fbf7e4', '#e6e0c8', { raw: true, noise: 0.1 }), fahl = glow('#bfeedd', 0.95), eye = glow('#bfeedd', 0.9);

  const Y = (t: number) => H + (sh - H) * t, P = profile([[Y(-0.2), 0.1, 0.085, 0.09, 0], [Y(0), 0.112, 0.085, 0.095, 0], [Y(0.28), 0.084, 0.068, 0.076, 0], [Y(0.65), 0.122, 0.1, 0.1, 0], [Y(0.95), 0.125, 0.074, 0.095, -0.012], [Y(1.1), 0.066, 0.054, 0.062, -0.012], [Y(1.22), 0.042, 0.042, 0.042, -0.006]]);
  surface(s, (u, v) => P(u * 2 * PI + PI, Y(lerp(-0.2, 1.22, v))), slate, { skin: ['hips', 'spine', 'chest'], nu: 14, nv: 8, from: [0, Y(0.5), 0], hatch: 0.6, shade: (u, v) => 0.9 + 0.2 * Math.cos(u * 2 * PI * 5) - 0.25 * bump(v, 0.35, 0.12) });
  for (const m of [1, -1]) s.cloth((u, v) => { const a = m * lerp(1.15, -0.95, v); return P(a, Y(lerp(1.02, 0.12, v)) + (u - 0.5) * 0.13, 0.01 + (m > 0 ? 0.006 : 0) + 0.006 * Math.cos((u - 0.5) * 6)); }, m > 0 ? slate2 : slate, { skin: ['spine', 'chest'], nu: 3, nv: 6, from: [0, Y(0.5), 0], thick: 0.006, hatch: 0.1, shade: (u) => 0.85 + 0.3 * Math.cos((u - 0.5) * 7) });
  const brust: Surf = (u, v) => P(lerp(-1.1, 1.1, u), Y(lerp(0.16, 1.0, v)), 0.02), bo = { skin: ['spine', 'chest'], from: [0, Y(0.5), 0] as V3, lift: 0.012 }; // das Mieder klafft, dahinter fahles Licht
  rift(s, brust, [[0.5, 0.02], [0.42, 0.2], [0.55, 0.38], [0.44, 0.6], [0.58, 0.78], [0.5, 0.97]], 0.05, fahl, bo); rift(s, brust, [[0.55, 0.38], [0.7, 0.46], [0.8, 0.4]], 0.026, fahl, bo); rift(s, brust, [[0.44, 0.6], [0.28, 0.66], [0.2, 0.6]], 0.022, fahl, bo);
  s.both(() => { arm(s, slate, { r: 0.82, sleeve: 0.35, to: 0.82 }); arm(s, pale, { r: 0.85, from: 0.7 }); clawHand(s, skin('#c4ceb6', '#7a8a7c', { raw: true }), { len: 0.18, r: 0.019, k: 1.2, curl: 0.8, seg: 4 }); });
  // weite Ärmel, hinten lang herabhängend
  s.both(() => foreFrame(s, () => { const L = rig.body.armL, low = (u: number) => bump(Math.cos(u * 2 * PI - PI * 1.5), 1, 0.9); s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.048, 0.125, v ** 1.3) * (1 + 0.12 * v * Math.sin(a * 5)); return [Math.cos(a) * r, -L * (0.3 + v * 0.55) - v ** 2 * 0.32 * low(u), Math.sin(a) * r * 1.2 - 0.015 * v]; }, slate2, { skin: (_x, _y, _z, u, v) => { const k = v ** 2 * low(u); return ['foreL', 1 - k, 'slvL0', k * (1 - v), 'slvL1', k * v]; }, nu: 10, nv: 4, from: [0, -L * 0.5, 0], wear: 0.3, thick: 0.008, crease: 45, hatch: 0.05, shade: (u, v) => 0.92 + 0.45 * Math.sin(u * 10 * PI) * v }); }));
  // Robe: dunkle Unterlage, vorn ein Spalt mit fahlem Schein, darüber Bahnen, die unten zu hellem Nebel werden
  const rob = (k: number, flare = 0): Surf => (u, v) => { const a = u * 2 * PI, f = 1 + v * (0.1 * Math.sin(a * 6 + 1) + 0.07 * Math.sin(a * 4)) + (0.3 * Math.max(0, Math.sin(a + 0.5)) ** 3 + flare) * v ** 1.6, b = 0.12 * Math.sin(v * PI); return [Math.sin(a) * (lerp(robe.r0[0], robe.r1[0] * 0.92, v ** 1.15) + k) * f * (1 - b), lerp(robe.y0, robe.y1, v), Math.cos(a) * (lerp(robe.r0[1], robe.r1[1] * 0.92, v ** 1.15) + k) * f * (1 - b) - 0.05 * v * v]; };
  const rs = chainSkin(rig, rn, true) as SkinFn; s.cloth(rob(0), slate, { skin: rs, nu: 24, nv: 5, from: [0, 0.6, 0], wear: 0.3, thick: 0.012, crease: 50, hatch: 0.05, shade: (u, v) => 0.85 + 0.75 * v * Math.sin(u * 2 * PI * 6 + 1) });
  tatter(s, mist, rob(0.024), { skin: rs, n: 9, nv: 5, from: [0, 0.6, 0], seed: 8, min: 0.4, tip: 0.4, p2: slate2, over: 0.05, lift: 0.07 });
  // zwei ungleiche Überbahnen: links lang und weit ausgestellt, rechts kurz und zerrissen
  for (const [a0, a1, v1, fl, wear, pa] of [[0.06, 0.4, 0.97, 0.42, 0.2, slate2], [0.62, 0.86, 0.6, 0.34, 0.42, mist]] as const) {
    const g = rob(0.05, fl), U = (u: number, v: number) => lerp(a0, a1, 0.5 + (u - 0.5) * (0.62 + 0.5 * v)), V = (u: number, v: number) => v * v1 * (1 - 0.22 * (1 - u) * v);
    s.cloth((u, v) => { const q = g(U(u, v), V(u, v)), w = 1 + 0.06 * Math.sin(u * 15) * v; return [q[0] * w, q[1], q[2] * w]; }, pa, { skin: (x, y, z, u, v) => rs(x, y, z, U(u, v), V(u, v)), nu: 8, nv: 5, from: [0, 0.6, 0], wear, thick: 0.012, crease: 45, hatch: 0.05, shade: (u, v) => 0.92 + 0.5 * v * Math.sin(u * 15) });
  }
  // rechte Hüfte und rechte Schulter: Wurzelwerk mit hängendem Moos verbreitert den Umriss
  tatter(s, moss, (u, v) => { const a = lerp(3.5, 5.6, u), q = P(a, H + 0.04, 0.05 + 0.07 * Math.sin(Math.min(1, v * 1.6) * PI * 0.6)); return [q[0] * 1.08, H + 0.09 - v * 0.34, q[2] * 1.08]; }, { skin: (_x, _y, _z, _u, v) => ['hips', 1 - v * 0.6, 'robee0', v * 0.6], n: 5, nv: 3, from: [0, H, 0], seed: 5, min: 0.4, tip: 0.5, lift: 0.1 });
  const hipR: Skin = ['hips', 'robee0']; for (const [a, l, w] of [[4.1, 0.34, 0.05], [4.7, 0.46, 0.1], [5.2, 0.28, 0.06]] as const) { const q = P(a, H + 0.05, 0.03); s.horn([q, [q[0] * 1.35 - w * 0.4, q[1] - l * 0.2, q[2] * 1.4], [q[0] * 1.5 - w, q[1] - l * 0.65, q[2] * 1.6], [q[0] * 1.35 - w * 1.4, q[1] - l, q[2] * 1.7]], 0.02, bark, { skin: hipR, seg: 4, steps: 4, hatch: 0, taper: 1.6 }); }
  s.right(() => { const sk: Skin = ['shL', 'chest']; branch(s, [[0.07, sh + 0.02, -0.06], [0.16, sh + 0.1, -0.06], [0.23, sh + 0.13, -0.1], [0.27, sh + 0.24, -0.13], [0.36, sh + 0.3, -0.12]], 0.034, bark, sk, [[0.45, [0.13, 0.03, 0.08], 0.55], [0.7, [-0.03, 0.17, -0.05], 0.5]]);
    tatter(s, moss, (u, v) => { const a = lerp(-0.9, 2.4, u), k = lerp(0.03, 0.12, Math.min(1, v * 1.5)); return [0.17 + Math.cos(a) * k, sh + 0.1 - v * 0.36, -0.04 + Math.sin(a) * k * 1.3 - 0.03]; }, { skin: ['shL', 'armL'], n: 4, nv: 3, from: [0.14, sh, -0.05], seed: 12, min: 0.45, tip: 0.55 }); });
  ropeRing(s, P, () => H + 0.06, 0.015, bark, ['hips', 'spine'], 0.014, 12);
  for (const [a, l] of [[0.6, 0.24], [0.95, 0.16]] as const) { const q = P(a, H + 0.05, 0.035); s.tube([q, [q[0] * 1.2, q[1] - l * 0.6, q[2] * 1.3], [q[0] * 1.3, q[1] - l, q[2] * 1.4]], 0.006, bark, { skin: ['hips', 'robeb0'], seg: 3, steps: 2 }); s.gem([q[0] * 1.3, q[1] - l - 0.03, q[2] * 1.4], 0.024, 0.042, bone('#d8ccae', undefined, { raw: true }), { skin: ['hips', 'robeb0'], seg: 5 }); }

  // Kopf: dunkel, davor die runde Mondmaske mit schmalen Augen und Tuscheläufen
  neck(s, pale, 0.72);
  about(s, [0, mc[1] - 0.12, mc[2] - 0.12], 1.3, () => { // übergroß: Mondmaske und Reisigkranz tragen in Spielgröße das Gesicht
  s.ball([0, mc[1] - 0.01, c[2] + 0.012], [h * 0.42, h * 0.56, h * 0.47], wet, { skin: 'head', seg: 9, rows: 5 });
  const mf: V3 = [0, mc[1], mc[2] - 0.2], WID = [[0, 0.045], [0.1, 0.1], [0.24, 0.12], [0.36, 0.114], [0.54, 0.13], [0.7, 0.096], [0.88, 0.056], [1, 0.03]] as const; // halbe Breite: Stirn, Schläfe, Wangenkante, langes Kinn
  const wide = (v: number) => { let i = 0; while (i < WID.length - 2 && v > WID[i + 1]![0]) i++; const a = WID[i]!, b = WID[i + 1]!; return lerp(a[1], b[1], clamp01((v - a[0]) / (b[0] - a[0]))); };
  const full: Surf = (u, v) => { const y = lerp(0.158, -0.228, v), a = ((u * 2 - 1) * wide(v)) / 0.142; return [Math.sin(a) * 0.142, mc[1] + y, mc[2] - 0.012 + Math.cos(a) * 0.125 - 1.7 * Math.max(0, y) ** 2 - 0.24 * y - 0.9 * Math.min(0, y + 0.06) ** 2]; };
  const gap = (v: number) => (v > 0.56 ? 0.46 * bump(v, 0.74, 0.12) + 0.14 * Math.sin(v * 31) * bump(v, 0.78, 0.14) : 0), face: Surf = (u, v) => full(lerp(clamp01(gap(v)), 1, u), v); // rechte Wange herausgebrochen
  s.plate(face, mask, { skin: 'head', nu: 8, nv: 8, trim: 0.05, from: mf, thick: 0.016, raise: 0.002, hatch: 0.1, crease: 28, ridge: (u, v) => { const d = Math.abs(lerp(clamp01(gap(v)), 1, u) - 0.5); return 0.034 * bump(d, 0, 0.07) * bump(v, 0.46, 0.17) + 0.026 * bump(v, 0.25 + d * 0.1, 0.055) * Math.min(1, d * 7) - 0.016 * bump(d, 0.24, 0.13) * bump(v, 0.38, 0.06) + 0.018 * bump(d, 0.36, 0.1) * bump(v, 0.55, 0.06); } });
  s.crack(full, [[0.12, 0.62], [0.24, 0.72], [0.34, 0.8]], 0.013, fahl, { skin: 'head', from: mf, lift: -0.012 });
  s.both((sd) => { const e = [0.6, 0.72, 0.86].map((u, i): V3 => { const q = full(u, 0.41 - 0.035 * i); return [q[0], q[1], q[2] + 0.017]; }); s.tube(e, (t) => 0.018 * Math.sin(lerp(0.4, 2.7, t)), VOID, { skin: 'head', seg: 5, steps: 5, flat: 0.6, noOcc: true, line: false }); s.tube(e.map((q): V3 => [q[0], q[1] - 0.002, q[2] + 0.007]), (t) => 0.0085 * Math.sin(t * PI), eye, { skin: 'head', seg: 4, steps: 5, noOcc: true, line: false });
    rift(s, full, sd > 0 ? [[0.7, 0.45], [0.705, 0.6], [0.66, 0.86]] : [[0.68, 0.45], [0.66, 0.5], [0.65, 0.57]], 0.0085, null, { skin: 'head', from: mf, lift: 0.022 }); if (sd > 0) rift(s, full, [[0.78, 0.44], [0.78, 0.53], [0.75, 0.64]], 0.006, null, { skin: 'head', from: mf, lift: 0.024 }); });

  // Reisigkranz um das Gesicht: drei verflochtene Ruten, Spitze nach links versetzt, nur dort lange Zweige
  const arch = (t: number, k = 1): V3 => { const g = (t - 0.5) * 4.5, up = Math.max(0, Math.cos(g)); return [Math.sin(g) * 0.178 * k + 0.055 * up ** 4, mc[1] - 0.005 + Math.cos(g) * (up > 0 ? 0.185 : 0.2) * k + 0.105 * up ** 5, mc[2] + 0.0 - 0.13 * up ** 2 + 0.03 * (1 - up)]; };
  for (let j = 0; j < 3; j++) { const pts: V3[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12, w = t * 17 + j * 2.1, q = arch(t, 1 + 0.07 * Math.sin(w)); pts.push([q[0], q[1], q[2] + 0.022 * Math.cos(w)]); } s.tube(pts, (t) => 0.021 * (1 - 0.35 * Math.abs(t - 0.5) * 2) * (1 + 0.15 * Math.sin(t * 50 + j)), bark, { skin: 'head', seg: 5, steps: 16, hatch: 0 }); }
  for (let i = 0; i < 10; i++) { const t = 0.2 + i * 0.066 + 0.05 * noise3(i * 3.1, 2, 7), q = arch(t), g = (t - 0.5) * 4.5 + 1.5 * (noise3(i * 2.3, 1, 4) - 0.5) - 0.25, l = 0.07 + 0.24 * bump(t, 0.66, 0.13) * (0.4 + noise3(i * 1.9, 5, 2)); s.horn([q, [q[0] + Math.sin(g) * l * 0.55, q[1] + Math.cos(g) * l * 0.5, q[2] - 0.01], [q[0] + Math.sin(g + 0.45) * l, q[1] + Math.cos(g + 0.45) * l, q[2] - 0.07]], 0.026, bark, { skin: 'head', seg: 4, steps: 2, hatch: 0, noOcc: true }); }
  });

  // Tropfenschleier: Querschnitt des Kranzes, der nach hinten schmaler wird und ausfranst
  const scale = [1, 1.0, 0.98, 0.82, 0.62, 0.2], sec = (u: number, v: number): V3 => { const C = curve(line, v), A = curve(line, Math.max(0, v - 0.03)), B = curve(line, Math.min(1, v + 0.03)), l = Math.hypot(B[1] - A[1], B[2] - A[2]) || 1, ny = -(B[2] - A[2]) / l, nz = (B[1] - A[1]) / l, f = v * 5, i = Math.min(4, Math.floor(f)), k = lerp(scale[i]!, scale[i + 1]!, f - i), g = (u - 0.5) * 4.3, up = Math.cos(g), r = (up > 0 ? 0.18 + 0.09 * up ** 4 * (1 - v) : 0.13) * up * (1 - 0.45 * clamp01(v * 1.6 - 0.3)) * k; return [C[0] + Math.sin(g) * 0.176 * k * (1 + 0.05 * Math.sin(u * 40) * v) + 0.05 * Math.max(0, up) ** 4 * (1 - v), C[1] + ny * r, C[2] + nz * r]; };
  const hs = chainSkin(rig, ['ve']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
  s.cloth(sec, veilP, { skin: (x, y, z, u, v) => (v < 0.22 ? ['head', 1] : hs(x, y, z, 0, clamp01((v - 0.2) / 0.8))), nu: 14, nv: 9, from: [0, sh, 0.1], wear: 0.24, thick: 0.01, crease: 70, hatch: 0.06, shade: (u, v) => 1 + 0.32 * Math.sin(u * 40) * (0.25 + v) });
  // nasse Strähnen neben der Maske
  for (const [m, x, l] of [[1, 0.1, 0.5], [1, 0.125, 0.36], [-1, 0.1, 0.42], [-1, 0.128, 0.58]] as const) s.horn([[m * x * 0.8, mc[1] + 0.08, mc[2] - 0.01], [m * x * 1.15, mc[1] - 0.12, mc[2] + 0.02], [m * x * 1.05, sh - 0.04, 0.105], [m * x * 0.95, sh - l, 0.135]], 0.03, wet, { skin: (_x, y) => { const t = clamp01((y - sh + 0.02) / 0.12); return ['head', t, 'chest', 1 - t]; }, seg: 4, steps: 7, flat: 0.45, taper: 2.2, hatch: 0 });
  tatter(s, moss, (u, v) => { const a = lerp(-1.5, PI + 1.5, u), q = P(a, sh + 0.05 - 0.02 * v, 0); return [q[0] * lerp(0.75, 1.35, v), sh + 0.1 - 0.2 * v - 0.05 * Math.abs(Math.sin(a)) * v, q[2] * lerp(0.8, 1.45, v)]; }, { skin: ['chest', 'shL', 'shR'], n: 7, nv: 3, from: [0, sh - 0.1, 0], seed: 3, min: 0.65 });

  // Rute: gekrümmter Ast, im Haken schwebt fahles Licht
  s.weapon('R', (k) => {
    branch(s, [[0.02, -1.06, 0], [-0.03, -0.45, 0.015], [0.0, 0, 0], [0.04, 0.4, -0.01], [-0.05, 0.7, 0], [0.04, 0.92, 0], [0.2, 0.93, 0], [0.25, 0.77, 0], [0.17, 0.68, 0]], 0.046, bark, k, [[0.44, [-0.1, 0.13, 0.05], 0.6], [0.56, [-0.13, 0.2, 0.02], 0.7], [0.66, [-0.05, 0.2, -0.04], 0.5]]);
    s.gem([0.1, 0.78, 0], 0.105, 0.15, fahl, { skin: k, seg: 6, noOcc: true, waist: 0.25 });
    for (const [x, y, l] of [[0.0, 0.5, 0.3], [0.035, 0.44, 0.2]] as const) s.cloth((u, v) => [x + 0.015 + v * 0.04, y - v * l, (u - 0.5) * 0.06 * (1 - v * 0.6)], veilP, { skin: k, nu: 3, nv: 3, side: 1, thick: 0.005, noOcc: true, hatch: 0 });
  });
  return {
    key: 'mist_witch', geometry: s.finish(), rig, style: 'staff', height: 1.95, clips: CLIPS,
    stance: { hip: [0, -0.04, 0], hipR: [0.02, -0.1, 0], spine: [0.2, 0.04, 0.03], chest: [0.2, 0.06, 0.03], head: [-0.42, 0.02, -0.1], R: [-0.62, -0.4, 0.4], dR: [-0.08, 1, 0.1], L: [0.36, -0.42, 0.58], dL: [-0.1, 0.4, 1] },
    gait: { swing: 0.3, swingR: 0.1, bob: 0.5, stride: 0.8, sway: 0.6 }, tip: [0, 0.0, 0.8], wind: 1.5, bound: 2.6,
    capsules: [{ a: B.hips, b: B.chest, r: 0.13 }, { a: B.chest, b: B.head, r: 0.12 }, { a: B.legL, b: B.shinL, r: 0.09 }, { a: B.legR, b: B.shinR, r: 0.09 }], // bis zum Kopf, damit der Schleier hinten bleibt
  };
}
