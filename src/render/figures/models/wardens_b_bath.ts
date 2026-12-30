/** Wiebke, die Badewächterin: kräftige Frau in Lederschürze und Holzschuhen, das rote Haar hochgesteckt und voller Eiszapfen. In der Rechten die kupferne Schöpfkelle, groß wie ein Ruder, am linken Arm der Eimer mit dem leuchtenden Beckenwasser. In der zweiten Phase gießt sie ihn sich über den Kopf und trägt das Eis als Panzer. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, boot, cloth, fist, foreFrame, glow, hairCap, leather, leg, lock, metal } from '../parts/body';
import { limbPaint, visage, type FaceOpt } from '../parts/face';
import { chainSkin, sash, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, lerp, tuck, type Fn } from './bosses_b_parts';
import { armBand, hoop, sleeve } from './npcs_parts';
import { icicle, shard } from './enemies_d_glacier';
import { ICE, change, drawTrunk, hanging, raw, ramp, ring, rollWeapon, size, store, trunkOf, type Row } from './wardens_b_kit';
import { WIEBKE, BATH_CLIPS, BATH_MOVES, bucketTip, bucketFull, ladleFull } from './wardens_b_bath_clips';
import { gowned } from './force_kit';


const GOWN = cloth('#4f8087', '#386067', raw), GOWNL = cloth('#8fb5b4', undefined, raw), LINEN = cloth('#d9d2bd', '#bdb49e', { raw: true, noise: 0.12 }), HIDE = leather('#94694a', '#6d4a38', raw), HIDED = leather('#5e4438', '#4a362f', raw), COPPER = metal('#c98a5c', '#99603f', { ...raw, metal: 0.45 }), COPPERD = metal('#8a5a42', '#5f3e33', { ...raw, metal: 0.35 }), WOOD = leather('#b08c62', '#8a6844', { ...raw, noise: 0.35 }), IRON = metal('#78828e', '#58616e', { ...raw, metal: 0.35 });
const HAIR = cloth('#a4644c', '#7c4638', { raw: true, noise: 0.14 }), CORAL = cloth('#c98873', '#a96a5a', raw), WATER = glow('#5cc4e4', 0.85, '#b6ecf6'), FOAM = glow('#c4f0f8', 0.8);
const FACE: FaceOpt = { tone: '#d9ab90', deep: '#8d5f56', warm: '#d58a72', iris: '#3f6a70', nose: [0.95, 1.15, 0.1], brow: cloth('#8a4a30'), browW: 1.35, browTilt: 0.35, lids: 0.35, age: 0.5, jaw: 1.2, cheek: 1.35, smile: -0.5, lips: '#a9675c', lit: 1.4 };
/** Mitte der Kelle entlang des Stiels */ const TIP = 1.2;
const R = 0.27;

