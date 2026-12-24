/** Werkzeug der Wüstenfiguren: Leinen, Messing, Stroh, Ton, Sandstein und trübes Glas, Bandagen, gedörrtes Gesicht, träge Zustände (geblendet, starr, offen). */
import * as THREE from 'three';
import type { StatusId } from '../../../contracts/ids';
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { C, type Key, type Pose } from '../anim/pose';
import type { Move } from '../anim/strikes';
import type { ExtraCtx } from '../model';
import { armFrame, bone, cloth, glow, leather, metal, stone } from '../parts/body';
import { PI, VOID, bump, lerp, type Surf } from './enemies_a_util';
import { raw, ramp, seen, store } from './wardens_b_kit';

/** Farben: Leinen und Messing hell, Haut und Schatten dunkel, damit sich nichts im Sand verliert */
export const W = {
  linen: cloth('#e6dabb', '#c6b591', raw), linenD: cloth('#ab9871', '#84735a', raw), linenL: cloth('#f0e8d0', '#dccfae', { ...raw, noise: 0.12 }), dye: cloth('#3d6670', '#2c4a55', raw), dyeD: cloth('#2b4450', '#21343f', raw), umber: cloth('#5a4438', '#3f302b', raw), umberL: cloth('#80624b', '#5f4939', raw),
  dry: leather('#6b5142', '#4a3830', { ...raw, stipple: true }), dryD: leather('#46362f', '#342925', { ...raw, stipple: true }), strap: leather('#7a5636', '#573d29', raw), strapD: leather('#4b372a', '#372920', raw), wood: leather('#8e6f4a', '#6a5138', { ...raw, noise: 0.35 }), rope: leather('#cdb27c', '#a68c5c', { ...raw, noise: 0.35 }),
  brass: metal('#cf9f4a', '#a0752f', { ...raw, metal: 0.45 }), brassL: metal('#f0d490', '#d2a759', { ...raw, metal: 0.5, noise: 0.12 }), brassD: metal('#86652f', '#5e4526', { ...raw, metal: 0.35 }), straw: cloth('#e0c27a', '#b5924f', { ...raw, noise: 0.35 }), strawD: cloth('#a5834a', '#7d6239', { ...raw, noise: 0.35 }),
  clay: stone('#b86f49', '#8b4e36', raw), clayD: stone('#7f4835', '#5e362b', raw), clayL: stone('#d79a6c', '#b97750', raw), oil: { c: '#241b28', c2: '#3b2c38', raw: true, noise: 0.05, metal: 0.35 } as Paint, bone: bone('#ebdfc2', '#c9b992', { raw: true, noise: 0.12, glow: 0.26, ao: false }), boneD: bone('#c5b48e', '#998662', { raw: true, noise: 0.16 }),
  rock: stone('#a68b66', '#7d674b', { ...raw, noise: 0.32 }), rockL: stone('#c4a97e', '#977d59', { ...raw, noise: 0.25 }), rockD: stone('#66533f', '#4b3d30', { ...raw, noise: 0.3 }), sand: stone('#ecd6a4', '#d8bd86', { raw: true, noise: 0.12 }),
  glass: { c: '#6f9f99', c2: '#a9cfc4', raw: true, noise: 0.14 } as Paint, glassL: { c: '#b5dccf', c2: '#e4f3ea', raw: true, noise: 0.08, glow: 0.2 } as Paint, glassD: { c: '#42686a', c2: '#64918c', raw: true, noise: 0.14 } as Paint, silver: { c: '#cfd8d6', c2: '#f3efe0', raw: true, noise: 0.06, metal: 0.55 } as Paint,
  tq: glow('#44d8c4', 0.85, '#9df5e8'), sun: glow('#ffd58a', 0.9, '#fff0c8'), hot: glow('#fff1c6', 1, '#fffbe8'),
} satisfies Record<string, Paint>;

// ---------------------------------------------------------------- Zustände
export const has = (c: ExtraCtx, id: StatusId) => { const l = c.who?.statuses; if (l) for (const s of l) if (s.id === id) return true; return false; };
/** Werte je Figur, die ihrem Ziel weich folgen; im ersten Bild stehen sie gleich dort */
export function soft() { const all = store(() => new Map<string, number>()); return (c: ExtraCtx, key: string, want: number, up = 7, down = up): number => { const m = all(c.S), w = m.get(key); const v = w === undefined ? want : w + (want - w) * (1 - Math.exp(-(want > w ? up : down) * c.dt)); m.set(key, v); return v; }; }
/** Mischt Hände, Kopf und Rumpf zu einer Haltung hin; k 0..1 */
export function blendTo(P: Pose, k: number, to: Omit<Key, 'u'>) { if (k < 0.002) return; for (const [n, o] of PARTS) { const v = to[n]; if (v) for (let i = 0; i < v.length; i++) P[o + i] = lerp(P[o + i]!, v[i]!, k); } if (to.two !== undefined) P[C.two] = lerp(P[C.two]!, to.two, k); }
const PARTS = [['hip', C.hip], ['hipR', C.hipR], ['spine', C.spine], ['chest', C.chest], ['head', C.head], ['R', C.R], ['dR', C.dR], ['L', C.L], ['dL', C.dL], ['fR', C.fR], ['fL', C.fL]] as const;
/** Zusatzknochen aus dem Bild nehmen */ export const hide = (c: ExtraCtx, id: number, host = 2) => { c.S.p[id]!.copy(c.S.p[host]!); c.S.s[id] = 0.001; };

