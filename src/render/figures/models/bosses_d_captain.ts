/**
 * Kapitänin Runa: hochgewachsen, aufrecht, tot und noch im Dienst. Ihr Mantel ist aus dem Segel der „Morgenstern“ genäht, mit Nähten, Flicken und Reffbändseln; über der linken Schulter liegt ein Stück Tuch mit Tauliek, rechts eine Achselklappe aus Tau.
 * Dreispitz mit Messingstern, silberner Zopf, Säbel, Fernrohr am Gürtel, an der Kette um den Hals der Schlüssel des Rats. Phase 2: Der Morgenstern am Hut brennt als Signallicht, es steht ihr in den Augen und auf der Klinge, Nebel um den Saum. Phase 3: Der Nebel steigt ihr als zweiter Mantel über Schultern und Rücken.
 */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Ring, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, boot, cloth, fist, glow, metal, torso } from '../parts/body';
import { fleshOf, hairOf, hairShell, live, person, plait, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { chainSkin, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, phases, type Fn } from './bosses_b_parts';
import { hat, hoop, lathe, links, mantleChains, mantleCloth, sleeve, trouser, trunk, wrap, type MantleShape } from './npcs_parts';
import { change, hanging, ramp, ring, rollWeapon, size } from './wardens_b_kit';
import { BRASS, CANVAS, GAZE, HIDE, HIDED, LINEN, ROPE, SLATE, SLATED, STEEL, STEELD, backOf, coatTails, drift, gaze, lit, mist, raw, rope, type Tails } from './bosses_d_kit';
import { CAPTAIN_CLIPS, CAPTAIN_MOVES, glass } from './bosses_d_captain_clips';

const SAIL = cloth('#d9d2ba', '#b3ad95', { raw: true, noise: 0.28 }), SEAM = cloth('#8f8a75', undefined, { raw: true, noise: 0.1 }), PATCH = cloth('#b7b79f', '#9a9a84', raw), VEST = cloth('#5f8076', '#496960', raw), GOLD = metal('#d9b45c', '#a98238', { raw: true, metal: 0.5, noise: 0.12, glow: 0.22 }), LIGHT = glow('#ffd98c', 1, '#fff0c6');
const FACE: Person = { tone: '#d0c8b8', deep: '#80807a', warm: '#bfa896', iris: '#a9bdb4', rim: '#4c5f5a', brow: '#a8a89e', lips: '#a18a80', lipLow: '#ae988c', scalp: '#b9b9b0', age: 0.15, own: 0.52, throat: 0.92, build: { wide: -0.02, jaw: 0.0, chin: 0.45, nose: [1.2, 0.95, 0.45], ridge: 0.6, cheek: 1.1, gaunt: 0.75, open: 0.86, browW: 1.15, browTilt: 0.3 } };
const TIP = 1.36;

/** Säbel im Waffenrahmen: geschwungene Klinge mit Hohlkehle, Korb aus Messing */
function saber(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const, at = (t: number) => -0.2 * t * t, W = (t: number) => (t > 0.9 ? 0.07 * (1 - (t - 0.9) * 9) : 0.056 + 0.016 * t); s.blade([0, 0.2, 0.4, 0.6, 0.78, 0.9, 1].map((t) => ({ y: lerp(0.1, TIP, t), x: at(t), w: Math.max(0.003, W(t)), t: 0.026 - 0.011 * t })), STEELD, STEEL, o);
  s.tube([[0.012, -0.15, 0], [0, -0.05, 0], [0, 0.08, 0]], (t) => 0.026 + 0.004 * Math.sin(t * 26), HIDED, { ...o, seg: 7, steps: 8 }); lathe(s, [0.012, -0.17, 0], [[0.02, -0.03], [0.036, -0.01], [0.03, 0.02]], BRASS, k, { seg: 7 });
  s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), r = 0.09 * Math.sin(lerp(0.35, 1.4, v)); return [0.02 + Math.cos(a) * r * 1.35, 0.12 - 0.1 * v * v, Math.sin(a) * r * 1.2]; }, BRASS, { skin: k, nu: 6, nv: 3, trim: 0.12, trimPaint: GOLD, from: [0, 0, 0], thick: 0.012, inner: true }); s.tube([[0.09, 0.05, 0], [0.11, -0.04, 0], [0.085, -0.13, 0], [0.02, -0.17, 0]], 0.013, BRASS, { ...o, seg: 5, steps: 7 }); s.horn([[-0.01, 0.1, 0], [-0.07, 0.12, 0], [-0.1, 0.16, 0]], 0.02, BRASS, { ...o, seg: 5, steps: 3 });
  s.loft([0.03, 0.2, 0.4, 0.6, 0.78, 0.9, 0.98].map((t): Ring => ({ p: [at(t) + W(t) * 0.82, lerp(0.1, TIP, t), 0], r: [0.022 * (1 - t * 0.5), 0.016] })), LIGHT, { skin: 'x_licht', seg: 5, caps: true, noOcc: true, line: false });
}
/** Fernrohr aus drei Messingzügen längs +Z, Mitte im Ursprung; `out` = ausgezogen */
function spyglass(s: Sculpt, skin: Skin, k: number, out: number) { s.at([0, 0, 0], [PI / 2, 0, 0], k, () => { const o = { skin, seg: 9, flat: true, noOcc: true, crease: 30 } as const; let y = -0.17; for (const [r, l, p] of [[0.052, 0.2, HIDE], [0.041, 0.05 + 0.13 * out, BRASS], [0.031, 0.04 + 0.12 * out, BRASS]] as const) { s.loft([[y, r * 0.8], [y + 0.004, r * 1.14], [y + 0.028, r * 1.14], [y + 0.03, r], [y + l - 0.03, r], [y + l - 0.026, r * 1.12], [y + l, r * 1.12], [y + l + 0.004, r * 0.7]].map(([a, q]): Ring => ({ p: [0, -a!, 0], r: q! })), p, { ...o, caps: true }); y += l; } }); }

