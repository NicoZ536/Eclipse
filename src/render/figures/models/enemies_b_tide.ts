/** Versunkenes Heiligtum: Ertrunkener (aufgequollen, mit einem Anker verkettet) und Gezeitenpriester (Muschelkrone, Perlenstab). */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, armFrame, bone, cloth, foreFrame, glow, leather, leg, metal, torso } from '../parts/body';
import { sash, skirtChains } from '../parts/gear';
import { DARK, PI, bump, hand, lerp, links, ribbon, robePanel, scallop, sleeve } from './enemies_b_bits';

// ---------------------------------------------------------------- Ertrunkener
export function drowned(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.24, hipW: 0.13, neckH: 0.2, neck: 0.07, head: 0.25, armU: 0.31, armL: 0.31, legU: 0.4, legL: 0.39 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const weeds: [string, V3[]][] = [['weedA', [[0.1, hd[1] + 0.17, -0.08], [0.19, hd[1] + 0.02, -0.15], [0.2, hd[1] - 0.2, -0.2], [0.19, hd[1] - 0.42, -0.22]]], ['weedB', [[-0.05, hd[1] + 0.18, -0.11], [-0.09, hd[1] - 0.02, -0.22], [-0.1, hd[1] - 0.26, -0.27], [-0.1, hd[1] - 0.52, -0.28]]], ['weedC', [[-0.11, hd[1] + 0.14, 0.02], [-0.19, hd[1] - 0.03, 0.06], [-0.2, hd[1] - 0.22, 0.13], [-0.19, hd[1] - 0.38, 0.15]]]];
  for (const [n, p] of weeds) rig.chain(n, 'head', p, { stiff: 0.06, gravity: 6, drag: 4, pad: 0.03 });
  const w = rig.at('foreR'), hk: V3[] = [[w[0] - 0.07, w[1] - 0.2, 0.0], [w[0] - 0.09, w[1] - 0.36, 0], [w[0] - 0.09, w[1] - 0.5, 0]]; rig.chain('hook', 'foreR', hk, { stiff: 0.01, gravity: 11, drag: 1.4, pad: 0.05 });
  const tab: V3[] = [[0, hip + 0.02, 0.19], [0, hip - 0.16, 0.22], [0, hip - 0.36, 0.2]]; rig.chain('tab', 'hips', tab, { stiff: 0.08, gravity: 7, drag: 4, pad: 0.05, radial: [0, 0, 1] });
  const s = new Sculpt(rig, detail), flesh = leather('#4d6a5c', '#67806c', { noise: 0.4 }), pale = leather('#7d9180', '#93a48c', { noise: 0.4 }), weed = cloth('#2f4a2c', '#4d6630', { noise: 0.4 }), weedL = cloth('#56702f', '#7a8a44', { noise: 0.3 }), rust = metal('#7a4a30', '#5a3626', { noise: 0.6 }), rustL = metal('#9a6440', '#6d4430', { noise: 0.6 }), rags = cloth('#5a5348', '#3d3a36', { noise: 0.4 }), shellP = bone('#d8cdbc', '#8f7f88'), lip = bone('#efe6d6'), barn = bone('#cfc8b4', '#99907c'), eye = glow('#9ff0dc', 0.85), T: Skin = ['hips', 'spine', 'chest'];
  // aufgedunsener Leib: schwerer Bauch über dem Hosenbund, Fettfalten als Schraffur
  const y = (t: number) => hip + (sh - hip) * t, fold = (a: number, v: number) => 1 - 0.34 * bump(v, 0.17, 0.045) - 0.22 * bump(v, 0.62, 0.05) * Math.max(0, Math.sin(a)) - 0.2 * bump(a, PI / 2, 0.12) * bump(v, 0.75, 0.15) - 0.45 * bump(a, PI / 2, 0.1) * bump(v, 0.32, 0.03);
  s.loft([[-0.22, 0.13, 0.1, 0.11], [-0.06, 0.2, 0.17, 0.15], [0.08, 0.235, 0.265, 0.155], [0.25, 0.235, 0.3, 0.145], [0.44, 0.215, 0.255, 0.14], [0.6, 0.208, 0.195, 0.14], [0.78, 0.215, 0.165, 0.145], [0.94, 0.205, 0.12, 0.125], [1.05, 0.14, 0.085, 0.1], [1.16, 0.085, 0.075, 0.075]].map(([t, x, f, b]) => ({ p: [0, y(t!), 0] as V3, r: [x!, f!] as [number, number], back: b!, n: 2.2 })), flesh, { skin: T, seg: 16, flat: true, crease: 60, shade: fold });
  s.both((sd) => {
    const big = sd < 0 ? 1.55 : 1.15; arm(s, flesh, { r: 1.12 * (sd < 0 ? 1.15 : 1), muscle: 1.1, to: 0.52 });
    foreFrame(s, () => { const L = rig.body.armL; s.loft([[0.06, 0.05], [-0.02, 0.056], [-0.25, 0.064 * big], [-0.55, 0.062 * big], [-0.85, 0.05 * big], [-1.02, 0.042 * big]].map(([t, r]) => ({ p: [0, t! * L, 0] as V3, r: [r!, r! * 1.08] as [number, number] })), sd < 0 ? pale : flesh, { skin: ['foreL', 'armL'], seg: 9, caps: true, crease: 60, shade: (a, v) => 1 - 0.3 * bump(v, 0.93, 0.05) - 0.18 * bump(a, 1.6, 0.4) }); });
    hand(s, sd < 0 ? pale : flesh, { k: sd < 0 ? 1.4 : 1.2, fat: 1.35, open: true, claw: lip, clawLen: 0.035 }); leg(s, flesh, { r: 1.18 });
    // zerrissene Hose, nackte Füße
    const l = rig.at('legL'), f = rig.at('footL'); s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.125, 0.1, v) * (1 + 0.09 * Math.sin(a * 4 + v * 2) * v); return [l[0] + Math.sin(a) * r, l[1] + 0.04 - v * (sd < 0 ? 0.66 : 0.46), Math.cos(a) * r * 1.1]; }, rags, { skin: ['hips', 'legL', 'shinL'], nu: 9, nv: 4, from: [l[0], l[1] - 0.2, 0], wear: 0.3, shade: (u, v) => 1 + 0.22 * Math.sin(u * 8 * PI + v * 2) });
    s.loft([{ p: [f[0], 0.05, -0.06], r: [0.035, 0.045] }, { p: [f[0], 0.06, 0.0], r: [0.046, 0.058] }, { p: [f[0], 0.04, 0.08], r: [0.054, 0.038] }, { p: [f[0], 0.025, 0.16], r: [0.056, 0.024], n: 2.8 }, { p: [f[0], 0.02, 0.2], r: [0.03, 0.014] }], flesh, { skin: ['footL', 'toeL'], seg: 8, caps: true }); for (let i = 0; i < 3; i++) s.tube([[f[0] + (i - 1) * 0.034, 0.025, 0.15], [f[0] + (i - 1) * 0.038, 0.016, 0.218 - i * 0.012]], 0.017, flesh, { skin: 'toeL', seg: 4, steps: 1 });
  });
  drownedHead(s, { flesh, pale, eye, lip, weed });
  anchor(s, rust, rustL, sh);
  // Kette: quer über Brust und Bauch, hält den Anker im Rücken
  links(s, [[0.19, sh + 0.06, -0.12], [0.17, sh + 0.075, 0.06], [0.06, y(0.72), 0.19], [-0.06, y(0.46), 0.275], [-0.21, y(0.24), 0.17], [-0.255, y(0.1), 0]], 11, 0.05, rust, T, { thick: 0.015 }); links(s, [[-0.19, sh + 0.05, -0.1], [-0.17, sh + 0.07, 0.07], [-0.09, y(0.75), 0.185], [0.02, y(0.58), 0.225]], 6, 0.05, rustL, T, { thick: 0.015 });
  links(s, hk, 5, 0.046, rust, ['hook0', 'hook1'], { thick: 0.014 }); { const e = hk[2]!; s.tube([[e[0], e[1] + 0.02, 0], [e[0], e[1] - 0.1, 0], [e[0], e[1] - 0.2, 0.04], [e[0], e[1] - 0.2, 0.12], [e[0], e[1] - 0.12, 0.145]], (t) => 0.017 * (1 - 0.35 * t), rustL, { skin: 'hook1', seg: 6, steps: 9 }); s.horn([[e[0], e[1] - 0.14, 0.142], [e[0], e[1] - 0.09, 0.15], [e[0], e[1] - 0.04, 0.142]], 0.024, rustL, { skin: 'hook1', seg: 4, steps: 2 }); }
  s.right(() => foreFrame(s, () => { for (const y0 of [-0.215]) s.loft([{ p: [0, y0 - 0.034, 0], r: 0.085 }, { p: [0, y0 - 0.03, 0], r: 0.108 }, { p: [0, y0 + 0.03, 0], r: 0.112 }, { p: [0, y0 + 0.034, 0], r: 0.088 }], rust, { skin: 'foreL', seg: 9, crease: 30 }); }));
  // Rest eines Pilgerhemds über der linken Schulter, vom Bauch gesprengt
  s.cloth((u, v) => { const a = lerp(-0.25, 3.3, u), q = lerp(1.07, 0.3 + 0.16 * Math.sin(a * 2.2), v), k = q > 0.95 ? 1 - (q - 0.95) * 3.4 : 1, bl = bump(q, 0.25, 0.3); return [Math.sin(a) * (0.232 + 0.02 * bl) * k, y(q), (Math.cos(a) > 0 ? Math.cos(a) * (0.165 + 0.15 * bl) : Math.cos(a) * 0.165) * k]; }, rags, { skin: T, nu: 10, nv: 5, from: [0, y(0.5), 0], wear: 0.3, thick: 0.014, shade: (u, v) => 1 + 0.22 * Math.sin(u * 21 + v * 5) * (0.3 + v) });
  growth(s, { shellP, lip, barn, weed, weedL }, sh, y);
  for (const [i, [n, p]] of weeds.entries()) { ribbon(s, p, 0.05, i === 1 ? weedL : weed, { chain: n, nv: 7, side: i === 2 ? [0.3, 0, 0.95] : [0.95, 0, 0.3], wear: 0.15 }); ribbon(s, p.map(([a, b, c], k) => [a + (i === 2 ? -0.015 : 0.045), b + 0.01 - k * 0.03, c + 0.035] as V3), 0.032, i === 1 ? weed : weedL, { chain: n, nv: 6, side: [0.6, 0, 0.8] }); }
  s.loft([{ p: [0, hip - 0.0, 0.01], r: [0.2, 0.18] }, { p: [0, hip + 0.02, 0.012], r: [0.226, 0.2] }, { p: [0, hip + 0.045, 0.014], r: [0.21, 0.19] }], leather('#6d5a40'), { skin: 'hips', seg: 14, flat: true, hatch: 0.9 }); sash(s, 'tab', rags, { pts: tab, w0: 0.11, w1: 0.12, wear: 0.5, nu: 4, nv: 4 });
  return { key: 'drowned', geometry: s.finish(), rig, style: 'claw', height: 1.85, bound: 1.7, dissolve: '#5fc8b8', tip: [0, -0.08, 0.1], opts: { wide: 0.05, toeOut: 0.3 }, gait: { swing: 0.55, swingR: 0.35, lean: 0.8, sway: 1.7, stride: 0.75, bob: 1.3, limp: 0.55 }, stance: { hip: [0, -0.08, 0], hipR: [0.08, 0.1, 0.03], spine: [0.24, 0, 0.04], chest: [0.2, 0.05, 0.03], head: [-0.34, 0.05, 0.12], R: [-0.36, -0.82, 0.24], L: [0.34, -0.66, 0.42] } };
}
function drownedHead(s: Sculpt, m: Record<'flesh' | 'pale' | 'eye' | 'lip' | 'weed', Paint>) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.34, -0.05), r: [0.34 * H, 0.3 * H] }, { p: P(0, -0.08, 0.0), r: [0.36 * H, 0.38 * H] }, { p: P(0, 0.08, 0.04), r: [0.37 * H, 0.42 * H], back: 0.36 * H }, { p: P(0, 0.26, 0.02), r: [0.39 * H, 0.43 * H], back: 0.4 * H }, { p: P(0, 0.44, 0), r: [0.35 * H, 0.4 * H] }, { p: P(0, 0.56, 0), r: [0.36 * H, 0.45 * H] }, { p: P(0, 0.76, -0.02), r: [0.34 * H, 0.42 * H] }, { p: P(0, 0.93, -0.04), r: [0.22 * H, 0.28 * H] }, { p: P(0, 1, -0.05), r: [0.04 * H, 0.05 * H] }], m.pale, { skin: [sk, 'neck', 'chest'], seg: 12, flat: true, caps: true, crease: 60, shade: (a, v) => 1 - 0.3 * bump(v, 0.25, 0.05) - 0.25 * bump(v, 0.58, 0.06) * Math.max(0, Math.sin(a)) });
  s.ball(P(0, 0.17, 0.42), [0.17 * H, 0.13 * H, 0.07 * H], DARK, { skin: sk, seg: 9, rows: 4, noOcc: true }); // offener Mund
  s.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 8) * 2 * PI; return P(Math.sin(a) * 0.18, 0.17 + Math.cos(a) * 0.145, 0.445 - 0.05 * Math.abs(Math.sin(a))); }), 0.03 * H, m.flesh, { skin: sk, seg: 4, steps: 10, caps: false }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.075; s.horn([P(x, 0.29, 0.45), P(x, 0.25, 0.46), P(x, 0.21, 0.455)], 0.026 * H, m.lip, { skin: sk, seg: 4, steps: 1, noOcc: true, tip: 0.5 }); }
  s.tube([P(0, 0.52, 0.42), P(0.01, 0.42, 0.5), P(0, 0.36, 0.45)], (t) => (0.04 + 0.03 * t) * H, m.pale, { skin: sk, seg: 6, steps: 3 });
  s.both((sd) => { s.ball(P(0.16, 0.5, 0.36), [0.1 * H, 0.08 * H, 0.06 * H], DARK, { skin: sk, seg: 7, rows: 3, noOcc: true }); s.ball(P(0.155, 0.5, 0.405), [(sd < 0 ? 0.06 : 0.045) * H, (sd < 0 ? 0.055 : 0.04) * H, 0.03 * H], m.eye, { skin: sk, seg: 6, rows: 3, noOcc: true }); s.tube([P(0.05, 0.57, 0.43), P(0.17, 0.62, 0.4), P(0.29, 0.54, 0.25)], 0.035 * H, m.flesh, { skin: sk, seg: 4, steps: 3 }); });
  for (let i = 0; i < 9; i++) { const a = -2.3 + i * 0.57 + PI, x = Math.sin(a), z = Math.cos(a), l = 0.34 + 0.14 * Math.sin(i * 2.6); ribbon(s, [P(0, 1.0, -0.05), P(x * 0.33, 0.93, z * 0.38 - 0.03), P(x * 0.43, 0.68, z * 0.5 - 0.03), P(x * 0.45, 0.68 - l, z * 0.52 - 0.03)], 0.042, m.weed, { skin: sk, nv: 5, side: [z, 0, -x], from: P(0, 0.5, 0) }); }
}
/** Schiffsanker auf dem Rücken: Flunken ragen über beide Schultern. */
function anchor(s: Sculpt, p: Paint, l: Paint, sh: number) {
  const sk: Skin = 'chest', o = { skin: sk } as const;
  s.at([0.02, sh - 0.13, -0.27], [-0.16, 0, 0.32], 1, () => {
    s.loft([{ p: [0, -0.5, 0], r: [0.024, 0.02], n: 4 }, { p: [0, 0, 0], r: [0.03, 0.026], n: 4 }, { p: [0, 0.3, 0], r: [0.04, 0.032], n: 4 }, { p: [0, 0.4, 0], r: [0.052, 0.036], n: 4 }, { p: [0, 0.44, 0], r: [0.02, 0.02], n: 4 }], p, { ...o, seg: 8, flat: true, caps: true, crease: 30, hatch: 0.1 });
    s.both2(() => { s.loft([[0, 0.38, 0.05], [0.13, 0.35, 0.046], [0.26, 0.24, 0.04], [0.34, 0.1, 0.032], [0.37, -0.02, 0.018]].map(([x, y, r]) => ({ p: [x!, y!, 0] as V3, r: [r!, r! * 0.72] as [number, number], n: 3.4 })), p, { ...o, seg: 8, caps: true, crease: 30, hatch: 0.2 });
      s.plate((u, v) => { const x = (u - 0.5) * 2, w = 0.085 * (1 - v) ** 0.7 * (0.45 + 0.55 * Math.sin(Math.min(1, v * 1.6 + 0.35) * PI / 2)); return [0.325 + 0.075 * v - 0.012 * x * x, 0.14 - 0.24 * v, x * w]; }, l, { ...o, nu: 2, nv: 3, trim: 0.12, trimPaint: p, from: [0.2, 0.1, 0], thick: 0.02, inner: true });
      s.loft([[0, -0.36, 0.026], [0.14, -0.36, 0.022], [0.2, -0.36, 0.034], [0.22, -0.36, 0.015]].map(([x, y, r]) => ({ p: [x!, y!, 0] as V3, r: r! })), l, { ...o, seg: 7, caps: true }); });
    s.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.055, -0.54 + Math.cos(a) * 0.055, 0] as V3; }), 0.013, p, { ...o, seg: 5, steps: 9, caps: false });
  });
}
/** Seepocken, Miesmuscheln und Tang auf Schulter, Bauch und Unterarm. */
function growth(s: Sculpt, m: Record<'shellP' | 'lip' | 'barn' | 'weed' | 'weedL', Paint>, sh: number, y: (t: number) => number) {
  const cone = (p: V3, n: V3, r: number, sk: Skin) => { const e = (k: number): V3 => [p[0] + n[0] * k * r, p[1] + n[1] * k * r, p[2] + n[2] * k * r]; s.loft([{ p: e(-0.3), r: r * 1.15 }, { p: e(0.95), r: r * 0.62, f: (a) => 1 + 0.12 * Math.sin(a * 3) }, { p: e(0.6), r: r * 0.4 }, { p: e(0.35), r: r * 0.05 }], m.barn, { skin: sk, seg: 6, crease: 30, hatch: 0 }); };
  for (const [a, t, r] of [[-1.15, 0.36, 0.036], [-0.95, 0.5, 0.026], [-1.4, 0.48, 0.03], [-1.2, 0.2, 0.024], [0.95, 0.24, 0.028], [1.2, 0.36, 0.022]] as const) { const x = Math.sin(a), z = Math.cos(a), k = t < 0.45 ? [0.23, 0.275] : [0.205, 0.22]; cone([x * k[0]!, y(t), z * k[1]!], [x, 0.15, z], r, ['hips', 'spine', 'chest']); }
  // rechte Schulter: Fächermuscheln wie eine gewachsene Rüstung
  s.right(() => armFrame(s, () => {
    for (const [x, yy, z, rx, rz, r] of [[0.03, 0.07, 0.03, 0.5, -0.55, 0.13], [0.06, 0.055, -0.06, -0.35, -0.7, 0.12], [0.075, -0.03, 0.02, 0.25, -1.9, 0.12], [-0.02, 0.085, -0.01, 0.0, 0.1, 0.1]] as const) s.at([x, yy, z], [rx, PI / 2, 0], 1, () => s.at([0, 0, 0], [rz < -1 ? 2.2 : 0.75 + rz * 0.4, 0, rz * 0.35], 1, () => scallop(s, m.shellP, m.lip, ['armL', 'shL'], { r, ribs: 5, nu: 7, nv: 2, inner: true, depth: 0.45 })));
    for (const [x, yy, z, r] of [[0.085, 0.02, 0.05, 0.026], [0.08, -0.085, -0.03, 0.03], [0.05, -0.07, 0.065, 0.022], [0.07, -0.15, 0.02, 0.022]] as const) cone([x, yy, z], [0.8, 0.3, z * 6], r, 'armL');
  }));
  s.right(() => foreFrame(s, () => { for (const [a, t, r] of [[0.3, 0.1, 0.03], [-0.5, 0.17, 0.026], [0.9, 0.2, 0.022]] as const) cone([Math.cos(a) * 0.088, -t, Math.sin(a) * 0.088], [Math.cos(a), 0, Math.sin(a)], r, 'foreL'); }));
  for (let i = 0; i < 5; i++) { const x = 0.21 - i * 0.03, z = 0.09 + i * 0.02; ribbon(s, [[x, sh + 0.045, z - 0.1], [x + 0.03, sh + 0.0, z + 0.02], [x + 0.025, sh - 0.14, z + 0.075], [x + 0.02, sh - 0.27 - 0.07 * (i % 2), z + 0.085]], 0.034, i % 2 ? m.weed : m.weedL, { skin: ['chest', 'spine'], nv: 5, side: [0.8, 0, 0.6], from: [0, sh - 0.1, 0] }); }
}