// ---------------------------------------------------------------- Bauteile
/** Binde um einen Schlauch: Mitte, Halbmesser quer und vorn, halbe Breite, Neigung */
export const bind = (s: Sculpt, c: V3, r: [number, number], h: number, tilt: [number, number], p: Paint, skin: Skin, seg = 8) => s.at(c, [tilt[0], 0, tilt[1]], 1, () => s.loft([[-h, 0.9], [-h * 0.8, 1.03], [h * 0.8, 1], [h, 0.88]].map(([y, k]) => ({ p: [0, y!, 0] as V3, r: [r[0] * k!, r[1] * k!] as [number, number] })), p, { skin, seg, crease: 34, flat: true, noOcc: true, hatch: 1.35 }));
/** Bandagen den linken Arm hinab, t in Armlängen; versetzt geneigt, zwei Leinentöne */
export function armWraps(s: Sculpt, ts: readonly number[], r: (t: number) => number, h = 0.034, a: Paint = W.linen, b: Paint = W.linenD) { const L = s.rig.body.armU + s.rig.body.armL, k = s.rig.body.armU / L; armFrame(s, () => ts.forEach((t, i) => bind(s, [0.002, -t * L, 0], [r(t), r(t) * 1.06], h, [i % 2 ? 0.24 : -0.18, i % 2 ? -0.22 : 0.26], i % 3 === 1 ? b : a, t < k ? 'armL' : 'foreL', 7))); }
export function legWraps(s: Sculpt, ts: readonly number[], r: (t: number) => number, h = 0.036, a: Paint = W.linen, b: Paint = W.linenD) { const q = s.rig.at('legL'), B = s.rig.body, L = B.legU + B.legL; ts.forEach((t, i) => bind(s, [q[0], q[1] - t * L, 0], [r(t), r(t) * 1.1], h, [i % 2 ? 0.2 : -0.16, i % 2 ? 0.24 : -0.2], i % 3 === 1 ? b : a, t < B.legU / L ? 'legL' : 'shinL', 7)); }
/** Lose Enden: schmale Streifen, die mit dem Glied mitgehen */
export const tail = (s: Sculpt, pts: V3[], w: number, p: Paint, skin: Skin) => { const n = pts.length - 1; s.cloth((u, v) => { const f = Math.min(n - 1e-6, v * n), i = Math.floor(f), k = f - i, a = pts[i]!, b = pts[i + 1]!, x = (u * 2 - 1) * w * (1 - 0.35 * v); return [lerp(a[0], b[0], k) + x, lerp(a[1], b[1], k), lerp(a[2], b[2], k) + 0.01 * Math.sin(v * 7 + u)]; }, p, { skin, nu: 2, nv: 4, side: 1, thick: 0.008, noOcc: true, wear: 0.2, crease: 60, hatch: 0.05 }); };
/**
 * Gedörrtes Gesicht: straffe Knochenmaske mit tiefen Höhlen. `cover` 0..1 wickelt es von unten her in Leinen; `eye` leuchtet in den Höhlen
 */
