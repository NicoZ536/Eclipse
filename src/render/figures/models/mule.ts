/** Das Maultier vor dem Wagen: graubraun mit hellem Maul und hellen Beinen, dunkler Aalstrich, lange Ohren, kurze Stehmähne. Kummet, Bauchgurt und Zaumzeug aus Leder mit Messing, darunter eine Decke im Rot des Hofs. */
import { quadRig, type QuadSpec } from '../anim/quad';
import type { V3 } from '../core/rig';
import { Sculpt, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { leather, metal, cloth } from '../parts/body';
import { DARK, PI, lerp } from './enemies_b_bits';

const Q: QuadSpec = {
  hipH: 1.2, shH: 1.18, len: 1.12, hipW: 0.16, shW: 0.165, front: [0.44, 0.44, 0.24], back: [0.46, 0.42, 0.26], neckAt: [0, 1.24, 0.56], neck: [0, 0.4, 0.3], headOff: [0, -0.07, 0.04],
  tail: [[0, 1.2, -0.64], [0, 1.08, -0.76], [0, 0.9, -0.8], [0, 0.72, -0.8]], tailOpt: { stiff: 0.1, gravity: 6 },
};
/** Rumpf: t, halbe Breite, Höhe über und unter der Achse */
const HULL: [number, number, number, number][] = [[-0.13, 0.07, 0.05, 0.1], [-0.05, 0.2, 0.12, 0.24], [0.1, 0.245, 0.14, 0.3], [0.32, 0.25, 0.11, 0.34], [0.55, 0.255, 0.1, 0.37], [0.8, 0.235, 0.13, 0.36], [1.0, 0.19, 0.13, 0.3], [1.1, 0.1, 0.06, 0.16]];
const RAW = { raw: true, noise: 0.25 }, COAT = leather('#8d7a68', '#a08c78', { ...RAW, stipple: true }), PALE = leather('#d6c7ae', '#e6dac2', { raw: true, noise: 0.15 }), MANE = leather('#3c3231', '#4d4140', { ...RAW, stipple: true }), HOOF = leather('#33292a', '#4a3c38', RAW), STRAP = leather('#6b4428', '#8a5c38', { raw: true, noise: 0.15 }), BRASS = metal('#d8b45a', '#a8843a', { raw: true }), RUG = cloth('#9a3f36', '#7c2f2c', { raw: true, noise: 0.12 }), HEM = cloth('#d8b98a', '#c4a274', { raw: true, noise: 0.1 }), TRUNK: Skin = ['hips', 'spine', 'chest'];
/** Rumpfhaut: a = 0 oben, ±π/2 Flanke */
function hide(a: number, t: number, k = 1): V3 { let i = 0; while (i < HULL.length - 2 && t > HULL[i + 1]![0]) i++; const p = HULL[i]!, q = HULL[i + 1]!, f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), w = lerp(p[1], q[1], f), up = lerp(p[2], q[2], f), dn = lerp(p[3], q[3], f); return [Math.sin(a) * w * k, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5 + Math.cos(a) * ((up + dn) / 2) * k, Q.len * (t - 0.5)]; }

