/** Wächter: Paladin mit der schwarzen Sonne im Rücken – Elfenbeinplatte, Flügelhelm, drehender Strahlenkranz, Lapisumhang (Spielerfarbe). */
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { FigureModel } from '../model';
import type { StyleId } from '../anim/clips';
import { arm, boot, cloth, fist, glow, leather, leg, metal, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, cuirass, fur, gauntlet, greave, pauldron, sash, strap, tassets, vambrace } from '../parts/gear';
import { helm } from '../parts/helms';
import { TIER_GLOW, greatsword, hammer, shield, sword } from '../parts/weapons';

const IVORY: [string, string][] = [['#8f877a', '#5e564c'], ['#a69c8a', '#6b6254'], ['#b9ae99', '#766c5c'], ['#cabfa8', '#82776a'], ['#d8cdb6', '#8d8170'], ['#e2d8c2', '#93866f']];
const GOLD = ['#6f5b3e', '#8f7142', '#a98548', '#c29a4c', '#d8ac52', '#ecc56a'];

/** Strahlenkranz: Ring mit Zacken um eine leere, dunkle Mitte; Stufe 0 ist ein Bruchstück, Stufe 5 ein doppelter Kranz. */
function sunWheel(s: Sculpt, c: V3, t: number, gold: Paint) {
  const n = 16, have = [7, 10, 13, 16, 16, 16][t]!, R = 0.27 + t * 0.012, sk = 'x_sun'; s.at(c, [0, 0, 0], 1, () => {
    const arc = (r: number, w: number, a0: number, a1: number, pa: Paint) => { const m = 24, rings: import('../core/sculpt').Ring[] = []; for (let i = 0; i <= m; i++) { const a = a0 + ((a1 - a0) * i) / m; rings.push({ p: [Math.sin(a) * r, Math.cos(a) * r, 0], r: [w * 0.5, w], n: 4 }); } s.loft(rings, pa, { skin: sk, seg: 6, crease: 30, noOcc: true, caps: true }); };
    const end = (have / n) * Math.PI * 2 - 0.12; arc(R, 0.024, 0, have === n ? Math.PI * 2 : end, gold); if (t >= 2) arc(R * 0.78, 0.012, 0.15, Math.PI * 1.65, gold); if (t >= 3) arc(R * 0.9, 0.008, 0, Math.PI * 2, glow('#ffd58a', 0.6 + t * 0.05));
    for (let i = 0; i < have; i++) { const a = (i / n) * Math.PI * 2 + 0.06, l = (i % 2 ? 0.1 : 0.19) * (1 + t * 0.05) * (i === 3 && t < 3 ? 0.45 : 1), x = Math.sin(a), y = Math.cos(a), bend = i % 2 ? 0.05 : 0; s.horn([[x * R, y * R, 0], [x * (R + l * 0.5) + y * bend * 0.4, y * (R + l * 0.5) - x * bend * 0.4, 0], [x * (R + l), y * (R + l), 0]], i % 2 ? 0.017 : 0.028, t >= 4 && i % 2 === 0 ? { ...gold, c2: '#ffe2a0' } : gold, { skin: sk, seg: 4, steps: 2, flat: 0.45, noOcc: true }); }
  });
}
const SUN: V3 = [0.03, 1.6, -0.3], tilt = new THREE.Quaternion(), euler = new THREE.Euler(), spin = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
export function guardian(look: FigureLook, detail: number): FigureModel {
  const t = look.armorTier, wt = look.weaponTier, w = look.weapon, rig = bipedRig(body({ shW: 0.232, hipW: 0.118, neckH: 0.215, head: 0.235, armU: 0.3, legU: 0.44, legL: 0.43 }));
  const capeShape = { y1: t >= 3 ? 0.2 : 0.42, w0: 0.235, w1: t >= 3 ? 0.43 : 0.38, z0: -0.185, z1: -0.36, cols: 3, segs: 4 }, cn = capeChains(rig, capeShape), hip = rig.body.hipH;
  const front: V3[] = [[0, hip + 0.03, 0.142], [0, hip - 0.16, 0.175], [0, hip - 0.32, 0.18], [0, hip - 0.5, 0.18]]; rig.bone('x_sun', 'chest', SUN); rig.chain('tab', 'hips', front, { stiff: 0.08, gravity: 6, drag: 4, pad: 0.05 });
  const s = new Sculpt(rig, detail * 0.92), st: Paint = metal(IVORY[t]![0], IVORY[t]![1], { metal: 0.45 }), tr: Paint = metal(GOLD[t]!, undefined, { metal: 0.8 }), gl = glow(t >= 3 ? '#ffd58a' : TIER_GLOW[t]!, 0.8), mail = metal('#4a4f5c', '#33363f', { rough: 0.7, noise: 0.45 }), lth = leather('#3b2a21', '#271b16'), tab = tinted('#a4a4b0', '#5d5d6a'), rune = t >= 3 ? gl : undefined;
  torso(s, mail, { chest: 1.02, waist: 1.08, depth: 1.05 }); s.both(() => { arm(s, mail, { r: 1.12, muscle: 1.12 }); leg(s, lth, { r: 1.16, muscle: 1.08 }); fist(s, lth, { size: 1.12 }); boot(s, t ? st : lth, { sole: leather('#1a1412'), shaft: 0.42, size: 1.22, ...(t ? {} : { cuff: lth }) }); gauntlet(s, t ? st : lth, { trim: tr, k: 1.14 }); vambrace(s, t ? st : lth, { trim: tr, k: 1.14, elbow: t >= 1, ...(rune ? { glow: rune } : {}) }); greave(s, st, { trim: tr, k: 1.2, thigh: t >= 2, spike: t >= 4 ? 1 : 0 }); });
  cuirass(s, st, { trim: tr, k: 1.03, depth: 1.08, belly: t >= 1 }); tassets(s, t ? st : lth, { trim: tr, len: 0.24 + t * 0.008, k: 1.12 }); belt(s, lth, { buckle: tr, pouch: leather('#54402f', '#3a2b21'), pouches: t < 3 ? 2 : 1, r: [0.166, 0.13] });
  // ungleiche Schultern: die Schildseite trägt die größere Platte
  const big = { trim: tr, size: 1.3 + t * 0.035, layers: t >= 2 ? 4 : 3, cap: tinted('#b4b4c0', '#8c8c98', 0.9), flare: 0.28 + t * 0.03, ...(t >= 4 ? { spike: 0.8 } : {}), ...(t >= 3 ? { glow: gl } : {}) }; pauldron(s, st, big); s.right(() => pauldron(s, st, { ...big, cap: st, size: 1.12 + t * 0.035, layers: 3 }));
  helm(s, st, { trim: tr, eyes: glow('#ffd58a', 0.8), k: 1.12, crest: 'wings', hornLen: 0.92 + t * 0.09, crestPaint: t >= 4 ? { ...tr, c2: '#ffe2a0' } : { ...st, c2: '#e8dfca' } }); s.plate((u, v) => { const a = -0.95 + u * 2.6, r = 0.158, w = (v - 0.5) * 0.05; return [w, rig.at('head')[1] + 0.13 + Math.cos(a) * r, 0.004 - Math.sin(a) * r * 0.98]; }, tinted('#c4c4d0', '#9a9aa8'), { skin: 'head', nu: 7, nv: 1, trim: 0.14, from: [0, rig.at('head')[1] + 0.1, 0], trimPaint: tr, thick: 0.014 }); sunWheel(s, SUN, t, tr);
  if (t >= 2) fur(s, cloth('#8a8072', '#d8cfbc', { stipple: true }), { n: 18, len: 0.1, r: 1.12, y: rig.at('neck')[1] - 0.02 });
  cape(s, cn, tab, { ...capeShape, hem: t === 0 ? tinted('#5a5a64') : { c: GOLD[t]!, rough: 0.6 }, wear: t < 2 ? 0.1 : 0.03, folds: 1.15 });
  const f = sash(s, 'tab', tab, { pts: front, w0: 0.105, w1: 0.12, point: 0.16, edge: { c: GOLD[t]!, rough: 0.6 }, hem: { c: GOLD[t]!, rough: 0.6 }, wear: t < 2 ? 0.08 : 0 }); void f;
  strap(s, lth, [-0.17, 1.4, 0.12], [0.12, 1.06, 0.12], { w: 0.02, bulge: 0.085 }); if (t >= 2) s.gem([0, 1.29, 0.176], 0.026, 0.036, gl, { skin: 'chest', noOcc: true });
  let style: StyleId = 'shield', tip = 0.96; if (w === 'hammer') { s.weapon('R', (k) => { tip = hammer(s, k, wt); }); style = 'maul'; } else if (w === 'greatsword') { s.weapon('R', (k) => { tip = greatsword(s, k, wt); }); style = 'great'; }
  else { s.weapon('R', (k) => { tip = sword(s, k, wt, { len: 0.84, w: 0.042 }); }); s.held('L', (k) => shield(s, k, wt, tinted('#9a9aa6', '#6a6a76', 0.85, { metal: 0.4, rough: 0.5 }))); }
  return { key: `guardian|${w}|${t}|${wt}`, geometry: s.finish(), rig, style, height: 2, size: 1.07, extra: (c) => { const i = c.rig.id('x_sun'); if (c.clip === 'dodge') c.S.s[i]! *= 1 - 0.75 * Math.sin(Math.PI * c.u) ** 0.5; else if (c.clip === 'death') c.S.s[i]! *= 1 - 0.6 * c.u; // Rad klappt bei der Rolle ein
    c.S.q[i]!.multiply(tilt.setFromEuler(euler.set(-0.66 * c.view.z / Math.max(0.3, Math.hypot(c.view.x, c.view.z)), 0.3 * c.view.x, 0))).multiply(spin.setFromAxisAngle(Z, c.t * 0.35)); }, tip: [0, 0, tip], gait: { swingR: style === 'shield' ? 0.4 : 0.12, swing: style === 'shield' ? 0.35 : 0.12, sway: 0.85, bob: 1.2 }, opts: { handL: style === 'shield' ? 'up' : 'grip', grip2: style === 'maul' ? 0.36 : -0.2, wide: 0.035 } };
}
