/** Irrlichtfischer: gebückter Angler unter der abgezogenen Haut eines Hechts, dessen Oberkiefer ihm als Kapuze über das Gesicht steht. Auf dem Rücken ein Weidenkorb voller Fische, in der Rechten die lange Rute, daran ein Köder, der wie eine Laterne leuchtet. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { C, type Key } from '../anim/pose';
import { angleDiff } from '../../../core/math';
import { armFrame, cloth, leather } from '../parts/body';
import { skirt, skirtChains } from '../parts/gear';
import { hand } from './enemies_b_bits';
import { profile, surface } from './enemies_a_util';
import { tuck } from './bosses_b_parts';
import { Strand, cord, seen } from './wardens_b_kit';
import { DARK, PI, SEA, bow, bump, hawser, kelp, lean, lerp, pallid, ramp } from './enemies_e_bits';

const RAW = { raw: true, noise: 0.3 }, T: Skin = ['hips', 'spine', 'chest'], BENT = 0.92, up = (x: number, y: number, z: number) => lean(BENT, x, y, z);
const SCALE = leather('#5f766a', '#8a9c82', RAW), SCALED = leather('#3c4d4b', '#526560', RAW), PALE = leather('#c3c5a9', '#a5ad93', RAW), FIN = leather('#8a9a7c', '#5c7064', RAW), WICKER = leather('#a98f66', '#8a7250', { ...RAW, noise: 0.45 }), SMOCK = cloth('#858770', '#6c705f', RAW), FISH = leather('#9fb0b3', '#d3d8cf', RAW);
/** Rutenspitze, Leinenlänge im Stand, Zahl der Leinenknochen */ const TOP = 1.72, DROP = 0.5, LINE = 9, LG = 0.1;
/** Was die Sitzung verrät: Lage des ausgelegten Köders im Figurenraum und Gegendrehung beim Wegrutschen */
const seenAt = { x: 0, z: 4, yaw: 0 }, turned = new WeakMap<object, { from: number; t: number; yaw: number; /** letzte Lage des Köders, vom Fischer aus */ x: number; z: number }>();
interface Hold { out: number; yaw: number; /** Ende der Schnur am Boden */ x: number; z: number }
const holds = new WeakMap<object, Hold>();
const hold = (c: ExtraCtx) => { let h = holds.get(c.S); if (!h) holds.set(c.S, (h = { out: 0, yaw: 0, x: 0, z: 4 })); return h; };

