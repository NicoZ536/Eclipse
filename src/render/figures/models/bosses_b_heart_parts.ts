/** Einzelteile des Herzens der Eclipse: zerteilbare schwarze Sonne, schlagendes Kristallherz, dreigeteilte Maske, Arme aus schwarzem Glas. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { armFrame, bone, foreFrame, glow, handFrame, metal, shell } from '../parts/body';
import { PI, hash, jag, lerp, onto, relic, type Fn } from './bosses_b_parts';

const raw = { raw: true } as const;
export const GLASS = metal('#75649f', '#463a6c', { ...raw, metal: 0.8, noise: 0.08 }), DEEP = metal('#4a3f70', '#62558c', { ...raw, metal: 0.7, noise: 0.08 }),  VOID: Paint = { c: '#150f22', raw: true, noise: 0.05 };
/** Schollen der Sonne: vorn dunkel hinter der Gestalt, hinten eine Stufe heller, zum Rand hin aufgelichtet */
const SUN_F: Paint = { c: '#332a4c', c2: '#5c5080', raw: true, noise: 0.3, ao: false }, SUN_B: Paint = { c: '#463a66', c2: '#8a7bb0', raw: true, noise: 0.35, ao: false };
export const GOLD = metal('#dcaa4c', '#f8dc92', { ...raw, noise: 0.12 }), EDGE = metal('#eac06a', '#b48a48', { ...raw, noise: 0.15 }), PORCELAIN = bone('#fff6e2', '#d6c4b8', { ...raw, noise: 0.06 });
export const SEAM = glow('#e0a83c', 0.6, '#ffd58a'), CORE = glow('#b838d8', 0.62, '#ffbe55'), VIOLET = glow('#a23cf0', 0.75, '#d065ff');

/** Glassplitter: kantiger, einseitig zulaufender Span entlang einer Kurve. */
export const shard = (s: Sculpt, pts: V3[], r: number, p: Paint, skin: Skin, flat = 0.45) => s.horn(pts, r, p, { skin, seg: 4, steps: Math.max(2, pts.length), flat, crease: 12, taper: 1.7 });

