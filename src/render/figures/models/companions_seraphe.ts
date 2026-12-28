/** Seraphe: Heilerin, die sich um alle sorgt. Weiße Flügelhaube mit Schleier, dahinter ein offener Lichtbogen, strohgoldene Pelerine und Stola über elfenbeinfarbener Tunika, am Gürtel Verbandstasche, Heilkräuter und Gebetsperlen, dazu der Mandelstab. */
import type { Builder } from './index';
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { arm, boot, fist, glow, leg, tinted, torso } from '../parts/body';
import { dye, eased, fleshOf, hairOf, hairShell, live, person, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, cowl, pauldron, skirtChains, sunMark } from '../parts/gear';
import { PI, banner, bannerChain, lerp } from './soulcaller_parts';
import { keyOf, spinOrb } from './companions_parts';
import { hangingSleeve, mandorlaStaff, openArch, veilChains, wingedVeil } from './companions_seraphe_parts';
import { box, hoop } from './npcs_parts';
import { robeSkirt } from './npcs_robe';

const FACE: Person = { tone: '#e3b498', deep: '#b0755f', warm: '#df8f80', iris: '#5fae93', rim: '#23463d', brow: '#6e452e', lips: '#c07a70', lipLow: '#d28f84', scalp: '#6b4029', own: 0.56, ears: false,
  build: { wide: 0.02, jaw: -0.04, nose: [0.9, 0.92, 0], cheek: 0.25, open: 0.95, browW: 0.6, browTilt: -0.85, browUp: 0.01, lip: 1.08,
    /* sorgt sich um alle: große runde Augen, außen weich gesenkt, viele Wimpern; kleiner herzförmiger Mund */ eye: { w: 1.02, up: 1.06, low: 1.1, slant: -0.014, peak: 0.92, arc: 1.05, fold: 1.1, line: 0.85, lash: 1.05, rich: true, ink: '#3a211a', iris: 1.06, core: '#cfeadb', coreMix: 0.45, ring: 0.88, pupil: 1.12 }, brow: { arch: 1.2, end: 0.8, from: 0.004 }, mouth: { w: 0.84, up: 1.05, low: 1.12, bow: 2.2, smile: 0.001, round: 1.2 } } };

