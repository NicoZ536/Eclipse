/** Schattenläufer: geduckter Assassine mit Schnabelkapuze, zweigeteiltem Umhang in Spielerfarbe und Krähenschulter. Drei Waffen, Rüstungsstufen 0–5. */
import type { FigureLook } from '../../../contracts/sim';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import type { StyleId } from '../anim/clips';
import { arm, boot, cloth, fist, foreFrame, glow, leather, metal, tinted, torso } from '../parts/body';
import { belt, chainSkin, gauntlet, greave, strap, vambrace } from '../parts/gear';
import { TIER_GLOW } from '../parts/weapons';
import type { Builder } from './index';
import { bandolier, crowShoulder, dagger, foldSleeve, halfWing, jerkin, scarf, shadeHood, shadeMask, shadowblade, shortsword, softCap, throwKnife, trousers } from './shade_gear';
import { panel, panelChains, rune } from './shade_panels';

const HOOD: [string, string][] = [['#6f675c', '#4c463f'], ['#6a6660', '#46433f'], ['#5f6577', '#3e4352'], ['#565c7a', '#383d56'], ['#6b5f58', '#463d3a'], ['#4d4468', '#2f2946']];
const LEATHER: [string, string][] = [['#5a4636', '#3b2d23'], ['#5f4836', '#3a2b20'], ['#4e3d36', '#30251f'], ['#463a44', '#2a2230'], ['#54392c', '#33211a'], ['#3f3350', '#261e34']];
const STEEL: [string, string][] = [['#6b6257', '#46403a'], ['#74706c', '#4a4744'], ['#7b8494', '#4a5262'], ['#737a9a', '#454a66'], ['#94887a', '#5c5248'], ['#5f5480', '#372f52']];
const TRIM = ['#6d5b48', '#8a7052', '#a6a8b0', '#c29646', '#dfa746', '#cf5c78'];

