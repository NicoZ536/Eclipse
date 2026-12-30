/** Ilvara: Sternkundige, die alles besser weiß. Eisweißer Reisemantel mit tiefem Schlitz, links ein Halbumhang als Sternkarte, hoher blauschwarzer Pferdeschwanz mit heller Strähne, kupfernes Einglas, am Gürtel Fernrohr und Kartenrolle, dazu der Armillarstab. */
import type { Builder } from './index';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { arm, boot, fist, glow, leg, tinted, torso } from '../parts/body';
import { dye, eased, facePoint, hairOf, hairShell, live, person, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, pauldron, skirtChains, starMark, sunMark, vambrace } from '../parts/gear';
import { TIER_GLOW } from '../parts/weapons';
import { PI, lerp } from './soulcaller_parts';
import { armillary, keyOf, ponytail, spinOrb, tailChains } from './companions_parts';
import { hoop, lathe, scroll, sleeve, trunk, wrap } from './npcs_parts';
import { robeSkirt } from './npcs_robe';

const FACE: Person = { tone: '#a8745a', deep: '#5f3a30', warm: '#b9604e', iris: '#8cc7e6', rim: '#24425c', brow: '#1e1f2e', lips: '#8f4a48', lipLow: '#a65e58', scalp: '#23273a', own: 0.5, throat: 0.88,
  build: { wide: -0.05, jaw: -0.12, chin: 0.3, nose: [0.95, 0.85, 0.2], cheek: 0.8, gaunt: 0.2, open: 0.92, browW: 0.72, browTilt: 0.42, browUp: 0.018,
    /* Katzenaugen mit Lidstrich, hochgezogene Winkel, Sternenkranz in der Iris; spitzer Amorbogen, ein Winkel spöttisch hoch */ eye: { w: 1.08, slant: 0.034, up: 0.86, low: 0.72, peak: 1.3, arc: 0.95, fold: 0.85, line: 1.45, lash: 1.35, under: 0.7, iris: 0.92, core: '#ffe9a8', coreMix: 0.7, ring: 0.8, pupil: 0.8 }, brow: { arch: 1.9, end: 1.1, to: 0.004, fade: 0, lift: 0.35 }, mouth: { w: 0.9, up: 1.12, low: 0.86, bow: 2.6, smile: 0.001, skew: 0.007 } } };