export function lureFisher(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.4, legL: 0.39, ankle: 0.08, shW: 0.2, hipW: 0.1, neckH: 0.2, neck: 0.09, head: 0.25, armU: 0.31, armL: 0.3 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  const coat = { y0: H + 0.06, y1: 0.3, r0: [0.2, 0.18] as [number, number], r1: [0.32, 0.34] as [number, number], n: 5, segs: 2, name: 'kittel', az: [0.55, 2 * PI - 0.55] as [number, number] }, cn = skirtChains(rig, { ...coat, stiff: 0.12, drag: 4, gravity: 6 });
  const W = rig.at('wpnR'), r1 = rig.bone('x_rute1', 'wpnR', [W[0], W[1], W[2] + 0.55]), r2 = rig.bone('x_rute2', 'wpnR', [W[0], W[1] + 0.02, W[2] + 1.15]), L0: V3 = [0, 1.5, 1.4], ids = Array.from({ length: LINE }, (_, i) => rig.bone('x_leine' + i, 'wpnR', [L0[0], L0[1], L0[2] + i * LG])), A: V3 = [1.6, 1.2, 0], lure = rig.bone('x_koeder', 'wpnR', A), haken = rig.bone('x_haken', 'wpnR', [1.6, 0.8, 0]);
  const s = new Sculpt(rig, detail);
  const P = profile([[H - 0.12, 0.14, 0.12, 0.13, 0], [H + 0.04, 0.18, 0.16, 0.17, 0], [H + 0.3, 0.2, 0.16, 0.2, 0], [sh, 0.2, 0.12, 0.19, -0.02], [sh + 0.1, 0.11, 0.08, 0.11, -0.03], [sh + 0.17, 0.05, 0.05, 0.05, -0.02]], 2.3);
  surface(s, (u, v) => P(u * 2 * PI + PI, lerp(H - 0.12, sh + 0.17, v)), SMOCK, { skin: T, nu: 12, nv: 7, from: [0, H + 0.2, 0], crease: 60, hatch: 0.1, shade: (u) => 0.95 + 0.14 * Math.sin(u * 37) });
  skirt(s, cn, SMOCK, { ...coat, hem: SEA.oilL, hemRows: 2, wear: 0.26, folds: 1.1, foldN: 5, nu: 12, nv: 4, bulge: 0.04 });
  hawser(s, Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.2, H + 0.05 + 0.02 * Math.sin(a), Math.cos(a) * 0.185]; }), 0.024, SEA.rope, ['hips', 'spine'], 10, 5); for (const [a, l] of [[0.9, 0.2], [1.25, 0.24], [-0.7, 0.18]] as const) fish(s, [Math.sin(a) * 0.21, H + 0.02, Math.cos(a) * 0.2], l, 'hips');
  limbs(s); s.keep(() => basket(s, H, sh)); pelt(s, sh);
  s.weapon('R', () => rod(s)); // alles hängt an der Waffenhand: Stößt die Rute auf den Boden, hebt sich das Ganze
  s.keep(() => {
    cord(s, ids.map((_, i) => 'x_leine' + i), L0, LG, 0.0075, SEA.cream); lantern(s, A);
    s.horn([[1.6, 0.86, 0], [1.6, 0.72, 0.01], [1.6, 0.6, 0.05], [1.6, 0.585, 0.14], [1.6, 0.66, 0.19], [1.6, 0.74, 0.17]], 0.024, SEA.ironL, { skin: 'x_haken', seg: 5, steps: 8, taper: 3.4, tip: 0.2, noOcc: true }); s.ball([1.6, 0.85, 0], 0.036, SEA.iron, { skin: 'x_haken', seg: 6, rows: 4, noOcc: true });
  });
  const line = new Strand(ids, LG, 0.02), z = new THREE.Vector3(), tp = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), D = new THREE.Vector3(0, -1, 0), swing = new WeakMap<object, { x: THREE.Vector3; v: THREE.Vector3 }>(), rest = new THREE.Vector3();
  const extra = (c: ExtraCtx) => {
    const S = c.S, h = hold(c), whip = c.clip === 'attack1' ? c.u : 0, cast = c.act === 'lf_cast' ? c.u : 0, dead = c.clip === 'death';
    const there = c.sig < 100 && c.sig >= 0; h.out = cast ? ramp(cast, 1.02, 1.2) : there ? 1 : Math.max(0, h.out - c.dt * 4);
    /* Wo der Köder liegt, weiß die Sitzung erst kurz nach dem Wurf: Die Schnur fliegt dorthin weiter, statt umzuspringen */ { const dx = seenAt.x - h.x, dz = seenAt.z - h.z, l = Math.hypot(dx, dz), k = h.out > 0.02 ? Math.min(1, (c.dt * 40) / (l || 1)) : 1; h.x += dx * k; h.z += dz * k; }
    // Rute biegt sich unter dem Zug: beim Ausholen nach hinten, beim Schlag nach vorn
    const u = whip || cast, flex = u ? -0.3 * ramp(u, 0.3, 0.9) * (1 - ramp(u, 0.94, 1.02)) + 0.34 * ramp(u, 0.98, 1.08) * (1 - ramp(u, 1.15, 1.7)) : 0.02 * Math.sin(c.t * 2.3); S.q[r1]!.multiply(q.setFromAxisAngle(X, flex + 0.05)); S.p[r2]!.set(0, 0.02, 0.6).applyQuaternion(S.q[r1]!).add(S.p[r1]!); S.q[r2]!.copy(S.q[r1]!).multiply(q.setFromAxisAngle(X, flex * 1.5 + 0.14));
    z.set(0, 0, 1).applyQuaternion(S.q[r2]!); tp.copy(S.p[r2]!).addScaledVector(z, TOP - 1.15);
    let m = swing.get(S); if (!m) swing.set(S, (m = { x: tp.clone().add(D), v: new THREE.Vector3() })); const Q = line.P;
    if (whip > 0.86 && whip < 2.1) { const k = ramp(whip, 0.92, 1.04) * (1 - ramp(whip, 1.25, 2.0)); e.copy(tp); e.y -= DROP * (1 - k); e.lerp(rest.set(0, 0.5, 4.4), k); m.x.copy(e); m.v.set(0, 0, 0); } // Schnur schnellt gestreckt nach vorn
    else { rest.copy(tp); rest.y = Math.max(0.12, rest.y - DROP); const n = Math.min(3, Math.max(1, Math.ceil(c.dt / 0.017))), dt = Math.min(0.05, c.dt) / n; for (let i = 0; i < n; i++) { m.v.addScaledVector(z.copy(rest).sub(m.x), 70 * dt).multiplyScalar(Math.exp(-3.2 * dt)); m.x.addScaledVector(m.v, dt); } z.copy(m.x).sub(tp); if (z.lengthSq() > 1e-4) m.x.copy(tp).addScaledVector(z.normalize(), Math.min(DROP, rest.y < 0.13 ? DROP : tp.y - rest.y)); if (m.x.y < 0.1) m.x.y = 0.1; }
    Q[0]!.copy(tp);
    if (h.out > 0.02 && !whip) { Q[3]!.set(lerp(tp.x, h.x, h.out), lerp(tp.y, 0.05, h.out), lerp(tp.z, h.z, h.out)); Q[1]!.copy(tp).lerp(Q[3]!, 0.3); Q[1]!.y -= 0.35 * h.out; Q[2]!.copy(tp).lerp(Q[3]!, 0.72); Q[2]!.y = Math.max(0.04, Q[2]!.y - 0.4 * h.out); }
    else { Q[3]!.copy(m.x); Q[1]!.copy(tp).lerp(m.x, 0.33); Q[2]!.copy(tp).lerp(m.x, 0.66); }
    line.lay(S, true); z.copy(m.x).sub(tp).normalize(); q.setFromUnitVectors(D, z); const show = h.out > 0.05 && !(cast && cast < 1.06);
    for (const [i, d] of [[lure, 0], [haken, 0.3]] as const) { S.p[i]!.copy(m.x).addScaledVector(z, d); S.q[i]!.copy(q); S.s[i] = 1; } if (dead) S.p[lure]!.y = Math.max(S.p[lure]!.y, 0.16); if (show) tuck(S, lure, B.chest); if (show && !whip) tuck(S, haken, B.chest);
  };
  return {
    key: 'lure_fisher', geometry: s.finish(), rig, style: 'sword', height: 1.6, bound: 3, dissolve: '#ffd9a0', tip: [0, 0, TOP - 0.06], extra, opts: { toeOut: 0.3, wide: 0.05, reach: TOP + 0.08, hang: ['x_koeder', 'x_haken'] }, gait: { swing: 0.3, swingR: 0.05, lean: 0.7, sway: 1.2, stride: 0.8, bob: 1.2 },
    // Entfernung zum eigenen Köder; ohne Köder unendlich. Die Gegendrehung hält den Blick beim Wegrutschen auf dem Ziel
    sense: (a, w) => {
      let t = turned.get(a); if (!t) turned.set(a, (t = { from: a.facing, t: 9, yaw: 0, x: 0, z: 4 })); const slip = a.action?.id === 'lf_slip', now = w.state.time; if (slip) { if (a.action!.t < 0.04 || now - t.t > 2) t.from = a.pf ?? a.facing; t.t = now; } const d = now - t.t; t.yaw = slip || d < 0.5 ? angleDiff(a.facing, t.from) * (1 - ramp(d, 0.05, 0.5)) : 0; seenAt.yaw = t.yaw;
      const f = w.state.zones.find((k) => k.look === 'lure' && k.ownerId === a.id && !k.mem?.done), sc = a.scale || 1; seenAt.x = t.x; seenAt.z = t.z; /* Ist er fort, holt der Fischer die Schnur von dort ein */ if (!f) return Infinity; const x = f.x - a.x, y = f.z - a.z, cs = Math.cos(a.facing), sn = Math.sin(a.facing); seenAt.x = (x * cs - y * sn) / sc; seenAt.z = (x * sn + y * cs) / sc; t.x = seenAt.x; t.z = seenAt.z; return Math.min(99, Math.hypot(x, y) / sc);
    },
    life: (c) => { if (c.act !== 'lf_slip' && Math.abs(seenAt.yaw) < 1e-3) return; c.P[C.root]! += seenAt.yaw; },
    stance: { hip: [0, -0.12, -0.04], hipR: [0.24, 0.12, 0.03], spine: [0.4, -0.04, 0.04], chest: [0.28, 0.04, 0.04], head: [-0.78, -0.1, -0.08], R: up(-0.24, -0.42, 0.66), dR: up(0.12, 0.74, 0.7), L: up(0.02, -0.34, 0.72), dL: [-0.7, 0.4, 0.5], fR: [-0.04, 0, -0.18, 0.1], fL: [0.05, 0, 0.18] },
    clips: { attack1: { k: whipK, o: { strike: true, heft: 0.4, gaze: 0.4 } }, throw: { k: castK, o: { blend: 0.18, fullBody: true } }, dash: { k: slipK, o: { blend: 0.07, fullBody: true } } },
  };
}
/** Hakenschlag: die Rute geht weit über die rechte Schulter, dann peitscht sie flach nach vorn */
const whipK: Key[] = seen([
  { u: 0.5, hip: [-0.02, -0.12, -0.08], ...bow(0.14, 0.24, 0.14, -0.5, -0.5), R: [-0.5, 0.2, 0.2], dR: [-0.3, 0.9, -0.3], L: [0.3, -0.3, 0.6] }, { u: 0.88, hip: [-0.04, -0.12, -0.14], ...bow(0.02, 0.06, -0.04, -0.2, -0.9), R: [-0.5, 0.66, -0.16], dR: [-0.35, 0.5, -0.9], L: [0.24, -0.1, 0.76], fL: [0.05, 0.05, 0.14, -0.2] },
  { u: 1.03, hip: [0.02, -0.18, 0.12], ...bow(0.3, 0.34, 0.22, -0.7, 0.4), R: [-0.12, 0.16, 0.94], dR: [0.02, 0.32, 1], L: [0.6, -0.4, 0.1], fL: [0.05, 0, 0.36], fR: [-0.05, 0, -0.26, 0.4] }, { u: 1.3, hip: [0.02, -0.2, 0.14], ...bow(0.32, 0.38, 0.26, -0.76, 0.5), R: [-0.06, 0.0, 0.96], dR: [0.04, 0.24, 1], L: [0.6, -0.4, 0] },
  { u: 2, hip: [0, -0.16, 0.02], ...bow(0.26, 0.38, 0.24, -0.72, 0.1), R: [-0.26, -0.1, 0.7], dR: [0.05, 0.9, 0.7], L: [0.2, -0.3, 0.66], fL: [0.05, 0, 0.32], fR: [-0.05, 0, -0.26, 0.3] },
]);
/** Auswerfen: beidhändig über den Kopf, hoher Bogen, danach lässt er die Spitze tief und wartet */
const castK: Key[] = seen([
  { u: 0.4, hip: [0, -0.18, 0.02], ...bow(0.24, 0.36, 0.2, -0.6, -0.1), R: [-0.2, -0.5, 0.6], dR: [0, 0.5, 1], L: [0.0, -0.4, 0.66] }, { u: 0.86, hip: [0, -0.04, -0.12], ...bow(-0.06, -0.08, -0.14, 0.05, -0.2), R: [-0.24, 0.8, 0.1], dR: [-0.05, 0.4, -1], L: [0.1, 0.7, 0.24], dL: [-0.5, 0.7, 0.1], fR: [-0.05, 0, -0.26, 0.4], fL: [0.05, 0.06, 0.14, -0.2] },
  { u: 1.04, hip: [0, -0.14, 0.12], ...bow(0.24, 0.26, 0.18, -0.5, 0.05), R: [-0.14, 0.34, 0.92], dR: [0, 0.6, 1], L: [0.06, 0.2, 0.9], fL: [0.05, 0, 0.36], fR: [-0.05, 0, -0.26, 0.5] }, { u: 1.5, hip: [0, -0.18, 0.14], ...bow(0.3, 0.36, 0.24, -0.7, 0.05), R: [-0.12, -0.1, 0.95], dR: [0, 0.5, 1], L: [0.04, -0.2, 0.86] }, { u: 2.2, hip: [0, -0.16, 0.04], R: [-0.2, -0.24, 0.8], dR: [0.05, 0.8, 0.9], L: [0.02, -0.3, 0.74], fL: [0.05, 0, 0.32], fR: [-0.05, 0, -0.24, 0.3] },
]);
/** Wegrutschen: stößt sich ab und gleitet rückwärts, tief in den Knien, die Rute zwischen sich und dem Verfolger */
const slipK: Key[] = [
  { u: 0.6, hip: [0, -0.34, 0.12], ...bow(0.36, 0.4, 0.26, -0.9), R: up(-0.3, -0.3, 0.7), dR: up(0.2, 0.3, 1), fL: [0.06, 0, 0.34], fR: [-0.05, 0, 0.0] }, { u: 1.05, hip: [0, -0.1, -0.3], ...bow(0.3, 0.42, 0.3, -0.9), R: up(-0.2, -0.1, 0.9), dR: up(0.3, 0.2, 1), L: up(0.5, 0.1, 0.6), fL: [0.08, 0.06, 0.4, -0.3], fR: [-0.08, 0.2, -0.3, 0.5] },
  { u: 1.7, hip: [0, -0.24, -0.2], ...bow(0.36, 0.44, 0.3, -0.95), R: up(-0.24, -0.16, 0.86), dR: up(0.3, 0.2, 1), L: up(0.56, 0.0, 0.5), fL: [0.1, 0, 0.46, -0.25], fR: [-0.1, 0.02, -0.36, 0.3] }, { u: 2.2, hip: [0, -0.32, -0.06], ...bow(0.38, 0.46, 0.3, -1), R: up(-0.26, -0.3, 0.76), dR: up(0.2, 0.5, 0.9), fL: [0.08, 0, 0.36], fR: [-0.08, 0, -0.34, 0.3] },
];
/** Rute im Waffenrahmen, drei Glieder, mit Tau gebundene Stöße, Haspel am Griff */
function rod(s: Sculpt) {
  const o = { noOcc: true, seg: 6, hatch: 0 } as const; s.tube([[0, -0.42, 0], [0, 0, 0], [0, 0.57, 0]], (t) => 0.03 - 0.008 * t, SEA.wood, { ...o, skin: 'wpnR', steps: 3 }); s.tube([[0, 0.53, 0], [-0.006, 0.86, 0], [-0.02, 1.17, 0]], (t) => 0.023 - 0.005 * t, SEA.woodL, { ...o, skin: 'x_rute1', steps: 3 }); s.tube([[-0.02, 1.13, 0], [-0.02, 1.44, 0], [-0.02, TOP, 0]], (t) => 0.0185 - 0.006 * t, SEA.woodL, { ...o, skin: 'x_rute2', steps: 3 });
  for (const [y, r, k, n] of [[0.55, 0.036, 'wpnR', 0.05], [1.15, 0.03, 'x_rute2', 0.045], [-0.05, 0.038, 'wpnR', 0.09]] as const) s.loft([[-n, r * 0.7], [-n * 0.9, r], [n * 0.9, r], [n, r * 0.7]].map(([d, q]) => ({ p: [y > 1 ? -0.018 : 0, y + d!, 0] as V3, r: q! })), SEA.rope, { skin: k, seg: 6, crease: 40, noOcc: true, hatch: 0.9 });
  s.at([0.07, 0.2, 0], [0, 0, PI / 2], 1, () => s.loft([[-0.05, 0.075], [-0.04, 0.085], [-0.03, 0.05], [0.03, 0.05], [0.04, 0.085], [0.05, 0.075]].map(([y, r]) => ({ p: [0, y! - 0.04, 0] as V3, r: r! })), SEA.wood, { skin: 'wpnR', seg: 8, caps: true, crease: 30, noOcc: true })); s.tube([[-0.02, TOP + 0.02, 0], [0.01, TOP + 0.01, 0]], 0.02, SEA.ironL, { skin: 'x_rute2', seg: 5, steps: 1, noOcc: true });
}
/** Köder: warmes Glas in einem Käfig aus Draht und Tau, unten ein bleicher Fischschwanz. Aufhängung in A, hängt nach unten. */
function lantern(s: Sculpt, A: V3) {
  const o = { skin: 'x_koeder', noOcc: true } as const, y = (d: number): V3 => [A[0], A[1] - d, A[2]]; s.ball(y(0.17), [0.118, 0.135, 0.118], SEA.lure, { ...o, seg: 9, rows: 6, line: false }); s.loft([{ p: y(0.0), r: 0.02 }, { p: y(0.05), r: 0.05 }, { p: y(0.075), r: 0.085 }, { p: y(0.09), r: 0.07 }], SEA.iron, { ...o, seg: 8, caps: true, crease: 30 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.4, x = Math.sin(a), z = Math.cos(a); s.tube([[A[0] + x * 0.07, A[1] - 0.07, A[2] + z * 0.07], [A[0] + x * 0.134, A[1] - 0.17, A[2] + z * 0.134], [A[0] + x * 0.05, A[1] - 0.29, A[2] + z * 0.05]], 0.013, SEA.iron, { ...o, seg: 4, steps: 4 }); }
  s.loft([{ p: y(0.265), r: 0.045 }, { p: y(0.29), r: 0.06 }, { p: y(0.31), r: 0.03 }], SEA.iron, { ...o, seg: 7, caps: true, crease: 30 });
}
/** toter Fisch, am Maul aufgehängt */
function fish(s: Sculpt, p: V3, l: number, sk: Skin) { s.loft([{ p: [p[0], p[1] + 0.01, p[2]], r: [0.012, 0.016] }, { p: [p[0] * 1.05, p[1] - l * 0.25, p[2] * 1.05], r: [0.028, 0.05] }, { p: [p[0] * 1.08, p[1] - l * 0.55, p[2] * 1.08], r: [0.024, 0.045] }, { p: [p[0] * 1.08, p[1] - l * 0.82, p[2] * 1.08], r: [0.01, 0.014] }, { p: [p[0] * 1.08, p[1] - l, p[2] * 1.08], r: [0.008, 0.05] }], FISH, { skin: sk, seg: 6, caps: true, crease: 45, noOcc: true, hatch: 0.1 }); }
function limbs(s: Sculpt) {
  const l = s.rig.at('legL'), k = s.rig.at('shinL'), f = s.rig.at('footL'), U = s.rig.body.armU, L = s.rig.body.armL;
  s.both((sd) => {
    s.loft([{ p: [l[0] * 0.85, l[1] + 0.04, 0], r: [0.09, 0.1] }, { p: [l[0], l[1] - 0.18, 0], r: [0.1, 0.108] }, { p: [k[0], k[1] + 0.05, 0.005], r: [0.09, 0.095] }], SMOCK, { skin: ['legL', 'shinL'], seg: 8, flat: true, crease: 60, hatch: 0.1 });
    s.loft([{ p: [k[0], k[1] + (sd > 0 ? 0.12 : 0.0), 0], r: [0.09, 0.095] }, { p: [k[0], k[1] + (sd > 0 ? 0.1 : -0.02), 0], r: [0.115, 0.12] }, { p: [f[0], k[1] - 0.14, -0.01], r: [0.08, 0.09] }, { p: [f[0], f[1] + 0.05, 0], r: [0.066, 0.075] }, { p: [f[0], 0.08, 0.03], r: [0.068, 0.11] }, { p: [f[0], 0.025, 0.06], r: [0.078, 0.155], n: 2.6 }, { p: [f[0], 0, 0.06], r: [0.074, 0.15], n: 2.6 }], SEA.hide, { skin: ['legL', 'shinL', 'footL'], seg: 8, flat: true, crease: 45 });
    armFrame(s, () => { s.loft([{ p: [-0.05, 0.03, 0], r: 0.05 }, { p: [0, -0.01, 0], r: [0.086, 0.094] }, { p: [0, -U * 0.7, 0], r: [0.074, 0.08] }, { p: [0, -U - L * 0.3, 0], r: [0.08, 0.088] }, { p: [0, -U - L * 0.5, 0], r: [0.09, 0.1], f: (a) => 1 + 0.12 * Math.sin(a * 4) }], SMOCK, { skin: ['shL', 'armL', 'foreL'], seg: 7, crease: 60, caps: true, hatch: 0.1 }); s.loft([{ p: [0, -U - L * 0.4, 0], r: 0.05 }, { p: [0, -U - L, 0], r: [0.034, 0.04] }], SEA.flesh, { skin: 'foreL', seg: 6 }); }); hand(s, SEA.flesh, { k: 1.2, fat: 1.25 });
  });
}
/** Weidenkorb am Riemen, oben ragen Schwanzflossen heraus */
function basket(s: Sculpt, H: number, sh: number) {
  const o = { skin: 'chest' } as const; s.at([-0.04, sh - 0.16, -0.32], [-0.5, 0.1, 0.12], 1, () => {
    const g = (y: number) => lerp(0.15, 0.21, (y + 0.24) / 0.46); s.loft([{ p: [0, -0.25, 0], r: [0.12, 0.09] }, ...[-0.24, -0.15, -0.06, 0.03, 0.12, 0.2].flatMap((y, i): Ring[] => [{ p: [0, y, 0], r: [g(y), g(y) * 0.8], f: (a) => 1 + 0.07 * Math.sin(a * 8 + i * PI) }, { p: [0, y + 0.045, 0], r: [g(y) * 1.05, g(y) * 0.84], f: (a) => 1 + 0.07 * Math.sin(a * 8 + i * PI) }])], WICKER, { ...o, seg: 12, flat: true, crease: 30, caps: 'start', hatch: 1.4 }); s.loft([-0.2, 0.245].map((y) => ({ p: [0, y, 0] as V3, r: [g(y) * 0.94, g(y) * 0.75] as [number, number] })), DARK, { ...o, seg: 12, flat: true, inner: 'only', caps: 'start', line: false }); // innen leer
    s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI; return [Math.sin(a) * 0.22, 0.25 + 0.01 * Math.sin(a * 5), Math.cos(a) * 0.176]; }), 0.03, SEA.woodL, { ...o, seg: 5, steps: 11, caps: false, hatch: 0.9 }); s.ball([0, 0.2, 0], [0.19, 0.03, 0.15], DARK, { ...o, seg: 9, rows: 3, noOcc: true, line: false });
    for (const [x, z, l, r, p] of [[0.08, 0.02, 0.3, 0.3, FISH], [-0.06, -0.04, 0.38, -0.3, SCALE], [-0.02, 0.06, 0.24, 0.05, PALE], [0.13, -0.07, 0.22, 0.6, FISH]] as [number, number, number, number, Paint][]) s.at([x, 0.17, z], [0, r * 2, -r], 1, () => s.loft([{ p: [0, 0, 0], r: [0.055, 0.032] }, { p: [0, l * 0.5, 0], r: [0.028, 0.018] }, { p: [0, l * 0.68, 0], r: [0.02, 0.012] }, { p: [0, l * 0.98, 0], r: [0.085, 0.01] }, { p: [0, l * 0.9, 0], r: [0.01, 0.008] }], p, { ...o, seg: 6, caps: true, crease: 40, noOcc: true, hatch: 0 }));
  });
  for (const m of [1, -1]) s.tube([[m * 0.12, sh - 0.02, -0.2], [m * 0.14, sh + 0.12, -0.04], [m * 0.14, sh + 0.0, 0.14], [m * 0.17, sh - 0.24, 0.13], [m * 0.19, H + 0.2, -0.08]], 0.024, SEA.hide, { skin: ['chest', 'spine'], seg: 5, steps: 8, flat: 0.6 });
}
/** Hechthaut: Oberkiefer mit Zahnreihe über der Stirn, tote Augen, Rückenflosse bis zu den Schultern, die Bauchlappen hängen vorn herab */
function pelt(s: Sculpt, sh: number) {
  const { P, H } = pallid(s, { jaw: 0.05 }), sk = 'head', h = s.rig.at('head');
  const top = (a: number, z: number, g = 0): V3 => { const w = z > 0 ? 0.68 - 0.2 * z ** 1.3 : 0.68 - 0.06 * z * z, t = z > 0 ? 0.62 - 0.27 * z : 0.62 + 0.03 * z; return P(Math.sin(a) * (w + g), 0.66 + 0.02 * z + Math.cos(a) * (t + g) * (Math.cos(a) > 0 ? 1 : 0.9), z * 1.0); };
  s.cloth((u, v) => { const z = lerp(1.32, -0.75, v), o = lerp(1.35, 2.15, ramp(v, 0.3, 0.75)); return top(lerp(-o, o, u), z, 0.02 * Math.sin(v * 16)); }, SCALE, { skin: [sk, 'neck'], nu: 10, nv: 8, from: P(0, 0.4, 0), thick: 0.035, edge: PALE, edgeW: 0.09, crease: 55, hatch: 0.2, shade: (u, v) => 1 + 0.16 * Math.cos((u - 0.5) * 9) - 0.12 * Math.sin(v * 30) });
  s.loft([{ p: P(0, 0.68, 1.22), r: [0.4 * H, 0.2 * H] }, { p: P(0, 0.66, 1.38), r: [0.34 * H, 0.16 * H] }, { p: P(0, 0.62, 1.46), r: [0.2 * H, 0.08 * H] }], SCALED, { skin: sk, seg: 8, caps: true, crease: 45 });
  s.both((sd) => {
    s.at(P(0.5, 1.0, 0.36), [-0.4, 0.9, 0], 1, () => { s.ball([0, 0, 0], [0.17 * H, 0.17 * H, 0.09 * H], PALE, { skin: sk, seg: 8, rows: 4, noOcc: true }); s.ball([0, 0, 0.06 * H], [0.09 * H, 0.1 * H, 0.05 * H], DARK, { skin: sk, seg: 6, rows: 3, noOcc: true, line: false }); });
    for (let i = 0; i < 5; i++) { if (sd > 0 && i === 2) continue; const z = 1.3 - i * 0.2, q = top(1.33, z, -0.03), l = (i % 2 ? 0.2 : 0.3) * H; s.horn([[q[0], q[1] + 0.012, q[2]], [q[0] * 0.98, q[1] - l * 0.6, q[2]], [q[0] * 0.92, q[1] - l, q[2] - 0.012]], 0.072 * H, SEA.shell, { skin: sk, seg: 4, steps: 2, noOcc: true }); }
    // Seitenlappen auf Schultern und Brust
    s.cloth((u, v) => { const x = lerp(0.12, 0.25, u) + 0.05 * v, z = lerp(0.17, -0.12, u); return [x, sh + 0.16 - v * (sd > 0 ? 0.4 : 0.3) - 0.05 * bump(u, 1, 0.5), z * (1 + 0.35 * v) + 0.02]; }, SCALED, { skin: ['chest', 'neck'], nu: 4, nv: 4, from: [0, sh - 0.2, 0], thick: 0.02, wear: 0.3, hem: FIN, hemRows: 2 });
  });
  // Rückenhaut mit Stachelflosse, läuft über den Nacken und deckt die Schultern
  const back = (u: number, v: number): V3 => { const a = (u - 0.5) * 2, w = lerp(0.15, 0.27, Math.sin(Math.min(1, v * 1.3) * PI * 0.5)) * (1 - 0.3 * v * v); return [a * w, lerp(h[1] + 0.16, sh - 0.16, v) - 0.05 * a * a, lerp(h[2] - 0.17, -0.19, v ** 0.7) + 0.09 * a * a]; }; s.cloth(back, SCALE, { skin: ['head', 'neck', 'chest'], nu: 6, nv: 5, side: -1, from: [0, sh - 0.1, 0.1], thick: 0.022, wear: 0.2, hem: FIN, hemRows: 2 });
  for (const [z, y, l, k] of [[0.5, 1.3, 0.3, sk], [0.18, 1.32, 0.5, sk], [-0.16, 1.3, 0.62, sk], [-0.5, 1.22, 0.55, sk]] as const) s.horn([P(0.02, y - 0.12, z), P(0.03, y + l * 0.5, z - 0.12), P(0.02, y + l, z - 0.34)], 0.055 * H, SEA.shell, { skin: k, seg: 4, steps: 3 });
  s.cloth((u, v) => { const z = lerp(0.56, -0.62, u), l = 0.22 + 0.4 * Math.sin((0.12 + 0.8 * u) * PI) - 0.07 * Math.abs(Math.sin(u * 10)); return P(0.025, 1.2 - 0.05 * u + v * l, z - 0.34 * v); }, FIN, { skin: sk, nu: 7, nv: 2, side: 1, thick: 0.02, wear: 0.2, hatch: 0, inner: 0.9 });
  kelp(s, [P(-0.5, 0.5, -0.3), P(-0.7, 0.0, -0.36), P(-0.66, -0.7, -0.3)], 0.045, SEA.kelp, [sk, 'neck']);
}
