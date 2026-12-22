/** Begleiter, zweiter Teil: Ilvara (Sternkundige) und Seraphe (Seelenheilerin). */
import type { Builder } from './index';
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { arm, boot, cloth, fist, glow, hairCap, head, leather, leg, metal, skin, strands, tinted, torso } from '../parts/body';
import { belt, cowl, pauldron, skirt, skirtChains, vambrace } from '../parts/gear';
import { TIER_GLOW } from '../parts/weapons';
import { PI, banner, bannerChain, lerp, robe } from './soulcaller_parts';
import { armillary, faceSkin, ponytail, tailChains } from './companions_parts';
import { hangingSleeve, mandorlaStaff, openArch, veilChains, wingedVeil } from './companions_seraphe';

export const keyOf = (id: string, l: FigureLook) => `${id}|${l.weapon}|${l.armorTier}|${l.weaponTier}`;

/** Ilvara: kerzengerade Reisende der Sterne. Schwarzblauer hoher Pferdeschwanz, knielanger geschlitzter Mantel über Stiefeln, Halbumhang nur links. */
export const ilvara: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.174, hipW: 0.096, neckH: 0.228, neck: 0.104, head: 0.222, armU: 0.285, armL: 0.265, legU: 0.475, legL: 0.465, foot: 0.155 })), hip = rig.body.hipH, sh = rig.at('armL')[1], ny = rig.at('neck')[1], c = rig.at('head'), H = rig.body.head;
  const cs = { y0: hip + 0.05, y1: hip - 0.42, r0: [0.136, 0.112] as [number, number], r1: [0.29, 0.27] as [number, number], n: 7, segs: 3, az: [0.34, 2 * PI - 0.34] as [number, number], name: 'coat' }, cn = skirtChains(rig, { ...cs, pad: 0.04, stiff: 0.1 });
  const hs = { y0: sh - 0.04, y1: hip - 0.08, r0: [0.27, 0.2] as [number, number], r1: [0.36, 0.31] as [number, number], n: 5, segs: 3, az: [0.2, 3.65] as [number, number], name: 'half', parent: 'chest' }, hn = skirtChains(rig, { ...hs, pad: 0.08, stiff: 0.17, gravity: 7, drag: 5 });
  const tailY = hip + 0.12, pn = tailChains(rig, tailY); { const p = rig.at('wpnR'); rig.bone('x_orb', 'wpnR', [p[0], p[1], p[2] + 0.9]); }
  const s = new Sculpt(rig, detail), copper = metal('#b98a5a', '#8c6440', { metal: 0.7 }), pale = cloth('#d3d6d8', '#a3abb8', { noise: 0.1 }), slate = cloth('#4a5568', '#38414f'), tab = tinted('#a8a8b4', '#70707e'), lining = cloth('#6e7c94', '#56627a'), lea = leather('#4a4450', '#363240'), flesh = skin('#a87e68', '#8a6250'), hair = cloth('#33344a', '#54708c', { noise: 0.08 }), gl = glow(TIER_GLOW[Math.max(2, wt)]!, 0.85);
  torso(s, pale, { waist: 0.82, bust: 0.85, hip: 1.0, chest: 0.98, depth: 0.94 });
  s.both((sd) => { arm(s, sd > 0 ? slate : pale, { r: 0.94, sleeve: 0.2, to: 0.6 }); arm(s, slate, { r: 0.86, from: 0.52 }); vambrace(s, lea, { trim: copper, k: 0.94, elbow: false }); fist(s, lea, { size: 0.92, open: 0 }); leg(s, slate, { r: 1.0 }); boot(s, lea, { sole: leather('#2c2a34'), shaft: 0.86, size: 0.96, cuff: copper }); });
  // Mantel: Mieder mit schräger Knopfleiste, geschlitzter Schoß
  const Y = (k: number) => hip + (sh - hip) * k;
  for (const [a0, a1] of [[0.32, 2.75], [0.24, -2.75]] as const) s.plate((u, v) => { const a = lerp(a0, a1, u), y = Y(lerp(0.98 - 0.12 * Math.abs(Math.sin(a)) ** 3, 0.0, v)), w = 1 - 0.19 * Math.exp(-(((v - 0.66) / 0.26) ** 2)); return [Math.sin(a) * 0.16 * w, y, Math.cos(a) * lerp(0.096, 0.146, Math.sin(Math.min(1, v * 3.2) * PI * 0.5)) * (1 - 0.12 * v) * w]; }, pale, { skin: ['spine', 'chest', 'hips'], trimPaint: copper, nu: 6, nv: 6, trim: 0.05, from: [0, Y(0.3), 0], thick: 0.012, hatch: 0.1 });
  skirt(s, cn, pale, { ...cs, hem: tab, edge: copper, folds: 1.3, foldN: 6, nu: 20, nv: 7, wear: 0.04, bulge: 0.05, hemRows: 2 });
  belt(s, lea, { y: hip + 0.05, r: [0.142, 0.118], h: 0.03, buckle: copper, pouch: leather('#6a5a50', '#4a3f3a'), pouches: 1 });
  s.tube([[0.12, hip + 0.03, 0.08], [0.16, hip - 0.12, 0.13], [0.06, hip - 0.13, 0.18], [-0.08, hip + 0.03, 0.12]], 0.008, copper, { skin: 'hips', seg: 4, steps: 8, noOcc: true });
  // Halbumhang links mit hellem Futter und Schulterkante; rechts kleine Kupferkappe
  halfCape(s, hn, tab, lining, copper, hs);
  s.right(() => pauldron(s, copper, { size: 0.74 + t * 0.03, layers: 2, flare: 0.4 })); s.gem([0.04, ny - 0.055, 0.125], 0.03, 0.036, gl, { skin: 'chest', noOcc: true });
  s.plate((u, v) => { const a = u * 2 * PI; return [Math.sin(a) * (0.066 + 0.03 * v), ny + 0.075 - 0.075 * v, -0.012 + Math.cos(a) * (0.066 + 0.032 * v)]; }, tab, { skin: ['neck', 'chest'], trimPaint: copper, nu: 10, nv: 1, trim: 0.2, closedU: true, from: [0, ny, 0], thick: 0.008 });
  // Kopf: freies Gesicht, straffes Haar, Kupferspange, gebundener Schweif
  head(s, faceSkin('#a67a5e', '#8c634c'), { neck: flesh, brow: { c: '#262838' }, eyes: glow('#7fc0ff', 0.75), jaw: 0.74, cheek: 1.2, nose: 0.85, browRidge: 0.6, lips: '#7c4c48' }); hairCap(s, hair, { r: 1.07, front: -0.12, back: 0.95 }); ponytail(s, pn, hair, copper, tailY);
  strands(s, hair, [{ pts: [[H * 0.05, c[1] + H * 0.97, c[2] + H * 0.26], [-H * 0.28, c[1] + H * 0.8, c[2] + H * 0.42], [-H * 0.4, c[1] + H * 0.42, c[2] + H * 0.32], [-H * 0.34, c[1] + H * 0.02, c[2] + H * 0.36]], r: 0.032, flat: 0.6 }]);
  { const y = c[1] + H * 0.9, z = c[2] - H * 0.42, e: V3 = [0.17, y + 0.05, z - 0.02]; s.tube([[-0.13, y - 0.035, z + 0.01], [0, y, z], e], 0.01, copper, { skin: 'head', seg: 5, steps: 2, noOcc: true }); s.gem(e, 0.024, 0.03, copper, { skin: 'head', noOcc: true, seg: 6 }); for (const k of [0, 1]) s.gem([e[0] - k * 0.035, e[1] - 0.055 - k * 0.02, e[2]], 0.011, 0.034, k ? copper : gl, { skin: 'head', noOcc: true, seg: 5 }); } // Haarnadel quer durch den Knoten, nur links mit Gehänge
  let tip = 1; s.weapon('R', (k) => { tip = armillary(s, k, wt, 'x_orb', copper); }); const orb = rig.id('x_orb');
  return { key: keyOf('c_arcanist', look), geometry: s.finish(), rig, style: 'staff', tint: '#a9c4cc', height: 1.95, tip: [0, 0, tip], gait: { swing: 0.35, swingR: 0.1, sway: 1.15, bob: 0.8 }, stance: { R: [-0.62, -0.46, 0.34], dR: [-0.1, 1, 0.04], L: [0.16, -0.9, 0.2], spine: [0, 0.03, 0], chest: [-0.03, 0.05, 0], head: [0.03, 0, 0] }, opts: { wide: 0, reach: tip + 0.34 }, extra: (x) => spinOrb(x, orb, 1.1) };
};

