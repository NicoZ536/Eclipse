/** Waldtiere für `b_woods`: Reh, Kitz, Fuchs und Hase aus demselben Bauplan, dazu kleine Vögel. Und der Hirsch, wie er war: dasselbe Netz ohne das Kranke. */
import * as THREE from 'three';
import { quadRig, type QuadSpec } from '../../figures/anim/quad';
import type { V3 } from '../../figures/core/rig';
import { Sculpt, type Paint, type Ring, type Skin } from '../../figures/core/sculpt';
import type { ExtraCtx, FigureModel } from '../../figures/model';
import { leather } from '../../figures/parts/body';
import { Geo, SURF } from '../../geo/Geo';
import { ico, plate, tube } from '../../geo/Part';

export type BeastId = 'doe' | 'fawn' | 'fox' | 'hare';
interface Plan {
  q: QuadSpec; height: number; /** Rumpf: t, halbe Breite, Höhe über und unter der Achse */ hull: [number, number, number, number][]; /** Hals: y, z, halbe Breite, Tiefe */ neck: [number, number, number, number][];
  /** Kopf: z, y, halbe Breite, halbe Höhe */ head: [number, number, number, number][]; /** Ohr: Länge, Breite, Neigung nach außen und hinten */ ear: [number, number, number, number]; eye: V3; /** Beinstärke */ leg: number; coat: string; coat2: string; pale: string; dark: string; /** Beine unten dunkel */ socks?: boolean; hoof?: boolean; spots?: boolean; /** Rute: Radius Mitte und Farbe der Spitze */ brush?: [number, string]; gallop: number; stance?: FigureModel['stance'];
}
const DEER = (k: number, neck: number): Pick<Plan, 'q' | 'hull' | 'neck'> => ({
  q: { hipH: 0.98 * k, shH: 0.94 * k, len: 0.86 * k, hipW: 0.1 * k, shW: 0.1 * k, front: [0.32 * k, 0.33 * k, 0.25 * k], back: [0.33 * k, 0.34 * k, 0.27 * k], neckAt: [0, 0.98 * k, 0.42 * k], neck: [0, 0.4 * neck * k, 0.24 * neck * k], headOff: [0, -0.04 * k, 0.03 * k], tail: [[0, 0.98 * k, -0.5 * k], [0, 0.9 * k, -0.56 * k], [0, 0.8 * k, -0.57 * k]], tailOpt: { stiff: 0.3, gravity: 3 } },
  hull: ([[-0.14, 0.05, 0.03, 0.08], [-0.05, 0.14, 0.08, 0.17], [0.1, 0.165, 0.09, 0.2], [0.35, 0.15, 0.075, 0.2], [0.62, 0.155, 0.08, 0.25], [0.86, 0.14, 0.1, 0.25], [1.02, 0.1, 0.09, 0.19], [1.12, 0.05, 0.05, 0.09]] as [number, number, number, number][]).map(([t, a, b, c]) => [t, a * k, b * k, c * k]),
  neck: ([[0.86, 0.3, 0.1, 0.17], [1.02, 0.45, 0.08, 0.125], [1.02 + 0.2 * neck, 0.45 + 0.13 * neck, 0.058, 0.085], [1.02 + 0.36 * neck, 0.45 + 0.2 * neck, 0.054, 0.066]] as [number, number, number, number][]).map(([y, z, a, b]) => [y * k, z * k, a * k, b * k]),
});
const PLAN: Record<BeastId, Plan> = {
  doe: { ...DEER(1, 1), height: 1.6, head: [[-0.07, 0.01, 0.05, 0.06], [0, 0.035, 0.074, 0.08], [0.08, 0.025, 0.072, 0.072], [0.17, 0, 0.046, 0.05], [0.25, -0.016, 0.034, 0.036], [0.285, -0.024, 0.02, 0.02]], ear: [0.21, 0.055, 0.75, 0.25], eye: [0.066, 0.045, 0.075], leg: 1, coat: '#b0774a', coat2: '#94603a', pale: '#ecdcbc', dark: '#3a2a26', hoof: true, gallop: 0.3, stance: { hip: [0, -0.02, 0], hipR: [0, 0, 0], chest: [-0.05, 0, 0], head: [0.42, 0, 0], fR: [0, 0, 0.04], fL: [0, 0, -0.03], dR: [0, 0, -0.05], dL: [0, 0, 0.03] } },
  fawn: { ...DEER(0.62, 0.85), height: 0.95, head: [[-0.055, 0.008, 0.04, 0.05], [0, 0.028, 0.06, 0.066], [0.06, 0.02, 0.058, 0.058], [0.115, 0, 0.036, 0.04], [0.165, -0.012, 0.026, 0.028], [0.19, -0.017, 0.015, 0.016]], ear: [0.16, 0.044, 0.8, 0.2], eye: [0.053, 0.036, 0.056], leg: 0.72, coat: '#c08a58', coat2: '#a26c42', pale: '#f0e2c4', dark: '#3a2a26', hoof: true, spots: true, gallop: 0.5, stance: { hip: [0, -0.02, 0], hipR: [0, 0, 0], chest: [-0.05, 0, 0], head: [0.42, 0, 0], fR: [0, 0, 0.05], fL: [0, 0, -0.03], dR: [0, 0, -0.05], dL: [0, 0, 0.04] } },
  fox: {
    q: { hipH: 0.4, shH: 0.4, len: 0.48, hipW: 0.052, shW: 0.05, front: [0.14, 0.14, 0.08], back: [0.14, 0.13, 0.09], neckAt: [0, 0.42, 0.24], neck: [0, 0.1, 0.13], headOff: [0, -0.02, 0.02], tail: [[0, 0.4, -0.27], [0, 0.35, -0.38], [0, 0.29, -0.5], [0, 0.26, -0.62]], tailOpt: { stiff: 0.22, gravity: 2.5 } }, height: 0.62,
    hull: [[-0.1, 0.03, 0.02, 0.03], [-0.02, 0.07, 0.045, 0.07], [0.2, 0.078, 0.05, 0.08], [0.5, 0.074, 0.046, 0.085], [0.8, 0.082, 0.05, 0.105], [1.0, 0.066, 0.045, 0.085], [1.1, 0.03, 0.025, 0.04]], neck: [[0.38, 0.17, 0.062, 0.085], [0.44, 0.25, 0.056, 0.072], [0.5, 0.33, 0.05, 0.056], [0.53, 0.37, 0.046, 0.046]],
    head: [[-0.05, 0, 0.044, 0.044], [0, 0.012, 0.064, 0.054], [0.05, 0.006, 0.056, 0.046], [0.1, -0.012, 0.026, 0.024], [0.155, -0.02, 0.017, 0.016], [0.178, -0.02, 0.01, 0.01]], ear: [0.105, 0.036, 0.3, 0.05], eye: [0.046, 0.022, 0.052], leg: 0.46, coat: '#c4672c', coat2: '#a04e22', pale: '#f0e4cc', dark: '#33262a', socks: true, brush: [0.062, '#f0e4cc'], gallop: 0.7, stance: { hip: [0, -0.04, 0], hipR: [0, 0, 0], chest: [0.05, 0, 0], head: [0.12, 0, 0], fR: [0, 0, 0.05], fL: [0, 0, -0.03], dR: [0, 0, -0.05], dL: [0, 0, 0.03] },
  },
  hare: {
    q: { hipH: 0.185, shH: 0.15, len: 0.26, hipW: 0.045, shW: 0.034, front: [0.042, 0.04, 0.028], back: [0.056, 0.053, 0.036], neckAt: [0, 0.17, 0.13], neck: [0, 0.05, 0.035], headOff: [0, -0.005, 0.01], tail: [[0, 0.17, -0.16], [0, 0.18, -0.2], [0, 0.19, -0.23]], tailOpt: { stiff: 0.4, gravity: 1 } }, height: 0.44,
    hull: [[-0.12, 0.045, 0.04, 0.06], [0, 0.082, 0.075, 0.1], [0.25, 0.085, 0.08, 0.1], [0.6, 0.064, 0.05, 0.08], [0.9, 0.052, 0.04, 0.066], [1.08, 0.028, 0.026, 0.036]], neck: [[0.155, 0.085, 0.052, 0.062], [0.18, 0.12, 0.046, 0.054], [0.205, 0.145, 0.04, 0.044], [0.222, 0.165, 0.036, 0.036]],
    head: [[-0.048, 0.004, 0.036, 0.038], [0, 0.014, 0.052, 0.052], [0.044, 0.007, 0.045, 0.046], [0.084, -0.008, 0.027, 0.03], [0.104, -0.013, 0.014, 0.016]], ear: [0.235, 0.03, 0.14, 0.2], eye: [0.045, 0.02, 0.032], leg: 0.34, coat: '#a58a68', coat2: '#87705a', pale: '#ede2ca', dark: '#33282a', brush: [0.034, '#f2e8d4'], gallop: 1, stance: { hip: [0, -0.1, 0], hipR: [0, 0, 0], chest: [-0.1, 0, 0], head: [0.05, 0, 0], fR: [0, 0, 0.05], fL: [0, 0, 0.02], dR: [0, 0, 0.1], dL: [0, 0, 0.14] },
  },
};
const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t, RAW = { raw: true, noise: 0.18, stipple: true }, TRUNK: Skin = ['hips', 'spine', 'chest'];
export function beast(id: BeastId, detail: number): FigureModel {
  const B = PLAN[id], Q = B.q, rig = quadRig(Q), h = rig.at('head'), j = rig.at('jaw'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], E = B.ear, base = (g: number): V3 => P(g * B.eye[0] * 0.62, B.head[1]![1] + B.head[1]![3] * 0.72, -0.005);
  const ears = [1, -1].map((g) => rig.bone(g > 0 ? 'x_earL' : 'x_earR', 'head', base(g))), lids = [1, -1].map((g) => rig.bone(g > 0 ? 'x_lidL' : 'x_lidR', 'head', P(g * B.eye[0], B.eye[1], B.eye[2])));
  const s = new Sculpt(rig, detail), coat = leather(B.coat, B.coat2, RAW), pale = leather(B.pale, B.pale, RAW), dark = leather(B.dark, B.dark, { raw: true, noise: 0.1 }), gleam: Paint = { c: '#fff8e8', raw: true, noise: 0, ao: false };
  const axis = (t: number) => { let i = 0; while (i < B.hull.length - 2 && t > B.hull[i + 1]![0]) i++; const p = B.hull[i]!, q = B.hull[i + 1]!, f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))); return { w: lerp(p[1], q[1], f), up: lerp(p[2], q[2], f), dn: lerp(p[3], q[3], f), y: Q.hipH + (Q.shH - Q.hipH) * t }; };
  /** Rumpfhaut: a = 0 oben, ±π/2 Flanke, π Bauch */ const hide = (a: number, t: number, k = 1): V3 => { const q = axis(t); return [Math.sin(a) * q.w * k, q.y + (q.up - q.dn) / 2 + (Math.cos(a) * (q.up + q.dn) * k) / 2, Q.len * (t - 0.5)]; };
  s.loft(B.hull.map(([t, w, up, dn]): Ring => ({ p: [0, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5, Q.len * (t - 0.5)], r: [w, (up + dn) / 2], v: t, n: 2.1 })), coat, { skin: TRUNK, seg: 16, crease: 70, caps: true, hatch: 0.1 });
  s.cloth((u, v) => hide(PI + (u - 0.5) * 1.5, lerp(1.04, 0.02, v), 1.02), pale, { skin: TRUNK, nu: 6, nv: 10, from: [0, Q.hipH, 0], thick: 0.003, noOcc: true, line: false });
  s.loft(B.neck.map(([y, z, w, r]): Ring => ({ p: [0, y, z], r: [w, r] })), coat, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 13, crease: 70, hatch: 0.1 });
  s.cloth((u, v) => { const f = v * 2.98, i = Math.floor(f), k = f - i, a = B.neck[i]!, b = B.neck[Math.min(3, i + 1)]!, an = (u - 0.5) * 1.7, w = lerp(a[2], b[2], k) * 1.05, r = lerp(a[3], b[3], k) * 1.05; return [Math.sin(an) * w, lerp(a[0], b[0], k) - Math.cos(an) * r * 0.55, lerp(a[1], b[1], k) + Math.cos(an) * r * 0.84]; }, pale, { skin: ['chest', 'neck', 'neck2', 'head'], nu: 5, nv: 8, from: [0, B.neck[1]![0], B.neck[1]![1]], thick: 0.003, noOcc: true, line: false });
  if (B.spots) s.both((g) => { for (let i = 0; i < 13; i++) { const p = hide(0.35 + 0.33 * (i % 4), 0.08 + 0.066 * i, 1.0); s.ball([p[0], p[1], p[2]], [0.009, 0.013, 0.013], pale, { skin: TRUNK, seg: 6, rows: 4, noOcc: true, line: false }); } void g; });
  // Beine: schlank, Sprunggelenk sichtbar, unten Hufe oder Pfoten
  s.both(() => { for (const [n, L, front] of [['frontL', Q.front, true], ['backL', Q.back, false]] as const) {
    const a = rig.at(n + 'U'), y = (d: number) => a[1] - d, U = L[0], M = U + L[1], F = M + L[2], sk: Skin = [n + 'U', n + 'M', n + 'F'], q = B.leg;
    const st: [number, number, number][] = front ? [[-0.05 * q, 0.07, 0], [U * 0.35, 0.072, 0], [U * 0.85, 0.042, 0], [U + 0.03 * q, 0.04, 0.004], [U + 0.16 * q, 0.027, 0], [M - 0.03 * q, 0.029, 0], [M + 0.04 * q, 0.024, 0], [F - 0.07 * q, 0.021, 0.004], [F - 0.035 * q, 0.027, 0.008]] : [[-0.05 * q, 0.085, 0], [U * 0.3, 0.105, 0.012], [U * 0.8, 0.062, 0.006], [U + 0.05 * q, 0.043, -0.01], [M - 0.05 * q, 0.03, -0.014], [M + 0.02 * q, 0.034, -0.008], [M + 0.08 * q, 0.025, 0], [F - 0.07 * q, 0.021, 0.002], [F - 0.035 * q, 0.027, 0.008]];
    s.loft(st.map(([d, r, z]): Ring => ({ p: [a[0] * (d < 0 ? 0.85 : 1), y(d), a[2] + z * q], r: [r * 0.84 * q, r * 1.2 * q] })), coat, { skin: sk, seg: 10, crease: 70, flat: true, caps: 'start', hatch: 0.1 });
    if (B.socks) s.loft([[M - 0.06, 0.03], [M + 0.02, 0.034], [F - 0.05 * q, 0.03], [F - 0.02 * q, 0.032]].map(([d, r]): Ring => ({ p: [a[0], y(d!), a[2]], r: [r! * 0.9 * q, r! * 1.24 * q] })), dark, { skin: sk, seg: 9, crease: 70, flat: true, noOcc: true });
    if (B.hoof) s.loft([[F - 0.04 * q, 0.026, 0.008], [F - 0.02 * q, 0.034, 0.012], [F + 0.02 * q, 0.04, 0.018]].map(([d, r, z]): Ring => ({ p: [a[0], y(d!), a[2] + z! * q], r: [r! * q, r! * 1.25 * q] })), dark, { skin: n + 'F', seg: 9, caps: true, flat: true, crease: 34 });
    else s.loft([{ p: [a[0], y(F) + 0.028 * q, a[2] - 0.03 * q], r: [0.032 * q, 0.026 * q] }, { p: [a[0], y(F) + 0.03 * q, a[2] + 0.03 * q], r: [0.042 * q, 0.034 * q] }, { p: [a[0], y(F) + 0.02 * q, a[2] + (front ? 0.075 : 0.1) * q], r: [0.034 * q, 0.022 * q] }], B.socks ? dark : pale, { skin: n + 'F', seg: 8, caps: true, crease: 60 });
  } });
  // Kopf: Schädel, helle Schnauze, Nase, große dunkle Augen mit Lid
  const H = B.head, last = H[H.length - 1]!; s.loft(H.map(([z, y, w, r]): Ring => ({ p: P(0, y, z), r: [w, r], n: 2.15 })), coat, { skin: 'head', seg: 14, caps: true, crease: 65, hatch: 0.1 });
  s.loft(H.slice(-3).map(([z, y, w, r]): Ring => ({ p: P(0, y - r * 0.32, z - 0.002), r: [w * 1.05, r * 0.8], n: 2.1 })), pale, { skin: 'head', seg: 12, caps: true, crease: 65, noOcc: true, line: false }); s.ball(P(0, last[1] + last[3] * 0.35, last[0]), [last[2] * 1.1, last[3] * 0.8, last[2] * 0.7], dark, { skin: 'head', seg: 9, rows: 6, noOcc: true, line: false });
  { const J = (z: number, y: number, w: number, r: number): Ring => ({ p: [0, j[1] + y, j[2] + z], r: [w, r] }), a = H[2]!, b = H[H.length - 2]!; s.loft([J(-0.01, a[1] - a[3] * 0.55 + (h[1] - j[1]), a[2] * 0.62, a[3] * 0.35), J((b[0] - 0.01) * 0.6, b[1] - b[3] * 1.0 + (h[1] - j[1]), b[2] * 0.95, b[3] * 0.4), J(b[0] - 0.012, b[1] - b[3] * 0.85 + (h[1] - j[1]), b[2] * 0.7, b[3] * 0.35)], pale, { skin: 'jaw', seg: 8, caps: true, crease: 65 }); }
  s.both((g) => {
    const e = B.eye, r = H[1]![2] * 0.24, lid = g > 0 ? 'x_lidL' : 'x_lidR', ear = g > 0 ? 'x_earL' : 'x_earR', b = base(1), out = E[2], back = E[3];
    s.ball(P(e[0] * 0.93, e[1], e[2]), [r * 0.75, r * 1.25, r * 1.35], pale, { skin: 'head', seg: 9, rows: 6, noOcc: true, line: false }); s.ball(P(e[0], e[1], e[2]), [r * 0.72, r, r * 1.1], dark, { skin: 'head', seg: 10, rows: 7, noOcc: true, line: false }); s.ball(P(e[0] + r * 0.62, e[1] + r * 0.42, e[2] + r * 0.35), [r * 0.2, r * 0.24, r * 0.24], gleam, { skin: 'head', seg: 6, rows: 4, noOcc: true, line: false });
    s.ball(P(e[0], e[1], e[2]), [r * 0.95, r * 1.18, r * 1.3], coat, { skin: lid, seg: 9, rows: 6, noOcc: true, line: false });
    const at = (k: number, f = 0): V3 => [b[0] + Math.sin(out) * E[0] * k, b[1] + Math.cos(out) * Math.cos(back) * E[0] * k, b[2] - Math.sin(back) * E[0] * k + f];
    s.loft([[0, 0.55], [0.25, 0.95], [0.55, 1], [0.82, 0.62], [1, 0.1]].map(([k, w]): Ring => ({ p: at(k!), r: [E[1] * w!, E[1] * 0.34 * w!] })), coat, { skin: ear, seg: 9, caps: true, crease: 60 }); s.loft([[0.1, 0.4], [0.35, 0.72], [0.62, 0.7], [0.88, 0.25]].map(([k, w]): Ring => ({ p: at(k!, E[1] * 0.2), r: [E[1] * w!, E[1] * 0.22 * w!] })), pale, { skin: ear, seg: 8, caps: true, crease: 60, noOcc: true, line: false });
  });
  const tail = Q.tail!, tk: Skin = ['hips', 'tail0', 'tail1', 'tail2'].filter((n) => rig.has(n)); if (B.brush) { const [r, tip] = B.brush, end = leather(tip, tip, RAW); s.tube(tail, (t) => r * (0.35 + 0.75 * Math.sin(Math.min(1, t * 1.15) * PI * 0.8)), coat, { skin: tk, seg: 10, steps: 9, caps: true, hatch: 0.1 }); s.ball(tail[tail.length - 1]!, [r * 0.62, r * 0.62, r * 0.9], end, { skin: tk[tk.length - 1]!, seg: 9, rows: 6, noOcc: true, line: false }); } else { s.tube(tail, 0.03 * B.leg, coat, { skin: tk, seg: 8, steps: 5, caps: true }); s.ball([0, tail[1]![1], tail[1]![2] - 0.012 * B.leg], [0.036 * B.leg, 0.07 * B.leg, 0.022 * B.leg], pale, { skin: tk[1]!, seg: 9, rows: 6, noOcc: true, line: false }); }
  const q = new THREE.Quaternion(), e = new THREE.Euler(), seed = id.length * 1.7;
  return {
    key: 'film_' + id, geometry: s.finish({ aoReach: 0.2 }), rig, style: 'claw', height: B.height, bound: B.height, tip: [0, 0, 0.1], quad: { spec: Q, gallop: B.gallop, heavy: 0, fold: 0.8 }, wind: 0.3, ...(B.stance ? { stance: B.stance } : {}),
    // Ohren spielen einzeln, Lidschlag; das Netz der Lider liegt über dem Auge und wird sonst eingezogen
    extra: (c: ExtraCtx) => { const t = c.t + seed, S = c.S, run = c.speed; for (const [i, g] of [[0, 1], [1, -1]] as const) { const flick = 0.4 * Math.max(0, Math.sin(t * (g > 0 ? 1.3 : 1.13) + i * 2)) ** 20 * Math.sin(t * 38); S.q[ears[i]!]!.multiply(q.setFromEuler(e.set(-0.5 * run + flick * 0.5, g * 0.35 * Math.sin(t * 0.7 + i * 2.6), g * (flick + 0.1)))); const b = t % 3.7, shut = b < 0.18 ? Math.sin((b / 0.18) * PI) : 0; S.s[lids[i]!] = Math.max(0.02, shut); } },
  };
}

