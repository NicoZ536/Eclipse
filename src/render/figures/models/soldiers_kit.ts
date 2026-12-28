/** Gemeinsame Bauteile der Soldaten: Skelett, Dienstpanzer von Karhaz (kantig, geschwärzt, herausgekratzte Sonne), ockergelber Waffenrock, totes Gesicht. Jede Figur setzt nur noch Kopfbedeckung und Gerät darauf. */
import { ARM_OUT, B, bipedRig, body, type Body, type Rig, type V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { Capsule } from '../anim/chains';
import { arm, armFrame, bone, cloth, foreFrame, glow, leather, leg, metal, neck } from '../parts/body';
import { skirt, skirtChains, sunMark } from '../parts/gear';
import { hand, rift } from './enemies_b_bits';
import { PI, VOID, about, bump, lerp, profile, surface, type Surf } from './enemies_a_util';

const raw = { raw: true, noise: 0.28 };
/** Farben: geschwärzter Stahl mit blanken Kanten, Ocker vom Rock des Königs, Leinen und Knochen als helle Punkte */
export const SOL = {
  plate: metal('#827e8a', '#5f5b69', { ...raw, metal: 0.4 }), plateD: metal('#625e6c', '#4b4756', { ...raw, metal: 0.35 }), edge: metal('#b4b1b6', '#93909a', { ...raw, metal: 0.45 }), steel: metal('#c3c3cc', '#e6e2da', { ...raw, metal: 0.5 }), brass: metal('#c9a35a', '#98783f', { ...raw, metal: 0.4 }),
  coat: cloth('#cdb27a', '#a88a56', { ...raw, noise: 0.24 }), coatD: cloth('#86704c', '#6b583c', raw), coatL: cloth('#e0cb98', undefined, raw), pad: cloth('#6c667c', '#524d63', raw), hide: leather('#7a604c', '#594638', raw), hideD: leather('#54463e', '#43372f', raw), wood: leather('#a58762', '#7b6247', { ...raw, noise: 0.35 }), pale: leather('#dcc394', '#b89a68', raw), rope: leather('#c4ad82', '#9d8660', raw), linen: cloth('#e6dfca', '#c2b89e', { ...raw, noise: 0.16 }), linenD: cloth('#b5a98d', '#988b70', raw),
  face: bone('#efe4cb', '#cdbf9f', { raw: true, noise: 0.06, glow: 0.34, ao: false }), skin: leather('#b9ad9a', '#938877', { raw: true, noise: 0.12 }), hair: cloth('#4b4350', '#342e3b', raw), grey: cloth('#d4cfc4', '#a9a397', raw), sun: cloth('#d9b25e', undefined, { raw: true, noise: 0.1 }), scratch: cloth('#e4e1ea', undefined, { raw: true, noise: 0.05 }), ink: { c: '#241d30', raw: true, noise: 0, ao: false } as Paint, eye: glow('#c78bff', 1),
} satisfies Record<string, Paint>;
export const T: Skin = ['hips', 'spine', 'chest'];

/** Aufrechter Mensch mit straffem Kreuz; `coat` = Saumhöhe des Waffenrocks */
export interface Frame { rig: Rig; H: number; sh: number; coat: string[]; y1: number; wide: number }
export function soldierRig(o: Partial<Body> = {}, y1 = 0.44, wide = 1): Frame {
  const rig = bipedRig(body({ hipW: 0.1, shW: 0.2, legU: 0.46, legL: 0.45, head: 0.25, neckH: 0.25, neck: 0.085, armU: 0.3, armL: 0.29, ...o })), H = rig.body.hipH, sh = rig.at('armL')[1];
  return { rig, H, sh, y1, wide, coat: skirtChains(rig, { ...coatShape(H, y1, wide), stiff: 0.09, gravity: 8, drag: 3.5, pad: 0.045 }) };
}
const coatShape = (H: number, y1: number, k: number) => ({ y0: H + 0.04, y1, r0: [0.168 * k, 0.142 * k] as [number, number], r1: [0.262 * k, 0.262 * k] as [number, number], n: 6, segs: 2, name: 'rock' });

export interface Uniform { /** Schürze oder Rock in anderer Farbe */ coat?: Paint; hem?: Paint; /** Brustblech weglassen */ bare?: boolean; /** Größe der Schulterstücke links und rechts, 0 = verloren */ pauldrons?: [number, number]; bracers?: [boolean, boolean]; greaves?: [boolean, boolean]; sleeve?: Paint; arms?: number; hands?: Paint; belly?: number; sun?: boolean }
/** Rumpf, Rock, Arme und Beine im Dienstpanzer */
export function uniform(s: Sculpt, f: Frame, o: Uniform = {}) {
  const { H, sh, wide: w } = f, Y = (t: number) => H + (sh - H) * t, by = o.belly ?? 0, sleeve = o.sleeve ?? SOL.pad;
  const P = profile([[Y(-0.2), 0.12 * w, 0.1, 0.11, 0], [Y(0), 0.155 * w, 0.125 + by * 0.6, 0.13, 0], [Y(0.25), 0.142 * w, 0.118 + by, 0.115, 0], [Y(0.55), 0.176 * w, 0.148 + by * 0.6, 0.135, 0], [Y(0.8), 0.196 * w, 0.146, 0.138, -0.005], [Y(1), 0.17 * w, 0.1, 0.12, -0.014], [Y(1.14), 0.08, 0.07, 0.078, -0.012]], 2.6), mid: V3 = [0, Y(0.5), 0];
  surface(s, (u, v) => P(u * 2 * PI + PI, lerp(Y(-0.2), Y(1.14), v)), o.bare ? (o.coat ?? SOL.coat) : SOL.pad, { skin: T, nu: 10, nv: 6, from: mid, hatch: 0.1, inner: true });
  skirt(s, f.coat, o.coat ?? SOL.coat, { ...coatShape(H, f.y1, w), hem: o.hem ?? SOL.coatD, wear: 0.14, folds: 0.9, foldN: 6, nu: 15, nv: 4 });
  if (!o.bare) {
    // Zwei Bleche mit scharfem Grat; der Kragen steht gerade, die Achseln sind eckig ausgeschnitten
    const shellP = (m: number, a0: number): Surf => (u, v) => { const a = m + lerp(-a0, a0, u), e = Math.abs(u - 0.5) * 2; return P(a, lerp(Y(0.99 - 0.12 * e ** 3), Y(0.2 + 0.05 * e), v), 0.016 + 0.02 * bump(e, 0, 0.35) * (m ? 0.4 : 1)); };
    const front = shellP(0, 1.36), so = { skin: ['spine', 'chest'] as Skin, from: mid };
    s.plate(front, SOL.plate, { ...so, trimPaint: SOL.edge, nu: 4, nv: 2, trim: 0.075, thick: 0.014, crease: 12, hatch: 1.2 }); s.plate(shellP(PI, 1.3), SOL.plateD, { ...so, trimPaint: SOL.edge, nu: 4, nv: 2, trim: 0.08, thick: 0.012, crease: 12, hatch: 1.2 });
    if (o.sun !== false) scraped(s, front, [0.5, 0.44], [0.2, 0.3], { ...so, lift: 0.034, k: 1 });
    for (let i = 1; i >= 0; i--) s.plate((u, v) => { const a = lerp(-2.3, 2.3, u); return P(a, Y(0.24) - i * 0.066 - v * 0.085 - 0.012 * Math.cos(a), 0.016 + 0.014 * v + (1 - i) * 0.006); }, SOL.plate, { skin: ['spine', 'hips'], trimPaint: SOL.edge, nu: 6, nv: 1, trim: 0.16, from: [0, H, 0], thick: 0.011, crease: 14, hatch: 1.2 });
  }
  s.loft([[-0.03, 0.165], [-0.026, 0.182], [0.026, 0.18], [0.03, 0.163]].map(([d, r]) => ({ p: [0, H + 0.035 + d!, by * 0.35] as V3, r: [r! * w, r! * 0.84 * (1 + by * 2)] as [number, number], n: 2.5 })), SOL.hide, { skin: ['hips', 'spine'], seg: 12, flat: true, crease: 30 });
  s.plate((u, v) => [(u - 0.5) * 0.085, H + 0.035 + (0.5 - v) * 0.075, 0.152 * (1 + by * 2) + by * 0.35], SOL.brass, { skin: ['hips', 'spine'], nu: 1, nv: 1, trim: 0.24, from: [0, H, 0], thick: 0.014 });
  const pa = o.pauldrons ?? [1.12, 0.9], br = o.bracers ?? [true, true], gr = o.greaves ?? [true, true];
  s.both((sd) => {
    const i = sd > 0 ? 0 : 1; arm(s, sleeve, { r: 1.12 * (o.arms ?? 1), sleeve: 0.3 }); hand(s, o.hands ?? SOL.hideD, { k: 1.14, fat: 1.25 }); if (br[i]) bracer(s, sd > 0 ? 1.08 : 1); if (pa[i]) shoulder(s, pa[i]!, sd > 0 ? 3 : 2);
    leg(s, SOL.pad, { r: 0.96, from: 0.1 }); boot(s); if (gr[i]) greave(s);
  });
  neck(s, SOL.skin, 0.8); return { P, Y };
}
/** Das Sonnenzeichen des Königs, von ihrem Träger selbst mit der Messerspitze zerkratzt: goldener Stern, darüber blanke Schrammen */
export function scraped(s: Sculpt, fn: Surf, c: [number, number], r: [number, number], o: { skin: Skin; from?: V3; lift: number; k: number; side?: 1 | -1; n?: number }) {
  sunMark(s, { fn, skin: o.skin }, c, [r[0] * 0.56, r[1] * 0.56], SOL.sun, { star: true, n: o.n ?? 8, ray: 1.8, lift: o.lift, ...(o.from ? { from: o.from } : {}), ...(o.side ? { side: o.side } : {}) });
  const at = (x: number, y: number): [number, number] => [c[0] + x * r[0], c[1] + y * r[1]], w = 0.0135 * o.k, q = { skin: o.skin, noOcc: true, line: false, from: o.from ?? ([0, 0, -1] as V3) };
  for (const [a, b, d, m] of [[-1.05, -0.75, 0.85, 1], [-0.8, -0.15, 0.62, 0.85], [-0.25, -1.05, 1.05, 0.9]] as const) { rift(s, fn, [at(a, b), at(a + 0.42 * (d - a), b + 0.62), at(d, b + 1.3)], w * m * 1.7, SOL.ink, { ...q, lift: o.lift + 0.006 }); rift(s, fn, [at(a + 0.05, b + 0.02), at(a + 0.45 * (d - a), b + 0.6), at(d - 0.05, b + 1.24)], w * m * 0.75, SOL.scratch, { ...q, lift: o.lift + 0.01 }); }
}
/** Schulterstück aus eckig gebrochenen Lamellen */
export function shoulder(s: Sculpt, k: number, n = 3, p: Paint = SOL.plate) {
  armFrame(s, () => { for (let i = n - 1; i >= 0; i--) { const y = 0.035 - i * 0.07 * k, r = (0.132 - i * 0.012) * k; s.plate((u, v) => { const a = lerp(-1.95, 1.95, u), c = Math.cos(a), sq = 1 / Math.max(0.72, Math.max(Math.abs(c), Math.abs(Math.sin(a)))) * 0.88, e = i ? 1 : lerp(0.34, 1, v ** 0.7), fl = 1 + 0.12 * v; return [c * r * sq * e * fl - 0.012, y + (i ? 0 : 0.075 * k * (1 - v)) - v * (i ? 0.092 : 0.05) * k - 0.014 * c * v, Math.sin(a) * r * 1.06 * sq * e * fl]; }, p, { skin: i > 1 ? 'armL' : ['armL', 'shL'], trimPaint: SOL.edge, nu: 5, nv: 1, trim: i ? 0.12 : 0.15, from: [0, y - 0.07, 0], thick: 0.015, crease: 14, hatch: 1.2 - i * 0.3, inner: true }); } });
}
export function bracer(s: Sculpt, k = 1) { const L = s.rig.body.armL; foreFrame(s, () => s.plate((u, v) => { const a = lerp(-2.6, 2.6, u), r = lerp(0.074, 0.052, v) * k; return [Math.cos(a) * r, 0.01 - v * L * 0.92 + 0.035 * Math.cos(a) * (1 - v), Math.sin(a) * r * 1.05]; }, SOL.plate, { skin: 'foreL', trimPaint: SOL.edge, nu: 5, nv: 1, trim: 0.13, from: [0, -L * 0.5, 0], thick: 0.012, crease: 14, inner: true })); }
function greave(s: Sculpt) { const k = s.rig.at('shinL'); s.plate((u, v) => { const a = lerp(-1.9, 1.9, u), r = lerp(0.08, 0.057, v), g = bump(a, 0, 0.5) * 0.018; return [k[0] + Math.sin(a) * r, k[1] + 0.07 - v * 0.4 - 0.03 * Math.abs(a) * (1 - v), Math.cos(a) * r * 1.12 + g]; }, SOL.plate, { skin: 'shinL', trimPaint: SOL.edge, nu: 4, nv: 2, trim: 0.11, from: [k[0], k[1] - 0.2, 0], thick: 0.013, crease: 14, inner: true }); }
function boot(s: Sculpt) { const f = s.rig.at('footL'); s.loft([{ p: [f[0], f[1] + 0.17, -0.006], r: [0.056, 0.062] }, { p: [f[0], f[1], 0], r: [0.056, 0.072] }, { p: [f[0], 0.052, 0.045], r: [0.06, 0.118] }, { p: [f[0] + 0.004, 0.02, 0.07], r: [0.065, 0.158], n: 2.6 }, { p: [f[0] + 0.004, 0, 0.07], r: [0.062, 0.15], n: 2.6 }], SOL.hideD, { skin: ['shinL', 'footL', 'toeL'], seg: 8, flat: true, caps: 'end', crease: 40, hatch: 1.3 }); }

/** Mitte des Schädels */ export const skullOf = (s: Sculpt): V3 => { const c = s.rig.at('head'), h = s.rig.body.head; return [0, c[1] + h * 0.46, c[2]]; };
/** Kopf und alles, was darauf sitzt, etwas größer als natürlich: bleibt aus Spielhöhe lesbar */
export const headed = (s: Sculpt, k: number, fn: (P: (x: number, y: number, z: number) => V3, h: number) => void) => { const c = s.rig.at('head'), h = s.rig.body.head; about(s, [0, c[1] - 0.03, c[2] - 0.02], k, () => fn((x, y, z) => [x * h, c[1] + y * h, c[2] + z * h], h)); };
/** Totes Gesicht: straffe helle Haut, tiefe Höhlen mit fahlem Glimmen, schmaler Mund. `half` deckt Mund und Kinn ab, dort sitzt dann etwas anderes. */
export function deadFace(s: Sculpt, o: { half?: boolean; slim?: number } = {}) {
  const c = skullOf(s), k = o.slim ?? 1; s.ball([0, c[1] + 0.005, c[2] - 0.012], [0.1, 0.132, 0.112], SOL.skin, { skin: 'head', seg: 8, rows: 5 });
  const face: Surf = (u, v) => { const x = u * 2 - 1, y = lerp(0.1, -0.142, v), w = (y > -0.04 ? 0.102 : lerp(0.102, 0.05, ((-0.04 - y) / 0.102) ** 1.4)) * k, a = (x * w) / 0.105; return [Math.sin(a) * 0.105, c[1] + y, c[2] + 0.012 + Math.cos(a) * 0.108 - 1.6 * Math.max(0, y - 0.03) ** 2]; }, from: V3 = [0, c[1], c[2] - 0.2];
  const low = o.half ? 0.66 : 1; s.plate((u, v) => face(u, lerp(0.2, low, v)), SOL.face, { skin: 'head', nu: 6, nv: 5, trim: 0.05, from, thick: 0.014, raise: 0.001, hatch: 0.1, crease: 34, ridge: (u, v0) => { const v = lerp(0.2, low, v0), d = Math.abs(u - 0.5); return 0.032 * bump(d, 0, 0.075) * bump(v, 0.55, 0.14) + 0.014 * bump(v, 0.27, 0.06) - 0.014 * bump(d, 0.24, 0.12) * bump(v, 0.42, 0.08) + 0.012 * bump(d, 0.34, 0.1) * bump(v, 0.58, 0.07) - 0.014 * bump(d, 0.32, 0.12) * bump(v, 0.76, 0.09) + 0.012 * bump(d, 0, 0.16) * bump(v, 0.93, 0.07); } });
  s.both(() => { const e = face(0.745, 0.42); s.ball([e[0], e[1], e[2] + 0.009], [0.028, 0.021, 0.013], VOID, { skin: 'head', seg: 7, rows: 3, noOcc: true, line: false }); s.ball([e[0] - 0.003, e[1] - 0.001, e[2] + 0.02], [0.011, 0.01, 0.006], SOL.eye, { skin: 'head', seg: 5, rows: 3, noOcc: true, line: false }); });
  if (!o.half) { const m = [0.3, 0.5, 0.7].map((u): V3 => { const q = face(u, 0.79); return [q[0], q[1], q[2] + 0.017]; }); s.tube(m, (t) => 0.0075 * Math.sin((0.2 + 0.6 * t) * PI), VOID, { skin: 'head', seg: 4, steps: 3, noOcc: true, line: false }); }
  return face;
}
/** Haube, Krempe oder Kappe aus Höhenringen [Höhe, halbe Breite, halbe Tiefe, z] in Kopfhöhen */
export const cap = (s: Sculpt, P: (x: number, y: number, z: number) => V3, h: number, rows: number[][], p: Paint, o: { seg?: number; crease?: number; n?: number; caps?: boolean | 'start' | 'end'; hatch?: number } = {}) => s.loft(rows.map(([y, x, z, q]) => ({ p: P(0, y!, q ?? 0), r: [x! * h, z! * h] as [number, number], n: o.n ?? 2.3 })), p, { skin: 'head', seg: o.seg ?? 10, flat: true, crease: o.crease ?? 24, caps: o.caps ?? false, hatch: o.hatch ?? 1.3 });
export const CAPSULES: Capsule[] = [{ a: B.hips, b: B.chest, r: 0.15 }, { a: B.legL, b: B.shinL, r: 0.095 }, { a: B.legR, b: B.shinR, r: 0.095 }];
/** Grundhaltung: Kreuz durchgedrückt, Füße fest; das Gegenteil des gebückten Verlorenen */
export const UPRIGHT = { hip: [0, -0.03, 0] as V3, hipR: [0, -0.16, 0] as V3, spine: [0, 0.04, 0] as V3, chest: [-0.02, 0.08, 0] as V3, head: [0.02, 0.04, 0] as V3 };
export { ARM_OUT, PI, VOID, bump, lerp, about, surface, type Surf };
