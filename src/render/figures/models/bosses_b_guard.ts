/** Der Gefallene Wächter: geborstene Torwächterrüstung über einem Leib aus Schatten, Schildrest als Schulter, übermannslanges schartiges Schwert. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, armFrame, bone, boot, cloth, fist, foreFrame, glow, leather, leg, metal, shell, torso } from '../parts/body';
import { belt, capeChains, chainSkin, gauntlet, greave, sash, strap, tassets, vambrace } from '../parts/gear';
import { PI, chainLinks, eclipseRing, hash, jag, lerp, phases, pose, relic, tatters, tuck, wisp, type Fn } from './bosses_b_parts';

const STEEL = metal('#74767f', '#4a4c58'), DARK = metal('#4b4a56', '#33323e'), TRIM = metal('#a08a5e', '#6e5c3c', { rough: 0.4 }), EDGE: Paint = { c: '#2c2937', rough: 0.9, noise: 0.3 };
const VOID: Paint = { c: '#0d0914', rough: 1, noise: 0.1 }, SHADOW: Paint = { c: '#55487f', c2: '#3d3166', rough: 0.9, noise: 0.35, raw: true }, FIRE = glow('#a94dff', 0.95), EMBER = glow('#7a35d8', 0.75), CLOTH = cloth('#5a5f9c', '#2b2750', { raw: true }), VEIL: Paint = { c: '#4b4080', c2: '#2a2150', rough: 1, noise: 0.3 }, HORN = bone('#b9ad92', '#5c5145');
const SMOKE: Paint = { c: '#4a3a78', c2: '#9a5cf0', glow: 0.42, rough: 1, noise: 0.3, ao: false };

/** Klinge mit getrennten Schneiden: Scharten sitzen je Seite, die Spitze ist schräg abgebrochen. */
function ruinBlade(s: Sculpt, sk: string): number {
  // y, halbe Breite Rückenseite, halbe Breite Schneide, Stärke
  const st: [number, number, number, number][] = [[0.2, 0.07, 0.07, 0.03], [0.27, 0.1, 0.105, 0.032], [0.5, 0.105, 0.112, 0.032], [0.56, 0.104, 0.062, 0.031], [0.62, 0.106, 0.116, 0.031], [0.86, 0.108, 0.118, 0.03], [0.93, 0.056, 0.119, 0.03], [0.97, 0.088, 0.12, 0.03], [1.1, 0.11, 0.122, 0.029], [1.24, 0.112, 0.12, 0.028], [1.29, 0.112, 0.05, 0.028], [1.4, 0.112, 0.105, 0.027], [1.62, 0.112, 0.118, 0.026], [1.78, 0.11, 0.1, 0.024], [1.86, 0.104, 0.03, 0.02], [2.02, 0.086, -0.045, 0.012]];
  const stripe = (pa: Paint, x0: (e: number[]) => number, z0: number, x1: (e: number[]) => number, z1: number, sh: number) => { for (const zs of [1, -1]) { const part = s.begin({ skin: sk, crease: 22, noOcc: true }); let pr: number[] | null = null; st.forEach((e, i) => { const v = i / (st.length - 1), a = s.vert([x0(e), e[0], zs * z0 * e[3]], pa, sk, 0, v, sh, [x0(e), e[0], 0.75]), b = s.vert([x1(e), e[0], zs * z1 * e[3]], pa, sk, 1, v, sh, [x1(e), e[0], 0.75]); if (pr) { if (zs > 0) s.quad(pr[0]!, pr[1]!, b, a); else s.quad(pr[1]!, pr[0]!, a, b); } pr = [a, b]; }); s.end(part); } };
  const steel = metal('#8a8b96', '#6c6b7c'), keen = metal('#c9cbd6', '#e8e6f2', { rough: 0.25 });
  stripe(keen, (e) => -e[1]!, 0.02, (e) => -e[1]! * 0.76, 0.62, 1.15); stripe(steel, (e) => -e[1]! * 0.76, 0.62, (e) => Math.min(-0.022, e[2]! - 0.01), 1, 0.82); stripe(DARK, (e) => Math.min(-0.022, e[2]! - 0.01), 0.55, (e) => Math.min(0.022, e[2]! * 0.8), 0.55, 0.55); stripe(steel, (e) => Math.min(0.022, e[2]! * 0.8), 1, (e) => e[2]! * 0.76, 0.62, 1); stripe(keen, (e) => e[2]! * 0.76, 0.62, (e) => e[2]!, 0.02, 1.2);
  for (const z of [0.034, -0.034]) { const face: Fn = (u, v) => [(u - 0.5) * 0.2, 0.25 + v * 1.6, z]; // Adern aus Schatten in der Hohlkehle, von den Scharten ausgehend
    s.crack(face, [[0.5, 0.02], [0.44, 0.12], [0.55, 0.2], [0.48, 0.3], [0.52, 0.42], [0.42, 0.5], [0.54, 0.62], [0.47, 0.75], [0.5, 0.86]], 0.014, FIRE, { skin: sk, side: z > 0 ? 1 : -1, lift: 0.001 }); s.crack(face, [[0.52, 0.42], [0.2, 0.43], [0.06, 0.45]], 0.011, FIRE, { skin: sk, side: z > 0 ? 1 : -1, lift: 0.002 }); s.crack(face, [[0.54, 0.62], [0.68, 0.64], [0.8, 0.65]], 0.011, FIRE, { skin: sk, side: z > 0 ? 1 : -1, lift: 0.002 }); }
  // Gefäß: Torflügel als Parierstange, eine Seite gestutzt
  s.tube([[0, -0.42, 0], [0, 0.17, 0]], (t) => 0.024 + 0.004 * Math.sin(t * 46), leather('#4a3a30', '#2f251f'), { skin: sk, seg: 7, steps: 14, noOcc: true });
  for (const [x, l] of [[-1, 0.27], [1, 0.16]] as const) s.loft([{ p: [0, 0.18, 0], r: [0.04, 0.05], n: 3 }, { p: [x * l * 0.55, 0.19, 0], r: [0.03, 0.034], n: 3 }, { p: [x * l * 0.85, 0.21, 0], r: [0.046, 0.03], n: 3 }, { p: [x * l, x < 0 ? 0.25 : 0.215, 0], r: [x < 0 ? 0.01 : 0.03, x < 0 ? 0.01 : 0.02], n: 3 }], TRIM, { skin: sk, seg: 7, caps: true, crease: 28, noOcc: true });
  s.gem([0, 0.19, 0], 0.045, 0.056, FIRE, { skin: sk, noOcc: true }); s.loft([{ p: [0, -0.41, 0], r: 0.02 }, { p: [0, -0.43, 0], r: 0.046 }, { p: [0, -0.48, 0], r: 0.05 }, { p: [0, -0.52, 0], r: 0.024 }], TRIM, { skin: sk, seg: 7, caps: true, crease: 25, noOcc: true });
  return 2.02;
}

