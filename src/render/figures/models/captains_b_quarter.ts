/** Ottmar, der Quartiermeister: ein Fass von einem Mann, Pelz über Pelz, jeder mit eigener Mütze: der glatte weiße Hasenmantel (hält leichte Angriffe ab), der zottige Ochsenpelz mit Kapuze (schwere) und die Fuchsjacke mit eingenähten Zeichen (Fähigkeiten); darunter Wollzeug und Hosenträger. Die Reihenfolge wechselt: Jeder Pelz wächst oder schrumpft auf den Platz, an dem er gerade sitzt. Jede Lage hängt an eigenen Knochen und rutscht ihm nach hinten vom Leib, wenn sie verschlissen ist. Rechts der Schlüsselbund, dessen Ring das Kettenglied ist, links die Schöpfkelle. In der zweiten Phase steckt Eis im Fell und im Bart. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import type { Actor } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import { armFrame, boot, cloth, fist, leather, metal } from '../parts/body';
import { limbPaint, shapeOf, visage, type FaceOpt } from '../parts/face';
import { sunMark } from '../parts/gear';
import { tufts } from '../parts/pelt';
import { gesture } from './bosses_gesture';
import { PI, lerp, pelt, tuck, type Fn } from './bosses_b_parts';
import { beard, sleeve, trouser } from './npcs_parts';
import { icicle, shard } from './enemies_d_glacier';
import { ICE } from './wardens_b_kit';
import { DUTY, DUTYL, change, drawTrunk, duty, pointAt, ramp, raw, ring, size, store, sunLink, trunkOf, type Row } from './captains_b_kit';
import { QUARTER_CLIPS, QUARTER_MOVES, keysOut } from './captains_b_quarter_clips';

/** Decke, Zotteln, Futter, Spitzen je Lage; außen → innen */
const FUR: { base: Paint; tones: Paint[]; skin: Paint; tips: Paint }[] = [
  { base: cloth('#5d4a43', '#4a3b38', raw), tones: [cloth('#7a6355', undefined, raw), cloth('#67524a', undefined, raw), cloth('#907763', undefined, raw)], skin: leather('#a98d6b', '#8a7054', raw), tips: cloth('#9c846d', undefined, raw) },
  { base: cloth('#cfcfce', '#b0b3b8', { raw: true, noise: 0.2 }), tones: [cloth('#e2e1dc', undefined, raw), cloth('#c4c6ca', undefined, raw), cloth('#efece4', undefined, raw)], skin: leather('#8f8f96', '#75757e', raw), tips: cloth('#f0ede6', undefined, raw) },
  { base: cloth('#bd7a45', '#9c6238', raw), tones: [cloth('#d0905a', undefined, raw), cloth('#b2703e', undefined, raw), cloth('#dba670', undefined, raw)], skin: leather('#d8c19a', '#b89f78', raw), tips: cloth('#efdfc0', undefined, raw) } ];
const WOOL = cloth('#ddd3bb', '#bfb399', { raw: true, noise: 0.14 }), WOOLD = cloth('#9aa7ad', undefined, raw), PANTS = cloth('#6d7478', '#555c62', raw), HIDE = leather('#8a6748', '#6b4f39', raw), HIDED = leather('#54423a', '#413430', raw), IRON = metal('#8b8f9a', '#6a6e7a', { ...raw, metal: 0.45 }), IROND = metal('#585b68', '#444754', { ...raw, metal: 0.4 }), BRASS = metal('#cda159', '#9f7b42', { ...raw, metal: 0.5 }), WOOD = leather('#a78058', '#80603f', { ...raw, noise: 0.35 }), WURST = leather('#a87258', '#8a5a48', raw), SPOT = cloth('#55565f', undefined, raw), /** Goldfaden, in dem noch etwas Kraft steckt */ SIGN: Paint = { c: '#ffe2a0', raw: true, noise: 0.05, glow: 0.55, ao: false }, HAIR = cloth('#cbbfa8', '#a99c86', { raw: true, noise: 0.14 });
const FACE: FaceOpt = { tone: '#dca78c', deep: '#8f5f56', warm: '#d8846e', iris: '#5b6b78', nose: [0.95, 1.6, 0.1], brow: HAIR, browW: 1.5, browTilt: 0.35, lids: 0.3, age: 0.6, jaw: 1.45, cheek: 1.6, smile: 0.2, lips: '#a9675c', lit: 1.4 };
/** Länge der Schlüssel; der größte zählt als Waffenspitze */ const KEYS = [0.78, 0.6, 0.52, 0.56, 0.46], TIP = 1.02, LADLE = 0.92;
/** Pelze nach ihrer Nummer im Modell: Ochse, Hase, Fuchs */ const KIND = ['fur_heavy', 'fur_light', 'fur_ability'] as const, /** Reihenfolge im Lager, außen zuerst */ FIRST = [1, 0, 2];
/** Halbmesser der drei Plätze (außen → innen) und der Pelze, wie sie gezeichnet sind; liegen nur noch zwei übereinander, braucht der äußere etwas mehr Luft über dem Fell darunter */ const ROOM = [0.7, 0.6, 0.5], DRAWN = [0.78, 0.575, 0.5], AIR = 0.05;
/** Was er noch trägt: Zahl der Pelze + 4 × Nummer des obersten, 0 = keiner. Steht in der Zone, die sein oberster Pelz mitführt, und kommt so auch bei Mitspielern an */
export const layersOf = (a: Actor, s: GameSession): number => { for (const z of s.state.zones) if (z.followId === a.id && z.tags?.includes('fur')) { const n = +(z.tags.find((t) => t.startsWith('layers:'))?.slice(7) ?? 0), k = KIND.indexOf(z.look as (typeof KIND)[number]); return n ? n + 4 * (k < 0 ? FIRST[3 - n]! : k) : 0; } return 3 + 4 * FIRST[0]!; };
const PARTS = ['b', 'h', 'aL', 'aR', 'fL', 'fR', 'k'] as const, HOST = ['chest', 'hips', 'armL', 'armR', 'foreL', 'foreR', 'head'] as const;