// ---------------------------------------------------------------- Gezeitenpriester
export function tidePriest(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.195, hipW: 0.1, head: 0.23, neckH: 0.25, legU: 0.48, legL: 0.46, spine: 0.14, chest: 0.18 })), hip = rig.body.hipH, sh = rig.at('armL')[1];
  const R = { y0: hip + 0.05, y1: 0.04, r0: [0.14, 0.118] as [number, number], r1: [0.36, 0.36] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...R, stiff: 0.07 });
  for (let i = 0; i < 3; i++) rig.bone('x_drop' + i, 'wpnR', rig.at('wpnR'));
  const s = new Sculpt(rig, detail), deep = cloth('#16406c', '#0d2a4d', { raw: false, noise: 0.25 }), deepD = cloth('#0f2c4c', '#0b2038', { noise: 0.25 }), pearl = cloth('#cfd8dc', '#a9bcc6', { noise: 0.2 }), pearlE = cloth('#f0ead8', '#d9c9c4', { noise: 0.1 }), gold = metal('#b99a5c'), shellP = bone('#eadfd0', '#b59aa0', { noise: 0.15 }), lip = bone('#fbf3e2'), coral = bone('#b8564c', '#e0a08a', { noise: 0.3 }), sk0 = leather('#7d9a98', '#93aca4'), water = glow('#4fe0e8', 0.9), wd = leather('#55615e', '#7f8a80'), T: Skin = ['hips', 'spine', 'chest'];
  torso(s, deep, { waist: 0.92 }); s.both(() => { arm(s, deepD, { r: 1.02, to: 0.7 }); sleeve(s, deep, { r0: 0.066, r1: 0.15, drop: 0.26, len: 0.27, hem: pearlE, nu: 12, nv: 4 }); sleeve(s, pearl, { r0: 0.05, r1: 0.085, drop: 0.09, len: 0.29, from: 0.0, nu: 8, nv: 3 }); hand(s, sk0, { k: 1, fat: 1.15 }); });
  // Gewand: tiefblaues Untergewand, perlmuttene Überwürfe mit Wellensaum, Stola
  robePanel(s, rn, R, deep, { a0: 0, a1: 2 * PI, nu: 22, nv: 5, foldN: 9, folds: 1.5, hem: pearlE, hemRows: 2 });
  for (const sg of [1, -1]) { robePanel(s, rn, R, pearl, { a0: sg * 0.5, a1: sg * 1.62, v1: 0.8, off: 0.1, flare: 0.05, nu: 5, nv: 4, foldN: 2.4, folds: 1.2, hem: gold, edge: gold }); robePanel(s, rn, R, pearl, { a0: sg * 1.75, a1: sg * 2.95, v1: 0.88, off: 0.1, flare: 0.06, nu: 5, nv: 4, foldN: 2.4, folds: 1.2, hem: gold, edge: gold }); }
  robePanel(s, rn, R, deepD, { a0: -0.3, a1: 0.3, v1: 0.9, off: 0.14, nu: 3, nv: 4, folds: 0.4, point: 0.14, hem: gold, edge: gold });
  for (const y of [0.3, 0.5]) { s.at([0, lerp(R.y0, R.y1, y), lerp(R.r0[1], R.r1[1], y) * 1.24 + 0.012], [0.22, 0, 0], 1, () => scallop(s, shellP, lip, () => [rn[0]! + (y < 0.4 ? 0 : 1), 1], { r: 0.075, nu: 6, nv: 1, ribs: 4 })); }
  priestTorso(s, { deep, deepD, pearl, pearlE, gold, shellP, lip }, sh, T, hip);
  crown(s, { shellP, lip, coral, gold, deepD, water, pearlE, pearl });
  const tip = pearlStaff(s, { wd, coral, gold, water }), dr = [0, 1, 2].map((i) => rig.id('x_drop' + i)), grip = rig.id('wpnR');
  return {
    key: 'tide_priest', geometry: s.finish(), rig, style: 'staff', height: 2.1, bound: 1.8, dissolve: '#4fe0e8', tip: [0, 0, tip], opts: { wide: 0.0 }, gait: { swing: 0.3, swingR: 0.08, sway: 0.6, bob: 0.5, stride: 0.85, lift: 0.7 }, stance: { spine: [0.02, 0.03, 0], chest: [-0.02, 0.05, 0], R: [-0.46, -0.44, 0.48], dR: [-0.08, 1, 0.1], L: [0.34, -0.5, 0.52] },
    // Tropfen kreisen um die Wasserperle, beim Zaubern schneller und weiter
    extra: (c) => { const cast = c.clip.startsWith('cast') || c.clip === 'channel'; for (let i = 0; i < 3; i++) { const b = dr[i]!, a = c.t * (cast ? 4.5 : 1.5) + i * 2.094, r = cast ? 0.24 : 0.17, p = c.S.p[b]!; p.set(Math.cos(a) * r, 0.05 * Math.sin(a * 2 + i), tip - 0.08).applyQuaternion(c.S.q[b]!); const w = c.S.p[grip]!; p.x += w.x; p.y += w.y + Math.sin(a) * r * 0.35; p.z += w.z + Math.sin(a) * r; } },
  };
}
function priestTorso(s: Sculpt, m: Record<'deep' | 'deepD' | 'pearl' | 'pearlE' | 'gold' | 'shellP' | 'lip', Paint>, sh: number, T: Skin, hip: number) {
  // Schulterkragen aus Muschelschuppen in zwei Reihen
  const n = s.rig.at('neck');
  for (const [y0, dy, r0, r1, lobes, p, e] of [[sh + 0.045, 0.17, 0.09, 0.285, 11, m.pearl, m.gold], [sh + 0.075, 0.1, 0.08, 0.205, 9, m.shellP, m.lip]] as const) {
    const rib = (u: number) => Math.abs(Math.sin(u * PI * lobes));
    s.cloth((u, v) => { const a = u * 2 * PI, q = lerp(r0, r1, v ** 0.8) * (1 + 0.13 * rib(u) * v), c = Math.cos(a); return [Math.sin(a) * q, y0 - dy * v ** 1.6 - 0.02 * v * rib(u), n[2] + c * q * (c > 0 ? 0.66 : 0.72)]; }, p, { skin: ['chest', 'neck', 'shL', 'shR'], nu: lobes * 3, nv: 3, from: [0, y0 - dy, 0], thick: 0.014, crease: 55, hem: e, hemW: 0.12, hatch: 0, shade: (u, v) => 0.62 + 0.5 * rib(u) ** 0.6 + 0.1 * v });
  }
  s.loft([{ p: [0, sh - 0.03, -0.012], r: [0.17, 0.115] }, { p: [0, sh + 0.045, -0.014], r: [0.12, 0.092] }, { p: [0, n[1] + 0.05, n[2]], r: [0.075, 0.072] }], m.deepD, { skin: ['chest', 'neck'], seg: 12, flat: true });
  // Stola über der Brust und breiter Gürtel
  s.both(() => s.cloth((u, v) => { const x = lerp(0.03, 0.105, u) * (1 - 0.25 * v), y = lerp(sh - 0.02, hip + 0.06, v); return [x, y, 0.118 + 0.035 * bump(v, 0.3, 0.35) - x * 0.25]; }, m.pearl, { skin: T, nu: 2, nv: 4, from: [0, sh - 0.2, 0], edge: m.gold, edgeW: 0.14 }));
  for (const [y, p] of [[hip + 0.075, m.gold], [hip + 0.11, m.pearlE], [hip + 0.145, m.gold]] as const) s.loft([{ p: [0, y - 0.018, 0], r: [0.128, 0.105] }, { p: [0, y, 0], r: [0.148, 0.126] }, { p: [0, y + 0.018, 0], r: [0.128, 0.105] }], p, { skin: ['hips', 'spine'], seg: 12, flat: true });
}
/** Kopfschmuck: hoher Muschelfächer, Korallenzweige, Perlenschleier; Gesicht liegt im Schatten. */
function crown(s: Sculpt, m: Record<'shellP' | 'lip' | 'coral' | 'gold' | 'deepD' | 'water' | 'pearlE' | 'pearl', Paint>) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.15, -0.03), r: [0.25 * H, 0.26 * H] }, { p: P(0, 0.15, 0), r: [0.34 * H, 0.38 * H] }, { p: P(0, 0.5, -0.01), r: [0.4 * H, 0.45 * H] }, { p: P(0, 0.8, -0.03), r: [0.35 * H, 0.42 * H] }, { p: P(0, 1.0, -0.05), r: [0.1 * H, 0.12 * H] }], m.deepD, { skin: [sk, 'neck'], seg: 11, flat: true, caps: true, hatch: 0.1 });
  s.ball(P(0, 0.42, 0.28), [0.28 * H, 0.36 * H, 0.22 * H], DARK, { skin: sk, seg: 9, rows: 5, noOcc: true }); s.both(() => s.gem(P(0.12, 0.47, 0.475), 0.05 * H, 0.075 * H, m.water, { skin: sk, rot: [0, 0.2, 1.3], noOcc: true, waist: 0.3 }));
  // Fächer leicht nach hinten geneigt, damit er auch von oben als Krone liest
  s.at(P(0, 0.62, -0.12), [-0.5, 0, 0], 1, () => scallop(s, m.shellP, m.lip, sk, { r: 0.42, span: 1.22, ribs: 6, nu: 13, nv: 2, depth: 0.16, inner: true }));
  s.at(P(0, 0.62, 0.12), [-0.32, 0, 0], 1, () => scallop(s, m.pearl, m.gold, sk, { r: 0.2, span: 0.95, ribs: 4, nu: 8, nv: 2, depth: 0.25, inner: true })); s.ball(P(0, 0.78, 0.45), 0.05 * H, m.water, { skin: sk, seg: 7, rows: 5, noOcc: true });
  s.plate((u, v) => { const a = lerp(-1.7, 1.7, u); return P(Math.sin(a) * 0.43, lerp(0.8, 0.62, v) + 0.06 * bump(a, 0, 0.4), Math.cos(a) * 0.5 - 0.01); }, m.gold, { skin: sk, nu: 8, nv: 1, trim: 0.2, from: P(0, 0.6, 0), thick: 0.012, trimPaint: m.gold });
  s.both((sd) => { const k = sd > 0 ? 1 : 0.84, c = (pts: [number, number, number][], r: number) => s.tube(pts.map(([x, y, z]) => P(x, 0.62 + (y - 0.62) * k, z)), (t) => r * (1 - 0.6 * t), m.coral, { skin: sk, seg: 5, steps: pts.length + 1 });
    c([[0.36, 0.66, 0.05], [0.72, 0.8, 0.02], [0.98, 1.18, -0.02], [1.02, 1.62, -0.12]], 0.024); c([[0.72, 0.8, 0.02], [1.05, 0.84, 0.1], [1.3, 1.06, 0.12]], 0.018); c([[0.95, 1.12, -0.02], [1.22, 1.3, -0.06], [1.32, 1.56, -0.08]], 0.015); c([[0.93, 1.08, -0.02], [0.82, 1.34, 0.12], [0.86, 1.56, 0.18]], 0.014);
    s.cloth((u, v) => { const a = lerp(0.95, 2.6, u), r = 1 + 0.35 * v; return [Math.sin(a) * 0.43 * H * r, h[1] + lerp(0.66, -0.55, v) * H, h[2] + Math.cos(a) * 0.48 * H * r]; }, m.pearl, { skin: ['head', 'neck'], nu: 5, nv: 4, from: P(0, 0.2, 0), hem: m.gold, shade: (u) => 1 + 0.2 * Math.sin(u * 20) }); });
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.24, l = 0.52 - 0.05 * Math.abs(i - 3), x = Math.sin(a) * 0.4, z = Math.cos(a) * 0.52; s.tube([P(x, 0.32, z), P(x, 0.32 - l * 0.5, z + 0.03), P(x, 0.32 - l, z)], (t) => 0.0085 + 0.0045 * Math.cos(t * PI * 8), m.pearlE, { skin: sk, seg: 4, steps: 8, noOcc: true }); }
  s.tube([P(-0.36, 0.36, 0.3), P(-0.2, 0.33, 0.47), P(0, 0.32, 0.53), P(0.2, 0.33, 0.47), P(0.36, 0.36, 0.3)], 0.011, m.gold, { skin: sk, seg: 4, steps: 7, noOcc: true });
}
function pearlStaff(s: Sculpt, m: Record<'wd' | 'coral' | 'gold' | 'water', Paint>): number {
  const top = 0.98; s.weapon('R', (k) => {
    const o = { skin: k, noOcc: true } as const;
    s.tube([[0, -0.82, 0], [0.01, -0.4, 0.01], [-0.008, 0.1, 0], [0.008, 0.5, 0], [0, 0.78, 0]], (t) => 0.019 + 0.004 * Math.sin(t * 23), m.wd, { ...o, seg: 6, steps: 12 }); for (const y of [-0.8, 0.12, 0.7]) s.loft([{ p: [0, y - 0.03, 0], r: 0.016 }, { p: [0, y - 0.02, 0], r: 0.03 }, { p: [0, y + 0.02, 0], r: 0.03 }, { p: [0, y + 0.03, 0], r: 0.016 }], m.gold, { ...o, seg: 7, caps: true });
    // Korallenarme umschließen die Perle, Mondsichel nach vorn offen
    for (const sg of [1, -1]) { s.tube([[0, 0.72, 0], [0, 0.8, sg * 0.1], [0, 0.95, sg * 0.15], [0, 1.1, sg * 0.1], [0, 1.18, sg * 0.03]], (t) => 0.027 * (1 - 0.68 * t), m.coral, { ...o, seg: 6, steps: 8 }); s.tube([[0, 0.88, sg * 0.14], [0, 0.93, sg * 0.21], [0, 1.02, sg * 0.235]], (t) => 0.014 * (1 - 0.6 * t), m.coral, { ...o, seg: 5, steps: 3 }); s.tube([[0, 1.04, sg * 0.135], [0, 1.12, sg * 0.17], [0, 1.2, sg * 0.16]], (t) => 0.011 * (1 - 0.6 * t), m.coral, { ...o, seg: 5, steps: 3 }); }
    s.tube([[0, 0.72, 0], [0.09, 0.8, 0], [0.1, 0.92, 0]], (t) => 0.018 * (1 - 0.7 * t), m.coral, { ...o, seg: 5, steps: 4 });
    s.ball([0, top - 0.03, 0], 0.075, m.water, { ...o, seg: 10, rows: 7 });
  });
  for (let i = 0; i < 3; i++) s.gem(s.rig.at('x_drop' + i), 0.02, 0.036, m.water, { skin: 'x_drop' + i, noOcc: true, seg: 5, waist: 0.4 });
  return top;
}
