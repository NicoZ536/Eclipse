/** Koloss: wandelnde Ruine. Quader und Findlinge um einen Glutkern, rechte Faust eine Säulentrommel, auf der Schulter ein Mauerrest, winziger Kopf. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, cloth, foreFrame, glow, handFrame, skin } from '../parts/body';
import { PI, VOID, block, bump, clamp01, lerp, profile, rift, surface, tatter } from './enemies_a_util';

export function colossus(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.34, legL: 0.31, ankle: 0.13, foot: 0.16, hipW: 0.19, spine: 0.2, chest: 0.26, shW: 0.42, shH: 0.27, neckH: 0.24, neck: 0.05, armU: 0.37, armL: 0.38, head: 0.2 })), H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const s = new Sculpt(rig, detail), stone: Paint = { c: '#8b8a84', c2: '#66655f', rough: 1, noise: 0.45 }, pale: Paint = { c: '#b3ac9a', c2: '#8b8474', rough: 1, noise: 0.35 }, darkS: Paint = { c: '#5a5b62', c2: '#43444c', rough: 1, noise: 0.45 }, core: Paint = skin('#3f3f49', '#2f2f38', { raw: true, noise: 0.3 }), moss = cloth('#6c7a45', '#4f5c38', { noise: 0.5 }), vine = cloth('#56643c', '#707c4c'), ember = glow('#ffb347', 0.95), fire = glow('#ff8a2e', 0.8);
  const P = profile([[H - 0.16, 0.16, 0.12, 0.13, 0], [H, 0.24, 0.17, 0.18, 0], [H + 0.2, 0.25, 0.2, 0.2, 0], [H + 0.42, 0.36, 0.25, 0.27, -0.01], [sh, 0.4, 0.2, 0.27, -0.03], [sh + 0.14, 0.26, 0.13, 0.2, -0.05], [sh + 0.22, 0.1, 0.06, 0.1, -0.05]], 2.6), tr = ['hips', 'spine', 'chest'];
  surface(s, (u, v) => P(u * 2 * PI + PI, lerp(H - 0.16, sh + 0.22, v)), core, { skin: tr, nu: 14, nv: 9, from: [0, H + 0.3, 0], shade: () => 0.6 });
  // Steine: [x, y, z, Halbmaße, Drehung, Farbe, Knochen]
  type Stone = [V3, V3, V3, Paint, Skin, { bevel?: number; chip?: number; seed: number }]; const put = (l: Stone[]) => { for (const [p, z, r, c, k, o] of l) s.at(p, r, 1, () => block(s, z, c, { skin: k, bevel: 0.22, jitter: 0.12, hatch: 0.5 + (o.seed % 3) * 0.45, ...o })); };
  put([
    [[0.19, sh - 0.08, 0.2], [0.18, 0.15, 0.1], [-0.2, 0.32, 0.1], stone, 'chest', { seed: 1, bevel: 0.4 }], [[-0.19, sh - 0.1, 0.2], [0.17, 0.17, 0.11], [-0.15, -0.3, -0.12], pale, 'chest', { seed: 2, bevel: 0.36 }],
    [[0.13, H + 0.27, 0.19], [0.12, 0.09, 0.07], [0.12, 0.25, 0.1], darkS, 'spine', { seed: 3, bevel: 0.4 }], [[-0.14, H + 0.25, 0.19], [0.11, 0.1, 0.07], [0.1, -0.3, -0.08], stone, 'spine', { seed: 4, bevel: 0.4 }], [[0.0, H + 0.1, 0.2], [0.13, 0.08, 0.06], [0.2, 0, 0.05], stone, ['spine', 'hips'], { seed: 5, bevel: 0.4 }],
    [[0.26, H + 0.3, 0], [0.08, 0.12, 0.14], [0, 0, -0.15], stone, 'spine', { seed: 6, bevel: 0.4 }], [[-0.27, H + 0.32, 0], [0.08, 0.13, 0.14], [0, 0, 0.2], darkS, 'spine', { seed: 7, bevel: 0.4 }],
    // Hüftgürtel aus behauenen Quadern
    [[0.16, H - 0.04, 0.13], [0.1, 0.09, 0.08], [0, 0.4, 0.05], pale, 'hips', { seed: 8 }], [[-0.16, H - 0.05, 0.13], [0.1, 0.1, 0.08], [0, -0.45, -0.04], stone, 'hips', { seed: 9 }], [[0, H - 0.09, 0.17], [0.075, 0.12, 0.06], [0.05, 0, 0.05], pale, 'hips', { seed: 10 }], [[0.14, H - 0.03, -0.14], [0.13, 0.11, 0.08], [0, -0.3, 0], stone, 'hips', { seed: 11 }], [[-0.14, H - 0.03, -0.14], [0.13, 0.1, 0.08], [0, 0.3, 0.08], darkS, 'hips', { seed: 12 }],
    // Rücken: große Schollen
    [[0.17, sh - 0.04, -0.24], [0.19, 0.18, 0.1], [0.25, -0.25, 0.12], stone, 'chest', { seed: 13, bevel: 0.36 }], [[-0.18, sh - 0.08, -0.23], [0.17, 0.2, 0.1], [0.2, 0.3, -0.15], darkS, 'chest', { seed: 14, bevel: 0.36 }], [[0.02, H + 0.23, -0.2], [0.2, 0.12, 0.08], [-0.1, 0, 0.06], stone, 'spine', { seed: 15, bevel: 0.36 }], [[0.0, sh + 0.14, -0.17], [0.16, 0.1, 0.11], [0.35, 0.2, 0.05], pale, 'chest', { seed: 16, bevel: 0.32 }],
    // Mauerrest auf der linken Schulter: gemauerte Lagen, oben abgebrochener Bogenansatz
    [[0.26, sh + 0.2, -0.1], [0.13, 0.055, 0.1], [0.05, 0.1, -0.1], pale, 'chest', { seed: 17, bevel: 0.12 }], [[0.21, sh + 0.31, -0.11], [0.085, 0.05, 0.095], [0.02, 0.12, -0.1], stone, 'chest', { seed: 18, bevel: 0.12 }], [[0.355, sh + 0.295, -0.1], [0.055, 0.05, 0.09], [0.04, 0.05, -0.14], pale, 'chest', { seed: 19, bevel: 0.12 }], [[0.29, sh + 0.41, -0.11], [0.105, 0.05, 0.085], [0, 0.15, -0.16], stone, 'chest', { seed: 20, bevel: 0.12, chip: 0.5 }], [[0.23, sh + 0.5, -0.12], [0.05, 0.05, 0.075], [0, 0.1, 0.35], pale, 'chest', { seed: 21, bevel: 0.14, chip: 0.6 }],
  ]);
  // Glut zwischen den Schollen
  s.gem([0, sh - 0.12, 0.215], 0.062, 0.12, ember, { skin: 'chest', seg: 6, noOcc: true }); const br = (u: number, v: number): V3 => P(lerp(-1.4, 1.4, u), lerp(H, sh + 0.1, v), 0.012), ro = { skin: tr, from: [0, H + 0.3, 0] as V3 };
  rift(s, br, [[0.5, 0.75], [0.47, 0.5], [0.52, 0.3], [0.5, 0.1]], 0.05, fire, ro); rift(s, br, [[0.5, 0.52], [0.68, 0.48], [0.84, 0.56]], 0.04, fire, ro); rift(s, br, [[0.5, 0.5], [0.32, 0.46], [0.15, 0.55]], 0.04, fire, ro); rift(s, (u, v) => P(PI + lerp(-1.2, 1.2, u), lerp(H, sh + 0.1, v), 0.012), [[0.5, 0.95], [0.48, 0.7], [0.55, 0.5], [0.46, 0.3]], 0.05, fire, ro);

  // winziger Kopf, tief zwischen den Schultern: Findling mit Sehspalt
  s.at([0, hd[1] + 0.07, hd[2] + 0.07], [0.1, 0, 0.04], 1, () => { block(s, [0.085, 0.1, 0.09], pale, { skin: 'head', bevel: 0.36, seed: 31, jitter: 0.08 }); s.at([0, 0.052, 0.045], [0.25, 0, 0], 1, () => block(s, [0.096, 0.026, 0.066], stone, { skin: 'head', bevel: 0.3, seed: 32 })); s.at([0, -0.075, 0.035], [-0.15, 0, 0], 1, () => block(s, [0.066, 0.036, 0.07], stone, { skin: 'head', bevel: 0.35, seed: 33 }));
    s.ball([0, 0.008, 0.082], [0.075, 0.02, 0.02], VOID, { skin: 'head', seg: 8, rows: 3, noOcc: true, line: false }); for (const x of [0.034, -0.034]) s.ball([x, 0.008, 0.098], [0.019, 0.011, 0.01], ember, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); });

  // Arme: links Findlinge mit Steinfaust, rechts Quader und Säulentrommel
  const U = rig.body.armU, F = rig.body.armL, bone = (r0: number, r1: number) => { armFrame(s, () => s.loft([[-0.02, r0], [U * 0.5, r0 * 0.9], [U, r1], [U + F * 0.5, r1], [U + F, r1 * 0.9]].map(([y, r]) => ({ p: [0, -y!, 0] as V3, r: r! })), core, { skin: ['armL', 'foreL'], seg: 7, caps: true, shade: () => 0.6 })); };
  bone(0.11, 0.09); s.right(() => bone(0.11, 0.09));
  armFrame(s, () => put([[[0.03, 0.03, 0], [0.18, 0.15, 0.2], [0, 0.3, 0.25], stone, ['armL', 'shL'], { seed: 41, bevel: 0.42 }], [[0.04, -0.17, 0.02], [0.12, 0.1, 0.14], [0, 0.6, -0.1], darkS, 'armL', { seed: 42, bevel: 0.4 }], [[0.02, -0.31, 0], [0.105, 0.06, 0.12], [0, 0.2, 0.1], stone, 'armL', { seed: 43, bevel: 0.36 }]]));
  foreFrame(s, () => put([[[0.03, -0.1, 0.0], [0.13, 0.1, 0.14], [0, 0.4, 0.1], pale, 'foreL', { seed: 44, bevel: 0.4 }], [[0.02, -0.26, 0.0], [0.15, 0.1, 0.16], [0, -0.2, -0.05], stone, 'foreL', { seed: 45, bevel: 0.36 }]]));
  handFrame(s, () => { put([[[0.01, -0.08, 0.0], [0.13, 0.12, 0.17], [0, 0.1, 0.05], stone, 'handL', { seed: 46, bevel: 0.34 }], [[-0.05, -0.12, 0.19], [0.06, 0.09, 0.055], [0.5, 0, -0.35], darkS, 'handL', { seed: 47, bevel: 0.35 }]]); for (let i = 0; i < 4; i++) put([[[0.03, -0.22, 0.125 - i * 0.085], [0.07, 0.06, 0.038], [0, 0, 0.15], i % 2 ? stone : pale, 'handL', { seed: 50 + i, bevel: 0.3 }], [[-0.075, -0.225, 0.125 - i * 0.085], [0.05, 0.055, 0.036], [0, 0, -0.3], i % 2 ? darkS : stone, 'handL', { seed: 54 + i, bevel: 0.3 }]]); });
  s.right(() => {
    armFrame(s, () => put([[[0.02, 0.05, 0], [0.17, 0.13, 0.19], [0.1, -0.2, 0.15], pale, ['armL', 'shL'], { seed: 61, bevel: 0.2 }], [[0.05, -0.12, 0], [0.13, 0.08, 0.16], [0, 0.15, 0.05], stone, 'armL', { seed: 62, bevel: 0.18 }], [[0.03, -0.27, 0], [0.11, 0.07, 0.13], [0, -0.2, -0.04], darkS, 'armL', { seed: 63, bevel: 0.22 }]]));
    // Säulenstumpf mit Kanneluren und Kapitell als Hammerfaust
    foreFrame(s, () => { const drum = (y0: number, y1: number, r0: number, r1: number, p: Paint, n: number) => s.loft([{ p: [0, y0, 0], r: r0 }, { p: [0, y0 - 0.001, 0], r: r0 }, { p: [0, lerp(y0, y1, 0.5), 0], r: (r0 + r1) / 2 }, { p: [0, y1, 0], r: r1 }], p, { skin: ['foreL', 'handL'], seg: 24, caps: true, crease: 20, hatch: 0, shade: (a) => 0.82 + 0.34 * Math.cos(a * 12) }), fl = 0; void fl; void 0;
      s.loft([[0.02, 0.1], [-0.02, 0.135], [-0.05, 0.14]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), stone, { skin: 'foreL', seg: 12, crease: 20, caps: true }); drum(-0.05, -0.36, 0.132, 0.142, pale, 0);
      for (const [y, r] of [[-0.36, 0.165], [-0.41, 0.15]] as const) s.loft([{ p: [0, y, 0], r: r - 0.02 }, { p: [0, y - 0.012, 0], r }, { p: [0, y - 0.034, 0], r }, { p: [0, y - 0.046, 0], r: r - 0.02 }], stone, { skin: 'handL', seg: 16, crease: 30, caps: true });
      put([[[0, -0.53, 0], [0.19, 0.085, 0.2], [0, 0.25, 0.04], pale, 'handL', { seed: 65, bevel: 0.14, chip: 0.4 }], [[0.01, -0.64, 0], [0.225, 0.045, 0.235], [0, 0.25, 0.04], stone, 'handL', { seed: 66, bevel: 0.2, chip: 0.45 }]]);
      rift(s, (u, v) => { const a = lerp(-2, 2, u); return [Math.cos(a) * 0.143, lerp(-0.06, -0.36, v), Math.sin(a) * 0.143]; }, [[0.55, 0], [0.48, 0.3], [0.58, 0.55], [0.5, 1]], 0.022, fire, { skin: 'foreL', from: [0, -0.2, 0], lift: 0.004 }); });
  });

  // Beine: kurze Pfeiler auf breiten Sockeln
  s.both((sd) => { const l = rig.at('legL'), k = rig.at('shinL'), a = rig.at('footL'), o = sd > 0 ? 70 : 80; s.loft([{ p: [l[0], l[1] + 0.03, 0], r: 0.13 }, { p: [l[0], k[1], 0], r: 0.1 }, { p: [l[0], a[1] - 0.03, 0], r: 0.1 }], core, { skin: ['legL', 'shinL'], seg: 7, flat: true, shade: () => 0.6 });
    put([[[l[0] + 0.02, l[1] - 0.12, 0.02], [0.145, 0.13, 0.16], [0, 0.2, 0.05], sd > 0 ? stone : darkS, 'legL', { seed: o, bevel: 0.36 }], [[l[0] + 0.01, k[1] + 0.01, 0.05], [0.1, 0.075, 0.11], [0.15, 0, 0], pale, ['legL', 'shinL'], { seed: o + 1, bevel: 0.3 }], [[l[0] + 0.01, k[1] - 0.17, 0.0], [0.145, 0.105, 0.15], [0, -0.15, 0], stone, 'shinL', { seed: o + 2, bevel: 0.24 }], [[a[0] + 0.01, 0.075, 0.05], [0.165, 0.075, 0.2], [0, 0.12, 0], sd > 0 ? pale : stone, 'footL', { seed: o + 3, bevel: 0.26 }]]);
    for (const x of [-0.09, 0.02, 0.12]) put([[[a[0] + x, 0.045, 0.25], [0.048, 0.045, 0.06], [0, x, 0], darkS, 'toeL', { seed: o + 5 + Math.round(x * 50), bevel: 0.36 }]]); });

  // Moos und Ranken auf allem, was nach oben zeigt
  const pad = (p: V3, r: [number, number], rot: V3, k: Skin, sd: number) => s.at(p, rot, 1, () => surface(s, (u, v) => { const a = u * 2 * PI, q = v * (0.8 + 0.4 * noise3(Math.cos(a) * 1.7 + sd, Math.sin(a) * 1.7, sd)); return [Math.cos(a) * r[0] * q, 0.03 * (1 - v * v) + 0.012 * noise3(a * 2, v * 4, sd) - 0.05 * clamp01(v - 0.75) * 4 * 0.6, Math.sin(a) * r[1] * q]; }, moss, { skin: k, nu: 14, nv: 4, from: [0, -0.3, 0], hatch: 0.8, shade: (u, v) => 1.05 + 0.4 * (noise3(u * 14, v * 6, sd) - 0.5) - 0.3 * v ** 4 }));
  pad([0.0, sh + 0.235, -0.17], [0.17, 0.12], [0.35, 0.2, 0.05], 'chest', 1); pad([-0.2, sh + 0.09, -0.2], [0.15, 0.12], [-0.1, 0, 0.35], 'chest', 2); pad([0.28, sh + 0.462, -0.11], [0.09, 0.08], [0, 0.1, -0.12], 'chest', 5);
  armFrame(s, () => pad([0.02, 0.175, 0], [0.17, 0.19], [0, 0, 0.3], ['armL', 'shL'], 3)); s.right(() => armFrame(s, () => pad([0.0, 0.18, -0.03], [0.14, 0.14], [0.1, 0, 0.18], ['armL', 'shL'], 4)));
  tatter(s, vine, (u, v) => { const a = lerp(PI - 0.9, PI + 0.9, u), q = P(a, lerp(sh + 0.12, H + 0.02, v), 0.15 - 0.04 * v); return q; }, { skin: ['chest', 'spine'], n: 6, nv: 5, from: [0, H + 0.3, 0], seed: 5, min: 0.3, tip: 0.5, over: -0.35 });
  void bump;
  return { key: 'colossus', geometry: s.finish(), rig, style: 'claw', height: 2.1, stance: { hip: [0, -0.05, 0], hipR: [0.04, 0, 0], spine: [0.1, 0, 0.02], chest: [0.12, 0, 0.02], head: [-0.12, 0, 0], R: [-0.36, -0.86, 0.2], dR: [0.1, -0.2, 1], L: [0.34, -0.84, 0.26], dL: [-0.1, -0.2, 1], fR: [-0.05, 0, -0.06], fL: [0.05, 0, 0.08] }, gait: { swing: 0.55, swingR: 0.45, sway: 2, bob: 1.8, stride: 0.9, lift: 0.9, lean: 0.5 }, opts: { wide: 0.05, toeOut: 0.22 }, tip: [0, -0.2, 0.1], dissolve: '#ffb347', bound: 2.8 };
}