export function dryFace(s: Sculpt, o: { eye?: Paint; cover?: number; one?: boolean; k?: number } = {}): Surf {
  const q = s.rig.at('head'), h = s.rig.body.head / 0.25, c: V3 = [0, q[1] + 0.115 * h, q[2]], w0 = o.k ?? 1; s.ball([0, c[1] + 0.004, c[2] - 0.014], [0.102 * h, 0.13 * h, 0.114 * h], W.dry, { skin: 'head', seg: 8, rows: 5 });
  const face: Surf = (u, v) => { const x = u * 2 - 1, y = lerp(0.1, -0.15, v), w = (y > -0.03 ? 0.102 : lerp(0.102, 0.046, ((-0.03 - y) / 0.12) ** 1.2)) * w0, a = (x * w) / 0.105; return [Math.sin(a) * 0.105 * h, c[1] + y * h, c[2] + (0.014 + Math.cos(a) * 0.11 - 1.5 * Math.max(0, y - 0.03) ** 2 - 0.1 * Math.max(0, -0.1 - y)) * h]; }, from: V3 = [0, c[1], c[2] - 0.25];
  s.plate(face, W.bone, { skin: 'head', nu: 7, nv: 6, trim: 0.05, from, thick: 0.014, raise: 0.001, hatch: 0.1, crease: 32, ridge: (u, v) => { const d = Math.abs(u - 0.5); return 0.02 * bump(d, 0, 0.07) * bump(v, 0.5, 0.12) + 0.016 * bump(v, 0.24, 0.06) - 0.03 * bump(d, 0.24, 0.12) * bump(v, 0.4, 0.09) + 0.022 * bump(d, 0.36, 0.09) * bump(v, 0.58, 0.07) - 0.026 * bump(d, 0.34, 0.12) * bump(v, 0.78, 0.1); } });
  for (const m of o.one ? [1] : [1, -1]) { const e = face(0.5 + m * 0.24, 0.41); s.ball([e[0], e[1], e[2] + 0.004], [0.032 * h, 0.026 * h, 0.014 * h], VOID, { skin: 'head', seg: 7, rows: 3, noOcc: true, line: false }); if (o.eye) s.ball([e[0], e[1] - 0.002, e[2] + 0.016], [0.0095 * h, 0.0085 * h, 0.006 * h], o.eye, { skin: 'head', seg: 5, rows: 3, noOcc: true, line: false }); }
  if (!o.cover) { const n = face(0.5, 0.56); s.horn([[n[0], n[1] + 0.012, n[2] + 0.016], [n[0], n[1] - 0.02, n[2] + 0.012]], 0.013, VOID, { skin: 'head', seg: 4, steps: 1, noOcc: true, line: false }); for (const u of [0.36, 0.45, 0.55, 0.64]) { const a = face(u, 0.76), b = face(u, 0.86); s.tube([[a[0], a[1], a[2] + 0.013], [b[0], b[1], b[2] + 0.013]], 0.0045, VOID, { skin: 'head', seg: 3, steps: 1, noOcc: true, line: false }); } }
  else { const n = 3; for (let i = 0; i < n; i++) { const y = c[1] + lerp(-0.15, lerp(-0.1, 0.02, o.cover), i / (n - 1)) * h; bind(s, [0, y, c[2] - 0.004], [lerp(0.084, 0.118, (i + 1) / n) * h, lerp(0.1, 0.13, (i + 1) / n) * h], 0.03 * h, [i % 2 ? 0.12 : -0.1, i % 2 ? 0.16 : -0.12], i % 2 ? W.linenD : W.linen, 'head', 9); } }
  return face;
}
/** Gebranntes Zeichen des Turms: Scheibe mit Strahlen, für Schilde und Schnallen */
export const tower = (s: Sculpt, p: V3, r: number, rot: V3, skin: Skin, a: Paint = W.brassL, b: Paint = W.brassD) => s.at(p, rot, 1, () => { s.loft([{ p: [0, 0, 0], r: r }, { p: [0, 0, r * 0.2], r: r * 0.92 }], b, { skin, seg: 10, caps: 'end', crease: 30, noOcc: true }); s.loft([{ p: [0, 0, r * 0.2], r: r * 0.5 }, { p: [0, 0, r * 0.36], r: r * 0.36 }], a, { skin, seg: 8, caps: 'end', crease: 30, noOcc: true }); for (let i = 0; i < 8; i++) { const w = (i / 8) * 2 * PI, x = Math.sin(w), y = Math.cos(w); s.tube([[x * r * 0.58, y * r * 0.58, r * 0.22], [x * r * 0.88, y * r * 0.88, r * 0.22]], r * 0.07, a, { skin, seg: 3, steps: 1, noOcc: true, line: false }); } });

// ---------------------------------------------------------------- Bewegung
/** Schlüssel mit Waffenrichtungen, wie man sie sieht (−Y = Boden), auch bei gebeugter Haltung */
export const blow = (k: Key[], heft = 0.6, o: Move['o'] = {}): Move => ({ k: seen(k), o: { strike: true, gaze: 0.75, blend: 0.17, heft, ...o } });
export const deed = (k: Key[], o: Move['o'] = {}): Move => ({ k: seen(k), o: { blend: 0.2, fullBody: true, ...o } });
/** feste Dauer in Sekunden, Schlüssel in Sekunden */
export const scene = (dur: number, k: Key[], o: Move['o'] = {}): Move => ({ k: seen(k.map((q) => ({ ...q, u: q.u / dur }))), o: { phased: false, dur, fullBody: true, blend: 0.1, ...o } });
export const LAST = { fix: true, hold: true } as const;
export { PI, VOID, bump, lerp, ramp, raw, seen, store, THREE, type Surf };
