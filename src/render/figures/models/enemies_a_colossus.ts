/** Koloss: wandelnde Tempelruine. Wurzeln halten Findlinge und Quader um eine aufgerissene Glutspalte in der Brust; über der linken Schulter ragt ein Bogenrest, die rechte Faust ist ein Säulenstumpf. */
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
  const grey = stone('#77767b', '#514f59', { raw: true, noise: 0.4 }), pale = stone('#a39a88', '#736c63', { raw: true, noise: 0.35 }), dark = stone('#565560', '#403f4a', { raw: true, noise: 0.45 }), earth = stone('#4a4650', '#37343f', { raw: true, noise: 0.5 }), edge = stone('#b9b2a2', '#99927f', { raw: true, noise: 0.2 }), maskP = stone('#f3ead0', '#dccfae', { raw: true, noise: 0.15 });
  const moss = cloth('#666c4c', '#4c523c', { raw: true, noise: 0.5, stipple: true }), beard = cloth('#5a5f47', '#74785a', { raw: true, noise: 0.4 }), root = leather('#635850', '#4a4340', { raw: true, noise: 0.35 }), ember = glow('#ff9f38', 0.74), hot = glow('#ffd58a', 0.86), fire = glow('#ff9a3c', 0.78);
  const put = (l: Stone[]) => { for (const [p, z, r, c, k, o] of l) s.at(p, r, 1, () => (o.round ? boulder(s, z, c, { skin: k, seed: o.seed, rough: 0.42, hatch: 0.5 + (o.seed % 3) * 0.5, ...(Math.max(...z) < 0.13 ? { nu: 6, nv: 4 } : { nu: 8, nv: 5 }) }) : block(s, z, c, { skin: k, seed: o.seed, bevel: o.bevel ?? 0.3, jitter: 0.24, chip: o.chip ?? 0.4, keep: 0.6, edge, hatch: 0.5 + (o.seed % 3) * 0.45 }))); };

  // Rumpf: eine gewachsene Masse aus Erde und Gestein, in der die großen Steine stecken
  const P = profile([[H - 0.18, 0.15, 0.13, 0.14, 0], [H - 0.02, 0.27, 0.19, 0.2, 0], [H + 0.18, 0.26, 0.21, 0.21, 0], [H + 0.4, 0.38, 0.26, 0.3, -0.02], [sh, 0.43, 0.2, 0.32, -0.05], [sh + 0.13, 0.3, 0.13, 0.25, -0.07], [sh + 0.21, 0.12, 0.07, 0.12, -0.07]], 2.5), tr: Skin = ['hips', 'spine', 'chest'];
  const mass: Surf = (u, v) => { const a = u * 2 * PI + PI, y = lerp(H - 0.18, sh + 0.21, v); return P(a, y, 0.075 * (noise3(Math.sin(a) * 2.6 + 4, y * 6, Math.cos(a) * 2.6 + 4) - 0.5)); };
  surface(s, mass, earth, { skin: tr, nu: 18, nv: 12, from: [0, H + 0.3, 0], crease: 28, hatch: 0.9 });
  // Größen stark gestaffelt: eine riesige, gespaltene Rückenscholle, ein schwerer Brustblock, dazwischen Füllsteine
  put([
    [[-0.29, sh - 0.12, 0.15], [0.21, 0.21, 0.14], [-0.1, -0.5, -0.2], dark, 'chest', { seed: 2, round: true }], [[0.29, sh - 0.18, 0.16], [0.13, 0.12, 0.1], [0.1, 0.5, 0.2], grey, 'chest', { seed: 1, round: true }],
    [[-0.11, H + 0.17, 0.18], [0.18, 0.12, 0.09], [0.1, -0.3, -0.14], pale, 'spine', { seed: 4, chip: 0.55 }], [[0.17, H + 0.21, 0.18], [0.095, 0.065, 0.07], [0.1, 0.5, 0.3], dark, 'spine', { seed: 3 }], [[0.13, H + 0.09, 0.2], [0.06, 0.045, 0.05], [0.2, 0.3, -0.2], grey, 'spine', { seed: 5, round: true }],
    [[0.27, H + 0.22, -0.03], [0.09, 0.15, 0.15], [0, 0, -0.2], grey, 'spine', { seed: 6, round: true }], [[-0.28, H + 0.2, -0.03], [0.08, 0.1, 0.12], [0, 0, 0.25], dark, 'spine', { seed: 7, round: true }],
    // Hüfte: ein breiter Bruchblock, ein schmaler Schlussstein, Splitter
    [[-0.17, H - 0.06, 0.12], [0.16, 0.12, 0.11], [0, -0.45, -0.1], grey, 'hips', { seed: 9, chip: 0.6 }], [[0.05, H - 0.13, 0.17], [0.075, 0.17, 0.065], [0.05, 0.1, 0.13], pale, 'hips', { seed: 10 }], [[0.21, H - 0.03, 0.11], [0.095, 0.07, 0.08], [0, 0.4, 0.2], dark, 'hips', { seed: 8, round: true }], [[-0.02, H - 0.05, -0.15], [0.25, 0.13, 0.12], [0, 0.1, 0.08], dark, 'hips', { seed: 11, round: true }],
    [[0.27, sh - 0.05, -0.27], [0.18, 0.27, 0.16], [0.28, -0.3, 0.16], grey, 'chest', { seed: 13, round: true }], [[-0.05, sh - 0.08, -0.28], [0.15, 0.22, 0.14], [0.28, 0.1, 0.12], grey, 'chest', { seed: 17, round: true }], [[-0.27, sh - 0.14, -0.25], [0.13, 0.17, 0.11], [0.2, 0.35, -0.3], dark, 'chest', { seed: 14, round: true }], [[0.02, H + 0.15, -0.21], [0.14, 0.075, 0.08], [-0.1, 0, 0.22], pale, 'spine', { seed: 15 }], [[-0.13, sh + 0.13, -0.19], [0.15, 0.1, 0.12], [0.35, 0.25, 0.2], dark, 'chest', { seed: 16, round: true }],
  ]);

  // Herz: die Brust ist aufgerissen, zwischen verkeilten Steinen klafft eine gezackte Glutspalte, schräg nach oben gerichtet
  s.at([0.03, sh - 0.17, 0.27], [-0.72, 0, 0.1], 1.12, () => {
    const rough = (a: number) => 0.62 + 0.4 * noise3(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5, 3) + 0.3 * Math.abs(((a * 1.114 + 0.3) % 1) * 2 - 1) + 0.16 * Math.abs(((a * 0.477 + 0.6) % 1) * 2 - 1), cleft = (k: number, z: number, deep: number): Surf => (u, v) => { const a = u * 2 * PI, q = (1 - v) * k * rough(a); const y = Math.cos(a) * 0.23 * q; return [Math.sin(a) * 0.1 * q + 0.04 * Math.sin(y * 24), y, z - deep * v]; };
    surface(s, cleft(1.35, 0.03, 0), VOID, { skin: 'chest', nu: 21, nv: 2, from: [0, 0, -1], noOcc: true, line: false });
    surface(s, cleft(1.0, 0.045, -0.03), { ...ember, c2: '#ffcf7a' }, { skin: 'chest', nu: 21, nv: 2, from: [0, 0, -1], noOcc: true, crease: 10, line: false }); surface(s, cleft(0.52, 0.066, -0.04), hot, { skin: 'chest', nu: 14, nv: 2, from: [0, 0, -1], noOcc: true, crease: 10, line: false });
    // Keilsteine ragen verschieden weit in die Spalte, einer liegt quer davor
    for (const [a, r, w, l, d, z, c] of [[0.35, 0.235, 0.075, 0.06, 0.07, 0.05, pale], [1.15, 0.185, 0.05, 0.085, 0.06, 0.06, grey], [1.95, 0.17, 0.07, 0.07, 0.075, 0.05, dark], [2.75, 0.235, 0.055, 0.06, 0.06, 0.055, grey], [3.6, 0.225, 0.09, 0.055, 0.07, 0.05, pale], [4.35, 0.18, 0.045, 0.1, 0.06, 0.07, dark], [5.1, 0.175, 0.07, 0.06, 0.07, 0.05, grey], [5.85, 0.225, 0.05, 0.075, 0.06, 0.06, dark]] as const) s.at([Math.sin(a) * r, Math.cos(a) * r, z], [0.12, 0, -a + 0.35 * Math.sin(a * 7)], 1, () => block(s, [w, l, d], c, { skin: 'chest', seed: 90 + a, bevel: 0.34, jitter: 0.26, chip: 0.45, keep: 0.55, edge }));
    s.at([-0.02, -0.03, 0.085], [0.2, 0.2, 0.85], 1, () => block(s, [0.115, 0.024, 0.03], dark, { skin: 'chest', seed: 101, bevel: 0.35, jitter: 0.3, chip: 0.5, edge }));
  });
  const ro = { skin: tr, from: [0, H + 0.3, 0] as V3 }; // auf dem Rücken klafft die Masse bis zum Kern
  rift(s, (u, v) => P(PI + lerp(-1.2, 1.2, u), lerp(H, sh + 0.1, v), 0.1), [[0.4, 1.0], [0.36, 0.84], [0.42, 0.66], [0.36, 0.48], [0.46, 0.34], [0.44, 0.2]], 0.1, fire, ro);

  // Kopf: kleine, helle Steinmaske tief zwischen den Schultern, Brauenquader schief
  s.at([-0.02, hd[1] + 0.13, hd[2] + 0.015], [-0.42, 0.05, -0.06], 1.18, () => {
    block(s, [0.1, 0.115, 0.095], maskP, { skin: 'head', bevel: 0.4, seed: 31, jitter: 0.08, edge: maskP }); s.at([0.005, 0.062, 0.05], [0.3, 0, 0.07], 1, () => block(s, [0.118, 0.032, 0.075], maskP, { skin: 'head', bevel: 0.3, seed: 32, edge: maskP })); s.at([0, -0.09, 0.035], [-0.15, 0, 0], 1, () => block(s, [0.075, 0.042, 0.078], grey, { skin: 'head', bevel: 0.35, seed: 33, edge }));
    for (const x of [0.043, -0.043]) { s.at([x, 0.006, 0.09], [0, 0, x > 0 ? 0.25 : -0.25], 1, () => { s.ball([0, 0, 0], [0.037, 0.022, 0.02], VOID, { skin: 'head', seg: 7, rows: 3, noOcc: true, line: false }); s.ball([0, 0, 0.014], [0.02, 0.012, 0.012], ember, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); }); }
  });

  // Bogenrest über der linken Schulter: Kämpferquader, Keilsteine, der letzte hängt lose
  put([[[0.36, sh + 0.17, -0.17], [0.13, 0.075, 0.13], [0.05, 0.1, -0.12], pale, 'chest', { seed: 17, bevel: 0.16 }]]);
  for (let i = 0; i < 6; i++) { const a = 0.18 + i * 0.335, R = 0.37, w = i === 5 ? 0.05 : 0; put([[[0.02 + Math.cos(a) * R, sh + 0.23 + Math.sin(a) * R * 1.12, -0.18 - i * 0.008], [[0.115, 0.085, 0.11, 0.09, 0.1, 0.055][i]!, [0.095, 0.08, 0.095, 0.08, 0.085, 0.05][i]!, [0.12, 0.09, 0.105, 0.085, 0.1, 0.06][i]!], [w, i % 2 ? 0.12 : -0.08, a + w * 2 + 0.1 * Math.sin(i * 2.3)], i % 2 ? grey : pale, 'chest', { seed: 18 + i, bevel: 0.24, chip: 0.4 }]]); }

  // Arme: links Findlinge mit Steinfaust, rechts Quader und Säulenstumpf
  const U = rig.body.armU, F = rig.body.armL, core = (r0: number, r1: number) => armFrame(s, () => limb(s, [[0.05, r0, -0.08], [-U * 0.5, r0 * 0.9], [-U, r1], [-U - F * 0.5, r1], [-U - F, r1 * 0.9]], earth, { skin: ['shL', 'armL', 'foreL'], seg: 7, caps: true, cord: 0 }));
  core(0.13, 0.1); s.right(() => core(0.13, 0.1));
  armFrame(s, () => put([[[0.03, 0.0, -0.01], [0.25, 0.21, 0.25], [0, 0.3, 0.2], dark, ['armL', 'shL'], { seed: 41, round: true }], [[0.04, -0.26, 0.02], [0.1, 0.085, 0.11], [0, 0.6, -0.2], grey, 'armL', { seed: 42 }]]));
  foreFrame(s, () => put([[[0.03, -0.12, 0.0], [0.165, 0.2, 0.17], [0, 0.4, 0.1], grey, 'foreL', { seed: 44, round: true }], [[0.03, -0.32, 0.02], [0.1, 0.05, 0.11], [0, -0.2, -0.2], pale, 'foreL', { seed: 45 }]]));
  // Faust: ein Findling mit drei ungleichen Bruchsteinen als Knöcheln
  handFrame(s, () => put([[[0.01, -0.08, 0.0], [0.17, 0.15, 0.2], [0.2, 0.1, 0.1], grey, 'handL', { seed: 46, round: true }], [[0.0, -0.21, 0.11], [0.1, 0.1, 0.075], [0.3, 0.3, -0.25], pale, 'handL', { seed: 50, chip: 0.6 }], [[0.0, -0.22, -0.03], [0.085, 0.075, 0.055], [0, -0.2, -0.1], dark, 'handL', { seed: 51, round: true }], [[-0.02, -0.19, -0.14], [0.07, 0.06, 0.05], [-0.4, 0, -0.35], grey, 'handL', { seed: 52 }], [[-0.1, -0.13, 0.17], [0.05, 0.095, 0.05], [0.6, 0, -0.5], dark, 'handL', { seed: 47, round: true }]]));
  s.right(() => {
    armFrame(s, () => put([[[0.02, 0.05, -0.01], [0.2, 0.15, 0.21], [0.12, -0.25, 0.24], grey, ['armL', 'shL'], { seed: 61, bevel: 0.32, chip: 0.6 }], [[0.06, -0.17, 0.01], [0.11, 0.07, 0.12], [0, 0.3, 0.2], pale, 'armL', { seed: 62 }], [[0.03, -0.33, 0], [0.12, 0.1, 0.13], [0, -0.3, -0.06], dark, 'armL', { seed: 63, round: true }]]));
    foreFrame(s, () => { // kannelierter Schaft mit Wulst, Kapitell und zerbrochener Deckplatte
      s.loft([[0.03, 0.1], [-0.02, 0.145], [-0.06, 0.15], [-0.07, 0.128], [-0.24, 0.134], [-0.4, 0.142]].map(([y, r], i) => ({ p: [0, y!, 0] as V3, r: r!, ...(i > 2 ? { f: (a: number) => 1 - 0.07 * Math.abs(Math.cos(a * 6)) } : {}) })), pale, { skin: ['foreL', 'handL'], seg: 24, caps: true, crease: 24, hatch: 0, shade: (a, v) => (v > 0.25 ? 0.86 + 0.34 * Math.abs(Math.sin(a * 6)) : 1.1) });
      s.loft([[-0.39, 0.14], [-0.41, 0.175], [-0.45, 0.185], [-0.49, 0.165]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), grey, { skin: 'handL', seg: 14, crease: 28, caps: true });
      put([[[0, -0.55, 0], [0.19, 0.095, 0.2], [0.05, 0.25, 0.09], pale, 'handL', { seed: 65, bevel: 0.3, chip: 0.55 }], [[0.05, -0.66, 0.05], [0.24, 0.06, 0.2], [0.1, 0.55, -0.1], grey, 'handL', { seed: 68, bevel: 0.36, chip: 0.6 }], [[-0.13, -0.65, -0.13], [0.1, 0.07, 0.09], [0.3, 0.2, 0.3], dark, 'handL', { seed: 67, round: true }]]);
      rift(s, (u, v) => { const a = lerp(-2, 2, u); return [Math.cos(a) * 0.146, lerp(-0.08, -0.4, v), Math.sin(a) * 0.146]; }, [[0.55, 0], [0.48, 0.3], [0.58, 0.55], [0.5, 1]], 0.034, fire, { skin: 'foreL', from: [0, -0.2, 0], lift: 0.004 });
    });
  });

  // Beine: kurze Pfeiler auf breiten Sockeln
  s.both((sd) => {
    const l = rig.at('legL'), k = rig.at('shinL'), a = rig.at('footL'), o = sd > 0 ? 70 : 80; limb(s, [[l[1] + 0.05, 0.15, l[0]], [k[1], 0.115, l[0]], [a[1] - 0.03, 0.115, l[0]]], earth, { skin: ['legL', 'shinL'], seg: 7, flat: true, cord: 0 });
    if (sd > 0) put([[[l[0] + 0.02, l[1] - 0.11, 0.02], [0.17, 0.16, 0.18], [0, 0.2, 0.05], grey, 'legL', { seed: o, round: true }], [[l[0] + 0.03, k[1] + 0.03, 0.1], [0.085, 0.06, 0.08], [0.15, 0.3, 0.2], pale, ['legL', 'shinL'], { seed: o + 1 }], [[l[0] + 0.02, k[1] - 0.17, -0.01], [0.17, 0.18, 0.17], [0, -0.35, 0.1], dark, 'shinL', { seed: o + 2, round: true }], [[a[0] + 0.02, 0.075, 0.05], [0.19, 0.075, 0.21], [0, 0.2, 0.03], grey, 'footL', { seed: o + 3, chip: 0.55 }]]);
    else put([[[l[0] + 0.02, l[1] - 0.14, 0.02], [0.14, 0.13, 0.15], [0, 0.2, 0.05], dark, 'legL', { seed: o, round: true }], [[l[0] + 0.01, k[1] - 0.12, 0.01], [0.16, 0.21, 0.165], [0.05, -0.2, -0.12], grey, 'shinL', { seed: o + 6, chip: 0.35 }], [[l[0] - 0.06, k[1] + 0.09, 0.12], [0.075, 0.07, 0.06], [0.2, 0.3, 0.4], pale, 'legL', { seed: o + 9 }], [[a[0] + 0.0, 0.09, 0.03], [0.2, 0.1, 0.22], [0, 0.12, 0], pale, 'footL', { seed: o + 3, round: true }]]);
    for (const [x, z, w] of sd > 0 ? [[-0.1, 0.26, 0.075], [0.09, 0.25, 0.055]] : [[-0.09, 0.24, 0.055], [0.05, 0.26, 0.08]]) put([[[a[0] + x!, w! * 0.8, z!], [w!, w! * 0.8, w! * 1.1], [0, x! * 2, 0.1], x! > 0 ? dark : grey, 'toeL', { seed: o + 5 + Math.round(x! * 50), round: x! > 0 }]]);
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
