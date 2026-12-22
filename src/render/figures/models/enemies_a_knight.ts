/** Verfluchter Ritter: zerfressene Platte, spitzer Hundsgugelhelm, geborstener Turmschild, Morgenstern; violetter Fluch glüht in den Brüchen. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, armFrame, boot, cloth, fist, glow, leather, leg, metal, neck, torso } from '../parts/body';
import { belt, capeChains, chainSkin, cuirass, gauntlet, greave, skirtChains, strap, tassets, vambrace } from '../parts/gear';
import { PI, VOID, bump, lerp, profile, rift, tatter } from './enemies_a_util';

export function cursedKnight(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.24, hipW: 0.12, neckH: 0.21, neck: 0.08, head: 0.235, armU: 0.3, armL: 0.28, legU: 0.43, legL: 0.42 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  const cap = { y0: sh + 0.04, y1: 0.34, w0: 0.2, w1: 0.34, z0: -0.19, z1: -0.36, cols: 2, segs: 3 }, cn = capeChains(rig, cap), coat = { y0: H + 0.04, y1: 0.36, r0: [0.17, 0.142] as [number, number], r1: [0.27, 0.27] as [number, number], n: 5, segs: 2, name: 'coat' }, sn = skirtChains(rig, coat);
  const s = new Sculpt(rig, detail), iron: Paint = metal('#5a534e', '#3a2f2a', { noise: 0.55 }), rust: Paint = metal('#7a4a2c', '#54301e', { metal: 0.35, noise: 0.6 }), mail = metal('#45434c', '#2e2c34', { noise: 0.5 }), hide = leather('#40312a', '#2b201b'), coatP = cloth('#5a4a63', '#3f3548', { noise: 0.35 }), coat2 = cloth('#4a3f52', '#322a3a', { noise: 0.35 }), rot = glow('#a35cff', 0.85), eye = glow('#c78bff', 1);
  torso(s, mail, { chest: 1.0, waist: 1.1, depth: 1.06 });
  s.both((sd) => { arm(s, mail, { r: 1.12, muscle: 1.1 }); leg(s, mail, { r: 1.14 }); fist(s, hide, { size: 1.1 }); boot(s, iron, { sole: hide, shaft: 0.4, size: 1.2, toe: 0.25 }); gauntlet(s, iron, { trim: rust, k: 1.14 }); vambrace(s, iron, { trim: rust, k: 1.16 }); greave(s, iron, { trim: rust, k: 1.2, thigh: true, spike: sd > 0 ? 1.4 : 0 }); });
  cuirass(s, iron, { trim: rust, k: 1.05, depth: 1.1, belly: true, ridge: 1.8 }); tassets(s, iron, { trim: rust, len: 0.2, k: 1.14, n: 2 });
  const P = profile([[H + 0.1, 0.17, 0.13, 0.13, 0], [H + 0.25, 0.2, 0.165, 0.14, 0], [sh - 0.03, 0.21, 0.15, 0.13, 0], [sh + 0.05, 0.15, 0.09, 0.1, 0]]), brust = (u: number, v: number): V3 => P(lerp(-1.2, 1.2, u), lerp(H + 0.12, sh, v), 0.012), rs = { skin: ['spine', 'chest'], from: [0, H + 0.2, 0] as V3 };
  rift(s, brust, [[0.7, 0.98], [0.62, 0.78], [0.7, 0.6], [0.52, 0.42], [0.56, 0.2], [0.44, 0.02]], 0.022, rot, rs); rift(s, brust, [[0.7, 0.6], [0.86, 0.5], [0.95, 0.56]], 0.014, rot, rs); rift(s, brust, [[0.52, 0.42], [0.34, 0.46], [0.22, 0.34]], 0.014, rot, rs);

  // Schultern: rechts hohe Stachelplatte, links flache Lamellen mit abgeplatztem Rand
  const plateArm = (k: number, n: number, up: number) => armFrame(s, () => {
    for (let i = n - 1; i >= 0; i--) { const y = 0.03 - i * 0.062 * k, r = (0.135 - i * 0.011) * k; s.plate((u, v) => { const a = lerp(-2.05, 2.05, u), c = Math.cos(a), nick = 0.02 * (noise3(u * 7, i * 3.3, 1) - 0.4) * v, flare = 1 + 0.1 * v; return i ? [c * r * flare, y - v * 0.085 * k - c * 0.014 + nick, Math.sin(a) * r * 1.08 * flare] : [c * r * Math.cos(lerp(1.25, -0.15, v)) * flare - 0.01, y + Math.sin(lerp(1.25, -0.15, v)) * 0.12 * k * (1 + up * Math.max(0, c) * (1 - v)) + nick, Math.sin(a) * r * 1.08 * Math.cos(lerp(1.25, -0.15, v)) * flare]; }, iron, { skin: i > 1 ? 'armL' : ['armL', 'shL'], trimPaint: rust, nu: 8, nv: i ? 1 : 3, trim: 0.11, from: [0, y - 0.06, 0], thick: 0.014, hatch: 1.2 - i * 0.3, ridge: (u) => 0.018 * bump(u, 0.5, 0.08) }); }
  });
  plateArm(1.06, 4, 0); s.right(() => { plateArm(1.22, 3, 0.35); armFrame(s, () => { for (const [a, l] of [[0.15, 0.26], [-0.75, 0.17], [0.95, 0.19]] as const) s.horn([[Math.cos(a) * 0.08, 0.09, Math.sin(a) * 0.1], [Math.cos(a) * 0.14, 0.12 + l * 0.35, Math.sin(a) * 0.17], [Math.cos(a) * 0.17, 0.12 + l, Math.sin(a) * 0.2]], 0.032, rust, { skin: ['armL', 'shL'], seg: 5, steps: 4 }); }); });

  // Helm: hoher Spitzkegel, vorspringendes Schnabelvisier, gezackter Kettenkragen
  const c = rig.at('head'), h = rig.body.head * 1.12, cy = c[1] + rig.body.head * 0.44, cz = c[2] + 0.005; neck(s, mail, 1.2);
  s.ball([0, cy, cz], [h * 0.35, h * 0.46, h * 0.4], VOID, { skin: 'head', seg: 9, rows: 6 });
  const bowl = (a: number, v: number): V3 => { const r = Math.max(0.02, 1 - v ** 1.55), y = lerp(0.1, 1.12, v); return [Math.sin(a) * 0.42 * h * r, cy + y * h, cz + (Math.cos(a) * 0.5 * r - 0.22 * v ** 2.2) * h]; };
  for (const sg of [1, -1]) s.plate((u, v) => bowl(sg * u * PI, v * 0.97), iron, { skin: 'head', trimPaint: rust, nu: 6, nv: 5, trim: 0.06, from: [0, cy + h * 0.3, cz], thick: 0.011, hatch: 0.5 });
  s.plate((u, v) => { const a = lerp(1.35, 2 * PI - 1.35, u), k = 1 + 0.2 * v * v; return [Math.sin(a) * 0.43 * h * k, cy + lerp(0.14, -0.5, v) * h, cz + Math.cos(a) * 0.49 * h * k]; }, iron, { skin: 'head', trimPaint: rust, nu: 8, nv: 2, trim: 0.09, from: [0, cy, cz], thick: 0.01, hatch: 0.9 });
  const visor = (u: number, v: number): V3 => { const a = lerp(-1.42, 1.42, u), f = Math.exp(-((a / 0.62) ** 2)), snout = f * (0.42 * bump(v, 0.42, 0.42)); return [Math.sin(a) * 0.45 * h * (1 - 0.28 * v * f - 0.1 * v), cy + lerp(-0.02 - 0.04 * f, -0.52 - 0.02 * f, v) * h, cz + (Math.cos(a) * 0.52 + snout) * h]; };
  s.plate(visor, iron, { skin: 'head', trimPaint: rust, nu: 10, nv: 4, trim: 0.07, from: [0, cy - 0.1 * h, cz], thick: 0.012, hatch: 0.35, ridge: (u) => 0.012 * bump(u, 0.5, 0.05) });
  s.plate((u, v) => { const a = lerp(-1.5, 1.5, u); return [Math.sin(a) * 0.455 * h, cy + (lerp(0.24, 0.12, v) + 0.03 * bump(a, 0, 0.3)) * h, cz + Math.cos(a) * (0.54) * h]; }, rust, { skin: 'head', nu: 8, nv: 1, trim: 0.2, from: [0, cy, cz], thick: 0.01 });
  s.both(() => { const e = [0.16, 0.42, 0.75].map((a): V3 => [Math.sin(a) * 0.43 * h, cy + (0.045 + a * 0.05) * h, cz + Math.cos(a) * 0.51 * h]); s.tube(e, (t) => h * 0.045 * (1 - t * 0.5), eye, { skin: 'head', seg: 5, steps: 4, flat: 0.7, noOcc: true }); for (let i = 0; i < 3; i++) { const q = visor(0.6 + i * 0.075, 0.45); s.ball([q[0] * 1.02, q[1], q[2] + 0.014], [0.008, 0.013, 0.006], VOID, { skin: 'head', seg: 5, rows: 3, noOcc: true, line: false }); } });
  rift(s, (u, v) => { const q = bowl(lerp(-1.2, 1.2, u), v); return q; }, [[0.75, 0.02], [0.66, 0.24], [0.74, 0.42], [0.62, 0.66]], 0.014, rot, { skin: 'head', from: [0, cy, cz], lift: 0.014 });
  tatter(s, mail, (u, v) => { const a = u * 2 * PI, n = rig.at('neck'); return [Math.sin(a) * lerp(0.115, 0.2, v), n[1] + 0.085 - v * 0.16, n[2] + Math.cos(a) * lerp(0.12, 0.165, v)]; }, { skin: ['chest', 'neck'], n: 8, nv: 3, from: [0, sh, 0], seed: 6, min: 0.75, tip: 0.3, hatch: 1.4 });

  // Zerrissener Waffenrock, Umhangrest, Ketten
  tatter(s, coatP, (u, v) => { const a = u * 2 * PI; return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v), lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v)]; }, { skin: chainSkin(rig, sn, true), n: 9, nv: 5, from: [0, 0.7, 0], seed: 9, min: 0.5, p2: coat2 });
  tatter(s, coatP, (u, v) => { const x = u * 2 - 1; return [x * lerp(cap.w0, cap.w1, v), lerp(cap.y0, cap.y1, v), lerp(cap.z0, cap.z1, v ** 0.8) + x * x * 0.07 * (1 - v)]; }, { skin: chainSkin(rig, cn), n: 5, nv: 6, from: [0, 1, 0.3], seed: 4, min: 0.45, p2: coat2, over: 0.3 });
  belt(s, hide, { buckle: rust, r: [0.17, 0.142] }); strap(s, hide, [0.16, sh - 0.02, 0.13], [-0.13, H + 0.1, 0.13], { w: 0.022, bulge: 0.08 });

  // Turmschild: gewölbte Bohlentafel, Eisenbänder, obere Ecke abgesprengt
  s.held('L', (k) => {
    const W = 0.31, top = (x: number) => 0.56 - 0.03 * x * x - (x > 0.15 ? 0.26 * ((x - 0.15) / 0.85) ** 0.8 + 0.035 * Math.sin(x * 21) : 0), fn = (u: number, v: number): V3 => { const x = u * 2 - 1, y = lerp(top(x), -0.6 + 0.07 * x * x, v); return [x * W * (1 - 0.1 * v * v), y, 0.12 - 0.12 * x * x - 0.02 * (y * 2) ** 2]; };
    s.plate(fn, cloth('#54495c', '#352d3c', { noise: 0.5 }), { skin: k, trimPaint: rust, nu: 9, nv: 7, trim: 0.075, side: -1, thick: 0.016, raise: 0.014, noOcc: true, hatch: 0.05, inner: true });
    const f = (u: number, v: number): V3 => { const q = fn(u, v); return [q[0], q[1], q[2] + 0.02]; }; for (const v of [0.3, 0.72]) s.plate((u, w) => f(lerp(0.03, 0.97, u), v + (w - 0.5) * 0.075), iron, { skin: k, trimPaint: rust, nu: 7, nv: 1, trim: 0.12, side: -1, thick: 0.01, noOcc: true });
    s.plate((u, v) => { const a = lerp(-PI, PI, u), r = lerp(0.105, 0.02, v); return [Math.sin(a) * r, -0.02 + Math.cos(a) * r * 1.25, 0.135 + 0.055 * v ** 0.7]; }, iron, { skin: k, trimPaint: rust, nu: 9, nv: 2, closedU: true, trim: 0.18, from: [0, -0.02, 0], thick: 0.01, noOcc: true }); s.horn([[0, -0.02, 0.17], [0, -0.015, 0.25], [0, -0.02, 0.33]], 0.036, rust, { skin: k, seg: 6, steps: 3, noOcc: true });
    rift(s, f, [[0.78, 0.1], [0.68, 0.2], [0.74, 0.34], [0.6, 0.42]], 0.026, rot, { skin: k, side: -1, lift: 0.008 }); rift(s, f, [[0.4, 0.56], [0.3, 0.66], [0.36, 0.8], [0.24, 0.95]], 0.022, rot, { skin: k, side: -1, lift: 0.008 });
  });
  // Morgenstern: Stachelkugel, zwischen den Eisen glüht der Fluch
  s.weapon('R', (k) => {
    s.tube([[0, -0.24, 0], [0, 0.72, 0]], (t) => 0.018 + 0.002 * Math.sin(t * 60), leather('#4a3a2e', '#33271f'), { skin: k, seg: 6, steps: 9, noOcc: true }); for (const y of [-0.24, 0.1, 0.5, 0.68]) s.loft([{ p: [0, y - 0.018, 0], r: 0.02 }, { p: [0, y, 0], r: 0.034 }, { p: [0, y + 0.018, 0], r: 0.02 }], rust, { skin: k, seg: 6, noOcc: true, caps: true, crease: 20 });
    s.at([0, 0.83, 0], [0, 0, 0], 1, () => { s.ball([0, 0, 0], 0.112, metal('#565060', '#3a343c', { noise: 0.5 }), { skin: k, seg: 10, rows: 7, noOcc: true, crease: 20 }); for (let i = 0; i < 14; i++) { const y = 1 - ((i + 0.5) / 14) * 2, a = i * 2.4, q = Math.sqrt(1 - y * y), d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q]; s.horn([[d[0] * 0.085, d[1] * 0.085, d[2] * 0.085], [d[0] * 0.15, d[1] * 0.15, d[2] * 0.15], [d[0] * 0.215, d[1] * 0.215, d[2] * 0.215]], 0.032, metal('#8d857c', '#d8cfc0'), { skin: k, seg: 4, steps: 2, noOcc: true, crease: 20 }); }
      for (const r of [0, 1.6, 3.4]) s.at([0, 0, 0], [0.4, r, 0.3], 1, () => rift(s, (u, v) => { const a = u * 2.4, e = lerp(-0.9, 0.9, v); return [Math.cos(e) * Math.sin(a) * 0.112, Math.sin(e) * 0.112, Math.cos(e) * Math.cos(a) * 0.112]; }, [[0.1, 0.1], [0.4, 0.35], [0.45, 0.6], [0.9, 0.9]], 0.018, rot, { skin: k, from: [0, 0, 0], lift: 0.004 })); });
  });
  return { key: 'cursed_knight', geometry: s.finish(), rig, style: 'shield', height: 1.95, stance: { hip: [0, -0.07, 0], hipR: [0.05, -0.3, 0], spine: [0.12, 0.08, 0], chest: [0.1, 0.12, 0], head: [-0.14, 0.05, 0.03], R: [-0.4, -0.72, 0.2], dR: [-0.25, 0.3, 0.9], L: [0.06, -0.46, 0.6] }, gait: { swingR: 0.35, swing: 0.2, sway: 1.1, bob: 1.5, lift: 0.8, stride: 0.9 }, opts: { handL: 'up', wide: 0.045 }, tip: [0, 0, 0.98] };
}
