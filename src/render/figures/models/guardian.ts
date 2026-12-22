/** Wächter: schwere Platte, geschlossener Helm, Wappenrock und Umhang in Spielerfarbe. */
import type { FigureLook } from '../../../contracts/sim';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { FigureModel } from '../model';
import type { StyleId } from '../anim/clips';
import { arm, boot, cloth, fist, glow, leather, leg, metal, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, cuirass, fur, gauntlet, greave, pauldron, sash, strap, tassets, vambrace } from '../parts/gear';
import { helm } from '../parts/helms';
import { TIER_GLOW, greatsword, hammer, shield, sword } from '../parts/weapons';

const STEEL: [string, string][] = [['#5f5b58', '#3a3735'], ['#686a70', '#3c3e45'], ['#6b7078', '#3b3f4a'], ['#626a80', '#343a50'], ['#8a8178', '#4c4642'], ['#4a4260', '#25203a']];
const TRIM = ['#5f4d3b', '#80633f', '#a8a49a', '#b98a3c', '#dba342', '#c9566f'];
export function guardian(look: FigureLook, detail: number): FigureModel {
  const t = look.armorTier, wt = look.weaponTier, w = look.weapon, rig = bipedRig(body({ shW: 0.232, hipW: 0.118, neckH: 0.215, head: 0.235, armU: 0.3, legU: 0.44, legL: 0.43 }));
  const capeShape = { y1: t >= 3 ? 0.2 : 0.42, w0: 0.235, w1: t >= 3 ? 0.43 : 0.38, z0: -0.185, z1: -0.36, cols: 3, segs: 4 }, cn = capeChains(rig, capeShape), hip = rig.body.hipH;
  const front: V3[] = [[0, hip + 0.03, 0.142], [0, hip - 0.16, 0.175], [0, hip - 0.32, 0.18], [0, hip - 0.5, 0.18]]; rig.chain('tab', 'hips', front, { stiff: 0.08, gravity: 6, drag: 4, pad: 0.05 });
  const s = new Sculpt(rig, detail), st: Paint = metal(STEEL[t]![0], STEEL[t]![1]), tr: Paint = metal(TRIM[t]!, undefined, { rough: 0.34 }), gl = glow(TIER_GLOW[t]!, 0.8), mail = metal('#4a4f5c', '#33363f', { rough: 0.7, noise: 0.45 }), lth = leather('#3b2a21', '#271b16'), tab = tinted('#a4a4b0', '#5d5d6a'), rune = t >= 3 ? gl : undefined;
  torso(s, mail, { chest: 1.02, waist: 1.08, depth: 1.05 }); s.both(() => { arm(s, mail, { r: 1.12, muscle: 1.12 }); leg(s, lth, { r: 1.16, muscle: 1.08 }); fist(s, lth, { size: 1.12 }); boot(s, t ? st : lth, { sole: leather('#1a1412'), shaft: 0.42, size: 1.22, ...(t ? {} : { cuff: lth }) }); gauntlet(s, t ? st : lth, { trim: tr, k: 1.14 }); vambrace(s, t ? st : lth, { trim: tr, k: 1.14, elbow: t >= 1, ...(rune ? { glow: rune } : {}) }); greave(s, st, { trim: tr, k: 1.2, thigh: t >= 2, spike: t >= 4 ? 1 : 0 }); });
  cuirass(s, st, { trim: tr, k: 1.03, depth: 1.08, belly: t >= 1 }); tassets(s, t ? st : lth, { trim: tr, len: 0.24 + t * 0.008, k: 1.12 }); belt(s, lth, { buckle: tr, pouch: leather('#54402f', '#3a2b21'), pouches: t < 3 ? 2 : 1, r: [0.166, 0.13] });
  // ungleiche Schultern: die Schildseite trägt die größere Platte
  const big = { trim: tr, size: 1.3 + t * 0.035, layers: t >= 2 ? 4 : 3, cap: tinted('#b4b4c0', '#8c8c98', 0.9), flare: 0.28 + t * 0.03, ...(t >= 4 ? { spike: 0.8 } : {}), ...(t >= 3 ? { glow: gl } : {}) }; pauldron(s, st, big); s.right(() => pauldron(s, st, { ...big, cap: st, size: 1.12 + t * 0.035, layers: 3 }));
  helm(s, st, { trim: tr, eyes: glow(t >= 3 ? TIER_GLOW[t]! : '#4f9cff', 0.8), k: 1.12, crest: t >= 5 ? 'horns' : t >= 4 ? 'wings' : t >= 2 ? 'plume' : 'fin', crestPaint: t <= 3 ? tinted('#b0b0bc', '#7a7a88') : tr, horn: metal('#3a3548', '#c8657e') });
  if (t >= 1) fur(s, cloth(t >= 4 ? '#7d7688' : '#4a3d33', t >= 4 ? '#b9b2c4' : '#8a7762'), { n: 24, len: 0.1, r: 1.12, y: rig.at('neck')[1] - 0.02 });
  cape(s, cn, tab, { ...capeShape, hem: tr.c === TRIM[0] ? tinted('#5a5a64') : { c: TRIM[t]!, rough: 0.6 }, wear: t < 2 ? 0.1 : 0.03, folds: 1.15 });
  const f = sash(s, 'tab', tab, { pts: front, w0: 0.105, w1: 0.12, point: 0.16, edge: { c: TRIM[t]!, rough: 0.6 }, hem: { c: TRIM[t]!, rough: 0.6 }, wear: t < 2 ? 0.08 : 0 }); void f;
  strap(s, lth, [-0.17, 1.4, 0.12], [0.12, 1.06, 0.12], { w: 0.02, bulge: 0.085 }); if (t >= 2) s.gem([0, 1.29, 0.176], 0.026, 0.036, gl, { skin: 'chest', noOcc: true });
  let style: StyleId = 'shield', tip = 0.96; if (w === 'hammer') { s.weapon('R', (k) => { tip = hammer(s, k, wt); }); style = 'maul'; } else if (w === 'greatsword') { s.weapon('R', (k) => { tip = greatsword(s, k, wt); }); style = 'great'; }
  else { s.weapon('R', (k) => { tip = sword(s, k, wt, { len: 0.84, w: 0.042 }); }); s.held('L', (k) => shield(s, k, wt, tinted('#9a9aa6', '#6a6a76', 0.85, { metal: 0.4, rough: 0.5 }))); }
  return { key: `guardian|${w}|${t}|${wt}`, geometry: s.finish(), rig, style, height: 1.92, tip: [0, 0, tip], gait: { swingR: style === 'shield' ? 0.4 : 0.12, swing: style === 'shield' ? 0.35 : 0.12, sway: 0.85, bob: 1.2 }, opts: { handL: style === 'shield' ? 'up' : 'grip', grip2: style === 'maul' ? 0.36 : -0.2, wide: 0.035 } };
}