/** Topfhelm: rechte Hälfte steht noch, links klafft die Kalotte und das Schattengesicht brennt. */
function brokenHelm(s: Sculpt) {
  const h0 = s.rig.at('head'), H = s.rig.body.head * 1.22, cy = h0[1] + s.rig.body.head * 0.46, cz = h0[2] + 0.005, from: V3 = [0, cy, cz], sk = 'head';
  const rad = (y: number, a: number, k = 1): V3 => { const f = Math.max(0, Math.cos(a)), up = y > 0.1 ? Math.sqrt(Math.max(0, 1 - ((y - 0.1) / 0.62) ** 2)) : 1 - 0.12 * Math.max(0, -y) * (f + 0.3); return [Math.sin(a) * 0.43 * H * up * k, cy + y * H, cz + Math.cos(a) * (0.49 + 0.07 * f ** 6) * H * up * k]; };
  const face: Fn = (u, v) => rad(lerp(-0.5, 0.5, v), lerp(-1.3, 1.3, u), 0.86);
  s.loft([-0.55, -0.4, -0.15, 0.1, 0.35, 0.52].map((y) => ({ p: [0, cy + y * H, cz + 0.004] as V3, r: [0.36 * H * Math.sqrt(1 - (y * 1.35) ** 2 * 0.6), 0.42 * H * Math.sqrt(1 - (y * 1.35) ** 2 * 0.6)] as [number, number] })), VOID, { skin: sk, seg: 10, caps: true, flat: true });
  for (const [sg, cut] of [[-1, undefined], [1, { v1: (u: number) => (u < 0.62 ? 0.62 - u * 0.45 : 0.05) + 0.12 * hash(Math.round(u * 6) + 3) }]] as const) relic(s, (u, v) => rad(lerp(0.13, 0.715, v ** 0.8), sg * u * PI), STEEL, { skin: sk, from, nu: 7, nv: 4, edge: EDGE, trim: TRIM, trimW: 0.1, sides: sg < 0 ? ['v0', 'u0'] : ['v0'], thick: 0.014, ...(cut ? { cut } : {}) });
  relic(s, (u, v) => { const a = lerp(1.5, 2 * PI - 1.5, u), q = rad(lerp(0.12, -0.55 - 0.07 * Math.cos(a), v), a), k = 1 + 0.22 * v * v; return [q[0] * k, q[1], cz + (q[2] - cz) * k]; }, STEEL, { skin: sk, from, nu: 8, nv: 3, edge: EDGE, trim: TRIM, sides: ['v1'], cut: { v1: jag(5, 0.1, 8) } });
  // Visier: rechte Wange heil, links nur ein Zahn
  const visor = (a0: number, a1: number, y1: number): Fn => (u, v) => { const a = lerp(a0, a1, u), pt = Math.exp(-((a / 0.35) ** 2)), q = rad(lerp(-0.04, y1 - 0.14 * pt, v), a), k = 1.04 + 0.12 * pt * (1 - Math.abs(v - 0.4)); return [q[0] * 1.04, q[1], cz + (q[2] - cz) * k]; };
  const vis = relic(s, visor(-1.45, 0.3, -0.48), STEEL, { skin: sk, from, nu: 6, nv: 4, edge: EDGE, trim: TRIM, sides: ['v0'], thick: 0.016, cut: { u1: jag(9, 0.2, 5) } }); relic(s, visor(0.85, 1.5, -0.42), STEEL, { skin: sk, from, nu: 3, nv: 3, edge: EDGE, thick: 0.014, cut: { u0: jag(2, 0.35, 3), v1: jag(4, 0.3, 3) } });
  for (let i = 0; i < 4; i++) s.crack(vis, [[0.3 + i * 0.13, 0.3], [0.3 + i * 0.13, 0.66 - Math.abs(i - 2) * 0.06]], 0.006, { ...VOID, ao: false }, { skin: sk, from, lift: 0.02 });
  s.crack(vis, [[0.05, 0.12], [0.2, 0.3], [0.16, 0.5], [0.3, 0.75], [0.26, 0.95]], 0.008, FIRE, { skin: sk, from, lift: 0.019 });
  relic(s, (u, v) => { const a = lerp(-1.6, 1.0, u), q = rad(lerp(0.25 + 0.06 * Math.exp(-((a / 0.3) ** 2)), 0.08, v), a, 1.06); return q; }, TRIM, { skin: sk, from, nu: 8, nv: 2, edge: EDGE, thick: 0.012, cut: { u1: jag(7, 0.12, 2) } });
  // Schattengesicht mit Glutaugen und Flammen, die aus dem Bruch steigen
  s.both((sd) => s.tube([0.1, 0.34, 0.62].map((a) => { const q = rad(0.0, a, 0.9); return [q[0], q[1] + (a - 0.1) * 0.07, q[2]] as V3; }), (t) => H * (sd > 0 ? 0.07 : 0.05) * (1 - t * 0.6), FIRE, { skin: sk, seg: 5, steps: 4, noOcc: true, flat: 0.7 }));
  s.crack(face, [[0.62, 0.42], [0.7, 0.3], [0.62, 0.18], [0.7, 0.05]], 0.01, FIRE, { skin: sk, from, lift: 0.004 }); s.crack(face, [[0.75, 0.62], [0.68, 0.76], [0.8, 0.9]], 0.012, FIRE, { skin: sk, from, lift: 0.004 });
  for (const [x, z, l, d] of [[0.08, 0.1, 0.2, 0.05], [0.15, 0.03, 0.27, 0.07], [0.06, -0.02, 0.17, 0.02]] as const) s.horn([[x, cy + 0.3 * H, cz + z], [x + d, cy + 0.3 * H + l * 0.45, cz + z - 0.03], [x + d * 0.4, cy + 0.3 * H + l, cz + z - 0.1]], 0.036, SMOKE, { skin: sk, seg: 5, steps: 4, flat: 0.5, noOcc: true });
  // Hörner: rechts ragt eines, links blieb der Stumpf
  s.horn([[-0.34 * H, cy + 0.22 * H, cz], [-0.72 * H, cy + 0.26 * H, cz - 0.03], [-1.02 * H, cy + 0.62 * H, cz - 0.01], [-0.98 * H, cy + 1.2 * H, cz + 0.09], [-0.78 * H, cy + 1.5 * H, cz + 0.16]], 0.062, HORN, { skin: sk, seg: 8, steps: 14, ribs: 0.07 });
  s.horn([[0.34 * H, cy + 0.2 * H, cz], [0.6 * H, cy + 0.22 * H, cz - 0.02], [0.78 * H, cy + 0.36 * H, cz - 0.02]], 0.062, HORN, { skin: sk, seg: 8, steps: 5, ribs: 0.07, tip: 0.62 }); s.gem([0.79 * H, cy + 0.37 * H, cz - 0.02], 0.03, 0.05, FIRE, { skin: sk, rot: [0, 0, -0.9], noOcc: true, seg: 5 });
  for (const x of [-1, 1]) s.loft([{ p: [x * 0.33 * H, cy + 0.21 * H, cz], r: 0.07 }, { p: [x * 0.44 * H, cy + 0.215 * H, cz], r: 0.075 }, { p: [x * 0.47 * H, cy + 0.216 * H, cz], r: 0.062 }], TRIM, { skin: sk, seg: 8, caps: true, crease: 25 });
}