export const seraphe: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.178, hipW: 0.1, neckH: 0.225, neck: 0.05, head: 0.234, armU: 0.278, armL: 0.262, legU: 0.445, legL: 0.435, foot: 0.15 })), hip = rig.body.hipH, sh = rig.at('armL')[1], veilY = hip - 0.3, c = rig.at('head'), H = rig.body.head, n = rig.at('neck');
  const rs = { y0: hip + 0.03, y1: 0.06, r0: [0.142, 0.116] as [number, number], r1: [0.28, 0.31] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...rs, pad: 0.03 }), vn = veilChains(rig, veilY);
  const front: V3[] = [[0, sh - 0.06, 0.15], [0, hip + 0.1, 0.182], [0, hip - 0.12, 0.262], [0, hip - 0.36, 0.318], [0, hip - 0.6, 0.33]]; bannerChain(rig, 'stola', 'chest', front, [0, 0, 1], { pad: 0.12, stiff: 0.2, drag: 4 }); { const p = rig.at('wpnR'); rig.bone('x_orb', 'wpnR', [p[0], p[1], p[2] + 0.82]); } rig.bone('x_halo', 'head', [0, c[1] + H * 0.66, c[2] - H * 0.54]); faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.9)), gold = plateOf('#d9b05c', '#a07a34'), ivory = dye('#f0e8d2', '#cdbf9e', { noise: 0.08 }), linen = dye('#c9b893', '#a08e68'), umber = dye('#8b6f58', '#5f4a3b'), tab = tinted('#c4c4c8', '#94949c'), hair = hairOf('#7a4a2f', '#a86d45'), soul = glow('#6be8c4', 0.9), sage = dye('#a9c0b4', '#7b978b', { noise: 0.1 }), lining: Paint = { c: '#b98a5a', c2: '#d3aa74', raw: true, ao: false, noise: 0.08 }, thread: Paint = { c: '#f6edd4', raw: true, noise: 0, ao: false, glow: 0.4 }, hide = dye('#7a5538', '#573b27', { noise: 0.24 });
  torso(s, ivory, { waist: 0.86, bust: 0.75, chest: 0.98, depth: 0.96 });
  s.both((sd) => { arm(s, ivory, { r: 0.94, sleeve: 0.3, to: 0.6 }); arm(s, linen, { r: 0.86, from: 0.52 }); fist(s, fleshOf(FACE), { size: 0.94, open: sd > 0 ? 1 : 0 }); leg(s, umber, { r: 0.95, from: 0.3 }); boot(s, hide, { sole: dye('#3a2a1e'), shaft: 0.35, size: 0.9 }); hangingSleeve(s, ivory, gold, lining); });
  // dunkles Unterkleid mit tiefen Falten, darüber die kürzere helle Tunika mit Zipfelsaum
  robeSkirt(s, rn, umber, { ...rs, folds: 7, depth: 0.2, nu: 30, nv: 5, hem: linen, hemW: 0.08 });
  const y0 = hip + 0.16, onRobe = (v: number) => Math.max(0, (v * 0.6 - 0.13) / 0.9); tunic(s, ivory, gold, y0, rn, onRobe);
  const st = banner(s, 'stola', tab, front, { w0: 0.085, w1: 0.13, edge: gold, hem: gold, point: 0.1, folds: 0.4, nv: 9 }), stSkin: Skin = (_x, y) => { const k = Math.min(3.999, Math.max(0, ((front[0]![1] - y) / (front[0]![1] - front[4]![1])) * 4 - 0.5)), i = Math.min(3, Math.floor(k)), f = k - i; return i < 3 ? ['stola' + i, 1 - f, 'stola' + (i + 1), f] : ['stola3', 1]; };
  sunMark(s, { fn: st, skin: stSkin }, [0.5, 0.78], [0.24, 0.055], thread, { n: 8, star: true, ray: 1.5, from: [0, hip - 0.3, 0], lift: 0.016 }); for (const v of [0.6, 0.66]) s.fine(() => s.crack(st, [[0.86, v], [0.5, v + 0.012], [0.14, v]], 0.005, thread, { skin: stSkin, from: [0, hip - 0.2, 0], lift: 0.015, even: true }));
  belt(s, hide, { y: hip + 0.15, r: [0.134, 0.144], h: 0.024, buckle: gold });
  // Gebetsperlen links, Verbandstasche mit Kreuz und Kräuterbund rechts
  { const bead = (i: number): V3 => { const k = i / 11; return [0.105 + 0.045 * Math.sin(k * PI), hip + 0.15 - 0.3 * Math.sin(k * PI) ** 0.8 * (0.7 + 0.3 * k), 0.13 + 0.07 * Math.sin(k * PI) - 0.05 * k]; }; for (let i = 0; i < 12; i++) s.ball(bead(i), i === 6 ? 0.017 : 0.0115, i % 4 === 2 ? gold : umber, { skin: ['hips'], seg: 6, rows: 4, noOcc: true }); }
  s.at([-0.19, hip - 0.02, 0.08], [0.06, -1.05, 0.04], 1, () => { box(s, [0, 0, 0], [0.066, 0.058, 0.03], hide, 'hips', { hatch: 1.2 }); box(s, [0, 0.026, 0.008], [0.071, 0.038, 0.03], linen, 'hips', { hatch: 0.4 }); for (const [w, h] of [[0.008, 0.024], [0.024, 0.008]] as const) box(s, [0, 0.02, 0.041], [w, h, 0.003], soul, 'hips', { line: false }); s.loft([{ p: [-0.045, 0.07, 0], r: 0.024 }, { p: [0.045, 0.07, 0], r: 0.024 }], ivory, { skin: 'hips', seg: 8, caps: true, crease: 40, noOcc: true }); });
  s.tube([[-0.13, hip + 0.16, 0.09], [-0.17, hip + 0.06, 0.09]], 0.009, hide, { skin: 'hips', seg: 4, steps: 1, noOcc: true });
  s.at([0.17, hip + 0.1, -0.02], [0.1, 0.5, 0.15], 1, () => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.24; s.horn([[0, 0, 0], [Math.sin(a) * 0.05, -0.07, 0.012 * (i % 2)], [Math.sin(a) * 0.11, -0.15, 0.02 * (i % 2)]], 0.014, i % 2 ? sage : dye('#6f8f63', '#4f6b48'), { skin: 'hips', seg: 5, steps: 3, flat: 0.5, noOcc: true, taper: 2.4 }); } });
  // Pelerine in Spielerfarbe mit gestickten Schwingen, Fibel mit Seelenstein
  cowl(s, tab, { w: 1.34, h: 0.075, drop: 0.26, edge: gold }); s.at([0, sh - 0.005, 0.176], [-0.1, 0, 0], 1, () => { s.gem([0, 0, 0.004], 0.03, 0.036, soul, { skin: 'chest', noOcc: true }); hoop(s, [0, 0, 0], [0.034, 0.04], 0.006, gold, 'chest', { n: 10 }); s.both((g) => { for (let i = 0; i < 3; i++) s.horn([[0.034, 0.008 - i * 0.012, 0], [0.07 - i * 0.008, 0.022 - i * 0.022, -0.004], [0.108 - i * 0.018, 0.03 - i * 0.034 + (g > 0 ? 0.004 : 0), -0.018]], 0.012, gold, { skin: 'chest', seg: 4, steps: 3, flat: 0.45, noOcc: true, line: false }); }); });
  if (t >= 3) s.right(() => pauldron(s, gold, { size: 0.8, layers: 2, flare: 0.4 }));
  s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.058, 0.082, v); return [Math.sin(a) * r, n[1] + 0.058 - 0.05 * v, Math.cos(a) * r - 0.012]; }, ivory, { skin: ['neck', 'chest'], nu: 14, nv: 2, from: [0, n[1], 0], thick: 0.008, hem: gold, hemW: 0.2 });
  // Kopf: Mittelscheitel, zwei Wellen rahmen das Gesicht
  s.keep(() => {
    person(s, FACE); hairShell(s, FACE, hair, { line: (a) => lerp(0.85, 0.42, Math.min(1, a / 1.3) ** 1.3), grow: 0.035, n: 9, rib: 0.016, nu: 22, nv: 5, /* hinten flach, sonst sticht es durch den Schleier */ vol: (a) => -0.05 * Math.min(1, Math.max(0, (Math.abs(a) - 1.45) / 0.45)) });
    s.both(() => { tress(s, FACE, hair, [[0, 0.86, 0.04], [0.42, 0.79, 0.075], [0.85, 0.62, 0.1], [1.12, 0.42, 0.11], [1.1, 0.2, 0.1], [0.95, -0.05, 0.12], [1.05, -0.3, 0.1]], 0.085, { flat: 0.5, skin: ['head', 'neck'], steps: 10 }); tress(s, FACE, { ...hair, c: '#8d5636' }, [[0, 0.85, 0.035], [0.36, 0.8, 0.055], [0.7, 0.68, 0.075], [0.98, 0.5, 0.085], [1.02, 0.32, 0.09]], 0.05, { flat: 0.5 }); });
    wingedVeil(s, vn, sage, ivory, gold, veilY); openArch(s, gold, soul, { r: 0.27 + t * 0.005, bone: 'x_halo' });
  });
  let tip = 0.9; s.weapon('R', (k) => { tip = mandorlaStaff(s, k, wt, gold, tab, 'x_orb'); }); const orb = rig.id('x_orb'), ring = rig.id('x_halo');
  return { key: keyOf('c_healer', look), geometry: s.finish({ ao: 0.85 }), rig, style: 'staff', tint: '#d6ac5c', height: 1.95, tip: [0, 0, tip], gait: { swing: 0.22, swingR: 0.1, sway: 0.9, bob: 0.7, stride: 0.9, lift: 0.75 }, stance: { R: [-0.64, -0.44, 0.34], dR: [-0.08, 1, 0.02], L: [0.16, -0.44, 0.6], head: [0.05, 0, 0.04], chest: [0, 0.05, 0.02] }, opts: { wide: -0.005, reach: tip + 0.26 }, extra: (x) => { spinOrb(x, orb, 0.5); x.S.q[ring]!.multiply(qa.setFromEuler(tilt.set((-0.58 * x.view.z) / Math.max(0.3, Math.hypot(x.view.x, x.view.z)), 0.3 * x.view.x, 0))); live(x, { seed: 2.3, smile: 0.35, beam: 0.6, lids: 0.12, brows: 0.15, tilt: 0.6, gaze: 0.9 }); } };
};
/** Helle Übertunika: hoch gegürtet, seitlich länger als vorn, folgt ab der Hüfte den Robenketten. */
function tunic(s: Sculpt, p: Paint, hem: Paint, y0: number, chains: string[], along: (v: number) => number) {
  const n = chains.length, sk: Skin = (_x, y, _z, u, v) => { const hipY = s.rig.body.hipH, w = along(v); if (y > hipY - 0.03) return ['hips', y > hipY + 0.05 ? 0.4 : 0.9, 'spine', y > hipY + 0.05 ? 0.6 : 0.1]; const f = (u * n) % n, i = Math.floor(f), k = f - i, seg = Math.min(2, Math.floor(w * 3)); return [chains[i % n]! + seg, 1 - k, chains[(i + 1) % n]! + seg, k]; };
  s.cloth((u, v) => { const a = u * 2 * PI, L = 0.5 + 0.13 * Math.abs(Math.sin(a)) ** 3 + (Math.cos(a) < 0 ? 0.1 * Math.cos(a) ** 2 : 0), k = 1 + (0.05 * Math.sin(a * 8) + 0.035 * Math.sin(a * 5 + 1)) * v; return [Math.sin(a) * lerp(0.134, 0.275, v ** 0.85) * k, y0 - v * L, Math.cos(a) * lerp(0.128, 0.27, v ** 0.85) * k * (1 - 0.2 * Math.max(0, Math.cos(a)) ** 5 * v ** 0.5)]; }, p, { skin: sk, nu: 26, nv: 7, from: [0, y0 - 0.2, 0], hem, hemW: 0.06, thick: 0.012, crease: 70, shade: (u, v) => 1.05 + 0.32 * v * Math.sin(u * 2 * PI * 8) - 0.1 * v });
}
const tilt = new THREE.Euler(), qa = new THREE.Quaternion();
