/** Koloss: wandelnde Tempelruine. Wurzeln halten Findlinge und Quader um ein Glutauge, das in einer geborstenen Steinrosette sitzt; über der linken Schulter ragt ein Bogenrest, die rechte Faust ist ein Säulenstumpf. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, cloth, foreFrame, glow, handFrame, leather, stone } from '../parts/body';
import { PI, VOID, block, boulder, bump, clamp01, lerp, limb, profile, rift, surface, tatter, type Surf } from './enemies_a_util';

/** Quader oder Findling: Lage, Halbmaße, Drehung, Farbe, Knochen */
type Stone = [V3, V3, V3, Paint, Skin, { seed: number; round?: boolean; bevel?: number; chip?: number }];

export function colossus(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.34, legL: 0.31, ankle: 0.13, foot: 0.16, hipW: 0.2, spine: 0.2, chest: 0.26, shW: 0.43, shH: 0.27, neckH: 0.25, neck: 0.06, armU: 0.38, armL: 0.4, head: 0.24 })), H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const s = new Sculpt(rig, detail);
  const grey = stone('#7b7a7e', '#57565e', { raw: true, noise: 0.4 }), pale = stone('#a8a08f', '#7d776d', { raw: true, noise: 0.35 }), dark = stone('#565560', '#403f4a', { raw: true, noise: 0.45 }), earth = stone('#4a4650', '#37343f', { raw: true, noise: 0.5 }), edge = stone('#b9b2a2', '#99927f', { raw: true, noise: 0.2 }), maskP = stone('#ddd2b6', '#bfb296', { raw: true, noise: 0.2 });
  const moss = cloth('#666c4c', '#4c523c', { raw: true, noise: 0.5, stipple: true }), beard = cloth('#5a5f47', '#74785a', { raw: true, noise: 0.4 }), root = leather('#635850', '#4a4340', { raw: true, noise: 0.35 }), ember = glow('#ff9f38', 0.74), hot = glow('#ffd58a', 0.86), fire = glow('#ff9a3c', 0.78);
  const put = (l: Stone[]) => { for (const [p, z, r, c, k, o] of l) s.at(p, r, 1, () => (o.round ? boulder(s, z, c, { skin: k, seed: o.seed, hatch: 0.5 + (o.seed % 3) * 0.5 }) : block(s, z, c, { skin: k, seed: o.seed, bevel: o.bevel ?? 0.24, jitter: 0.12, chip: o.chip ?? 0.25, edge: c === maskP ? maskP : edge, hatch: 0.5 + (o.seed % 3) * 0.45 }))); };

  // Rumpf: eine gewachsene Masse aus Erde und Gestein, in der die großen Steine stecken
  const P = profile([[H - 0.18, 0.15, 0.13, 0.14, 0], [H - 0.02, 0.27, 0.19, 0.2, 0], [H + 0.18, 0.26, 0.21, 0.21, 0], [H + 0.4, 0.38, 0.26, 0.3, -0.02], [sh, 0.43, 0.2, 0.32, -0.05], [sh + 0.13, 0.3, 0.13, 0.25, -0.07], [sh + 0.21, 0.12, 0.07, 0.12, -0.07]], 2.5), tr: Skin = ['hips', 'spine', 'chest'];
  const mass: Surf = (u, v) => { const a = u * 2 * PI + PI, y = lerp(H - 0.18, sh + 0.21, v); return P(a, y, 0.075 * (noise3(Math.sin(a) * 2.6 + 4, y * 6, Math.cos(a) * 2.6 + 4) - 0.5)); };
  surface(s, mass, earth, { skin: tr, nu: 18, nv: 12, from: [0, H + 0.3, 0], crease: 28, hatch: 0.9 });
  put([
    [[0.27, sh - 0.2, 0.17], [0.15, 0.14, 0.11], [0.1, 0.5, 0.15], grey, 'chest', { seed: 1, round: true }], [[-0.29, sh - 0.12, 0.17], [0.16, 0.17, 0.12], [-0.1, -0.5, -0.12], grey, 'chest', { seed: 2, round: true }],
    [[0.17, H + 0.19, 0.17], [0.13, 0.09, 0.08], [0.1, 0.4, 0.14], dark, 'spine', { seed: 3 }], [[-0.13, H + 0.17, 0.19], [0.15, 0.1, 0.08], [0.1, -0.3, -0.1], pale, 'spine', { seed: 4 }],
    [[0.27, H + 0.22, -0.03], [0.09, 0.13, 0.15], [0, 0, -0.2], grey, 'spine', { seed: 6, round: true }], [[-0.27, H + 0.24, -0.02], [0.09, 0.14, 0.15], [0, 0, 0.25], dark, 'spine', { seed: 7, round: true }],
    // Hüfte aus behauenen Quadern
    [[0.17, H - 0.05, 0.13], [0.12, 0.09, 0.09], [0, 0.4, 0.08], pale, 'hips', { seed: 8 }], [[-0.17, H - 0.06, 0.13], [0.12, 0.1, 0.09], [0, -0.45, -0.04], grey, 'hips', { seed: 9 }], [[0.02, H - 0.11, 0.18], [0.085, 0.15, 0.06], [0.05, 0.1, 0.09], grey, 'hips', { seed: 10 }], [[0.13, H - 0.03, -0.15], [0.16, 0.12, 0.1], [0, -0.3, 0.06], grey, 'hips', { seed: 11, round: true }], [[-0.16, H - 0.03, -0.14], [0.14, 0.11, 0.1], [0, 0.3, 0.08], dark, 'hips', { seed: 12 }],
    // Rücken: schwere, versetzte Schollen
    [[0.17, sh - 0.02, -0.28], [0.21, 0.19, 0.13], [0.3, -0.3, 0.14], grey, 'chest', { seed: 13, round: true }], [[-0.2, sh - 0.1, -0.27], [0.18, 0.21, 0.13], [0.2, 0.35, -0.2], dark, 'chest', { seed: 14, round: true }], [[0.03, H + 0.2, -0.21], [0.2, 0.12, 0.09], [-0.1, 0, 0.1], pale, 'spine', { seed: 15 }], [[-0.07, sh + 0.15, -0.19], [0.17, 0.1, 0.13], [0.35, 0.25, 0.14], grey, 'chest', { seed: 16, round: true }],
  ]);

  // Glutauge in der Rosette, schräg nach oben gerichtet
  const EYE: V3 = [0.02, sh - 0.14, 0.205]; s.at(EYE, [-0.5, 0, 0.06], 1, () => {
    s.ball([0, 0, -0.01], [0.2, 0.2, 0.07], VOID, { skin: 'chest', seg: 12, rows: 5, noOcc: true, line: false });
    const lobe: Surf = (u, v) => { const a = u * 2 * PI, e = v * PI * 0.5, q = 1 + 0.07 * (noise3(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5, v * 3) - 0.5); return [Math.cos(a) * Math.cos(e) * 0.158 * q, Math.sin(a) * Math.cos(e) * 0.158 * q, 0.03 + Math.sin(e) * 0.085 * q]; };
    surface(s, lobe, { ...ember, c2: '#ffe0a0' }, { skin: 'chest', nu: 14, nv: 6, from: [0, 0, 0], noOcc: true, crease: 16, line: false }); s.gem([0.01, 0.012, 0.085], 0.066, 0.06, hot, { skin: 'chest', rot: [PI / 2, 0, 0], seg: 7, waist: 0.2, noOcc: true });
    // erkaltete Kruste: Risse laufen vom Kern zum Rand
    for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5 + 0.5, at = (r: number, d: number): [number, number] => [(((a + d) / (2 * PI)) % 1) + (a + d < 0 ? 1 : 0), Math.acos(r) / (PI * 0.5)]; rift(s, lobe, [at(0.99, 0.1), at(0.82, -0.14), at(0.66, 0.1), at(0.46, 0)], 0.022, null, { skin: 'chest', from: [0, 0, 0], lift: 0.004 }); }
    for (let i = 0; i < 9; i++) { if (i === 7) continue; const a = (i / 9) * 2 * PI + 0.25, r = 0.205 + (i === 6 ? 0.03 : 0); s.at([Math.sin(a) * r, Math.cos(a) * r, 0.045 + (i % 2) * 0.012], [0.0, 0, -a + (i === 6 ? 0.3 : 0)], 1, () => block(s, [0.071, 0.045, 0.06], i % 3 === 1 ? pale : grey, { skin: 'chest', seed: 90 + i, bevel: 0.26, jitter: 0.09, chip: 0.3, edge })); }
  });
  const ro = { skin: tr, from: [0, H + 0.3, 0] as V3 }; // auf dem Rücken klafft die Masse bis zum Kern
  rift(s, (u, v) => P(PI + lerp(-1.2, 1.2, u), lerp(H, sh + 0.1, v), 0.06), [[0.52, 0.98], [0.46, 0.76], [0.55, 0.56], [0.47, 0.36], [0.53, 0.2]], 0.075, fire, ro);

  // Kopf: kleine, helle Steinmaske tief zwischen den Schultern, Brauenquader schief
  s.at([-0.02, hd[1] + 0.115, hd[2] + 0.05], [-0.42, 0.05, -0.06], 1.12, () => {
    block(s, [0.1, 0.115, 0.095], maskP, { skin: 'head', bevel: 0.4, seed: 31, jitter: 0.08, edge: maskP }); s.at([0.005, 0.062, 0.05], [0.3, 0, 0.07], 1, () => block(s, [0.118, 0.032, 0.075], maskP, { skin: 'head', bevel: 0.3, seed: 32, edge })); s.at([0, -0.09, 0.035], [-0.15, 0, 0], 1, () => block(s, [0.075, 0.042, 0.078], grey, { skin: 'head', bevel: 0.35, seed: 33, edge }));
    for (const x of [0.043, -0.043]) { s.at([x, 0.006, 0.09], [0, 0, x > 0 ? 0.25 : -0.25], 1, () => { s.ball([0, 0, 0], [0.037, 0.022, 0.02], VOID, { skin: 'head', seg: 7, rows: 3, noOcc: true, line: false }); s.ball([0, 0, 0.014], [0.02, 0.012, 0.012], ember, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); }); }
  });

  // Bogenrest über der linken Schulter: Kämpferquader, Keilsteine, der letzte hängt lose
  put([[[0.36, sh + 0.17, -0.17], [0.13, 0.075, 0.13], [0.05, 0.1, -0.12], pale, 'chest', { seed: 17, bevel: 0.16 }]]);
  for (let i = 0; i < 6; i++) { const a = 0.18 + i * 0.335, R = 0.37, w = i === 5 ? 0.05 : 0; put([[[0.02 + Math.cos(a) * R, sh + 0.23 + Math.sin(a) * R * 1.12, -0.18 - i * 0.008], [0.084 - i * 0.003, 0.074, 0.1], [w, i % 2 ? 0.05 : -0.04, a + w * 2], i % 2 ? grey : pale, 'chest', { seed: 18 + i, bevel: 0.18, chip: i > 4 ? 0.5 : 0.18 }]]); }

  // Arme: links Findlinge mit Steinfaust, rechts Quader und Säulenstumpf
  const U = rig.body.armU, F = rig.body.armL, core = (r0: number, r1: number) => armFrame(s, () => limb(s, [[0.05, r0, -0.08], [-U * 0.5, r0 * 0.9], [-U, r1], [-U - F * 0.5, r1], [-U - F, r1 * 0.9]], earth, { skin: ['shL', 'armL', 'foreL'], seg: 7, caps: true, cord: 0 }));
  core(0.13, 0.1); s.right(() => core(0.13, 0.1));
  armFrame(s, () => put([[[0.02, 0.02, -0.01], [0.21, 0.18, 0.22], [0, 0.3, 0.2], grey, ['armL', 'shL'], { seed: 41, round: true }], [[0.04, -0.24, 0.02], [0.12, 0.12, 0.13], [0, 0.6, -0.1], dark, 'armL', { seed: 42 }]]));
  foreFrame(s, () => put([[[0.03, -0.1, 0.0], [0.14, 0.13, 0.15], [0, 0.4, 0.1], grey, 'foreL', { seed: 44, round: true }], [[0.02, -0.3, 0.0], [0.13, 0.08, 0.14], [0, -0.2, -0.08], pale, 'foreL', { seed: 45 }]]));
  handFrame(s, () => { put([[[0.01, -0.06, 0.0], [0.14, 0.12, 0.18], [0, 0.1, 0.05], grey, 'handL', { seed: 46 }], [[-0.06, -0.1, 0.19], [0.06, 0.1, 0.06], [0.5, 0, -0.35], pale, 'handL', { seed: 47 }]]); for (let i = 0; i < 3; i++) put([[[0.03, -0.21, 0.115 - i * 0.115], [0.075, 0.07, 0.05], [0, 0, 0.15], i % 2 ? dark : grey, 'handL', { seed: 50 + i }], [[-0.075, -0.225, 0.115 - i * 0.115], [0.055, 0.06, 0.046], [0, 0, -0.35], i % 2 ? grey : pale, 'handL', { seed: 54 + i }]]); });
  s.right(() => {
    armFrame(s, () => put([[[0.0, 0.05, -0.01], [0.17, 0.14, 0.19], [0.1, -0.2, 0.2], pale, ['armL', 'shL'], { seed: 61, bevel: 0.24 }], [[0.05, -0.17, 0], [0.13, 0.1, 0.15], [0, 0.2, 0.08], grey, 'armL', { seed: 62 }], [[0.03, -0.34, 0], [0.12, 0.08, 0.13], [0, -0.3, -0.06], dark, 'armL', { seed: 63, round: true }]]));
    foreFrame(s, () => { // kannelierter Schaft mit Wulst, Kapitell und zerbrochener Deckplatte
      s.loft([[0.03, 0.1], [-0.02, 0.145], [-0.06, 0.15], [-0.07, 0.128], [-0.24, 0.134], [-0.4, 0.142]].map(([y, r], i) => ({ p: [0, y!, 0] as V3, r: r!, ...(i > 2 ? { f: (a: number) => 1 - 0.07 * Math.abs(Math.cos(a * 6)) } : {}) })), pale, { skin: ['foreL', 'handL'], seg: 24, caps: true, crease: 24, hatch: 0, shade: (a, v) => (v > 0.25 ? 0.86 + 0.34 * Math.abs(Math.sin(a * 6)) : 1.1) });
      s.loft([[-0.39, 0.14], [-0.41, 0.175], [-0.45, 0.185], [-0.49, 0.165]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), grey, { skin: 'handL', seg: 14, crease: 28, caps: true });
      put([[[0, -0.55, 0], [0.2, 0.085, 0.21], [0, 0.25, 0.04], pale, 'handL', { seed: 65, bevel: 0.18, chip: 0.4 }], [[0.01, -0.675, 0], [0.245, 0.055, 0.25], [0, 0.25, 0.04], grey, 'handL', { seed: 66, bevel: 0.26, chip: 0.45 }]]);
      rift(s, (u, v) => { const a = lerp(-2, 2, u); return [Math.cos(a) * 0.146, lerp(-0.08, -0.4, v), Math.sin(a) * 0.146]; }, [[0.55, 0], [0.48, 0.3], [0.58, 0.55], [0.5, 1]], 0.034, fire, { skin: 'foreL', from: [0, -0.2, 0], lift: 0.004 });
    });
  });

  // Beine: kurze Pfeiler auf breiten Sockeln
  s.both((sd) => {
    const l = rig.at('legL'), k = rig.at('shinL'), a = rig.at('footL'), o = sd > 0 ? 70 : 80; limb(s, [[l[1] + 0.05, 0.15, l[0]], [k[1], 0.115, l[0]], [a[1] - 0.03, 0.115, l[0]]], earth, { skin: ['legL', 'shinL'], seg: 7, flat: true, cord: 0 });
    put([[[l[0] + 0.02, l[1] - 0.13, 0.02], [0.155, 0.15, 0.165], [0, 0.2, 0.05], sd > 0 ? grey : dark, 'legL', { seed: o, round: true }], [[l[0] + 0.01, k[1] + 0.02, 0.07], [0.11, 0.08, 0.1], [0.15, 0, sd * 0.06], pale, ['legL', 'shinL'], { seed: o + 1, bevel: 0.3 }], [[l[0] + 0.01, k[1] - 0.17, -0.01], [0.15, 0.115, 0.15], [0, -0.15, sd * 0.05], sd > 0 ? dark : grey, 'shinL', { seed: o + 2 }], [[a[0] + 0.01, 0.08, 0.04], [0.18, 0.08, 0.2], [0, 0.12, 0], sd > 0 ? pale : grey, 'footL', { seed: o + 3, bevel: 0.3 }]]);
    for (const x of [-0.105, 0.015, 0.13]) put([[[a[0] + x, 0.05, 0.255], [0.055, 0.05, 0.065], [0, x, 0], grey, 'toeL', { seed: o + 5 + Math.round(x * 50), bevel: 0.34 }]]);
  });

  // Wurzeln schnüren den Leib und halten Schultern, Bogen und Rosette zusammen; Anfänge stecken im Stein
  const vein = (pts: V3[], r: number, k: Skin, sd: number) => { // knotig, mit einem dünneren Seitentrieb
    const n = pts.length * 2, q = pts.map((p, i): V3 => (i ? [p[0] + 0.03 * (noise3(i * 1.7, sd, 1) - 0.5), p[1] + 0.05 * (noise3(i * 1.3, sd, 5) - 0.5), p[2]] : p)); s.loft(Array.from({ length: n + 1 }, (_, i) => { const f = i / n, w = r * (1 - f ** 2.4 * 0.9) * (0.82 + 0.4 * noise3(f * 9, sd, 2)); return { p: curve(q, f), r: [w, w * 0.85] as [number, number] }; }), root, { skin: k, seg: 6, caps: 'end', crease: 55, hatch: 0, noOcc: true });
    const o = curve(q, 0.45), e = curve(q, 0.72); s.horn([o, [lerp(o[0], e[0], 0.5), Math.min(o[1], e[1]) - 0.02, lerp(o[2], e[2], 0.5) + Math.sign(e[2]) * 0.012], [e[0] * 1.02, e[1] - 0.17, e[2]]], r * 0.55, root, { skin: k, seg: 5, steps: 5, taper: 1.8, hatch: 0, noOcc: true });
  };
  const on = (a: number, y: number, g: number): V3 => P(a, y, g);
  vein([[0.3, sh + 0.1, -0.2], [0.4, sh + 0.12, -0.02], on(0.95, sh - 0.02, 0.09), [0.18, sh - 0.27, 0.33], on(-0.15, H + 0.24, 0.09), on(-0.9, H + 0.08, 0.1)], 0.05, tr, 1); vein([on(-2.4, sh - 0.02, -0.02), on(-1.6, sh + 0.03, 0.08), on(-0.9, sh - 0.03, 0.12), [-0.2, sh - 0.27, 0.32], on(0.1, H + 0.2, 0.09)], 0.042, tr, 2);
  vein([on(2.5, sh, -0.02), on(2.9, sh - 0.12, 0.17), on(3.5, H + 0.3, 0.15), on(4.0, H + 0.12, 0.13), on(4.8, H - 0.02, 0.1)], 0.056, tr, 3); vein([on(3.7, sh, 0.0), on(3.2, sh - 0.16, 0.2), on(2.6, H + 0.22, 0.13), on(1.9, H + 0.06, 0.12)], 0.044, tr, 4);
  armFrame(s, () => vein([[0.0, 0.06, -0.12], [0.12, 0.17, 0.02], [0.21, 0.0, 0.1], [0.15, -0.2, 0.15], [0.05, -0.38, 0.12]], 0.046, ['shL', 'armL'], 5)); s.right(() => armFrame(s, () => vein([[0.0, 0.05, 0.1], [0.11, 0.17, 0.08], [0.2, -0.03, 0.02], [0.17, -0.25, -0.1], [0.1, -0.42, -0.1]], 0.04, ['shL', 'armL'], 6)));

  // Moospolster auf allem, was nach oben zeigt, mit hängenden Bärten
  const pad = (p: V3, r: [number, number], rot: V3, k: Skin, sd: number) => s.at(p, rot, 1, () => surface(s, (u, v) => { const a = u * 2 * PI, q = v * (0.75 + 0.5 * noise3(Math.cos(a) * 1.7 + sd, Math.sin(a) * 1.7, sd)); return [Math.cos(a) * r[0] * q, 0.045 * (1 - v ** 2.5) + 0.02 * noise3(a * 2, v * 4, sd) - 0.12 * clamp01(v - 0.7), Math.sin(a) * r[1] * q]; }, moss, { skin: k, nu: 13, nv: 4 / Math.min(1, s.detail), from: [0, -0.3, 0], hatch: 0.8, crease: 50, shade: (u, v) => 1.05 + 0.4 * (noise3(u * 14, v * 6, sd) - 0.5) - 0.3 * bump(v, 1, 0.2) }));
  pad([-0.08, sh + 0.24, -0.2], [0.17, 0.13], [0.3, 0.2, 0.1], 'chest', 1); pad([0.17, sh + 0.15, -0.3], [0.16, 0.12], [-0.15, 0, -0.1], 'chest', 2); pad([0.23, sh + 0.61, -0.21], [0.12, 0.09], [0, 0.1, 0.75], 'chest', 5);
  armFrame(s, () => { pad([0.03, 0.185, -0.02], [0.19, 0.2], [0, 0, 0.25], ['armL', 'shL'], 3); tatter(s, beard, (u, v) => { const a = lerp(-1.3, 1.0, u); return [Math.cos(a) * (0.2 + 0.03 * v), 0.1 - v * 0.34, Math.sin(a) * 0.235]; }, { skin: ['armL', 'shL'], n: 5, nv: 3, from: [0, 0, 0], seed: 5, min: 0.35, tip: 0.6, over: -0.2 }); });
  tatter(s, beard, (u, v) => P(lerp(PI - 0.9, PI + 0.95, u), lerp(sh + 0.1, H, v), 0.2 - 0.07 * v), { skin: ['chest', 'spine'], n: 5, nv: 4, from: [0, H + 0.3, 0], seed: 5, min: 0.35, tip: 0.6, over: -0.3 });

  return {
    key: 'colossus', geometry: s.finish(), rig, style: 'claw', height: 2.1,
    stance: { hip: [0, -0.05, -0.02], hipR: [0, 0.04, 0.02], spine: [0.02, 0.03, 0.03], chest: [0.0, 0, 0.04], head: [0.02, 0.03, -0.06], R: [-0.4, -0.86, 0.2], dR: [0.1, -0.2, 1], L: [0.36, -0.84, 0.24], dL: [-0.1, -0.2, 1], fR: [-0.05, 0, -0.06], fL: [0.05, 0, 0.1] },
    gait: { swing: 0.55, swingR: 0.45, sway: 2, bob: 1.8, stride: 0.9, lift: 0.9, lean: 0.5 }, opts: { wide: 0.05, toeOut: 0.22 }, tip: [0, -0.2, 0.1], dissolve: '#ffb347', bound: 2.8,
  };
}
