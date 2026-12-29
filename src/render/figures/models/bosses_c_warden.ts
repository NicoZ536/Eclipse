/** Halvar, der Schneeräumer: bärenhafter alter Dienstmann im Fell über dem vereisten Panzer, Schnee auf dem Eisenhut, Reif im Bart. Auf dem Rücken trägt er die Schneestangen für den Pass, am Gürtel die Laterne (sein einziges Licht), in den Händen die beschlagene Schaufel. */
import * as THREE from 'three';
import { wrapAngle } from '../../../core/math';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, boot, cloth, fist, foreFrame, glow, leather, metal } from '../parts/body';
import { visage, type FaceOpt, shapeOf } from '../parts/face';
import { chainSkin, pauldron, sash, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, hash, lerp, pelt, phases, pose, tuck, type Fn } from './bosses_b_parts';
import { beard, lantern, sleeve, trouser } from './npcs_parts';
import { SNOW, icicle, snowPad, sway } from './enemies_d_glacier';
import { HALVAR, WARDEN_CLIPS, WARDEN_MOVES, bladeLoad, bladeRoll } from './bosses_c_warden_clips';

const raw = { raw: true, noise: 0.25 };
const COAT = cloth('#5b6d8c', '#46567a', raw), COATL = cloth('#7f90ab', undefined, raw), STEEL = metal('#93a0ad', '#6d7a8a', { ...raw, metal: 0.45 }), STEELD = metal('#667484', '#4c596b', { ...raw, metal: 0.35 }), BRASS = metal('#b49a62', '#8a7448', { ...raw, metal: 0.5 }), HIDE = leather('#7a6552', '#5d4c40', raw), WOOD = leather('#a3825c', '#80633f', { ...raw, noise: 0.35 }), FUR = cloth('#75665a', '#5b4e46', { raw: true, noise: 0.35, stipple: true }), TIPS = cloth('#8f8274', '#bdb8b0', { raw: true, noise: 0.25, stipple: true }), SCARF = cloth('#c2a052', '#a5853e', raw);
const ICE: Paint = { c: '#aecfe2', c2: '#dcebf3', raw: true, noise: 0.12, stipple: true, glow: 0.12, ao: false }, STEAM: Paint = { c: '#c3d3df', c2: '#e6eef2', raw: true, noise: 0.05, ao: false, glow: 0.3 }, LICHT = glow('#ffc05a', 0.95, '#ffe2a4'), HAIR = cloth('#c3cdd2', '#e6edf0', { raw: true, noise: 0.12 });
const FACE: FaceOpt = { tone: '#c79c80', deep: '#7d5a52', warm: '#cf8e6c', iris: '#5b7186', nose: [1.35, 1.5, 0.5], brow: HAIR, browW: 1.9, browTilt: -0.9, lids: 0.75, age: 0.9, jaw: 1.2, cheek: 1.3, smile: 0.15, lit: 1.45 };
/** Blattspitze entlang des Stiels */ const TIP = 1.34;