export function capQuarter(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.37, legL: 0.35, ankle: 0.11, foot: 0.21, hipW: 0.17, spine: 0.22, chest: 0.3, shW: 0.35, shH: 0.22, neckH: 0.24, neck: 0.04, armU: 0.37, armL: 0.35, head: 0.31 })); rig.pos[3 * 3 + 2] = 0.05; rig.pos[4 * 3 + 2] = 0.1;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, LA = rig.body.armU + rig.body.armL, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]], HUT: V3 = [0, HC[1] + h * 0.3, HC[2] - 0.04]; // Die Augen der Modelldatei sitzen höher als am gezeichneten Kopf
  const L = [0, 1, 2].map((i) => PARTS.map((n, j) => rig.bone(`x_p${i}_${n}`, HOST[j]!, rig.at(HOST[j]!)))), eis = [0, 1, 2].map((i) => rig.bone('x_eis' + i, `x_p${i}_b`, [0, sh, 0])), sign = rig.bone('x_zeichen', 'x_p2_b', rig.at(HOST[0]!)), eisB = rig.bone('x_eisbart', 'head', [0, hd[1], hd[2] + 0.15]);
  const W = rig.at('wpnR'), RP: V3 = [W[0], W[1], W[2] + 0.17], bund = rig.bone('x_bund', 'wpnR', W), keys = KEYS.map((_, i) => rig.bone('x_key' + i, 'x_bund', [RP[0] + (i - 2) * 0.03, RP[1], RP[2] + 0.12]));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.4), 0];

  // ---- darunter: Wollzeug mit Streifen über einem gewaltigen Bauch
  const T: Row[] = [[-0.24, 0.24, 0.22, 0.24], [0, 0.35, 0.36, 0.33], [0.24, 0.4, 0.46, 0.34], [0.45, 0.4, 0.45, 0.33], [0.68, 0.37, 0.35, 0.31], [0.88, 0.33, 0.24, 0.27], [1.0, 0.25, 0.16, 0.2], [1.1, 0.14, 0.12, 0.13]], trunk = trunkOf(Y, T, 0.94); drawTrunk(s, Y, T, WOOL, 0.08);
  for (const t of [0.34, 0.56, 0.78]) s.cloth((u, v) => trunk(u * 2 * PI, t + 0.03 * (0.5 - v), 0.008), WOOLD, { skin: ['chest', 'spine', 'hips'], nu: 16, nv: 1, from: mid, thick: 0.004, noOcc: true, line: false });
  s.both(() => s.cloth((u, v) => { const a = lerp(0.42, PI - 0.36, v), t = 0.24 + 0.86 * Math.sin(v * PI) ** 0.42, q = trunk(a, Math.min(1.06, t), 0.02); return [q[0] * 0.78 + (u - 0.5) * 0.06, q[1] + 0.02, q[2]]; }, HIDED, { skin: ['chest', 'spine', 'hips'], nu: 2, nv: 10, from: [0.1, Y(0.5), 0], thick: 0.014, crease: 55, noOcc: true })); // Hosenträger
  duty(s, (u, v) => { const x = u * 2 - 1, q = trunk(x * 0.7 * (1 - 0.35 * v), lerp(1.0, 0.62, v), 0.03); return q; }, 'chest', mid, { nu: 5, nv: 4, c: [0.5, 0.45], r: [0.18, 0.24] });
  ring(s, [0, Y(0.08), 0.02], [[-0.06, 0.32], [-0.05, 0.4], [0.05, 0.415], [0.06, 0.34]], HIDE, ['hips', 'spine'], { seg: 14, k: 0.95 }); s.plate((u, v) => [(u - 0.5) * 0.15, Y(0.08) + (0.5 - v) * 0.12, 0.405], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.02 });
  for (let i = 0; i < 5; i++) { const a = -0.5 - i * 0.24, x = Math.sin(a) * 0.45, z = 0.02 + Math.cos(a) * 0.43, y = Y(-0.02) - 0.06 * Math.sin((i / 4) * PI); s.loft([[-0.07, 0.012], [-0.055, 0.03], [0, 0.036], [0.055, 0.03], [0.07, 0.012]].map(([d, r]) => ({ p: [x + Math.cos(a) * d!, y, z - Math.sin(a) * d!] as V3, r: r! })), WURST, { skin: 'hips', seg: 7, caps: true, crease: 50, noOcc: true }); } // Würste am Gurt
  // ---- Beine, Arme
  s.both(() => { trouser(s, PANTS, { r: 1.75, baggy: 0.1, to: 0.72 }); boot(s, HIDED, { size: 2.1, shaft: 0.5, sole: IROND, toe: 0.1 }); const a = rig.at('footL'); ring(s, [a[0], a[1] + 0.17, -0.01], [[-0.05, 0.1], [-0.03, 0.15], [0.03, 0.155], [0.05, 0.11]], FUR[1]!.tips, 'shinL', { seg: 10 }); });
  s.both(() => { sleeve(s, WOOL, { r0: 0.145, r1: 0.105, to: 0.9, puff: 0.12, folds: 1.2, lining: WOOLD, cuff: WOOLD, cuffLen: 0.08 }); fist(s, HIDE, { size: 2.1 }); });

  // ---- Kopf: rotwangig, Backenbart, kahler Schädel
  visage(s, FACE); beard(s, HAIR, shapeOf(FACE), { len: h * 0.5, n: 6, rows: 2, w: 1.1, r: 0.05, wide: 1.7, fork: 0.9, moustache: 1.5 }); s.both(() => s.ball([h * 0.37, HC[1] - h * 0.02, HC[2] - 0.03], [0.02, 0.045, 0.03], limbPaint(FACE), { skin: 'head', seg: 6, rows: 4 }));

  // ---- Pelze. `coatOf`: Mantelfläche von der Schulter bis zum Saum, vorn um `open` offen; der Saum schwingt aus
  const coatOf = (i: number, g: number, open: (v: number) => number, y1: number, flare: number): { fn: Fn; skin: Skin } => { const y0 = Y(1.06) + g * 0.35, yb = Y(0.1); return {
    fn: (u, v) => { const o = open(v), a = lerp(o, 2 * PI - o, u), y = lerp(y0, y1, v), t = (y - H) / (sh - H), low = Math.max(0, (yb - y) / Math.max(0.05, yb - y1)), q = trunk(a, Math.max(0.1, Math.min(1.08, t)), g * (0.55 + 0.45 * Math.min(1, v * 5)) + flare * low ** 0.9 + 0.02 * Math.sin(a * 7 + i) * v), top = Math.max(0, 1 - v * 6); return [q[0] * (1 + 0.3 * top * Math.abs(Math.sin(a))), y - 0.02 * Math.cos(a * 5) * v, q[2]]; },
    skin: (_x, y) => { const k = Math.min(1, Math.max(0, (y - Y(0.05)) / (Y(0.6) - Y(0.05)))); return [`x_p${i}_b`, k, `x_p${i}_h`, 1 - k]; } }; };
  const fur = (i: number, f: { fn: Fn; skin: Skin }, o: { rows: number; cols: number; len: number; lift: number; nu: number; nv: number }) => { const F = FUR[i]!; s.cloth(f.fn, F.base, { skin: f.skin, nu: o.nu, nv: o.nv, from: mid, thick: 0.045, crease: 65, edge: F.tips, edgeW: 0.05, hem: F.tips, hemW: 0.07, hatch: 0.1, noOcc: true, inner: 0.7, shade: (u, v) => 1 + 0.08 * Math.sin(u * 37 + v * 9) }); if (o.rows) tufts(s, f, F.tones, { side: -1, rows: o.rows, cols: o.cols, len: o.len, lift: o.lift, v0: 0.1, v1: 0.88, w: 0.75 }); };
  const arms = (i: number, r0: number, r1: number, to: number, cuff: number) => s.both(() => armFrame(s, () => { const F = FUR[i]!, sk: Skin = (_x, y) => { const k = Math.min(1, Math.max(0, (rig.at('armL')[1] - y) / LA / 0.95 * 2.2 - 0.62)); return [`x_p${i}_aL`, 1 - k, `x_p${i}_fL`, k]; }; s.loft([[-0.1, 0.5], [0.0, 0.92], [0.12, 1.05], [0.35, 1], [0.6, 1.02], [0.86, 1], [1, 0.98]].map(([t, k]) => ({ p: [0.0, -t! * to * LA + 0.03, 0] as V3, r: lerp(r0, r1, Math.max(0, t!)) * k!, f: (a: number) => 1 + 0.035 * Math.sin(a * 7 + t! * 20) })), F.base, { skin: sk, seg: 9, caps: 'start', crease: 62, noOcc: true, hatch: 0.2 });
    s.loft([[-cuff, 0.7], [-cuff * 0.75, 1.18], [0, 1.28], [cuff * 0.5, 1.16], [cuff * 0.55, 0.6]].map(([d, k]) => ({ p: [0, -to * LA + 0.03 - d!, 0] as V3, r: r1 * k!, f: (a: number) => 1 + 0.06 * Math.sin(a * 6) })), F.tips, { skin: sk, seg: 11, crease: 60, noOcc: true });
    const arm: Fn = (u, v) => { const a = u * 2 * PI, t = v * to, r = lerp(r0, r1, v) * 1.0; return [Math.cos(a) * r, -t * LA + 0.03, Math.sin(a) * r]; }; if (!i) tufts(s, { fn: arm, skin: sk }, F.tones, { side: 1, rows: 3, cols: 7, len: 0.32, lift: 0.028, v0: 0.05, v1: 0.72, w: 0.8 }); }));
  // Fuchsjacke
  s.keep(() => {
    { const f = coatOf(2, 0.045, (v) => lerp(0.3, 0.2, v), Y(-0.05), 0.05); fur(2, f, { rows: 3, cols: 14, len: 0.24, lift: 0.022, nu: 18, nv: 5 }); arms(2, 0.165, 0.128, 0.62, 0.05); pelt(s, FUR[2]!.base, FUR[2]!.tips, { a0: 0.4, a1: 2 * PI - 0.4, r: [0.17, 0.15], y: sh + 0.1, z: 0.03, rows: 2, n: 9, len: 0.15, w: 0.05, skin: 'x_p2_b', step: [0.05, 0.035] });
      for (const [u, v, k] of [[0.12, 0.5, 1], [0.34, 0.42, 1.25], [0.5, 0.62, 1.5], [0.66, 0.42, 1.25], [0.88, 0.5, 1]] as const) { sunMark(s, { fn: f.fn, skin: 'x_zeichen' }, [u, v], [0.034 * k, 0.085 * k], SIGN, { n: 6, star: true, ray: 1.9, from: mid, lift: 0.036 }); } // eingenähte Zeichen
      for (const t of [0.6, 0.36]) { const a = trunk(0.3, t, 0.09), b = trunk(-0.3, t, 0.09); s.tube([[a[0], a[1], a[2]], [0, a[1] - 0.012, a[2] + 0.035], [b[0], b[1], b[2]]], 0.02, HIDED, { skin: 'x_p2_b', seg: 5, steps: 3, noOcc: true }); s.ball([0.02, a[1] - 0.01, a[2] + 0.045], [0.04, 0.02, 0.02], WOOD, { skin: 'x_p2_b', seg: 6, rows: 3, noOcc: true }); }
      cap(s, 'x_p2_k', HUT, h, 1.13, 0.3, FUR[2]!, { flaps: true }); s.horn([[0, HC[1] + h * 0.3, HC[2] - h * 0.5], [0.09, HC[1] + 0.02, HC[2] - h * 0.95], [0.17, sh - 0.04, HC[2] - h * 1.15], [0.2, sh - 0.24, HC[2] - h * 1.0]], 0.09, FUR[2]!.tones[0]!, { skin: 'x_p2_k', seg: 7, steps: 7, taper: 3.4 }); s.horn([[0.18, sh - 0.12, HC[2] - h * 1.12], [0.21, sh - 0.27, HC[2] - h * 0.98]], 0.075, FUR[2]!.tips, { skin: 'x_p2_k', seg: 7, steps: 3, taper: 1.4 }); } // Fuchsschwanz an der Mütze
  });
  // Hasenmantel: glatt und dicht, mit dunklen Schwanzspitzen wie Hermelin
  s.keep(() => {
    { const f = coatOf(1, 0.12, (v) => lerp(0.5, 0.4, v), 0.42, 0.12); fur(1, f, { rows: 0, cols: 17, len: 0.18, lift: 0.024, nu: 20, nv: 7 }); arms(1, 0.198, 0.158, 0.8, 0.055);
      for (const [u, v] of [[0.13, 0.36], [0.27, 0.52], [0.4, 0.36], [0.56, 0.52], [0.7, 0.36], [0.86, 0.52], [0.2, 0.76], [0.48, 0.78], [0.78, 0.76]] as const) s.patch(f.fn, [u, v], [[u - 0.018, v - 0.05], [u + 0.018, v - 0.05], [u + 0.012, v + 0.03], [u, v + 0.075], [u - 0.012, v + 0.03]], SPOT, { skin: f.skin, from: mid, lift: 0.014 });
      pelt(s, FUR[1]!.base, FUR[1]!.tips, { a0: 0.6, a1: 2 * PI - 0.6, r: [0.23, 0.2], y: sh + 0.13, z: 0.02, rows: 2, n: 12, len: 0.17, w: 0.06, skin: 'x_p1_b', step: [0.06, 0.045] }); cap(s, 'x_p1_k', HUT, h, 1.3, 0.62, FUR[1]!, { tall: true }); }
  });
  // Ochsenpelz: bis zum Boden, über den Armen wie ein Umhang, Kapuze mit Hörnerstummeln
  s.keep(() => {
    { const f = coatOf(0, 0.2, (v) => lerp(0.86, 0.74, v), 0.16, 0.2), wide: Fn = (u, v) => { const q = f.fn(u, v), o = lerp(0.86, 0.74, v), a = lerp(o, 2 * PI - o, u), sd = Math.abs(Math.sin(a)) ** 1.5, k = Math.sin(Math.min(1, v * 3) * PI * 0.5) * (1 - 0.35 * v); return [q[0] + Math.sign(Math.sin(a)) * 0.11 * sd * k, q[1] + 0.03 * sd * k, q[2]]; }; fur(0, { fn: wide, skin: f.skin }, { rows: 6, cols: 16, len: 0.21, lift: 0.05, nu: 20, nv: 7 });
      pelt(s, FUR[0]!.tones[1]!, FUR[0]!.tips, { a0: 0.8, a1: 2 * PI - 0.8, r: [0.3, 0.26], y: sh + 0.15, z: 0.0, rows: 3, n: 10, len: 0.26, w: 0.12, skin: 'x_p0_b', step: [0.075, 0.055] });
      const k = 'x_p0_k', hood: Fn = (u, v) => { const a = lerp(0.82, 2 * PI - 0.82, u), e = lerp(1.5, -0.75, v), c = Math.cos(e), r = h * 0.68; return [Math.sin(a) * c * r, HC[1] + 0.05 + Math.sin(e) * h * 0.8, HC[2] - 0.05 + Math.cos(a) * c * r * 1.15 + 0.07 * (0.5 + 0.5 * Math.cos(a)) * c]; }; s.cloth(hood, FUR[0]!.base, { skin: k, nu: 15, nv: 6, from: [0, HC[1], HC[2] - 0.05], thick: 0.05, crease: 62, edge: FUR[0]!.tips, edgeW: 0.06, noOcc: true, inner: 0.55 }); tufts(s, { fn: hood, skin: k }, FUR[0]!.tones, { side: -1, rows: 5, cols: 13, len: 0.24, lift: 0.045, v0: 0.05, v1: 0.8, w: 0.8 });
      s.both(() => { s.horn([[h * 0.5, HC[1] + h * 0.52, HC[2] - 0.02], [h * 0.86, HC[1] + h * 0.6, HC[2] + 0.02], [h * 1.05, HC[1] + h * 0.88, HC[2] + 0.09]], 0.07, WOOL, { skin: k, seg: 7, steps: 6, taper: 1.9, ribs: 0.05 }); });
      duty(s, (u, v) => { const a = lerp(0.95, 2.1, u), q = wide(((a - 0.84) / (2 * PI - 1.68)), lerp(0.05, 0.24, v)); return [q[0] * 1.1, q[1] + 0.06 - 0.02 * v, q[2] * 1.1]; }, 'x_p0_b', [0, sh - 0.15, 0], { nu: 5, nv: 4, inner: true, thick: 0.028, r: [0.17, 0.24], c: [0.5, 0.5] });
      s.tube([[-0.36, sh - 0.06, 0.24], [-0.16, sh - 0.14, 0.42], [0.1, sh - 0.14, 0.44], [0.33, sh - 0.05, 0.3]], 0.026, BRASS, { skin: 'x_p0_b', seg: 6, steps: 7, noOcc: true }); for (const m of [1, -1]) s.ball([m * 0.35, sh - 0.05, 0.27], [0.055, 0.055, 0.03], BRASS, { skin: 'x_p0_b', seg: 8, rows: 4, noOcc: true }); }
  });

  // ---- Eis im Fell und im Bart
  s.keep(() => {
    for (const [i, g] of [[0, 0.34], [1, 0.16], [2, 0.06]] as const) for (const [a, t, l] of [[1.3, 1.0, 0.36], [-1.35, 0.98, 0.42], [2.2, 0.92, 0.32], [-2.4, 0.9, 0.36], [3.1, 0.8, 0.34]] as const) { const q = trunk(a, t, g), k = i ? 0.8 : 1; shard(s, [q[0] * 0.95, q[1] - 0.02, q[2] * 0.95], [Math.sin(a) * 0.8, 0.8, Math.cos(a) * 0.8], l * k, [0.08 * k, 0.065 * k], ICE, 'x_eis' + i, { seed: a * 5 + i, sides: 5, tip: 0.5 }); }
    for (const [x, l] of [[-0.13, 0.14], [-0.07, 0.22], [0.0, 0.17], [0.06, 0.26], [0.12, 0.15]] as const) icicle(s, [x, hd[1] + 0.01, hd[2] + 0.2 - Math.abs(x) * 0.4], [x * 1.1, hd[1] - l, hd[2] + 0.23 - Math.abs(x) * 0.3], 0.03, ICE, 'x_eisbart');
  });

  // ---- Schlüsselbund: Das Kettenglied ist der Ring, fünf Schlüssel hängen daran
  s.keep(() => {
    s.at([W[0], W[1], W[2] + 0.12], [PI / 2, 0, 0], 1, () => sunLink(s, [0, 0, 0], [0, 0, 0], 0.13, 0.185, 0.034, 'x_bund')); KEYS.forEach((l, i) => key(s, rig.at('x_key' + i), l, i ? (i % 2 ? IRON : BRASS) : IRON, i ? IROND : BRASS, 'x_key' + i, i));
  });
  // ---- Schöpfkelle links
  s.weapon('L', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.3, 0], [0.008, 0.1, 0], [0, 0.55, 0], [0, 0.78, 0]], (t) => 0.034 - 0.006 * t, WOOD, { ...o, seg: 7, steps: 7, hatch: 0 }); for (const [a, b, p] of [[-0.12, 0.1, HIDE], [0.62, 0.7, IROND]] as const) s.loft([[a - 0.01, 0.028], [a, 0.045], [b, 0.045], [b + 0.01, 0.028]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), p, { ...o, seg: 7, caps: true, crease: 30 }); s.tube([[0, -0.3, 0], [-0.04, -0.37, 0], [-0.09, -0.34, 0]], 0.022, IRON, { ...o, seg: 5, steps: 4 });
    const prof: [number, number][] = [[0.15, 0.04], [0.13, 0.12], [0.06, 0.175], [-0.02, 0.19]]; s.loft(prof.map(([x, r]) => ({ p: [x, LADLE, 0] as V3, r })), IRON, { ...o, seg: 12, caps: 'start', crease: 40 }); s.loft(prof.map(([x, r]) => ({ p: [x - 0.022, LADLE, 0] as V3, r: r * 0.92 })), IROND, { ...o, seg: 10, inner: 'only', caps: 'start', crease: 50, line: false }); s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return [-0.022, LADLE + Math.cos(a) * 0.192, Math.sin(a) * 0.192]; }), 0.02, IRON, { ...o, seg: 5, steps: 13, caps: false }); });

  const mem = store(() => ({ n: -1, ord: [] as number[], off: [9, 9, 9], on: [9, 9, 9], k: [1, 1, 1], hip: [0, 0, 0, NaN] as [number, number, number, number], lag: [0, 0, 0, 0] as [number, number, number, number] })), piv = new THREE.Vector3(), rel = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), z = new THREE.Vector3(), side = new THREE.Vector3(), to = new THREE.Vector3();
  const extra = (c: ExtraCtx) => {
    const S = c.S, m = mem(S), sig = Number.isFinite(c.sig) ? c.sig : c.phase > 3 ? 0 : 4 - c.phase + 4 * FIRST[c.phase - 1]!, n = sig % 4, top = (sig - n) / 4, fresh = m.n < 0;
    // Reihenfolge mitführen: Der oberste ist bekannt, darunter liegt, was noch nicht gefallen ist
    if (fresh || n > m.n) { const had = m.ord; m.ord = [top, ...FIRST.filter((i) => i !== top)].slice(0, 3); if (n < 3) m.ord = [top, ...FIRST.filter((i) => i !== top).slice(3 - n)].slice(0, n); if (!fresh) m.ord.forEach((i, j) => { if (!had.includes(i)) m.on[i] = -0.16 * (m.ord.length - 1 - j); }); }
    while (m.ord.length > n) { const i = m.ord.shift()!; m.off[i] = 0; } if (n && m.ord[0] !== top) { if (!m.ord.includes(top)) m.ord.pop(); m.ord = [top, ...m.ord.filter((i) => i !== top)].slice(0, n); } m.n = n;
    // Die schweren Säume eilen Schritt und Schlag nach und pendeln aus; alle Lagen gemeinsam, die äußerste am weitesten
    { const p = S.p[B.hips]!, h = m.hip, l = m.lag, dt = Math.min(0.033, c.dt), hold = (x: number, r: number) => Math.max(-r, Math.min(r, x)); if (dt > 1e-4) { const still = Number.isNaN(h[3]), vx = still ? 0 : (p.x - h[0]) / dt, vy = still ? 0 : (p.y - h[1]) / dt, vz = still ? 0 : (p.z - h[2]) / dt; h[0] = p.x; h[1] = p.y; h[2] = p.z; h[3] = 0;
      const ax = hold(vz * 0.16 + vy * 0.1 + 0.05 * c.speed, 0.15), az = hold(-vx * 0.2, 0.12); l[2] += (70 * (ax - l[0]) - 5.5 * l[2]) * dt; l[3] += (70 * (az - l[1]) - 5.5 * l[3]) * dt; l[0] = hold(l[0] + l[2] * dt, 0.17); l[1] = hold(l[1] + l[3] * dt, 0.14); } }
    for (let i = 0; i < 3; i++) { m.off[i]! += c.dt; m.on[i]! += c.dt; const slot = m.ord.indexOf(i), worn = slot >= 0, ids = L[i]!; if (worn) { const g = (ROOM[3 - n + slot]! + (n === 2 && !slot ? AIR : 0)) / DRAWN[i]!; m.k[i] = fresh || m.on[i]! < 0.05 ? g : m.k[i]! + (g - m.k[i]!) * (1 - Math.exp(-7 * c.dt)); } for (const id of ids) S.s[id] = m.k[i]!; S.s[ids[6]!] = m.k[i]! ** 0.6; const kk = m.k[i]!; /* Mützen wachsen weniger */ piv.copy(S.p[ids[0]!]!);
      if (worn) S.q[ids[1]!]!.premultiply(q.setFromEuler(e.set(m.lag[0] * (1 - 0.12 * slot), 0, m.lag[1] * (1 - 0.12 * slot))));
      if (worn) { const t = m.on[i]!; if (t < 0) for (const id of ids) tuck(S, id, B.chest); else if (t < 0.5) { const k = ramp(t, 0, 0.42), g = 1 + 0.12 * Math.sin(ramp(t, 0.3, 0.5) * PI); for (const id of ids) { rel.copy(S.p[id]!).sub(piv).multiplyScalar(0.7 + 0.3 * k); S.p[id]!.copy(piv).add(rel); S.p[id]!.y += 1.1 * (1 - k); S.p[id]!.z -= 0.3 * (1 - k); S.s[id] = (0.55 + 0.45 * k) * g * kk; } } }
      else { const t = m.off[i]!, GONE = 1.35; if (t > GONE) { for (const id of ids) tuck(S, id, B.chest); } else if (t > 0) { // rutscht von den Schultern, kippt nach hinten, fällt zusammen und vergeht
        const f = Math.min(1, t / 0.62), slip = ramp(t, 0, 0.3), fall = f * f, end = 1 - ramp(t, GONE - 0.35, GONE); q.setFromEuler(e.set(-1.45 * fall, 0.25 * fall * (i - 1), 0)); to.set(piv.x + 0.12 * (i - 1) * fall, lerp(piv.y - 0.08 * slip, 0.2, fall), piv.z - 0.3 * slip - 0.95 * fall);
        for (const id of ids) { rel.copy(S.p[id]!).sub(piv).applyQuaternion(q); rel.y *= 1 - 0.75 * ramp(t, 0.5, 0.75); rel.multiplyScalar(end); S.p[id]!.copy(to).add(rel); S.q[id]!.premultiply(q); S.s[id] = Math.max(0.001, (1 + 0.1 * slip * (1 - fall)) * end * kk); } } }
      S.follow(eis[i]!); size(S, eis[i]!, S.s[ids[0]!]! < 0.05 ? 0 : (c.phase > 1 ? change(c, 1.2 + 0.12 * i, 0.3) : 0) * S.s[ids[0]!]! * (slot <= 0 ? 1 : 0), B.chest); }
    // Die Zeichen stehen vom Fell ab: Unter einem zweiten Pelz stächen sie hindurch
    S.follow(sign); S.s[sign] = m.ord.indexOf(2) > 0 ? 0.001 : S.s[L[2]![0]!]!;
    size(S, eisB, change(c, 1.6, 0.3), B.head);
    // Bund: hängt am Ring und schleudert im Schwung in Waffenrichtung hinaus
    S.follow(bund); z.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!); side.set(1, 0, 0).applyQuaternion(S.q[B.wpnR]!); const out = keysOut(c.clip, c.act, c.u), jig = Math.min(1, c.speed * 2); keys.forEach((id, i) => { S.follow(id); const a = (i - 2) * 0.2, w = 0.09 * Math.sin(c.t * (2.1 + i * 0.3) + i * 1.7) + jig * 0.2 * Math.sin(c.t * 11 + i * 2); to.set(a * 0.9 + w, -1, 0.22 + 0.1 * Math.sin(i * 2.2) + w * 0.6).lerp(rel.copy(z).addScaledVector(side, a * 0.8 + w * 0.3), out); if (S.p[id]!.y + to.y * KEYS[i]! < 0.03) to.y = (0.03 - S.p[id]!.y) / KEYS[i]!; to.add(S.p[id]!); pointAt(S, id, to, side); });
  };
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t, bare = c.sig === 0; if (bare) { const k = c.clip ? 0.4 : 1; P[C.chest]! += Math.sin(t * 43) * 0.02 * k; P[C.head]! += Math.sin(t * 49 + 1) * 0.03 * k; P[C.hip]! += Math.sin(t * 37) * 0.006 * k; P[C.R]! += Math.sin(t * 47) * 0.01 * k; } if (c.clip) return;
    if (bare) { P[C.L]! -= 0.44; P[C.L + 1]! += 0.22; P[C.R]! += 0.2; P[C.R + 1]! += 0.1; P[C.chest]! += 0.16; P[C.head]! += 0.1; P[C.fR]! += 0.06; P[C.fL]! -= 0.06; } // klemmt die Arme vor den Leib
    const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.6); P[C.chest]! += -0.04 * b; P[C.spine]! += 0.02 * b; P[C.R + 1]! += 0.02 * b; P[C.L + 1]! += 0.02 * b; P[C.hipR + 2]! += 0.035 * Math.sin(t * 0.8) * (1 - w);
    const g = gesture(c, 5.3, 2.4), q1 = g.k; if (bare) return; if (g.n % 3 === 0) { P[C.R + 1]! += 0.62 * q1; P[C.R]! += 0.16 * q1; P[C.head]! += 0.05 * q1; P[C.head + 1]! -= 0.3 * q1; P[C.R + 2]! += 0.06 * Math.sin(g.u * 34) * q1; P[C.R + 1]! += 0.05 * Math.abs(Math.sin(g.u * 17)) * q1; } // zählt die Schlüssel vor der Nase
    else if (g.n % 3 === 1) { P[C.L]! -= 0.3 * q1; P[C.L + 1]! += 0.5 * q1; P[C.L + 2]! -= 0.02 * q1; P[C.dL]! -= 0.5 * q1; P[C.dL + 1]! += 0.4 * q1; P[C.dL + 2]! -= 1.1 * q1; P[C.head]! += 0.16 * q1 + 0.1 * Math.sin(g.u * 26) * q1; } // kostet aus der Kelle
    else { P[C.chest]! += 0.14 * q1; P[C.head]! += 0.3 * q1; P[C.L]! -= 0.2 * q1; P[C.L + 1]! += 0.05 * q1; P[C.hip + 1]! += 0.02 * Math.sin(g.u * 24) * q1; P[C.chest + 2]! += 0.1 * Math.sin(g.u * 12) * q1; } // schüttelt sich die Pelze zurecht
  };
  return {
    key: 'cap_quarter', geometry: s.finish(), rig, style: 'maul', height: 1.95, size: 1.06, bound: 3, tip: [0, 0, TIP], extra, life, sense: layersOf, clips: QUARTER_CLIPS, moves: QUARTER_MOVES, dissolve: '#cfe3f2', wind: 0.5, opts: { grip2: -0.3, wide: 0.12, toeOut: 0.36 },
    stance: { hip: [0, -0.06, 0], hipR: [0.0, 0.08, 0.02], spine: [0.02, 0, 0], chest: [0.02, -0.04, -0.02], head: [-0.06, 0, 0.03], R: [-0.6, -0.5, 0.5], dR: [-0.2, -0.1, 0.96], L: [0.62, -0.46, 0.5], dL: [0.1, 0.75, 0.62], two: 0, fR: [-0.08, 0, -0.04], fL: [0.08, 0, 0.1] },
    gait: { swing: 0.1, swingR: 0.08, sway: 1.8, bob: 1.2, stride: 0.75, lean: 0.5, lift: 0.85 },
  };
}
/** Pelzmütze: Krempe aus Fell, Kopfteil, wahlweise hoch oder mit Ohrenklappen */
function cap(s: Sculpt, sk: string, c: V3, h: number, k: number, up: number, F: (typeof FUR)[number], o: { flaps?: boolean; tall?: boolean }) {
  const y = c[1] + h * (o.tall ? 0.36 : 0.24), z = c[2] - 0.01, r = (q: number): [number, number] => [h * 0.44 * k * q, h * 0.52 * k * q], fuzz = (a: number) => 1 + 0.045 * Math.sin(a * 9);
  s.loft([[-0.1, 0.92], [0.0, 1.0], [up * 0.7, o.tall ? 1.12 : 0.94], [up, o.tall ? 1.02 : 0.7], [up + 0.09, o.tall ? 0.6 : 0.3], [up + 0.11, 0.05]].map(([t, q]) => ({ p: [0, y + t! * h, z] as V3, r: r(q!), f: fuzz })), o.tall ? F.tones[0]! : F.skin, { skin: sk, seg: 14, flat: true, caps: 'end', crease: 58, noOcc: true });
  s.loft([[-0.2, 1.0], [-0.17, 1.17], [0.06, 1.24], [0.16, 1.14], [0.17, 0.98]].map(([t, q]) => ({ p: [0, y + t! * h, z] as V3, r: r(q!), f: fuzz })), F.tips, { skin: sk, seg: 16, flat: true, crease: 58, noOcc: true });
  if (o.flaps) s.both(() => s.cloth((u, v) => { const a = lerp(1.05, 2.05, u), q = 1.12 + 0.06 * v; return [Math.sin(a) * h * 0.44 * k * q, y - 0.1 * h - v * h * 0.72, z + Math.cos(a) * h * 0.52 * k * q]; }, F.tones[0]!, { skin: sk, nu: 4, nv: 3, from: c, thick: 0.03, crease: 60, hem: F.tips, hemW: 0.2, noOcc: true }));
}
/** Schlüssel: hängt vom Ring nach unten, Bart am Ende; i wechselt die Form der Reide */
function key(s: Sculpt, p: V3, l: number, m: Paint, bow: Paint, sk: string, i: number) {
  const o = { skin: sk, noOcc: true } as const, w = 0.02 + l * 0.026, rb = 0.05 + l * 0.055; s.at(p, [0, i * 0.5 - 1, 0], 1, () => {
    s.tube(Array.from({ length: 11 }, (_, k): V3 => { const a = (k / 10) * 2 * PI, q = i % 2 ? 1 + 0.18 * Math.cos(a * 3) : 1; return [Math.sin(a) * rb * q, -rb + Math.cos(a) * rb * q + 0.02, 0]; }), w * 0.8, bow, { ...o, seg: 4, steps: 10, caps: false }); s.tube([[0, -rb * 1.9, 0], [0, -l, 0]], w, m, { ...o, seg: 6, steps: 1 }); s.loft([[-0.02, 0.8], [-0.015, 1.6], [0.015, 1.6], [0.02, 0.8]].map(([d, q]) => ({ p: [0, -rb * 2.2 + d!, 0] as V3, r: w * q! })), bow, { ...o, seg: 7, flat: true, crease: 28 });
    const bl = 0.09 + l * 0.12, bh = 0.07 + l * 0.12; for (const [a, b, q] of [[0, 0.36, 1], [0.46, 0.7, 0.72], [0.78, 1, 0.95]] as const) s.loft([[-l + bh * a, 1], [-l + bh * b, 1]].map(([y]) => ({ p: [bl * q * 0.5, y!, 0] as V3, r: [bl * q * 0.5, w * 0.62] as [number, number], n: 8 })), m, { ...o, seg: 8, flat: true, caps: true, crease: 20 }); });
}
void DUTY; void DUTYL;
