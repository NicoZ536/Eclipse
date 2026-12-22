/** Arkanist: aufrechter Gelehrter der Finsternis mit Fächerkragen, geschlitzter Robe, Runenbändern und schwebenden Steinen. Drei Fokusse, Rüstungsstufen 0–5. */
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import type { StyleId } from '../anim/clips';
import { arm, boot, cloth, fist, glow, leather, leg, metal, skin, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, skirt, skirtChains } from '../parts/gear';
import { TIER_GLOW } from '../parts/weapons';
import { arcStaff, bellSleeve, eclipseHalo, fanCollar, grimoire, pelerine, runeDisc, runeStone, scholarHead, shardCrystal, sleeveChains } from './arcanist_gear';
import type { Builder } from './index';
import { jerkin } from './shade_gear';
import { panel, panelChains, rune } from './shade_panels';

const PI = Math.PI;
const ROBE: [string, string][] = [['#6d675f', '#4a4641'], ['#5d6370', '#3f444f'], ['#4e5a74', '#343d52'], ['#484c74', '#2f3250'], ['#5c4a58', '#3c303b'], ['#3f3862', '#282342']];
const PALE: [string, string][] = [['#8d8371', '#6b6252'], ['#a0957e', '#7b705b'], ['#aea38a', '#857a64'], ['#b9ae96', '#8c806a'], ['#c4b597', '#97876a'], ['#b7a9b8', '#86798d']];
const TRIM = ['#6b5a47', '#8a7052', '#a7a49a', '#c29646', '#dfa746', '#cf5c78'];
const qy = new THREE.Quaternion(), qx = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), v3 = new THREE.Vector3();

