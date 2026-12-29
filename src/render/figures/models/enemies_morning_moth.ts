/** Nachtfalter: hüfthoch, pelzig, mit zwei blassen Augenflecken auf den Flügeln, die von oben wie ein Gesicht starren. Fliegt mit schwerem Schlag, Staub rieselt aus den Schuppen; zum Sturzflug legt er die Flügel an und streckt den Rüssel. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { cloth, glow } from '../parts/body';
import { PI, VOID, clamp01, lerp, type Surf } from './enemies_a_util';
import { pose, tuck } from './bosses_b_parts';
import { MORNING as M, ease, mask, slow } from './morning_kit';

const HOVER = 0.5, fly = { fullBody: true, blend: 0.12 } as const;
/** Sturzflug: bäumt sich auf, kippt und sticht mit dem Rüssel zu */
const dive = (reach: number): NonNullable<ClipSet['attack1']> => ({ o: { ...fly, strike: true, heft: 0.4, follow: 0.12 }, k: [
  { u: 0.5, hip: [0, 0.5, -0.5], hipR: [0.2, 0, 0], spine: [-0.1, 0, 0], chest: [-0.1, 0, 0], head: [-0.1, 0, 0] },
  { u: 0.86, hip: [0, 0.8, -0.7], hipR: [0.1, 0, 0], spine: [-0.16, 0, 0], chest: [-0.2, 0, 0], head: [0.2, 0, 0], R: [-0.5, 0.2, 0.6], L: [0.5, 0.2, 0.6] },
  { u: 1.06, hip: [0, -0.35, 0.96 * reach], hipR: [1.55, 0, 0], spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [-0.6, 0, 0], R: [-0.2, 0.5, 0.7], L: [0.2, 0.5, 0.7] },
  { u: 1.4, hip: [0, -0.5, 1.1 * reach], hipR: [1.45, 0, 0], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [-0.6, 0, 0], R: [-0.2, 0.4, 0.7], L: [0.2, 0.4, 0.7] },
  { u: 2.1, hip: [0, 0.3, 0.3], hipR: [0.5, 0.2, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.4, 0, 0] } ] });
const CLIPS: ClipSet = {
  attack1: dive(1), leap: dive(0.6), dash: { ...dive(0.7), o: { ...fly, run: true } }, thrust: dive(1.1), slam: dive(0.8),
  hit: { o: { phased: false, dur: 0.35 }, k: [{ u: 0.2, hip: [0, 0.2, -0.3], hipR: [0.3, 0.3, 0.4], head: [-0.2, 0, 0.3] }] },
  death: { o: { phased: false, dur: 1.1, hold: true }, k: [{ u: 0.15, hip: [0, 0.3, -0.2], hipR: [0.4, 0.4, 0.3] }, { u: 0.5, hip: [0.1, -1.0, 0], hipR: [1.3, 1.4, 0.5], spine: [0.1, 0, 0] }, { u: 0.62, hip: [0.1, -2.05, 0.1], hipR: [1.5, 1.9, 0.12], head: [-0.2, 0, 0.2] }, { u: 0.75, hip: [0.1, -1.95, 0.1], hipR: [1.45, 1.95, 0.05] }, { u: 1, hip: [0.1, -2.1, 0.1], hipR: [1.5, 2, 0.08], head: [0, 0, 0.3] }] },
};
const DIVE: ReadonlySet<string> = new Set(['attack1', 'leap', 'dash', 'thrust', 'slam']);