export function fallenGuardian(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.43, legL: 0.42, ankle: 0.09, hipW: 0.135, spine: 0.15, chest: 0.2, neckH: 0.235, neck: 0.075, shH: 0.2, shW: 0.3, armU: 0.33, armL: 0.31, head: 0.225, foot: 0.2 }));
  const hip = rig.body.hipH, sh = rig.at('armL')[1], ch = rig.at('chest')[1], capeS = { w0: 0.3, w1: 0.56, y0: sh + 0.05, y1: 0.08, z0: -0.2, z1: -0.52 };
  const cn = capeChains(rig, { ...capeS, cols: 4, segs: 5, stiff: 0.05 }), tab: V3[] = [0, 1, 2, 3].map((i) => [-0.02, hip + 0.03 - i * 0.2, 0.19 + i * 0.012]); rig.chain('tab', 'hips', tab, { stiff: 0.08, gravity: 6, drag: 4, pad: 0.06 });
  const smoke: [string, string, V3[]][] = [['smA', 'chest', [[0.2, sh + 0.02, -0.2], [0.34, sh + 0.08, -0.4], [0.46, sh - 0.04, -0.62], [0.52, sh + 0.02, -0.86], [0.6, sh + 0.14, -1.06]]], ['smB', 'chest', [[-0.16, sh - 0.12, -0.2], [-0.32, sh - 0.12, -0.42], [-0.4, sh - 0.28, -0.66], [-0.5, sh - 0.26, -0.9], [-0.52, sh - 0.12, -1.08]]], ['smC', 'foreL', [[0.45, 0.94, -0.03], [0.55, 0.9, -0.16], [0.6, 0.78, -0.3], [0.68, 0.76, -0.46]]]];
  for (const [n, p, pts] of smoke) rig.chain(n, p, pts, { stiff: 0.09, gravity: 0.4, drag: 3, collide: false });
  // Zusatzknochen: lose Harnischteile, Splitterkranz, Ring, Schwingen
  const X: number[] = [], bits: V3[] = [[0.42, 1.62, 0.14], [-0.5, 1.5, 0.2], [0.2, 1.78, -0.32], [-0.3, 1.74, -0.26], [0.58, 1.22, 0.2], [-0.6, 1.2, -0.12], [0.1, 1.12, 0.44], [0.5, 1.42, -0.34]];
  const xPl = rig.bone('x_brust', 'chest', [0.13, ch + 0.0, 0.12]), xSh = rig.bone('x_schild', 'shL', [0.38, sh + 0.05, 0]), xCr = rig.bone('x_risse', 'chest', [0, ch + 0.06, 0]), xRg = rig.bone('x_ring', 'chest', [0, sh + 0.3, -0.34]); bits.forEach((p, i) => X.push(rig.bone('x_split' + i, 'chest', p)));
  const wing: number[] = []; for (const [S, m] of [['L', 1], ['R', -1]] as const) for (let i = 0; i < 5; i++) wing.push(rig.bone(`x_wing${i}${S}`, 'chest', [m * 0.14, sh - 0.02 - i * 0.05, -0.2]));
  const s = new Sculpt(rig, detail), mail = metal('#5c5a68', '#3f3d4c', { rough: 0.8, noise: 0.4 }), lth = leather('#5a463a', '#3a2d28');

  // ---- Leib aus Schatten, darüber die Reste der Rüstung
  torso(s, SHADOW, { chest: 1.0, waist: 1.35, depth: 1.36 }); s.both(() => leg(s, mail, { r: 1.36, muscle: 1.1 })); arm(s, SHADOW, { r: 1.42, muscle: 1.15 }); s.right(() => arm(s, mail, { r: 1.45, muscle: 1.15 }));
  s.both(() => { boot(s, STEEL, { sole: leather('#2c2420'), size: 1.55, shaft: 0.4, toe: 0.12 }); greave(s, STEEL, { trim: TRIM, k: 1.52, thigh: true, spike: 1 }); });
  const Y = (t: number) => hip + (sh - hip) * t, form = (sg: number, a0: number, a1: number, t0 = 1, t1 = 0.36): Fn => (u, v) => { const a = lerp(a0, a1, u), t = lerp(t0 - 0.13 * Math.exp(-((a / 0.5) ** 2)), t1 - 0.06 * Math.exp(-((a / 0.45) ** 2)), v), k = lerp(0.2, 0.285, Math.min(1, Math.max(0, (t - 0.25) / 0.45))) * (t > 0.8 ? 1 - (t - 0.8) * 0.7 : 1), bu = Math.exp(-(((t - 0.68) / 0.27) ** 2)); return [Math.sin(a) * k, Y(t), sg * (Math.cos(a) ** 0.8 * (0.15 + 0.07 * bu) * (t > 0.85 ? 1 - (t - 0.85) * 1.5 : 1) + (sg > 0 ? 0.026 * Math.exp(-((a / 0.16) ** 2)) * (0.4 + v) : 0))]; };
  const from: V3 = [0, Y(0.6), 0], sk = ['chest', 'spine'];
  const front = relic(s, form(1, -1.45, 0.42), STEEL, { skin: sk, from, nu: 8, nv: 6, edge: EDGE, trim: TRIM, sides: ['v0', 'v1'], thick: 0.02, cut: { u1: jag(3, 0.3, 6) }, inner: true });
  relic(s, form(1, 0.6, 1.5, 0.74, 0.34), STEEL, { skin: 'x_brust', from, nu: 4, nv: 4, edge: EDGE, trim: TRIM, sides: ['v1'], thick: 0.02, cut: { u0: jag(8, 0.3, 4), v0: jag(6, 0.3, 4) }, inner: true });
  const back = relic(s, form(-1, -1.45, 1.45), STEEL, { skin: sk, from, nu: 8, nv: 4, edge: EDGE, trim: TRIM, sides: ['v0', 'v1'], thick: 0.016 });
  // Risse: feine Adern immer sichtbar, breite wachsen ab Phase 2 aus dem Inneren hervor
  const web: [number, number][][] = [[[0.98, 0.42], [0.8, 0.46], [0.66, 0.4], [0.52, 0.5], [0.36, 0.46]], [[0.66, 0.4], [0.62, 0.24], [0.48, 0.14]], [[0.52, 0.5], [0.5, 0.68], [0.38, 0.8], [0.34, 0.95]]];
  for (const w of web) s.crack(front, w, 0.013, FIRE, { skin: sk, from, lift: 0.028 }); for (const w of [...web, [[0.36, 0.46], [0.22, 0.36], [0.1, 0.4]] as [number, number][]]) s.crack(front, w.map(([u, v]) => [u - 0.01, v + 0.012]), 0.034, FIRE, { skin: 'x_risse', from, lift: 0.036 });
  for (const w of [[[0.5, 0.05], [0.46, 0.3], [0.56, 0.5], [0.48, 0.75], [0.52, 0.96]], [[0.56, 0.5], [0.72, 0.42], [0.84, 0.5]], [[0.46, 0.3], [0.3, 0.22]]] as [number, number][][]) s.crack(back, w, 0.024, FIRE, { skin: 'x_risse', from, lift: 0.028 });
  // Leere hinter der linken Brust: glühender Kern und Rippen aus Schatten
  const hole = form(1, 0.1, 1.2, 0.98, 0.4); s.crack((u, v) => { const q = hole(u, v); return [q[0] * 0.86, q[1], q[2] * 0.8]; }, [[0.3, 0.1], [0.42, 0.3], [0.34, 0.5], [0.5, 0.66], [0.42, 0.9]], 0.05, FIRE, { skin: sk, from, lift: 0.012 });
  for (let i = 0; i < 4; i++) s.tube([0.02, 0.35, 0.7, 1.1].map((a) => { const t = 0.86 - i * 0.12 - a * 0.05, q = form(1, a, a, t, t)(0, 0); return [q[0] * 0.95, q[1], q[2] * 0.92] as V3; }), (t) => 0.017 * (1 - t * 0.3), bone('#9a8fa8', '#5a4f70'), { skin: sk, seg: 5, steps: 5, noOcc: true });
  for (let i = 0; i < 3; i++) relic(s, (u, v) => { const a = lerp(-1.55, 1.55, u), t = 0.42 - i * 0.13 - v * 0.17, r = 1 + v * 0.05 + (2 - i) * 0.012; return [Math.sin(a) * 0.208 * r * (1 + i * 0.05), Y(t) - 0.02 * Math.cos(a), Math.cos(a) * 0.152 * r * (1 + i * 0.03)]; }, i === 1 ? DARK : STEEL, { skin: ['spine', 'hips'], from: [0, Y(0.3), 0], nu: 8, nv: 2, edge: EDGE, trim: TRIM, trimW: 0.16, sides: ['v1'], thick: 0.012, cut: i === 1 ? { u1: jag(4, 0.34, 2) } : i === 2 ? { v1: jag(12, 0.35, 8) } : {} });
  tassets(s, STEEL, { trim: TRIM, len: 0.33, k: 1.5 }); belt(s, lth, { r: [0.225, 0.175], h: 0.036 });
  s.at([-0.02, hip + 0.05, 0.2], [0, 0, 0], 1, () => { s.loft([{ p: [0, 0, 0], r: 0.075, n: 2 }, { p: [0, 0, 0.022], r: 0.075 }, { p: [0, 0, 0.034], r: 0.055 }], TRIM, { skin: 'hips', seg: 10, caps: true, crease: 20 }); s.gem([0, 0, 0.034], 0.03, 0.016, FIRE, { skin: 'hips', rot: [PI / 2, 0, 0] }); }); // Torsiegel
  strap(s, lth, [-0.24, sh - 0.02, 0.17], [0.16, hip + 0.14, 0.17], { w: 0.026, bulge: 0.085 });
  // Torschlüssel am Ring
  s.at([-0.25, hip - 0.02, 0.09], [0.1, -0.9, 0.12], 1, () => { const p = { skin: 'legR', seg: 5, noOcc: true }; s.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k): V3 => [Math.sin(k * PI / 4) * 0.045, Math.cos(k * PI / 4) * 0.045, 0.02]), 0.01, TRIM, { ...p, steps: 8, caps: false }); s.tube([[0, -0.04, 0.02], [0, -0.26, 0.02]], 0.013, TRIM, p); for (const y of [-0.2, -0.245]) s.tube([[0, y, 0.02], [0.05, y, 0.02]], 0.012, TRIM, p); });
  const tb = sash(s, 'tab', CLOTH, { pts: tab, w0: 0.13, w1: 0.15, nu: 7, nv: 9, wear: 0.34, edge: cloth('#b8ac8c', '#7c7058') }); const tsk = chainSkin(rig, ['tab']); s.gem(tb(0.5, 0.36), 0.05, 0.012, TRIM, { skin: 'tab1', rot: [PI / 2, 0, 0], seg: 8, noOcc: true, waist: 0.5 }); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55, q = tb(0.5, 0.36); s.horn([[q[0] + Math.sin(a) * 0.055, q[1] + Math.cos(a) * 0.055, q[2]], [q[0] + Math.sin(a) * 0.12, q[1] + Math.cos(a) * 0.12, q[2]]], 0.014, TRIM, { skin: tsk, seg: 4, steps: 2, flat: 0.5, noOcc: true }); }

  // ---- Arme: rechts Eisen, links greift der Schatten nach dem Schwert
  s.right(() => { vambrace(s, STEEL, { trim: TRIM, k: 1.55 }); fist(s, lth, { size: 1.45 }); gauntlet(s, STEEL, { trim: TRIM, k: 1.48 }); });
  fist(s, SHADOW, { size: 1.42, claw: HORN, clawLen: 0.055 }); const L = rig.body.armL;
  foreFrame(s, () => { const f: Fn = (u, v) => { const a = lerp(-2.6, 2.6, u), r = lerp(0.098, 0.07, v); return [Math.cos(a) * r, -L * lerp(-0.04, 0.6, v), Math.sin(a) * r]; }; relic(s, f, STEEL, { skin: 'foreL', from: [0, -L * 0.4, 0], nu: 7, nv: 3, edge: EDGE, trim: TRIM, sides: ['v0'], cut: { v1: jag(21, 0.55, 6) } }); const vein: Fn = (u, v) => { const a = lerp(-1.5, 1.5, u), r = lerp(0.07, 0.05, v); return [Math.cos(a) * r, -L * lerp(0.2, 1.05, v), Math.sin(a) * r]; }; s.crack(vein, [[0.5, 0.2], [0.4, 0.45], [0.55, 0.65], [0.46, 0.98]], 0.012, FIRE, { skin: 'foreL', from: [0, -L * 0.6, 0], lift: 0.006 }); s.crack(vein, [[0.8, 0.3], [0.72, 0.6], [0.84, 0.9]], 0.01, FIRE, { skin: 'foreL', from: [0, -L * 0.6, 0], lift: 0.006 }); });
  // rechte Schulter: drei Lagen, die oberste ausgebrochen, darunter Dorne
  s.right(() => armFrame(s, () => {
    for (let i = 3; i >= 1; i--) relic(s, (u, v) => { const a = lerp(-1.8, 1.8, u), q = (0.178 - i * 0.012) * (1 + 0.16 * v + 0.05 * Math.cos(a)); return [Math.cos(a) * q, -0.05 - i * 0.075 - v * 0.115 - Math.cos(a) * 0.015, Math.sin(a) * q * 1.08]; }, i === 2 ? DARK : STEEL, { skin: 'armL', from: [0, -0.1 - i * 0.07, 0], nu: 8, nv: 2, edge: EDGE, trim: TRIM, trimW: 0.2, sides: ['v1'], thick: 0.015, cut: i === 2 ? { u0: jag(31, 0.3, 2) } : {} });
    const cap: Fn = (u, v) => { const a = lerp(-2.05, 2.05, u), e = lerp(1.36, -0.42 - 0.16 * Math.cos(a), v), c = Math.cos(e), o = 1 + 0.3 * v * v * (0.4 + 0.6 * Math.cos(a)); return [Math.cos(a) * c * 0.2 * o - 0.02, Math.sin(e) * 0.17 + 0.02, Math.sin(a) * c * 0.215 * o]; };
    const g = relic(s, cap, STEEL, { skin: ['armL', 'shL'], from: [0, -0.05, 0], nu: 9, nv: 5, edge: EDGE, trim: TRIM, trimW: 0.13, sides: ['v1'], thick: 0.024, cut: { u1: jag(17, 0.16, 5), v0: (u) => 0.05 + 0.2 * hash(Math.round(u * 8)) }, ridge: (u) => 0.022 * Math.exp(-(((u - 0.5) / 0.08) ** 2)), inner: true });
    s.crack(g, [[0.98, 0.5], [0.8, 0.42], [0.7, 0.55], [0.58, 0.46]], 0.012, FIRE, { skin: ['armL', 'shL'], from: [0, -0.05, 0], lift: 0.03 }); s.crack(g, [[0.7, 0.55], [0.66, 0.76], [0.6, 0.9]], 0.01, FIRE, { skin: ['armL', 'shL'], from: [0, -0.05, 0], lift: 0.034 });
    for (const [a, l] of [[0.75, 0.8], [0, 1.15], [-0.75, 0.62]] as const) s.horn([[Math.cos(a) * 0.15, 0.09, Math.sin(a) * 0.15], [Math.cos(a) * 0.22, 0.17, Math.sin(a) * 0.24], [Math.cos(a) * 0.24, 0.17 + 0.17 * l, Math.sin(a) * 0.28]], 0.036, HORN, { skin: ['armL', 'shL'], seg: 6, steps: 5, ribs: 0.05 });
  }));
  // linke Schulter: der zerborstene Torschild, mit Ketten festgezurrt
  armFrame(s, () => relic(s, shell([0, -0.02, 0], [0.17, 0.15, 0.18], PI / 2 - 1.9, PI / 2 + 1.9, -0.5, 1.2), DARK, { skin: ['armL', 'shL'], from: [0, -0.05, 0], nu: 7, nv: 3, edge: EDGE, trim: TRIM, sides: ['v0'] }));
  s.at([0.4, sh + 0.04, 0.0], [-0.72, 1.26, 0.1], 1, () => {
    const W = 0.31, fn: Fn = (u, v) => { const x = u * 2 - 1, y = 1 - v * 2, w = y > 0 ? 1 - 0.08 * y * y : Math.max(0, 1 - Math.abs(y) ** 2.1) ** 0.7; return [x * w * W, y > 0 ? y * 0.34 + 0.035 * (1 - x * x) * y : y * 0.42, 0.13 - 0.12 * x * x - 0.05 * y * y]; }, fr: V3 = [0, 0, -0.3];
    const face = relic(s, fn, { ...metal('#6f78a8', '#4c5180'), metal: 0.45 }, { skin: 'x_schild', from: fr, nu: 9, nv: 8, edge: EDGE, trim: TRIM, trimW: 0.1, sides: ['v0', 'u0', 'u1'], thick: 0.03, inner: true, cut: { v1: (u) => 0.1 + 0.42 * Math.max(0, u - 0.25) + 0.16 * hash(Math.round(u * 10) * 1.9) } });
    s.at([0, 0.03, 0.165], [-0.06, 0, 0], 1, () => { s.gem([0, 0, 0], 0.075, 0.03, FIRE, { skin: 'x_schild', rot: [PI / 2, 0, 0], seg: 9, waist: 0.4 }); s.tube([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k): V3 => [Math.sin(k * PI / 5) * 0.09, Math.cos(k * PI / 5) * 0.09, 0]), 0.014, TRIM, { skin: 'x_schild', seg: 5, steps: 10, caps: false }); for (let i = 0; i < 10; i++) { if (i === 3 || i === 4) continue; const a = i * PI / 5, l = i % 2 ? 0.07 : 0.13; s.horn([[Math.sin(a) * 0.1, Math.cos(a) * 0.1, -0.004], [Math.sin(a) * (0.1 + l), Math.cos(a) * (0.1 + l), -0.03]], 0.024, TRIM, { skin: 'x_schild', seg: 4, steps: 2, flat: 0.5 }); } });
    s.crack(face, [[0.96, 0.86], [0.82, 0.66], [0.86, 0.5], [0.72, 0.36], [0.78, 0.14]], 0.016, FIRE, { skin: 'x_schild', from: fr, lift: 0.036 }); s.crack(face, [[0.82, 0.66], [0.62, 0.74], [0.42, 0.7], [0.3, 0.84]], 0.013, FIRE, { skin: 'x_schild', from: fr, lift: 0.036 });
    chainLinks(s, (t) => [lerp(-0.3, 0.3, t), -0.13 + 0.06 * Math.sin(t * PI), 0.06 + 0.12 * Math.sin(t * PI)], 9, 0.026, DARK, 'x_schild');
  });

  // ---- Helm, Kragen, Umhang, Schwaden, Schwert
  brokenHelm(s); const nk = rig.at('neck'); relic(s, (u, v) => { const a = u * 2 * PI + PI, r = lerp(0.105, 0.21, v ** 0.7); return [Math.sin(a) * r * 1.12, nk[1] + 0.075 - v * 0.13 - 0.02 * v * Math.cos(a), nk[2] + Math.cos(a) * r * 0.92]; }, STEEL, { skin: ['chest', 'neck'], from: nk, nu: 14, nv: 2, edge: EDGE, trim: TRIM, trimW: 0.22, sides: ['v0'], cut: { v1: jag(14, 0.3, 14) } });
  tatters(s, cn, CLOTH, { ...capeS, strips: [[0, 0.2, 0.78], [0.2, 0.42, 1], [0.42, 0.6, 0.84], [0.6, 0.8, 0.97], [0.8, 1, 0.66]], gap: 0.075, wear: 0.26, folds: 1.2, wrap: 0.16 });
  tatters(s, cn, cloth('#767ab0', '#453f78', { raw: true }), { ...capeS, w0: 0.31, w1: 0.62, strips: [[0, 0.34, 0.36], [0.34, 0.7, 0.46], [0.7, 1, 0.3]], gap: 0.05, wear: 0.4, lift: 0.045, wrap: 0.18, nv: 14 });
  smoke.forEach(([n, , pts], i) => { wisp(s, n, pts, i === 2 ? 0.05 : 0.085, VEIL, EMBER, { seed: i * 2 }); if (i < 2) wisp(s, n, pts.map(([x, y, z], k): V3 => [x * (1 + k * 0.09), y - 0.05 - k * 0.055, z + k * 0.03]), 0.045, VEIL, EMBER, { seed: i + 4, nv: 9 }); });
  let tip = 0; s.weapon('R', (k) => { tip = ruinBlade(s, k); });

  // ---- ab Phase 2: schwebende Splitter
  bits.forEach((p, i) => { const n = 'x_split' + i, r = 0.07 + 0.045 * hash(i + 2); s.at(p, [hash(i) * 2, hash(i + 5) * 6, hash(i + 9) * 2], 1, () => { const f: Fn = (u, v) => { const x = (u - 0.5) * 2, y = (v - 0.5) * 2; return [x * r * (1 - 0.45 * hash(i) * y), y * r * 1.35, 0.03 - 0.03 * x * x]; }; relic(s, f, i % 3 ? STEEL : DARK, { skin: n, from: [0, 0, -0.2], nu: 3, nv: 3, edge: EDGE, trim: TRIM, trimW: 0.16, sides: i % 2 ? ['v0'] : ['u0'], thick: 0.018, inner: true, cut: { v1: jag(i * 7, 0.45, 3), u1: jag(i * 5 + 1, 0.4, 3) } }); if (i % 2) s.crack(f, [[0.2, 0.2], [0.5, 0.45], [0.45, 0.8]], 0.011, FIRE, { skin: n, from: [0, 0, -0.2], lift: 0.021 }); }); });
  // ---- Phase 3: Finsternisring und Schattenschwingen
  const rc = rig.at('x_ring'); eclipseRing(s, rc, 0.4, { skin: 'x_ring', body: metal('#3a3450', '#2a243c'), rays: [glow('#ffb84a', 0.9), FIRE], arcs: [[0.2, 2.5], [2.75, 4.6], [4.8, 6.1]], w: 0.045, ray: 0.2, n: 26, seam: FIRE });
  wing.forEach((_, j) => { const i = j % 5, m = j < 5 ? 1 : -1, n = `x_wing${i}${m > 0 ? 'L' : 'R'}`, o = rig.at(n), a = 0.95 - i * 0.42, l = [1.0, 1.16, 1.05, 0.85, 0.62][i]!; s.cloth((u, v) => { const w = (0.035 + 0.13 * Math.sin(Math.min(1, v * 1.25) * PI * 0.72)) * (1 - v ** 3), d = v * l, b = a - v * v * 0.55; return [o[0] + m * (Math.cos(b) * d - Math.sin(b) * (u - 0.5) * 2 * w), o[1] + Math.sin(a) * d - v * v * l * 0.3 + Math.cos(b) * (u - 0.5) * 2 * w, o[2] - d * 0.32 - 0.05 * Math.sin(u * PI) - i * 0.02]; }, { ...SHADOW, c: '#54478a', c2: '#2c2350' }, { skin: n, nu: 4, nv: 8, side: m > 0 ? -1 : 1, wear: 0.12, edge: EMBER, edgeW: 0.1, thick: 0.01, shade: (u, v) => 0.75 + 0.5 * Math.abs(Math.sin(v * 9 + u)) }); });

  const chest = rig.id('chest'), extra = (c: ExtraCtx) => {
    const p = phases(c), S = c.S, t = c.t, hot = c.clip === 'channel' || c.clip === 'castGround' || c.clip === 'roar' || c.clip === 'shout' ? 1 : 0, sw = Math.sin(t * 1.3);
    pose(S, xPl, 0.045 * p.a + 0.02 * p.b, 0.012 * p.a * (1 + sw), 0.06 * p.a + 0.03 * p.b, -0.06 * p.a, 0.32 * p.a, 0.1 * p.a * sw); pose(S, xSh, 0.045 * p.a, (0.05 + 0.015 * sw) * p.a, 0, 0, 0, -0.12 * p.a); S.s[xCr] = lerp(0.72, 1.0, p.a);
    for (let i = 0; i < X.length; i++) { const b = X[i]!; if (p.a < 0.02) { tuck(S, b, chest); continue; } const w = 0.12 + 0.06 * p.b + hot * 0.08; pose(S, b, Math.sin(t * 0.8 + i * 1.9) * w * 0.5 + bits[i]![0] * (0.12 + 0.25 * p.b) - bits[i]![0] * (1 - p.a), Math.sin(t * 1.15 + i * 2.4) * w * 0.6 + 0.05 - (1 - p.a) * 0.3, Math.cos(t * 0.7 + i) * w * 0.5, t * (0.3 + hash(i) * 0.4), t * 0.35 + i, Math.sin(t + i) * 0.5, p.a); }
    if (p.b < 0.02) { tuck(S, xRg, chest); for (const b of wing) tuck(S, b, chest); return; }
    pose(S, xRg, 0, 0.02 * sw, 0, -0.42, 0, 0, p.b * (1 + 0.03 * Math.sin(t * 3))); pose(S, xRg, 0, 0, 0, 0, 0, t * 0.22, S.s[xRg]!);
    for (let j = 0; j < 10; j++) { const i = j % 5, m = j < 5 ? 1 : -1, fl = Math.sin(t * 2.1 - i * 0.5) * (0.1 + 0.12 * c.speed) + hot * 0.2; pose(S, wing[j]!, 0, 0, 0, 0, m * (0.55 * (1 - p.b) - fl * 0.5), m * (fl - 0.7 * (1 - p.b)), p.b); }
  };
  return { key: 'fallen_guardian', geometry: s.finish(), rig, style: 'great', height: 2.05, bound: 2.6, tip: [0, 0, tip], extra, dissolve: '#a94dff', wind: 1.3, gait: { swing: 0.1, swingR: 0.08, sway: 1.15, bob: 1.5, stride: 0.95, lean: 1.2 }, opts: { grip2: -0.26, wide: 0.07, toeOut: 0.24 },
    stance: { hip: [0, -0.08, 0], hipR: [0.05, -0.22, 0], spine: [0.12, 0.05, 0], chest: [0.12, 0.06, 0], head: [-0.16, 0.1, 0], R: [0.12, -0.62, 0.46], dR: [-0.7, 0.36, -0.55] } };
}
