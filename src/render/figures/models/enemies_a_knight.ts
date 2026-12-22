/** Verfluchter Ritter: dunkle Schieferplatte mit Altgold, hoher Spitzhelm mit Knochenvisier, geborstener Turmschild, Morgenstern; in den Brüchen glüht der Fluch. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, bone, boot, cloth, foreFrame, glow, handFrame, leather, metal } from '../parts/body';
import { capeChains, chainSkin, skirtChains } from '../parts/gear';
import { PI, VOID, bump, lerp, limb, profile, rift, ropeRing, surface, tatter, type Surf } from './enemies_a_util';

export function cursedKnight(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.245, hipW: 0.12, neckH: 0.2, neck: 0.07, head: 0.24, armU: 0.3, armL: 0.28, legU: 0.42, legL: 0.42 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  const cap = { y0: sh + 0.05, y1: 0.3, w0: 0.19, w1: 0.36, z0: -0.18, z1: -0.34, cols: 2, segs: 3 }, cn = capeChains(rig, cap);
  const coat = { y0: H + 0.02, y1: 0.36, r0: [0.165, 0.14] as [number, number], r1: [0.255, 0.26] as [number, number], n: 5, segs: 2, name: 'coat' }, sn = skirtChains(rig, coat);
  const s = new Sculpt(rig, detail);
  const slate: Paint = metal('#5b606e', '#3b3e4c', { raw: true, metal: 0.55, noise: 0.45 }), gold: Paint = metal('#97814f', '#6f5c3c', { raw: true, metal: 0.4, noise: 0.5 }), mail = metal('#474857', '#33333f', { raw: true, metal: 0.3, noise: 0.5 });
  const wine = cloth('#5a4866', '#3d3249', { raw: true, noise: 0.35 }), wine2 = cloth('#493c57', '#332b41', { raw: true, noise: 0.35 }), hide = leather('#4a4046', '#353039', { raw: true }), visorP = bone('#ece1c6', '#cdbf9e', { raw: true, noise: 0.15 }), rot = glow('#a35cff', 0.85), eye = glow('#c78bff', 1);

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

  // Helm: Spitzkegel, leicht nach hinten geneigt; vor dem Gesicht ein langer Knochenschnabel mit schrägen Augen
  const c = rig.at('head'), h = rig.body.head * 1.2, cy = c[1] + rig.body.head * 0.42, cz = c[2] + 0.005;
  s.loft([{ p: [0, cy - 0.17, cz - 0.02], r: 0.08 }, { p: [0, cy, cz - 0.01], r: [0.09, 0.1] }, { p: [0, cy + 0.08, cz - 0.01], r: [0.08, 0.09] }], VOID, { skin: ['neck', 'head'], seg: 7, flat: true });
  const bowl = (a: number, v: number): V3 => { const r = Math.max(0.03, 1 - v ** 1.45); return [Math.sin(a) * 0.43 * h * r, cy + lerp(0.12, 1.42, v) * h, cz + (Math.cos(a) * 0.5 * r - 0.42 * v ** 2) * h]; };
  for (const sg of [1, -1]) s.plate((u, v) => bowl(sg * u * PI, v * 0.98), slate, { skin: 'head', trimPaint: gold, nu: 5, nv: 5, trim: 0.065, from: [0, cy + h * 0.3, cz], thick: 0.012, hatch: 0.5 });
  s.plate((u, v) => { const a = lerp(1.35, 2 * PI - 1.35, u), k = 1 + 0.26 * v * v; return [Math.sin(a) * 0.44 * h * k, cy + lerp(0.16, -0.52, v) * h, cz + Math.cos(a) * 0.5 * h * k]; }, slate, { skin: 'head', trimPaint: gold, nu: 6, nv: 2, trim: 0.09, from: [0, cy, cz], thick: 0.012, hatch: 0.9 });
  const visor: Surf = (u, v) => { const a = lerp(-1.5, 1.5, u), f = Math.exp(-((a / 0.6) ** 2)), beak = f * 0.52 * bump(v, 0.68, 0.44); return [Math.sin(a) * 0.47 * h * (1 - 0.34 * v * f - 0.12 * v), cy + lerp(0.4 + 0.1 * f, -0.54 - 0.1 * f, v) * h, cz + (Math.cos(a) * 0.55 + beak) * h]; };
  const eyes = (u: number) => Math.abs(u - 0.5) - 0.17;
  s.plate(visor, visorP, { skin: 'head', nu: 9, nv: 6, trim: 0.055, from: [0, cy - 0.1 * h, cz - 0.05], thick: 0.014, hatch: 0.15, crease: 50, ridge: (u, v) => 0.018 * bump(u, 0.5, 0.05) + 0.014 * bump(v, 0.27, 0.07) * Math.min(1, Math.abs(u - 0.5) * 7) - 0.016 * bump(eyes(u), 0, 0.09) * bump(v, 0.43, 0.09) });
  s.both(() => { const e = [0.585, 0.67, 0.77].map((u, i): V3 => { const q = visor(u, 0.48 - i * 0.06); return [q[0] * 1.03, q[1], q[2] + 0.014]; }); s.tube(e, (t) => 0.03 * (1 - t * 0.55), VOID, { skin: 'head', seg: 6, steps: 4, flat: 0.5, noOcc: true, line: false }); s.tube(e.map((q): V3 => [q[0] * 1.02, q[1], q[2] + 0.008]), (t) => 0.0165 * (1 - t * 0.6), eye, { skin: 'head', seg: 5, steps: 4, flat: 0.7, noOcc: true, line: false });
    for (let i = 0; i < 2; i++) rift(s, visor, [[0.565 + i * 0.05, 0.62], [0.56 + i * 0.045, 0.72], [0.55 + i * 0.04, 0.84]], 0.009, null, { skin: 'head', from: [0, cy, cz - 0.05], lift: 0.034 }); });
  rift(s, (u, v) => bowl(lerp(-1.2, 1.2, u), v), [[0.8, 0.02], [0.7, 0.2], [0.78, 0.36], [0.66, 0.56]], 0.022, rot, { skin: 'head', from: [0, cy, cz], lift: 0.022 });
  tatter(s, mail, (u, v) => { const a = u * 2 * PI, n = rig.at('neck'); return [Math.sin(a) * lerp(0.115, 0.2, v), n[1] + 0.1 - v * 0.17, n[2] + Math.cos(a) * lerp(0.12, 0.165, v)]; }, { skin: ['chest', 'neck'], n: 6, nv: 2, from: [0, sh, 0], seed: 6, min: 0.8, tip: 0.3, hatch: 1.4 });

  // Zerrissener Waffenrock und Umhang
  tatter(s, wine, (u, v) => { const a = u * 2 * PI; return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v), lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v)]; }, { skin: chainSkin(rig, sn, true), n: 7, nv: 4, from: [0, 0.7, 0], seed: 9, min: 0.5, p2: wine2 });
  tatter(s, wine, (u, v) => { const x = u * 2 - 1; return [x * lerp(cap.w0, cap.w1, v), lerp(cap.y0, cap.y1, v) + 0.03 * (1 - v) * (1 - x * x), lerp(cap.z0, cap.z1, v ** 0.8) + x * x * 0.09 * (1 - v) + 0.02 * Math.sin(x * 7) * v]; }, { skin: chainSkin(rig, cn), n: 4, nv: 5, from: [0, 1, 0.3], seed: 4, min: 0.6, p2: wine2, over: 0.34, fray: 0.18, tip: 0.18 });
  ropeRing(s, P, () => H + 0.03, 0.022, hide, ['hips', 'spine'], 0.024, 12);

  // Turmschild: gewölbte Tafel mit Eisenbändern, eine obere Ecke abgesprengt, Fluchrisse bis zum Buckel
  s.held('L', (k) => {
    const W = 0.33, top = (x: number) => 0.6 - 0.04 * x * x - (x > 0.1 ? 0.3 * ((x - 0.1) / 0.9) ** 0.8 + 0.04 * Math.sin(x * 21) : 0), fn: Surf = (u, v) => { const x = u * 2 - 1, y = lerp(top(x), -0.62 + 0.1 * x * x, v); return [x * W * (1 - 0.12 * v * v), y, 0.13 - 0.14 * x * x - 0.02 * (y * 2) ** 2]; }, f: Surf = (u, v) => { const q = fn(u, v); return [q[0], q[1], q[2] + 0.02]; };
    s.plate(fn, cloth('#4d4a5c', '#35323f', { raw: true, noise: 0.5 }), { skin: k, trimPaint: slate, nu: 8, nv: 6, trim: 0.075, side: -1, thick: 0.018, raise: 0.016, noOcc: true, hatch: 0.05, inner: true });
    for (const v of [0.33, 0.74]) s.plate((u, w) => f(lerp(0.04, 0.96, u), v + (w - 0.5) * 0.07), gold, { skin: k, nu: 6, nv: 1, trim: 0.14, side: -1, thick: 0.01, noOcc: true });
    s.loft([[0.12, 0.13], [0.105, 0.155], [0.06, 0.18], [0.02, 0.2]].map(([r, z]) => ({ p: [0, -0.02, z!] as V3, r: [r!, r! * 1.2] as [number, number] })), gold, { skin: k, seg: 10, caps: 'end', noOcc: true, crease: 28 }); s.horn([[0, -0.02, 0.17], [0, -0.01, 0.26], [0, -0.03, 0.36]], 0.04, slate, { skin: k, seg: 5, steps: 3, noOcc: true });
    const ro = { skin: k, side: -1 as const, lift: 0.012 }; rift(s, f, [[0.72, 0.03], [0.62, 0.14], [0.7, 0.26], [0.56, 0.36]], 0.036, rot, ro); rift(s, f, [[0.4, 0.58], [0.28, 0.68], [0.36, 0.8], [0.22, 0.95]], 0.03, rot, ro); rift(s, f, [[0.7, 0.26], [0.86, 0.36], [0.94, 0.5]], 0.022, rot, ro);
  });
  // Morgenstern: schwere Stachelkugel, zwischen den Eisen glüht der Fluch
  s.weapon('R', (k) => {
    s.tube([[0, -0.26, 0], [0.012, 0.25, 0], [0, 0.72, 0]], (t) => 0.02 + 0.002 * Math.sin(t * 60), hide, { skin: k, seg: 6, steps: 6, noOcc: true });
    for (const y of [-0.26, 0.12, 0.66]) s.loft([{ p: [0, y - 0.022, 0], r: 0.022 }, { p: [0, y, 0], r: 0.038 }, { p: [0, y + 0.022, 0], r: 0.022 }], gold, { skin: k, seg: 6, noOcc: true, caps: true, crease: 20 });
    s.at([0, 0.84, 0], [0, 0, 0], 1, () => {
      s.ball([0, 0, 0], 0.125, slate, { skin: k, seg: 9, rows: 6, noOcc: true, crease: 20 });
      for (let i = 0; i < 11; i++) { const y = 1 - ((i + 0.5) / 11) * 2, a = i * 2.4, q = Math.sqrt(1 - y * y), d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], l = 0.2 + 0.07 * noise3(i * 1.7, 2, 3); s.horn([0.09, 0.15, l].map((r): V3 => [d[0] * r, d[1] * r, d[2] * r]), 0.04, metal('#a39d95', '#ddd3c0', { raw: true, metal: 0.4 }), { skin: k, seg: 4, steps: 2, noOcc: true, crease: 20 }); }
      for (const r of [0, 2.1, 4.2]) s.at([0, 0, 0], [0.4, r, 0.3], 1, () => rift(s, (u, v) => { const a = u * 2.4, e = lerp(-0.9, 0.9, v); return [Math.cos(e) * Math.sin(a) * 0.125, Math.sin(e) * 0.125, Math.cos(e) * Math.cos(a) * 0.125]; }, [[0.1, 0.1], [0.4, 0.35], [0.45, 0.6], [0.9, 0.9]], 0.026, rot, { skin: k, from: [0, 0, 0], lift: 0.006 }));
    });
  });
  return {
    key: 'cursed_knight', geometry: s.finish(), rig, style: 'shield', height: 2,
    stance: { hip: [0, -0.08, 0], hipR: [0.05, -0.3, 0], spine: [0.15, 0.08, 0], chest: [0.12, 0.12, 0], head: [-0.24, 0.05, 0.03], R: [-0.44, -0.72, 0.2], dR: [-0.25, 0.3, 0.9], L: [0.1, -0.54, 0.6] },
    gait: { swingR: 0.35, swing: 0.2, sway: 1.1, bob: 1.5, lift: 0.8, stride: 0.9 }, opts: { handL: 'up', wide: 0.05 }, tip: [0, 0, 1.0],
  };
}
