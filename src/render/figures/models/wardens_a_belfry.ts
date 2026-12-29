/** Torge, der Turmwächter: ein Kerl wie ein Torflügel, Panzer und Wappenrock der Stadtwache, dicke Wachspfropfen in den Ohren, Stroh um die Stiefel. Auf dem Rücken trägt er in einem Holzgestell die Signalglocke der Wache, in Leinen und Stroh gewickelt, damit sie schweigt. Waffe ist der Klöppel der großen Glocke; in seinen Rissen sitzt das Eis. Phase 2: Er reißt der Glocke die Tücher ab, sie schwingt frei und glüht golden. */
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, foreFrame, glow, metal } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { gauntlet, greave, pauldron, sash, skirtChains, tassets, vambrace } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, hash, lerp, phases, pose, restHead, tuck, type Fn } from './bosses_b_parts';
import { surface } from './enemies_a_util';
import { icicle, sway } from './enemies_d_glacier';
import { sleeve, trouser } from './npcs_parts';
import { BRASS, COLD, FROST, HIDE, HIDED, IRON, LINEN, STEELD, WOOD, band, crownMark, fling, hull, raw, trunkOf } from './wardens_a_kit';
import { TORGE, BELFRY_CLIPS, BELFRY_MOVES, CLAPPER_TIP, bellBlow, clapperFlight, waxOut } from './wardens_a_belfry_clips';

const CLOTH = cloth('#557479', '#40595f', raw), CLOTHD = cloth('#4a5963', '#38454e', raw), PLATE = metal('#a5aaa6', '#7f8786', { ...raw, metal: 0.45 }), PATINA = metal('#86a698', '#64806f', { ...raw, metal: 0.3 }), BRONZE = metal('#cf9a50', '#a3763c', { ...raw, metal: 0.45, noise: 0.18, glow: 0.12 }), WAX: Paint = { c: '#ecd08a', c2: '#d6b264', raw: true, noise: 0.08, glow: 0.3, ao: false }, STRAW = cloth('#dccb95', '#c2ab6e', { raw: true, noise: 0.35, glow: 0.12 }), ROPE = cloth('#cdb78a', '#a48d60', raw), DARKB: Paint = { c: '#2b2420', raw: true, noise: 0.1, ao: false }, SHINE = glow('#ffcf6e', 1, '#ffeab8'), STUBBLE = cloth('#5c4c40', undefined, { raw: true });
const FACE: FaceOpt = { tone: '#c99c7e', deep: '#7c554a', warm: '#c67f64', iris: '#3f5560', nose: [1.1, 1.7, 0.6], brow: STUBBLE, browW: 2.1, browTilt: 0.8, lids: 0.6, age: 0.6, jaw: 1.7, cheek: 1.2, stubble: 0.9, smile: -0.5, lit: 1.42 };