/** Schöpfkelle im Waffenrahmen: +Y zur Schale, Öffnung nach −X */
function ladle(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const, prof: [number, number][] = [[0.23, 0.06], [0.2, 0.16], [0.12, 0.24], [0.02, R], [-0.06, R * 1.02]];
  s.tube([[0.0, -0.62, 0], [-0.012, -0.1, 0.004], [0.006, 0.45, -0.004], [-0.01, 0.95, 0]], (t) => 0.036 * (1 + 0.05 * Math.sin(t * 19)), WOOD, { ...o, seg: 7, steps: 9, hatch: 0 });
  for (const [a, b, p] of [[-0.66, -0.56, COPPERD], [-0.12, 0.13, HIDE], [0.5, 0.56, COPPERD], [0.78, 0.96, COPPER]] as const) s.loft([[a - 0.01, 0.034], [a, 0.05], [b, 0.05], [b + 0.01, 0.034]].map(([y, r]) => ({ p: [-0.004, y!, 0] as V3, r: r! })), p, { ...o, seg: 7, crease: 30, caps: true });
  // Schale: getriebenes Kupfer mit dickem Rand, innen dunkel; Ausguss links
  const bowl = (g: number, r: number) => prof.map(([x, q]) => ({ p: [x + g, TIP, 0] as V3, r: [q * r, q * r] as [number, number] }));
  s.loft(bowl(0, 1), COPPER, { ...o, seg: 14, caps: 'start', crease: 40, hatch: 1.3, shade: (a, v) => 0.95 + 0.12 * Math.sin(a * 9) * v }); s.loft(bowl(-0.02, 0.94), COPPERD, { ...o, seg: 12, inner: 'only', caps: 'start', crease: 50, line: false });
  s.tube(Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * 2 * PI; return [-0.065 - 0.03 * Math.exp(-(((a - PI) / 0.4) ** 2)), TIP + Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03]; }), 0.024, COPPER, { ...o, seg: 5, steps: 18, caps: false });
  for (const z of [-0.09, 0.09]) s.tube([[-0.0, 0.84, z * 0.3], [0.05, 0.93, z], [0.03, 1.0, z * 1.5]], 0.022, COPPER, { ...o, seg: 5, steps: 4 }); // Laschen am Stiel
  for (const [z, y, l] of [[0.16, 1.4, 0.1], [-0.05, 1.47, 0.14], [-0.2, 1.36, 0.08]] as const) icicle(s, [0.0, y - 0.02, z], [0.03 + l, y + 0.03, z * 1.05], 0.026, ICE, k);
}
/** Eimer: hängt mit dem Bügel im Ursprung */
function bucket(s: Sculpt, p: V3, k: string) {
  s.at(p, [0, 0, 0], 1, () => { const o = { skin: k, noOcc: true } as const, r = (y: number) => lerp(0.15, 0.205, (y + 0.56) / 0.34);
    s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = lerp(-PI / 2, PI / 2, i / 8); return [Math.sin(a) * 0.205, -0.24 + Math.cos(a) * 0.24, 0]; }), 0.014, IRON, { ...o, seg: 5, steps: 10 });
    s.loft([-0.56, -0.54, -0.4, -0.24, -0.22].map((y) => ({ p: [0, y, 0] as V3, r: r(y), f: (a: number) => 1 + 0.02 * Math.cos(a * 12) })), WOOD, { ...o, seg: 12, flat: true, caps: 'start', crease: 40, hatch: 0, shade: (a) => 0.92 + 0.16 * Math.cos(a * 12) });
    s.loft([[-0.22, 1.02], [-0.23, 0.86], [-0.3, 0.84]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: 0.2 * q! })), HIDED, { ...o, seg: 12, flat: true, inner: 'only', caps: 'end', line: false });
    for (const y of [-0.49, -0.3]) ring(s, [0, y, 0], [[-0.024, r(y) - 0.01], [-0.02, r(y) + 0.014], [0.02, r(y) + 0.018], [0.024, r(y) - 0.008]], COPPER, k, { seg: 12 });
    for (const m of [1, -1]) s.ball([m * 0.205, -0.25, 0], [0.026, 0.036, 0.036], COPPERD, { ...o, seg: 6, rows: 4 }); });
}
/** Wasserfläche mit Schollen, eigener Knochen, damit sie sich leeren kann */
const surfaceOf = (s: Sculpt, p: V3, r: number, k: string) => { s.loft([[-0.03, 0.9], [0.0, 1], [0.012, 0.7], [0.016, 0.1]].map(([y, q]) => ({ p: [p[0], p[1] + y!, p[2]] as V3, r: r * q!, f: (a: number) => 1 + 0.03 * Math.sin(a * 5) })), WATER, { skin: k, seg: 12, flat: true, caps: true, noOcc: true, line: false }); for (const [x, z, q] of [[0.3, 0.25, 0.36], [-0.42, 0.1, 0.3], [0.05, -0.45, 0.33]] as const) shard(s, [p[0] + x * r, p[1] - 0.02, p[2] + z * r], [0.2 * x, 1, 0.3], r * 0.42, [r * q, r * q * 0.8], ICE, k, { seed: x * 9 + 3, sides: 5, tip: 0.2 }); };

