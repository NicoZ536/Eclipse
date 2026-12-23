/** Verlorener: gebückte Lumpengestalt mit heller Totenmaske ohne Mund; aus dem Buckel bricht ein toter Ast durch den Umhang, längs des Rückgrats und zwischen den Rippen glimmt Finsternis. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, bone, cloth, foreFrame, glow, leather, leg, metal, neck, skin } from '../parts/body';
import { chainSkin, skirtChains } from '../parts/gear';
import { PI, VOID, about, bump, clamp01, clawHand, lerp, limb, profile, rift, ropeRing, surface, tatter, type Surf } from './enemies_a_util';

export function lost(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.4, legL: 0.4, ankle: 0.08, shW: 0.175, hipW: 0.09, neckH: 0.2, neck: 0.12, shH: 0.19, armU: 0.33, armL: 0.35, head: 0.25 }));
  const H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head;
  // Rock und Rückenbahn hängen an der Hüfte: so fällt der Stoff trotz des Buckels senkrecht
  const rock = { y0: H + 0.04, y1: 0.3, r0: [0.135, 0.12] as [number, number], r1: [0.215, 0.225] as [number, number], n: 6, segs: 2, name: 'rock' };
  const chains = skirtChains(rig, rock);
  const s = new Sculpt(rig, detail);
  const hide = skin('#b3a8bd', '#857a96', { raw: true, noise: 0.25 }), claws = skin('#a99fb0', '#efe4c8', { raw: true });
  const rag = cloth('#9a8fb0', '#5f5380', { raw: true, noise: 0.35 }), rag2 = cloth('#b09a78', '#6f5d50', { raw: true, noise: 0.35 }), hoodP = cloth('#5d5178', '#453b60', { raw: true, noise: 0.25 });
  const mask = bone('#fbf2da', '#e8dcbc', { raw: true, noise: 0.08 }), rope = leather('#8f7a58', '#6a583f', { raw: true }), wood = leather('#9c7f58', '#cdb68a', { raw: true, noise: 0.3 });
  const rot = glow('#a35cff', 0.85), eye = glow('#d3b4ff', 1);

  // Rumpf: magerer Brustkorb, Rippen als Verschattung
  const Y = (t: number) => H + (sh - H) * t;
  const P = profile([[Y(-0.2), 0.085, 0.07, 0.075, 0], [Y(-0.02), 0.12, 0.085, 0.1, 0], [Y(0.2), 0.094, 0.062, 0.08, -0.004], [Y(0.42), 0.118, 0.092, 0.095, 0], [Y(0.7), 0.14, 0.108, 0.112, -0.004], [Y(0.95), 0.13, 0.075, 0.1, -0.014], [Y(1.12), 0.07, 0.055, 0.065, -0.012]]);
  const rib = (a: number, t: number) => bump(t, 0.6, 0.26) * Math.cos((t + 0.05 * Math.cos(a)) * 11.5 * PI);
  const trunk: Surf = (u, v) => { const a = u * 2 * PI + PI, t = lerp(-0.2, 1.12, v); return P(a, Y(t), 0.006 * rib(a, t)); };
  surface(s, trunk, hide, { skin: ['hips', 'spine', 'chest'], nu: 12, nv: 9, from: [0, Y(0.5), 0], hatch: 1.3, crease: 75, shade: (u, v) => 0.85 + 0.4 * rib(u * 2 * PI + PI, lerp(-0.2, 1.12, v)) });
  const front: Surf = (u, v) => P(lerp(-1.3, 1.3, u), Y(lerp(0.1, 1.0, v)), 0.006), ro = { skin: ['spine', 'chest'], from: [0, Y(0.5), 0] as V3 };
  rift(s, front, [[0.44, 0.0], [0.52, 0.22], [0.45, 0.42], [0.56, 0.6], [0.5, 0.86]], 0.034, rot, ro);
  rift(s, front, [[0.46, 0.42], [0.3, 0.52], [0.2, 0.46]], 0.022, rot, ro); rift(s, front, [[0.56, 0.6], [0.7, 0.52], [0.8, 0.6]], 0.02, rot, ro);

  // Arme: rechts eine übergroße, hängende Kralle, links mit Lappen umwickelt
  s.both((sd) => {
    const U = rig.body.armU, F = rig.body.armL, k = sd > 0 ? 1 : 1.22;
    armFrame(s, () => limb(s, [[0.02, 0.052, -0.03], [-0.05, 0.058], [-U * 0.45, 0.046 * k], [-U * 0.92, 0.038 * k], [-U * 1.03, 0.05 * k, 0.004, -0.006], [-U - F * 0.25, 0.05 * k], [-U - F * 0.65, 0.042 * k], [-U - F, 0.034 * k]], hide, { skin: ['shL', 'armL', 'foreL'], cord: 0.45, seg: 7 }));
    clawHand(s, claws, { len: sd > 0 ? 0.18 : 0.29, r: sd > 0 ? 0.018 : 0.021, n: sd > 0 ? 4 : 3, k: sd > 0 ? 1.15 : 1.65, seg: 4 });
    leg(s, sd > 0 ? rag2 : rag, { r: 0.82, baggy: 0.16, to: 0.86 });
    const a = rig.at('footL'), f = rig.body.foot; // Fuß in Lappen gewickelt, Zehen schauen heraus
    s.loft([{ p: [a[0], a[1] + 0.12, -0.004], r: 0.044 }, { p: [a[0], a[1] + 0.02, -0.004], r: [0.038, 0.044] }, { p: [a[0], 0.05, 0.02], r: [0.042, 0.055] }, { p: [a[0], 0.036, f * 0.62], r: [0.046, 0.034] }, { p: [a[0], 0.024, f * 0.98], r: [0.042, 0.02] }], rag2, { skin: ['shinL', 'footL', 'toeL'], seg: 7, caps: 'end', hatch: 1.2 });
    for (const x of [-0.026, 0.004, 0.032]) s.horn([[a[0] + x, 0.022, f * 0.92], [a[0] + x * 1.2, 0.026, f * 1.15], [a[0] + x * 1.3, 0.005, f * 1.34]], 0.016, claws, { skin: 'toeL', seg: 4, steps: 2 });
  });
  s.right(() => foreFrame(s, () => rift(s, (u, v) => { const a = lerp(-1.6, 1.6, u), r = lerp(0.049, 0.031, v); return [Math.cos(a) * r, -0.35 * v, Math.sin(a) * r]; }, [[0.55, 0.05], [0.42, 0.35], [0.56, 0.62], [0.5, 0.96]], 0.02, rot, { skin: 'foreL', from: [0, -0.16, 0], lift: 0.004 })));
  foreFrame(s, () => { for (let i = 0; i < 3; i++) { const y = -0.07 - i * 0.075; s.loft([{ p: [0, y + 0.045, 0], r: 0.036 }, { p: [0, y + 0.028, 0.002], r: 0.05 - i * 0.004 }, { p: [0, y - 0.034, 0.004], r: 0.046 - i * 0.004 }], rag2, { skin: 'foreL', seg: 7, crease: 40, hatch: 1.1 + (i % 2) * 0.5 }); } });

  // Totenmaske: mundloses, unten schmales Oval, schräg vor den Schädel gebunden, damit die Kamera hineinsieht
  neck(s, hide, 0.8);
  const mc: V3 = [0, c[1] + h * 0.5, c[2] + 0.015];
  const face: Surf = (u, v) => { // v: Stirn → Kinn
    const w = v < 0.42 ? 0.128 * Math.sqrt(Math.max(0.06, 1 - ((0.42 - v) / 0.42) ** 2.6)) : lerp(0.128, 0.044, ((v - 0.42) / 0.58) ** 1.35), a = ((u * 2 - 1) * w) / 0.125, y = lerp(0.185, -0.215, v);
    return [Math.sin(a) * 0.125, mc[1] + y, mc[2] - 0.03 + Math.cos(a) * 0.125 - 0.3 * Math.max(0, y) - 1.1 * Math.max(0, y - 0.1) + 0.05 * Math.max(0, -y)];
  };
  const eyeAt = (u: number) => Math.abs(Math.abs(u - 0.5) - 0.235);
  about(s, [mc[0], mc[1] - 0.05, mc[2] - 0.08], 1.36, () => {
  s.plate(face, mask, { skin: 'head', nu: 9, nv: 7, trim: 0.055, from: [0, mc[1], mc[2] - 0.2], thick: 0.02, raise: 0.003, hatch: 0.08, crease: 55, ridge: (u, v) => 0.024 * bump(v, 0.31, 0.055) * Math.min(1, Math.abs(u - 0.5) * 5) - 0.02 * bump(eyeAt(u), 0, 0.13) * bump(v, 0.45, 0.09) + 0.03 * bump(u, 0.5, 0.07) * bump(v, 0.55, 0.16) + 0.012 * bump(eyeAt(u), 0, 0.12) * bump(v, 0.66, 0.07) });
  s.both((sd) => { // hängende, leere Augenhöhlen mit kleinem Glimmen, darunter eine Tränenrille
    const k = sd > 0 ? 1.12 : 0.94, q = face(0.74, 0.445); s.at([q[0], q[1], q[2] + 0.012], [-0.06, 0.5, -0.62], 1, () => { s.ball([0, 0, 0], [0.054 * k, 0.036 * k, 0.02], VOID, { skin: 'head', seg: 8, rows: 4, noOcc: true, line: false }); s.ball([-0.002, 0, 0.012], [0.021 * k, 0.017 * k, 0.012], eye, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); });
    rift(s, face, [[0.75, 0.53], [0.74, 0.66], [0.7, 0.8]], 0.011, null, { skin: 'head', from: [0, mc[1], mc[2] - 0.2], lift: 0.034 });
  });
  rift(s, face, [[0.34, 0.03], [0.4, 0.12], [0.33, 0.2], [0.42, 0.29], [0.38, 0.38]], 0.018, rot, { skin: 'head', from: [0, mc[1], mc[2] - 0.2], lift: 0.042 });
  });

  // Kapuze: umrahmt die Maske, Zipfel hängt nach rechts hinten
  about(s, [mc[0], mc[1] - 0.05, mc[2] - 0.08], 1.26, () => s.cloth((u, v) => { const g = (u - 0.5) * 4.9, k = Math.sqrt(Math.max(0.015, 1 - v ** 2.6)) * (1 + 0.1 * Math.sin(Math.min(1, v * 2) * PI)), up = Math.cos(g), drop = Math.max(0, -up); return [Math.sin(g) * (0.15 - 0.02 * drop) * k * (1 + 0.05 * Math.sin(u * 19)) - 0.06 * v * v, mc[1] - 0.02 + up * (up > 0 ? 0.2 : 0.22) * k - 0.04 * v * v, mc[2] + 0.035 - 0.09 * Math.max(0, up) * (1 - v) + 0.05 * drop * (1 - v) - 0.27 * v]; }, hoodP, { skin: ['head', 'neck'], nu: 13, nv: 5, from: [0, mc[1], mc[2] - 0.12], thick: 0.018, hatch: 0.1, shade: (u, v) => 1 + 0.3 * Math.sin(u * 22 + v * 2) * v }));

  // Schulterlumpen: eine schwere Decke, rechts zum Buckel aufgewölbt
  const hump = (a: number, v: number) => (0.12 * bump(Math.sin(a) + 0.35, 0, 0.75) * Math.max(0, -Math.cos(a)) + 0.02) * Math.sin(clamp01(v * 1.25) * PI);
  const shawl: Surf = (u, v) => { const a = lerp(0.32, 2 * PI - 0.5, u), r = 0.36 + 0.64 * v ** 0.62, q = hump(a, v), fold = 1 + 0.035 * Math.sin(a * 9 + 1) * v; return [Math.sin(a) * 0.262 * r * fold - q * 0.45, sh + 0.115 + q * 1.1 - (0.33 + 0.09 * Math.max(0, -Math.cos(a))) * v ** 1.5, Math.cos(a) * (0.2 * r * fold + q) - 0.03]; };
  const shSkin = (x: number, _y: number, _z: number, _u: number, v: number): (string | number)[] => { const w = 0.62 * clamp01((Math.abs(x) - 0.1) / 0.13) * v; return ['chest', 1 - w, x > 0 ? 'armL' : 'armR', w]; };
  s.cloth(shawl, rag, { skin: shSkin, nu: 16, nv: 4, from: [0, sh - 0.15, -0.02], wear: 0.4, thick: 0.014, crease: 65, hatch: 0.08, shade: (u, v) => 0.95 + 0.28 * Math.sin(lerp(0.32, 2 * PI - 0.5, u) * 9 + 1) * v });
  tatter(s, rag2, (u, v) => shawl(lerp(0.52, 1, u), v * 0.78), { skin: shSkin, n: 3, nv: 3, from: [0, sh - 0.15, 0], seed: 11, min: 0.75, lift: 0.07, tip: 0.35, shade: 1.05 });
  // Astbuckel: ein gegabelter, geborstener Ast stößt rechts durch den Umhang, dünnere Wurzeln krallen sich über die Schulter
  const bough = (pts: V3[], r: number, steps: number, tip = 0, seg = 5) => s.horn(pts, r, wood, { skin: 'chest', seg, steps, taper: 1.3, tip, ribs: 0.1, hatch: 0, crease: 35, noOcc: true });
  bough([[0.02, sh - 0.12, -0.08], [-0.06, sh + 0.08, -0.21], [-0.15, sh + 0.2, -0.3], [-0.16, sh + 0.34, -0.36], [-0.24, sh + 0.45, -0.4]], 0.075, 6, 0.42);
  bough([[-0.15, sh + 0.19, -0.29], [-0.27, sh + 0.23, -0.33], [-0.35, sh + 0.35, -0.42], [-0.36, sh + 0.43, -0.5]], 0.046, 4); bough([[-0.2, sh + 0.39, -0.37], [-0.21, sh + 0.47, -0.38], [-0.2, sh + 0.55, -0.42]], 0.03, 2, 0, 4); bough([[-0.16, sh + 0.32, -0.35], [-0.09, sh + 0.4, -0.4], [-0.07, sh + 0.5, -0.49]], 0.034, 3, 0, 4);
  bough([[-0.05, sh + 0.05, -0.2], [-0.17, sh + 0.12, -0.16], [-0.245, sh + 0.02, -0.02], [-0.22, sh - 0.12, 0.07]], 0.036, 5, 0, 4);
  // Wirbel durchstoßen den Stoff, daneben klafft ein langer Riss
  for (const [v, l] of [[0.2, 0.09], [0.45, 0.12], [0.72, 0.1]] as const) { const q = shawl(0.55, v); s.horn([[q[0], q[1] - 0.02, q[2] + 0.03], [q[0], q[1] + l * 0.35, q[2] - l * 0.6], [q[0], q[1] + l * 0.2, q[2] - l * 1.3]], 0.027, mask, { skin: 'chest', seg: 4, steps: 2, flat: 1.4 }); }
  rift(s, shawl, [[0.5, 0.02], [0.46, 0.26], [0.51, 0.46], [0.45, 0.68], [0.49, 0.96]], 0.036, rot, { skin: 'chest', from: [0, sh - 0.15, -0.02], lift: 0.02 });

  // Rückenbahn und Rock
  const back: Surf = (u, v) => { const a = lerp(1.75, 2 * PI - 1.75, u), y = lerp(sh - 0.05, rock.y1 + 0.06 - 0.24 * (1 - u) ** 1.5, v), low = clamp01((rock.y0 - y) / (rock.y0 - rock.y1)); return [Math.sin(a) * lerp(0.17, 0.235, low), y, Math.cos(a) * lerp(0.15, 0.255, low) - 0.02]; };
  const cs = chainSkin(rig, chains, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], cv = (y: number) => (rock.y0 - y) / (rock.y0 - rock.y1), cu = (x: number, z: number) => ((Math.atan2(x, z) / (2 * PI) + 1) % 1);
  const backSkin = (x: number, y: number, z: number): (string | number)[] => { if (y < rock.y0) return cs(x, y, z, cu(x, z), clamp01(cv(y))); const t = clamp01((y - H) / (sh - 0.1 - H)); return ['hips', (1 - t) ** 2, 'spine', 2 * t * (1 - t), 'chest', t * t]; };
  tatter(s, rag, back, { skin: backSkin, n: 4, nv: 8, from: [0, 0.8, 0.1], seed: 7, min: 0.72, over: 0.34, tip: 0.3, p2: rag2, fray: 0.12 });
  rift(s, (u, v) => { const q = back(u, v); return [q[0] * 1.03, q[1], q[2] * 1.04 - 0.012]; }, [[0.52, 0.22], [0.47, 0.34], [0.54, 0.46], [0.48, 0.6], [0.52, 0.72]], 0.03, rot, { skin: backSkin, from: [0, 0.8, 0.1], lift: 0.016 });
  tatter(s, rag2, (u, v) => { const a = u * 2 * PI; return [Math.sin(a) * lerp(rock.r0[0], rock.r1[0], v), lerp(rock.y0, rock.y1, v), Math.cos(a) * lerp(rock.r0[1], rock.r1[1], v)]; }, { skin: cs, n: 7, nv: 4, from: [0, 0.7, 0], seed: 9, min: 0.45, over: 0.1, p2: rag, tip: 0.5 });
  ropeRing(s, P, () => H + 0.05, 0.017, rope, ['hips', 'spine'], 0.024, 12);
  // Strick um den Hals, dessen Ende vor der Brust baumelt
  s.tube([[0.1, sh + 0.075, -0.02], [0.08, sh + 0.05, 0.085], [0.0, sh - 0.0, 0.13], [-0.09, sh + 0.05, 0.08], [-0.1, sh + 0.08, -0.02]], 0.0165, rope, { skin: ['chest', 'neck'], seg: 5, steps: 8, hatch: 0.6 });
  s.tube([[0.035, sh + 0.015, 0.125], [0.075, sh - 0.08, 0.14], [0.085, sh - 0.16, 0.13]], (t) => 0.014 + 0.008 * bump(t, 0.93, 0.08), rope, { skin: ['chest', 'spine'], seg: 5, steps: 6, hatch: 0.6 });
  // Schelle mit gerissener Kette am linken Handgelenk
  foreFrame(s, () => { const iron = metal('#6d6a78', '#4c4958', { raw: true }); s.loft([[-0.27, 0.03], [-0.275, 0.043], [-0.315, 0.043], [-0.32, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), iron, { skin: 'foreL', seg: 7, crease: 30 }); for (let i = 0; i < 3; i++) s.gem([0.05 + i * 0.004, -0.325 - i * 0.042, -0.01], 0.013, 0.027, iron, { skin: 'foreL', seg: 4, waist: 0.4, noOcc: true }); });

  return {
    key: 'lost', geometry: s.finish(), rig, style: 'claw', height: 1.55,
    stance: { hip: [0, -0.12, -0.03], hipR: [0.12, 0, 0], spine: [0.4, 0.06, 0.05], chest: [0.4, -0.05, 0.08], head: [-0.95, 0.05, -0.16], R: [-0.26, -0.9, 0.28], L: [0.3, -0.62, 0.52], dL: [-0.2, -0.3, 1] },
    gait: { limp: 0.85, lift: 0.7, sway: 1.5, swing: 0.45, swingR: 0.25, bob: 1.3, stride: 0.85 }, opts: { toeOut: 0.28 }, tip: [0, 0, 0.2],
  };
}
