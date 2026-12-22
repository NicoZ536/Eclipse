/** Ruinenschütze: Skelett einer Mauerwache von Valtheris. Offener Brustkorb, halber Harnisch, zerzauster Helmkamm, Langbogen mit beweglicher Sehne. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { armFrame, bone, boot, cloth, foreFrame, glow, leather, metal } from '../parts/body';
import { belt, cape, capeChains, sash, strap } from '../parts/gear';
import { PI, boneRod, bump, hand, leaf, lerp, skull } from './enemies_b_bits';

const TIP = 0.76, STRING = -0.16;
/** Mittellinie des Bogens im Waffenrahmen: +Y Wurfarm, +X vom Schützen weg. */
const limb = (t: number, sg: number): V3 => { const y = t * TIP; return [0.03 - 0.23 * t * t + 0.13 * Math.max(0, t - 0.72) ** 1.1 * 3.2 * 0.4, sg * y, 0]; };

export function ruinArcher(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.2, hipW: 0.095, head: 0.23, armU: 0.3, armL: 0.29, legU: 0.46, legL: 0.45, neckH: 0.24 })), hip = rig.body.hipH, sh = rig.at('armL')[1];
  const front: V3[] = [[0.02, hip + 0.02, 0.11], [0.02, hip - 0.18, 0.15], [0.02, hip - 0.36, 0.15], [0.02, hip - 0.5, 0.15]], rear: V3[] = [[0, hip + 0.02, -0.11], [0, hip - 0.18, -0.15], [0, hip - 0.38, -0.17], [0, hip - 0.55, -0.18]];
  rig.chain('tabF', 'hips', front, { stiff: 0.07, gravity: 6, drag: 4, pad: 0.05, radial: [0, 0, 1] }); rig.chain('tabB', 'hips', rear, { stiff: 0.07, gravity: 6, drag: 4, pad: 0.05, radial: [0, 0, -1] });
  const cs = { y0: sh + 0.03, y1: 0.62, w0: 0.2, w1: 0.26, z0: -0.13, z1: -0.26, cols: 2, segs: 3 }, cn = capeChains(rig, cs);
  const w = rig.at('wpnL'); rig.bone('x_string', 'wpnL', [w[0], w[1] - STRING, w[2]]); rig.bone('x_arrow', 'wpnL', w);
  const s = new Sculpt(rig, detail), b = bone('#d9cba6', '#b7a47c'), bd = bone('#a8976f', '#8a7852'), brass = metal('#6f7a6c', '#4e5a50', { noise: 0.4 }), trim = metal('#c29a55'), rust = metal('#6d5647', '#4c3c33', { noise: 0.4 }), lth = leather('#4a3425', '#33241b'), rag = cloth('#3d5a74', '#2b4258', { noise: 0.3 }), ragHem = cloth('#a8894f'), soul = glow('#5fe0cf', 0.9), torsoS: Skin = ['hips', 'spine', 'chest'];
  torsoBones(s, b, bd, soul, torsoS);
  s.both((sd) => {
    boneRod(s, [0.03, sh - 0.005, 0.065], [0.19, sh + 0.012, -0.01], 0.014, b, ['chest', 'shL'], 5);
    armFrame(s, () => { boneRod(s, [0, 0.02, 0], [0, -rig.body.armU + 0.01, 0], 0.025, b, 'armL', 6); });
    foreFrame(s, () => { const L = rig.body.armL; boneRod(s, [0.012, -0.01, 0.012], [0.004, -L + 0.012, 0.018], 0.015, b, 'foreL'); boneRod(s, [-0.01, 0.02, -0.016], [0, -L + 0.02, -0.016], 0.014, bd, 'foreL'); });
    hand(s, b, { k: 1.05 });
    const l = rig.at('legL'), k = rig.at('shinL'), f = rig.at('footL');
    boneRod(s, [l[0] + 0.004, l[1] + 0.015, 0], [k[0], k[1] + 0.02, 0.004], 0.031, b, 'legL', 6);
    s.ball([k[0], k[1] + 0.005, 0.042], [0.03, 0.034, 0.018], bd, { skin: ['legL', 'shinL'], seg: 6, rows: 3 }); boneRod(s, [k[0] - 0.006, k[1] - 0.02, 0.006], [f[0], f[1] + 0.01, 0], 0.026, b, 'shinL', 6);
    if (sd > 0) boot(s, lth, { shaft: 0.36, cuff: rag, size: 1.0 }); else bareFoot(s, b);
  });
  armour(s, { brass, trim, lth, rust }, sh);
  helmet(s, { brass, trim, rust, plume: cloth('#8e3b33', '#5f2a28', { noise: 0.3 }) }); skull(s, b, { eyes: soul, jaw: 0.03 });
  belt(s, lth, { y: hip + 0.03, r: [0.135, 0.108], buckle: trim, h: 0.024 }); sash(s, 'tabF', rag, { pts: front, w0: 0.085, w1: 0.1, wear: 0.4, hem: ragHem, edge: ragHem, nu: 4, nv: 4 }); sash(s, 'tabB', rag, { pts: rear, w0: 0.11, w1: 0.15, wear: 0.5, hem: ragHem, nu: 5, nv: 4 });
  cape(s, cn, rag, { ...cs, wear: 0.42, folds: 1.1, nu: 7, nv: 5, hem: ragHem });
  quiver(s, { lth, trim, wood: leather('#a78a62'), fletch: cloth('#d8ccb0', '#8e3b33') }); strap(s, lth, [0.15, sh + 0.02, 0.08], [-0.13, 1.04, 0.09], { w: 0.018, bulge: 0.075 });
  longbow(s, { wood: leather('#7a5a3c', '#a78556', { noise: 0.35 }), horn: b, lth, str: cloth('#e8dfc8'), trim, soul });
  const iS = rig.id('x_string'), iA = rig.id('x_arrow'), iR = rig.id('wpnR'), iL = rig.id('wpnL'), p = new THREE.Vector3(), d = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  return {
    key: 'ruin_archer', geometry: s.finish(), rig, style: 'bow', height: 1.88, bound: 1.7, dissolve: '#5fe0cf', gait: { swing: 0.35, swingR: 0.8, bob: 0.9, sway: 0.7 }, stance: { spine: [0.1, 0.1, 0], head: [-0.08, 0, 0], L: [0.3, -0.62, 0.42], dL: [0.12, 0.8, 0.55] }, opts: { wide: 0.03 },
    // Sehne folgt der Zughand, der Pfeil liegt nur beim Spannen auf
    extra: (c) => {
      const S = c.S, shot = c.clip === 'bow' || c.clip === 'attack1' || c.clip === 'attack2' || c.clip === 'attack3' || c.clip === 'heavy' || c.clip === 'cast', k = !shot ? 0 : c.u < 0.22 ? 0 : c.u < 0.34 ? (c.u - 0.22) / 0.12 : c.u < 1.02 ? 1 : 0;
      p.copy(S.p[iR]!); S.p[iS]!.lerp(p, k); if (k < 0.5) { S.s[iA] = 0.001; return; }
      d.copy(S.p[iL]!).sub(S.p[iS]!).normalize(); S.p[iA]!.copy(S.p[iS]!); S.q[iA]!.setFromUnitVectors(Z, d); S.s[iA] = 1;
    },
  };
}
function torsoBones(s: Sculpt, b: Paint, bd: Paint, soul: Paint, sk: Skin) {
  const hip = s.rig.body.hipH, sh = s.rig.at('armL')[1], rings: { p: V3; r: [number, number] }[] = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, y = lerp(hip - 0.04, sh + 0.13, t); rings.push({ p: [0, y, -0.052 - 0.028 * Math.sin(t * PI * 1.5 + 0.4) + 0.05 * bump(t, 1, 0.15)], r: i % 2 ? [0.034, 0.03] : [0.021, 0.022] }); }
  s.loft(rings, bd, { skin: ['hips', 'spine', 'chest', 'neck'], seg: 6, crease: 30 }); // Wirbelsäule
  s.both(() => {
    for (let i = 0; i < 7; i++) { const y = sh - 0.02 - i * 0.05, w = [0.095, 0.128, 0.146, 0.152, 0.148, 0.132, 0.11][i]!, z = [0.07, 0.09, 0.1, 0.105, 0.1, 0.06, 0.02][i]!, end = i < 5 ? 0.022 : i === 5 ? 0.085 : 0.1; // Rippen fallen nach vorn ab
      s.tube([[0.015, y + 0.012, -0.07], [w * 0.7, y + 0.016, -0.085], [w, y - 0.014, -0.02], [w * 0.92, y - 0.042, z * 0.62], [end + 0.03, y - 0.055, z], [end, y - 0.048, z + 0.012]], (t) => 0.015 * (1 - 0.25 * t), b, { skin: ['spine', 'chest'], seg: 4, steps: 6, flat: 0.7, caps: false }); }
    // Darmbeinschaufel
    s.plate((u, v) => { const a = lerp(-2.5, 1.15, u), r = lerp(0.15, 0.09, v); return [0.012 + Math.max(0, Math.cos(a * 0.55 - 0.25)) * r * 0.92, hip + 0.085 - v * 0.115 - 0.05 * Math.max(0, a - 0.3), Math.sin(a + 0.9) * r * 0.62 - 0.012]; }, b, { skin: 'hips', nu: 5, nv: 1, trim: 0.16, trimPaint: b, from: [0, hip, 0], thick: 0.012 });
    s.tube([[0.09, hip - 0.02, 0.045], [0.05, hip - 0.05, 0.075], [0.0, hip - 0.055, 0.082]], 0.019, b, { skin: 'hips', seg: 5, steps: 3 });
  });
  s.loft([{ p: [0, sh - 0.005, 0.066], r: [0.036, 0.012] }, { p: [0, sh - 0.05, 0.085], r: [0.026, 0.011] }, { p: [0, sh - 0.15, 0.108], r: [0.022, 0.01] }, { p: [0, sh - 0.25, 0.115], r: [0.017, 0.008] }, { p: [0, sh - 0.285, 0.112], r: [0.006, 0.004] }], b, { skin: 'chest', seg: 6, flat: true, caps: true });
  s.gem([0.01, sh - 0.14, 0.01], 0.03, 0.055, soul, { skin: 'chest', noOcc: true }); // Schwur, der ihn hält
}
function bareFoot(s: Sculpt, p: Paint) { const f = s.rig.at('footL'); s.tube([[f[0], f[1] + 0.01, 0.004], [f[0], 0.055, -0.022], [f[0], 0.022, -0.05]], (t) => 0.024 + 0.006 * t, p, { skin: 'footL', seg: 5, steps: 3 }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.017; s.tube([[f[0] + x * 0.4, f[1] - 0.012, 0.012], [f[0] + x * 0.9, 0.034, 0.08], [f[0] + x * 1.35, 0.018, 0.155], [f[0] + x * 1.5, 0.012, 0.2 - Math.abs(i - 1) * 0.012]], (t) => 0.0125 - 0.004 * t, p, { skin: (_x, _y, z) => (z > 0.12 ? ['toeL', 1] : ['footL', 1]), seg: 4, steps: 3 }); } }
function armour(s: Sculpt, m: Record<'brass' | 'trim' | 'lth' | 'rust', Paint>, sh: number) {
  // Halber Harnisch: nur die linke Brustseite steht noch, der Rand ist ausgebrochen
  s.plate((u, v) => { const a = lerp(-0.12 + 0.16 * Math.sin(v * 7), 1.62, u), y = sh - 0.035 - v * (0.27 - 0.07 * bump(a, 0.75, 0.5)) - 0.05 * bump(a, 0.0, 0.5) * (1 - v), t = (sh - y) / 0.3, rx = lerp(0.172, 0.158, t); return [Math.sin(a) * rx, y, Math.cos(a) * (0.128 + 0.03 * bump(t, 0.4, 0.35))]; }, m.brass, { skin: 'chest', trimPaint: m.trim, nu: 4, nv: 3, trim: 0.1, from: [0, sh - 0.15, 0], thick: 0.013, inner: true, ridge: (u) => 0.012 * bump(u, 0.45, 0.1) });
  // Schulterstück mit Mittelgrat und zwei Lamellen, Unterarmschiene der Bogenhand
  armFrame(s, () => {
    for (const i of [2, 1]) s.plate((u, v) => { const a = lerp(-1.7, 1.7, u), r = (0.15 - i * 0.012) * (1 + 0.12 * v); return [Math.cos(a) * r, -0.045 - i * 0.06 - v * 0.095 - Math.cos(a) * 0.015, Math.sin(a) * r * 1.06]; }, m.brass, { skin: 'armL', trimPaint: m.trim, nu: 5, nv: 1, trim: 0.13, from: [0, -0.1, 0], thick: 0.013 });
    s.plate((u, v) => { const a = lerp(-2.0, 2.0, u), e = lerp(1.32, -0.36 - 0.2 * Math.cos(a), v), c = Math.cos(e), o = 1 + 0.36 * v * v * (0.4 + 0.6 * Math.cos(a)); return [Math.cos(a) * c * 0.172 * o - 0.016, Math.sin(e) * 0.152 + 0.006, Math.sin(a) * c * 0.186 * o]; }, m.brass, { skin: ['shL', 'armL'], trimPaint: m.trim, nu: 7, nv: 3, trim: 0.1, from: [0, -0.04, 0], thick: 0.024, ridge: (u) => 0.022 * bump(u, 0.5, 0.09) });
  });
  foreFrame(s, () => s.plate((u, v) => { const a = lerp(-2.5, 2.5, u), r = lerp(0.066, 0.046, v); return [Math.cos(a) * r, -0.02 - v * 0.23 + 0.03 * Math.cos(a) * (1 - v), Math.sin(a) * r * 1.05]; }, m.brass, { skin: 'foreL', trimPaint: m.trim, nu: 5, nv: 2, trim: 0.11, from: [0, -0.14, 0], thick: 0.01, ridge: (u) => 0.01 * bump(u, 0.5, 0.08) }));
  // rechts nur Lederkappe und Schlaufe für die Zughand
  s.right(() => { armFrame(s, () => s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), e = lerp(1.2, -0.45, v); return [Math.cos(a) * Math.cos(e) * 0.092 - 0.01, Math.sin(e) * 0.085, Math.sin(a) * Math.cos(e) * 0.1]; }, m.lth, { skin: ['shL', 'armL'], trimPaint: m.rust, nu: 5, nv: 2, trim: 0.12, from: [0, -0.03, 0], thick: 0.012, inner: true })); foreFrame(s, () => { for (const y of [-0.13, -0.2]) s.loft([{ p: [0, y - 0.028, 0], r: [0.03, 0.036] }, { p: [0, y, 0], r: [0.038, 0.045] }, { p: [0, y + 0.028, 0], r: [0.03, 0.036] }], m.lth, { skin: 'foreL', seg: 6, crease: 30 }); });
    const k = s.rig.at('shinL'); s.plate((u, v) => { const a = lerp(-1.7, 1.7, u), r = lerp(0.062, 0.045, v); return [k[0] + Math.sin(a) * r, k[1] + 0.05 - 0.05 * Math.abs(a) * (1 - v) - v * 0.36, Math.cos(a) * r * 1.25]; }, m.brass, { skin: 'shinL', trimPaint: m.trim, nu: 4, nv: 2, trim: 0.11, from: [k[0], k[1] - 0.2, 0], thick: 0.011, inner: true, ridge: (u) => 0.014 * bump(u, 0.5, 0.1) }); });
}
/** Offener Wachhelm: Kalotte, Nackenschirm, eine Wangenklappe, hoher Kammbusch mit Lücken. */
function helmet(s: Sculpt, m: Record<'brass' | 'trim' | 'rust' | 'plume', Paint>) {
  const H = s.rig.body.head, h = s.rig.at('head'), c: V3 = [0, h[1] + 0.56 * H, h[2] - 0.01], sk = 'head', P = (a: number, y: number, k = 1): V3 => { const t = Math.max(0, y) / 0.56, f = Math.sqrt(Math.max(0, 1 - t * t)); return [Math.sin(a) * 0.42 * H * f * k, c[1] + y * H, c[2] + Math.cos(a) * 0.54 * H * f * k]; };
  s.plate((u, v) => P(u * 2 * PI, lerp(0.06 + 0.05 * Math.cos(u * 2 * PI), 0.553, v ** 0.75)), m.brass, { skin: sk, trimPaint: m.trim, nu: 12, nv: 2, trim: 0.1, closedU: true, from: c, thick: 0.012, ridge: (u) => 0.01 * (bump(u, 0, 0.03) + bump(u, 1, 0.03) + bump(u, 0.5, 0.04)) });
  s.plate((u, v) => { const a = lerp(1.75, 2 * PI - 1.75, u), q = P(a, 0.08, 1.02 + 0.28 * v * v); return [q[0], q[1] - v * 0.5 * H, q[2]]; }, m.brass, { skin: sk, trimPaint: m.trim, nu: 6, nv: 2, trim: 0.1, from: c, thick: 0.01, inner: true });
  s.plate((u, v) => { const a = lerp(0.62, 1.6, u), q = P(a, 0.08, 1.0 - 0.1 * v); return [q[0], q[1] - v * (0.62 - 0.16 * u) * H, q[2] + 0.02 * v]; }, m.brass, { skin: sk, trimPaint: m.trim, nu: 3, nv: 2, trim: 0.12, from: c, thick: 0.01, inner: true });
  s.plate((u, v) => { const a = lerp(-0.1, 0.1, u) * (1 - 0.3 * v), q = P(a, 0.14, 1.06); return [q[0], q[1] - v * 0.3 * H, q[2]]; }, m.trim, { skin: sk, nu: 2, nv: 2, trim: 0.2, from: c, thick: 0.01 });
  s.plate((u, v) => { const a = lerp(-0.95, 2.35, u), r = lerp(0.52, 0.66, v) * H; return [0, c[1] + 0.02 * H + Math.cos(a) * r, c[2] - Math.sin(a) * r * 0.98]; }, m.trim, { skin: sk, nu: 6, nv: 1, trim: 0.22, side: 1, thick: 0.011, inner: true });
  for (let i = 0; i < 10; i++) { if (i === 2 || i === 7) continue; const a = lerp(-0.85, 2.25, i / 9), l = (0.44 + 0.2 * Math.sin(i * 2.1) - (i < 2 ? 0.12 : 0)) * H, o = (k: number, back: number): V3 => [0.012 * Math.sin(i * 3.1) * k, c[1] + Math.cos(a) * (0.62 * H + l * k), c[2] - Math.sin(a) * (0.6 * H + l * k) - back * H]; s.horn([o(0, 0), o(0.55, 0.06), o(1, 0.24)], 0.034, m.plume, { skin: sk, seg: 4, steps: 3, flat: 1.7 }); }
}
function quiver(s: Sculpt, m: Record<'lth' | 'trim' | 'wood' | 'fletch', Paint>) {
  s.at([-0.1, 1.2, -0.2], [-0.12, 0, -0.42], 1, () => {
    s.loft([{ p: [0, -0.28, 0], r: [0.04, 0.032] }, { p: [0, -0.26, 0], r: [0.052, 0.042] }, { p: [0, 0.1, 0], r: [0.064, 0.052] }, { p: [0, 0.27, 0], r: [0.074, 0.06] }], m.lth, { skin: 'chest', seg: 8, crease: 40, hatch: 0.2 });
    for (const y of [-0.2, 0.25]) s.loft([{ p: [0, y - 0.018, 0], r: [0.058 + y * 0.05, 0.048 + y * 0.05] }, { p: [0, y - 0.014, 0], r: [0.07 + y * 0.05, 0.058 + y * 0.05] }, { p: [0, y + 0.014, 0], r: [0.07 + y * 0.05, 0.058 + y * 0.05] }, { p: [0, y + 0.018, 0], r: [0.055 + y * 0.05, 0.046 + y * 0.05] }], m.trim, { skin: 'chest', seg: 8, crease: 30 });
    s.ball([0, 0.255, 0], [0.07, 0.01, 0.056], { c: '#0a0a10', noise: 0, ao: false }, { skin: 'chest', seg: 8, rows: 3 });
    for (const [x, z, l, r] of [[0.03, 0.02, 0.22, 0.1], [-0.032, 0.016, 0.17, -0.12], [0.0, -0.026, 0.27, 0.02], [0.038, -0.02, 0.13, 0.2]] as const) s.at([x, 0.24, z], [r * 0.4, l * 9, -r], 1, () => { s.tube([[0, -0.03, 0], [0, l, 0]], 0.0075, m.wood, { skin: 'chest', seg: 4, steps: 1 }); for (const q of [0, 2.1, 4.2]) s.at([0, 0, 0], [0, q, 0], 1, () => leaf(s, [[[0.004, l - 0.03, 0], [0.012, l, 0]], [[0.004, l - 0.05, 0], [0.04, l - 0.02, 0]], [[0.004, l - 0.11, 0], [0.04, l - 0.09, 0]], [[0.004, l - 0.13, 0], [0.006, l - 0.12, 0]]], m.fletch, 'chest')); });
  });
}
function longbow(s: Sculpt, m: Record<'wood' | 'horn' | 'lth' | 'str' | 'trim' | 'soul', Paint>) {
  s.weapon('L', (k) => {
    for (const sg of [1, -1]) {
      s.tube([0, 0.12, 0.3, 0.5, 0.7, 0.86].map((t) => limb(t, sg)), (t) => 0.021 - 0.008 * t, m.wood, { skin: k, seg: 5, steps: 6, flat: 1.35, noOcc: true });
      s.horn([limb(0.84, sg), limb(0.94, sg), [limb(1, sg)[0] + 0.035, sg * (TIP + 0.03), 0]], 0.021, m.horn, { skin: k, seg: 6, steps: 4, noOcc: true, tip: 0.3 });
      for (const t of [0.17, 0.8]) { const a = limb(t - 0.02, sg), b = limb(t + 0.02, sg); s.tube([a, b], 0.025 - 0.006 * t, t < 0.5 ? m.lth : m.trim, { skin: k, seg: 5, steps: 1, flat: 1.35, noOcc: true }); }
      const e = limb(0.95, sg); s.tube([e, [STRING, 0, 0]], 0.0045, m.str, { skin: (_x, _y, _z, _u, v) => [k, 1 - v, 'x_string', v], seg: 3, steps: 1, noOcc: true, caps: false });
    }
    s.tube([[0.03, -0.075, 0], [0.034, 0, 0], [0.03, 0.075, 0]], 0.026, m.lth, { skin: k, seg: 7, steps: 4, noOcc: true });
  });
  // Pfeil: Ursprung an der Sehne, Spitze in +Z des Knochens
  s.at(s.rig.at('x_arrow'), [0, 0, 0], 1, () => { const o = { skin: 'x_arrow', noOcc: true } as const; s.tube([[0, 0, 0], [0, 0, 0.68]], 0.008, m.horn, { ...o, seg: 4, steps: 1 }); s.at([0, 0, 0.7], [PI / 2, 0, 0], 1, () => s.gem([0, 0, 0], 0.02, 0.05, m.soul, { ...o, seg: 4 })); for (const r of [0, 2.1, 4.2]) s.at([0, 0, 0.03], [0, 0, r], 1, () => leaf(s, [[[0, 0.006, 0.02], [0, 0.034, 0]], [[0, 0.006, 0.12], [0, 0.034, 0.09]]], m.str, 'x_arrow')); });
}