const SKIRTED_CLIPS = gowned(BATH_CLIPS), SKIRTED = gowned(BATH_MOVES);
export function bathWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.39, ankle: 0.11, foot: 0.2, hipW: 0.15, spine: 0.18, chest: 0.26, shW: 0.31, shH: 0.23, neckH: 0.27, neck: 0.07, armU: 0.37, armL: 0.36, head: 0.31 })); rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.07;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]];
  const gown = { y0: Y(0.22), y1: 0.3, r0: [0.3, 0.27] as [number, number], r1: [0.52, 0.5] as [number, number], n: 8, segs: 2, name: 'rock' }, gn = skirtChains(rig, { ...gown, stiff: 0.1, gravity: 8, drag: 4, pad: 0.08 });
  const TW: V3[] = [[0.34, sh + 0.12, 0.14], [0.36, sh - 0.12, 0.3], [0.36, sh - 0.46, 0.34]]; rig.chain('tuch', 'chest', TW, { stiff: 0.07, gravity: 7, drag: 3, pad: 0.06, radial: [0.3, 0, 1] });
  const TB: V3[] = [[0.34, sh + 0.12, -0.12], [0.35, sh - 0.14, -0.3], [0.34, sh - 0.5, -0.33]]; rig.chain('tuchb', 'chest', TB, { stiff: 0.07, gravity: 7, drag: 3, pad: 0.06, radial: [0.3, 0, -1] });
  rig.chain('zopf', 'head', [0.1, -0.2, -0.5].map((y, i): V3 => [0, hd[1] + h * y, hd[2] - h * (0.6 + 0.05 * i)]), { hair: true, stiff: 0.07, gravity: 8, drag: 2.6, pad: 0.04, radial: [0, 0, -1] }); // hängt nur im Netz der Modelldatei
  const hand = rig.at('wpnL'), eimer = rig.bone('x_eimer', 'foreL', hand), inhalt = rig.bone('x_inhalt', 'x_eimer', [hand[0], hand[1] - 0.27, hand[2]]), WP = rig.at('wpnR'), LAD: V3 = [WP[0], WP[1] - 0.0, WP[2] + TIP], kelle = rig.bone('x_kelle', 'wpnR', LAD);
  // Eis der zweiten Phase: Krone, beide Schultern, Rücken, Unterarm, Saum; dazu drei Wasserbrocken beim Übergießen
  const SHEET = ['rocka0', 'rocka1', 'rockb0', 'rockb1', 'rockh0', 'rockh1'] /* die Eisplatte schwingt mit den Bahnen unter der Schürze */;
  const HOSTS: [string, V3][] = [['head', [0, HC[1] + h * 0.6, HC[2] - 0.06]], ['shR', [-0.33, sh + 0.06, 0]], ['shL', [0.34, sh + 0.1, 0]], ['chest', [0, Y(0.75), -0.26]], ['foreR', rig.at('foreR')], ...SHEET.map((k): [string, V3] => { const [x, y, z] = rig.at(k); return [k, [x * 0.45, y, z * 0.45]]; }) /* eingeklappt liegt die Platte hinter dem Rock und schwingt dort mit */], eis = HOSTS.map(([k, p], i) => rig.bone('x_eis' + i, k, p)), guss = [0, 1, 2, 3].map((i) => rig.bone('x_guss' + i, 'chest', [0, sh + 0.4, 0]));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.5), 0];

  // ---- Leib: breites Kreuz, fülliger Busen unter dem Latz
  const T: Row[] = [[-0.2, 0.24, 0.21, 0.24], [0, 0.32, 0.27, 0.31], [0.22, 0.3, 0.26, 0.26], [0.42, 0.29, 0.255, 0.24], [0.64, 0.32, 0.32, 0.26], [0.86, 0.33, 0.24, 0.26], [1.0, 0.27, 0.17, 0.21], [1.1, 0.15, 0.13, 0.14]], trunk = trunkOf(Y, T);
  drawTrunk(s, Y, T, GOWN);
  s.loft([[1.0, 0.2, 0.15], [1.1, 0.165, 0.15], [1.16, 0.12, 0.12], [1.13, 0.1, 0.1]].map(([t, x, z]) => ({ p: [0, Y(t!), 0.012] as V3, r: [x!, z!] as [number, number] })), LINEN, { skin: ['chest', 'neck'], seg: 12, flat: true, crease: 50 });

  // ---- Rock, rechts hochgesteckt, darunter heller Unterrock
  const rk = chainSkin(rig, gn, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], tuckUp = (a: number) => 0.17 * Math.exp(-((Math.atan2(Math.sin(a + 1.0), Math.cos(a + 1.0)) / 0.5) ** 2)), bellR = (v: number) => v ** 0.7, skirtAt = (g: number, y1: number, lift: number): Fn => (u, v) => { const a = u * 2 * PI, f = 1 + 0.07 * v * (Math.sin(a * 11) * 0.6 + Math.sin(a * 6 + 1.3) * 0.4), k = bellR(v); return [Math.sin(a) * lerp(gown.r0[0], gown.r1[0], k) * f * g, lerp(gown.y0, y1, v) + lift * tuckUp(a) * v ** 2, Math.cos(a) * lerp(gown.r0[1], gown.r1[1], k) * f * g]; };
  const over = skirtAt(1, 0.36, 1.4), under = skirtAt(0.95, 0.25, 0.1); s.cloth(under, LINEN, { skin: rk, nu: 24, nv: 4, from: [0, 0.6, 0], thick: 0.014, crease: 65, hatch: 0.05, hem: CORAL, hemW: 0.05, shade: (u) => 1 + 0.16 * Math.sin(u * 2 * PI * 11) });
  s.cloth(over, GOWN, { skin: rk, nu: 28, nv: 6, from: [0, 0.6, 0], thick: 0.02, crease: 65, hem: GOWNL, hemW: 0.05, hatch: 0.05, shade: (u, v) => 1 + 0.2 * v * Math.sin(u * 2 * PI * 11) });
  // ---- Lederschürze: Latz und langer Schurz, unten nass und vereist
  const wrapU = (u: number, a: number): [number, number] => { const x = lerp(-a, a, u) / (2 * PI); return [(x + 1) % 1, x]; }, apron: Fn = (u, v) => { const [f] = wrapU(u, lerp(0.95, 0.8, v)), q = over(f, Math.min(1, v * 1.04)), m = 1.05 + 0.03 * v; return [q[0] * m, q[1] - 0.02 * v - 0.05 * v * Math.cos((u - 0.5) * 3), q[2] * m + 0.012]; };
  s.cloth(apron, HIDE, { skin: (x, y, z, u, v) => rk(x, y, z, wrapU(u, lerp(0.95, 0.8, v))[0], v), nu: 12, nv: 7, from: [0, 0.6, 0], thick: 0.026, crease: 60, edge: HIDED, edgeW: 0.05, hem: HIDED, hemW: 0.16, hatch: 0.1, shade: (u, v) => 1.02 + 0.12 * Math.sin(u * 17 + v) * v });
  for (let i = 0; i < 6; i++) { const u = 0.08 + i * 0.168, q = apron(u, 0.98); icicle(s, [q[0], q[1] + 0.02, q[2]], [q[0] * 1.02, q[1] - 0.1 - 0.05 * ((i * 0.618) % 1), q[2] * 1.02], 0.022, ICE, (() => rk(0, 0, 0, wrapU(u, 0.8)[0], 1)) as Skin); }
  s.plate((u, v) => trunk(lerp(-0.8, 0.8, u) * lerp(0.72, 1.1, v), lerp(0.94, 0.2, v), 0.02), HIDE, { skin: ['chest', 'spine'], trimPaint: HIDED, nu: 8, nv: 6, trim: 0.06, from: mid, thick: 0.02, studs: 6, studPaint: COPPER, hatch: 0.2 });
  s.both((sd) => { const st: V3[] = [trunk(0.62, 0.9, 0.03), [0.19, Y(1.03), 0.13], [0.18, Y(1.07), -0.04], trunk(PI - 0.7, 0.92, 0.03), trunk(PI - 0.15 * sd, 0.6, 0.03), trunk(PI + 0.55, 0.28, 0.03)]; s.cloth((u, v) => { const q = curve(st, v), x = (u - 0.5) * 0.07; return [q[0] + x, q[1] + x * 0.5 * Math.max(0, v - 0.4), q[2]]; }, HIDED, { skin: ['chest', 'spine'], nu: 2, nv: 12, from: [0, Y(0.7), 0], thick: 0.014, crease: 50 }); s.ball([0.18, Y(0.9), 0.29], [0.03, 0.03, 0.016], COPPER, { skin: 'chest', seg: 7, rows: 4, noOcc: true }); });
  s.loft([[-0.05, 0.29, 0.26], [-0.04, 0.325, 0.29], [0.04, 0.32, 0.29], [0.05, 0.29, 0.26]].map(([d, x, z]) => ({ p: [0, Y(0.24) + d!, 0.004] as V3, r: [x!, z!] as [number, number] })), HIDED, { skin: ['hips', 'spine'], seg: 16, flat: true, crease: 30 });
  // Schleife hinten, Bürste und Seifenstück am Gurt
  for (const m of [1, -1]) s.horn([[0, Y(0.24), -0.29], [m * 0.13, Y(0.36), -0.37], [m * 0.2, Y(0.2), -0.42], [m * 0.13, Y(-0.3), -0.5]], 0.07, HIDED, { skin: ['hips', 'spine'], seg: 6, steps: 6, flat: 0.45, taper: 3 });
  s.at([-0.3, Y(0.12), 0.14], [0.1, -1.0, 0.15], 1, () => { s.loft([-0.16, -0.14, 0.02, 0.04].map((y, i) => ({ p: [0, y, 0] as V3, r: [i % 3 ? 0.05 : 0.036, i % 3 ? 0.026 : 0.014] as [number, number], n: 3 })), WOOD, { skin: 'hips', seg: 8, caps: true, flat: true, crease: 35 }); for (let i = 0; i < 5; i++) s.horn([[-0.032 + i * 0.016, -0.13, 0.02], [-0.034 + i * 0.017, -0.13, 0.075]], 0.014, LINEN, { skin: 'hips', seg: 4, steps: 1, taper: 4, noOcc: true }); s.tube([[0, 0.04, 0], [0.01, 0.12, 0.01]], 0.012, HIDED, { skin: 'hips', seg: 4, steps: 2 }); });

  // ---- Beine: Wollstrümpfe, schwere Holzschuhe
  s.both(() => { leg(s, CORAL, { r: 1.55, from: 0.3 }); boot(s, WOOD, { size: 2.1, shaft: 0.02, sole: HIDED, toe: 0.55 }); const a = rig.at('footL'); ring(s, [a[0], a[1] + 0.03, 0], [[-0.03, 0.08], [-0.02, 0.105], [0.03, 0.1], [0.04, 0.075]], LINEN, ['shinL', 'footL'], { seg: 9 }); });

  // ---- Arme: aufgekrempelte Leinenärmel, nackte kräftige Unterarme
  s.both((sd) => { arm(s, limbPaint(FACE), { r: 1.55, from: 0.36, muscle: 1.15 }); sleeve(s, LINEN, { r0: 0.125, r1: 0.125, to: 0.44, puff: 0.32, folds: 1.5 }); armBand(s, LINEN, 0.43, 0.115, 0.04); armBand(s, sd > 0 ? LINEN : GOWNL, 0.385, 0.128, 0.03); fist(s, limbPaint(FACE), { size: 1.85 }); foreFrame(s, () => { const L = rig.body.armL; if (sd < 0) for (const y of [0.62, 0.78, 0.92]) s.loft([[-0.03, 0.05], [-0.022, 0.074], [0.022, 0.076], [0.03, 0.052]].map(([d, r]) => ({ p: [0, -L * y + d!, 0] as V3, r: r! })), HIDE, { skin: 'foreL', seg: 8, crease: 32 }); }); });

  // ---- Handtuch über der linken Schulter
  { const over2: V3[] = [[0.33, sh + 0.06, 0.21], [0.33, sh + 0.17, 0.12], [0.33, sh + 0.19, 0], [0.33, sh + 0.15, -0.14], [0.33, sh + 0.02, -0.25]]; s.cloth((u, v) => { const c = curve(over2, v), x = (u - 0.5) * 2; return [c[0] + x * 0.135 + 0.0, c[1] - Math.max(0, x) ** 2 * 0.1 - Math.max(0, -x) * 0.02, c[2]]; }, LINEN, { skin: ['chest', 'shL'], nu: 6, nv: 7, from: [0.33, sh - 0.1, 0], thick: 0.026, crease: 60, hatch: 0.05, edge: CORAL, edgeW: 0.1 });
    for (const [n, P] of [['tuch', TW], ['tuchb', TB]] as const) { const sg = n === 'tuch' ? 1 : -1, pts: V3[] = P.map((q, i) => (i ? q : [0.33, sh + 0.08, sg * 0.2] as V3)); sash(s, n, LINEN, { pts, w0: 0.135, w1: 0.15, nu: 5, nv: 6, edge: CORAL, hem: CORAL }); for (const v of [0.72, 0.82]) s.cloth((u, w) => { const q = curve(pts, v + w * 0.045), x = (u - 0.5) * 2; return [q[0] + x * 0.148, q[1], q[2] + sg * (0.02 + 0.012 * Math.cos(x * 4))]; }, CORAL, { skin: n + 1, nu: 4, nv: 1, from: [0.33, sh, 0], thick: 0.006, noOcc: true, line: false }); } }

  // ---- Kopf: strenges rundes Gesicht, Haarturm mit Eiszapfen, Tuch um die Stirn
  visage(s, FACE); hairCap(s, HAIR, { r: 1.12, front: 0.1, back: 0.9 });
  s.both(() => { for (const [x, y, z, l] of [[0.34, 0.72, 0.2, 1], [0.37, 0.5, 0.0, 0.9], [0.3, 0.36, -0.24, 0.8]] as const) lock(s, HAIR, [[x * h, hd[1] + y * h, HC[2] + z * h], [x * h * 1.25, hd[1] + (y + 0.3) * h, HC[2] + (z - 0.12) * h], [x * h * 0.6, hd[1] + (y + 0.62 * l) * h, HC[2] - 0.16 * h]], 0.062, { steps: 5, flat: 0.6 }); lock(s, HAIR, [[0.3 * h, hd[1] + 0.62 * h, HC[2] + 0.36 * h], [0.42 * h, hd[1] + 0.36 * h, HC[2] + 0.36 * h], [0.38 * h, hd[1] + 0.08 * h, HC[2] + 0.3 * h]], 0.02, { steps: 4 }); });
  const bun: V3 = [0.02, hd[1] + h * 1.34, HC[2] - 0.1]; s.loft([[-0.2, 0.13], [-0.12, 0.11], [-0.04, 0.13]].map(([y, r]) => ({ p: [bun[0] * 0.5, bun[1] + y!, bun[2] + 0.02] as V3, r: r! })), HAIR, { skin: 'head', seg: 10, flat: true, hatch: 0 }); s.ball(bun, [0.185, 0.145, 0.185], HAIR, { skin: 'head', seg: 12, rows: 7, crease: 60, hatch: 0.8 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; lock(s, HAIR, Array.from({ length: 5 }, (_, j): V3 => { const t = j / 4, b = a + t * 1.7, r = 0.195 * Math.cos(t * 1.15); return [bun[0] + Math.sin(b) * r, bun[1] - 0.07 + 0.23 * t, bun[2] + Math.cos(b) * r]; }), 0.056, { steps: 6, flat: 0.55 }); }
  { const y = hd[1] + h * 0.86; s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * h * 0.44, y - 0.05 * Math.cos(a) * -0.4 + 0.02 * -Math.cos(a), HC[2] - 0.02 + Math.cos(a) * h * 0.5]; }), 0.034, CORAL, { skin: 'head', seg: 6, steps: 14, caps: false, hatch: 0.8 }); for (const m of [1, -1]) s.horn([[-0.1, y + 0.04, HC[2] + 0.12], [-0.1 + m * 0.06 - 0.03, y + 0.11, HC[2] + 0.15], [-0.1 + m * 0.12 - 0.04, y + 0.09, HC[2] + 0.13]], 0.032, CORAL, { skin: 'head', seg: 5, steps: 4, taper: 3, flat: 0.6 }); }
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, l = 0.12 + 0.09 * ((i * 0.618) % 1), up = i % 2 ? 0.55 : -0.15, x = Math.sin(a), z = Math.cos(a); icicle(s, [bun[0] + x * 0.14, bun[1] + up * 0.08, bun[2] + z * 0.14], [bun[0] + x * (0.17 + l), bun[1] + up * 0.2 + (up < 0 ? -0.05 : 0.06), bun[2] + z * (0.17 + l)], 0.03, ICE, 'head'); } // stehen strahlenförmig aus dem Knoten
  hoop(s, [bun[0] * 0.5, bun[1] - 0.13, bun[2] + 0.02], 0.12, 0.022, GOWNL, 'head', { rot: [PI / 2, 0, 0], n: 12, seg: 5 });

  // ---- Gerät
  s.keep(() => {
    s.weapon('R', (k) => ladle(s, k)); bucket(s, hand, 'x_eimer'); surfaceOf(s, [hand[0], hand[1] - 0.265, hand[2]], 0.175, 'x_inhalt');
    s.weapon('R', () => s.at([0.0, TIP, 0], [0, 0, PI / 2], 1, () => { surfaceOf(s, [0, 0.0, 0], 0.235, 'x_kelle'); s.ball([0, 0.02, 0], [0.12, 0.05, 0.12], FOAM, { skin: 'x_kelle', seg: 8, rows: 4, noOcc: true, line: false }); }));
  });

  // ---- Eispanzer
  s.keep(() => {
    const E = (i: number, p: V3, d: V3, l: number, r: number, sd: number) => shard(s, p, d, l, [r, r * 0.8], ICE, 'x_eis' + i, { seed: sd, sides: 5, tip: 0.5 });
    for (let i = 0; i < 9; i++) { const a = -2.5 + i * 0.625, l = 0.26 + 0.12 * Math.cos(a) * -1 + 0.08 * (i % 2), x = Math.sin(a), z = Math.cos(a); E(0, [x * h * 0.42, hd[1] + h * 0.9, HC[2] - 0.03 + z * h * 0.42], [x * 0.75, 1, z * 0.75], l + 0.08, 0.052, i + 1); }
    s.both((sd) => { const q: V3 = [0.36, sh + (sd > 0 ? 0.12 : 0.05), 0]; for (const [x, z, dx, dz, l, r] of [[0.0, 0.0, 0.7, 0.0, 0.42, 0.1], [-0.04, 0.12, 0.45, 0.6, 0.3, 0.085], [-0.04, -0.13, 0.45, -0.7, 0.34, 0.09], [-0.13, -0.02, -0.05, -0.2, 0.28, 0.07]] as const) shard(s, [q[0] + x, q[1] - 0.05, q[2] + z], [dx, 1, dz], l * (sd > 0 ? 0.8 : 1.15), [r, r * 0.8], ICE, sd > 0 ? 'x_eis2' : 'x_eis1', { seed: x * 30 + z * 9 + sd * 3 + 5, sides: 5, tip: 0.5 }); });
    for (const [x, y, l] of [[-0.12, 0.8, 0.36], [0.1, 0.68, 0.3], [-0.02, 0.5, 0.26]] as const) E(3, [x, Y(y), -0.22], [x, 0.6, -1], l, 0.085, x * 20 + y * 7);
    s.right(() => foreFrame(s, () => { for (let i = 0; i < 4; i++) { const a = i * 1.5 + 0.3; shard(s, [Math.cos(a) * 0.05, -0.08 - i * 0.045, Math.sin(a) * 0.05], [Math.cos(a), 0.9, Math.sin(a)], 0.22, [0.05, 0.04], ICE, 'x_eis4', { seed: i + 3, sides: 5, tip: 0.5 }); } }));
    const onSheet = (u: number, v: number) => rk(0, 0, 0, wrapU(u, 0.7)[0], v).map((b) => (typeof b === 'string' ? 'x_eis' + (5 + Math.max(0, SHEET.indexOf(b))) /* der obere Rand hing sonst an x_eis4, dem Unterarm */ : b));
    s.plate((u, v) => { const [f] = wrapU(u, 0.7), q = over(f, 0.06 + v * 0.5); return [q[0] * 1.17, q[1] - 0.05 * Math.abs(Math.sin(u * 9)) * v, q[2] * 1.17 + 0.09]; }, ICE, { skin: (_x: number, _y: number, _z: number, u: number, v: number) => onSheet(u, 0.06 + v * 0.5), trimPaint: ICE, nu: 7, nv: 3, trim: 0.1, from: [0, 0.7, 0], thick: 0.035, noOcc: true, inner: true, crease: 12, ridge: (u, v) => 0.03 * Math.sin(u * 23 + v * 9) });
    for (let i = 0; i < 6; i++) { const q = over(wrapU(0.05 + i * 0.18, 0.7)[0], 0.54); icicle(s, [q[0] * 1.18, q[1] + 0.03, q[2] * 1.18 + 0.1], [q[0] * 1.19, q[1] - 0.16 - 0.06 * (i % 2), q[2] * 1.19 + 0.11], 0.036, ICE, () => onSheet(0.05 + i * 0.18, 0.54)); }
    guss.forEach((_, i) => { const p = rig.at('x_guss' + i); s.ball(p, [0.13, 0.17, 0.12], i % 2 ? FOAM : WATER, { skin: 'x_guss' + i, seg: 7, rows: 5, noOcc: true, line: false }); s.horn([[p[0], p[1] + 0.08, p[2]], [p[0] + 0.03, p[1] + 0.26, p[2]], [p[0] - 0.02, p[1] + 0.42, p[2] - 0.02]], 0.1, WATER, { skin: 'x_guss' + i, seg: 6, steps: 4, noOcc: true, line: false }); });
  });

  const roll = rollWeapon(), hang = hanging(70, 4.5), at = new THREE.Vector3(), mouth = new THREE.Vector3(), fill = store(() => ({ b: 1, l: 1 })), hosts = HOSTS.map(([k]) => rig.id(k)), chestB = B.chest;
  /** Der Eimer liegt am Rock an, statt darin zu stecken: Reicht sein Boden hinein, dreht er sich um den Bügel nach außen */
  const down = new THREE.Vector3(), out = new THREE.Vector3(), turn = new THREE.Quaternion(), WIDEST = gown.r1[0] + 0.2;
  const aside = (S: ExtraCtx['S']) => {
    const hip = S.p[B.hips]!, q = S.q[eimer]!, x = 2 * (q.w * q.z - q.x * q.y), y = 2 * (q.x * q.x + q.z * q.z) - 1, z = -2 * (q.y * q.z + q.w * q.x), oy = at.y + 0.45 * y, below = hip.y + (gown.y0 - H) - oy; if (below < -0.25) return;
    const hx = at.x - hip.x, hz = at.z - hip.z, dx = hx + 0.45 * x, dz = hz + 0.45 * z, d2 = dx * dx + dz * dz; if (d2 >= WIDEST * WIDEST) return;
    const need = (lerp(gown.r0[0], gown.r1[0], Math.min(1, Math.max(0, below / (gown.y0 - gown.y1))) ** 0.7) + 0.2) * ramp(below, -0.25, 0); if (d2 >= need * need) return;
    const nx = hx + dx * 0.3, nz = hz + dz * 0.3, k = need / (Math.sqrt(nx * nx + nz * nz) || 1); q.premultiply(turn.setFromUnitVectors(down.set(x, y, z), out.set(nx * k - hx, oy - at.y, nz * k - hz).normalize()));
  };
  const SKY: V3 = [0, 1, 0.25], FROZEN = 1.42 + 6 * 0.09 + 0.3;
  const extra = (c: ExtraCtx) => {
    const S = c.S, m = fill(c.S), k = (r: number) => 1 - Math.exp(-r * c.dt); 
    // Kelle: Schale stets nach oben bzw. zum Himmel, solange sie voll ist
    roll(c, SKY, 0, (c.clip === 'castGround' || c.clip === 'slam') && c.u > 0.86 && c.u < 1.4); S.follow(kelle); const lf = ladleFull(c.clip, c.act, c.u); m.l += (lf - m.l) * k(lf < m.l ? 40 : 9); size(S, kelle, m.l, B.wpnR);
    // Eimer: in der Faust; greift sie mit beiden Händen zu, rutscht der Bügel in die Armbeuge
    const two = Math.min(1, Math.max(0, c.P[C.two]!)), f = S.p[B.foreL]!, w = S.p[B.wpnL]!; at.copy(w).lerp(mouth.copy(f).lerp(w, 0.42), ramp(two, 0, 1)); const [tx, tz] = bucketTip(c.clip, c.act, c.u, c.at); hang(c, eimer, at, 0.35, tx, tz);
    aside(S);
    S.follow(inhalt); const bf = bucketFull(c.clip, c.act, c.u, c.at); m.b += (bf - m.b) * k(bf < m.b ? 24 : 5); if (m.b < 0.04) tuck(S, inhalt, eimer); else { S.s[inhalt] = 0.8 + 0.2 * m.b; mouth.set(0, -0.2 * (1 - m.b), 0).applyQuaternion(S.q[eimer]!); S.p[inhalt]!.add(mouth); }
    // Eis wächst Stück für Stück, sobald das Wasser sie getroffen hat
    if (c.phase > 1 && c.act !== 'phase' && c.clip !== 'death' && c.pt > FROZEN) for (const e of eis) S.s[e] = 1; // längst zugefroren
    else for (let i = 0; i < eis.length; i++) { const g = change(c, 1.42 + Math.min(i, 5) * 0.09, 0.3), over1 = 1 + 0.18 * Math.sin(Math.min(1, g) * PI); size(S, eis[i]!, c.clip === 'death' ? g * (1 - 0.35 * ramp(c.u, 0.3, 0.7)) : g * over1, hosts[i]!); }
    if (c.act !== 'phase') for (const g of guss) tuck(S, g, chestB);
    else for (let i = 0; i < guss.length; i++) { const t = (c.at - 1.16 - i * 0.07) / 0.34; if (t <= 0 || t >= 1) { tuck(S, guss[i]!, chestB); continue; } mouth.set(0, -0.2, 0).applyQuaternion(S.q[eimer]!).add(S.p[eimer]!); S.p[guss[i]!]!.copy(mouth).lerp(at.copy(S.p[B.head]!), t); S.p[guss[i]!]!.y -= 0.5 * t * t - 0.12 * (i % 2); S.p[guss[i]!]!.x += 0.12 * Math.sin(i * 2.4) * t; S.q[guss[i]!]!.identity(); S.s[guss[i]!] = 0.6 + 0.8 * Math.sin(t * PI); }
  };
  // Ruhe: Kelle über der Schulter ist zu bequem, sie hält sie bereit; dazwischen wringt sie die Finger oder klopft Eis von der Schürze
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.7) * (c.phase > 1 ? 1.5 : 1); P[C.chest]! += -0.045 * b; P[C.spine]! += 0.015 * b + 0.04 * w; P[C.R + 1]! += 0.02 * b; P[C.head]! += 0.03 * Math.sin(t * 1.7 - 0.8); P[C.hipR + 2]! += 0.03 * Math.sin(t * 0.8) * (1 - w);
    if (c.phase > 1) { const k = 1 - 0.6 * w, s = Math.sin(t * 1.3), q2 = Math.max(0, Math.sin(t * 0.7)) ** 8; P[C.hip + 1]! -= 0.05 * k; P[C.hip]! += 0.05 * s * k; P[C.hipR + 2]! += 0.06 * s * k; P[C.chest + 2]! -= 0.07 * Math.sin(t * 1.3 - 0.5) * k; P[C.L]! += 0.16 * k; P[C.L + 1]! += (0.1 - 0.06 * s) * k; P[C.R]! -= 0.06 * k; P[C.chest]! += (0.05 + 0.02 * Math.sin(t * 41)) * q2; P[C.head]! += 0.03 * Math.sin(t * 47) * q2; } // balanciert auf dem Eis, die Arme zur Seite, und schlottert
    const g = gesture(c, 5.5, 2.2), q = g.k; if (g.n % 2) { P[C.head + 1]! += 0.5 * q; P[C.head]! += 0.25 * q; P[C.L]! += 0.2 * q; P[C.L + 1]! += (0.34 + 0.05 * Math.sin(g.u * 26)) * q; P[C.chest + 2]! += 0.08 * q; } // schüttelt den Eimer und prüft das Wasser
    else { P[C.R + 1]! += (0.12 + 0.12 * Math.abs(Math.sin(g.u * 10))) * q; P[C.chest]! -= 0.06 * q; P[C.head + 1]! -= 0.4 * q; P[C.hip + 1]! += 0.02 * Math.sin(g.u * 20) * q; } // klopft mit der Kelle den Takt
  };
  return {
    key: 'bath_warden', geometry: s.finish(), rig, style: 'maul', height: 2.2, size: 1.05, bound: 3, tip: [0, 0, TIP + R * 0.8], extra, life, clips: SKIRTED_CLIPS, moves: SKIRTED, dissolve: '#bfe6f2', wind: 0.9, opts: { grip2: -0.38, wide: 0.08, toeOut: 0.28 },
    stance: WIEBKE,
    gait: { swing: 0.18, swingR: 0.05, sway: 1.5, bob: 1.3, stride: 0.66, lean: 0.8, lift: 0.7 },
  };
}