/** Öffnung in der Sonnenmitte (Anteil des Radius), darin sitzt der Herzschein */
const HOLE = 0.23;
/** Schwarze Sonne in der XY-Ebene, in Tortenstücke zerteilt: konzentrische Schollen in versetzter Höhe, Gravurstrahlen, offene Mitte; jedes Stück trägt seinen Teil des Goldreifs und Strahlenkranzes. */
export function blackSun(s: Sculpt, c: V3, R: number, cuts: number[], bones: string[], core: string) {
  const mid: V3 = [0.09 * R, -0.12 * R, 0], pt = (a: number, k: number, z: number): V3 => [c[0] + lerp(mid[0], Math.sin(a) * R, k), c[1] + lerp(mid[1], Math.cos(a) * R, k), c[2] + z];
  bones.forEach((skin, q) => {
    const a0 = cuts[q]!, a1 = cuts[q + 1]!, m = Math.max(3, s.seg(Math.round((a1 - a0) * 4.2))), rad = [HOLE, 0.42, 0.6, 0.8, 0.97].map((k, i) => (i > 0 && i < 4 ? k + 0.09 * (hash(q * 4 + i) - 0.5) : k)), wob = (e: number, k: number) => (hash(e * 5.3 + k * 9) - 0.5) * (0.12 / Math.max(0.2, k)) * (k > 0.1 && k < 0.9 ? 1 : 0), at = (t: number, k: number) => lerp(a0 + wob(q, k), a1 + wob((q + 1) % bones.length, k), t), ang = (i: number, k: number) => at(i / m, k);
    for (const sd of [1, -1] as const) s.later(() => {
      const bed = s.begin({ skin, crease: 20 }), id = [rad[0]!, 0.97].map((k) => Array.from({ length: m + 1 }, (_, i) => s.vert(pt(ang(i, k), k, sd * 1e-4), VOID, skin, 0, 0)));
      for (let i = 0; i < m; i++) { const [a, b, d, e] = [id[0]![i]!, id[0]![i + 1]!, id[1]![i + 1]!, id[1]![i]!]; if (sd > 0) s.quad(a, b, d, e); else s.quad(a, e, d, b); } s.end(bed);
      // Schollen: je Ring anders geteilt, jede mit eigener Höhe und Linienrichtung (Strahl oder Bogen)
      for (let j = 0; j + 1 < rad.length; j++) {
        const k0 = rad[j]! + 0.012, k1 = rad[j + 1]! - 0.012, n = Math.max(1, Math.round((a1 - a0) * [1.1, 1.5, 2.2, 1.6][j]!)), joint = (i: number) => (i <= 0 ? 0 : i >= n ? 1 : (i + 0.5 * (hash(q * 7 + j * 3 + i) - 0.5)) / n);
        for (let i = 0; i < n; i++) {
          const t0 = joint(i) + 0.012, t1 = joint(i + 1) - 0.012, h = 0.026 + 0.034 * hash(i * 3 + j * 11 + q * 5 + (sd > 0 ? 0 : 40)), tone = 0.78 + 0.4 * hash(i + j * 5 + q * 9), ray = j % 2 === 0, N = 3, p = sd > 0 ? SUN_F : SUN_B;
          const part = s.begin({ skin, crease: 12 }), v = (t: number, k: number, z: number, sh: number) => s.vert(pt(at(t, k), k, sd * z), p, skin, t, k ** 2, sh, [k * R * 1.2, at(t, k) * R * 0.8, ray ? 0.0 : PI / 2]);
          for (let e = 0; e < N; e++) {
            const ta = lerp(t0, t1, e / N), tb = lerp(t0, t1, (e + 1) / N), sq = (a: number, b: number, d: number, f: number) => { if (sd > 0) s.quad(a, b, d, f); else s.quad(a, f, d, b); }, b0 = k0 + 0.02, b1 = k1 - 0.02;
            sq(v(ta, b0, h, tone), v(tb, b0, h, tone), v(tb, b1, h, tone), v(ta, b1, h, tone)); sq(v(ta, b1, h, tone * 1.2), v(tb, b1, h, tone * 1.2), v(tb, k1, 0.01, 1.2), v(ta, k1, 0.01, 1.2)); sq(v(ta, k0, 0.01, 0.6), v(tb, k0, 0.01, 0.6), v(tb, b0, h, 0.7), v(ta, b0, h, 0.7));
            if (!e) sq(v(t0 - 0.01, k0, 0.01, 0.6), v(ta, b0, h, 0.7), v(ta, b1, h, 0.7), v(t0 - 0.01, k1, 0.01, 0.6)); if (e === N - 1) sq(v(tb, b0, h, 1.1), v(t1 + 0.01, k0, 0.01, 1), v(t1 + 0.01, k1, 0.01, 1), v(tb, b1, h, 1.1));
          }
          s.end(part);
        }
      }
    });
    // zerbrochener Goldrand der Öffnung
    s.loft(Array.from({ length: 5 }, (_, i) => ({ p: pt(at(lerp(0.03, 0.97, i / 4), HOLE), HOLE - 0.01, -0.02), r: [0.02 * (0.7 + 0.6 * hash(i + q)), 0.05] as [number, number], n: 3 })), GOLD, { skin, seg: 4, crease: 20, caps: true, noOcc: true });
    const wall = s.begin({ skin, noOcc: true, line: false, crease: 5 }); for (const i of [0, m]) for (const back of [false, true]) for (let j = 0; j + 1 < rad.length; j++) { const v = [[j, 1], [j + 1, 1], [j + 1, -1], [j, -1]].map(([r, z]) => s.vert(pt(ang(i, rad[r!]!), rad[r!]!, z! * 0.05), SEAM, skin)); if (!!i !== back) s.quad(v[3]!, v[2]!, v[1]!, v[0]!); else s.quad(v[0]!, v[1]!, v[2]!, v[3]!); } s.end(wall); // Bruchflächen glimmen; sie ragen über die Schollen, beide Seiten sind zu sehen
    for (const sd of [1, -1]) s.tube(rad.map((k) => pt(ang(0, k), k, sd * 0.056)), (v) => 0.026 * (1 - 0.35 * v), SEAM, { skin, seg: 4, steps: 5, noOcc: true, line: false }); // Goldnaht im Sprung
    const arc = (k: number, w: number, z: number, p: Paint) => s.loft(Array.from({ length: m + 1 }, (_, i) => ({ p: pt(ang(i, 1) + (i ? 0 : 0.012) - (i === m ? 0.012 : 0), k, z), r: [w * 0.8, w] as [number, number], n: 3 })), p, { skin, seg: 5, crease: 30, caps: true, noOcc: true });
    arc(1, 0.056, 0, GOLD); for (const z of [0.05, -0.05]) arc(0.975, 0.012, z, EDGE);
    // Strahlen: flammig gebogen, im Wechsel lang und kurz
    const n = Math.round((a1 - a0) / 0.196); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, (i + 0.5) / n), big = (i + q) % 2 === 0, l = big ? 0.3 + 0.16 * hash(i + q * 7) : 0.13 + 0.05 * hash(i), bend = big ? 0.13 : -0.06, k = (d: number) => 1 + d / R; s.horn([pt(a, 1, 0), pt(a + bend * 0.55, k(l * 0.45), 0), pt(a + bend * 0.4, k(l * 0.75), 0), pt(a + bend, k(l), 0)], big ? 0.082 : 0.054, big ? { ...GOLD, c2: '#ffdf9c' } : GOLD, { skin, seg: 4, steps: big ? 4 : 2, flat: 0.35, noOcc: true, taper: 1.3 }); }
  });
  // Herzschein in der Öffnung: Kristallkern mit dunklen Klauen, Goldstrahlen laufen über die Schollen aus
  const o: V3 = [c[0] + mid[0], c[1] + mid[1], c[2] - 0.03]; s.at(o, [0.1, PI, 0.3], 1, () => {
    s.loft([{ p: [0.01, -0.2, 0], r: 0.01 }, { p: [0, -0.1, 0], r: [0.1, 0.06] }, { p: [0, 0.02, 0], r: [0.155, 0.085] }, { p: [0, 0.11, 0], r: [0.12, 0.07] }, { p: [0.02, 0.19, 0], r: 0.01 }], CORE, { skin: core, seg: 8, caps: true, crease: 8, noOcc: true });
    s.loft([{ p: [0, 0, 0.0], r: 0.19 }, { p: [0, 0, -0.06], r: 0.17 }, { p: [0, 0, -0.1], r: 0.11 }, { p: [0, 0, -0.125], r: 0.02 }], VOID, { skin: core, seg: 10, caps: true, crease: 20, noOcc: true }); // Rückwand: von vorn bleibt die Mitte schwarz
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4, x = Math.sin(a), y = Math.cos(a); s.horn([[x * 0.2, y * 0.2, -0.02], [x * 0.15, y * 0.15, 0.07], [x * 0.06, y * 0.07, 0.11 - 0.02 * (i % 2)]], 0.034, i === 2 ? VIOLET : GLASS, { skin: core, seg: 4, steps: 3, crease: 12, noOcc: true }); }
  });
}