export function fleetCaptain(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.55, legL: 0.54, ankle: 0.09, foot: 0.18, hipW: 0.108, spine: 0.17, chest: 0.21, shW: 0.225, shH: 0.2, neckH: 0.245, neck: 0.095, armU: 0.37, armL: 0.36, head: 0.265 }));
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, n = rig.at('neck');
  const coat: Tails = { y0: H + 0.07, y1: 0.2, r0: [0.2, 0.17], r1: [0.52, 0.46], az: [0.36, 2 * PI - 0.36], n: 6, deep: 0.1, back: 0.16 }, cn = skirtChains(rig, { y0: coat.y0, y1: coat.y1, r0: coat.r0, r1: [0.52, 0.54], az: coat.az, n: 8, segs: 4, name: 'schoss', stiff: 0.05, gravity: 6.5, drag: 2.6, pad: 0.05 });
  const sail: MantleShape = { name: 'segel', az: [0.35, PI + 0.55], y1: H - 0.12, cols: 5, segs: 3, flare: 1.35, grow: 0.045, deep: [0.175, 0.07], lift: 0.03, cut: (u) => -0.34 * u * u + 0.12 }, mc = mantleChains(rig, sail), TAIL: V3[] = [[0, hd[1] + h * 0.3, hd[2] - h * 0.52], [0.0, sh - 0.02, -0.24], [0.01, sh - 0.3, -0.29], [0.02, sh - 0.58, -0.29]]; rig.chain('zopf', 'head', TAIL, { hair: true, stiff: 0.02, gravity: 13, drag: 4.5, lift: 0.8, pad: 0.12, radial: [0, 0, -1] });
  const KEY: V3 = [0, sh - 0.2, 0.185]; rig.chain('kette', 'chest', [KEY, [0, sh - 0.3, 0.2], [0, sh - 0.46, 0.215]], { stiff: 0.09, gravity: 12, drag: 3, pad: 0.16, radial: [0, 0, 1] }); faceBones(rig);
  const WL = rig.at('wpnL'), W = rig.at('wpnR'), GURT: V3 = [-0.235, H + 0.0, 0.07], rohr = rig.bone('x_rohr', 'hips', GURT), hand = rig.bone('x_rohrhand', 'wpnL', WL), licht = rig.bone('x_licht', 'wpnR', W), blick = rig.bone('x_blick', 'head', [0, hd[1] + h * 0.487, hd[2] + h * 0.4]), STAR: V3 = [hd[0] + h * 0.46, hd[1] + h * 1.12, hd[2] + h * 0.3], stern = rig.bone('x_stern', 'head', STAR), strahl = rig.bone('x_strahl', 'head', [0, hd[1] + h * 0.487, hd[2] + h * 0.42]);
  const saum = [0, 1, 2, 3, 4].map((i) => rig.bone('x_nebel' + i, 'hips', [0, 0.3 + 0.11 * i, 0])), FOGS: V3[] = [[0.2, sh, -0.12], [-0.2, sh, -0.12], [0.08, sh - 0.12, -0.24], [-0.1, sh - 0.12, -0.24], [0, sh - 0.4, -0.25]], hoch = FOGS.map((p, i) => rig.bone('x_schwade' + i, 'chest', p));
  const s = new Sculpt(rig, detail), form = { chest: 0.96, waist: 0.84, depth: 0.96, bust: 0.4, muscle: 0.3 }, core = trunk(s, form);

  // ---- Weste, Hemd, Schärpe
  torso(s, VEST, form); wrap(s, LINEN, core, { t0: 0.72, t1: 1.1, az: [-0.6, 0.6], grow: 0.01, nu: 8, nv: 3, folds: 1, foldN: 9 }); s.fine(() => { for (let i = 0; i < 5; i++) { const p = core(0.12, 0.2 + i * 0.11, 0.014); s.ball(p, 0.012, BRASS, { skin: ['chest', 'spine'], seg: 6, rows: 3, noOcc: true, line: false }); } });
  s.loft([[-0.03, 0.17, 0.15], [-0.015, 0.185, 0.166], [0.07, 0.18, 0.16], [0.085, 0.16, 0.142]].map(([y, x, z]): Ring => ({ p: [0, H + 0.05 + y!, 0], r: [x!, z!], f: (a) => 1 + 0.012 * Math.sin(a * 5 + y! * 60) })), SLATE, { skin: ['hips', 'spine'], seg: 18, flat: true, crease: 40, hatch: 1.4 }); for (const g of [0, 0.034]) rope(s, Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * 0.192, H + 0.05 + g + 0.012 * Math.sin(a * 2 + g * 40), Math.cos(a) * 0.173]; }), 0.016, ['hips', 'spine'], ROPE, 22);
  s.plate((u, v) => [(u - 0.5) * 0.1, H + 0.067 + (0.5 - v) * 0.085, 0.186], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, trimPaint: GOLD, from: [0, H, 0], thick: 0.016 });
  s.both(() => { trouser(s, SLATED, { r: 1.08, to: 0.66 }); boot(s, HIDE, { shaft: 0.84, size: 1.22, sole: HIDED, cuff: HIDED, heel: 0.03 }); });

  // ---- Mantel aus Segeltuch
  const open = (v: number) => lerp(0.5, 0.42, v), shell: Fn = (u, v) => core(lerp(open(v), 2 * PI - open(v), u), lerp(1.06, 0.06, v), 0.024 + 0.014 * v); s.cloth(shell, SAIL, { skin: ['chest', 'spine', 'hips'], nu: 20, nv: 7, from: [0, H + 0.25, 0], thick: 0.02, crease: 60, edge: SLATE, edgeW: 0.03, hatch: 0.08, shade: (u, v) => 1 + 0.1 * Math.sin(u * 26) * v });
  const tail = coatTails(s, rig, cn, coat, SAIL, { edge: SLATE, hem: SLATED, hemW: 0.07, wear: 0.09, nu: 26, nv: 8, rise: (a) => 0.16 * Math.exp(-((((a > PI ? 2 * PI - a : a) - 0.36) / 0.5) ** 2)) }), off = { skin: tail.skin, from: [0, 0.6, 0] as V3 };
  for (const u of [0.2, 0.36, 0.5, 0.64, 0.8]) s.crack(tail.fn, Array.from({ length: 9 }, (_, i) => [u + 0.006 * Math.sin(i), 0.03 + i * 0.11] as [number, number]), 0.007, SEAM, { ...off, lift: 0.006, even: true }); // Bahnen des Segels
  s.patch(tail.fn, [0.29, 0.62], [[0.24, 0.52], [0.34, 0.5], [0.345, 0.73], [0.245, 0.75]], PATCH, { ...off, lift: 0.012 }); s.patch(tail.fn, [0.71, 0.36], [[0.665, 0.27], [0.75, 0.29], [0.745, 0.45], [0.67, 0.44]], PATCH, { ...off, lift: 0.012 });
  const tk = tail.skin as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; for (let i = 0; i < 10; i++) { const u = 0.08 + i * 0.093, p = tail.fn(u, 0.42), l = Math.hypot(p[0], p[2]), o: V3 = [p[0] / l, 0, p[2] / l], w = tk(0, 0, 0, u, 0.42), q = 0.12 + 0.03 * (i % 3); s.tube([[p[0], p[1] + 0.01, p[2]], [p[0] + o[0] * 0.026, p[1] - 0.02, p[2] + o[2] * 0.026], [p[0] + o[0] * 0.03, p[1] - q, p[2] + o[2] * 0.03]], 0.0125, ROPE, { skin: () => w, seg: 4, steps: 4, noOcc: true }); } // Reffbändsel
  // Aufschläge und hoher Kragen
  for (const g of [1, -1]) { s.cloth((u, v) => { const a = g * lerp(0.34, 0.34 + 0.52 * (1 - v) ** 0.7 + 0.06, u); return core(a, lerp(1.04, 0.32, v), 0.05 + 0.02 * u); }, SLATE, { skin: ['chest', 'spine'], nu: 4, nv: 6, from: [0, H + 0.3, 0], thick: 0.014, crease: 50, edge: ROPE, edgeW: 0.12, hatch: 0.3 }); for (const v of [0.35, 0.6, 0.82]) s.ball(core(g * 0.56 * (1.1 - v * 0.4), lerp(1.04, 0.32, v), 0.082), 0.019, BRASS, { skin: ['chest', 'spine'], seg: 7, rows: 4, noOcc: true }); }
  s.cloth((u, v) => { const a = lerp(0.62, 2 * PI - 0.62, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.1, 0.165, v); return [Math.sin(a) * r * 1.08, n[1] - 0.05 + v * (0.1 + 0.09 * b), 0.0 + Math.cos(a) * r - 0.02 * b]; }, SAIL, { skin: ['chest', 'neck'], nu: 16, nv: 3, from: [0, n[1], 0], thick: 0.016, hem: SLATE, hemW: 0.22, edge: SLATE, edgeW: 0.06, crease: 55, inner: 0.6 });
  s.cloth((u, v) => { const a = lerp(-0.95, 0.95, u); return [Math.sin(a) * lerp(0.075, 0.1, v), n[1] + 0.045 - v * 0.11, Math.cos(a) * lerp(0.07, 0.12, v) + 0.012 + 0.006 * Math.sin(u * 20)]; }, LINEN, { skin: ['chest', 'neck'], nu: 9, nv: 3, from: [0, n[1], -0.1], thick: 0.01, shade: (u) => 1 + 0.2 * Math.sin(u * 22) }); // Halstuch

  // ---- Ärmel mit breiten Stulpen, rechts Achselklappe aus Tau
  s.both(() => { sleeve(s, SAIL, { r0: 0.088, r1: 0.072, to: 0.84, puff: 0.07, folds: 1.2, bell: 0.02, cuff: SLATE, cuffLen: 0.19, cuffR: 0.03, lining: SLATED }); fist(s, HIDE, { size: 1.2 }); armFrame(s, () => { for (let i = 0; i < 3; i++) s.ball([0.085, -0.6 * 0.94 - i * 0.045 + 0.02, 0.055], 0.0145, BRASS, { skin: 'foreL', seg: 6, rows: 4, noOcc: true }); }); });
  s.right(() => armFrame(s, () => { const sk: Skin = () => ['armL', 0.35, 'shL', 0.65]; s.at([0.02, 0.055, 0], [0, 0, -0.18], 1, () => { s.loft([[-0.02, 0.09, 0.1], [-0.012, 0.115, 0.125], [0.012, 0.115, 0.125], [0.028, 0.08, 0.09]].map(([y, x, z]): Ring => ({ p: [0, y!, 0], r: [x!, z!] })), BRASS, { skin: sk, seg: 12, flat: true, caps: 'end', crease: 30 }); hoop(s, [0, 0.03, 0], [0.06, 0.068], 0.014, ROPE, sk, { rot: [PI / 2, 0, 0], n: 12, seg: 5 }); for (let i = 0; i < 13; i++) { const a = -1.75 + i * 0.29, x = Math.cos(a), z = Math.sin(a); s.tube([[x * 0.105, -0.005, z * 0.115], [x * 0.128, -0.05, z * 0.135], [x * 0.122, -0.125 - 0.012 * (i % 2), z * 0.13]], 0.0145, ROPE, { skin: sk, seg: 5, steps: 4, noOcc: true, hatch: 1 }); } }); }));
  // ---- Segelstück über der linken Schulter, Liek aus dickem Tau
  const mt = mantleCloth(s, mc, CANVAS, { ...sail, hem: PATCH, hemW: 0.08, folds: 1.1, foldN: 3, nu: 20, nv: 9, wear: 0.1 }), ms = mt.skin as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; for (const u of [0.02, 0.985]) { const pts = Array.from({ length: 9 }, (_, i) => mt.fn(u, i / 8 * 0.94)); s.tube(pts, (t) => 0.021 * (1 + 0.12 * Math.sin(t * 60)), ROPE, { skin: (_x, y) => { let best = 0, d = 9; pts.forEach((p, i) => { if (Math.abs(p[1] - y) < d) { d = Math.abs(p[1] - y); best = i; } }); return ms(0, 0, 0, u, best / 8 * 0.94); }, seg: 6, steps: 18, hatch: 1 }); }
  for (const [u, v] of [[0.13, 0.86], [0.38, 0.86], [0.63, 0.86], [0.86, 0.86]] as const) { const p = mt.fn(u, v), a = Math.atan2(p[0], p[2]), w = ms(0, 0, 0, u, v); s.at([p[0] * 1.03, p[1], p[2] * 1.03], [0, a, 0], 1, () => hoop(s, [0, 0, 0.004], 0.024, 0.009, BRASS, () => w, { n: 9 })); } // Kauschen
  s.at(core(0.32, 0.97, 0.075), [-0.2, 0.35, 0], 1, () => { hoop(s, [0, 0, 0], 0.036, 0.012, GOLD, 'chest', { n: 12, seg: 5 }); s.tube([[-0.05, 0.03, 0.01], [0.05, -0.03, 0.01]], 0.008, GOLD, { skin: 'chest', seg: 5, steps: 1, noOcc: true }); });

  // ---- Kette und Schlüssel des Rats: groß, golden, immer zu sehen
  for (const g of [1, -1]) links(s, [[g * 0.085, n[1] - 0.02, 0.09], core(g * 0.42, 0.95, 0.075), core(g * 0.2, 0.84, 0.085), [0, KEY[1] + 0.01, KEY[2] + 0.02]], s.close ? 7 : 4, 0.013, GOLD, 'chest');
  { const k = 'kette1', z = KEY[2] + 0.034, y0 = KEY[1] - 0.045; hoop(s, [0, y0, z], [0.047, 0.042], 0.0135, GOLD, k, { n: 12, seg: 6 }); hoop(s, [0, y0 + 0.052, z], 0.018, 0.007, GOLD, 'kette0', { n: 8 }); for (const g of [1, -1]) s.ball([g * 0.02, y0 - 0.004, z], [0.012, 0.018, 0.009], GOLD, { skin: k, seg: 6, rows: 4, noOcc: true }); s.tube([[0, y0 - 0.04, z], [0, y0 - 0.21, z]], 0.0125, GOLD, { skin: k, seg: 6, steps: 2, noOcc: true }); lathe(s, [0, y0 - 0.055, z], [[0.012, -0.012], [0.021, 0], [0.012, 0.012]], GOLD, k, { seg: 7 }); for (const [y, w] of [[-0.15, 0.036], [-0.178, 0.05], [-0.206, 0.04]] as const) s.loft([[0, 0.011], [w, 0.011]].map(([x, r]): Ring => ({ p: [x!, y0 + y, z], r: r!, n: 4 })), GOLD, { skin: k, seg: 5, caps: true, noOcc: true, crease: 20 }); }
  // ---- Fernrohr am Gürtel, Scheide links
  s.keep(() => {
    s.at(GURT, [0.95, 0.2, 0], 1, () => spyglass(s, 'x_rohr', 1.05, 0.25)); s.tube([[-0.19, H + 0.05, 0.1], [-0.25, H + 0.02, 0.09], [-0.24, H - 0.05, 0.03]], 0.012, HIDED, { skin: 'hips', seg: 4, steps: 5, noOcc: true }); s.at(WL, [0, 0, 0], 1, () => spyglass(s, 'x_rohrhand', 1.2, 1));
    s.tube([[0.225, H + 0.05, 0.05], [0.27, H - 0.16, -0.12], [0.29, H - 0.44, -0.31], [0.28, H - 0.66, -0.44]], (t) => 0.03 - 0.008 * t, HIDED, { skin: 'hips', seg: 6, steps: 9, flat: 0.7 }); for (const t of [0.03, 0.97]) s.ball([lerp(0.225, 0.28, t), lerp(H + 0.05, H - 0.66, t), lerp(0.05, -0.44, t)], [0.04, 0.034, 0.03], BRASS, { skin: 'hips', seg: 7, rows: 4 });
  });

  // ---- Kopf: ruhiges, scharf geschnittenes Gesicht unter dem Dreispitz, silbernes Haar
  person(s, FACE); const hair = hairOf('#c9cac2', '#e6e6de'), dim = hairOf('#a5a8a2', '#c9cac2'); hairShell(s, FACE, hair, { line: (a) => lerp(0.8, 0.36, Math.min(1, a / 1.35) ** 1.5) - 0.18 * Math.max(0, a - 1.7), grow: 0.05, n: 11, rib: 0.02, nu: 22, nv: 6 });
  for (const g of [1, -1]) { tress(s, FACE, hair, [[0.35 * g, 0.8, 0.04], [0.95 * g, 0.66, 0.09], [1.4 * g, 0.42, 0.09], [1.9 * g, 0.24, 0.08]], 0.09, { flat: 0.55 }); if (g > 0) tress(s, FACE, dim, [[0.7 * g, 0.72, 0.06], [1.0 * g, 0.42, 0.1]], 0.06, { flat: 0.5, steps: 7, end: [[g * h * 0.42, hd[1] - 0.02, hd[2] + h * 0.18], [g * h * 0.5, hd[1] - 0.16, hd[2] + h * 0.24], [g * h * 0.42, hd[1] - 0.27, hd[2] + h * 0.22]] }); }
  { const zs = chainSkin(rig, ['zopf']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], hang: Skin = (x, y, z) => { const v = Math.min(1, Math.max(0, (TAIL[0]![1] - y) / (TAIL[0]![1] - TAIL[3]![1]))); return v < 0.03 ? ['head', 1] : zs(x, y, z, 0, v); }; plait(s, hair, (t) => { const f = t * 2.999, i = Math.floor(f), a = TAIL[i]!, b = TAIL[i + 1]!, k = f - i; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }, 0.052, hang, { n: 9, tie: ROPE, tuft: 0.1 }); }
  // Dreispitz: drei hochgeschlagene Seiten, Spitze nach vorn, Tau als Einfassung
  const three = (a: number) => 0.5 + 0.5 * Math.cos(3 * a); hat(s, SLATED, { r: h * 0.5, y: 0.8, rot: [-0.3, 0, 0.06], nu: 36, brim: (a) => { const k = three(a), f = 0.5 + 0.5 * Math.cos(a); return [h * lerp(0.7, 1.1 - 0.16 * f, k ** 1.2), h * lerp(0.42, 0.1 + 0.03 * f, k)]; }, crown: [[-0.06, 0.5], [0.12, 0.49], [0.24, 0.44], [0.32, 0.3], [0.345, 0.04]].map(([y, r]): Ring => ({ p: [0, y! * h, -0.01], r: [r! * h * 0.94, r! * h * 1.06] })), edge: ROPE, band: BRASS, bandY: [0.03, 0.014, h * 0.51] });
  s.at(STAR, [-0.75, 0.85, 0], 1, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, l = i % 2 ? 0.055 : 0.1; s.horn([[Math.sin(a) * 0.014, Math.cos(a) * 0.014, 0], [Math.sin(a) * l, Math.cos(a) * l, 0]], 0.024, GOLD, { skin: 'head', seg: 4, steps: 1, flat: 0.5, noOcc: true }); s.horn([[Math.sin(a) * 0.02, Math.cos(a) * 0.02, 0.012], [Math.sin(a) * l * 1.55, Math.cos(a) * l * 1.55, 0.016]], 0.027, LIGHT, { skin: 'x_stern', seg: 4, steps: 1, flat: 0.5, noOcc: true, line: false }); } s.ball([0, 0, 0.006], [0.026, 0.026, 0.018], GOLD, { skin: 'head', seg: 7, rows: 4, noOcc: true }); s.ball([0, 0, 0.014], [0.036, 0.036, 0.026], LIGHT, { skin: 'x_stern', seg: 8, rows: 5, noOcc: true, line: false }); }); // Morgenstern
  gaze(s, [h * 0.155, hd[1] + h * 0.487, hd[2] + h * 0.405], [0.027, 0.0145, 0.016], 'x_blick', GAZE); for (const g of [1, -1]) for (const [dx, dy, l] of [[1, 0.04, 0.13], [-0.1, 0.95, 0.05], [0.05, -0.95, 0.045]] as const) s.horn([[g * h * 0.155, hd[1] + h * 0.487, hd[2] + h * 0.43], [g * (h * 0.155 + dx * l), hd[1] + h * 0.487 + dy * l, hd[2] + h * 0.43 - 0.04 * Math.abs(dx)]], 0.013, LIGHT, { skin: 'x_strahl', seg: 4, steps: 2, taper: 1, noOcc: true, line: false });
  s.weapon('R', () => saber(s, 'wpnR'));

  // ---- Nebel: fünf Bänder kreisen um den Saum, fünf Schwaden steigen von Schultern und Rücken
  s.keep(() => {
    saum.forEach((_, i) => { const y = 0.07 + 0.09 * i, R = 0.74 - 0.05 * i; for (let j = 0; j < 2; j++) { const a0 = i * 1.35 + j * PI, len = 2.2 - 0.2 * i; mist(s, Array.from({ length: 6 }, (_q, m): V3 => { const a = a0 + (len * m) / 5, r = R * (1 + 0.1 * Math.sin(m * 1.7 + i)); return [Math.sin(a) * r, y + 0.045 * Math.sin(m * 1.3 + i * 2 + j), Math.cos(a) * r]; }), 0.13 - 0.013 * i, 'x_nebel' + i, 4 - (i >> 2), 0.55); } });
    // Schultern: ein Kragen aus Nebel, dahinter fallen Bänke wie eine Schleppe
    const arcAt = (a: number, r: number, y: number, z = -0.03): V3 => [Math.sin(a) * r, y, z + Math.cos(a) * r * 0.78], bank = (k: string, a0: number, a1: number, r: number, y: number, w: number, n: number, lift = 0) => mist(s, Array.from({ length: 6 }, (_, m) => { const t = m / 5; return arcAt(lerp(a0, a1, t), r * (1 + 0.06 * Math.sin(m * 2 + y * 9)), y + lift * Math.sin(PI * t)); }), w, k, n, 0.62);
    bank('x_schwade0', 0.75, 2.7, 0.4, sh + 0.05, 0.13, 3, 0.06); bank('x_schwade1', -0.75, -2.7, 0.4, sh + 0.05, 0.13, 3, 0.06); bank('x_schwade2', 1.5, 3.9, 0.36, sh + 0.17, 0.11, 3, 0.1); bank('x_schwade3', -1.7, -3.7, 0.47, sh - 0.14, 0.16, 4, 0.03);
    for (const [x, l, r] of [[-0.2, 1.05, 0.15], [0.04, 1.3, 0.18], [0.26, 1.0, 0.14]] as const) mist(s, [[x * 0.7, sh - 0.08, -0.3], [x, sh - 0.12 - l * 0.3, -0.48], [x * 1.4, sh - 0.12 - l * 0.68, -0.6], [x * 1.9, sh - 0.12 - l, -0.95]], r, 'x_schwade4', 3, 0.55);
  });

  const roll = rollWeapon(), hang = hanging(70, 6), up: V3 = [0, 1, 0], z = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0);
  const extra = (c: ExtraCtx) => {
    const S = c.S, f = phases(c), dead = c.clip === 'death' ? ramp(c.u, 0.35, 0.8) : 0; live(c, { seed: 2.6, smile: -0.05, beam: 0.05, lids: 0.2, brows: -0.1, tilt: 0.1, gaze: 0.35 }); z.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!); roll(c, backOf(z, c.clip === 'sweep' || c.clip === 'attack1' || c.clip === 'attack2', up), 0, c.clip === 'thrust' && c.u > 0.8 && c.u < 1.8); S.follow(licht);
    const g = glass(c.clip, c.act, c.u); p.copy(S.p[rohr]!); hang(c, rohr, p, 0.1); size(S, rohr, 1 - g, B.hips); size(S, hand, g, B.wpnL);
    // Signallicht: erst in den Augen und auf der Schneide, in Phase 3 strahlt es
    const on = f.a * (1 - dead), far = f.b * (1 - dead), pulse = 1 + 0.07 * Math.sin(c.t * 4.1); size(S, blick, lit(c.clip, c.u, c.t, 0.35 + 0.5 * on + 0.15 * far) * (on < 0.05 && dead === 0 ? 0.0 : 1), B.head); size(S, strahl, 0.85 * far * pulse, B.head); size(S, stern, on * (0.75 + 0.35 * far) * (1 + 0.12 * Math.sin(c.t * 3.3)), B.head); size(S, licht, on > 0.5 ? 1 : on * 2, B.wpnR);
    // Nebel: Bänder kreisen waagerecht, gleich wie sie sich neigt; Schwaden wogen
    saum.forEach((b, i) => { const k = (change(c, 1.2 + i * 0.12, 0.7) * (0.86 + 0.2 * far)) * (1 - dead * 0.9); if (k < 0.03) { size(S, b, 0, B.hips); return; } p.copy(S.p[B.hips]!); S.p[b]!.set(p.x, 0.3 + 0.11 * i + 0.012 * Math.sin(c.t * 1.2 + i), p.z); S.q[b]!.copy(q.setFromAxisAngle(Y, c.t * (0.34 + 0.05 * i) * (i % 2 ? -1 : 1))); S.s[b] = k * (1 + 0.05 * Math.sin(c.t * 1.6 + i * 1.7)); });
    hoch.forEach((b, i) => { const k = (c.phase < 3 ? 0 : c.act === 'phase' ? ramp(c.at, 1.2 + i * 0.12, 1.9 + i * 0.12) : ramp(c.pt, 0, 0.6)) * (1 - dead); drift(S, b, B.chest, c.t, k, i * 1.9, 0.035); }); void e;
  };
  // Ruhe: steht wie auf der Brücke; sie hebt das Fernrohr nicht mehr, aber sie legt die Hand an den Schlüssel oder zieht den Hut zurecht
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.3); P[C.chest]! += -0.022 * b; P[C.R + 1]! += 0.01 * b; P[C.head]! += 0.014 * Math.sin(t * 1.3 - 0.8); P[C.head + 1]! += 0.12 * Math.sin(t * 0.41) * (1 - w); P[C.hip]! += 0.014 * Math.sin(t * 0.7) * (1 - w); P[C.hipR + 2]! += 0.014 * Math.sin(t * 0.7) * (1 - w);
    const g = gesture(c, 6, 3), k = g.k; if (g.n % 2) { P[C.L]! -= 0.32 * k; P[C.L + 1]! += 0.44 * k; P[C.L + 2]! += 0.34 * k; P[C.dL]! -= 0.7 * k; P[C.dL + 1]! += 0.5 * k; P[C.head]! += 0.2 * k; } else { P[C.L]! -= 0.12 * k; P[C.L + 1]! += 1.12 * k; P[C.L + 2]! += 0.3 * k; P[C.dL + 1]! += 0.6 * k; P[C.head]! += 0.1 * Math.sin(g.u * PI * 2) * k; P[C.head + 1]! -= 0.22 * k; }
  };
  gripHand(s, 'R', { c: '#f0d0b8', stipple: true, noise: 0.05 }, 1.15); // Töne der Modelldatei
  return {
    key: 'fleet_captain', geometry: s.finish(), rig, style: 'sword', height: 2.35, size: 1.02, bound: 3.2, tip: [0, 0.14, TIP], extra, life, clips: CAPTAIN_CLIPS, moves: CAPTAIN_MOVES, dissolve: '#ffe0a0', wind: 1.5, opts: { handL: 'up', grip2: -0.1, wide: 0.02, toeOut: 0.22 },
    stance: { hip: [0.012, -0.02, 0], hipR: [-0.01, -0.2, 0.01], spine: [0, 0.05, 0], chest: [-0.05, 0.09, 0], head: [0.03, 0.06, 0], R: [-0.34, -0.8, 0.26], dR: [-0.16, -0.62, 0.76], L: [0.24, -0.72, 0.1], dL: [-0.5, -0.1, 0.6], two: 0, fR: [-0.02, 0, -0.08], fL: [0.02, 0, 0.12] },
    gait: { swing: 0.16, swingR: 0.1, sway: 0.7, bob: 0.7, stride: 1.02, lean: 0.4 },
  };
}