/** Klöppel im Waffenrahmen: +Y zur Birne; am Griffende die große Öse, an der er in der Glocke hing */
function clapper(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const, c = CLAPPER_TIP - 0.3; s.loft([[-0.42, 0.036], [-0.3, 0.03], [0.1, 0.032], [0.5, 0.042], [c - 0.24, 0.06], [c - 0.17, 0.1]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), IRON, { ...o, seg: 8, caps: true, crease: 40, hatch: 0 });
  s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI; return [Math.sin(a) * 0.1, -0.52 - Math.cos(a) * 0.12, 0]; }), 0.03, IRON, { ...o, seg: 6, steps: 12, caps: false });
  for (const [a, b, p] of [[-0.3, 0.12, HIDE], [0.36, 0.5, HIDED]] as const) s.loft([[a, 0.03], [a + 0.012, 0.047], [b - 0.012, 0.05], [b, 0.036]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), p, { ...o, seg: 8, crease: 30, hatch: 1.2 });
  const at: Fn = (u, v) => { const a = u * 2 * PI, y = lerp(-0.23, 0.2, v), e = Math.sqrt(Math.max(0.05, 1 - ((v - 0.52) / 0.56) ** 2)), r = 0.205 * e; return [Math.sin(a) * r, c + y, Math.cos(a) * r]; };
  surface(s, at, metal('#6f7780', '#565d66', { ...raw, metal: 0.4 }), { ...o, nu: 14, nv: 8, from: [0, c, 0], crease: 26, hatch: 0.6 }); band(s, [0, c + 0.02, 0], [[-0.035, 0.2, 0.2], [-0.025, 0.222, 0.222], [0.025, 0.222, 0.222], [0.035, 0.198, 0.198]], PATINA, k, 14);
  s.loft([[c + 0.2, 0.106], [c + 0.208, 0.075], [c + 0.27, 0.07], [c + 0.31, 0.085], [c + 0.34, 0.05]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), IRON, { ...o, seg: 8, caps: 'end', crease: 35 });
  for (let i = 0; i < 6; i++) { const u = i / 6 + 0.06; s.crack(at, [[u, 0.16], [u + 0.03, 0.3], [u - 0.02, 0.4]], 0.018, COLD, { skin: k, from: [0, c, 0], lift: 0.008 }); s.crack(at, [[u + 0.07, 0.6], [u + 0.045, 0.74], [u + 0.085, 0.9]], 0.018, COLD, { skin: k, from: [0, c, 0], lift: 0.008 }); }
}
/** Glocke, hängt mit der Krone im Ursprung */
function bell(s: Sculpt, k: string, r: number, hgt: number) {
  const prof: [number, number][] = [[0, 0.16], [-0.05, 0.38], [-0.13, 0.49], [-0.34, 0.53], [-0.58, 0.59], [-0.76, 0.7], [-0.9, 0.89], [-1, 1.12], [-1.02, 1.08]]; s.loft(prof.map(([y, q]) => ({ p: [0, y * hgt, 0] as V3, r: r * q })), BRONZE, { skin: k, seg: 18, flat: true, caps: 'start', crease: 30, noOcc: true, hatch: 1.3 }); s.loft([[-1.018, 1.07], [-0.7, 0.62], [-0.2, 0.44]].map(([y, q]) => ({ p: [0, y! * hgt, 0] as V3, r: r * q! })), DARKB, { skin: k, seg: 18, flat: true, inner: 'only', caps: 'end', noOcc: true, line: false });
  for (const [y, q] of [[-0.2, 0.515], [-0.7, 0.67]] as const) band(s, [0, y * hgt, 0], [[-0.018, r * q, r * q], [-0.01, r * q + 0.014, r * q + 0.014], [0.01, r * q + 0.012, r * q + 0.012], [0.018, r * q - 0.004, r * q - 0.004]], PATINA, k, 18);
}