export const ilvara: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.174, hipW: 0.096, neckH: 0.228, neck: 0.055, head: 0.23, armU: 0.285, armL: 0.265, legU: 0.475, legL: 0.465, foot: 0.155 })), hip = rig.body.hipH, sh = rig.at('armL')[1], ny = rig.at('neck')[1], c = rig.at('head'), H = rig.body.head;
  const cs = { y0: hip + 0.07, y1: hip - 0.6, r0: [0.128, 0.108] as [number, number], r1: [0.28, 0.3] as [number, number], n: 7, segs: 3, name: 'coat' }, cn = skirtChains(rig, { ...cs, pad: 0.04, stiff: 0.09 });
  const hs = { y0: sh - 0.04, y1: hip - 0.12, r0: [0.27, 0.2] as [number, number], r1: [0.37, 0.32] as [number, number], n: 5, segs: 3, az: [0.2, 3.65] as [number, number], name: 'half', parent: 'chest' }, hn = skirtChains(rig, { ...hs, pad: 0.08, stiff: 0.17, gravity: 7, drag: 5 });
  const tailY = hip + 0.08, pn = tailChains(rig, tailY); { const p = rig.at('wpnR'); rig.bone('x_orb', 'wpnR', [p[0], p[1], p[2] + 0.9]); } faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.9)), form = { waist: 0.8, bust: 0.8, hip: 1.0, chest: 0.98, depth: 0.94 }, core = trunk(s, form), copper = plateOf('#c98650', '#91552f', { metal: 0.5 }), ice = dye('#dfe5e4', '#aebcc6', { noise: 0.08 }), night = dye('#2d3f6b', '#22305a'), slate = dye('#56637f', '#3f4a66'), tab = tinted('#bcc4d2', '#8a93a8'), lea = dye('#3a3450', '#292540'), hair = hairOf('#262c44', '#435a80'), gl = glow(TIER_GLOW[Math.max(2, wt)]!, 0.85), thread: Paint = { c: '#f2f4ec', raw: true, noise: 0, ao: false, glow: 0.5 }, chart: Paint = { c: '#d58a4e', raw: true, noise: 0, ao: false, glow: 0.3 };
  torso(s, ice, form);
  s.both((sd) => { sleeve(s, sd > 0 ? night : ice, { r0: 0.064, r1: 0.048, puff: 0.12, to: 0.72 }); arm(s, night, { r: 0.92, from: 0.56 }); vambrace(s, lea, { trim: copper, k: 0.98, elbow: false }); fist(s, lea, { size: 0.94 }); leg(s, slate, { r: 1.0 }); boot(s, lea, { sole: dye('#1d1a28'), shaft: 0.88, size: 0.98, cuff: copper }); });
  // Unterlage nachtblau, darüber der eisweiße Mantel: vorn bis zur Hüfte offen, hinten lang
  robeSkirt(s, cn, night, { ...cs, y1: cs.y1 + 0.1, r1: [0.25, 0.26], part: [0.62, 2 * PI - 0.62], folds: 6, depth: 0.16, nu: 18, nv: 4 });
  const skirt = robeSkirt(s, cn, ice, { ...cs, part: [0.3, 2 * PI - 0.36], folds: 5, depth: 0.27, nu: 28, nv: 7, hem: tab, hemW: 0.1, edge: copper, edgeW: 0.02, lap: () => 0.026, rise: (a) => 0.34 * Math.exp(-(((a - 0.3) / 0.6) ** 2)) + 0.3 * Math.exp(-(((a - 2 * PI + 0.36) / 0.6) ** 2)) });
  sunMark(s, skirt, [0.5, 0.6], [0.05, 0.085], chart, { n: 8, star: true, ray: 1.7, from: [0, hip - 0.3, 0], lift: 0.016 });
  const vest = wrap(s, ice, core, { t0: 0.04, t1: 1.02, grow: 0.018, nu: 20, nv: 7, folds: 0.15, foldN: 8, hatch: 0.1 });
  // schräge Knopfleiste, Paspeln und Rückennaht
  s.tube([core(0.62, 1.0, 0.032), core(0.3, 0.78, 0.036), core(0.12, 0.5, 0.036), core(0.06, 0.1, 0.034)], 0.0085, copper, { skin: ['chest', 'spine', 'hips'], seg: 5, steps: 9, noOcc: true, flat: 1.4 }); for (let i = 0; i < 5; i++) for (const d of [0.1, -0.16]) s.fine(() => { const k = i / 4, q = core(lerp(0.4, 0.07, k ** 0.6) + d, lerp(0.86, 0.16, k), 0.036); s.ball(q, [0.011, 0.011, 0.007], copper, { skin: ['chest', 'spine'], seg: 7, rows: 4, noOcc: true, line: false }); });
  for (const m of [0.3, 0.7, 0.5]) s.seam(vest, [[m, 0.04], [m + (m - 0.5) * 0.12, 0.45], [m, 0.95]], 0.0026, { skin: ['chest', 'spine', 'hips'], from: [0, hip + 0.2, 0], lift: 0.004 });
  belt(s, lea, { y: hip + 0.07, r: [0.134, 0.114], h: 0.03, buckle: copper, pouch: dye('#6a4a38', '#4c3428'), pouches: 1 });
  // Fernrohr rechts, Kartenrolle hinten
  s.keep(() => s.at([-0.165, hip - 0.03, 0.035], [0.5, 0, -0.22], 1, () => { lathe(s, [0, 0, 0], [[0.017, -0.16], [0.021, -0.155], [0.021, -0.06], [0.026, -0.058], [0.026, 0.03], [0.031, 0.034], [0.031, 0.09], [0.024, 0.094]], copper, 'hips', { seg: 9, crease: 30 }); for (const y of [-0.1, 0.0]) lathe(s, [0, y, 0], [[0.03, -0.012], [0.03, 0.012]], lea, 'hips', { seg: 8 }); }));
  s.keep(() => s.at([0.19, hip - 0.02, -0.03], [0.35, 0, 0.12], 1, () => scroll(s, [0, 0, 0], 0.036, 0.15, 'hips', { tie: night, paint: dye('#e6d8b2', '#c9b684') })));
  // Halbumhang als Sternkarte: große Sterne, gestickte Fäden, Mondsichel am Saum
  const map = halfCape(s, hn, tab, night, copper, hs), M = { from: [0, hip, 0] as V3, lift: 0.014 };
  sunMark(s, map, [0.5, 0.62], [0.085, 0.085], thread, { n: 8, star: true, ray: 1.7, ...M }); starMark(s, map, [[0.24, 0.46], [0.36, 0.74], [0.62, 0.42], [0.72, 0.74], [0.86, 0.5]], [0.034, 0.05], thread, { ...M, w: 0.012 });
  s.right(() => pauldron(s, copper, { size: 0.86 + t * 0.03, layers: 2, flare: 0.46, cap: plateOf('#d99a62', '#a4683c') }));
  // Stehkragen mit Umschlag und Sternfibel
  s.cloth((u, v) => { const a = lerp(0.34, 2 * PI - 0.34, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.066, 0.108, v ** 1.6); return [Math.sin(a) * r, ny + 0.012 + (0.055 + 0.05 * b) * Math.sin(Math.min(1, v * 1.25) * PI * 0.5) - 0.03 * v ** 4, Math.cos(a) * r - 0.014]; }, night, { skin: ['neck', 'chest'], nu: 16, nv: 4, from: [0, ny, 0], thick: 0.01, side: -1, hem: copper, hemW: 0.14, crease: 60, inner: 0.8 });
  s.at([0.045, ny - 0.045, 0.128], [0, 0.25, 0], 1, () => { s.gem([0, 0, 0], 0.03, 0.036, gl, { skin: 'chest', noOcc: true }); hoop(s, [0, 0, 0], 0.035, 0.006, copper, 'chest', { n: 10 }); });
  // Stehkragen und Nacken hinten: schließt die Lücke, die Zopf und Kopf der Modelldatei hinterlassen
  s.plug(() => { const n = rig.at('neck'); s.cloth((u, v) => { const a = PI + (u - 0.5) * 3.7, r = lerp(0.092, 0.118, v ** 1.6) + 0.03 * Math.max(0, 0.35 - v); return [Math.sin(a) * r * 1.08, n[1] + 0.055 - 0.2 * v, Math.cos(a) * r - 0.012]; }, ice, { skin: ['neck', 'chest'], nu: 16, nv: 4, side: 1, thick: 0.007, from: [0, n[1], 0] }); });
  // Kopf: straff zurückgenommenes Haar, helle Strähne, Nadel, Einglas
  s.keep(() => {
    person(s, FACE); hairShell(s, FACE, hair, { line: (a) => lerp(0.87, 0.5, Math.min(1, a / 1.3) ** 2) - 0.3 * Math.max(0, a - 1.6), grow: 0.045, n: 12, rib: 0.014, nu: 28, nv: 7 }); ponytail(s, pn, hair, copper, tailY);
    tress(s, FACE, { ...hair, c: '#b9cadb', c2: '#e3ecef' }, [[0.1, 0.9, 0.055], [-0.5, 0.86, 0.075], [-0.95, 0.66, 0.095], [-1.05, 0.42, 0.09], [-0.95, 0.12, 0.08]], 0.085, { flat: 0.4, steps: 9 }); tress(s, FACE, hair, [[0.0, 0.9, 0.05], [0.6, 0.85, 0.07], [1.05, 0.62, 0.08], [1.2, 0.36, 0.07]], 0.07, { flat: 0.4 });
    { const y = c[1] + H * 0.9, z = c[2] - H * 0.42, e: V3 = [0.18, y + 0.05, z - 0.02]; s.tube([[-0.14, y - 0.038, z + 0.01], [0, y, z], e], 0.0105, copper, { skin: 'head', seg: 5, steps: 2, noOcc: true }); sunPin(s, e, copper); for (const k of [0, 1]) s.gem([e[0] - k * 0.035, e[1] - 0.055 - k * 0.02, e[2]], 0.012, 0.034, k ? copper : gl, { skin: 'head', noOcc: true, seg: 5 }); } // Haarnadel quer durch den Knoten
    { const f = facePoint(s, FACE), q = f(-0.162, 0.49, 0.075); hoop(s, q, H * 0.112, H * 0.0125, copper, 'head', { rot: [0, -0.3, 0], n: 14, seg: 5 }); s.tube([[q[0] - H * 0.11, q[1] - H * 0.03, q[2]], [q[0] - H * 0.2, q[1] - H * 0.3, q[2] - H * 0.12], [-0.05, ny - 0.02, 0.1]], 0.0028, copper, { skin: ['head', 'chest'], seg: 4, steps: 5, noOcc: true, line: false }); }
    for (const g of [1, -1]) { const q: V3 = [c[0] + g * H * 0.335, c[1] + H * 0.27, c[2]]; s.gem([q[0], q[1] - 0.012, q[2]], 0.008, 0.02, g > 0 ? copper : gl, { skin: 'head', noOcc: true, seg: 5 }); }
  });
  let tip = 1; s.weapon('R', (k) => { tip = armillary(s, k, wt, 'x_orb', copper); }); const orb = rig.id('x_orb');
  return { key: keyOf('c_arcanist', look), geometry: s.finish({ ao: 0.85 }), rig, style: 'staff', tint: '#8fb4c8', height: 1.95, tip: [0, 0, tip], gait: { swing: 0.35, swingR: 0.1, sway: 1.15, bob: 0.8 }, stance: { R: [-0.62, -0.46, 0.34], dR: [-0.1, 1, 0.04], L: [0.16, -0.9, 0.2], spine: [0, 0.03, 0], chest: [-0.03, 0.05, 0], head: [0.03, 0, 0], fR: [-0.03, 0, -0.05], fL: [0.03, 0, 0.05] }, opts: { wide: 0, reach: tip + 0.34 }, extra: (x) => { spinOrb(x, orb, 1.1); live(x, { seed: 0.9, smile: 0.12, beam: 0.4, lids: 0.12, brows: 0.35, gaze: 1.1, smirk: 0.6 }); } };
};
/** Kopf der Haarnadel: kleine Sonne mit kurzen Strahlen */
function sunPin(s: Sculpt, p: V3, copper: Paint) { s.gem(p, 0.024, 0.022, copper, { skin: 'head', noOcc: true, seg: 7, rot: [PI / 2, 0, 0], waist: 0.4 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; s.horn([[p[0] + Math.sin(a) * 0.02, p[1] + Math.cos(a) * 0.02, p[2]], [p[0] + Math.sin(a) * 0.044, p[1] + Math.cos(a) * 0.044, p[2]]], 0.0075, copper, { skin: 'head', seg: 4, steps: 1, noOcc: true, line: false }); } }

/** Halbumhang links: liegt über Kragen und Schulter auf (folgt dem Arm) und fällt darunter auf eigenen Ketten bis zur Hüfte. */
function halfCape(s: Sculpt, chains: string[], p: Paint, lining: Paint, edge: Paint, o: { y0: number; y1: number; r0: [number, number]; r1: [number, number]; az: [number, number] }) {
  const ny = s.rig.at('neck')[1], n = chains.length, T = 0.3, azAt = (u: number) => lerp(o.az[0], o.az[1], u), fold = (u: number, v: number) => (0.6 * Math.sin(u * PI * 9 + 0.5) + 0.4 * Math.sin(u * PI * 15)) * Math.max(0, v - 0.2);
  const fn = (u: number, v: number): V3 => { const a = azAt(u), sa = Math.sin(a), ca = Math.cos(a);
    if (v < T) { const k = v / T, rx = lerp(0.07, o.r0[0], Math.sin(k * PI * 0.5)), rz = lerp(0.078, o.r0[1], Math.sin(k * PI * 0.5)); return [sa * rx, lerp(ny + 0.05, o.y0, k ** 1.7), ca * rz - 0.012]; }
    const k = (v - T) / (1 - T), g = 1 + 0.12 * fold(u, v); return [sa * lerp(o.r0[0], o.r1[0], k ** 0.8) * g, lerp(o.y0, o.y1 + 0.16 * Math.max(0, ca), k), ca * lerp(o.r0[1], o.r1[1], k ** 0.8) * g - 0.012]; };
  const sk: Skin = (_x, _y, _z, u, v) => { const side = Math.max(0, Math.sin(azAt(u))) ** 2; if (v < T) { const k = (v / T) * 0.75 * side; return ['chest', 1 - k, 'shL', k * 0.45, 'armL', k * 0.55]; }
    const w = ((v - T) / (1 - T)) * 3 - 0.35, i = Math.max(0, Math.min(2, Math.floor(w))), f = Math.max(0, Math.min(1, w - i)), c = u * (n - 1), a = Math.min(n - 2, Math.floor(c)), q = c - a, hold = Math.max(0, 1 - (v - T) * 5); return ['chest', hold, chains[a]! + i, (1 - q) * (1 - hold), chains[a + 1]! + i, q * (1 - hold), chains[q > 0.5 ? a + 1 : a]! + Math.min(2, i + 1), f * (1 - hold)]; };
  s.cloth(fn, p, { skin: sk, nu: 16, nv: 11, from: [0, o.y1, 0], hem: lining, hemW: 0.05, edge, edgeW: 0.035, thick: 0.013, crease: 70, shade: (u, v) => 1.05 + 0.4 * fold(u, v) }); return { fn, skin: sk };
}
