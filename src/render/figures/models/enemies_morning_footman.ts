/** Glockendiener: klein, steif, gepuderte Perücke, ein Kragen mit Zacken wie ein Stern. Vor der Brust hält er das Klingelbrett aus der Küche, sechs Messingglocken an gebogenen Federn. Läutet er, schlagen die anderen schneller zu. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, fist, leg, neck, torso } from '../parts/body';
import { PI, VOID, lerp } from './enemies_a_util';
import { MORNING as M, ease, mask } from './morning_kit';
import { box, lathe, trunk, wrap } from './npcs_parts';
import { grip as fists } from './grip';

const N = 6, RING: ReadonlySet<string> = new Set(['channel', 'castUp', 'cast', 'summon', 'shout', 'roar']);
const grip = { R: [-0.34, -0.4, 0.68] as V3, dR: [0, 0.6, 0.8] as V3, L: [0.34, -0.4, 0.68] as V3, dL: [0, 0.6, 0.8] as V3 };
const CLIPS: ClipSet = {
  // Läuten: rüttelt das Brett von Seite zu Seite, der ganze steife Leib wippt auf den Zehen mit
  channel: { o: { phased: true, blend: 0.16, add: (p, t, u) => { const k = ease(u, 0.4, 0.9) * (1 - ease(u, 2.1, 2.7)), a = Math.sin(t * 15); p[C.R + 1]! += 0.13 * a * k; p[C.L + 1]! -= 0.13 * a * k; p[C.chest + 2]! += 0.07 * a * k; p[C.head + 2]! -= 0.1 * a * k; p[C.hip + 1]! += 0.03 * Math.abs(Math.cos(t * 7.5)) * k; p[C.chest + 1]! += 0.12 * Math.sin(t * 7.5) * k; } }, k: [
    { u: 0.6, R: [-0.36, -0.02, 0.76], dR: grip.dR, L: [0.36, -0.02, 0.76], dL: grip.dL, hip: [0, 0.01, 0], spine: [-0.06, 0, 0], chest: [-0.12, 0, 0], head: [-0.16, 0, 0], fR: [-0.02, 0, 0, 0.3], fL: [0.02, 0, 0.03, 0.3] },
    { u: 2.2, R: [-0.36, 0.02, 0.76], dR: grip.dR, L: [0.36, 0.02, 0.76], dL: grip.dL, hip: [0, 0.02, 0], spine: [-0.06, 0, 0], chest: [-0.14, 0, 0], head: [-0.18, 0, 0], fR: [-0.02, 0, 0, 0.35], fL: [0.02, 0, 0.03, 0.35] } ] },
  // Großes Geläut: hebt das Brett hoch über den Kopf und lässt es einmal hart fallen
  castUp: { o: { phased: true, blend: 0.16, add: (p, t, u) => { const k = ease(u, 0.98, 1.1) * (1 - ease(u, 1.9, 2.5)), a = Math.sin(t * 19); p[C.R + 1]! += 0.1 * a * k; p[C.L + 1]! -= 0.1 * a * k; p[C.head + 2]! += 0.08 * a * k; } }, k: [
    { u: 0.5, R: [-0.34, -0.5, 0.6], dR: grip.dR, L: [0.34, -0.5, 0.6], dL: grip.dL, hip: [0, -0.14, 0], hipR: [0.06, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [0.06, 0, 0] },
    { u: 0.92, R: [-0.4, 0.84, 0.36], dR: [0, 0.9, -0.3], L: [0.4, 0.84, 0.36], dL: [0, 0.9, -0.3], hip: [0, 0.05, 0], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [-0.32, 0, 0], fR: [-0.02, 0, 0, 0.7], fL: [0.02, 0, 0.03, 0.7] },
    { u: 1.08, R: [-0.4, 0.62, 0.52], dR: [0, 0.8, 0.4], L: [0.4, 0.62, 0.52], dL: [0, 0.8, 0.4], hip: [0, -0.05, 0], spine: [-0.04, 0, 0], chest: [-0.08, 0, 0], head: [-0.36, 0, 0] },
    { u: 2.0, R: [-0.4, 0.68, 0.48], dR: [0, 0.8, 0.3], L: [0.4, 0.68, 0.48], dL: [0, 0.8, 0.3], hip: [0, -0.02, 0], spine: [-0.06, 0, 0], chest: [-0.1, 0, 0], head: [-0.36, 0, 0] } ] },
  // Stößt mit der Brettkante zu
  attack1: { o: { strike: true, heft: 0.5, gaze: 0.6, blend: 0.14 }, k: [
    { u: 0.86, R: [-0.34, -0.1, 0.36], dR: [0, 0.3, 1], L: [0.34, -0.1, 0.36], dL: [0, 0.3, 1], hip: [0, -0.06, -0.14], hipR: [-0.04, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [0.06, 0, 0], fL: [0.02, 0.08, 0.06, -0.2], fR: [-0.02, 0, -0.18] },
    { u: 1.06, R: [-0.26, -0.24, 0.98], dR: [0, -0.1, 1], L: [0.26, -0.24, 0.98], dL: [0, -0.1, 1], hip: [0, -0.14, 0.2], hipR: [0.16, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.4, 0, 0], fL: [0.03, 0, 0.42], fR: [-0.03, 0, -0.3, 0.6] },
    { u: 1.4, R: [-0.26, -0.28, 0.98], dR: [0, -0.1, 1], L: [0.26, -0.28, 0.98], dL: [0, -0.1, 1], hip: [0, -0.16, 0.22], hipR: [0.18, 0, 0], spine: [0.22, 0, 0], chest: [0.18, 0, 0], head: [-0.44, 0, 0], fL: [0.03, 0, 0.42], fR: [-0.03, 0, -0.32, 0.65] },
    { u: 2.2, ...grip, hip: [0, -0.05, 0.06], fL: [0.02, 0, 0.24], fR: [-0.02, 0, -0.16, 0.2] } ] },
};
CLIPS.cast = CLIPS.channel!; CLIPS.summon = CLIPS.castUp!; CLIPS.shout = CLIPS.castUp!; CLIPS.thrust = CLIPS.attack1!; CLIPS.slam = CLIPS.attack1!;
interface Bells { a: Float32Array; v: Float32Array; px: number; py: number }

export function bellFootman(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.33, legL: 0.32, ankle: 0.07, foot: 0.13, hipW: 0.08, spine: 0.12, chest: 0.16, shW: 0.165, shH: 0.17, neckH: 0.2, neck: 0.06, armU: 0.25, armL: 0.24, head: 0.26 })); rig.pos[4 * 3 + 2] = 0.03;
  const H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head, BY = sh - 0.12, BZ = 0.34, brett = rig.bone('x_brett', 'chest', [0, BY, BZ]);
  const hang = (i: number): V3 => [(i - (N - 1) / 2) * 0.172, BY + 0.215 + 0.02 * ((i * 7) % 3), BZ + 0.13], bells = Array.from({ length: N }, (_, i) => rig.bone('x_glocke' + i, 'x_brett', hang(i)));
  const s = new Sculpt(rig, detail), form = { chest: 1, waist: 1.02, hip: 1.05, depth: 0.95 }, core = trunk(s, form), T = ['hips', 'spine', 'chest'];
  // ---- Leib: kurzer Rock, Kniehose, weiße Strümpfe
  torso(s, M.plum, form); neck(s, M.flesh, 0.8); wrap(s, M.livery, core, { t0: -0.32, t1: 1.02, az: [0.3, 2 * PI - 0.3], grow: 0.018, flare: 0.08, nu: 15, nv: 6, hem: M.brass, hemW: 0.06, edge: M.brass, edgeW: 0.03, hatch: 0.1, skin: ['chest', 'spine', 'hips', 'legL', 'legR'] }); for (const t of [0.7, 0.48, 0.26]) s.ball(core(0, t, 0.02), 0.019, M.brass, { skin: T, seg: 6, rows: 3, noOcc: true });
  s.both(() => {
    arm(s, M.livery, { r: 0.98 }); fist(s, M.linen, { size: 1.05 }); leg(s, M.linen, { r: 0.96, muscle: 1.1, from: 0.42 }); s.loft([[0.03, 0.092], [-0.12, 0.096], [-0.27, 0.075], [-0.36, 0.062]].map(([y, r]) => ({ p: [rig.at('legL')[0], H + y!, 0.004] as V3, r: r! })), M.plum, { skin: ['legL', 'shinL'], seg: 9, flat: true, crease: 45, hatch: 0.1 }); s.loft([-0.375, -0.345].map((y) => ({ p: [rig.at('legL')[0], H + y, 0.004] as V3, r: 0.07 })), M.brass, { skin: 'shinL', seg: 9, flat: true, crease: 30, noOcc: true });
    s.at(rig.at('foreL'), [0, 0, 0.32], 1, () => s.loft([[-0.1, 0.045], [-0.11, 0.07], [-0.2, 0.078], [-0.205, 0.05]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), M.brass, { skin: 'foreL', seg: 8, crease: 30 }));
    const f = rig.at('footL'); s.loft([{ p: [f[0], 0.11, -0.005], r: [0.04, 0.048] }, { p: [f[0], 0.07, 0.005], r: [0.048, 0.07] }, { p: [f[0], 0.036, 0.04], r: [0.05, 0.11] }, { p: [f[0], 0.006, 0.045], r: [0.052, 0.12], n: 2.5 }], M.shoe, { skin: ['footL', 'toeL'], seg: 8, flat: true, crease: 45, caps: true }); s.ball([f[0], 0.074, 0.07], [0.034, 0.018, 0.026], M.brass, { skin: 'footL', seg: 6, rows: 3, noOcc: true });
  });
  // ---- Zackenkragen: von oben ein heller Stern um den Kopf
  const P = 11; s.cloth((u, v) => { const a = lerp(0.24, 2 * PI - 0.24, u), k = Math.abs(((u * P) % 1) * 2 - 1), r = lerp(0.085, 0.215 + 0.13 * (1 - k), v); return [Math.sin(a) * r * 1.08, sh + 0.055 + 0.12 * v * (1 - 0.35 * Math.cos(a)) - 0.05 * v * (1 - k), Math.cos(a) * r * 0.98]; }, M.linen, { skin: 'chest', nu: P * 2, nv: 2, from: [0, sh - 0.3, 0], thick: 0.012, crease: 20, hatch: 0, shade: (u) => 1.12 - 0.3 * Math.abs(((u * P) % 1) * 2 - 1) });
  // ---- Kopf: runde Maske mit offenem Mund, Perücke mit Seitenrollen und Zopfschleife
  const mc: V3 = [0, c[1] + h * 0.45, c[2] + 0.03]; s.ball([0, c[1] + h * 0.55, c[2] - 0.025], [h * 0.53, h * 0.58, h * 0.53], M.linen, { skin: 'head', seg: 11, rows: 7, hatch: 1.4 }); mask(s, mc, { w: h * 1.06, h: h * 1.1, d: 0.125, brow: 0.94, jaw: 0.88, chin: 0.56, eye: [0.42, 0.38, 0.23, 0.13], tilt: 0.24, mouth: 'o', nose: 0.8, lampR: 0.42 });
  s.both((sd) => { for (const y of [0.56, 0.32]) s.loft([-0.05, -0.046, 0.046, 0.05].map((z, i) => ({ p: [h * 0.55, c[1] + h * y, c[2] - 0.02 + z] as V3, r: i % 3 ? h * 0.15 : h * 0.08 })), M.linen, { skin: 'head', seg: 8, crease: 40, hatch: 1.4 }); s.horn([[0, c[1] + h * 0.34, c[2] - h * 0.58], [sd * 0.08, c[1] + h * 0.46, c[2] - h * 0.72], [sd * 0.12, c[1] + h * 0.24, c[2] - h * 0.7], [0, c[1] + h * 0.32, c[2] - h * 0.6]], 0.034, M.plumD, { skin: 'head', seg: 5, steps: 5, flat: 0.5, taper: 4, noOcc: true }); });
  s.horn([[0, c[1] + h * 0.34, c[2] - h * 0.58], [0, c[1] + h * 0.02, c[2] - h * 0.68], [0.02, c[1] - h * 0.3, c[2] - h * 0.62]], 0.04, M.linen, { skin: 'head', seg: 6, steps: 4, taper: 2.4 });

  // ---- Klingelbrett: Bohle mit Messingrand, sechs Schildchen, Federn, Glocken
  for (const side of ['R', 'L'] as const) fists(s, side, '#faf2e2', { size: 1.15, wrist: 0.052 }); // die Finger stachen sonst durch das Schellenbrett
  const bk = 'x_brett', so = { skin: bk, noOcc: true } as const; s.keep(() => { box(s, [0, BY, BZ], [0.52, 0.105, 0.022], M.wood, bk, { hatch: PI / 2 }); for (const g of [1, -1]) { box(s, [0, BY + g * 0.105, BZ + 0.004], [0.54, 0.018, 0.032], M.woodL, bk, { hatch: PI / 2 }); box(s, [g * 0.53, BY, BZ + 0.004], [0.018, 0.12, 0.032], M.woodL, bk); s.tube([[g * 0.4, BY + 0.05, BZ - 0.02], [g * 0.4, BY + 0.04, BZ - 0.116], [g * 0.4, BY - 0.04, BZ - 0.116], [g * 0.4, BY - 0.05, BZ - 0.02]], 0.016, M.hide, { ...so, seg: 5, steps: 4 }); } });
  s.keep(() => { bells.forEach((_, i) => {
    const q = hang(i), r = 0.064 - 0.004 * Math.abs(i - 2.5), k = 'x_glocke' + i; box(s, [q[0], BY - 0.03, BZ + 0.026], [0.05, 0.03, 0.006], M.linen, bk, { hatch: 0 }); box(s, [q[0], BY - 0.03, BZ + 0.034], [0.032, 0.005, 0.003], M.wick, bk, { line: false });
    s.tube([[q[0], BY + 0.03, BZ + 0.02], [q[0], BY + 0.13, BZ + 0.035], [q[0], q[1] + 0.05, BZ + 0.06], [q[0], q[1] + 0.055, BZ + 0.11], [q[0], q[1], BZ + 0.13]], (t) => 0.0125 - 0.003 * t, M.woodD, { ...so, seg: 5, steps: 7 });
    lathe(s, q, [[0.012, 0.012], [r * 0.5, 0.0], [r * 0.72, -r * 0.45], [r * 0.86, -r * 1.2], [r * 1.25, -r * 1.75], [r * 1.18, -r * 1.86]], M.brass, k, { seg: 9, crease: 42, caps: 'start' }); s.loft([{ p: [q[0], q[1] - r * 1.8, q[2]], r: r * 1.1 }, { p: [q[0], q[1] - r * 1.5, q[2]], r: r * 0.7 }], VOID, { skin: k, seg: 8, caps: 'end', noOcc: true, line: false, flat: true }); s.ball([q[0], q[1] - r * 1.95, q[2]], r * 0.3, M.iron, { skin: k, seg: 6, rows: 4, noOcc: true });
  }); });
  const mem = new WeakMap<object, Bells>(), hl = new THREE.Vector3(), hr = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), mt = new THREE.Matrix4(), qs = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Zv = new THREE.Vector3(0, 0, 1);
  const extra = (x: ExtraCtx) => {
    const S = x.S; let m = mem.get(S); if (!m) mem.set(S, (m = { a: new Float32Array(N * 2), v: new Float32Array(N * 2), px: NaN, py: 0 })); const dt = Math.min(x.dt, 0.034);
    // Das Brett liegt zwischen beiden Händen
    const p = S.p[brett]!; hl.copy(S.p[B.wpnL]!); hr.copy(S.p[B.wpnR]!); p.copy(hl).add(hr).multiplyScalar(0.5); hl.sub(hr).normalize(); up.set(0, 1, 0).applyQuaternion(S.q[B.chest]!); fwd.crossVectors(hl, up).normalize(); up.crossVectors(fwd, hl); S.q[brett]!.setFromRotationMatrix(mt.makeBasis(hl, up, fwd)); p.addScaledVector(fwd, 0.116);
    const vx = Number.isNaN(m.px) || dt < 1e-4 ? 0 : (p.x - m.px) / dt, vy = dt < 1e-4 ? 0 : (p.y - m.py) / dt; m.px = p.x; m.py = p.y; const loud = RING.has(x.clip) ? ease(x.u, x.clip === 'channel' || x.clip === 'cast' ? 0.5 : 0.98, 1.08) * (1 - ease(x.u, 2.1, 2.6)) : 0;
    for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const j = i * 2 + k, w = 130 + 17 * i, kick = loud * 95 * Math.sin(x.t * (14 + i * 1.7) + i * 2.1 + k * 1.4) + (k ? -vx * 16 : vy * 14) + 5 * x.speed * Math.sin(x.t * 11 + i); m.v[j] = (m.v[j]! + (kick - m.a[j]! * w) * dt) * Math.exp(-3.2 * dt); m.a[j] = Math.max(-0.95, Math.min(0.95, m.a[j]! + m.v[j]! * dt)); }
    for (let i = 0; i < N; i++) { const b = bells[i]!; S.follow(b); S.q[b]!.multiply(qs.setFromAxisAngle(X, m.a[i * 2]!)).multiply(qs.setFromAxisAngle(Zv, m.a[i * 2 + 1]!)); }
  };
  const life = (x: ExtraCtx) => { if (x.clip) return; x.P[C.head + 1]! += 0.12 * Math.sign(Math.sin(x.t * 0.9)) * Math.min(1, Math.abs(Math.sin(x.t * 0.9)) * 6) * (1 - x.speed); }; // ruckt den Kopf wie eine Uhr
  return {
    key: 'bell_footman', geometry: s.finish(), rig, style: 'focus', height: 1.55, extra, life, clips: CLIPS, dissolve: '#ecd9a4', bound: 1.7, tip: [0.2, 0, 0.12], opts: { handL: 'up', handR: 'up', wide: 0 },
    stance: { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [-0.02, 0, 0], chest: [-0.02, 0, 0], head: [-0.02, 0, 0.04], ...grip, fR: [0, 0, 0], fL: [0, 0, 0.03] },
    gait: { swing: 0, swingR: 0, sway: 0.4, bob: 1.1, lift: 1.3, stride: 0.75, lean: 0.2 },
  };
}
