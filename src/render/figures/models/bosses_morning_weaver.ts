/**
 * Mechthild, die Weberin: alte, krumme Frau im gestreiften Webrock. Auf dem Rücken trägt sie ein Gestell mit vier Armen aus Webstuhlholz, dazwischen spannt sich ein halbfertiges dunkles Tuch wie zwei Flügel; rechts sind es erst blanke Kettfäden.
 * In der Hand das Weberschiffchen, darin die Spule mit Morgenfaden, ihr einziges Licht. In der zweiten Phase reißt es ihr das Kopftuch fort, die Arme stehen hoch und goldene Fäden schießen durch das ganze Tuch.
 */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, glow, hairCap, leather, torso } from '../parts/body';
import { limbPaint, visage, type FaceOpt } from '../parts/face';
import { chainSkin, sash, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { phases, pose, tuck } from './bosses_b_parts';
import { sway } from './enemies_d_glacier';
import { PI, clamp01, lerp, type Surf } from './enemies_a_util';
import { LOOMS, REST_LOOM, WEAVER_CLIPS, WEAVER_MOVES, type Loom } from './bosses_morning_weaver_moves';
import { MORNING as M, ease, slow } from './morning_kit';
import { hoop, lathe, sleeve } from './npcs_parts';

const raw = { raw: true, noise: 0.18 };
const GOWN = cloth('#7a6788', '#58496c', raw), GOWNL = cloth('#a897b0', undefined, raw), DARK = cloth('#54486c', '#3b3352', { raw: true, noise: 0.22 }), DARKL = cloth('#7f7196', '#64577e', raw), DOVE = cloth('#8b9ab4', '#6b7a98', raw), HAIR = cloth('#ece8dd', '#cbc4bd', { raw: true, noise: 0.1, glow: 0.18 }), WOOL = cloth('#efe6d0', '#d4c8ac', { raw: true, noise: 0.15, glow: 0.12 });
const GOLD = glow('#ffd58a', 0.95, '#ffeec2'), WARP = cloth('#d9cfb6', undefined, { raw: true, noise: 0.05, glow: 0.12 }), LOOMW = leather('#a07f59', '#7d6047', { ...raw, noise: 0.32 }), LOOMD = leather('#6d5441', '#52402f', { ...raw, noise: 0.3 });
const FACE: FaceOpt = { tone: '#d8bda6', deep: '#8d6c62', warm: '#c98d78', iris: '#6b5a2e', jaw: 0.82, cheek: 1.15, gaunt: 0.55, age: 1, nose: [1.65, 1.1, 0.7], brow: HAIR, browW: 1.3, browTilt: -0.35, lids: 0.45, smile: -0.35, lips: '#ab7f74', lit: 1.38 };
/** Das Tuch lehnt sich nach hinten, damit man es von oben sieht; schlagen die Arme nach vorn, kippt das Gestell mit */ const FORTH: Record<string, number> = { slam: 1, heavy: 1, thrust: 1, attack2: 1, dash: 1, castGround: 0.9, sweep: 0.6, attack1: 0.6, death: 0.2 };
/** Spitze des Schiffchens vor der Faust */ const TIP = 0.62, LOCKS = 6;

export function clothWeaver(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.42, legL: 0.42, ankle: 0.08, foot: 0.16, hipW: 0.1, spine: 0.15, chest: 0.2, neckH: 0.21, neck: 0.1, shH: 0.19, shW: 0.19, armU: 0.34, armL: 0.33, head: 0.29 })); rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.1;
  const H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head;
  const G = { name: 'rock', y0: H + 0.05, y1: 0.035, r0: [0.17, 0.15] as [number, number], r1: [0.5, 0.52] as [number, number], n: 9, segs: 3 }, gn = skirtChains(rig, { ...G, stiff: 0.13, gravity: 5.5, drag: 3 });
  // Webarme: Wurzel am Gestell, Ellbogen hinten, Spitze außen
  const ROOT: V3[] = [[0.13, sh + 0.06, -0.2], [0.13, sh - 0.24, -0.2]], ELB: V3[] = [[0.6, sh + 0.36, -0.36], [0.62, sh - 0.3, -0.36]], END: V3[] = [[1.06, sh + 0.66, -0.2], [1.04, sh - 0.66, -0.2]], frame = rig.bone('x_gestell', 'chest', [0, sh - 0.1, -0.16]);
  const NAME = [['o', 0], ['u', 1]] as const, arms: number[][] = []; // je Arm: Oberteil, Unterteil und deren Leuchtzwillinge
  for (const [n, k] of NAME) for (const g of [1, -1]) { const S = g > 0 ? 'L' : 'R', m = (p: V3): V3 => [p[0] * g, p[1], p[2]], a = rig.bone(`x_${n}a${S}`, 'x_gestell', m(ROOT[k]!)), b = rig.bone(`x_${n}b${S}`, `x_${n}a${S}`, m(ELB[k]!)); arms.push([a, b, rig.bone(`x_${n}ag${S}`, `x_${n}a${S}`, m(ROOT[k]!)), rig.bone(`x_${n}bg${S}`, `x_${n}b${S}`, m(ELB[k]!))]); }
  const edge = (k: number, t: number): V3 => curve([ROOT[k]!, ELB[k]!, END[k]!], t); for (const [i, g, t, l] of [[0, 1, 0.95, 0.62], [1, 1, 0.45, 0.8], [2, -1, 0.5, 0.7]] as const) { const p = edge(1, t), S = g > 0 ? 'L' : 'R'; rig.chain('franse' + i, `x_u${t > 0.5 ? 'b' : 'a'}${S}`, [0, 1, 2, 3].map((k): V3 => [p[0] * g, p[1] - (l * k) / 3, p[2] - 0.02 * k]), { stiff: 0.02, gravity: 8, drag: 2, pad: 0.02, collide: false }); } // hängen frei an den Holzarmen
  const ship = rig.bone('x_schiff', 'wpnR', rig.at('wpnR')), spool = rig.bone('x_spule', 'x_schiff', rig.at('wpnR')), scarf = rig.bone('x_kopftuch', 'head', [c[0], c[1] + h * 0.5, c[2]]), hair = Array.from({ length: LOCKS }, (_, i) => rig.bone('x_haar' + i, 'head', [Math.sin(2 + i * 0.46) * h * 0.4, c[1] + h * 0.72, c[2] + Math.cos(2 + i * 0.46) * h * 0.42]));
  const s = new Sculpt(rig, detail), mid: V3 = [0, H + 0.2, 0];

  // ---- Rock: gewebte Streifen, Schürze, darunter Holzschuhe
  const gs = chainSkin(rig, gn, true), bell: Surf = (u, v) => { const a = u * 2 * PI, k = (1 + 0.42 * Math.sin(v * PI) * 0.35) * (1 + 0.1 * Math.min(1, v * 2) * Math.abs(Math.sin(a * 6.5 + 0.4)) ** 0.8); return [Math.sin(a) * lerp(G.r0[0], G.r1[0], v ** 0.85) * k, lerp(G.y0, G.y1, v), Math.cos(a) * lerp(G.r0[1], G.r1[1], v ** 0.85) * k * (Math.cos(a) > 0 ? 0.92 : 1.04)]; };
  s.cloth(bell, GOWN, { skin: gs, nu: 44, nv: 9, from: [0, 0.5, 0], thick: 0.014, crease: 70, hatch: 0.05, hem: DARK, hemW: 0.07, shade: (u, v) => 0.86 + 0.3 * Math.abs(Math.sin(u * 13 * PI + 0.4)) * Math.min(1, v * 2) + 0.1 * (1 - v) });
  for (const [v, w, p] of [[0.36, 0.02, DOVE], [0.42, 0.011, WARP], [0.62, 0.028, GOWNL], [0.7, 0.012, WARP], [0.84, 0.03, DOVE]] as const) s.crack(bell, Array.from({ length: 45 }, (_, i) => [i / 44, v] as [number, number]), w, p, { skin: gs, from: [0, 0.5, 0], even: true, lift: 0.016 });
  const ap: Surf = (u, v) => { const a = lerp(-0.62, 0.7, u), q = bell((a / (2 * PI) + 1) % 1, v * 0.8), k = 1.09; return [q[0] * k, q[1] - 0.02 * Math.sin(u * PI), q[2] * k + 0.02]; };
  s.cloth(ap, M.linen, { skin: (x, y, z, u, v) => (gs as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(x, y, z, ((lerp(-0.62, 0.7, u) / (2 * PI)) + 1) % 1, v * 0.8), nu: 12, nv: 7, from: [0, 0.5, 0], thick: 0.01, crease: 65, hem: DOVE, hemW: 0.07, hatch: 0.04, shade: (u, v) => 1.04 + 0.16 * Math.sin(u * 16) * v });
  s.both(() => boot(s, LOOMD, { size: 1.05, shaft: 0.25, toe: 0.25 }));
  // ---- Leib: Mieder, gestreiftes Schultertuch, Buckel
  torso(s, GOWN, { chest: 0.98, waist: 1.02, depth: 1.02, bust: 0.5, muscle: 0.2 }); s.both(() => { sleeve(s, GOWN, { r0: 0.075, r1: 0.062, puff: 0.3, bell: 0.06, cuff: M.linen, cuffLen: 0.1, to: 0.86, lining: DARK }); fist(s, limbPaint(FACE), { size: 1.2 }); });
  const top = sh, drape: Surf = (u, v) => { const a = lerp(0.02, 2 * PI + 0.12, u), f = 0.5 + 0.5 * Math.cos(a), sd = Math.sin(a), q = lerp(0.075, 0.33, Math.sin(Math.min(1, v * 1.3) * PI * 0.5) ** 0.9) + 0.03 * v * v; return [sd * q * 1.13, top + 0.1 - 0.42 * v * (0.9 + 0.8 * (1 - f) ** 4) - 0.06 * f * v + 0.05 * sd * sd * Math.sin(v * PI), Math.cos(a) * q * (0.74 + 0.1 * f) - 0.02 - 0.06 * (1 - f) * Math.sin(v * PI) + 0.012 * u]; };
  s.cloth(drape, DOVE, { skin: ['chest', 'armL', 'armR', 'spine'], nu: 28, nv: 7, from: [0, top - 0.25, 0], thick: 0.018, crease: 68, hem: GOWNL, hemW: 0.12, hatch: 0.6, shade: (u, v) => 1.02 + 0.2 * Math.sin(u * 20 * PI) * v }); for (const v of [0.5, 0.66]) s.crack(drape, Array.from({ length: 33 }, (_, i) => [0.01 + (i / 32) * 0.98, v] as [number, number]), 0.013, M.linen, { skin: ['chest', 'armL', 'armR', 'spine'], from: [0, top - 0.25, 0], even: true, lift: 0.014 });
  s.ball([0.01, top - 0.02, 0.2], [0.045, 0.04, 0.034], DOVE, { skin: 'chest', seg: 8, rows: 5 }); s.tube([[-0.03, top - 0.01, 0.235], [0.05, top - 0.03, 0.235]], 0.009, M.brass, { skin: 'chest', seg: 5, steps: 1, noOcc: true });
  s.loft([-0.035, -0.028, 0.028, 0.035].map((d, i) => ({ p: [0, H + 0.06 + d, 0] as V3, r: (i % 3 ? [0.19, 0.168] : [0.165, 0.145]) as [number, number] })), M.hide, { skin: ['hips', 'spine'], seg: 16, flat: true, crease: 35 });
  // Spinnrocken links am Gürtel: Stab mit Wollwickel, dazu Schere und Garnknäuel rechts
  s.keep(() => {
    s.at([0.24, H + 0.02, 0.08], [0.18, 0, -0.42], 1, () => { const o = { skin: 'hips', noOcc: true } as const; s.tube([[0, -0.3, 0], [0, 0.2, 0], [0, 0.62, 0]], 0.017, LOOMW, { ...o, seg: 6, steps: 3 }); s.loft([[0.2, 0.03], [0.26, 0.085], [0.38, 0.105], [0.5, 0.075], [0.62, 0.03], [0.66, 0.006]].map(([y, r], i) => ({ p: [0.006 * i, y!, 0] as V3, r: r!, f: (a: number) => 1 + 0.12 * Math.sin(a * 4 + i * 2) })), WOOL, { ...o, seg: 9, crease: 60, caps: true, hatch: 1.2 }); s.tube([[0.09, 0.3, 0.04], [0.02, 0.36, 0.105], [-0.08, 0.42, 0.05]], 0.012, M.brass, { ...o, seg: 5, steps: 4 }); });
    s.ball([-0.25, H - 0.06, 0.1], [0.07, 0.07, 0.07], WOOL, { skin: 'hips', seg: 8, rows: 6, noOcc: true, hatch: 0.8 }); s.ball([-0.21, H - 0.13, 0.17], [0.055, 0.055, 0.055], GOWNL, { skin: 'hips', seg: 8, rows: 6, noOcc: true, hatch: 0.8 });
  });

  // ---- Kopf: spitze Nase, Drahtbrille, weißes Haar unter dem Kopftuch
  visage(s, FACE); hairCap(s, HAIR, { r: 1.08, front: -0.02, back: 0.9 }); s.ball([0, c[1] + h * 0.62, c[2] - h * 0.5], [h * 0.22, h * 0.22, h * 0.18], HAIR, { skin: 'head', seg: 8, rows: 6, hatch: 0.6 });
  s.both(() => { hoop(s, [h * 0.142, c[1] + h * 0.47, c[2] + h * 0.485], h * 0.115, 0.0075, M.brass, 'head', { rot: [0, 0.18, 0], n: 10 }); s.ball([h * 0.142, c[1] + h * 0.47, c[2] + h * 0.475], [h * 0.1, h * 0.1, 0.008], glow('#ffe6ae', 0.55), { skin: 'head', seg: 8, rows: 4, noOcc: true, line: false }); s.tube([[h * 0.25, c[1] + h * 0.49, c[2] + h * 0.46], [h * 0.39, c[1] + h * 0.5, c[2] + h * 0.1]], 0.006, M.brass, { skin: 'head', seg: 4, steps: 2, noOcc: true }); }); s.tube([[-h * 0.03, c[1] + h * 0.49, c[2] + h * 0.5], [h * 0.03, c[1] + h * 0.49, c[2] + h * 0.5]], 0.006, M.brass, { skin: 'head', seg: 4, steps: 1, noOcc: true });
  const kf: Surf = (u, v) => { const a = u * 2 * PI, f = 0.5 + 0.5 * Math.cos(a), low = -0.7 + 1.28 * f ** 1.6, e = PI / 2 + (low - PI / 2) * v, r = 1.2 + 0.04 * Math.sin(a * 5 + v * 3) * v; return [c[0] + Math.sin(a) * Math.cos(e) * 0.39 * h * r, c[1] + h * 0.46 + Math.sin(e) * 0.57 * h * r, c[2] + (Math.cos(a) * Math.cos(e) * 0.47 - 0.03) * h * r]; }, ks = 'x_kopftuch';
  s.cloth(kf, M.linen, { skin: ks, nu: 22, nv: 7, from: [c[0], c[1] + h * 0.46, c[2]], thick: 0.014, crease: 60, hatch: 0.2, hem: DOVE, hemW: 0.1, shade: (u, v) => 1.04 + 0.14 * Math.sin(u * 10 * PI + v * 3) });
  for (const g of [1, -1]) s.horn([[0, c[1] - h * 0.04, c[2] + h * 0.34], [g * 0.05, c[1] - h * 0.16, c[2] + h * 0.42], [g * 0.075, c[1] - h * 0.4, c[2] + h * 0.4]], 0.03, M.linen, { skin: ks, seg: 5, steps: 4, flat: 0.4, taper: 3.4, noOcc: true }); s.cloth((u, v) => { const x = (u - 0.5) * 2; return [x * h * 0.42 * (1 - v), c[1] + h * 0.34 - v * 0.24, c[2] - h * 0.56 - 0.04 * v - 0.05 * (1 - Math.abs(x)) * (1 - v)]; }, M.linen, { skin: ks, nu: 6, nv: 4, from: [0, c[1], c[2] + 0.3], thick: 0.012, hem: DOVE, hemW: 0.2 });
  hair.forEach((_, i) => { const o = rig.at('x_haar' + i), a = 2 + i * 0.46, L = 0.6 + 0.16 * ((i * 7) % 3), x = Math.sin(a), z = Math.cos(a); for (let j = 0; j < 2; j++) s.tube([[o[0], o[1] + 0.02, o[2]], [o[0] + x * 0.13 + 0.04 * j, o[1] - L * 0.16, o[2] + z * 0.13], [o[0] + x * 0.12 - 0.05 * j, o[1] - L * 0.55, o[2] + z * 0.17], [o[0] + x * 0.18, o[1] - L * (1 - 0.18 * j), o[2] + z * 0.16]], (t) => 0.042 * (0.4 + Math.sin(Math.min(1, t * 1.15 + 0.05) * PI * 0.8)) * (1 - t ** 2.4) + 0.003, HAIR, { skin: 'x_haar' + i, seg: 5, steps: 6, flat: 0.5, noOcc: true, hatch: 0.03 }); });

  // ---- Gestell: zwei Pfosten, Kamm als Querholz, vier Arme aus Webstuhlholz mit Zapfen
  s.keep(() => {
    const beam = (pts: V3[], r: (t: number) => number, p: Paint, sk: Skin, n = 5) => s.loft(Array.from({ length: n + 1 }, (_, i) => ({ p: curve(pts, i / n), r: r(i / n), n: 4 })), p, { skin: sk, seg: 8, caps: true, crease: 26, hatch: 0.04, noOcc: true });
    for (const g of [1, -1]) beam([[g * 0.12, sh + 0.22, -0.2], [g * 0.12, sh - 0.42, -0.2]], () => 0.036, LOOMD, 'x_gestell', 2); for (const y of [0.13, -0.32]) beam([[-0.2, sh + y, -0.2], [0.2, sh + y, -0.2]], () => 0.032, LOOMW, 'x_gestell', 2); for (let i = 0; i < 7; i++) s.tube([[-0.09 + i * 0.03, sh + 0.12, -0.215], [-0.09 + i * 0.03, sh - 0.3, -0.215]], 0.0065, WARP, { skin: 'x_gestell', seg: 4, steps: 1, noOcc: true }); s.both(() => s.tube([[0.12, sh + 0.12, -0.17], [0.16, sh + 0.1, 0.05], [0.13, sh - 0.12, 0.2], [0.12, sh - 0.3, 0.02], [0.12, sh - 0.3, -0.17]], 0.018, M.hide, { skin: 'chest', seg: 5, steps: 8, flat: 1.6, caps: false }));
    for (const [n, k] of NAME) s.both((sd) => {
      const R = ROOT[k]!, E = ELB[k]!, T = END[k]!, a = `x_${n}aL`, b = `x_${n}bL`, dy = k ? -1 : 1; beam([R, [(R[0] + E[0]) / 2, (R[1] + E[1]) / 2 + 0.02 * dy, (R[2] + E[2]) / 2], E], (t) => 0.05 - 0.008 * t, LOOMW, a, 4); beam([E, [(E[0] + T[0]) / 2, (E[1] + T[1]) / 2 + 0.03 * dy, (E[2] + T[2]) / 2 - 0.02], T], (t) => 0.043 - 0.016 * t, k ? LOOMD : LOOMW, b, 4);
      s.at(E, [PI / 2, 0, 0], 1, () => s.loft([-0.075, -0.07, 0.07, 0.075].map((y, i) => ({ p: [0, y, 0] as V3, r: i % 3 ? 0.066 : 0.05 })), M.iron, { skin: b, seg: 8, caps: true, crease: 30, noOcc: true })); s.ball(R, 0.062, M.iron, { skin: a, seg: 7, rows: 5, noOcc: true });
      // Spitzen: oben Garnhaken aus Messing, unten eiserne Webnadeln, die in den Boden stechen
      const o = { skin: b, noOcc: true } as const; if (k) s.horn([T, [T[0] + 0.09, T[1] - 0.12, T[2] + 0.03], [T[0] + 0.12, T[1] - 0.34, T[2] + 0.07]], 0.036, M.ironL, { ...o, seg: 6, steps: 4, taper: 1.5 }); else { s.horn([[T[0] - 0.02, T[1] - 0.02, T[2]], [T[0] + 0.09, T[1] + 0.12, T[2] + 0.02], [T[0] + 0.05, T[1] + 0.27, T[2] + 0.09], [T[0] - 0.05, T[1] + 0.27, T[2] + 0.14]], 0.036, M.brass, { ...o, seg: 6, steps: 6, taper: 1.7 }); }
      for (let i = 0; i < 4; i++) { const q = curve([E, T], 0.2 + i * 0.2); s.tube([[q[0], q[1] + 0.02 * dy, q[2]], [q[0], q[1] + 0.085 * dy, q[2] - 0.01]], 0.012, i % 2 ? M.brass : LOOMD, { ...o, seg: 5, steps: 1 }); } void sd;
    });

    // ---- Das halbfertige Tuch: links gewebt bis zur Spitze, rechts nur bis zur Mitte, dahinter blanke Kettfäden
    const wsk = (g: 1 | -1, t: number, v: number, glowy = false): (string | number)[] => { const S = g > 0 ? 'L' : 'R', x = glowy ? 'g' : '', hub = 1 - ease(t, 0.02, 0.16), k = ease(t, 0.36, 0.64), out: (string | number)[] = []; if (hub > 0.02 && !glowy) out.push('x_gestell', hub); const w = glowy ? 1 : 1 - hub; for (const [n, q] of [['o', 1 - v], ['u', v]] as const) { if (q < 0.02) continue; if (k < 0.98) out.push(`x_${n}a${x}${S}`, w * q * (1 - k)); if (k > 0.02) out.push(`x_${n}b${x}${S}`, w * q * k); } return out; };
    const web = (g: 1 | -1, t: number, v: number, back = 0): V3 => { const a = edge(0, t), b = edge(1, t), w = Math.sin(v * PI) * (0.05 + 0.13 * t); return [lerp(a[0], b[0], v) * g * (1 - 0.1 * Math.sin(v * PI) * t), lerp(a[1], b[1], v), lerp(a[2], b[2], v) - w - back + 0.018 * Math.sin(t * 24 + v * 3) * Math.sin(v * PI)]; };
    const reach = (g: number, v: number) => (g > 0 ? 0.96 - 0.05 * Math.sin(v * PI) : 0.5 + 0.1 * Math.sin(v * 7) + 0.05 * Math.sin(v * 19)), front: V3 = [0, sh, 1];
    for (const g of [1, -1] as const) {
      const w: Surf = (u, v) => web(g, u * reach(g, v), lerp(0.02, 0.98, v)), sk: Skin = (_x, _y, _z, u, v) => wsk(g, u * reach(g, v), v);
      s.cloth(w, DARK, { skin: sk, nu: g > 0 ? 14 : 8, nv: 11, from: front, thick: 0.014, crease: 65, hatch: g > 0 ? 0.1 : 0.1, inner: 0.85, wear: 0, edge: DARKL, edgeW: 0.05, shade: (u, v) => 1 + 0.16 * Math.cos(v * 38) * Math.cos(u * 26) - 0.1 * Math.sin(v * PI) });
      // Muster: Streifen und eine schwarze Sonne auf dem fertigen Flügel, auf beiden Seiten
      for (const side of [1, -1] as const) { const F: V3 = [0, sh, side]; for (const [v, r, p] of [[0.13, 0.019, DOVE], [0.2, 0.01, WARP], [0.8, 0.01, WARP], [0.87, 0.019, DOVE]] as const) s.crack(w, Array.from({ length: g > 0 ? 13 : 8 }, (_, i) => [0.03 + (i / (g > 0 ? 12 : 7)) * 0.94, v] as [number, number]), r, p, { skin: sk, from: F, even: true, lift: side > 0 ? 0.03 : 0.018 }); if (g > 0) { const disc = (k: number, n: number, ray: number) => Array.from({ length: n }, (_, i): [number, number] => { const a = (i / n) * 2 * PI, q = i % 2 ? 1 : ray; return [0.6 + Math.sin(a) * 0.16 * k * q, 0.5 - Math.cos(a) * 0.17 * k * q]; }); s.patch(w, [0.6, 0.5], disc(1, 24, 1.5), WARP, { skin: sk, from: F, lift: side > 0 ? 0.034 : 0.02 }); s.patch(w, [0.6, 0.5], disc(0.78, 14, 1), { ...M.wick, c: '#2b2540' }, { skin: sk, from: F, lift: side > 0 ? 0.044 : 0.028 }); } }
      // Kettfäden: rechts blank zwischen den Armen, links als Fransen am unteren Rand
      if (g < 0) for (let i = 0; i < 7; i++) { const t = 0.5 + i * 0.075; s.tube([0, 0.33, 0.66, 1].map((v) => web(g, t, v)), 0.011, WARP, { skin: (_x, _y, _z, _u, v) => wsk(g, t, v), seg: 4, steps: 4, noOcc: true }); }
      // Morgenfäden der zweiten Phase
      for (let i = 0; i < 5; i++) { const v0 = 0.14 + i * 0.18, pts = [0.06, 0.24, 0.42, 0.6, 0.78, 0.94].map((t, j) => web(g, t, v0 + 0.09 * Math.sin(j * 2.3 + i * 1.7), -0.03)); s.tube(pts, (t) => 0.02 - 0.008 * Math.abs(t - 0.5), GOLD, { skin: (x) => wsk(g, clamp01((Math.abs(x) - 0.13) / 0.92), v0, true), seg: 4, steps: 9, noOcc: true, line: false }); }
    }
    for (const [i, g, t] of [[0, 1, 0.95], [1, 1, 0.45], [2, -1, 0.5]] as const) { const p = edge(1, t), l = [0.62, 0.8, 0.7][i]!; sash(s, 'franse' + i, i === 1 ? DARKL : DARK, { pts: [0, 1, 2, 3].map((k): V3 => [p[0] * g, p[1] - (l * k) / 3, p[2] - 0.02 * k]), w0: 0.11, w1: 0.06, nu: 4, nv: 6, wear: 0.3, hem: WARP, side: [1, 0, 0] }); }
  });

  // ---- Weberschiffchen: Boot aus Birnholz mit Eisenspitzen, in der Mitte die leuchtende Spule
  s.weapon('R', () => {
    const o = { skin: 'x_schiff', noOcc: true } as const, X = [[-0.5, 0.012, 0.012], [-0.38, 0.05, 0.045], [-0.2, 0.092, 0.075], [0.02, 0.108, 0.085], [0.26, 0.092, 0.075], [0.44, 0.05, 0.045], [0.56, 0.012, 0.012]]; s.loft(X.map(([y, a, b]) => ({ p: [0, y!, 0] as V3, r: [a!, b!] as [number, number], n: 2.5 })), LOOMW, { ...o, seg: 10, caps: true, crease: 34, hatch: 0.04 });
    for (const g of [1, -1]) s.horn([[0, g > 0 ? 0.4 : -0.34, 0], [0, g > 0 ? 0.52 : -0.46, 0], [0, g > 0 ? TIP + 0.02 : -0.58, 0]], 0.056, M.ironL, { ...o, seg: 7, steps: 3, taper: 1.3 });
    for (const g of [1, -1]) { s.loft([[-0.17, 0.02], [-0.14, 0.055], [0.18, 0.055], [0.21, 0.02]].map(([y, r]) => ({ p: [g * 0.07, y! + 0.01, 0] as V3, r: [r! * 0.9, r!] as [number, number] })), { ...M.wick }, { ...o, seg: 8, caps: true, line: false }); s.loft([[-0.14, 0.03], [-0.12, 0.058], [0.0, 0.066], [0.1, 0.064], [0.16, 0.058], [0.18, 0.03]].map(([y, r]) => ({ p: [g * 0.088, y! + 0.01, 0] as V3, r: r! })), GOLD, { skin: 'x_spule', seg: 8, caps: true, noOcc: true, crease: 50, line: false }); }
    for (const y of [-0.22, 0.24]) s.loft([-0.02, 0.02].map((d) => ({ p: [0, y + d, 0] as V3, r: [0.1, 0.083] as [number, number], n: 2.5 })), M.brass, { ...o, seg: 10, crease: 30 }); });
  lathe(s, [0, sh - 0.42, -0.2], [[0.04, -0.05], [0.055, 0], [0.04, 0.05]], M.brass, 'x_gestell', { seg: 7 });

  const bend = sway(36, 4, 0.18), mem = new WeakMap<object, Float32Array>(), lit = slow(9), tilt = slow(18, 0.78), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), head = rig.id('head'), GONE: V3 = [1.4, 1.2, -2.4];
  const extra = (x: ExtraCtx) => {
    const S = x.S, p = phases(x), w = bend(x), key = x.act === 'phase' || x.act === 'intro' ? x.act : x.clip, keys = LOOMS[key], t = x.t; pose(S, frame, 0, 0, 0, w.x * 0.5 - tilt(x, (0.78 - 0.36 * p.a) * (1 - (FORTH[key] ?? 0) * ease(x.u, 0.86, 1.06) * (1 - ease(x.u, 1.7, 2.6)))), w.y * 0.4, w.z * 0.5); let m = mem.get(S); if (!m) mem.set(S, (m = new Float32Array(16).fill(NaN)));
    const base = (i: number, j: number) => lerp(REST_LOOM[0]![i]![j]!, REST_LOOM[1]![i]![j]!, p.a) + (j < 2 ? 0.045 : 0.06) * Math.sin(t * (1.15 + 0.5 * p.a) + i * 1.3 + j * 0.9) - (j === 1 ? 0.35 * x.speed : 0), rate = 1 - Math.exp(-(keys && x.u > 0.8 && x.u < 1.4 && x.clip !== 'death' ? 40 : 13) * x.dt);
    let a: Loom | null = null, b: Loom | null = null, f = 0; if (keys) { const last = keys[keys.length - 1]!, end = x.clip === 'death' ? 9 : last[0] + (key === 'phase' || key === 'intro' || key === 'stagger' || key === 'spawn' ? 0.12 : 0.6); if (x.u < keys[0]![0]) { b = keys[0]![1]; f = ease(x.u, 0, keys[0]![0]); } else if (x.u >= last[0]) { a = last[1]; f = ease(x.u, last[0], end); } else for (let i = 0; i + 1 < keys.length; i++) if (x.u < keys[i + 1]![0]) { a = keys[i]![1]; b = keys[i + 1]![1]; f = ease(x.u, keys[i]![0], keys[i + 1]![0]); break; } }
    const tremor = key === 'roar' || key === 'summon' || key === 'castUp' ? 0.05 * ease(x.u, 1, 1.1) * (1 - ease(x.u, 2, 2.3)) : 0;
    for (let i = 0; i < 4; i++) { const g = i % 2 ? -1 : 1; for (let j = 0; j < 4; j++) { const r = base(i, j); let v = keys ? lerp(a ? a[i]![j]! : r, b ? b[i]![j]! : r, f) : r; if (key === 'channel') { const k = ease(x.u, 0.5, 0.9) * (1 - ease(x.u, 2.1, 2.6)); v += k * (j === 1 ? 0.42 : j === 0 ? 0.2 : 0) * Math.sin(t * 5.6 + (i % 2 ? PI : 0) + (i > 1 ? PI / 2 : 0)); } v += tremor * Math.sin(t * 38 + i * 2 + j); const n = i * 4 + j; m[n] = Number.isNaN(m[n]!) ? v : m[n]! + (v - m[n]!) * rate; }
      const [u, l, gu, gl] = arms[i] as [number, number, number, number], o = i * 4; S.follow(u); S.q[u]!.multiply(Q.setFromEuler(E.set(0, -g * m[o + 1]!, g * m[o]!))); S.follow(l); S.q[l]!.multiply(Q.setFromEuler(E.set(0, -g * m[o + 3]!, g * m[o + 2]!))); S.follow(gu); S.follow(gl); }
    // Morgenfäden: erst in der zweiten Phase, dann bei jedem Zauber heller
    const cast = keys && key !== 'stagger' && key !== 'death' ? ease(x.u, 0.3, 1) * (1 - ease(x.u, 1.9, 2.7)) : 0, on = lit(x, x.clip === 'death' ? 0 : key === 'channel' || key === 'summon' || key === 'castGround' ? Math.max(p.a, cast) : p.a), show = on > 0.12; for (const l of arms) for (const i of [l[2]!, l[3]!]) if (!show) { S.p[i]!.copy(S.p[frame]!); S.s[i] = 0.001; }
    // Schiffchen: fliegt beim Wurf davon und kommt zurück; die Spule glüht beim Ausholen
    const flung = x.clip === 'throw' || x.clip === 'cast' ? x.u : 0; if (flung > 1.05 && flung < 2.42) { for (const i of [ship, spool]) tuck(S, i, B.wpnR); } else { S.s[spool] = 1.1 + 0.07 * Math.sin(t * 6.3) + 0.25 * cast; if (x.clip === 'death') { const k = ease(x.u, 0.3, 0.5); if (k > 0) { S.p[ship]!.lerp(S.p[spool]!.set(-0.55, 0.1, 0.5), k); S.q[ship]!.slerp(Q.setFromEuler(E.set(0.02, 1.1, 0)), k); S.follow(spool); } } }
    // Kopftuch weht im Phasenwechsel davon, darunter löst sich das Haar
    const lateT = x.act === 'phase' ? x.at - 1.3 : x.pt, fly = x.phase < 2 ? 0 : x.pt > 9 && x.act !== 'phase' ? 9 : Math.max(0, lateT); if (fly > 0.9) tuck(S, scarf, head); else if (fly > 0) pose(S, scarf, GONE[0] * fly, GONE[1] * fly - 0.6 * fly * fly, GONE[2] * fly, -4 * fly, 2 * fly, 3 * fly, 1 - 0.7 * fly);
    for (let i = 0; i < LOCKS; i++) { if (fly <= 0) { tuck(S, hair[i]!, head); continue; } pose(S, hair[i]!, 0, 0, 0, 0.35 + 0.5 * x.speed + 0.13 * Math.sin(t * 2.6 + i * 1.3) - w.x * 1.5 - x.P[C.head]! * 0.5, 0, 0.14 * Math.sin(t * 2.1 + i) + (i - 2.5) * 0.09 + w.z, Math.min(1, fly * 3)); }
  };
  const life = (x: ExtraCtx) => {
    const P = x.P, t = x.t, p = phases(x), k = x.clip ? 0 : 1, a = p.a * k; P[C.spine]! -= 0.16 * a; P[C.chest]! -= 0.2 * a; P[C.head]! += 0.22 * a; P[C.L]! += 0.26 * a; P[C.L + 1]! += 0.22 * a; P[C.R]! -= 0.2 * a; P[C.R + 1]! += 0.1 * a; P[C.hip + 1]! += 0.02 * a;
    if (x.clip !== 'death') { const b = Math.sin(t * (1.5 + 0.8 * p.a)); P[C.chest]! -= 0.022 * b; P[C.head]! += 0.018 * Math.sin(t * 1.5 - 0.8); P[C.hip]! += 0.02 * Math.sin(t * 0.7) * k; }
    const g = gesture(x, 5.2, 2.4), q = g.k, u = g.u * PI * 2; if (q < 0.001) return;
    if (g.n % 2) { P[C.L]! -= 0.16 * q; P[C.L + 1]! += (0.2 + 0.06 * Math.sin(u * 2)) * q; P[C.R]! += 0.2 * q; P[C.R + 1]! += (0.16 - 0.06 * Math.sin(u * 2)) * q; P[C.head]! += 0.36 * q; P[C.chest]! += 0.06 * q; } // zupft am Faden und prüft ihn dicht vor der Brille
    else { P[C.head + 1]! += (g.n % 4 ? 0.8 : -0.8) * q; P[C.head]! -= 0.1 * q; P[C.chest + 1]! += (g.n % 4 ? 0.24 : -0.24) * q; P[C.L + 1]! += 0.14 * q; } // sieht über die Schulter nach ihrem Tuch
  };
  const p0 = 0.46;
  gripHand(s, 'R', { c: '#ecd6c2', stipple: true, noise: 0.05 }, 1.64); // Töne der Modelldatei
  return {
    key: 'cloth_weaver', geometry: s.finish(), rig, style: 'focus', height: 2.2, size: 1.06, bound: 3.2, tip: [0, 0, TIP], extra, life, clips: WEAVER_CLIPS, moves: WEAVER_MOVES, dissolve: '#ffdf9e', wind: 0.9, opts: { handL: 'up', toeOut: 0.14, reach: TIP },
    stance: { hip: [0, -0.05, 0], hipR: [0.06, -0.06, 0], spine: [0.24, 0, 0.02], chest: [0.2, 0.02, 0.03], head: [-0.42, 0.06, 0.08], R: W0(p0, -0.4, -0.6, 0.42), dR: [-0.1, 0.4, 0.9], L: W0(p0, 0.24, -0.42, 0.56), dL: [-0.3, 0.4, 0.8], fR: [0, 0, -0.06], fL: [0.01, 0, 0.1] },
    gait: { swing: 0.06, swingR: 0.05, lean: 0.4, sway: 0.8, bob: 0.4, stride: 0.6, lift: 0.4 },
  };
}
const W0 = (p: number, x: number, up: number, fwd: number): V3 => [x, up * Math.cos(p) + fwd * Math.sin(p), fwd * Math.cos(p) - up * Math.sin(p)];
