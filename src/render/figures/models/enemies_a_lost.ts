/** Verlorener: ausgezehrter Wanderer, gebückt unter Lumpen und Bettrolle; in Brust und Arm klafft Finsternis. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, cloth, foreFrame, glow, headShape, leather, leg, neck, skin } from '../parts/body';
import { capeChains, chainSkin, skirtChains } from '../parts/gear';
import { PI, VOID, bump, clawHand, lerp, limb, profile, rift, ropeRing, surface, tatter } from './enemies_a_util';

export function lost(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.41, ankle: 0.08, shW: 0.178, hipW: 0.09, neckH: 0.2, neck: 0.13, shH: 0.19, armU: 0.32, armL: 0.33, head: 0.24 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  const back = { y0: sh + 0.03, y1: 0.5, w0: 0.15, w1: 0.24, z0: -0.13, z1: -0.24, cols: 2, segs: 3 }, cn = capeChains(rig, { ...back, stiff: 0.05, pad: 0.04 });
  const rock = { y0: H + 0.05, y1: 0.4, r0: [0.13, 0.105] as [number, number], r1: [0.2, 0.2] as [number, number], n: 5, segs: 2 }, sn = skirtChains(rig, rock);
  const s = new Sculpt(rig, detail), hide = skin('#c9bfa6', '#a99d86', { noise: 0.2 }), wool = cloth('#866d54', '#5d4a3c', { raw: true, noise: 0.3 }), ink = cloth('#66677f', '#474860', { raw: true, noise: 0.3 }), wrap = cloth('#b3a386', '#8d7d66'), rope = leather('#8a6f4c', '#6a5439'), rot = glow('#a35cff', 0.75), eye = glow('#d9c8ff', 1);

  // Rumpf: Brustkorb mit gezeichneten Rippen, eingefallener Bauch
  const Y = (t: number) => H + (sh - H) * t, P = profile([[Y(-0.2), 0.085, 0.07, 0.075, 0], [Y(-0.02), 0.125, 0.085, 0.1, 0], [Y(0.2), 0.096, 0.062, 0.08, -0.004], [Y(0.42), 0.118, 0.092, 0.092, 0], [Y(0.7), 0.14, 0.105, 0.108, -0.004], [Y(0.95), 0.135, 0.075, 0.1, -0.014], [Y(1.1), 0.075, 0.055, 0.065, -0.012], [Y(1.2), 0.045, 0.045, 0.045, -0.01]]);
  const rib = (a: number, t: number) => { const on = bump(t, 0.6, 0.26), q = (t + 0.05 * Math.cos(a)) * 11.5; return on * Math.cos(q * PI) * (0.35 + 0.65 * Math.abs(Math.sin(a * 0.9 + 0.3))); };
  const trunk = (u: number, v: number): V3 => { const a = u * 2 * PI + PI, t = lerp(-0.2, 1.2, v); return P(a, Y(t), 0.006 * rib(a, t) - 0.012 * bump(Math.cos(a), 1, 0.05) * bump(t, 0.6, 0.3)); };
  surface(s, trunk, hide, { skin: ['hips', 'spine', 'chest'], nu: 12, nv: 17, from: [0, Y(0.5), 0], hatch: 1.3, crease: 75, shade: (u, v) => { const a = u * 2 * PI + PI, t = lerp(-0.2, 1.2, v); return 0.9 + 0.42 * rib(a, t) - 0.35 * bump(t, 0.2, 0.12); } });
  // Finsternis bricht aus der Brust
  const ch = (u: number, v: number): V3 => P(lerp(-1.3, 1.3, u), Y(lerp(0.15, 1.02, v)), 0.004), cs = { skin: ['spine', 'chest'], from: [0, Y(0.5), 0] as V3 };
  rift(s, ch, [[0.34, 0.2], [0.42, 0.4], [0.36, 0.55], [0.47, 0.7], [0.42, 0.92]], 0.02, rot, cs); rift(s, ch, [[0.42, 0.42], [0.55, 0.48], [0.68, 0.38]], 0.014, rot, cs); rift(s, ch, [[0.4, 0.62], [0.24, 0.7], [0.1, 0.62]], 0.015, rot, cs);

  s.both((sd) => {
    const U = rig.body.armU, F = rig.body.armL; armFrame(s, () => limb(s, [[0.03, 0.03, -0.06], [0.015, 0.05, -0.02], [-0.05, 0.047], [-U * 0.45, 0.037], [-U * 0.92, 0.028], [-U * 1.02, 0.036, 0.004, -0.006], [-U - F * 0.2, 0.036], [-U - F * 0.62, 0.025], [-U - F, 0.021]], hide, { skin: ['shL', 'armL', 'foreL'], cord: 0.5 }));
    clawHand(s, skin('#c9bfa6', '#4a4452'), { len: sd > 0 ? 0.18 : 0.25, r: 0.0145, k: 1.05, seg: 4 });
    leg(s, sd > 0 ? wool : ink, { r: 0.8, baggy: 0.18, to: 0.72 }); s.loft([[-0.3, 0.05], [-0.18, 0.05], [0.02, 0.036]].map(([d, r]) => ({ p: [rig.at('footL')[0], rig.at('footL')[1] - d!, -0.004] as V3, r: r! })), hide, { skin: 'shinL', seg: 7 });
    // nackter Fuß mit langen Zehen
    const a = rig.at('footL'), f = rig.body.foot; s.loft([{ p: [a[0], 0.035, -0.055], r: [0.024, 0.03] }, { p: [a[0], 0.055, 0.0], r: [0.034, 0.05] }, { p: [a[0], 0.038, f * 0.55], r: [0.042, 0.034] }, { p: [a[0], 0.022, f * 0.95], r: [0.046, 0.02] }], hide, { skin: ['footL', 'toeL'], seg: 7, caps: true });
    for (let i = 0; i < 3; i++) s.horn([[a[0] + (i - 1) * 0.028, 0.024, f * 0.9], [a[0] + (i - 1) * 0.036, 0.028, f * 1.15], [a[0] + (i - 1) * 0.04, 0.006, f * 1.36]], 0.015, skin('#c9bfa6', '#4a4452'), { skin: 'toeL', seg: 4, steps: 3 });
  });
  // rechter Arm: Risse bis in die Hand; linker Arm: Wickel mit losem Ende
  s.right(() => { const U = rig.body.armU, tube = (r0: number, r1: number, L: number) => (u: number, v: number): V3 => { const a = lerp(-1.6, 1.6, u); return [Math.cos(a) * lerp(r0, r1, v), -L * v, Math.sin(a) * lerp(r0, r1, v)]; };
    armFrame(s, () => rift(s, tube(0.05, 0.036, U), [[0.4, 0.05], [0.55, 0.3], [0.42, 0.6], [0.55, 0.95]], 0.014, rot, { skin: 'armL', from: [0, -U / 2, 0], lift: 0.004 })); foreFrame(s, () => rift(s, tube(0.038, 0.026, 0.33), [[0.55, 0.03], [0.4, 0.35], [0.56, 0.6], [0.5, 0.98]], 0.013, rot, { skin: 'foreL', from: [0, -0.16, 0], lift: 0.004 })); });
  foreFrame(s, () => { for (let i = 0; i < 4; i++) { const y = -0.05 - i * 0.062; s.loft([{ p: [0, y + 0.034, 0], r: 0.037 - i * 0.002 }, { p: [0, y + 0.02, 0.002], r: 0.045 - i * 0.003 }, { p: [0, y - 0.03, 0.004], r: 0.043 - i * 0.003 }], wrap, { skin: 'foreL', seg: 7, crease: 40, hatch: 1.1 + (i % 2) * 0.5 }); } });

  // Kopf: haarlos, hohle Augen, aufgerissener Mund
  const HS = headShape(s, { gaunt: 1.5, jaw: 0.75, cheek: 1.5, nose: 0.65, browRidge: 1.7, long: 1.06 }), c = rig.at('head'), h = rig.body.head;
  surface(s, HS, hide, { skin: 'head', nu: 18, nv: 13, from: [0, c[1] + h * 0.46, c[2]], crease: 70, hatch: 1.4, shade: (u, v) => { const a = Math.abs(u - 0.5) * 2 * PI; return 1.05 - 0.5 * bump(a, 0.45, 0.3) * bump(v, 0.52, 0.09) - 0.4 * bump(a, 0.75, 0.3) * bump(v, 0.32, 0.1); } });
  s.both(() => { s.ball([h * 0.13, c[1] + h * 0.49, c[2] + h * 0.375], [h * 0.105, h * 0.092, h * 0.055], VOID, { skin: 'head', seg: 7, rows: 4, noOcc: true, line: false }); s.ball([h * 0.128, c[1] + h * 0.485, c[2] + h * 0.42], [h * 0.052, h * 0.046, h * 0.03], eye, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); });
  s.ball([0, c[1] + h * 0.14, c[2] + h * 0.385], [h * 0.09, h * 0.125, h * 0.055], VOID, { skin: 'head', seg: 8, rows: 4, noOcc: true, line: false });
  neck(s, hide, 0.74);
  for (const [a, l, r] of [[1.15, 0.2, 0.021], [-1.3, 0.26, 0.022], [0.62, 0.1, 0.016]] as const) { const x = Math.sin(a) * h * 0.4, z = Math.cos(a) * h * 0.44; s.horn([[x * 0.6, c[1] + h * 0.95, z * 0.5], [x * 1.05, c[1] + h * 0.72, z * 1.05], [x * 1.15, c[1] + h * 0.3, z * 1.15], [x * 1.0, c[1] + h * 0.2 - l, z * 1.2]], r, cloth('#8b8894', '#5b5966', { raw: true }), { skin: 'head', seg: 4, steps: 5, flat: 0.4, taper: 2, hatch: 0 }); }
  // halb herabgerutschte Kapuze über dem Hinterkopf
  s.cloth((u, v) => { const g = (u - 0.5) * 4.5, k = Math.sqrt(Math.max(0.02, 1 - v ** 2.6)) * (1 + 0.05 * Math.sin(u * 17)), lo = Math.max(0, -Math.cos(g)); return [Math.sin(g) * h * 0.47 * k * (1 + lo * 0.25), c[1] + h * (0.45 + (Math.cos(g) > 0 ? 0.66 : 0.75) * Math.cos(g) * k - v * v * 0.16), c[2] + h * (0.12 - 0.05 * Math.cos(g) - 0.78 * v - lo * 0.12)]; }, ink, { skin: ['head', 'neck'], nu: 9, nv: 4, from: [0, c[1] + h * 0.4, c[2] - 0.02], thick: 0.014, hatch: 0.1, shade: (u, v) => 0.95 + 0.25 * Math.sin(u * 20 + v * 2) * v - 0.2 * bump(v, 0, 0.12) });
  rift(s, HS, [[0.56, 0.98], [0.6, 0.86], [0.55, 0.76], [0.61, 0.66]], 0.011, rot, { skin: 'head', from: [0, c[1] + h * 0.46, c[2]], lift: 0.004 });

  // Lumpen: einseitig hängender Überwurf, Rückenbahnen, Hüftfetzen
  armFrame(s, () => tatter(s, wool, (u, v) => { const a = u * 2 * PI, r = lerp(0.05, 0.088, v); return [Math.cos(a) * r - 0.05 * (1 - v) ** 2, 0.05 - 0.25 * v, Math.sin(a) * r * 1.1]; }, { skin: ['shL', 'armL'], n: 4, nv: 3, from: [0, -0.1, 0], seed: 3, min: 0.75, over: 0.24 }));
  tatter(s, wool, (u, v) => { const a = u * 2 * PI + 0.5, r = 0.35 + 0.65 * v ** 0.6; return [Math.sin(a) * 0.185 * r, sh + 0.085 - 0.17 * v ** 1.4 + 0.012 * Math.sin(a * 3), Math.cos(a) * 0.15 * r - 0.015]; }, { skin: ['chest', 'neck'], n: 6, nv: 3, from: [0, sh - 0.1, 0], seed: 11, min: 0.7, tip: 0.35, p2: ink });
  tatter(s, ink, (u, v) => { const x = u * 2 - 1; return [x * lerp(back.w0, back.w1, v), lerp(back.y0, back.y1, v), lerp(back.z0, back.z1, v ** 0.8) + Math.abs(x) ** 2 * 0.06 * (1 - v)]; }, { skin: chainSkin(rig, cn), n: 4, nv: 4, from: [0, 1, 0.3], seed: 7, min: 0.55, p2: wool, fray: 0.3, tip: 0.2 });
  tatter(s, wool, (u, v) => { const a = u * 2 * PI; return [Math.sin(a) * lerp(rock.r0[0], rock.r1[0], v), lerp(rock.y0, rock.y1, v), Math.cos(a) * lerp(rock.r0[1], rock.r1[1], v)]; }, { skin: chainSkin(rig, sn, true), n: 7, nv: 4, from: [0, 0.7, 0], seed: 5, min: 0.5, p2: ink, fray: 0.3, tip: 0.15 });
  ropeRing(s, P, () => H + 0.045, 0.016, rope, ['hips', 'spine'], 0.018, 12);
  // Bettrolle, mit Strick über die Schulter gebunden
  s.at([0.02, sh - 0.05, -0.17], [0, 0, 1.15], 1, () => { s.loft([-0.2, -0.19, -0.1, 0.1, 0.19, 0.2].map((y, i) => ({ p: [0, y, 0] as V3, r: [0.03, 0.062, 0.058, 0.06, 0.064, 0.03][i]! })), wrap, { skin: 'chest', seg: 8, caps: true, hatch: 0.15, shade: (a) => 0.9 + 0.2 * Math.cos(a * 4) }); for (const y of [-0.11, 0.1]) s.loft([{ p: [0, y - 0.012, 0], r: 0.056 }, { p: [0, y, 0], r: 0.07 }, { p: [0, y + 0.012, 0], r: 0.056 }], rope, { skin: 'chest', seg: 8 }); });
  s.tube([[-0.16, sh - 0.02, -0.12], [-0.115, sh + 0.045, 0.0], [0.0, Y(0.72), 0.12], [0.13, Y(0.4), 0.06]], 0.011, rope, { skin: ['chest', 'spine'], seg: 4, steps: 8 });

  return { key: 'lost', geometry: s.finish(), rig, style: 'claw', height: 1.62, stance: { hip: [0, -0.1, -0.02], hipR: [0.14, 0, 0], spine: [0.46, 0.06, 0.05], chest: [0.44, -0.05, 0.08], head: [-0.62, 0.05, -0.14], R: [-0.2, -0.86, 0.34], L: [0.32, -0.6, 0.5], dL: [-0.2, -0.3, 1] }, gait: { limp: 0.85, lift: 0.7, sway: 1.5, swing: 0.45, swingR: 0.25, bob: 1.3, stride: 0.85 }, opts: { toeOut: 0.28 }, tip: [0, 0, 0.2] };
}