export function mule(detail: number): FigureModel {
  const rig = quadRig(Q), s = new Sculpt(rig, detail), belt = (t0: number, t1: number, k: number, paint = STRAP) => s.cloth((u, v) => hide(v * 2 * PI, lerp(t0, t1, u), k), paint, { skin: TRUNK, nu: 2, nv: 18, from: [0, 1, 0], thick: 0.014, crease: 50, noOcc: true });
  s.loft(HULL.map(([t, w, up, dn]): Ring => ({ p: [0, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5, Q.len * (t - 0.5)], r: [w, (up + dn) / 2], v: t, n: 2.2 })), COAT, { skin: TRUNK, seg: 14, crease: 60, caps: true, hatch: 0.1 });
  s.cloth((u, v) => hide((u - 0.5) * 0.3, lerp(1.0, -0.08, v), 1.012), MANE, { skin: TRUNK, nu: 2, nv: 9, from: [0, 1, 0], thick: 0.006, noOcc: true, line: false });
  // Hals, darauf die Stehmähne
  const NECK: [number, number, number, number][] = [[1.02, 0.32, 0.17, 0.27], [1.19, 0.52, 0.145, 0.235], [1.38, 0.68, 0.112, 0.18], [1.56, 0.8, 0.095, 0.14], [1.68, 0.88, 0.085, 0.11]];
  s.loft(NECK.map(([y, z, w, r]): Ring => ({ p: [0, y, z], r: [w, r] })), COAT, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 11, crease: 60, hatch: 0.1 });
  s.cloth((u, v) => { const i = Math.min(3, Math.floor(v * 4)), f = v * 4 - i, a = NECK[i]!, b = NECK[i + 1]!, y = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f), r = lerp(a[3], b[3], f), up = r * 0.78 + u * (0.1 + 0.025 * Math.sin(v * 31)); return [0, y + up * 0.62, z - up * 0.8]; }, MANE, { skin: ['chest', 'neck', 'neck2', 'head'], nu: 1, nv: 12, from: [0.3, 1.4, 0.6], thick: 0.05, noOcc: true });

  // ---- Beine: kräftig, unten hell, runde Hufe
  s.both(() => { for (const [n, L, front] of [['frontL', Q.front, true], ['backL', Q.back, false]] as const) {
    const a = rig.at(n + 'U'), y = (d: number) => a[1] - d, U = L[0], M = U + L[1], F = M + L[2], sk: Skin = [n + 'U', n + 'M', n + 'F'];
    const st: [number, number, number][] = front ? [[-0.12, 0.1, 0], [U * 0.35, 0.115, 0], [U * 0.85, 0.075, 0], [U + 0.03, 0.074, 0.006], [U + 0.2, 0.054, 0], [M - 0.06, 0.044, 0], [M + 0.02, 0.055, 0], [F - 0.13, 0.044, 0.004], [F - 0.07, 0.056, 0.01]] : [[-0.1, 0.12, 0], [U * 0.3, 0.16, 0.02], [U * 0.8, 0.1, 0.01], [U + 0.06, 0.074, -0.012], [M - 0.06, 0.056, -0.02], [M + 0.03, 0.06, -0.01], [F - 0.13, 0.044, 0.002], [F - 0.07, 0.056, 0.01]];
    s.loft(st.map(([d, r, z]): Ring => ({ p: [a[0] * (d < 0 ? 0.85 : 1), y(d), a[2] + z], r: [r * 0.86, r * 1.22] })), COAT, { skin: sk, seg: 9, crease: 60, flat: true, caps: 'start', hatch: 0.1 });
    s.loft([[M + 0.06, 0.054], [F - 0.13, 0.049], [F - 0.075, 0.061]].map(([d, r]): Ring => ({ p: [a[0], y(d!), a[2] + 0.004], r: [r! * 0.9, r! * 1.24] })), PALE, { skin: sk, seg: 9, crease: 60, flat: true, noOcc: true });
    s.loft([[F - 0.075, 0.056, 0.012], [F - 0.03, 0.068, 0.018], [F + 0.02, 0.078, 0.026]].map(([d, r, z]): Ring => ({ p: [a[0], y(d!), a[2] + z!], r: [r!, r! * 1.12] })), HOOF, { skin: n + 'F', seg: 9, caps: true, flat: true, crease: 30 });
  } });

  // ---- Kopf: langer gerader Nasenrücken, helles Maul, Ohren so lang wie der halbe Kopf
  const h = rig.at('head'), j = rig.at('jaw'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], J = (x: number, y: number, z: number): V3 => [x, j[1] + y, j[2] + z];
  s.loft([[-0.1, 0.0, 0.07, 0.09], [-0.01, 0.03, 0.105, 0.125], [0.1, 0.02, 0.11, 0.12], [0.22, 0.0, 0.082, 0.095], [0.34, -0.012, 0.07, 0.078]].map(([z, y, w, r]) => ({ p: P(0, y!, z!), r: [w!, r!] as [number, number], n: 2.5 })), COAT, { skin: 'head', seg: 11, caps: true, crease: 50, hatch: 0.1 });
  s.loft([[0.31, -0.012, 0.072, 0.08], [0.4, -0.02, 0.08, 0.078], [0.48, -0.03, 0.072, 0.064], [0.52, -0.036, 0.04, 0.036]].map(([z, y, w, r]) => ({ p: P(0, y!, z!), r: [w!, r!] as [number, number], n: 2.6 })), PALE, { skin: 'head', seg: 10, caps: true, crease: 55 });
  s.loft([[0.0, -0.06, 0.062, 0.05], [0.16, -0.05, 0.055, 0.038], [0.34, -0.03, 0.056, 0.03], [0.42, -0.022, 0.036, 0.018]].map(([z, y, w, r]) => ({ p: J(0, y!, z!), r: [w!, r!] as [number, number] })), PALE, { skin: 'jaw', seg: 8, caps: true, crease: 55 });
  s.both((sd) => {
    s.ball(P(0.097, 0.045, 0.1), [0.022, 0.032, 0.036], PALE, { skin: 'head', seg: 7, rows: 5, noOcc: true, line: false }); s.ball(P(0.107, 0.045, 0.104), [0.017, 0.022, 0.025], DARK, { skin: 'head', seg: 7, rows: 5, noOcc: true, line: false }); s.ball(P(0.058, 0.0, 0.485), [0.014, 0.018, 0.022], DARK, { skin: 'head', seg: 5, rows: 4, noOcc: true, line: false });
    const lean = sd > 0 ? 0.05 : -0.02; s.loft([{ p: P(0.055, 0.11, -0.03), r: [0.028, 0.024] }, { p: P(0.092, 0.2, -0.05 - lean), r: [0.05, 0.022] }, { p: P(0.125, 0.32, -0.07 - lean * 2), r: [0.042, 0.018] }, { p: P(0.145, 0.43, -0.07 - lean * 3), r: [0.006, 0.006] }], COAT, { skin: 'head', seg: 7, caps: 'end', crease: 40 });
    s.loft([{ p: P(0.068, 0.15, -0.018 - lean), r: [0.018, 0.012] }, { p: P(0.096, 0.22, -0.03 - lean), r: [0.032, 0.013] }, { p: P(0.127, 0.32, -0.052 - lean * 2), r: [0.026, 0.01] }, { p: P(0.143, 0.39, -0.06 - lean * 3), r: [0.004, 0.004] }], MANE, { skin: 'head', seg: 6, caps: true, noOcc: true, line: false });
    // Zaumzeug: Backenriemen mit Messingring
    s.tube([P(0.1, 0.12, 0.02), P(0.114, 0.0, 0.16), P(0.086, -0.03, 0.33)], 0.012, STRAP, { skin: 'head', seg: 4, steps: 5, noOcc: true }); s.ball(P(0.092, -0.03, 0.335), [0.016, 0.026, 0.026], BRASS, { skin: 'head', seg: 7, rows: 4, noOcc: true });
    // Zugriemen vom Kummet zur Deichsel
    s.tube([hide(1.75, 0.98, 1.1), hide(1.7, 0.5, 1.12), hide(1.72, 0.05, 1.14)], 0.02, STRAP, { skin: TRUNK, seg: 4, steps: 8, noOcc: true });
  });
  s.loft([[0.31, 1.1], [0.35, 1.1]].map(([z, k]) => ({ p: P(0, -0.012, z!), r: [0.074 * k!, 0.082 * k!] as [number, number], n: 2.5 })), STRAP, { skin: 'head', seg: 10, noOcc: true }); s.tube([P(0.1, 0.12, 0.02), P(0, 0.158, 0.05), P(-0.1, 0.12, 0.02)], 0.012, STRAP, { skin: 'head', seg: 4, steps: 5, noOcc: true });

  // ---- Kummet, Decke, Bauchgurt
  { const ring: V3[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 2 * PI; ring.push([Math.sin(a) * 0.215, 1.1 + Math.cos(a) * 0.32, 0.47 - Math.cos(a) * 0.1]); } s.tube(ring, 0.055, STRAP, { skin: 'chest', seg: 7, steps: 16, noOcc: true }); for (const m of [1, -1]) s.horn([[m * 0.09, 1.38, 0.39], [m * 0.11, 1.52, 0.35]], 0.024, BRASS, { skin: 'chest', seg: 6, steps: 1, noOcc: true }); }
  s.cloth((u, v) => { const a = (u - 0.5) * 3.3; return hide(a, lerp(0.76, 0.2, v), 1.035 + 0.012 * Math.sin(v * 9 + u * 4)); }, RUG, { skin: TRUNK, nu: 10, nv: 6, from: [0, 1, 0], thick: 0.016, noOcc: true }); for (const m of [1, -1]) s.cloth((u, v) => hide(m * lerp(1.4, 1.64, u), lerp(0.76, 0.2, v), 1.05), HEM, { skin: TRUNK, nu: 1, nv: 6, from: [0, 1, 0], thick: 0.012, noOcc: true, line: false });
  belt(0.5, 0.57, 1.06); s.ball(hide(0, 0.535, 1.07), [0.05, 0.035, 0.035], BRASS, { skin: 'spine', seg: 7, rows: 4, noOcc: true });
  s.tube([[0, 1.19, -0.6], ...Q.tail!], (t) => 0.035 + 0.035 * t * (1.2 - t) * 2, MANE, { skin: ['hips', 'tail0', 'tail1', 'tail2'], seg: 7, steps: 8, caps: true, hatch: 0.1 });
  return {
    key: 'npc_mule', geometry: s.finish({ aoReach: 0.45 }), rig, style: 'claw', height: 1.9, bound: 1.7, size: 1, tip: [0, -0.05, 0.5], quad: { spec: Q, gallop: 0.25, heavy: 0.35, fold: 0.9 }, wind: 0.2,
    stance: { hip: [0, -0.02, 0], hipR: [0, 0, 0], chest: [0.02, 0, 0], head: [0.55, 0, 0], fR: [0, 0, 0.03], fL: [0, 0, -0.03], dR: [0, 0, -0.04], dL: [0, 0, 0.03] },
  };
}
