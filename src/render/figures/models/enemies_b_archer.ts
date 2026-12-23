/** Ruinenschütze: Skelett einer Mauerwache von Valtheris. Schulter aus Dachschiefer, zerbrochener Kammhelm über bleichem Schädel, mannshoher Rippenbogen mit beweglicher Sehne. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, bone, boot, cloth, foreFrame, glow, leather, metal, stone } from '../parts/body';
import { belt, cape, capeChains, sash, strap } from '../parts/gear';
import { PI, boneRod, bump, hand, leaf, lerp, skull } from './enemies_b_bits';

const TIP = 0.93, STRING = -0.19;
/** Mittellinie des Bogens im Waffenrahmen: +Y Wurfarm, +X vom Schützen weg. */
const limb = (t: number, sg: number): V3 => { const y = t * TIP; return [0.035 - 0.3 * t * t + 0.22 * Math.max(0, t - 0.7) ** 1.1, sg * y, 0.02 * Math.sin(t * 5 + sg)]; };

export function ruinArcher(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.2, hipW: 0.095, head: 0.23, armU: 0.3, armL: 0.29, legU: 0.46, legL: 0.45, neckH: 0.24 })), hip = rig.body.hipH, sh = rig.at('armL')[1];
  const front: V3[] = [[0.02, hip + 0.02, 0.11], [0.02, hip - 0.18, 0.15], [0.02, hip - 0.36, 0.15], [0.02, hip - 0.5, 0.15]];
  rig.chain('tabF', 'hips', front, { stiff: 0.07, gravity: 6, drag: 4, pad: 0.05, radial: [0, 0, 1] });
  const cs = { y0: sh + 0.05, y1: 0.42, w0: 0.2, w1: 0.34, z0: -0.13, z1: -0.34, cols: 3, segs: 3 }, cn = capeChains(rig, cs);
  const w = rig.at('wpnL'); rig.bone('x_string', 'wpnL', [w[0], w[1] - STRING, w[2]]); rig.bone('x_arrow', 'wpnL', w);
  const raw = { raw: true, noise: 0.3 }, s = new Sculpt(rig, detail), b = bone('#f6ebca', '#d6c69e', raw), bd = bone('#bfae88', '#988866', raw), slate = stone('#969aa8', '#686c7e', { ...raw, stipple: false }), trim = metal('#dcb862', '#a88440', { raw: true, metal: 0.5 }), lth = leather('#7a5840', '#57402f', raw), rag = cloth('#b09262', '#75604a', raw), ochre = cloth('#c4a066', '#8a6c44', raw), soul = glow('#b483ff', 0.75), core = glow('#7f5cc4', 0.34), rib = bone('#fbf2d8', '#e8dab4', { raw: true, noise: 0.2 }), torsoS: Skin = ['hips', 'spine', 'chest'];
  torsoBones(s, rib, bd, soul, core, torsoS);
  s.both((sd) => {
    boneRod(s, [0.03, sh - 0.005, 0.065], [0.19, sh + 0.012, -0.01], 0.014, b, ['chest', 'shL'], 5);
    armFrame(s, () => { boneRod(s, [0, 0.02, 0], [0, -rig.body.armU + 0.01, 0], 0.04, b, 'armL', 6); });
    foreFrame(s, () => { const L = rig.body.armL; boneRod(s, [0.012, -0.01, 0.012], [0.004, -L + 0.012, 0.018], 0.027, b, 'foreL'); boneRod(s, [-0.01, 0.02, -0.016], [0, -L + 0.02, -0.016], 0.024, bd, 'foreL'); });
    hand(s, b, { k: 1.4 });
    const l = rig.at('legL'), k = rig.at('shinL'), f = rig.at('footL');
    boneRod(s, [l[0] + 0.004, l[1] + 0.015, 0], [k[0], k[1] + 0.02, 0.004], 0.044, b, 'legL', 6);
    s.ball([k[0], k[1] + 0.005, 0.042], [0.03, 0.034, 0.018], bd, { skin: ['legL', 'shinL'], seg: 6, rows: 3 }); boneRod(s, [k[0] - 0.006, k[1] - 0.02, 0.006], [f[0], f[1] + 0.01, 0], 0.04, b, 'shinL', 6);
    if (sd > 0) boot(s, lth, { shaft: 0.36, cuff: ochre, size: 1.05 }); else bareFoot(s, b);
  });
  armour(s, { slate, trim, lth, rust: bd }, sh);
  const hd = rig.at('head'), g = 1.26; s.at([0, hd[1] * (1 - g) + 0.02, hd[2] * (1 - g)], [0, 0, 0], g, () => { helmet(s, { slate, trim, plume: cloth('#7c5fa0', '#4c3a70', raw) }); skull(s, b, { eyes: soul, jaw: 0.05, k: 1.2 }); }); // übergroß: heller Schädel unter fahlviolettem Kamm
  belt(s, lth, { y: hip + 0.03, r: [0.135, 0.108], buckle: trim, h: 0.024 }); sash(s, 'tabF', ochre, { pts: front, w0: 0.09, w1: 0.12, wear: 0.4, nu: 4, nv: 4 });
  cape(s, cn, rag, { ...cs, wear: 0.5, folds: 1.3, nu: 10, nv: 5, wrap: 0.14 });
  quiver(s, { lth, trim, wood: bd, edge: bd, fletch: cloth('#fbf3de', '#d8cdb4', raw) }); strap(s, lth, [-0.15, sh + 0.02, 0.07], [0.12, 1.04, 0.1], { w: 0.016, bulge: 0.095 });
  longbow(s, { wood: bone('#f4e6c0', '#d2bd8c', raw), horn: trim, lth, str: cloth('#cfc6b0'), trim, soul });
  const iS = rig.id('x_string'), iA = rig.id('x_arrow'), iR = rig.id('wpnR'), iL = rig.id('wpnL'), p = new THREE.Vector3(), d = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  return {
    key: 'ruin_archer', geometry: s.finish(), rig, style: 'bow', height: 1.88, size: 0.94, bound: 1.8, dissolve: '#b06bff', gait: { swing: 0.35, swingR: 0.8, bob: 0.9, sway: 0.7 }, stance: { hip: [0, -0.07, 0], spine: [0.2, 0.1, 0.03], chest: [0.16, 0.16, 0.04], head: [-0.24, -0.05, -0.08], L: [0.5, -0.46, 0.46], dL: [0.42, 0.86, 0.05] }, opts: { wide: 0.03 },
    // Tritt statt Stich: Knie hoch, Sohle nach vorn, Bogenarm hält das Gleichgewicht
    clips: { thrust: { k: [
      { u: 0.7, hip: [0.02, -0.1, -0.08], hipR: [-0.1, -0.3, 0], spine: [0.22, 0, 0], chest: [0.14, 0.1, 0], head: [-0.1, 0.2, 0], fR: [0, 0.42, 0.08, 0.3], fL: [0, 0, 0.02], R: [-0.5, -0.5, -0.3] },
      { u: 1.12, hip: [0.02, -0.05, 0.14], hipR: [-0.34, -0.1, 0.05], spine: [-0.04, 0, 0], chest: [0.02, 0.1, 0], head: [0.2, 0, 0], fR: [0.04, 0.6, 0.78, -0.9], fL: [0.02, 0, -0.04, 0.2], R: [-0.62, -0.4, -0.35], L: [0.6, -0.2, 0.3] },
      { u: 1.6, hip: [0.02, -0.06, 0.14], hipR: [-0.3, -0.1, 0.05], spine: [0, 0, 0], chest: [0.04, 0.1, 0], head: [0.16, 0, 0], fR: [0.04, 0.54, 0.7, -0.8], fL: [0.02, 0, -0.04, 0.2], R: [-0.62, -0.42, -0.3], L: [0.6, -0.25, 0.3] },
      { u: 2.2, hip: [0, -0.12, 0.1], fR: [-0.03, 0, 0.3], fL: [0.03, 0, -0.16, 0.3] } ], o: { fullBody: true } } },
    // Sehne folgt der Zughand, der Pfeil liegt nur beim Spannen auf
    extra: (c) => {
      const S = c.S, shot = c.clip === 'bow' || c.clip === 'attack1' || c.clip === 'attack2' || c.clip === 'attack3' || c.clip === 'heavy' || c.clip === 'cast', k = !shot ? 0 : c.u < 0.22 ? 0 : c.u < 0.34 ? (c.u - 0.22) / 0.12 : c.u < 1.02 ? 1 : 0;
      p.copy(S.p[iR]!); S.p[iS]!.lerp(p, k); if (k < 0.5) { S.s[iA] = 0.001; return; }
      d.copy(S.p[iL]!).sub(S.p[iS]!).normalize(); S.p[iA]!.copy(S.p[iS]!); S.q[iA]!.setFromUnitVectors(Z, d); S.s[iA] = 1;
    },
  };
}
/** Brustkorb aus vier kräftigen Rippenpaaren, dahinter der violett glimmende Schwur. */
function torsoBones(s: Sculpt, b: Paint, bd: Paint, soul: Paint, core: Paint, sk: Skin) {
  const hip = s.rig.body.hipH, sh = s.rig.at('armL')[1], rings: { p: V3; r: [number, number] }[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, y = lerp(hip - 0.04, sh + 0.13, t); rings.push({ p: [0, y, -0.052 - 0.028 * Math.sin(t * PI * 1.5 + 0.4) + 0.05 * bump(t, 1, 0.15)], r: i % 2 ? [0.034, 0.03] : [0.021, 0.022] }); }
  s.loft(rings, bd, { skin: ['hips', 'spine', 'chest', 'neck'], seg: 6, crease: 30 }); // Wirbelsäule
  s.both(() => {
    for (let i = 0; i < 4; i++) { const y = sh - 0.03 - i * 0.088, w = [0.115, 0.15, 0.156, 0.128][i]!, z = [0.082, 0.108, 0.108, 0.05][i]!, end = i < 3 ? 0.022 : 0.1; // Rippen fallen nach vorn ab, die unterste endet frei
      s.tube([[0.015, y + 0.012, -0.07], [w * 0.7, y + 0.016, -0.085], [w, y - 0.014, -0.02], [w * 0.92, y - 0.042, z * 0.62], [end + 0.03, y - 0.055, z], [end, y - 0.048, z + 0.012]], (t) => 0.0265 * (1 - 0.3 * t), b, { skin: ['spine', 'chest'], seg: 5, steps: 5, flat: 0.62, caps: i === 3 }); }
    // Darmbeinschaufel
    s.plate((u, v) => { const a = lerp(-2.5, 1.15, u), r = lerp(0.15, 0.09, v); return [0.012 + Math.max(0, Math.cos(a * 0.55 - 0.25)) * r * 0.92, hip + 0.085 - v * 0.115 - 0.05 * Math.max(0, a - 0.3), Math.sin(a + 0.9) * r * 0.62 - 0.012]; }, b, { skin: 'hips', nu: 5, nv: 1, trim: 0.16, trimPaint: b, from: [0, hip, 0], thick: 0.012 });
  });
  s.loft([{ p: [0, sh - 0.005, 0.066], r: [0.036, 0.012] }, { p: [0, sh - 0.05, 0.085], r: [0.026, 0.011] }, { p: [0, sh - 0.15, 0.108], r: [0.022, 0.01] }, { p: [0, sh - 0.25, 0.115], r: [0.017, 0.008] }, { p: [0, sh - 0.285, 0.112], r: [0.006, 0.004] }], b, { skin: 'chest', seg: 6, flat: true, caps: true });
  // Schwur, der ihn hält: matter violetter Kern füllt die Lücken, darin der helle Kristall
  s.loft([[-0.02, 0.05, 0.03], [-0.1, 0.1, 0.055], [-0.22, 0.115, 0.06], [-0.33, 0.07, 0.03], [-0.38, 0.015, 0.012]].map(([y, x, z]) => ({ p: [0, sh + y!, 0] as V3, r: [x!, z!] as [number, number] })), core, { skin: ['spine', 'chest'], seg: 7, flat: true, noOcc: true, line: false });
  s.gem([-0.052, sh - 0.15, 0.066], 0.03, 0.06, soul, { skin: 'chest', noOcc: true });
}
function bareFoot(s: Sculpt, p: Paint) { const f = s.rig.at('footL'); s.tube([[f[0], f[1] + 0.01, 0.004], [f[0], 0.055, -0.022], [f[0], 0.022, -0.05]], (t) => 0.024 + 0.006 * t, p, { skin: 'footL', seg: 5, steps: 3 }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.017; s.tube([[f[0] + x * 0.4, f[1] - 0.012, 0.012], [f[0] + x * 0.9, 0.034, 0.08], [f[0] + x * 1.35, 0.018, 0.155], [f[0] + x * 1.5, 0.012, 0.2 - Math.abs(i - 1) * 0.012]], (t) => 0.0125 - 0.004 * t, p, { skin: (_x, _y, z) => (z > 0.12 ? ['toeL', 1] : ['footL', 1]), seg: 4, steps: 2 }); } }
function armour(s: Sculpt, m: Record<'slate' | 'trim' | 'lth' | 'rust', Paint>, sh: number) {
  // Halber Harnisch: nur die linke Brustseite steht noch, der Rand ist ausgebrochen
  s.plate((u, v) => { const a = lerp(-0.12 + 0.16 * Math.sin(v * 7), 1.62, u), y = sh - 0.035 - v * (0.27 - 0.07 * bump(a, 0.75, 0.5)) - 0.05 * bump(a, 0.0, 0.5) * (1 - v), t = (sh - y) / 0.3, rx = lerp(0.172, 0.158, t); return [Math.sin(a) * rx, y, Math.cos(a) * (0.128 + 0.03 * bump(t, 0.4, 0.35))]; }, m.slate, { skin: 'chest', trimPaint: m.trim, nu: 4, nv: 3, trim: 0.1, from: [0, sh - 0.15, 0], thick: 0.013, inner: true, ridge: (u) => 0.012 * bump(u, 0.45, 0.1) });
  // Schulter aus drei Lagen Dachschiefer, jede Schindel einzeln verrutscht; eine fehlt. Sie hängen an der Schulter, nicht am Arm: beim Spannen bleiben Pfeil und Zughand frei
  armFrame(s, () => s.at([0.0, 0.015, -0.012], [0, 0.2, 0.1], 0.8, () => { for (let row = 2; row >= 0; row--) for (let i = 0; i < 4; i++) { if ((row === 1 && i === 3) || (row === 2 && i === 0)) continue;
    const a0 = -1.75 + i * 0.88 + (row % 2) * 0.3, y0 = 0.135 - row * 0.1, r0 = 0.07 + row * 0.052, tl = 0.02 * Math.sin(i * 5.1 + row * 2.3);
    s.plate((u, v) => { const a = a0 + (u - 0.5) * 1.02, r = r0 + v * 0.085 + tl; return [Math.cos(a) * r - 0.02, y0 - v * (0.15 + tl) - 0.018 * (1 - (2 * u - 1) ** 2) * v, Math.sin(a) * r * 1.12]; }, m.slate, { skin: () => ['shL', 0.8, 'armL', 0.2], nu: 2, nv: 1, trim: 0.14, from: [0, -0.12, 0], thick: 0.02 + 0.005 * i, raise: 0.002, ...(row === 0 ? { trimPaint: m.trim } : {}) }); } }));
  foreFrame(s, () => s.plate((u, v) => { const a = lerp(-2.5, 2.5, u), r = lerp(0.066, 0.046, v); return [Math.cos(a) * r, -0.02 - v * 0.23 + 0.03 * Math.cos(a) * (1 - v), Math.sin(a) * r * 1.05]; }, m.slate, { skin: 'foreL', trimPaint: m.trim, nu: 5, nv: 2, trim: 0.11, from: [0, -0.14, 0], thick: 0.01, ridge: (u) => 0.01 * bump(u, 0.5, 0.08) }));
  // rechts nur Lederkappe und Schlaufe für die Zughand
  s.right(() => { armFrame(s, () => s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), e = lerp(1.2, -0.45, v); return [Math.cos(a) * Math.cos(e) * 0.092 - 0.01, Math.sin(e) * 0.085, Math.sin(a) * Math.cos(e) * 0.1]; }, m.lth, { skin: ['shL', 'armL'], trimPaint: m.rust, nu: 5, nv: 2, trim: 0.12, from: [0, -0.03, 0], thick: 0.012, inner: true })); foreFrame(s, () => { for (const y of [-0.16]) s.loft([{ p: [0, y - 0.028, 0], r: [0.03, 0.036] }, { p: [0, y, 0], r: [0.038, 0.045] }, { p: [0, y + 0.028, 0], r: [0.03, 0.036] }], m.lth, { skin: 'foreL', seg: 6, crease: 30 }); });
    const k = s.rig.at('shinL'); s.plate((u, v) => { const a = lerp(-1.7, 1.7, u), r = lerp(0.062, 0.045, v); return [k[0] + Math.sin(a) * r, k[1] + 0.05 - 0.05 * Math.abs(a) * (1 - v) - v * 0.36, Math.cos(a) * r * 1.25]; }, m.slate, { skin: 'shinL', trimPaint: m.trim, nu: 4, nv: 2, trim: 0.11, from: [k[0], k[1] - 0.2, 0], thick: 0.011, inner: true, ridge: (u) => 0.014 * bump(u, 0.5, 0.1) }); });
}
/** Wachhelm, links vorn zerbrochen: der bleiche Schädel liegt frei. Der Rosshaarkamm fällt als langer Schweif in den Nacken. */
function helmet(s: Sculpt, m: Record<'slate' | 'trim' | 'plume', Paint>) {
  const H = s.rig.body.head, h = s.rig.at('head'), c: V3 = [0, h[1] + 0.6 * H, h[2] - 0.01], sk = 'head', P = (a: number, y: number, k = 1): V3 => { const t = Math.max(0, y) / 0.62, f = Math.sqrt(Math.max(0, 1 - t * t)); return [Math.sin(a) * 0.5 * H * f * k, c[1] + y * H, c[2] + Math.cos(a) * 0.6 * H * f * k]; };
  s.plate((u, v) => { const a = lerp(1.75 + 0.25 * Math.sin(v * 9), 2 * PI - 0.95 + 0.25 * Math.sin(v * 8), u); return P(a, lerp(0.02 + 0.04 * Math.cos(a), 0.6, v ** 0.75)); }, m.slate, { skin: sk, trimPaint: m.trim, nu: 10, nv: 3, trim: 0.07, from: c, thick: 0.014, inner: true });
  s.plate((u, v) => { const a = lerp(1.9, 2 * PI - 1.55, u), q = P(a, 0.06, 1.02 + 0.32 * v * v); return [q[0], q[1] - v * 0.52 * H, q[2]]; }, m.slate, { skin: sk, trimPaint: m.trim, nu: 6, nv: 2, trim: 0.1, from: c, thick: 0.01, inner: true });
  s.plate((u, v) => { const a = -lerp(0.55, 1.6, u), q = P(a, 0.08, 1.02 - 0.08 * v); return [q[0], q[1] - v * (0.66 - 0.16 * u) * H, q[2] + 0.02 * v]; }, m.slate, { skin: sk, trimPaint: m.trim, nu: 3, nv: 2, trim: 0.12, from: c, thick: 0.01, inner: true });
  for (const side of [1, -1] as const) s.plate((u, v) => { const a = lerp(0.05, 1.9, u), r = lerp(0.58, 0.74, v) * H; return [side * 0.012, c[1] + Math.cos(a) * r, c[2] - Math.sin(a) * r * 0.98]; }, m.trim, { skin: sk, nu: 6, nv: 1, trim: 0.22, side, thick: 0.01 });
  for (let i = 0; i < 8; i++) { const a = lerp(0.12, 1.9, i / 7), l = (0.36 + 0.26 * Math.sin((i / 7) * PI) + (i === 3 ? -0.2 : 0)) * H, w = 0.03 * Math.sin(i * 3.1), o = (k: number, back: number, dn: number): V3 => [w * k, c[1] + Math.cos(a) * (0.66 * H + l * k) - dn * H, c[2] - Math.sin(a) * (0.66 * H + l * k) - back * H], far = i > 4 ? 1 : 0; s.horn(far ? [o(0, 0, 0), o(0.8, 0.12, 0.1), o(1, 0.36, 0.55 + 0.1 * i), o(1, 0.34, 0.8 + 0.16 * i)] : [o(0, 0, 0), o(0.6, 0.08, 0), o(1, 0.42, 0.06)], 0.042, m.plume, { skin: far ? ['head', 'neck'] : sk, seg: 4, steps: far ? 4 : 2, flat: 1.6 }); }
}
/** Köcher: nach oben geweitet, die Außenseite der Länge nach aufgerissen; fünf Pfeile stehen kreuz und quer. */
function quiver(s: Sculpt, m: Record<'lth' | 'trim' | 'wood' | 'fletch' | 'edge', Paint>) {
  const r = (v: number) => 0.05 + 0.014 * v + 0.05 * v ** 4, o = { skin: 'chest' } as const;
  s.at([-0.13, 1.24, -0.23], [-0.14, 0, 0.42], 1.12, () => {
    // u läuft um den Köcher, der Riss sitzt hinten (−Z) und klafft zum Mund hin
    s.cloth((u, v) => { const k = 1 - v, gap = 0.12 + 0.62 * k ** 2 + 0.08 * Math.sin(k * 21), a = PI + lerp(gap, 2 * PI - gap, u), q = r(k) * (1 + 0.22 * k * bump(Math.abs(u - 0.5), 0.5, 0.16)); return [Math.sin(a) * q, lerp(-0.28, 0.27 + 0.025 * Math.sin(a * 3), k), Math.cos(a) * q * 0.84]; }, m.lth, { ...o, nu: 8, nv: 5, from: [0, 0, 0], thick: 0.01, crease: 45, edge: m.edge, edgeW: 0.045, hatch: 0.2 });
    s.loft([{ p: [0, -0.31, 0], r: [0.03, 0.026] }, { p: [0, -0.285, 0], r: [0.058, 0.05] }, { p: [0, -0.2, 0], r: [0.06, 0.051] }, { p: [0, -0.19, 0], r: [0.048, 0.04] }], m.trim, { ...o, seg: 8, caps: 'start', crease: 30 });
    s.loft([{ p: [0, -0.27, 0], r: [0.034, 0.028] }, { p: [0, 0.2, 0], r: [0.045, 0.036] }], { c: '#0a0a10', noise: 0, ao: false }, { ...o, seg: 6, caps: 'end', noOcc: true });
    for (const [x, z, l, rx, rz] of [[0.04, 0.02, 0.2, 0.1, -0.2], [-0.045, 0.015, 0.16, 0.05, 0.26], [0, -0.03, 0.3, -0.12, -0.04], [0.03, -0.04, 0.13, -0.3, -0.14], [-0.03, -0.02, 0.24, -0.08, 0.12]] as const) s.at([x, 0.22, z], [rx, l * 9, rz], 1, () => { s.tube([[0, -0.18, 0], [0, l, 0]], 0.014, m.wood, { ...o, seg: 4, steps: 1, caps: false }); for (const q of [0, 1.57]) s.at([0, 0, 0], [0, q, 0], 1, () => leaf(s, [[[-0.012, l + 0.008, 0], [0.012, l + 0.008, 0]], [[-0.075, l - 0.02, 0], [0.075, l - 0.02, 0]], [[-0.065, l - 0.16, 0], [0.065, l - 0.16, 0]]], m.fletch, 'chest')); });
  });
}
function longbow(s: Sculpt, m: Record<'wood' | 'horn' | 'lth' | 'str' | 'trim' | 'soul', Paint>) {
  s.weapon('L', (k) => {
    for (const sg of [1, -1]) {
      s.tube([0, 0.12, 0.3, 0.5, 0.7, 0.86].map((t) => limb(t, sg)), (t) => 0.066 - 0.024 * t, m.wood, { skin: k, seg: 6, steps: 7, flat: 1.3, noOcc: true });
      s.horn([limb(0.84, sg), limb(0.94, sg), [limb(1, sg)[0] + 0.07, sg * (TIP + 0.05), 0]], 0.05, m.horn, { skin: k, seg: 6, steps: 4, noOcc: true, tip: 0.3 });
      for (const t of [0.17, 0.8]) { const a = limb(t - 0.02, sg), b = limb(t + 0.02, sg); s.tube([a, b], 0.064 - 0.02 * t, t < 0.5 ? m.lth : m.trim, { skin: k, seg: 5, steps: 1, flat: 1.35, noOcc: true }); }
      const e = limb(0.95, sg); s.tube([e, [STRING, 0, 0]], 0.009, m.str, { skin: (_x, _y, _z, _u, v) => [k, 1 - v, 'x_string', v], seg: 3, steps: 1, noOcc: true, caps: false });
    }
    s.tube([[0.03, -0.075, 0], [0.034, 0, 0], [0.03, 0.075, 0]], 0.042, m.lth, { skin: k, seg: 7, steps: 4, noOcc: true });
  });
  // Pfeil: Ursprung an der Sehne, Spitze in +Z des Knochens
  s.at(s.rig.at('x_arrow'), [0, 0, 0], 1, () => { const o = { skin: 'x_arrow', noOcc: true } as const; s.tube([[0, 0, 0], [0, 0, 0.68]], 0.015, m.wood, { ...o, seg: 4, steps: 1 }); s.at([0, 0, 0.7], [PI / 2, 0, 0], 1, () => s.gem([0, 0, 0], 0.04, 0.09, m.soul, { ...o, seg: 4 })); for (const r of [0, 2.1, 4.2]) s.at([0, 0, 0.03], [0, 0, r], 1, () => leaf(s, [[[0, 0.006, 0.02], [0, 0.034, 0]], [[0, 0.006, 0.12], [0, 0.034, 0.09]]], m.str, 'x_arrow')); });
}