/** Schlagendes Herz: schiefer Kristallkörper, umklammert von dunklen Splittern, an Goldadern aufgehängt. */
export function crystalHeart(s: Sculpt, c: V3, beat: string, halo: string, host: Skin) {
  s.at(c, [0.1, 0, 0.26], 1.3, () => s.loft([{ p: [0.01, -0.2, 0], r: 0.01 }, { p: [0, -0.09, 0], r: [0.085, 0.07] }, { p: [0, 0.03, 0.005], r: [0.135, 0.1] }, { p: [0.005, 0.1, 0], r: [0.115, 0.085] }, { p: [0.03, 0.15, 0], r: [0.05, 0.045] }], CORE, { skin: halo, seg: 8, caps: true, crease: 8, noOcc: true }));
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.5, y = 0.75 - i * 0.19, r = Math.sqrt(Math.max(0, 1 - y * y)), d: V3 = [Math.sin(a) * r, y, Math.cos(a) * r], front = d[2] > 0.55 && Math.abs(y) < 0.5; if (front) continue; const l = 0.12 + 0.09 * hash(i + 3); onto(s, [c[0] + d[0] * 0.09, c[1] + d[1] * 0.11, c[2] + d[2] * 0.065], d, i, () => s.loft([{ p: [0, -0.02, 0], r: 0.05 }, { p: [0, l * 0.45, 0], r: 0.045 }, { p: [0, l, 0], r: 0.003 }], i % 3 === 0 ? VIOLET : DEEP, { skin: beat, seg: 5, crease: 8, noOcc: true })); }
  s.crack((u, v) => [c[0] + (u - 0.5) * 0.24, c[1] + (0.5 - v) * 0.34, c[2] + 0.13 - (u - 0.5) ** 2 * 0.25], [[0.62, 0.1], [0.45, 0.35], [0.58, 0.52], [0.42, 0.8]], 0.026, VIOLET, { skin: halo, side: 1, lift: 0.012 });
  for (const [x, y, z] of [[0.24, 0.17, -0.06], [-0.24, 0.15, -0.06], [0.19, -0.2, -0.08], [-0.18, -0.21, -0.08], [0.03, 0.29, -0.08]] as V3[]) s.tube([[c[0] + x, c[1] + y, c[2] + z - 0.06], [c[0] + x * 0.62, c[1] + y * 0.5, c[2] + z], [c[0] + x * 0.3, c[1] + y * 0.36, c[2]]], (t) => 0.034 * (1 - t * 0.35), GOLD, { skin: host, seg: 5, steps: 4, noOcc: true });
}