/** Der Hirsch, bevor er krank wurde: dasselbe Netz, das Türkis wird Moos, die Knochenmaske Fell, nichts leuchtet. Eigene Fassung des Netzes, gehört der Bühne. */
export function healthyStag(sick: FigureModel): FigureModel {
  const g = sick.geometry.clone(), col = g.getAttribute('color') as THREE.BufferAttribute, mat = g.getAttribute('aMat') as THREE.BufferAttribute, ix = g.getAttribute('skinIndex'), at = g.getAttribute('position'), names = sick.rig.names, c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }, moss = new THREE.Color('#62794b'), fur = new THREE.Color('#a87c54'), pale = new THREE.Color('#d9bf98'), hip = new THREE.Color('#685246'), h = sick.rig.at('head');
  for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).getHSL(hsl); const n = names[ix.getX(i)]!, head = n === 'head' || n === 'jaw', y = at.getY(i) - h[1], z = at.getZ(i) - h[2];
    if (hsl.h > 0.38 && hsl.h < 0.56 && hsl.s > 0.12) { c.copy(head ? pale : moss).multiplyScalar(0.85 + 0.3 * hsl.l); mat.setX(i, 0); } else if (hsl.l > 0.62 && hsl.s < 0.75) { if (!head) c.copy(hip); else if (y < 0.12 && z > 0) c.copy(z > 0.3 ? pale : fur).multiplyScalar(0.8 + 0.25 * hsl.l); mat.setX(i, 0); } else continue; col.setXYZ(i, c.r, c.g, c.b); }
  return { ...sick, key: 'film_stag', geometry: g, worn: 0 };
}