function shade(look: FigureLook, detail: number): FigureModel {
  const t = look.armorTier, wt = look.weaponTier, w = look.weapon, rig = bipedRig(body({ shW: 0.188, hipW: 0.098, neckH: 0.212, neck: 0.085, head: 0.232, armU: 0.285, armL: 0.265 }));
  const hip = rig.body.hipH, H = rig.body.head, hd = rig.at('head'), sh = rig.at('armL')[1], long = t >= 4 ? 0.1 : t >= 2 ? 0.05 : 0;
  // Umhang: linke Schwinge lang, rechte kurz, dazwischen offen
  const L = panelChains(rig, 'wl', 'chest', [[[0.015, sh + 0.015, -0.13], [0.03, 1.05, -0.2], [0.05, 0.7, -0.27], [0.07, 0.36 - long, -0.36]], [[0.19, sh + 0.02, -0.07], [0.24, 1.08, -0.16], [0.3, 0.74, -0.23], [0.35, 0.44 - long, -0.3]]], 4, { out: [0, 0, -1], stiff: 0.03 });
  const R = panelChains(rig, 'wr', 'chest', [[[-0.03, sh + 0.015, -0.135], [-0.045, 1.08, -0.19], [-0.07, 0.8, -0.24], [-0.1, 0.56 - long, -0.31]], [[-0.18, sh + 0.02, -0.07], [-0.22, 1.12, -0.14], [-0.25, 0.86, -0.19], [-0.28, 0.66 - long, -0.24]]], 3, { out: [0, 0, -1], stiff: 0.03 });
  // Schöße aus Leder vorn seitlich, Schurz mittig, Kapuzenzipfel
  const fl = (sg: number, y: number) => panelChains(rig, sg > 0 ? 'fl' : 'fr', 'hips', [[[sg * 0.075, hip + 0.03, 0.125], [sg * 0.1, hip - 0.16, 0.155], [sg * 0.12, y, 0.165]], [[sg * 0.165, hip + 0.03, 0.02], [sg * 0.2, hip - 0.16, 0.03], [sg * 0.235, y - 0.03, 0.03]]], 2, { out: [sg * 0.6, 0, 0.8], stiff: 0.12, pad: 0.03 });
  const FL = fl(1, 0.62), FR = fl(-1, 0.7), tip: V3 = [0, hd[1] + H * 0.76, hd[2] - H * 1.08];
  const tail = panelChains(rig, 'tl', 'head', [[tip, [0, tip[1] - 0.1, tip[2] - 0.075], [0, tip[1] - 0.24, tip[2] - 0.085], [0, tip[1] - 0.38, tip[2] - 0.08]]], 3, { out: [0, 0, -1], stiff: 0.05, pad: 0.06 });

  // höchste Stufe: drei Schattenmesser schweben hinter der freien Schulter
  const kn = t >= 5 ? [0, 1, 2].map((i) => rig.bone('x_knife' + i, 'chest', [-0.2 - i * 0.075, sh + 0.2 - i * 0.12, -0.2])) : [];
  const s = new Sculpt(rig, detail), hood = cloth(...HOOD[t]!), lea = leather(...LEATHER[t]!), lea2 = leather(LEATHER[t]![1], '#6a5340'), steel: Paint = metal(...STEEL[t]!), tr: Paint = metal(TRIM[t]!, undefined, { rough: 0.34 }), gl = glow(TIER_GLOW[t]!, 0.85), cloak = tinted('#a8a8b4', '#5c5c68'), hem: Paint = t >= 4 ? glow(TIER_GLOW[t]!, 0.6) : t >= 3 ? { c: TRIM[t]!, rough: 0.6 } : cloth('#b3a686', '#8d8064'), under = cloth('#77747a', '#55535c'), pants = cloth('#5d5a5e', '#474549'), wrap = cloth('#a3977f', '#7c715d'), wear = [0.24, 0.17, 0.12, 0.09, 0.07, 0.07][t]!;

  torso(s, under, { chest: 0.97, waist: 0.95, depth: 0.96 });
  s.both((sd) => {
    arm(s, wrap, { r: 0.94, from: 0.47 }); foldSleeve(s, under); trousers(s, pants); fist(s, lea2, { size: 1.0 });
    boot(s, lea, { sole: leather('#1f1814'), shaft: 0.62, size: 1.04, cuff: lea2, toe: 0.12 });
    // Riemen um Wade, Oberschenkel und Unterarm
    const a = rig.at('footL'), k = rig.at('shinL'), hl = rig.at('legL'), band = (y: number, r: number, h: number, sk: string, p: Paint, tilt: number) => s.loft([[-1, 0.96], [-0.8, 1.06], [0.8, 1.06], [1, 0.96]].map(([q, e]) => ({ p: [hl[0] + tilt * q! * 0.3, y + q! * h, -0.004] as V3, r: [r * e!, r * e! * 1.08] as [number, number] })), p, { skin: sk, seg: 9, crease: 30 });
    band(a[1] + 0.075, 0.056, 0.011, 'shinL', lea2, 0.02); band(a[1] + 0.15, 0.063, 0.011, 'shinL', lea2, -0.02); band(k[1] + 0.13, 0.083, 0.014, 'legL', lea, 0.03); if (sd > 0) band(k[1] + 0.19, 0.088, 0.014, 'legL', lea, 0.03);
    if (t >= 2) greave(s, steel, { trim: tr, k: 0.98, knee: true, spike: t >= 4 ? 0.8 : 0 }); else greave(s, lea, { trim: lea2, k: 0.98 });
  });
  // Unterarme: links Schiene, rechts gewickelt mit verstecktem Messer
  vambrace(s, t ? steel : lea, { trim: tr, k: 0.98, elbow: t >= 2, ...(t >= 3 ? { glow: gl } : {}) }); gauntlet(s, t >= 1 ? steel : lea, { trim: tr, k: 0.94 });
  s.right(() => { foreFrame(s, () => { for (let i = 0; i < 4; i++) { const y = -0.035 - i * 0.048, r = 0.053 - i * 0.004; s.loft([{ p: [0.004, y - 0.016, 0], r: r * 0.96 }, { p: [0, y - 0.012, 0], r: r * 1.06 }, { p: [-0.004, y + 0.014, 0], r: r * 1.1 }, { p: [-0.004, y + 0.018, 0], r }], i % 2 ? lea : wrap, { skin: 'foreL', seg: 9, crease: 30 }); } s.at([0.056, -0.135, 0], [PI, 0, 0], 1, () => throwKnife(s, 'foreL', steel, tr, 1)); }); if (t >= 3) vambrace(s, steel, { trim: tr, k: 1, elbow: false }); });
  // Lederwams, darüber zwei Gurte und Messer
  jerkin(s, lea, lea2, t >= 2 ? tr : lea2);
  if (t >= 1) for (let i = 0; i < 3; i++) s.plate((u, v) => { const a = -1.35 + 2.7 * u, y = hip + 0.2 - i * 0.052 - v * 0.066; return [Math.sin(a) * (0.13 + v * 0.008), y - 0.022 * Math.cos(a) ** 3, Math.cos(a) * (0.112 + v * 0.008)]; }, i % 2 ? lea2 : t >= 3 ? steel : lea, { skin: ['spine', 'hips'], trimPaint: tr, nu: 7, nv: 1, trim: 0.13, from: [0, hip + 0.15, 0], thick: 0.008, hatch: 0.4 });
  const a0: V3 = [0.15, sh - 0.02, 0.09], b0: V3 = [-0.13, hip + 0.11, 0.1]; strap(s, lea2, a0, b0, { w: 0.027, bulge: 0.074 }); strap(s, lea2, [0.15, sh - 0.02, -0.09], [-0.13, hip + 0.11, -0.1], { w: 0.024, bulge: 0.05 });
  bandolier(s, a0, b0, 0.074, [0.3, 0.47, 0.64, 0.81], metal('#d5dbe6'), tr, lea, wrap);
  belt(s, lea2, { buckle: tr, pouch: lea, pouches: 2, r: [0.146, 0.116], h: 0.022, y: hip + 0.055 }); belt(s, lea, { r: [0.158, 0.126], h: 0.017, y: hip + 0.0 });
  for (const [P, ph] of [[FL, 0], [FR, 2]] as const) panel(s, P, lea, { edge: t >= 2 ? { c: TRIM[t]!, rough: 0.6 } : lea2, edgeW: 0.1, hem: t >= 2 ? { c: TRIM[t]!, rough: 0.6 } : lea2, hemW: 0.07, nu: 4, nv: 5, folds: 0.006, foldN: 1.5, phase: ph, cut: (u) => 0.16 * Math.abs(u - 0.5) * 2, hatch: 0.5 });

  const wl = panel(s, L, cloak, { hem, hemW: 0.05, wear, nu: 9, nv: 9, folds: 0.026, foldN: 2.6, cut: (u) => 0.2 * (1 - u) ** 2 }); panel(s, R, cloak, { hem, hemW: 0.06, wear, nu: 8, nv: 8, folds: 0.024, foldN: 2.3, phase: 1.4, cut: (u) => 0.16 * u ** 2 });
  if (t >= 3) for (let i = 0; i < 4; i++) rune(s, wl.f, i + 1, 0.52, 0.34 + i * 0.13, 0.13, 0.042, gl, { skin: wl.skin, from: wl.from, w: 0.012, lift: 0.008 });
  if (t >= 4) halfWing(s, steel, t >= 5 ? glow(TIER_GLOW[t]!, 0.6) : tr, t >= 5 ? 5 : 4, t >= 5 ? 1.12 : 1);
  crowShoulder(s, t >= 1 ? steel : lea, t >= 2 ? steel : lea2, tr, { rows: t >= 3 ? 3 : 2, k: 1.04 + t * 0.035, flare: 0.26 + t * 0.05, ...(t >= 3 ? { glow: gl } : {}) });
  s.right(() => (t >= 4 ? crowShoulder(s, steel, steel, tr, { rows: 2, k: 0.94, flare: 0.36 }) : softCap(s, lea, t >= 2 ? tr : lea2)));
  scarf(s, cloak, { edge: t >= 4 ? { c: TRIM[t]!, rough: 0.6 } : hem });
  shadeHood(s, hood, { edge: t >= 2 ? { c: TRIM[t]!, rough: 0.6, metal: 0.4 } : cloth('#a59a80'), seam: t >= 3 ? { c: TRIM[t]!, rough: 0.6 } : cloth(HOOD[t]![1]) });
  shadeMask(s, t >= 2 ? metal('#a9a79f', '#77746c') : cloth('#8b8274', '#5f584e'), { trim: tr, eyes: glow(t >= 3 ? TIER_GLOW[t]! : '#9fd4ff', 1), ...(t >= 3 ? { slits: gl } : {}) });
  s.tube(tail.cols[0]!, (v) => 0.03 * (1 - v * 0.62) * (1 + 0.1 * Math.sin(v * 30)), hood, { skin: chainSkin(rig, tail.names, false, 0.02), seg: 6, steps: 9, flat: 0.75 }); s.gem([0, tip[1] - 0.4, tip[2] - 0.08], 0.018, 0.032, t >= 3 ? gl : tr, { skin: 'tla2', noOcc: true });

  kn.forEach((_, i) => s.at(rig.at('x_knife' + i), [0, 0, 0.5 + i * 0.42], 1.5, () => throwKnife(s, 'x_knife' + i, gl, tr, 1.25)));
  let style: StyleId = 'dual', len = 0.48;
  if (w === 'shortsword') { style = 'sword'; s.weapon('R', (k) => { len = shortsword(s, k, wt); }); s.weapon('L', (k) => { dagger(s, k, wt, { len: 0.27, w: 0.022, guard: 0.1 }); }); }
  else for (const h of ['R', 'L'] as const) s.weapon(h, (k) => { len = w === 'shadowblades' ? shadowblade(s, k, wt) : dagger(s, k, wt, { len: 0.4 }); });
  const extra = ({ S, t: T, clip, u }: ExtraCtx) => kn.forEach((b, i) => { S.p[b]!.y += 0.022 * Math.sin(T * 1.8 + i * 1.3); S.s[b] = clip === 'death' ? Math.max(0, 1 - u * 1.4) : 1; });
  return { key: `shade|${w}|${t}|${wt}`, geometry: s.finish(), rig, style, height: 1.72, tip: [0, 0, len], ...(kn.length ? { extra } : {}), gait: { lean: 1.3, swing: 0.5, swingR: 0.5, stride: 1.1 },
    stance: style === 'sword' ? { hip: [0, -0.125, 0], hipR: [0.08, -0.32, 0], spine: [0.15, 0.1, 0], chest: [0.08, 0.14, 0], head: [-0.2, 0.08, 0] } : { hip: [0, -0.15, 0], spine: [0.19, 0.1, 0], head: [-0.24, 0.06, 0] } };
}
const PI = Math.PI;
export const SHADE: Record<string, Builder> = { shade };