/** Gesichtslose Porzellanmaske aus drei Stücken; dahinter Leere mit einem senkrechten Lichtspalt. */
export function facelessMask(s: Sculpt, names: [string, string, string]) {
  const hd = s.rig.at('head'), H = s.rig.body.head, cy = hd[1] + H * 0.5, cz = hd[2] + 0.02, from: V3 = [0, cy, cz - 0.05];
  s.loft([-0.62, -0.4, -0.05, 0.28, 0.52, 0.64].map((t) => ({ p: [0, cy + t * H, cz - 0.02] as V3, r: [0.33 * H * Math.sqrt(1 - (t / 0.7) ** 2), 0.36 * H * Math.sqrt(1 - (t / 0.7) ** 2)] as [number, number] })), VOID, { skin: 'head', seg: 9, caps: true, flat: true });
  s.gem([0, cy + 0.02, cz + 0.33 * H], 0.05, 0.13, CORE, { skin: 'head', seg: 5, noOcc: true });
  const fn = (a0: number, a1: number, t0 = 0.76, t1 = -0.86, g = 1): Fn => (u, v) => { const t = lerp(t0, t1, v), a = lerp(a0, a1, u), w = Math.sqrt(Math.max(0, 1 - Math.abs((t - 0.12) / (t > 0.12 ? 0.66 : 1.0)) ** 2.2)), f = Math.max(0, Math.cos(a)); return [Math.sin(a) * 0.45 * H * w * g, cy + t * H, cz + (Math.cos(a) * 0.42 + 0.13 * f ** 5 * (1 - 0.5 * Math.abs(t))) * H * w ** 0.6 * g]; }, o = { from, nv: 6, edge: { ...PORCELAIN, c: '#cbbdaa', c2: '#a8968c' }, thick: 0.016, inner: true, hatch: 1.5 };
  const mL = relic(s, fn(-0.04, 1.5), PORCELAIN, { ...o, skin: names[0], nu: 5, cut: { u0: jag(11, 0.07, 6) } }), mR = relic(s, fn(0.14, -1.5, 0.76, -0.86, 0.97), PORCELAIN, { ...o, skin: names[1], nu: 5, cut: { u0: jag(5, 0.04, 6), v0: (u) => 0.26 * Math.max(0, 1 - u * 1.7) } });
  relic(s, fn(-0.85, 0.05, 0.77, 0.16, 1.0), PORCELAIN, { ...o, skin: names[2], nu: 3, nv: 3, cut: { v1: (u) => 0.42 * (1 - u), u1: jag(3, 0.06, 3) } });
  s.crack(mL, [[0.04, 0.5], [0.24, 0.55], [0.36, 0.7], [0.62, 0.74], [0.7, 0.92]], 0.03, SEAM, { skin: names[0], from, lift: 0.021 }); s.crack(mR, [[0.05, 0.68], [0.36, 0.62], [0.58, 0.72], [0.95, 0.66]], 0.026, SEAM, { skin: names[1], from, lift: 0.021 }); s.crack(mL, [[0.3, 0.02], [0.36, 0.2], [0.24, 0.34]], 0.02, SEAM, { skin: names[0], from, lift: 0.021 });
  const mid = fn(-1.5, 1.5), seam = ([[0.5, 0.3], [0.485, 0.44], [0.515, 0.55], [0.49, 0.7], [0.505, 0.86]] as const).map(([u, v]): V3 => { const q = mid(u, v); return [q[0], q[1], q[2] + 0.02]; }); s.tube(seam, (t) => 0.018 * (1 - t * 0.4), SEAM, { skin: names[0], seg: 4, steps: 7, noOcc: true, line: false }); // Mittelnaht
  // Haube aus Glas mit goldenem Rand
  s.plate((u, v) => { const a = lerp(1.25, 2 * PI - 1.25, u), t = lerp(0.855, -0.66, v ** 1.3), w = Math.sqrt(Math.max(0, 1 - (t / 0.86) ** 2)); return [Math.sin(a) * 0.47 * H * w, cy + t * H, cz + Math.cos(a) * 0.54 * H * w - v * 0.05]; }, GLASS, { skin: 'head', trimPaint: GOLD, nu: 8, nv: 4, trim: 0.08, from: [0, cy, cz], thick: 0.018 });
}