/** Ein Soldat, als er noch lebte: Gesicht statt Totenmaske, dunkle Augen ohne Schein. Eigene Fassung des Netzes, gehört der Bühne. */
export function living(dead: FigureModel, skin = '#c08e6c'): FigureModel {
  const g = dead.geometry.clone(), col = g.getAttribute('color') as THREE.BufferAttribute, mat = g.getAttribute('aMat') as THREE.BufferAttribute, ix = g.getAttribute('skinIndex'), names = dead.rig.names, c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }, flesh = new THREE.Color(skin), at = g.getAttribute('position'), h = dead.rig.at('head'), H = dead.rig.body.head;
  for (let i = 0; i < col.count; i++) { if (names[ix.getX(i)] !== 'head') continue; c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).getHSL(hsl); const front = at.getZ(i) - h[2] > H * 0.12 && at.getY(i) - h[1] < H * 0.78; if (hsl.h > 0.68 && hsl.h < 0.84 && hsl.s > 0.35) { c.set('#2b1d1c'); mat.setX(i, 0); } else if (front && hsl.l > 0.55 && hsl.h < 0.25) c.copy(flesh).multiplyScalar(0.75 + 0.35 * hsl.l); else continue; col.setXYZ(i, c.r, c.g, c.b); }
  return { ...dead, geometry: g, worn: 0 };
}

