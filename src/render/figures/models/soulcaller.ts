/** Seelenrufer: Schädelhaube mit Geweih, Federkragen, Rippenschmuck, Stoffbahnen in Spielerfarbe, Seelenlaternen. Drei Fokusse, Rüstungsstufen 0–5. */
import type { Builder } from './index';
import type { FigureLook } from '../../../contracts/sim';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import type { StyleId } from '../anim/clips';
import { arm, bone, boot, cloth, fist, glow, leather, leg, neck, skin, tinted, torso } from '../parts/body';
import { belt, chainSkin, greave, pauldron, skirtChains, vambrace } from '../parts/gear';
import { PI, SOUL, antler, banner, bannerChain, bellSleeve, feather, featherMantle, lantern, pelt, ribs, robe, shoulderSkin, skullCap, trimMetal } from './soulcaller_parts';
import { cursedBook, soulGlow, soulstaff, totem } from './soulcaller_weapons';

const ROBE: [string, string][] = [['#4b4038', '#6b5f50'], ['#4a443c', '#6d6554'], ['#45474c', '#6a6a68'], ['#3f4356', '#666b80'], ['#54463a', '#80705a'], ['#443c5a', '#6c6488']];
const TIP = ['#6b5d4c', '#6a6156', '#5b6068', '#535a78', '#8a6a3e', '#7c4a68'];
const LAMPS: [V3, number][] = [[[0.205, 1.0, 0.06], 1], [[-0.17, 0.98, -0.13], 0.92], [[-0.15, 1.0, 0.13], 0.78]];