/** Halbumhang links: liegt über Kragen und Schulter auf (folgt dem Arm) und fällt darunter auf eigenen Ketten bis zur Hüfte. */
function halfCape(s: Sculpt, chains: string[], p: Paint, lining: Paint, edge: Paint, o: { y0: number; y1: number; r0: [number, number]; r1: [number, number]; az: [number, number] }) {
  const ny = s.rig.at('neck')[1], n = chains.length, T = 0.3, azAt = (u: number) => lerp(o.az[0], o.az[1], u), fold = (u: number, v: number) => (0.6 * Math.sin(u * PI * 9 + 0.5) + 0.4 * Math.sin(u * PI * 15)) * Math.max(0, v - 0.2);
  const fn = (u: number, v: number): V3 => { const a = azAt(u), sa = Math.sin(a), ca = Math.cos(a);
    if (v < T) { const k = v / T, rx = lerp(0.07, o.r0[0], Math.sin(k * PI * 0.5)), rz = lerp(0.078, o.r0[1], Math.sin(k * PI * 0.5)); return [sa * rx, lerp(ny + 0.05, o.y0, k ** 1.7), ca * rz - 0.012]; }
    const k = (v - T) / (1 - T), g = 1 + 0.12 * fold(u, v); return [sa * lerp(o.r0[0], o.r1[0], k ** 0.8) * g, lerp(o.y0, o.y1 + 0.16 * Math.max(0, ca), k), ca * lerp(o.r0[1], o.r1[1], k ** 0.8) * g - 0.012]; };
  const sk: Skin = (_x, _y, _z, u, v) => { const side = Math.max(0, Math.sin(azAt(u))) ** 2; if (v < T) { const k = (v / T) * 0.75 * side; return ['chest', 1 - k, 'shL', k * 0.45, 'armL', k * 0.55]; }
    const w = ((v - T) / (1 - T)) * 3 - 0.35, i = Math.max(0, Math.min(2, Math.floor(w))), f = Math.max(0, Math.min(1, w - i)), c = u * (n - 1), a = Math.min(n - 2, Math.floor(c)), q = c - a, hold = Math.max(0, 1 - (v - T) * 5); return ['chest', hold, chains[a]! + i, (1 - q) * (1 - hold), chains[a + 1]! + i, q * (1 - hold), chains[q > 0.5 ? a + 1 : a]! + Math.min(2, i + 1), f * (1 - hold)]; };
  s.cloth(fn, p, { skin: sk, nu: 16, nv: 11, from: [0, o.y1, 0], hem: lining, hemW: 0.05, edge, edgeW: 0.035, thick: 0.013, crease: 70, shade: (u, v) => 1.05 + 0.4 * fold(u, v) });
}