/** Ein kleiner Vogel aus drei Teilen; `pose(k)`: Flügel angelegt (0) oder im Schlag */
export function birdGeo(tint: string): { body: Geo; wing: Geo } {
  const body = new Geo(3), wing = new Geo(4), c = { c: tint, lo: '#4a3a34', surf: SURF.plain, smooth: true, vivid: true }; body.add(ico(1, 2).scale(0.034, 0.034, 0.055), c); body.add(ico(1, 2).scale(0.024, 0.024, 0.026).move(0, 0.03, 0.045), c); body.add(ico(1, 1).scale(0.026, 0.024, 0.036).move(0, -0.012, 0.018), { c: '#ead9b8', surf: SURF.plain, smooth: true }); body.add(tube([[0, 0.03, 0.066], [0, 0.027, 0.086]], [0.008, 0.001], 5), { c: '#d9953f', surf: SURF.plain, vivid: true });
  for (const x of [-1, 1]) body.add(ico(0.0045, 1).move(x * 0.019, 0.037, 0.058), { c: '#1c1420', surf: SURF.plain }); body.add(plate([[-0.012, 0], [0.012, 0], [0.018, 0.075], [-0.018, 0.075]], 0.005, 0.001).rotX(-PI / 2 - 0.15).move(0, 0.002, -0.04), { c: '#6a5446', surf: SURF.plain }); for (const x of [-1, 1]) body.add(tube([[x * 0.012, -0.03, 0], [x * 0.013, -0.056, 0.006]], [0.003, 0.003], 4), { c: '#b0743a', surf: SURF.plain });
  wing.add(plate([[0, -0.03], [0.03, -0.034], [0.085, -0.02], [0.1, 0], [0.06, 0.022], [0, 0.026]], 0.006, 0.002).rotX(PI / 2), { ...c, lo: '#3a2c2a' }); return { body, wing };
}