function soulcaller(look: FigureLook, detail: number): FigureModel {
  const t = look.armorTier, wt = look.weaponTier, w = look.weapon, rig = bipedRig(body({ shW: 0.188, hipW: 0.1, neckH: 0.235, head: 0.23, armU: 0.285, armL: 0.265 })), hip = rig.body.hipH, sh = rig.at('armL')[1], lamps = t >= 4 ? 3 : t >= 2 ? 2 : 1;
  // Ketten: Robe, vordere Schärpe, zwei lange Rückenbahnen, Laternen
  const rs = { y1: t >= 3 ? 0.14 : 0.24, r0: [0.15, 0.12] as [number, number], r1: [0.27, 0.29] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...rs, pad: 0.05 });
  const front: V3[] = [[0, hip + 0.05, 0.15], [0, hip - 0.18, 0.2], [0, hip - 0.4, 0.25], [0, hip - 0.62, 0.29]]; bannerChain(rig, 'front', 'hips', front, [0, 0, 1], { pad: 0.07 });
  const tail = (x: number, len: number): V3[] => [0, 0.25, 0.5, 0.75, 1].map((v) => [x * (1 + v * 0.55), sh - 0.03 - v * len, -0.165 - 0.2 * v ** 0.8]), tails: [string, V3[]][] = [['tailL', tail(0.095, t >= 2 ? 1.22 : 1.0)], ['tailR', tail(-0.095, t >= 2 ? 1.1 : 0.86)]];
  tails.forEach(([n, p]) => bannerChain(rig, n, 'chest', p, [0, 0, -1], { stiff: 0.05 }));
  for (let i = 0; i < lamps; i++) { const p = LAMPS[i]![0]; rig.chain('lamp' + i, 'hips', [p, [p[0], p[1] - 0.12, p[2]], [p[0], p[1] - 0.3, p[2]]], { stiff: 0.02, gravity: 9, drag: 1.8, pad: 0.075 }); }
  if (w === 'cursedbook') { const p = rig.at('wpnL'); rig.bone('x_book', 'wpnL', [p[0], p[1] + 0.2, p[2] + 0.05]); } if (t >= 5) for (let i = 0; i < 3; i++) rig.bone('x_soul' + i, 'chest', [0, 1.5, -0.3]);

  const s = new Sculpt(rig, detail), gl = glow(SOUL, 0.85), soul = glow(SOUL, 0.95), bn = bone(), old = bone('#b9ab8b', '#7f7052'), tr = trimMetal(t);
  const cl = cloth(ROBE[t]![0], ROBE[t]![1]), under = cloth('#5d564e', '#453f3a'), wrap = cloth('#a89a80', '#7e7059'), pelz = cloth(t >= 4 ? '#8d8494' : '#8a7a66', t >= 4 ? '#5d5566' : '#5a4c3e', { noise: 0.3 }), lth = leather('#5a4433', '#3f2f25'), tab = tinted('#a9a9b2', '#63636f'), hem: Paint = t >= 2 ? { c: TIP[t]!, rough: 0.7 } : tinted('#6a6a74'), flesh = skin('#a58a78', '#8b7060');
  torso(s, under, { chest: 0.98, waist: 0.96 }); neck(s, flesh);
  s.both((sd) => { arm(s, cl, { r: 1.06, sleeve: 0.35, to: 0.56 }); arm(s, wrap, { r: 0.98, from: 0.5 }); leg(s, under, { r: 1.02 }); fist(s, flesh, { open: w === 'cursedbook' && sd > 0 ? 1 : 0 }); boot(s, lth, { sole: leather('#33281f'), shaft: 0.55, cuff: wrap }); greave(s, t >= 2 ? bn : wrap, { trim: t >= 2 ? old : lth, k: 0.9, knee: false });
    bellSleeve(s, cl, { hem: t >= 2 ? hem : wrap, r: 0.115 + t * 0.007, wear: t < 2 ? 0.14 : 0.03 }); if (t >= 3) vambrace(s, bn, { trim: tr, k: 0.92, elbow: false }); });
  // Robe und Schichten der Hüfte
  robe(s, rn, cl, { ...rs, hem: t >= 1 ? hem : wrap, wear: t === 0 ? 0.16 : t < 3 ? 0.07 : 0.02 });
  const onRobe = chainSkin(rig, rn, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; // zerschlissener Überwurf aus Fell folgt der Robe
  s.cloth((u, v) => { const a = u * 2 * PI, k = 1 + v * 0.42 + 0.05 * v * Math.sin(a * 7); return [Math.sin(a) * 0.166 * k, hip + 0.05 - v * (0.27 + 0.08 * Math.sin(a + 0.7)), Math.cos(a) * 0.136 * k]; }, pelz, { skin: (x, y, z, u, v) => onRobe(x, y, z, u, v * 0.36), nu: 22, nv: 3, from: [0, hip, 0], wear: 0.34, hatch: 0.05, shade: (u, v) => 1 + 0.28 * Math.sin(u * 2 * PI * 11) * (0.4 + v) });
  banner(s, 'front', tab, front, { w0: 0.09, w1: 0.12, point: 0.14, hem, ...(t >= 2 ? { edge: hem } : {}), wear: t < 2 ? 0.14 : 0, folds: 0.6, ...(t >= 1 ? { rune: t >= 4 ? gl : bone('#d8cfb6') } : {}) });
  tails.forEach(([n, p], i) => banner(s, n, tab, p, { w0: 0.088, w1: 0.135, point: i ? -0.1 : 0.12, hem, ...(t >= 2 ? { edge: hem } : {}), wear: t < 2 ? 0.2 : 0.05, phase: i * 2.1, ...(t >= 1 ? { rune: t >= 4 ? gl : bone('#d8cfb6') } : {}) }));
  belt(s, lth, { buckle: t >= 2 ? tr : bn, pouch: leather('#6a5240', '#4b392c'), pouches: 1, r: [0.158, 0.128] });
  const cord: Skin = ['hips', 'spine']; s.tube([[0.16, hip + 0.05, 0.02], [0.1, hip - 0.01, 0.12], [-0.02, hip - 0.03, 0.15], [-0.13, hip + 0.03, 0.09]], 0.012, wrap, { skin: cord, seg: 5, steps: 6 });
  for (let i = 0; i < 3; i++) s.horn([[-0.02 + i * 0.045, hip - 0.03 + i * 0.006, 0.158], [-0.022 + i * 0.047, hip - 0.1 - (i % 2) * 0.03, 0.18]], 0.016, bn, { skin: 'hips', seg: 5, steps: 2 });
  for (let i = 0; i < lamps; i++) { const [p, k] = LAMPS[i]!; lantern(s, [p[0], p[1] - 0.05, p[2]], tr, soul, chainLast('lamp' + i), k * 1.15, { cage: t >= 3 ? 'metal' : 'bone' }); s.tube([[p[0] * 0.86, p[1] + 0.03, p[2] * 0.86], [p[0], p[1] - 0.035, p[2]]], 0.006, lth, { skin: ['hips'], seg: 4, steps: 1, noOcc: true }); }
  // Brust: Rippen oder Schnüre, Kragen, Federn
  if (t >= 1) ribs(s, t >= 4 ? bone('#ddd0ad', '#b89a5c') : bn, { n: t >= 2 ? 4 : 3, spine: t >= 3 ? 4 : 0 }); else for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32; s.horn([[Math.sin(a) * 0.13, sh - 0.08 - Math.cos(a) * 0.05, 0.125], [Math.sin(a) * 0.14, sh - 0.14 - Math.cos(a) * 0.05, 0.145]], 0.013, bn, { skin: 'chest', seg: 4, steps: 2 }); }
  if (t >= 2) s.gem([0, sh - 0.075, 0.158], 0.026, 0.04, gl, { skin: 'chest', noOcc: true });
  const f1 = cloth('#7f8088', '#a7a29a', { noise: 0.1 }), f2 = cloth('#5f5f6c', TIP[t]!, { noise: 0.1 }), ft = tinted('#b4b4bc', '#6c6c78'); featherMantle(s, t >= 1 ? [f1, f2, f2, ft, f1] : [f2, f1], { rows: t === 0 ? 1 : t >= 4 ? 3 : 2, n: t === 0 ? 10 : 11, len: 0.225 + t * 0.008, w: 0.056 });
  shoulders(s, t, bn, old, tr, gl, f1, ft);
  // Kopf: Mundtuch, Mähne, Schädelhaube, Geweih
  const c = rig.at('head'), H = rig.body.head, top: V3 = [0, c[1] + H * 0.62, c[2] + 0.0]; s.loft([{ p: [0, c[1] + 0.0, c[2] + 0.028], r: [0.038, 0.05] }, { p: [0, c[1] + 0.02, c[2] + 0.026], r: [0.058, 0.074] }, { p: [0, c[1] + 0.07, c[2] + 0.014], r: [0.076, 0.09] }, { p: [0, c[1] + 0.13, c[2] + 0.004], r: [0.084, 0.092] }], flesh, { skin: 'head', seg: 10, flat: true, caps: true });
  s.cloth((u, v) => { const a = (u - 0.5) * 3.6, r = 1 + 0.05 * Math.sin(v * 9 + a); return [Math.sin(a) * 0.086 * r, c[1] + 0.082 - v * 0.1 + 0.012 * Math.sin(a * 2), c[2] + 0.014 + Math.cos(a) * (0.1 - v * 0.016) * r]; }, tab, { skin: ['head', 'neck'], nu: 9, nv: 4, from: [0, c[1], c[2]], shade: (u, v) => 1 + 0.28 * Math.sin(v * 13 + u * 5), hatch: PI / 2 });
  pelt(s, pelz, [0, c[1] + H * 0.56, c[2] - 0.015], { n: 12, len: 0.24, r: 0.108 }); skullCap(s, top, bn, gl, { k: 1.06 + t * 0.012, pitch: 0.4, ...(t >= 1 ? { marks: t >= 3 ? gl : tinted('#8a8a92') } : {}) });
  const size = [0.5, 0.66, 0.8, 0.92, 1.04, 1.16][t]!, ho = { size, tines: [2, 2, 3, 4, 5, 5][t]!, ...(t >= 5 ? { tip: gl } : {}) }, root: V3 = [0.062, top[1] + 0.072, top[2] - 0.045]; antler(s, root, old, { ...ho, ...(t >= 2 ? { charm: ft } : {}) }); s.right(() => antler(s, root, old, { ...ho, ...(t < 2 ? { cut: t ? 0.62 : 0.42 } : {}) }));

  let style: StyleId = 'staff', tip = 0.74; if (w === 'totem') { style = 'totem'; s.weapon('R', (k) => { tip = totem(s, k, wt, f1, ft); }); }
  else if (w === 'cursedbook') { style = 'focus'; s.at(rig.at('x_book'), [-0.62, 0, 0], 1.02 + wt * 0.02, () => cursedBook(s, 'x_book', wt)); s.weapon('R', (k) => { tip = boneWand(s, k, wt, f1); }); }
  else s.weapon('R', (k) => { tip = soulstaff(s, k, wt, f1); });
  if (t >= 5) for (let i = 0; i < 3; i++) { const p = rig.at('x_soul' + i); s.at(p, [0, 0, 0], 1, () => { s.gem([0, 0, 0], 0.028, 0.055, soul, { skin: 'x_soul' + i, noOcc: true }); for (let j = 0; j < 3; j++) { const a = j * 2.1; s.horn([[Math.sin(a) * 0.045, -0.05, Math.cos(a) * 0.045], [Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06], [Math.sin(a) * 0.03, 0.06, Math.cos(a) * 0.03]], 0.011, tr, { skin: 'x_soul' + i, seg: 4, steps: 3, noOcc: true }); } }); }
  const book = rig.has('x_book') ? rig.id('x_book') : -1, orb = t >= 5 ? rig.id('x_soul0') : -1;
  return { key: `soulcaller|${w}|${t}|${wt}`, geometry: s.finish(), rig, style, height: 1.95, tip: [0, 0, tip], gait: { swing: 0.35, swingR: w === 'soulstaff' ? 0.12 : 0.3, sway: 0.9, bob: 0.9 }, stance: { ...(style === 'staff' ? { R: [-0.52, -0.52, 0.3] as V3 } : {}), spine: [0.07, 0.03, 0], chest: [0.07, 0.05, 0], head: [-0.08, 0, 0] }, opts: { handL: w === 'cursedbook' ? 'up' : 'grip', wide: 0.01 },
    ...(book >= 0 || orb >= 0 ? { extra: (x: ExtraCtx) => float(x, book, orb) } : {}) };
}
/** Schwebendes Buch wippt, Seelensplitter kreisen hinter den Schultern. */
function float(x: ExtraCtx, book: number, orb: number) {
  if (book >= 0) x.S.p[book]!.y += 0.018 * Math.sin(x.t * 2.1); if (orb < 0) return;
  for (let i = 0; i < 3; i++) { const a = x.t * 0.7 + (i / 3) * 2 * PI, p = x.S.p[orb + i]!, c = x.S.p[2]!; p.set(c.x + Math.sin(a) * 0.5, c.y + 0.42 + 0.06 * Math.sin(x.t * 1.6 + i * 2), c.z - 0.1 + Math.cos(a) * 0.42); }
}
const chainLast = (n: string): Skin => n + '1';
/** Ungleiche Schultern: rechts Knochenplatten mit Dornen, links lange Schwungfedern. */
function shoulders(s: Sculpt, t: number, bn: Paint, old: Paint, tr: Paint, gl: Paint, f1: Paint, ft: Paint) {
  if (t >= 2) s.right(() => pauldron(s, old, { trim: t >= 3 ? tr : bn, size: 0.92 + t * 0.045, layers: t >= 3 ? 3 : 2, flare: 0.3, spike: t >= 4 ? 1.1 : 0.7, ...(t >= 4 ? { glow: gl } : {}) }));
  if (t < 1) return; const a = s.rig.at('armL'), n = 4 + Math.min(3, t); for (let i = 0; i < n; i++) { const q = i / (n - 1) - 0.5; feather(s, [a[0] - 0.035, a[1] + 0.085, a[2] - 0.01 + q * 0.13], PI / 2 - q * 1.5, 0.38 + Math.abs(q) * 0.2, 0.25 + t * 0.018 - Math.abs(q) * 0.05, 0.046, i % 3 === 1 ? ft : f1, (_x, _y, _z) => ['armL', 0.55, 'shL', 0.45], { curl: 0.25 }); }
  if (t >= 5) s.both2(() => { for (let i = 0; i < 4; i++) feather(s, [0.1 + i * 0.022, a[1] - 0.02 - i * 0.03, -0.14], PI * 0.72 - i * 0.07, -0.85 + i * 0.32, 0.46 - i * 0.05, 0.05, i % 2 ? ft : f1, shoulderSkin, { curl: 0.3 }); });
}
/** Knochenstab für die rechte Hand beim Buch */
function boneWand(s: Sculpt, sk: string, t: number, f: Paint): number {
  const o = { skin: sk, noOcc: true }, bn = bone(); s.tube([[0, -0.12, 0], [0.006, 0.08, 0], [-0.004, 0.24, 0]], (v) => 0.015 + 0.008 * (2 * v - 1) ** 4, bn, { ...o, seg: 6, steps: 7 }); for (const z of [1, -1]) s.horn([[0, 0.22, 0], [0.006, 0.29, z * 0.05], [0.01, 0.37, z * 0.03]], 0.014, bn, { ...o, seg: 5 }); s.gem([0, 0.31, 0], 0.02, 0.045, glow(soulGlow(t), 0.9), o); feather(s, [0, -0.1, 0], 0.6, 1.5, 0.13, 0.02, f, sk); return 0.36;
}
export const SOULCALLER: Record<string, Builder> = { soulcaller };