function arcanist(look: FigureLook, detail: number): FigureModel {
  const t = look.armorTier, wt = look.weaponTier, w = look.weapon, rig = bipedRig(body({ shW: 0.196, hipW: 0.1, legU: 0.465, legL: 0.455, neckH: 0.238, neck: 0.1, head: 0.236, armU: 0.295, armL: 0.275 }));
  const hip = rig.body.hipH, H = rig.body.head, hd = rig.at('head'), sh = rig.at('armL')[1], ny = rig.at('neck')[1];
  const mantleShape = { y0: ny - 0.155, y1: t >= 3 ? 0.07 : t >= 1 ? 0.14 : 0.3, w0: 0.205, w1: t >= 3 ? 0.4 : 0.34, z0: -0.145, z1: t >= 3 ? -0.46 : -0.38, cols: 3, segs: 4 }, cn = capeChains(rig, { ...mantleShape, stiff: 0.05 });
  const robeShape = { y0: hip + 0.05, y1: 0.075, r0: [0.14, 0.114] as [number, number], r1: [0.27, 0.27] as [number, number], n: 7, segs: 3, az: [0.3, 2 * PI - 0.3] as [number, number] }, rn = skirtChains(rig, { ...robeShape, stiff: 0.12 });
  const front = panelChains(rig, 'fp', 'hips', [[[0, hip + 0.05, 0.118], [0, hip - 0.25, 0.165], [0, hip - 0.55, 0.19], [0, 0.13, 0.2]]], 3, { out: [0, 0, 1], stiff: 0.12 });
  // Runenbänder über beide Schultern, das linke länger
  const stole = [1, -1].map((m) => panelChains(rig, m > 0 ? 'stl' : 'str', 'chest', [[[m * 0.092, ny + 0.0, 0.092], [m * 0.1, sh - 0.09, 0.172], [m * 0.092, sh - 0.25, 0.205], [m * 0.09, hip + 0.0, 0.192], [m * 0.1, hip - 0.22, 0.21], [m * 0.108, hip - (m > 0 ? 0.48 : 0.34), 0.235]]], 5, { out: [0, 0, 1], stiff: 0.14, pad: 0.05 }));
  const bp: V3[] = [[0.085, hd[1] + H * 0.3, hd[2] + 0.0], [0.108, ny + 0.07, 0.085], [0.128, ny - 0.06, 0.17], [0.132, sh - 0.17, 0.215], [0.128, sh - 0.3, 0.225]], braid = panelChains(rig, 'br', 'head', [bp], 3, { out: [0, 0, 1], stiff: 0.16, pad: 0.07 });
  sleeveChains(rig, 1 + t * 0.05);
  // schwebende Teile
  const nSt = t >= 5 ? 4 : t >= 3 ? 3 : t >= 1 ? 2 : 1, stones: number[] = []; for (let i = 0; i < nSt; i++) stones.push(rig.bone('x_stone' + i, 'chest', [0.42 * Math.cos((i / nSt) * 2 * PI), sh + 0.12, 0.42 * Math.sin((i / nSt) * 2 * PI)]));
  const halo = t >= 4 ? rig.bone('x_halo', 'chest', [0, hd[1] + H * 0.5, -0.27]) : -1, wl = rig.at('wpnL'), foc: number[] = [];
  if (w === 'runefocus') foc.push(rig.bone('x_core', 'wpnL', [wl[0], wl[1] + 0.2, wl[2] + 0.04]), rig.bone('x_ring', 'wpnL', [wl[0], wl[1] + 0.2, wl[2] + 0.04]));
  if (w === 'crystal') { foc.push(rig.bone('x_core', 'wpnL', [wl[0], wl[1] + 0.27, wl[2] + 0.03])); for (let i = 0; i < 3 + (wt >= 3 ? 2 : 0); i++) foc.push(rig.bone('x_bit' + i, 'wpnL', [wl[0], wl[1] + 0.27, wl[2] + 0.03])); }

  const s = new Sculpt(rig, detail), robe = cloth(...ROBE[t]!), pale = cloth(...PALE[t]!), coat = tinted('#a6a6b2', '#5e5e6a'), tr: Paint = metal(TRIM[t]!, undefined, { rough: 0.34 }), band: Paint = t >= 3 ? { c: TRIM[t]!, rough: 0.6 } : t ? cloth('#b3a686', '#94876a') : cloth('#847863', '#6c6250'), gl = glow(TIER_GLOW[t]!, 0.85), dull = cloth('#5b5348'), sign: Paint = t >= 1 ? { ...gl, glow: [0, 0.5, 0.65, 0.85, 0.9, 0.95][t]! } : dull, lea = leather('#5a4334', '#3a2b22'), flesh = skin('#c2a48e', '#a3836f');

  torso(s, robe, { chest: 0.98, waist: 0.92, depth: 0.95 }); jerkin(s, pale, robe, band, { back: false, top: 0.6 });
  s.both(() => { arm(s, robe, { r: 1.08, sleeve: 0.5, to: 0.56 }); arm(s, pale, { r: 0.92, from: 0.5 }); fist(s, flesh, { size: 0.94, open: w === 'staff' ? 0 : 1 }); leg(s, robe, { r: 0.95 }); boot(s, lea, { sole: leather('#1f1814'), shaft: 0.55, size: 1.02, toe: 0.25, cuff: t >= 2 ? tr : lea }); bellSleeve(s, robe, { hem: band, len: 1 + t * 0.05 }); });
  skirt(s, rn, robe, { ...robeShape, hem: band, edge: band, folds: 1.25, foldN: 8, nu: 22, nv: 7, wear: t ? 0.02 : 0.1, bulge: 0.1 });
  const fp = panel(s, front, pale, { w: (v) => 0.066 + 0.035 * v, nu: 4, nv: 8, folds: 0.005, foldN: 1.5, edge: band, edgeW: 0.12, hem: band, hemW: 0.07, wear: t ? 0 : 0.08 }); if (t >= 2) for (let i = 0; i < 3; i++) rune(s, fp.f, i + 1, 0.5, 0.36 + i * 0.2, 0.17, 0.045, sign, { skin: fp.skin, from: fp.from, w: 0.008 });
  // Mantel und Schulterlagen
  cape(s, cn, coat, { ...mantleShape, hem: band, edge: band, folds: 1.5, wear: t ? 0.02 : 0.13, nu: 16, nv: 11 });
  belt(s, lea, { buckle: tr, r: [0.15, 0.122], h: 0.026, y: hip + 0.075 });
  stole.forEach((P, k) => { 
    const q = panel(s, P, coat, { w: (v) => 0.036 + 0.014 * v, nu: 3, nv: 12, folds: 0.003, foldN: 1, edge: band, edgeW: 0.15, hem: band, hemW: 0.08, cut: (u) => 0.1 * Math.abs(u - 0.5) * 2 }); for (let i = 0; i < (k ? 3 : 4); i++) rune(s, q.f, i + k * 2, 0.5, 0.42 + i * 0.135, 0.24, 0.036, sign, { skin: q.skin, from: q.from, w: 0.0085 }); });
  const low = pelerine(s, robe, { y0: ny + 0.02, drop: 0.24, w: 1.28, wing: 0.03 + t * 0.022, hem: band, ph: 0.4, over: { paint: coat, hem: band, to: 0.52 } }); if (t >= 2) for (let i = 0; i < 10; i++) rune(s, low.f, i, (i + 0.5) / 10, 0.7, 0.015, 0.075, sign, { skin: low.skin, from: low.from, w: 0.008, lift: 0.01 });
  fanCollar(s, robe, coat, t ? tr : band, { h: 0.82 + t * 0.09, points: t >= 4 ? 0.07 : t >= 2 ? 0.03 : 0 });
  s.gem([0, ny - 0.045, 0.142], 0.026 + t * 0.002, 0.036, t ? gl : tr, { skin: 'chest', noOcc: true });
  scholarHead(s, { skin: flesh, hair: cloth('#cfcac0', '#a39d96', { noise: 0.1 }), eyes: glow(t >= 3 ? TIER_GLOW[t]! : '#8fc4ff', 0.95), circlet: tr, stone: t ? gl : tr, tier: t, braid: { names: braid.names, pts: bp } });
  // Hüfte: Buch links, Schriftrollen rechts
  s.at([0.225, hip - 0.1, 0.02], [0, PI / 2 - 0.15, 0.12], 1, () => grimoire(s, leather('#6b3f36', '#47271f'), tr, t ? gl : tr, 'hips')); s.tube([[0.165, hip + 0.06, 0.03], [0.215, hip + 0.02, 0.03], [0.222, hip - 0.02, 0.02]], 0.008, tr, { skin: 'hips', seg: 4 });
  for (const [x, z, r] of [[-0.2, 0.05, 0.3], [-0.215, -0.005, 0.12]] as const) s.at([x, hip - 0.03, z], [r, 0, 0.12], 1, () => { s.tube([[0, -0.11, 0], [0, 0.07, 0]], 0.018, cloth('#cdbf9d', '#a69675'), { skin: 'hips', seg: 7, steps: 2 }); s.tube([[0, -0.03, 0], [0, -0.01, 0]], 0.021, lea, { skin: 'hips', seg: 7, steps: 1 }); });

  for (let i = 0; i < nSt; i++) runeStone(s, 'x_stone' + i, i * 2 + 1, cloth('#8f8b8e', '#615e69'), tr, t ? { ...gl, glow: 0.95 } : glow('#8fb4d8', 0.7)); if (halo >= 0) eclipseHalo(s, 'x_halo', tr, gl, 0.24 + (t - 4) * 0.03, t >= 5 ? 15 : 11);
  let style: StyleId = 'focus', tip = 0.12; if (w === 'staff') { style = 'staff'; s.weapon('R', (k) => { tip = arcStaff(s, k, wt); }); } else if (w === 'runefocus') runeDisc(s, 'x_core', 'x_ring', wt); else shardCrystal(s, 'x_core', foc.slice(1).map((_, i) => 'x_bit' + i), wt);
  const disc = w === 'runefocus';
  const extra = ({ S, t: T, clip, u }: ExtraCtx) => {
    const c = S.p[2]!, off = clip === 'death' ? Math.max(0, 1 - u * 1.3) : 1, cast = clip.startsWith('cast') || clip === 'channel' || clip === 'summon' || clip.startsWith('attack') || clip === 'heavy' ? Math.max(0, 1 - Math.abs(u - 1.2) / 0.9) : 0;
    stones.forEach((b, i) => { const a = T * 0.55 + (i / nSt) * 2 * PI, r = 0.44 - 0.1 * cast; S.p[b]!.set(c.x + Math.cos(a) * r, c.y + 0.26 + 0.05 * Math.sin(T * 1.6 + i * 2.1) + 0.2 * cast, c.z + Math.sin(a) * r - 0.02); S.q[b]!.setFromAxisAngle(UP, PI / 2 - a).multiply(qx.setFromAxisAngle(AX, -0.3)); S.s[b] = off; });
    if (halo >= 0) { S.p[halo]!.y += 0.012 * Math.sin(T * 1.1); S.q[halo]!.multiply(qy.setFromAxisAngle(v3.set(0, 0, 1), Math.sin(T * 0.35) * 0.35)); S.s[halo] = off; }
    foc.forEach((b, i) => { const p = S.p[b]!, q = S.q[b]!; p.y += 0.018 * Math.sin(T * 1.9) + 0.05 * cast; S.s[b] = off * (1 + 0.18 * cast);
      if (disc) q.multiply(qx.setFromAxisAngle(AX, 0.36)).multiply(qy.setFromAxisAngle(UP, (i ? -0.7 : 1.1) * T)); else if (!i) q.multiply(qy.setFromAxisAngle(UP, T * 0.9)); else { const a = T * 1.5 + (i / (foc.length - 1)) * 2 * PI, r = 0.13 + 0.05 * cast; p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; p.y += 0.05 * Math.sin(T * 2.3 + i * 1.7); q.multiply(qy.setFromAxisAngle(UP, -T * 2 + i)); } });
  };
  return { key: `arcanist|${w}|${t}|${wt}`, geometry: s.finish(), rig, style, height: 1.88, tip: [0, 0, tip], extra, gait: { swing: 0.45, swingR: style === 'staff' ? 0.12 : 0.4, stride: 0.85, lift: 0.7, sway: 0.6, lean: 0.7 }, opts: { handL: style === 'staff' ? 'grip' : 'up' }, stance: { spine: [0, 0.02, 0], chest: [-0.03, 0.03, 0], head: [0.03, 0, 0], ...(style === 'staff' ? { R: [-0.5, -0.46, 0.4] as V3, dR: [-0.04, 1, 0.05] as V3 } : {}) } };
}
export const ARCANIST: Record<string, Builder> = { arcanist };