export function belfryWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.39, ankle: 0.13, foot: 0.22, hipW: 0.185, spine: 0.2, chest: 0.28, shW: 0.41, shH: 0.23, neckH: 0.26, neck: 0.08, armU: 0.4, armL: 0.39, head: 0.32 })); rig.pos[3 * 3 + 2] = 0.05; rig.pos[4 * 3 + 2] = 0.1;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0];
  const coat = { y0: Y(0.04), y1: 0.42, r0: [0.32, 0.27] as [number, number], r1: [0.43, 0.42] as [number, number], az: [0.5, 2 * PI - 0.5] as [number, number], n: 6, segs: 2, name: 'rock' }, cn = skirtChains(rig, { ...coat, stiff: 0.09, gravity: 8, drag: 4, pad: 0.05 });
  const TB: V3[] = [[0, Y(0.1), 0.31], [0, Y(-0.35), 0.37], [0, 0.42, 0.42]]; rig.chain('latz', 'hips', TB, { stiff: 0.08, gravity: 8, drag: 3.4, pad: 0.1, radial: [0, 0, 1] });
  // Gestell mit Glocke, vier Tuchbahnen darüber
  const TOP: V3 = [0, sh + 0.44, -0.55], RB = 0.34, HB = 0.55, frame = rig.bone('x_gestell', 'chest', [0, Y(0.6), -0.32]), ring = rig.bone('x_glocke', 'x_gestell', TOP), light = rig.bone('x_glut', 'x_glocke', TOP), WRAP: V3[] = [[0.6, 0.7, -0.6], [-0.7, 0.8, -0.5], [0.1, 0.9, 0.4], [0.1, 0.3, -1]], wraps = WRAP.map((_, i) => rig.bone('x_tuch' + i, 'x_glocke', [TOP[0], TOP[1] - 0.2, TOP[2]]));
  const RP: V3[] = [[0.3, sh + 0.28, -0.5], [0.38, sh - 0.05, -0.56], [0.36, Y(0.2), -0.5]]; rig.chain('seil', 'x_gestell', RP, { stiff: 0.03, gravity: 9, drag: 2, pad: 0.05 });
  const club = rig.bone('x_kloeppel', 'wpnR', rig.at('wpnR')), plugs = [rig.bone('x_wachsL', 'head', [h * 0.5, hd[1] + h * 0.46, hd[2] - 0.02]), rig.bone('x_wachsR', 'head', [-h * 0.5, hd[1] + h * 0.46, hd[2] - 0.02])];
  const s = new Sculpt(rig, detail), sk: Skin = ['hips', 'spine', 'chest'];

  // ---- Leib: breiter Keil. Wappenrock über Kettenhemd, darauf Brust- und Rückenplatte
  const T = [[-0.24, 0.24, 0.2, 0.21], [-0.04, 0.32, 0.27, 0.27], [0.18, 0.325, 0.28, 0.26], [0.45, 0.355, 0.29, 0.28], [0.7, 0.42, 0.3, 0.31], [0.9, 0.42, 0.25, 0.3], [1.02, 0.33, 0.18, 0.24], [1.14, 0.17, 0.13, 0.15]] as const, trunk = trunkOf(Y, T, 0.82); hull(s, Y, T, CLOTHD, sk, { seg: 20 });
  const chestF: Fn = (u, v) => { const a = lerp(-1.15, 1.15, u), n = Math.exp(-((a / 0.45) ** 2)); return trunk(a, lerp(1.0 - 0.1 * n, 0.42 - 0.06 * n, v), 0.03); };
  s.plate(chestF, PLATE, { skin: ['chest', 'spine'], trimPaint: PATINA, nu: 12, nv: 6, trim: 0.075, from: mid, thick: 0.03, studs: 7, studPaint: BRASS, ridge: (u) => 0.026 * Math.exp(-(((u - 0.5) / 0.05) ** 2)), hatch: 0.9 });
  for (let i = 0; i < 2; i++) s.plate((u, v) => { const a = lerp(-1.2, 1.2, u); return trunk(a, 0.42 - i * 0.17 - v * 0.2 - 0.05 * Math.cos(a), 0.022 + 0.014 * v); }, PLATE, { skin: ['spine', 'hips'], trimPaint: PATINA, nu: 9, nv: 1, trim: 0.13, from: mid, thick: 0.02, studs: 4 });
  s.plate((u, v) => trunk(PI + lerp(-1.1, 1.1, u), lerp(0.98, 0.2, v), 0.025), PLATE, { skin: ['chest', 'spine'], trimPaint: PATINA, nu: 8, nv: 4, trim: 0.07, from: mid, thick: 0.024 }); s.both(() => { for (const t of [0.78, 0.5]) s.cloth((u, v) => trunk(lerp(1.05, 2.1, u), t + (0.5 - v) * 0.1, 0.035), HIDE, { skin: ['chest', 'spine'], nu: 4, nv: 1, from: mid, thick: 0.012 }); });
  crownMark(s, chestF, [0.5, 0.5], [0.15, 0.24], BRASS, ['chest', 'spine'], mid, 0.05);
  // Rock, Vorderbahn mit aufgesticktem Turm, Gürtel, Schlüssel
  s.cloth((u, v) => { const a = lerp(coat.az[0], coat.az[1], u), k = 1 + 0.045 * Math.sin(u * 42) * (0.3 + v); return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v) * k, lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v) * k]; }, CLOTH, { skin: ((_x: number, _y: number, _z: number, u: number, v: number) => { const f = u * 5, i = Math.min(4, Math.floor(f)), k = f - i, top = Math.max(0, 1 - v / 0.06), j = v > 0.5 ? 1 : 0; return [...(top ? ['hips', top] : []), cn[i]! + j, (1 - k) * (1 - top), cn[i + 1]! + j, k * (1 - top)]; }) as Skin, nu: 24, nv: 6, from: [0, 0.6, 0], thick: 0.022, crease: 60, hem: LINEN, hemW: 0.09, edge: LINEN, edgeW: 0.03, shade: (u) => 1 + 0.2 * Math.sin(u * 42) });
  sash(s, 'latz', CLOTH, { pts: TB, w0: 0.15, w1: 0.18, nu: 5, nv: 6, hem: LINEN, edge: LINEN, wear: 0.05, emblem: (f, q) => { const pts: [number, number][] = [[0.36, 0.84], [0.36, 0.42], [0.3, 0.42], [0.3, 0.32], [0.42, 0.32], [0.42, 0.38], [0.58, 0.38], [0.58, 0.32], [0.7, 0.32], [0.7, 0.42], [0.64, 0.42], [0.64, 0.84]]; s.crack((a, b) => f(1 - a, b), pts, 0.017, BRASS, { skin: q, side: 1, lift: 0.014, even: true }); s.crack((a, b) => f(1 - a, b), [[0.5, 0.52], [0.5, 0.64]], 0.03, BRASS, { skin: q, side: 1, lift: 0.014, even: true }); } });
  tassets(s, PLATE, { trim: PATINA, len: 0.26, k: 1.86 }); band(s, [0, H + 0.03, 0.004], [[-0.055, 0.31, 0.27], [-0.045, 0.35, 0.31], [0.045, 0.35, 0.31], [0.055, 0.31, 0.27]], HIDED, ['hips', 'spine'], 18); s.plate((u, v) => [(u - 0.5) * 0.17, H + 0.03 + (0.5 - v) * 0.13, 0.33 - (u - 0.5) ** 2 * 0.1], BRASS, { skin: ['hips', 'spine'], trimPaint: PATINA, nu: 2, nv: 2, trim: 0.2, from: [0, H, 0], thick: 0.022 });

  // ---- Beine: Schienen, um die Stiefel dicke Strohwickel
  s.both((g) => { trouser(s, CLOTHD, { r: 1.7, baggy: 0.05, to: 0.7 }); boot(s, HIDED, { size: 2.1, shaft: 0.5, sole: IRON, toe: 0.05 }); greave(s, PLATE, { trim: PATINA, k: 1.9 }); const f = rig.at('footL'); // Stroh gegen den Klang im Boden
    band(s, [f[0], f[1] + 0.02, 0.0], [[-0.09, 0.12, 0.17], [-0.05, 0.155, 0.2], [0.05, 0.155, 0.18], [0.13, 0.13, 0.14], [0.15, 0.1, 0.11]], STRAW, 'footL', 12); for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI + g * 0.3, x = Math.sin(a), z = Math.cos(a), up = i % 3 === 0, l = 0.1 + 0.08 * hash(i + (g > 0 ? 0 : 40)), w = 0.3 * (hash(i + 7) - 0.5), y0 = f[1] + (up ? 0.1 : 0.0); s.horn([[f[0] + x * 0.135, y0, z * 0.165], [f[0] + (x + w * z) * 0.17, y0 + (up ? 0.06 : -0.05), (z - w * x) * 0.2], [f[0] + (x + w * z) * (0.17 + l * 0.3), Math.max(0.012, y0 + (up ? l : -l * 0.95)), (z - w * x) * (0.2 + l * 0.35)]], 0.021, STRAW, { skin: up ? ['footL', 'shinL'] : 'footL', seg: 4, steps: 2, flat: 0.6, taper: 5, crease: 60, noOcc: true }); }
    for (const y of [-0.02, 0.05]) band(s, [f[0], f[1] + y, 0], [[-0.014, 0.14, 0.18], [0, 0.17, 0.21], [0.014, 0.14, 0.18]], ROPE, 'footL', 9); });

  // ---- Arme: Kachel links groß wie ein Schild, Panzerhandschuhe
  s.both((g) => { sleeve(s, CLOTHD, { r0: 0.135, r1: 0.1, to: 0.8, puff: 0.08, folds: 1 }); fist(s, HIDE, { size: 2.15 }); vambrace(s, PLATE, { trim: PATINA, k: 1.95, elbow: false }); gauntlet(s, PLATE, { trim: PATINA, k: 2.15 }); pauldron(s, PLATE, { trim: g > 0 ? BRASS : PATINA, size: g > 0 ? 2.25 : 1.85, layers: 3, flare: 0.2, ...(g > 0 ? { cap: PATINA } : {}) }); if (g < 0) foreFrame(s, () => { for (let i = 0; i < 2; i++) band(s, [0, -0.13 - i * 0.05, 0], [[-0.02, 0.12, 0.12], [0, 0.142, 0.142], [0.02, 0.12, 0.12]], ROPE, 'foreL', 9); }); });

  // ---- Kopf: offener Helm mit hohem Kamm, die Ohren frei und voll Wachs
  visage(s, FACE); const cy = hd[1] + h * 0.5, P = (a: number, e: number, g = 1): V3 => [Math.sin(a) * Math.cos(e) * h * 0.47 * g, cy + Math.sin(e) * h * 0.6 * g, hd[2] - 0.008 + Math.cos(a) * Math.cos(e) * h * 0.53 * g];
  s.plate((u, v) => { const a = lerp(-PI, PI, u), f = Math.max(0, Math.cos(a)); return P(a, lerp(1.5, 0.2 + 0.14 * f - 0.05, v)); }, PLATE, { skin: 'head', trimPaint: PATINA, nu: 16, nv: 4, trim: 0.1, closedU: true, from: [0, cy, hd[2]], thick: 0.022, hatch: 1.2 });
  s.plate((u, v) => { const a = PI + lerp(-1.15, 1.15, u), q = P(a, lerp(0.2, -0.95, v), 1 + 0.22 * v * v); return q; }, PLATE, { skin: ['head', 'neck'], trimPaint: PATINA, nu: 7, nv: 3, trim: 0.1, from: [0, cy, hd[2]], thick: 0.02 });
  s.both(() => s.plate((u, v) => { const a = lerp(0.62, 1.12, u); return P(a, lerp(0.2, -0.95, v), 1.03 - 0.03 * v); }, PLATE, { skin: 'head', trimPaint: PATINA, nu: 2, nv: 3, trim: 0.18, from: [0, cy, hd[2]], thick: 0.018 })); // Wangenklappen, dahinter bleibt das Ohr offen
  s.plate((u, v) => { const a = lerp(-0.09, 0.09, u) * (1 - v * 0.4), q = P(a, lerp(0.35, 0.0, v), 1.08); return q; }, PATINA, { skin: 'head', nu: 1, nv: 3, trim: 0.2, from: [0, cy, hd[2]], thick: 0.016 });
  for (const g of [1, -1] as const) s.plate((u, v) => { const e = lerp(0.42, PI - 0.1, u), hh = v * h * 0.36 * Math.sin(PI * Math.min(1, u * 0.85 + 0.12)) ** 0.7; return [g * 0.012, cy + Math.sin(e) * (h * 0.6 + hh), hd[2] - 0.008 + Math.cos(e) * (h * 0.54 + hh)]; }, BRASS, { skin: 'head', trimPaint: PATINA, nu: 10, nv: 1, trim: 0.14, side: g, thick: 0.014 });
  s.both((g) => { const k = 'x_wachsL', x = h * 0.47, y = hd[1] + h * 0.46, z = hd[2] - 0.02; s.loft([[-0.03, 0.06], [0, 0.1], [0.045, 0.108], [0.085, 0.072], [0.1, 0.02]].map(([d, r]) => ({ p: [x + d!, y, z] as V3, r: [r!, r! * 1.05] as [number, number], f: (a: number) => 0.9 + 0.22 * noise3(Math.cos(a) * 1.5 + g, d! * 20, Math.sin(a) * 1.5) })), WAX, { skin: k, seg: 9, caps: true, crease: 60, noOcc: true, hatch: 0 }); for (const [dz, l] of [[0.02, 0.17], [-0.04, 0.1]] as const) s.horn([[x + 0.055, y - 0.04, z + dz], [x + 0.065, y - 0.04 - l * 0.5, z + dz], [x + 0.055, y - 0.04 - l, z + dz]], 0.036, WAX, { skin: k, seg: 6, steps: 4, taper: 3, noOcc: true }); });
  s.tube([[h * 0.42, hd[1] + h * 0.05, hd[2] + h * 0.16], [h * 0.2, hd[1] - h * 0.12, hd[2] + h * 0.32], [0, hd[1] - h * 0.15, hd[2] + h * 0.38], [-h * 0.2, hd[1] - h * 0.12, hd[2] + h * 0.32], [-h * 0.42, hd[1] + h * 0.05, hd[2] + h * 0.16]], 0.016, HIDED, { skin: 'head', seg: 5, steps: 8, noOcc: true });
  band(s, [0, sh + 0.1, 0.03], [[-0.06, 0.2, 0.2], [-0.045, 0.235, 0.225], [0.05, 0.19, 0.185], [0.07, 0.15, 0.15]], PLATE, ['chest', 'neck'], 16);

  // ---- Gestell aus Balken mit der Glocke
  s.both(() => s.tube([[0.22, Y(0.4), -0.3], [0.33, Y(0.75), -0.2], [0.24, sh + 0.13, -0.06], [0.2, Y(0.96), 0.24]], 0.026, HIDE, { skin: ['chest', 'spine'], seg: 5, steps: 8, flat: 1.7 }));
  s.keep(() => {
    const G: Skin = 'x_gestell'; for (const g of [1, -1]) { s.tube([[g * 0.24, Y(0.1), -0.3], [g * 0.3, sh + 0.1, -0.42], [g * 0.37, sh + 0.5, -0.55]], 0.042, WOOD, { skin: G, seg: 6, steps: 5, hatch: 0 }); s.tube([[g * 0.36, sh + 0.46, -0.55], [g * 0.33, sh + 0.05, -0.68], [g * 0.24, Y(0.3), -0.34]], 0.032, WOOD, { skin: G, seg: 6, steps: 5, hatch: 0 }); s.ball([g * 0.37, sh + 0.54, -0.55], [0.055, 0.045, 0.055], BRASS, { skin: G, seg: 7, rows: 4 }); }
    s.tube([[-0.46, sh + 0.47, -0.55], [0, sh + 0.5, -0.55], [0.46, sh + 0.47, -0.55]], (t) => 0.04 * (1 + 0.15 * Math.sin(t * 20)), WOOD, { skin: G, seg: 7, steps: 7, hatch: 0 }); s.tube([[-0.28, Y(0.35), -0.33], [0.28, Y(0.35), -0.33]], 0.03, WOOD, { skin: G, seg: 6, steps: 1, hatch: 0 }); for (const x of [-0.08, 0.08]) s.tube(Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 6) * 2 * PI; return [x, sh + 0.47 + Math.cos(a) * 0.075, -0.55 + Math.sin(a) * 0.072]; }), 0.017, IRON, { skin: G, seg: 4, steps: 8, caps: false, noOcc: true });
    s.at(TOP, [0, 0, 0], 1, () => { bell(s, 'x_glocke', RB, HB); for (const [y, q, w] of [[-0.97, 1.06, 0.034], [-0.42, 0.555, 0.022]] as const) band(s, [0, y * HB, 0], [[-w, RB * q, RB * q], [-w * 0.6, RB * q + 0.018, RB * q + 0.018], [w * 0.6, RB * q + 0.018, RB * q + 0.018], [w, RB * q, RB * q]], SHINE, 'x_glut', 18); s.loft([[-1.0, 0.94], [-0.98, 0.3]].map(([y, q]) => ({ p: [0, y! * HB, 0] as V3, r: RB * q! })), SHINE, { skin: 'x_glut', seg: 12, flat: true, caps: 'end', noOcc: true, line: false }); s.ball([0, -HB * 1.05, 0], [0.06, 0.07, 0.06], IRON, { skin: 'x_glocke', seg: 7, rows: 5, noOcc: true });
      // Tücher: vier überlappende Bahnen, unten mit Seil gebunden, Stroh quillt heraus
      for (let i = 0; i < 4; i++) { const a0 = (i / 4) * 2 * PI - 0.95, K = 'x_tuch' + i, f: Fn = (u, v) => { const a = a0 + u * 1.9, y = lerp(0.03, -1.1, v), q = v < 0.12 ? lerp(0.2, 0.62, v / 0.12) : v < 0.78 ? lerp(0.68, 1.12, (v - 0.12) / 0.66) : lerp(1.12, 0.72, (v - 0.78) / 0.22), r = RB * (q + 0.07) * (1 + 0.07 * Math.sin(a * 9 + v * 3)) + (i % 2) * 0.012; return [Math.sin(a) * r, y * HB, Math.cos(a) * r]; }; s.cloth(f, i % 2 ? LINEN : cloth('#c6b994', '#a99b78', raw), { skin: K, nu: 6, nv: 5, from: [0, -HB / 2, 0], thick: 0.016, crease: 60, noOcc: true, wear: 0.08, shade: (u, v) => 1 + 0.16 * Math.sin((a0 + u * 1.9) * 9 + v * 3) });
        for (const v of [0.42, 0.86]) s.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((u): V3 => { const q = f(0.12 + u * 0.76, v); return [q[0] * 1.06, q[1] + 0.02 * Math.sin(u * 5 + i), q[2] * 1.06]; }), 0.018, ROPE, { skin: K, seg: 5, steps: 6, noOcc: true });
        for (let j = 0; j < 6; j++) { const q = f(0.08 + j * 0.16, 0.97), x = q[0] / RB, z = q[2] / RB, l = 0.07 + 0.09 * hash(i * 9 + j), w = 0.08 * (hash(i + j * 5) - 0.5); s.horn([[q[0] * 0.85, q[1] + 0.05, q[2] * 0.85], [q[0], q[1] - 0.02, q[2]], [q[0] + x * 0.05 + w * z, q[1] - 0.02 - l, q[2] + z * 0.05 - w * x]], 0.018, STRAW, { skin: K, seg: 4, steps: 2, flat: 0.6, taper: 5, noOcc: true }); } } });
    s.tube([[0.12, sh + 0.42, -0.6], RP[0]!, [RP[1]![0], RP[1]![1], RP[1]![2]], RP[2]!], 0.022, ROPE, { skin: ['seil0', 'seil1'], seg: 5, steps: 8, hatch: 1 }); s.ball([RP[2]![0], RP[2]![1] - 0.02, RP[2]![2]], [0.045, 0.06, 0.045], ROPE, { skin: 'seil1', seg: 7, rows: 4 });
    for (const [x, l] of [[-0.3, 0.2], [-0.12, 0.13], [0.2, 0.17]] as const) icicle(s, [x, sh + 0.43, -0.52], [x, sh + 0.43 - l, -0.5], 0.028, FROST, G);
  });
  s.weapon('R', () => clapper(s, 'x_kloeppel'));

  const bend = sway(36, 3, 0.18), chestB = rig.id('chest'), c0 = CLAPPER_TIP - 0.3, TOUCH: V3[] = [[0, 0, c0], [0, -0.22, c0], [0, 0.22, c0], [0.2, 0, c0], [-0.2, 0, c0], [0, 0, CLAPPER_TIP]];
  const extra = (c: ExtraCtx) => {
    const S = c.S, p = phases(c), w = bend(c), fresh = c.act === 'phase', free = c.phase < 2 ? 0 : 1; restHead(c, TOUCH); S.follow(club);
    pose(S, frame, 0, 0, 0, w.x * 0.3, w.y * 0.3, w.z * 0.4); S.follow(ring); const k = bellBlow(c.act, c.act === 'phase' ? c.at : c.u); pose(S, ring, 0, 0, 0, w.x * (1.2 + 1.6 * free) + 0.5 * k + 0.05 * free * Math.sin(c.t * 2.1), 0, w.z * (1.2 + 1.6 * free) + 0.07 * free * Math.sin(c.t * 1.6));
    const late = fresh ? c.at - 1.36 : c.pt - 0.05, off = c.phase < 2 ? 0 : c.pt > 9 && !fresh ? 9 : Math.max(0, late); wraps.forEach((b, i) => { S.follow(b); if (!fling(S, b, WRAP[i]!, off * (1 - 0.08 * i), 4)) tuck(S, b, ring); }); S.follow(light); if (off > 0.12) S.s[light] = 1; else tuck(S, light, ring);
    // Klöppel fliegt beim Anschlagen nach oben und kommt zurück in die Hand
    const f = clapperFlight(c.act, c.u); if (f > 0.99) tuck(S, club, B.wpnR); else if (f > 0) { S.p[club]!.y += f * 3.2; pose(S, club, 0, 0, 0, -f * 5, 0, 0); }
    const out = waxOut(c.clip, c.u); plugs.forEach((b, i) => { S.follow(b); if (!i && out > 0) { if (out > 0.98) tuck(S, b, chestB); else S.p[b]!.copy(S.p[B.wpnL]!); } });
  };
  // Ruhe: stützt sich breit auf den Klöppel, schiebt das Wachs im Ohr zurecht oder rüttelt misstrauisch an der Glocke
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.5) * (c.phase > 1 ? 1.4 : 1); P[C.chest]! += -0.045 * b; P[C.spine]! += 0.015 * b + 0.06 * w; P[C.R + 1]! += 0.015 * b + 0.12 * w; P[C.dR + 1]! += 0.35 * w; P[C.head]! += 0.03 * Math.sin(t * 1.5 - 0.8); P[C.head + 1]! += 0.12 * Math.sin(t * 0.43) * (1 - w);
    if (c.phase > 1) { const k = 1 - 0.5 * w, a = t * 1.9, h = Math.max(0, Math.sin(a)) ** 6; P[C.hip]! += 0.05 * Math.sin(a * 0.5) * k; P[C.hip + 1]! -= 0.05 * k + 0.05 * h; P[C.hipR + 2]! += 0.05 * Math.sin(a * 0.5) * k; P[C.chest]! += 0.12 * h + 0.03; P[C.head]! += 0.14 * h; P[C.head + 1]! += 0.18 * Math.sin(a * 0.5 - 0.6) * k; P[C.head + 2]! += 0.12 * Math.sin(a) * k; P[C.L]! += 0.1 * k; P[C.L + 1]! += 0.12 * k; } // Bei jedem Schwung der Glocke zuckt er zusammen und schüttelt den Kopf frei
    const g = gesture(c, 6, 2.4), q = g.k; if (g.n % 2) { P[C.L]! += -0.04 * q; P[C.L + 1]! += (0.86 + 0.03 * Math.sin(g.u * 44)) * q; P[C.L + 2]! += 0.12 * q; P[C.head + 2]! += 0.24 * q; P[C.head]! += 0.08 * q; P[C.head + 1]! += 0.2 * q; }
    else { P[C.L]! += 0.1 * q; P[C.L + 1]! += 1.05 * q; P[C.L + 2]! -= 0.3 * q; P[C.head + 1]! += 0.8 * q; P[C.chest + 1]! += (0.24 + 0.05 * Math.sin(g.u * 38)) * q; }
  };
  return {
    key: 'belfry_warden', geometry: s.finish(), rig, style: 'maul', height: 2.35, size: 1.04, bound: 3.2, tip: [0, 0, CLAPPER_TIP - 0.1], extra, life, clips: BELFRY_CLIPS, moves: BELFRY_MOVES, dissolve: '#ffe0a0', wind: 0.9, opts: { grip2: 0.32, wide: 0.12, toeOut: 0.3 },
    stance: TORGE,
    gait: { swing: 0.14, swingR: 0.05, sway: 1.5, bob: 1.4, stride: 0.84, lean: 0.7, lift: 0.95 },
  };
}