/** Schneeschaufel im Waffenrahmen: +Y zum Blatt, Mulde nach −X. Holzblatt, ringsum mit Eisen beschlagen */
function shovel(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const, W = 0.35, y0 = 0.68, blade: Fn = (u, v) => { const x = u * 2 - 1, w = W * (0.8 + 0.2 * Math.min(1, v * 2.4)); return [0.05 - 0.17 * x * x * (0.7 + 0.3 * v) - 0.13 * (1 - v) ** 3 + 0.05 * v * v, lerp(y0, TIP, v) - 0.05 * x * x * v, x * w]; };
  s.tube([[0.012, -0.5, 0], [-0.01, 0, 0.004], [0.006, 0.45, -0.004], [0.03, 0.82, 0], [0.055, 1.04, 0]], (t) => 0.032 * (1 + 0.06 * Math.sin(t * 21)), WOOD, { ...o, seg: 7, steps: 9, hatch: 0 });
  s.tube([[0.012, -0.5, -0.13], [0.0, -0.52, 0], [0.012, -0.5, 0.13]], (t) => 0.03 + 0.008 * Math.cos((t - 0.5) * 9), WOOD, { ...o, seg: 6, steps: 4, hatch: 0 }); // Quergriff
  for (const [a, b, p] of [[-0.12, 0.13, HIDE], [-0.42, -0.36, STEELD], [0.6, 0.66, STEELD]] as const) s.loft([[a - 0.01, 0.03], [a, 0.042], [b, 0.042], [b + 0.01, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), p, { ...o, seg: 7, crease: 30 });
  s.plate(blade, WOOD, { ...o, trimPaint: WOOD, nu: 8, nv: 5, trim: 0.03, from: [0.6, 1, 0], thick: 0.02, raise: 0.001, inner: true, hatch: PI / 2 });
  // Beschlag: breite Schneide vorn, schmale Seitenbänder, Rückenblech am Stiel, zwei Querbänder
  const strip = (u0: number, u1: number, v0: number, v1: number, p: Paint, nu: number, nv: number, grow = 1.05) => s.plate((u, v) => { const q = blade(lerp(u0, u1, u), lerp(v0, v1, v)); return [q[0], q[1] + (v1 >= 1 ? 0.035 * v : 0), q[2] * grow]; }, p, { ...o, trimPaint: p, nu, nv, trim: 0.08, from: [0.6, 1, 0], thick: 0.034, raise: 0.002, inner: true });
  strip(0, 1, 0.8, 1, STEEL, 8, 1); strip(0, 0.12, 0, 0.82, STEELD, 1, 4); strip(0.88, 1, 0, 0.82, STEELD, 1, 4); strip(0, 1, 0, 0.1, STEELD, 6, 1);
  for (const v of [0.34, 0.58]) strip(0.1, 0.9, v, v + 0.055, STEELD, 6, 1, 1);
  s.loft([[0.7, 0.03], [0.74, 0.056], [0.98, 0.05], [1.12, 0.02]].map(([y, r]) => ({ p: [0.06 + (y! - 0.7) * 0.05, y!, 0] as V3, r: [r! * 0.7, r!] as [number, number] })), STEELD, { ...o, seg: 6, caps: true, crease: 25 });
  for (const [z, l] of [[-0.26, 0.09], [0.12, 0.13], [0.3, 0.07]] as const) { const q = blade(0.5 + z / 0.72, 0.9); icicle(s, [q[0] + 0.03, q[1] - 0.03, q[2]], [q[0] + 0.05 + l, q[1] - 0.06, q[2]], 0.022, ICE, k); }
}

export function snowWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.4, legL: 0.38, ankle: 0.12, foot: 0.21, hipW: 0.17, spine: 0.2, chest: 0.27, shW: 0.36, shH: 0.23, neckH: 0.27, neck: 0.08, armU: 0.38, armL: 0.37, head: 0.3 })); rig.pos[3 * 3 + 2] = 0.06; rig.pos[4 * 3 + 2] = 0.13;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t;
  const coat = { y0: Y(0.06), y1: 0.36, r0: [0.36, 0.33] as [number, number], r1: [0.47, 0.46] as [number, number], az: [0.42, 2 * PI - 0.42] as [number, number], n: 6, segs: 2, name: 'rock' }, cn = skirtChains(rig, { ...coat, stiff: 0.09, gravity: 8, drag: 4, pad: 0.05 });
  const LA: V3 = [0.33, H + 0.06, 0.4]; rig.chain('lat', 'hips', [LA, [LA[0] + 0.015, LA[1] - 0.12, LA[2] + 0.01], [LA[0] + 0.02, LA[1] - 0.6, LA[2] + 0.02]], { stiff: 0.05, gravity: 12, drag: 2.2, pad: 0.13 });
  const sc: V3[] = [[-0.16, sh + 0.05, 0.27], [-0.2, sh - 0.16, 0.37], [-0.22, sh - 0.42, 0.4]]; rig.chain('schal', 'chest', sc, { stiff: 0.07, gravity: 6, drag: 3, pad: 0.06, radial: [0, 0, 1] });
  rig.chain('bart', 'head', [0.1, -0.35, -0.8, -1.25].map((y, i): V3 => [0, hd[1] + h * y, hd[2] + h * (0.62 + 0.06 * i)]), { hair: true, stiff: 0.12, gravity: 7, drag: 3, pad: 0.03, radial: [0, 0, 1], onto: 'chest' }); // hängt nur im Netz der Modelldatei
  // Schneestangen im Köcher auf dem Rücken, zwei tragen Wimpel
  const back = rig.bone('x_stangen', 'chest', [-0.12, Y(0.35), -0.4]), POLES: [V3, V3, number][] = [[[-0.2, Y(0.0), -0.4], [0.42, sh + 1.0, -0.52], 0.026], [[-0.13, Y(-0.05), -0.43], [0.24, sh + 1.18, -0.6], 0.028], [[-0.25, Y(0.05), -0.42], [0.6, sh + 0.74, -0.46], 0.025]], flags = [0, 1].map((i) => { const [a, b] = POLES[i]!, q: V3 = curve([a, b], 0.93), d = i ? -1 : 1; rig.chain('wimpel' + i, 'x_stangen', [q, [q[0] + 0.05 * d + 0.12, q[1] - 0.08, q[2] - 0.12], [q[0] + 0.2 + 0.05 * d, q[1] - 0.24, q[2] - 0.2]], { stiff: 0.04, gravity: 3, drag: 3, pad: 0.02, collide: false }); return q; });
  // Eis auf Panzer, Schulter, Hut und Bart: springt beim Phasenwechsel ab
  const ICES: { at: V3; host: string; d: V3 }[] = [{ at: [0.15, Y(0.72), 0.34], host: 'chest', d: [0.5, 0.4, 1] }, { at: [-0.17, Y(0.56), 0.37], host: 'chest', d: [-0.6, 0.3, 1] }, { at: [0.08, Y(0.36), 0.38], host: 'spine', d: [0.2, 0.1, 1] }, { at: [0.42, sh + 0.12, 0.0], host: 'chest', d: [1, 0.8, 0.2] }, { at: [0.02, hd[1] + h * 1.08, hd[2]], host: 'head', d: [-0.3, 1, -0.2] }, { at: [-0.3, Y(0.5), -0.28], host: 'chest', d: [-0.5, 0.5, -1] }], eis = ICES.map((e, i) => rig.bone('x_eis' + i, e.host, e.at));
  const VENTS: V3[] = [[0.27, sh + 0.13, 0.02], [-0.3, sh + 0.12, -0.02], [-0.38, Y(0.42), 0.2], [-0.1, sh + 0.08, -0.28], [0.3, Y(0.3), 0.24]], damp = VENTS.map((p, i) => rig.bone('x_dampf' + i, 'chest', p)), load = rig.bone('x_ladung', 'wpnR', rig.at('wpnR'));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.45), 0], bodySk: Skin = ['hips', 'spine', 'chest'];

  // ---- Leib: Fass von einem Mann im gesteppten Dienstrock
  const T: [number, number, number, number][] = [[-0.2, 0.27, 0.23, 0.24], [0, 0.345, 0.33, 0.29], [0.22, 0.37, 0.375, 0.3], [0.45, 0.375, 0.36, 0.32], [0.68, 0.385, 0.32, 0.33], [0.88, 0.37, 0.25, 0.31], [1.0, 0.29, 0.18, 0.25], [1.1, 0.15, 0.13, 0.16]];
  const trunk = (a: number, t: number, g = 0): V3 => { let i = 0; while (i < T.length - 2 && t > T[i + 1]![0]) i++; const p = T[i]!, q = T[i + 1]!, k = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), e = k * k * (3 - 2 * k), sa = Math.sin(a), ca = Math.cos(a); return [Math.sign(sa) * Math.abs(sa) ** 0.88 * (lerp(p[1], q[1], e) + g), Y(t), Math.sign(ca) * Math.abs(ca) ** 0.88 * ((ca > 0 ? lerp(p[2], q[2], e) : lerp(p[3], q[3], e)) + g)]; };
  s.loft(T.map(([t, x, z, b]) => ({ p: [0, Y(t), 0] as V3, r: [x, z] as [number, number], back: b, n: 2.25 })), COAT, { skin: bodySk, seg: 20, flat: true, caps: 'end', crease: 50, hatch: 0.1, shade: (a) => 0.9 + 0.22 * Math.abs(Math.sin(a * 7)) });
  // Brustpanzer: alt, zu eng geworden, mit der Zackenkrone der Burg in Messing; seitlich nur noch Riemen
  const plate: Fn = (u, v) => { const a = lerp(-1.12, 1.12, u), n = Math.exp(-((a / 0.42) ** 2)); return trunk(a, lerp(0.98 - 0.1 * n, 0.3 - 0.07 * n, v), 0.02); };
  s.plate(plate, STEEL, { skin: ['chest', 'spine'], trimPaint: STEELD, nu: 12, nv: 6, trim: 0.06, from: mid, thick: 0.026, studs: 7, studPaint: BRASS, ridge: (u) => 0.022 * Math.exp(-(((u - 0.5) / 0.06) ** 2)), hatch: 0.9 });
  s.plate((u, v) => trunk(PI + lerp(-1.0, 1.0, u), lerp(0.95, 0.36, v), 0.018), STEELD, { skin: ['chest', 'spine'], trimPaint: STEEL, nu: 7, nv: 4, trim: 0.07, from: mid, thick: 0.022 });
  s.plate((u, v) => { const x = u * 2 - 1, z = Math.abs(((u * 2.5 + 0.25) % 1) * 2 - 1); return plate(0.5 + x * 0.17, 0.46 - 0.26 * (1 - v) * (0.3 + 0.7 * (1 - z)) + 0.07 * v); }, BRASS, { skin: ['chest', 'spine'], nu: 10, nv: 1, trim: 0.1, from: mid, thick: 0.045, raise: 0.002, noOcc: true });
  s.both(() => { for (const t of [0.8, 0.5]) s.cloth((u, v) => trunk(lerp(1.0, 2.2, u), t + (0.5 - v) * 0.1, 0.03), HIDE, { skin: ['chest', 'spine'], nu: 5, nv: 1, from: mid, thick: 0.012 }); });

  // ---- Rockschöße mit Fellsaum, Gürtel, Hosen, Stiefel
  const rk = chainSkin(rig, cn), fold = (u: number) => 1 + 0.045 * Math.sin(u * 44), skirtF: Fn = (u, v) => { const a = lerp(coat.az[0], coat.az[1], u), k = 1 + (fold(u) - 1) * (0.3 + v); return [Math.sin(a) * lerp(0.36, 0.47, v) * k, lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(0.33, 0.46, v) * k]; };
  s.cloth(skirtF, COAT, { skin: rk, nu: 26, nv: 6, from: [0, 0.6, 0], thick: 0.024, crease: 60, edge: COATL, edgeW: 0.035, hatch: 0.05, shade: (u) => 1 + 0.2 * Math.sin(u * 44) });
  for (let i = 0; i < 22; i++) { const u = (i + 0.5) / 22, q = skirtF(u, 0.96), l = 0.11 + 0.05 * hash(i), a = lerp(coat.az[0], coat.az[1], u); s.horn([[q[0] * 0.99, q[1] + 0.05, q[2] * 0.99], [q[0] + Math.sin(a) * 0.045, q[1] - l * 0.3, q[2] + Math.cos(a) * 0.045], [q[0] + Math.sin(a) * 0.02, q[1] - l, q[2] + Math.cos(a) * 0.02]], 0.06, i % 3 ? FUR : TIPS, { skin: (_x, _y, _z) => (rk as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(0, 0, 0, u, 0.97), seg: 5, steps: 3, flat: 0.6, taper: 1.9, crease: 62 }); }
  s.loft([[-0.055, 0.345, 0.325], [-0.045, 0.375, 0.36], [0.045, 0.38, 0.375], [0.055, 0.35, 0.34]].map(([d, x, z]) => ({ p: [0, H + 0.045 + d!, 0.004] as V3, r: [x!, z!] as [number, number] })), HIDE, { skin: ['hips', 'spine'], seg: 18, flat: true, crease: 30 });
  s.plate((u, v) => [(u - 0.5) * 0.17, H + 0.045 + (0.5 - v) * 0.14, 0.385 - (u - 0.5) ** 2 * 0.1], BRASS, { skin: ['hips', 'spine'], trimPaint: BRASS, nu: 2, nv: 2, trim: 0.2, from: [0, H, 0], thick: 0.022 });
  s.at([-0.3, H - 0.03, 0.25], [0, -0.85, 0], 1, () => { s.loft([[-0.11, 0.07, 0.04], [-0.07, 0.09, 0.06], [0.05, 0.085, 0.055], [0.08, 0.075, 0.035]].map(([y, x, z]) => ({ p: [0, y!, 0] as V3, r: [x!, z!] as [number, number], n: 4 })), HIDE, { skin: 'hips', seg: 8, caps: true, crease: 30, flat: true }); s.loft([[0.0, 0.092, 0.066], [0.07, 0.092, 0.058], [0.095, 0.06, 0.03]].map(([y, x, z]) => ({ p: [0, y!, 0.004] as V3, r: [x!, z!] as [number, number], n: 4 })), COATL, { skin: 'hips', seg: 8, caps: 'end', crease: 30, flat: true }); });
  s.both((sd) => { trouser(s, cloth('#5d5a66', '#4b4957', raw), { r: 1.75, baggy: 0.1, to: 0.72 }); boot(s, HIDE, { size: 2.15, shaft: 0.62, sole: STEELD, toe: 0.08 }); const l = rig.at('shinL'), n = 9; // Gamaschen aus Fell, verschnürt
    s.loft([[-0.31, 0.12], [-0.29, 0.145], [-0.12, 0.165], [0.0, 0.172], [0.02, 0.14]].map(([y, r]) => ({ p: [l[0], l[1] + y!, -0.012] as V3, r: [r!, r! * 1.08] as [number, number] })), FUR, { skin: 'shinL', seg: 9, flat: true, crease: 50, hatch: 0 });
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + sd * 0.2, x = Math.sin(a), z = Math.cos(a), r = 0.165; s.horn([[l[0] + x * (r - 0.03), l[1] + 0.03, z * r - 0.012], [l[0] + x * (r + 0.04), l[1] + 0.0, z * (r + 0.04) - 0.012], [l[0] + x * (r + 0.025), l[1] - 0.1 - 0.03 * hash(i), z * (r + 0.025) - 0.012]], 0.052, i % 3 ? FUR : TIPS, { skin: 'shinL', seg: 5, steps: 2, flat: 0.6, taper: 1.8, crease: 62 }); }
    for (const y of [-0.08, -0.2]) s.loft([[-0.014, 0.15], [-0.008, 0.174], [0.008, 0.174], [0.014, 0.15]].map(([d, r]) => ({ p: [l[0], l[1] + y + d!, -0.012] as V3, r: [r!, r! * 1.06] as [number, number] })), HIDE, { skin: 'shinL', seg: 9, flat: true, crease: 30, noOcc: true });
  });

  // ---- Arme: weite Rockärmel, Fausthandschuhe mit Fellstulpe
  s.both(() => { sleeve(s, COAT, { r0: 0.15, r1: 0.112, to: 0.9, puff: 0.12, folds: 1.3 }); fist(s, HIDE, { size: 2.1 }); foreFrame(s, () => { const L = rig.body.armL; s.loft([[-L * 0.62, 0.1], [-L * 0.64, 0.135], [-L * 0.86, 0.15], [-L * 0.94, 0.13]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), FUR, { skin: 'foreL', seg: 9, crease: 45, caps: 'end' }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, c = Math.cos(a), d = Math.sin(a); s.horn([[c * 0.12, -L * 0.62, d * 0.12], [c * 0.185, -L * 0.78, d * 0.185], [c * 0.15, -L * 0.98, d * 0.15]], 0.05, i % 3 ? FUR : TIPS, { skin: 'foreL', seg: 5, steps: 2, flat: 0.6, taper: 1.8, crease: 62 }); } }); });
  // linke Schulter: Dienstkachel aus Stahl mit Messingrand; rechts nur Fell
  pauldron(s, STEEL, { trim: BRASS, size: 2.0, layers: 3, flare: 0.16 });
  // Fell über Schultern und Rücken: rechts dick und tief, links unter der Kachel, vorn offen
  const furSk: Skin = ['chest', 'shR', 'armR'];
  s.loft([[0.8, 0.4, 0.15, 0.38], [0.86, 0.46, 0.17, 0.42], [1.0, 0.4, 0.15, 0.38], [1.12, 0.25, 0.12, 0.29], [1.2, 0.15, 0.1, 0.17]].map(([t, x, z, b]) => ({ p: [-0.03, Y(t!), -0.03] as V3, r: [x!, z! - 0.05] as [number, number], back: b!, n: 2.2 })), FUR, { skin: ['chest', 'shR', 'shL'], seg: 16, flat: true, crease: 60, hatch: 0 });
  pelt(s, FUR, TIPS, { a0: 1.0, a1: 2 * PI - 0.95, r: [0.24, 0.2], y: sh + 0.13, z: -0.03, rows: 4, n: 20, len: 0.2, w: 0.062, skin: furSk, step: [0.075, 0.085], rise: 0.03 });
  s.right(() => armFrame(s, () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = -1.5 + i * 0.6 + r * 0.3, c = Math.cos(a), d = Math.sin(a), y = 0.06 - r * 0.13, l = 0.2 + 0.08 * hash(i + r * 7), q = 0.14 + r * 0.035; s.horn([[c * q, y + 0.05, d * q], [c * (q + 0.075), y - l * 0.3, d * (q + 0.075)], [c * (q + 0.05), y - l, d * (q + 0.05)]], 0.075, (i + r) % 3 ? FUR : TIPS, { skin: ['armL', 'shL'], seg: 5, steps: 3, flat: 0.55, taper: 1.9, crease: 62 }); } }));
  // Schal, einmal herum, ein Ende hängt über den Panzer
  { const ring: V3[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * 0.205, sh + 0.075 + 0.05 * -Math.cos(a) + 0.015 * Math.sin(a * 3), 0.06 + Math.cos(a) * 0.19]; }); s.tube(ring, (t) => 0.062 * (1 + 0.1 * Math.sin(t * 40)), SCARF, { skin: ['chest', 'neck'], seg: 7, steps: 16, caps: false, hatch: 0.6 }); }
  sash(s, 'schal', SCARF, { pts: sc, w0: 0.075, w1: 0.1, nu: 4, nv: 6, wear: 0.16, hem: cloth('#8a93a0', undefined, raw), edge: SCARF });

  // ---- Kopf: müdes, gutes Gesicht unter dem Eisenhut, Bart voller Reif
  visage(s, FACE); const shape = shapeOf(FACE); s.ball([0, hd[1] + h * 0.52, hd[2] - 0.03], [h * 0.4, h * 0.48, h * 0.42], cloth('#5f5a5c', undefined, raw), { skin: 'head', seg: 10, rows: 6 });
  beard(s, HAIR, shape, { len: h * 1.25, n: 8, rows: 4, w: 0.7, r: 0.052, wide: 1.45, moustache: 1.35 });
  s.both((sd) => { s.plate((u, v) => { const a = lerp(1.15, 2.5, u), r = h * (0.44 + 0.05 * Math.sin(v * PI)); return [Math.sin(a) * r, hd[1] + h * lerp(0.78, sd > 0 ? 0.0 : 0.12, v), hd[2] + Math.cos(a) * r * 1.05]; }, HIDE, { skin: 'head', trimPaint: FUR, nu: 4, nv: 3, trim: 0.18, from: [0, hd[1] + h * 0.4, hd[2]], thick: 0.022 }); }); // Ohrenklappen
  s.at([0, hd[1] + h * 0.86, hd[2] - 0.02], [-0.1, 0.05, -0.07], 1, () => { const brim: Fn = (u, v) => { const a = u * 2 * PI, r = lerp(h * 0.43, h * 0.86 * (1 + 0.05 * Math.sin(a * 3 + 1)), v); return [Math.sin(a) * r, 0.02 - 0.06 * v ** 1.6 + 0.02 * Math.sin(a * 2 + 0.6) * v, Math.cos(a) * r * 1.03]; };
    s.cloth(brim, STEELD, { skin: 'head', nu: 22, nv: 3, side: -1, thick: 0.022, hem: STEEL, hemW: 0.18, hatch: 1.4, crease: 40 });
    s.loft([[0, 0.49], [0.04, 0.5], [0.1, 0.45], [0.15, 0.33], [0.18, 0.17], [0.19, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r! * h, r! * h * 1.05] as [number, number] })), STEEL, { skin: 'head', seg: 14, caps: 'end', crease: 34, hatch: 1.3 }); s.loft([[-0.005, 0.485], [0.0, 0.51], [0.032, 0.5], [0.038, 0.47]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r! * h, r! * h * 1.05] as [number, number] })), BRASS, { skin: 'head', seg: 14, crease: 30 });
    s.plate((u, v) => { const x = (u - 0.5) * 2; return [x * 0.014, lerp(0.04, 0.18, v), h * 1.05 * lerp(0.51, 0.2, v ** 2)]; }, BRASS, { skin: 'head', nu: 1, nv: 3, trim: 0.2, from: [0, 0.05, 0], thick: 0.014 }); });

  s.keep(() => {
    // ---- Rücken: Köcher mit Schneestangen, Seilrolle
    const xs: Skin = 'x_stangen'; POLES.forEach(([a, b, r], i) => { const at = (t: number): V3 => curve([a, [(a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.02], b], t), dy = b[1] - a[1]; s.tube([at(0), at(0.35), at(0.7), at(1)], (t) => r * (1 - 0.2 * t), WOOD, { skin: xs, seg: 6, steps: 4, hatch: 0 }); for (const t of i === 2 ? [0.62, 0.86] : [0.6, 0.77]) s.tube([at(t), at(t + 0.075)], r * 1.12, SCARF, { skin: xs, seg: 6, steps: 1 }); const q = at(0.985); s.ball([q[0], q[1] + 0.02, q[2]], [r * 1.9, r * 1.5, r * 1.9], SNOW, { skin: xs, seg: 6, rows: 4, noOcc: true }); void dy; });
    flags.forEach((q, i) => { const nm = 'wimpel' + i, L = i ? 0.38 : 0.32; s.cloth((u, v) => { const w = 0.1 * (1 - v * 0.75); return [q[0] + v * L * 0.62 + 0.02 * Math.sin(v * 9), q[1] - v * L * 0.62 - (u - 0.5) * 2 * w + 0.02, q[2] - v * L * 0.5 + 0.02 * Math.sin(v * 8 + 1)]; }, i ? COATL : SCARF, { skin: chainSkin(rig, [nm]), nu: 3, nv: 5, thick: 0.01, wear: 0.14, hatch: PI / 2 }); });
    s.at([-0.17, Y(0.34), -0.41], [-0.05, 0, -0.42], 1, () => { s.loft([[-0.3, 0.09], [-0.27, 0.115], [0.16, 0.13], [0.2, 0.135], [0.21, 0.11]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 0.8] as [number, number] })), HIDE, { skin: xs, seg: 9, crease: 35, caps: 'start', inner: true }); for (const y of [-0.16, 0.08]) s.loft([[-0.02, 0.115], [-0.012, 0.134], [0.012, 0.136], [0.02, 0.117]].map(([d, r]) => ({ p: [0, y + d!, 0] as V3, r: [r!, r! * 0.82] as [number, number] })), STEELD, { skin: xs, seg: 9, crease: 30, noOcc: true }); });
    s.at([0.21, Y(0.2), -0.39], [0.12, 0.25, 0], 1, () => { for (const [r, z] of [[0.13, 0], [0.105, -0.035], [0.135, -0.06]] as const) s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI; return [Math.sin(a) * r, Math.cos(a) * r * 1.2, z + 0.01 * Math.sin(a * 2)]; }), 0.024, leather('#a8946c', '#8b7853', raw), { skin: ['chest', 'spine'], seg: 5, steps: 12, caps: false, hatch: 1 }); });
    snowPad(s, [-0.16, sh + 0.17, -0.18], [0.26, 0.19], [-0.3, 0, 0.12], 'chest', SNOW, { seed: 4, h: 0.06 });
  });

  // ---- Laterne: das eine große Licht
  s.keep(() => {
    s.tube([LA, [LA[0] + 0.012, LA[1] - 0.08, LA[2] + 0.005], [LA[0] + 0.015, LA[1] - 0.14, LA[2] + 0.01]], 0.013, STEELD, { skin: 'lat0', seg: 5, steps: 2, noOcc: true }); s.ball(LA, 0.035, BRASS, { skin: 'hips', seg: 6, rows: 4 }); lantern(s, [LA[0] + 0.015, LA[1] - 0.12, LA[2] + 0.01], 3.0, BRASS, LICHT, 'lat1');
    s.at([LA[0] + 0.015, LA[1] - 0.12, LA[2] + 0.01], [0, 0, 0], 3, () => s.loft([[-0.158, 0.044], [-0.135, 0.056], [-0.1, 0.056], [-0.074, 0.044]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), LICHT, { skin: 'lat1', seg: 8, flat: true, caps: true, noOcc: true, line: false })); // bauchiges Glas: auch von schräg oben hell
  });
  s.weapon('R', (k) => shovel(s, k));
  // Ladung im Blatt: im Waffenrahmen gezeichnet, am eigenen Knochen
  s.weapon('R', () => s.at([-0.05, 1.03, 0], [0, 0, 0.12], 1, () => { for (const [y, z, r, sd] of [[0, 0, 0.24, 1], [0.12, 0.12, 0.17, 2], [-0.1, -0.13, 0.17, 3], [0.1, -0.14, 0.14, 4]] as const) s.loft([0, 0.3, 0.7, 1].map((t) => ({ p: [0.02 - t * r * 0.8, y, z] as V3, r: [r * [1, 1.02, 0.7, 0.12][Math.round(t * 3)]!, r * [1, 1.05, 0.75, 0.12][Math.round(t * 3)]!] as [number, number], f: (a: number) => 0.85 + 0.3 * noise3(Math.cos(a) * 1.8 + sd, t * 2, Math.sin(a) * 1.8) })), SNOW, { skin: 'x_ladung', seg: 8, caps: true, crease: 45, noOcc: true }); }));

  // ---- Eispanzer (Phase 1) und Dampf (Phase 2)
  snowPad(s, [0.025, hd[1] + h * 0.86 + 0.13, hd[2] - 0.03], [0.17, 0.18], [-0.08, 0, -0.16], 'x_eis4', SNOW, { seed: 3, h: 0.1 }); for (const [a, l] of [[0.95, 0.12], [-0.8, 0.1], [-1.35, 0.15], [1.5, 0.1]] as const) icicle(s, [Math.sin(a) * h * 0.84, hd[1] + h * 0.72, hd[2] + Math.cos(a) * h * 0.84], [Math.sin(a) * h * 0.86, hd[1] + h * 0.72 - l, hd[2] + Math.cos(a) * h * 0.86], 0.026, ICE, 'x_eis4');
  s.keep(() => {
    const slab = (i: number, fn: Fn, from: V3) => s.plate(fn, ICE, { skin: 'x_eis' + i, trimPaint: ICE, nu: 4, nv: 3, trim: 0.12, from, thick: 0.045, raise: -0.012, noOcc: true, inner: true, crease: 12, hatch: 0.2, ridge: (u, v) => 0.05 * noise3(u * 4 + i * 3, v * 4, 2) });
    const onT = (a0: number, a1: number, t0: number, t1: number, sk: number): Fn => (u, v) => trunk(lerp(a0, a1, u) + sk * (v - 0.5), lerp(t0, t1, v) + 0.05 * Math.sin(u * 7 + a0 * 9), 0.05);
    slab(0, onT(0.2, 0.98, 0.98, 0.6, 0.08), mid); slab(1, onT(-0.95, -0.24, 0.78, 0.42, -0.06), mid); slab(2, onT(-0.1, 0.7, 0.4, 0.18, 0.05), mid); slab(5, onT(PI + 0.1, PI + 0.9, 0.84, 0.42, 0.1), mid);
    for (const [i, a, t, l] of [[0, 0.35, 0.58, 0.2], [0, 0.8, 0.58, 0.15], [1, -0.6, 0.42, 0.22], [1, -0.3, 0.42, 0.14], [2, 0.1, 0.16, 0.17], [2, 0.45, 0.16, 0.24]] as const) { const q = trunk(a, t, 0.075); icicle(s, [q[0], q[1] + 0.03, q[2]], [q[0], q[1] - l, q[2] + 0.02], 0.04, ICE, 'x_eis' + i); }
    armFrame(s, () => { s.plate((u, v) => { const a = lerp(-1.3, 1.5, u), e = lerp(1.35, 0.05, v), c = Math.cos(e); return [Math.cos(a) * c * 0.285, Math.sin(e) * 0.255 + 0.03, Math.sin(a) * c * 0.3]; }, ICE, { skin: 'x_eis3', trimPaint: ICE, nu: 5, nv: 3, trim: 0.1, from: [0, 0, 0], thick: 0.035, raise: -0.01, noOcc: true, inner: true, crease: 12, hatch: 0.2, ridge: (u, v) => 0.05 * noise3(u * 5, v * 4, 7) }); for (const [a, l] of [[-0.7, 0.2], [0.1, 0.3], [0.8, 0.22]] as const) icicle(s, [Math.cos(a) * 0.295, 0.06, Math.sin(a) * 0.31], [Math.cos(a) * 0.33, 0.06 - l, Math.sin(a) * 0.34], 0.045, ICE, 'x_eis3'); });
    VENTS.forEach((p, i) => { const g = i % 2 ? -1 : 1, w = (t: number): V3 => [p[0] + 0.075 * g * Math.sin(t * 5.5) * (0.3 + t), p[1] + t * 0.56, p[2] + 0.05 * Math.cos(t * 5 + i) * t]; s.loft(Array.from({ length: 9 }, (_, j) => { const t = j / 8, r = 0.072 * Math.sin(Math.PI * (0.06 + 0.92 * t ** 0.8)) ** 0.8 * (1 + 0.25 * Math.sin(t * 13)); return { p: w(t), r: [r, r * 0.55] as [number, number] }; }), STEAM, { skin: 'x_dampf' + i, seg: 6, caps: true, crease: 75, noOcc: true }); });
  });

  const bend = sway(34, 3, 0.16), rollQ = new THREE.Quaternion(), rollV = new THREE.Vector3(0, 0, 1), faces = new WeakMap<object, THREE.Vector3>(), ax = new THREE.Vector3(), face = new THREE.Vector3(), want = new THREE.Vector3(), side = new THREE.Vector3(), turnTo = (v: THREE.Vector3) => Math.atan2(side.crossVectors(face, v).dot(ax), face.dot(v)), host = ICES.map((e) => rig.id(e.host)), chestB = rig.id('chest');
  const extra = (c: ExtraCtx) => {
    const S = c.S, p = phases(c), w = bend(c); pose(S, back, 0, 0, 0, w.x * 0.9, w.y * 0.5, w.z * 0.9);
    // Eis: sitzt in Phase 1 fest; beim Wechsel fliegt es nach außen und fällt
    const late = c.act === 'phase' ? c.at - 1.5 : c.pt - 0.05, off = c.phase < 2 ? 0 : c.pt > 9 && c.act !== 'phase' ? 9 : Math.max(0, late); for (let i = 0; i < eis.length; i++) { const f = off * (1 + 0.15 * (i % 3)); if (f <= 0) { S.s[eis[i]!] = 1; continue; } if (f > 0.7) { tuck(S, eis[i]!, host[i]!); continue; } const d = ICES[i]!.d; pose(S, eis[i]!, d[0] * f * 1.6, d[1] * f * 1.4 - 3.4 * f * f, d[2] * f * 1.6, d[2] * f * 5, 0, -d[0] * f * 6, 1 - 0.5 * f / 0.7); }
    // Dampf steigt aus Kragen und Panzerfugen, jeder Schwaden im eigenen Takt; sonst nur ein Hauch vor dem Mund
    const hot = c.phase < 2 || c.clip === 'death' ? 0 : c.act === 'phase' ? Math.min(1, Math.max(0, late * 2)) * 1.25 : p.a; for (let i = 0; i < damp.length; i++) { const f = (c.t * (0.42 + 0.05 * i) + i * 0.37) % 1, k = Math.sin(f * PI) ** 0.7 * hot; if (k < 0.05) { tuck(S, damp[i]!, chestB); continue; } pose(S, damp[i]!, 0.06 * Math.sin(f * 4 + i), f * 0.42, -0.1 * f, -c.P[C.chest]! * 0.8, f * 2.2 + i, 0, k * (0.7 + 0.45 * f)); }
    // Blatt drehen und beladen
    // Mulde stets nach oben bzw. vorn, dazu die Drehung des Handgriffs. Sie folgt der eigenen letzten Lage, nicht der des Arms, und bleibt im Wurf, wie sie ist
    const wq = S.q[B.wpnR]!, was = faces.get(S); ax.set(0, 0, 1).applyQuaternion(wq); face.set(0, 1, 0).applyQuaternion(wq); want.set(0, 1, 0.6); want.addScaledVector(ax, -want.dot(ax)); const goal = turnTo(want) + bladeRoll(c.clip, c.u) * (c.phase > 1 ? -1 : 1); let r = goal;
    if (was) { want.copy(was).addScaledVector(ax, -was.dot(ax)); if (want.lengthSq() > 0.02) { const a = turnTo(want); r = a + (c.clip === 'throw' && c.u > 0.86 && c.u < 1.4 ? 0 : wrapAngle(goal - a) * (1 - Math.exp(-16 * c.dt))); } }
    wq.multiply(rollQ.setFromAxisAngle(rollV, r)); if (was) was.set(0, 1, 0).applyQuaternion(wq); else faces.set(S, new THREE.Vector3(0, 1, 0).applyQuaternion(wq)); S.p[load]!.copy(S.p[B.wpnR]!); S.q[load]!.copy(S.q[B.wpnR]!); const l = bladeLoad(c.clip, c.act, c.u); if (l < 0.03) tuck(S, load, B.wpnR); else S.s[load] = 1;
    if (l >= 0.03 && l < 1) { S.s[load] = l; S.p[load]!.add(rollV.set(0, 0, 1.03 * (1 - l)).applyQuaternion(S.q[load]!)); rollV.set(0, 0, 1); }
  };
  // Ruhe: stützt sich auf die Schaufel; unterwegs schiebt er sie vor sich her
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.5) * (c.phase > 1 ? 1.5 : 1), k = 1 - w; P[C.chest]! += -0.05 * b; P[C.spine]! += 0.02 * b + 0.06 * w; P[C.R + 1]! += 0.02 * b; P[C.head]! += 0.04 * Math.sin(t * 1.5 - 0.8);
    P[C.R + 1]! -= 0.3 * w; P[C.R + 2]! += 0.06 * w; P[C.dR + 1]! += 0.42 * w; P[C.dR + 2]! += 0.6 * w; P[C.chest + 2]! += 0.03 * Math.sin(t * 0.5) * k;
    // Ohne das Eis steht er breiter und tiefer, die Schultern gehen mit jedem Schnaufen, und der Kopf ruckt ungeduldig zur Seite
    if (c.phase > 1) { const n = Math.sin(t * 0.9) ** 3; P[C.hip + 1]! -= 0.05 + 0.015 * b; P[C.hipR]! += 0.05; P[C.spine]! += 0.07; P[C.chest]! += 0.05 * b; P[C.R + 1]! += 0.05 * b; P[C.head]! -= 0.1; P[C.head + 1]! += 0.22 * n * k; P[C.chest + 1]! += 0.07 * n * k; P[C.hipR + 1]! -= 0.1 * k; P[C.hip]! += 0.03 * Math.sin(t * 0.9 - 0.5) * k; }
    const g = gesture(c, 6, 2.6), q = g.k; if (g.n % 2) { // lehnt sich auf den Stiel, reckt den Hals und schaut den Weg hinunter
      P[C.hip + 1]! -= 0.05 * q; P[C.hip + 2]! += 0.07 * q; P[C.spine]! += 0.14 * q; P[C.head]! -= 0.3 * q; P[C.head + 1]! += (0.75 + 0.12 * Math.sin(g.u * 9)) * q; P[C.chest + 1]! += 0.16 * q; P[C.hipR + 2]! += 0.05 * q; P[C.R + 1]! -= 0.04 * q; }
    else { P[C.two]! *= 1 - q; P[C.L]! += -0.3 * q; P[C.L + 1]! += (0.42 + 0.05 * Math.sin(g.u * 20)) * q; P[C.L + 2]! -= 0.1 * q; P[C.head]! += 0.16 * q; P[C.head + 2]! += 0.14 * q; P[C.chest]! += 0.05 * q; } // streicht sich Reif aus dem Bart
  };
  return {
    key: 'snow_warden', geometry: s.finish(), rig, style: 'maul', height: 2.25, size: 1.04, bound: 3, tip: [0, 0, TIP], extra, life, clips: WARDEN_CLIPS, moves: WARDEN_MOVES, dissolve: '#cfe6f4', wind: 1.1, opts: { grip2: -0.3, wide: 0.1, toeOut: 0.3 },
    stance: HALVAR,
    gait: { swing: 0.1, swingR: 0.05, sway: 1.5, bob: 1.5, stride: 0.82, lean: 0.8, lift: 0.95 },
  };
}