/** Überlanger Arm aus schwarzem Glas (links gezeichnet): Schuppen, goldener Ellbogen, gespreizte Klaue. */
export function glassArm(s: Sculpt, side: 1 | -1) {
  const U = s.rig.body.armU, L = s.rig.body.armL;
  armFrame(s, () => {
    s.loft(([[-0.03, 0.02, 0.055, 0.06], [0, -0.06, 0.082, 0.085], [0, -U * 0.45, 0.066, 0.07], [0, -U * 0.92, 0.046, 0.05], [0, -U, 0.052, 0.056], [0, -U - L * 0.2, 0.066, 0.072], [0, -U - L * 0.6, 0.048, 0.052], [0, -U - L, 0.034, 0.038]] as const).map(([x, y, a, b]) => ({ p: [x, y, 0] as V3, r: [a * 1.35, b * 1.35] as [number, number] })), DEEP, { skin: ['shL', 'armL', 'foreL'], seg: 7, crease: 24, caps: true });
    for (let i = 1; i < 3; i++) relic(s, (u, v) => { const a = lerp(-1.6, 1.6, u), r = 0.14 - i * 0.012 + 0.035 * v; return [Math.cos(a) * r - 0.005, 0.02 - i * 0.13 - v * 0.19 * (1 - 0.45 * Math.abs(u - 0.5) * 2), Math.sin(a) * r]; }, GLASS, { skin: 'armL', from: [-0.03, -0.1 - i * 0.12, 0], nu: 5, nv: 2, edge: EDGE, thick: 0.014 });
    s.plate(shell([0, -U, -0.01], [0.08, 0.085, 0.08], PI - 1.3, PI + 1.3, -0.95, 0.95), GOLD, { skin: ['armL', 'foreL'], nu: 4, nv: 3, trim: 0.18, from: [0, -U, 0], thick: 0.014 }); shard(s, [[0, -U + 0.02, -0.06], [0.03, -U + 0.13, -0.2], [0.04, -U + 0.3, -0.3]], 0.05, GLASS, 'foreL', 0.6);
  });
  foreFrame(s, () => { const f = relic(s, (u, v) => { const a = lerp(-1.9, 1.9, u), r = lerp(0.12, 0.078, v); return [Math.cos(a) * r, -L * lerp(0.08, 0.94, v) + 0.06 * Math.cos(a) * (1 - v), Math.sin(a) * r * 1.05]; }, GLASS, { skin: 'foreL', from: [0, -L * 0.5, 0], nu: 6, nv: 3, edge: EDGE, thick: 0.016, ridge: (u) => 0.02 * Math.exp(-(((u - 0.5) / 0.09) ** 2)), ...(side < 0 ? { cut: { v1: jag(5, 0.4, 5) } } : {}) }); s.crack(f, [[0.68, 0.04], [0.62, 0.35], [0.7, 0.6], [0.63, 0.94]], 0.024, SEAM, { skin: 'foreL', from: [0, -L * 0.5, 0], lift: 0.02 }); });
  handFrame(s, () => {
    s.loft([{ p: [0, 0.02, 0], r: [0.036, 0.042] }, { p: [0.004, -0.06, 0], r: [0.038, 0.07], n: 2.6 }, { p: [0.004, -0.11, 0], r: [0.028, 0.07], n: 2.6 }], DEEP, { skin: 'handL', seg: 7, caps: true, crease: 26 });
    for (let i = 0; i < 4; i++) { const z = 0.06 - i * 0.04, l = 1.25 - Math.abs(i - 1.4) * 0.14; s.tube([[0.004, -0.1, z], [0.024, -0.1 - 0.075 * l, z * 1.4], [0.004, -0.1 - 0.145 * l, z * 1.7]], (t) => 0.03 - t * 0.004, GLASS, { skin: 'handL', seg: 5, steps: 3 }); s.horn([[0.004, -0.1 - 0.13 * l, z * 1.7], [-0.03, -0.1 - 0.24 * l, z * 1.85], [-0.115, -0.1 - 0.33 * l, z * 1.9]], 0.038, GOLD, { skin: 'handL', seg: 4, steps: 3, crease: 14 }); }
    s.horn([[-0.004, -0.03, 0.06], [-0.035, -0.11, 0.115], [-0.1, -0.2, 0.125]], 0.038, GOLD, { skin: 'handL', seg: 4, steps: 3, crease: 14 });
  });
}