export function nightMoth(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.17, legL: 0.16, ankle: 0.05, foot: 0.06, hipW: 0.045, spine: 0.08, chest: 0.1, neckH: 0.13, neck: 0.03, shW: 0.06, shH: 0.07, armU: 0.13, armL: 0.13, head: 0.2 })); rig.pos[4 * 3 + 2] = 0.03;
  const ch = rig.at('chest'), hip = rig.at('hips'), c = rig.at('head'), h = rig.body.head, y0 = ch[1] + 0.05; for (const g of [1, -1]) { const S = g > 0 ? 'L' : 'R'; rig.bone('x_vorn' + S, 'chest', [g * 0.05, y0 + 0.03, -0.09]); rig.bone('x_spitz' + S, 'x_vorn' + S, [g * 0.34, y0 + 0.15, -0.09]); rig.bone('x_hint' + S, 'chest', [g * 0.05, y0 - 0.05, -0.085]); rig.bone('x_fuehl' + S, 'head', [g * 0.04, c[1] + h * 0.92, c[2]]); }
  const sting = rig.bone('x_ruessel', 'head', [0, c[1] + h * 0.16, c[2] + 0.13]), dust = [0, 1, 2, 3].map((i) => rig.bone('x_staub' + i, 'hips', [0, hip[1], 0]));
  const s = new Sculpt(rig, detail), fur: Paint = { ...M.fur, c: '#ddd0bb', c2: '#b0a2ad' }, furD: Paint = { ...M.fur, c: '#b9adbb', c2: '#978aa3' }, wing = cloth('#b4acc0', '#8b81a0', { raw: true, noise: 0.2 }), band = cloth('#d6cbb8', '#c0b4a6', { raw: true, noise: 0.15, glow: 0.05 }), pale = glow('#fbeec6', 0.42), ring: Paint = { c: '#5a4d6c', raw: true, noise: 0.05, ao: false };
  // Leib: spindelförmig, gebändert, dichter Kragen
  const seg: [number, number, number][] = [[-0.36, 0.012, -0.02], [-0.3, 0.05, -0.015], [-0.2, 0.082, 0], [-0.08, 0.098, 0], [0.04, 0.092, 0], [0.14, 0.085, 0]];
  s.loft(seg.map(([y, r, z]) => ({ p: [0, hip[1] + y, z] as V3, r })), fur, { skin: ['hips', 'spine'], seg: 9, flat: true, caps: true, crease: 60, shade: (_a, v) => 0.78 + 0.42 * (Math.sin(v * 27) > 0 ? 1 : 0) });
  s.ball([0, y0, -0.005], [0.125, 0.14, 0.125], furD, { skin: 'chest', seg: 9, rows: 6 });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + r * 0.35, x = Math.sin(a), z = Math.cos(a), k = 0.09 + r * 0.03, y = y0 + 0.12 - r * 0.07; s.horn([[x * k, y, z * k], [x * (k + 0.06), y - 0.015, z * (k + 0.06)], [x * (k + 0.075), y - 0.1, z * (k + 0.075)]], 0.046, r ? furD : fur, { skin: 'chest', seg: 4, steps: 2, flat: 0.6, taper: 1.8, noOcc: true }); }
  // Kopf: helle Maske mit großen Augen, Federfühler, eingerollter Rüssel
  s.ball([0, c[1] + h * 0.46, c[2] - 0.02], [h * 0.46, h * 0.5, h * 0.44], fur, { skin: 'head', seg: 8, rows: 5 }); mask(s, [0, c[1] + h * 0.46, c[2] + 0.02], { w: h * 1.06, h: h * 1.05, d: 0.1, brow: 1.08, jaw: 0.6, chin: 0.34, eye: [0.52, 0.42, 0.36, 0.22], tilt: 0.3, mouth: 'none', lampR: 0.5, nose: 0.6, nu: 7, nv: 6 });
  s.at(rig.at('x_ruessel'), [0, 0, 0], 1, () => s.horn([[0, 0, -0.02], [0, -0.015, 0.12], [0, -0.012, 0.24], [0, 0, 0.36]], 0.02, M.wick, { skin: 'x_ruessel', seg: 5, steps: 4, taper: 1.4, noOcc: true }));
  s.both(() => {
    const o = rig.at('x_fuehlL'), pts: V3[] = [[o[0], o[1] - 0.02, o[2]], [o[0] + 0.05, o[1] + 0.13, o[2] + 0.05], [o[0] + 0.15, o[1] + 0.23, o[2] + 0.05], [o[0] + 0.26, o[1] + 0.25, o[2] + 0.02]]; s.tube(pts, (t) => 0.011 * (1.1 - t * 0.6), ring, { skin: 'x_fuehlL', seg: 4, steps: 4, noOcc: true });
    s.cloth((u, v) => { const q = curve(pts, lerp(0.12, 1, v)), w = 0.055 * Math.sin(Math.min(1, v * 1.1 + 0.1) * PI) ** 0.7 * (u * 2 - 1); return [q[0] - w * 0.6, q[1] + w * 0.75, q[2] - Math.abs(u - 0.5) * 0.02]; }, band, { skin: 'x_fuehlL', nu: 2, nv: 6, wear: 0.02, thick: 0.006, noOcc: true, hatch: 1.4 });
    // Beine: dünn, nach hinten gezogen
    for (const [a, b, e] of [['legL', 'shinL', 'footL'], ['armL', 'foreL', 'handL']] as const) { const p = rig.at(a), q = rig.at(b), r = rig.at(e); s.tube([p, q], 0.017, furD, { skin: a, seg: 4, steps: 1, noOcc: true }); s.horn([q, [(q[0] + r[0]) / 2 + 0.01, (q[1] + r[1]) / 2, r[2]], [r[0], r[1] - 0.03, r[2] + 0.02]], 0.014, ring, { skin: b, seg: 4, steps: 2, noOcc: true }); }
    // Vorderflügel: Vorderkante, Hinterkante; Zeichnung liegt auf der Oberseite (Rücken, −Z)
    const F = rig.at('x_vornL'), lead: V3[] = [[0, 0.04, 0], [0.2, 0.17, 0.012], [0.42, 0.3, 0.012], [0.63, 0.33, 0]], trail: V3[] = [[0, -0.1, 0], [0.19, -0.13, 0], [0.42, -0.1, 0], [0.6, 0.1, 0]];
    const fw: Surf = (u, v) => { const a = curve(lead, u), b = curve(trail, u), e = 0.014 * Math.sin(u * 22) * v; return [F[0] + lerp(a[0], b[0], v), F[1] + lerp(a[1], b[1], v) - e, F[2] - 0.03 * Math.sin(v * PI) * (1 - u * 0.5)]; }, fs = (_x: number, _y: number, _z: number, u: number) => { const k = ease(u, 0.38, 0.62); return ['x_vornL', 1 - k, 'x_spitzL', k]; }, front: V3 = [0.3, y0, 1];
    s.cloth(fw, wing, { skin: fs, nu: 10, nv: 5, from: front, thick: 0.012, crease: 70, hem: band, hemW: 0.16, inner: 0.95, hatch: PI / 2, shade: (u, v) => 0.92 + 0.22 * Math.cos(v * 9) - 0.12 * Math.abs(Math.sin(u * 11)) });
    const spot = (fn: Surf, sk: typeof fs | string, at: [number, number], r: [number, number], list: [number, Paint, number][]) => { for (const [k, p, l] of list) s.patch(fn, at, Array.from({ length: 12 }, (_, i): [number, number] => { const a = (i / 12) * 2 * PI; return [at[0] + Math.cos(a) * r[0] * k, at[1] + Math.sin(a) * r[1] * k]; }), p, { skin: sk, from: front, lift: l }); };
    spot(fw, fs, [0.6, 0.47], [0.17, 0.3], [[1.2, ring, 0.008], [1, pale, 0.014], [0.42, VOID, 0.02]]);
    // Hinterflügel: rund, gezackter Saum
    const G = rig.at('x_hintL'), hw: Surf = (u, v) => { const a = lerp(1.35, 3.0, u), r = v * (0.42 + 0.04 * Math.sin(u * 5) - 0.02 * Math.abs(Math.sin(u * 16))) * (1 - 0.18 * u); return [G[0] + Math.sin(a) * r, G[1] + Math.cos(a) * r * 1.05, G[2] + 0.012 - 0.02 * Math.sin(v * PI)]; };
    s.cloth(hw, band, { skin: 'x_hintL', nu: 8, nv: 4, from: front, thick: 0.01, crease: 70, hem: wing, hemW: 0.22, inner: 0.95, hatch: 0, shade: (_u, v) => 1.02 - 0.14 * Math.sin(v * 12) }); spot(hw, 'x_hintL', [0.42, 0.62], [0.19, 0.2], [[1, ring, 0.01], [0.55, pale, 0.016]]);
  });
  dust.forEach((_, i) => s.gem(rig.at('x_staub' + i), 0.018, 0.024, pale, { skin: 'x_staub' + i, seg: 4, noOcc: true, line: false }));

  const id = (n: string) => rig.id(n), B2 = { v: [id('x_vornL'), id('x_vornR')], t: [id('x_spitzL'), id('x_spitzR')], h: [id('x_hintL'), id('x_hintR')], f: [id('x_fuehlL'), id('x_fuehlR')] }, beat = new WeakMap<object, { p: number; n: number }>(), fold = slow(14), amp = slow(8, 1);
  const wingState = (x: ExtraCtx) => { let b = beat.get(x.S); if (!b) beat.set(x.S, (b = { p: x.t * 7, n: 0 })); return b; };
  const extra = (x: ExtraCtx) => {
    const S = x.S, b = wingState(x), dead = x.clip === 'death' ? ease(x.u, 0.3, 0.6) : 0, inDive = DIVE.has(x.clip) ? ease(x.u, 0.84, 1) * (1 - ease(x.u, 1.45, 2)) : 0, cock = DIVE.has(x.clip) ? ease(x.u, 0.2, 0.7) * (1 - ease(x.u, 0.86, 1)) : 0, f = fold(x, inDive), A = amp(x, dead ? 0.02 : inDive ? 0.06 : cock ? 0.3 : 0.52 + 0.2 * x.speed);
    b.p += x.dt * (cock ? 30 : 17 + 9 * x.speed) * (1 - dead); const w = Math.sin(b.p) * A + 0.08 + 0.75 * cock - 0.1 * dead, lag = Math.sin(b.p - 1.1) * A * 0.75, lag2 = Math.sin(b.p - 0.7) * A * 0.8 + 0.1 + 0.6 * cock - 0.12 * dead;
    for (const [i, g] of [[0, 1], [1, -1]] as const) { pose(S, B2.v[i]!, 0, 0, 0, 0, g * (w + 0.25 * f), -g * (1.05 * f + 0.05 * dead)); S.follow(B2.t[i]!); pose(S, B2.t[i]!, 0, 0, 0, 0, g * lag, -g * 0.15 * f); pose(S, B2.h[i]!, 0, 0, 0, 0, g * (lag2 + 0.3 * f), -g * 0.6 * f); pose(S, B2.f[i]!, 0, 0, 0, -0.25 * f + 0.08 * Math.sin(x.t * 2.3 + i), 0, g * 0.1 * Math.sin(x.t * 1.7 + i * 2)); }
    pose(S, sting, 0, 0, -0.05 * (1 - inDive), 0.9 * (1 - inDive) * (1 - cock * 0.7), 0, 0, 0.45 + 0.65 * inDive + 0.2 * cock);
    // Flügelstaub rieselt senkrecht und treibt zurück
    for (let i = 0; i < dust.length; i++) { const q = (x.t * 0.55 + i * 0.27) % 1, j = dust[i]!, k = Math.sin(q * PI) * (1 - dead); if (k < 0.08) { tuck(S, j, 0); continue; } const p = S.p[(i % 2 ? B2.t : B2.v)[i >> 1]!]!; S.p[j]!.set(p.x + 0.05 * Math.sin(i * 5 + x.t * 3), Math.max(0.03, p.y - 0.04 - q * 0.62), p.z - 0.1 - 0.25 * q * x.speed - 0.05 * i); S.q[j]!.identity(); S.s[j] = k; }
  };
  const life = (x: ExtraCtx) => { const P = x.P, b = wingState(x); if (x.clip === 'death') return; P[C.hip + 1]! -= 0.11 * Math.sin(b.p - 0.4) * clamp01(1 - x.speed); P[C.hip]! += 0.22 * Math.sin(x.t * 1.3); P[C.hipR + 2]! += 0.12 * Math.sin(x.t * 1.3 + 0.8); P[C.hipR]! += 0.05 * Math.sin(b.p - 0.4); };
  return {
    key: 'night_moth', geometry: s.finish(), rig, style: 'float', height: 1.15, extra, life, clips: CLIPS, dissolve: '#efe0b8', bound: 1.5, tip: [0, 0.1, 0.35], opts: { hover: HOVER },
    stance: { hipR: [0.72, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [-0.62, 0, 0], R: [-0.3, -0.5, 0.6], L: [0.3, -0.5, 0.6], fR: [0.05, 0.1, -0.5, 1.0], fL: [-0.05, 0.1, -0.6, 1.1] },
  };
}