/** Seraphe: ruhende Heilerin unter weißer Flügelhaube und salbeigrauem Schleier, dahinter ein offener Lichtbogen, Stola in Strohgold, Prozessionsstab. */
export const seraphe: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.178, hipW: 0.1, neckH: 0.225, head: 0.226, armU: 0.278, armL: 0.262, legU: 0.445, legL: 0.435, foot: 0.15 })), hip = rig.body.hipH, sh = rig.at('armL')[1], veilY = hip - 0.3, c = rig.at('head'), H = rig.body.head;
  const rs = { y1: 0.07, r0: [0.142, 0.116] as [number, number], r1: [0.25, 0.27] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...rs, pad: 0.03 }), vn = veilChains(rig, veilY);
  const front: V3[] = [[0, sh - 0.06, 0.145], [0, hip + 0.1, 0.175], [0, hip - 0.12, 0.255], [0, hip - 0.36, 0.312], [0, hip - 0.6, 0.325]]; bannerChain(rig, 'stola', 'chest', front, [0, 0, 1], { pad: 0.12, stiff: 0.2, drag: 4 }); { const p = rig.at('wpnR'); rig.bone('x_orb', 'wpnR', [p[0], p[1], p[2] + 0.82]); } rig.bone('x_halo', 'head', [0, c[1] + H * 0.66, c[2] - H * 0.54]);
  const s = new Sculpt(rig, detail), gold = metal('#cda95e', '#93743a', { rough: 0.3, metal: 0.7 }), ivory = cloth('#e2dac6', '#b3a88e', { noise: 0.08 }), linen = cloth('#b7ac94', '#8d826c'), umber = cloth('#75675a', '#574c43'), tab = tinted('#aeaeb4', '#7a7a84'), flesh = skin('#d9ae92', '#b98a6f'), hair = cloth('#6b4a35', '#4a3325'), soul = glow('#6be8c4', 0.9), sage = cloth('#8fa096', '#66776f', { noise: 0.1 }), lining: Paint = { c: '#a88d62', c2: '#c2a878', raw: true, ao: false, noise: 0.08 };
  torso(s, ivory, { waist: 0.86, bust: 0.75, chest: 0.98, depth: 0.96 });
  s.both((sd) => { arm(s, ivory, { r: 0.94, sleeve: 0.3, to: 0.6 }); arm(s, linen, { r: 0.84, from: 0.52 }); fist(s, flesh, { size: 0.94, open: sd > 0 ? 1 : 0 }); leg(s, umber, { r: 0.95 }); boot(s, leather('#8c7658', '#6a583f'), { sole: leather('#4d3f2e'), shaft: 0.35, size: 0.9 }); hangingSleeve(s, ivory, gold, lining); });
  // Unterkleid dunkler, darüber kürzere helle Tunika mit Zipfelsaum
  robe(s, rn, umber, { ...rs, hem: linen, n: 7, folds: 1.8, nu: 26, dark: 0.78 });
  const y0 = hip + 0.16, onRobe = (v: number) => Math.max(0, (v * 0.6 - 0.13) / 0.9);
  tunic(s, ivory, gold, y0, rn, onRobe);
  banner(s, 'stola', tab, front, { w0: 0.08, w1: 0.12, edge: gold, hem: gold, point: 0.1, folds: 0.45, rune: gold, nv: 9 });
  belt(s, gold, { y: hip + 0.15, r: [0.132, 0.142], h: 0.018 }); for (const [x, l] of [[0.05, 0.3], [0.085, 0.38]] as const) s.tube([[x, hip + 0.15, 0.142], [x + 0.02, hip + 0.02, 0.17], [x + 0.03, hip + 0.15 - l, 0.21]], (v) => 0.009 + 0.012 * v ** 6, gold, { skin: ['hips'], seg: 5, steps: 6 });
  // Pelerine in Spielerfarbe unter dem Schleier
  cowl(s, tab, { w: 1.3, h: 0.075, drop: 0.24, edge: gold }); s.gem([0, sh - 0.0, 0.165], 0.028, 0.036, soul, { skin: 'chest', noOcc: true }); if (t >= 3) s.right(() => pauldron(s, gold, { size: 0.8, layers: 2, flare: 0.4 }));
  head(s, faceSkin('#d3a98c', '#b98d72'), { neck: flesh, brow: { c: '#5a3d2c' }, eyes: glow('#7ff0cf', 0.7), jaw: 0.78, cheek: 1.1, nose: 0.85, browRidge: 0.55, lips: '#96605a' });
  hairCap(s, hair, { r: 1.02, front: -0.12, back: 0.8 }); s.both(() => strands(s, hair, [{ pts: [[H * 0.05, c[1] + H * 0.92, c[2] + H * 0.34], [H * 0.3, c[1] + H * 0.7, c[2] + H * 0.42], [H * 0.4, c[1] + H * 0.35, c[2] + H * 0.28], [H * 0.36, c[1] - H * 0.2, c[2] + H * 0.3]], r: 0.026, flat: 0.6 }], ['head', 'neck'])); // breite Strähnen rahmen das Gesicht
  wingedVeil(s, vn, sage, ivory, gold, veilY); openArch(s, gold, soul, { r: 0.25 + t * 0.005, bone: 'x_halo' });
  let tip = 0.9; s.weapon('R', (k) => { tip = mandorlaStaff(s, k, wt, gold, tab, 'x_orb'); }); const orb = rig.id('x_orb'), ring = rig.id('x_halo');
  return { key: keyOf('c_healer', look), geometry: s.finish(), rig, style: 'staff', tint: '#d9b878', height: 1.95, tip: [0, 0, tip], gait: { swing: 0.22, swingR: 0.1, sway: 0.9, bob: 0.7, stride: 0.9, lift: 0.75 }, stance: { R: [-0.64, -0.44, 0.34], dR: [-0.08, 1, 0.02], L: [0.16, -0.44, 0.6], head: [0.05, 0, 0.04], chest: [0, 0.05, 0.02] }, opts: { wide: -0.005, reach: tip + 0.26 }, extra: (x) => { spinOrb(x, orb, 0.5); x.S.q[ring]!.multiply(qa.setFromEuler(tilt.set((-0.58 * x.view.z) / Math.max(0.3, Math.hypot(x.view.x, x.view.z)), 0.3 * x.view.x, 0))); } };
};
/** Helle Übertunika: hoch gegürtet, seitlich länger als vorn, folgt ab der Hüfte den Robenketten. */
function tunic(s: Sculpt, p: Paint, hem: Paint, y0: number, chains: string[], along: (v: number) => number) {
  const n = chains.length, sk: Skin = (_x, y, _z, u, v) => { const hipY = s.rig.body.hipH, w = along(v); if (y > hipY - 0.03) return ['hips', y > hipY + 0.05 ? 0.4 : 0.9, 'spine', y > hipY + 0.05 ? 0.6 : 0.1]; const f = (u * n) % n, i = Math.floor(f), k = f - i, seg = Math.min(2, Math.floor(w * 3)); return [chains[i % n]! + seg, 1 - k, chains[(i + 1) % n]! + seg, k]; };
  s.cloth((u, v) => { const a = u * 2 * PI, L = 0.5 + 0.13 * Math.abs(Math.sin(a)) ** 3 + (Math.cos(a) < 0 ? 0.1 * Math.cos(a) ** 2 : 0), k = 1 + (0.05 * Math.sin(a * 8) + 0.035 * Math.sin(a * 5 + 1)) * v; return [Math.sin(a) * lerp(0.134, 0.275, v ** 0.85) * k, y0 - v * L, Math.cos(a) * lerp(0.128, 0.27, v ** 0.85) * k * (1 - 0.2 * Math.max(0, Math.cos(a)) ** 5 * v ** 0.5)]; }, p, { skin: sk, nu: 26, nv: 7, from: [0, y0 - 0.2, 0], hem, hemW: 0.06, thick: 0.012, crease: 70, shade: (u, v) => 1.05 + 0.32 * v * Math.sin(u * 2 * PI * 8) - 0.1 * v });
}
const tilt = new THREE.Euler(), qa = new THREE.Quaternion(), va = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1);
/** Ringe bzw. Flamme drehen sich und wippen entlang des Stabs. */
function spinOrb(x: ExtraCtx, i: number, w: number) { const S = x.S; if (x.clip === 'death') S.s[i]! *= Math.max(0.001, 1 - x.u * 2.2); /* Licht verlischt */ S.q[i]!.multiply(qa.setFromAxisAngle(UP, x.t * w)); S.p[i]!.add(va.set(0, 0, 0.01 * Math.sin(x.t * 2.3)).applyQuaternion(S.q[B.wpnR]!)); }
