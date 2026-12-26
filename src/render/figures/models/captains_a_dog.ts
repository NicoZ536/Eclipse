/** Karhaz' Kriegshund: hochbeinig und hager wie ein Windhund, kurzes gestromtes Fell über sichtbaren Rippen, die Ohren gestutzt, die Rute dünn wie eine Gerte. Heller, vernarbter Fang, schwarze Stirnplatte des Dienstherrn, breites Eisenhalsband mit Stacheln und einem Rest Kette. Kein Zottelfell, keine Maske, kein Eis: das genaue Gegenteil des Schlittenhunds. */
import { quadRig, type QuadSpec } from '../anim/quad';
import type { Key } from '../anim/pose';
import type { V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { bone, glow, leather } from '../parts/body';
import { DARK, PI, bump, lerp } from './enemies_b_bits';
import { BLACK, BLACKL, HIDE, IRON, STEEL, scratched } from './captains_a_kit';

const Q: QuadSpec = {
  hipH: 0.8, shH: 0.87, len: 0.84, hipW: 0.115, shW: 0.13, front: [0.35, 0.33, 0.15], back: [0.35, 0.27, 0.14], neckAt: [0, 0.94, 0.4], neck: [0, 0.24, 0.17], headOff: [0, -0.035, 0.03],
  tail: [[0, 0.82, -0.46], [0.01, 0.72, -0.6], [0.02, 0.56, -0.7], [0.03, 0.44, -0.84], [0.03, 0.42, -0.99]], tailOpt: { stiff: 0.2, gravity: 3 },
};
/** Rumpf: t, halbe Breite, Höhe über und unter der Achse: tiefer Brustkorb, hochgezogener Bauch, spitze Hüften */
const HULL: [number, number, number, number][] = [[-0.12, 0.045, 0.03, 0.05], [-0.04, 0.105, 0.07, 0.12], [0.1, 0.125, 0.085, 0.12], [0.3, 0.088, 0.085, 0.085], [0.5, 0.105, 0.09, 0.16], [0.72, 0.14, 0.1, 0.26], [0.92, 0.135, 0.12, 0.27], [1.06, 0.1, 0.1, 0.18], [1.13, 0.05, 0.05, 0.09]];
const RAW = { raw: true, noise: 0.35 }, COAT = leather('#7a5f48', '#8f7357', { ...RAW, stipple: true }), SADDLE = leather('#3f3539', '#4d4144', { ...RAW, stipple: true }), PALE = leather('#cdb995', '#e2d3b1', { raw: true, noise: 0.2 }), SCAR: Paint = { c: '#e0bfa4', raw: true, noise: 0, ao: false, glow: 0.2 }, FANG = bone('#f0e8d2', '#c9bb98', RAW), EYE = glow('#ffb648', 0.9), TRUNK: Skin = ['hips', 'spine', 'chest'], GUM: Paint = { c: '#4a3034', raw: true, noise: 0.1 };
/** Rumpfhaut: a = 0 oben, ±π/2 Flanke */
function hide(a: number, t: number, k = 1): V3 { let i = 0; while (i < HULL.length - 2 && t > HULL[i + 1]![0]) i++; const p = HULL[i]!, q = HULL[i + 1]!, f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), w = lerp(p[1], q[1], f), up = lerp(p[2], q[2], f), dn = lerp(p[3], q[3], f); return [Math.sin(a) * w * k, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5 + Math.cos(a) * ((up + dn) / 2) * k, Q.len * (t - 0.5)]; }

export function warHound(detail: number): FigureModel {
  const rig = quadRig(Q), CH: V3[] = [[0.03, 0.82, 0.5], [0.04, 0.7, 0.54], [0.05, 0.56, 0.55], [0.06, 0.44, 0.54]]; rig.chain('kette', 'neck', CH, { stiff: 0.03, gravity: 11, drag: 2.2, collide: false }); const s = new Sculpt(rig, detail);
  s.loft(HULL.map(([t, w, up, dn]): Ring => ({ p: [0, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5, Q.len * (t - 0.5)], r: [w, (up + dn) / 2], v: t, n: 2.15 })), COAT, { skin: TRUNK, seg: 12, crease: 60, caps: true, hatch: 0.1, shade: (a, t) => 1 + 0.2 * Math.cos(t * 62) * Math.abs(Math.cos(a)) * bump(t, 0.72, 0.17) });
  // Sattel aus dunklem Fell, Rückgrat, Hüftknochen, Rippen, Narben
  s.cloth((u, v) => { const t = lerp(1.02, -0.02, v), w = 0.95 * (0.7 + 0.3 * Math.sin(v * 13)) * Math.sin(Math.min(1, v * 6 + 0.3) * PI * 0.5); return hide((u - 0.5) * 2 * w, t, 1.05); }, SADDLE, { skin: TRUNK, nu: 5, nv: 9, from: [0, 0.75, 0], thick: 0.012, noOcc: true, line: false, wear: 0.05 });
  for (let i = 0; i < 9; i++) { const p = hide(0, lerp(0.98, 0.04, i / 8), 1.04); s.ball([p[0], p[1] + 0.004, p[2]], [0.022, 0.024, 0.034], SADDLE, { skin: TRUNK, seg: 5, rows: 3, noOcc: true }); }
  for (const m of [1, -1]) { s.ball(hide(m * 0.72, 0.03, 1.02), [0.045, 0.04, 0.06], COAT, { skin: 'hips', seg: 6, rows: 4 }); for (const t of [0.56, 0.65, 0.74, 0.83]) s.tube([hide(m * 0.95, t + 0.02, 1.02), hide(m * 1.5, t, 1.04), hide(m * 2.1, t - 0.05, 1.02)], 0.014, COAT, { skin: TRUNK, seg: 4, steps: 4, noOcc: true }); }
  for (const [a, t, l] of [[1.25, 0.24, 0.16], [1.0, 0.4, 0.2], [-1.2, 0.62, 0.22], [-0.9, 0.16, 0.18], [1.4, 0.9, 0.16]] as const) s.tube([hide(a - 0.25, t + l * 0.5, 1.06), hide(a, t, 1.07), hide(a + 0.3, t - l * 0.4, 1.06)], 0.013, SCAR, { skin: TRUNK, seg: 4, steps: 4, noOcc: true, line: false });
  s.loft([{ p: [0, 0.86, 0.26], r: [0.1, 0.15] }, { p: [0, 0.97, 0.4], r: [0.08, 0.115] }, { p: [0, 1.08, 0.49], r: [0.07, 0.09] }, { p: [0, 1.19, 0.57], r: [0.072, 0.08] }], COAT, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 9, crease: 60, hatch: 0.1 });

  // ---- Läufe: lang, sehnig, harte Gelenke, kleine Pfoten
  s.both(() => { for (const [n, L, b] of [['frontL', Q.front, -1], ['backL', Q.back, 1]] as const) {
    const a = rig.at(n + 'U'), y = (d: number) => a[1] - d, U = L[0], M = U + L[1], F = M + L[2], sk: Skin = [n + 'U', n + 'M', n + 'F'], st: [number, number, number][] = b < 0 ? [[-0.08, 0.065, 0], [U * 0.3, 0.076, 0], [U * 0.8, 0.045, 0.005], [U + 0.04, 0.047, 0], [M - 0.05, 0.03, 0], [M + 0.03, 0.036, 0], [F - 0.03, 0.034, 0]] : [[-0.05, 0.08, 0], [U * 0.3, 0.112, 0.02], [U * 0.75, 0.064, 0], [U + 0.05, 0.042, -0.012], [M - 0.03, 0.028, -0.016], [M + 0.03, 0.036, -0.006], [F - 0.03, 0.034, 0]];
    s.loft(st.map(([d, r, z]): Ring => ({ p: [a[0] * (d < 0 ? 0.8 : 1), y(d), a[2] + z], r: [r * 0.86, r * 1.28] })), COAT, { skin: sk, seg: 8, crease: 60, flat: true, caps: 'start', hatch: 0.1 });
    // Pfote gegen die Schräge des Mittelfußes gedreht: Sie steht flach auf
    s.at([a[0], y(F), a[2]], [b < 0 ? 0.1 : 0.42, 0, 0], 1, () => { s.loft([[0.05, -0.04, 0.034, 0.028], [0.046, 0, 0.048, 0.042], [0.034, 0.07, 0.056, 0.034], [0.02, 0.115, 0.04, 0.02]].map(([h, z, x, r]) => ({ p: [0, h!, z!] as V3, r: [x!, r!] as [number, number] })), PALE, { skin: n + 'F', seg: 7, caps: true, crease: 50 }); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.03; s.horn([[x, 0.03, 0.1], [x, 0.004, 0.17]], 0.013, DARK, { skin: n + 'F', seg: 4, steps: 1 }); } });
    s.horn([[a[0], y(b < 0 ? U : M) + 0.02, a[2] - 0.03], [a[0], y(b < 0 ? U : M) + 0.03, a[2] - 0.085]], 0.032, COAT, { skin: n + (b < 0 ? 'M' : 'F'), seg: 5, steps: 1, noOcc: true }); // Ellbogen, Fersenbein
  } });

  // ---- Kopf: breiter Schädel, langer kantiger Fang, helle Blesse, gestutzte Ohren, Lefze rechts zerrissen
  const h = rig.at('head'), j = rig.at('jaw'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], J = (x: number, y: number, z: number): V3 => [x, j[1] + y, j[2] + z];
  s.loft([[-0.1, 0.01, 0.075, 0.08], [-0.02, 0.035, 0.112, 0.1], [0.07, 0.025, 0.108, 0.088], [0.13, 0.0, 0.074, 0.064], [0.2, -0.008, 0.06, 0.054], [0.32, -0.016, 0.056, 0.047], [0.36, -0.018, 0.034, 0.03]].map(([z, y, w, r]) => ({ p: P(0, y!, z!), r: [w!, r!] as [number, number], n: 2.6 })), COAT, { skin: 'head', seg: 10, caps: true, crease: 45, hatch: 0.1 });
  s.cloth((u, v) => { const z = lerp(0.12, 0.35, v), w = lerp(0.052, 0.054, v), a = (u - 0.5) * 2.7; return P(Math.sin(a) * w * 1.13, lerp(0.004, -0.014, v) + Math.cos(a) * lerp(0.063, 0.05, v), z); }, PALE, { skin: 'head', nu: 5, nv: 4, from: P(0, -0.05, 0.2), thick: 0.006, noOcc: true, line: false }); s.ball(P(0, 0.012, 0.357), [0.034, 0.026, 0.026], DARK, { skin: 'head', seg: 7, rows: 4, noOcc: true });
  { const f = (u: number, v: number): V3 => { const x = (u - 0.5) * 2; return P(x * lerp(0.1, 0.046, v), lerp(0.13, 0.068, v) - 0.03 * x * x + 0.016 * Math.sin(v * PI), lerp(-0.035, 0.17, v)); }; s.plate(f, BLACK, { skin: 'head', trimPaint: BLACKL, nu: 3, nv: 3, trim: 0.14, from: P(0, 0, 0), thick: 0.018, crease: 18 }); scratched(s, f, [0.5, 0.42], [0.26, 0.22], 'head', P(0, 0, 0), 0.026); }
  s.both((sd) => { s.ball(P(0.082, 0.042, 0.1), [0.026, 0.024, 0.026], DARK, { skin: 'head', seg: 6, rows: 4, noOcc: true, line: false }); s.ball(P(0.092, 0.045, 0.112), [0.02, 0.019, 0.018], EYE, { skin: 'head', seg: 6, rows: 4, noOcc: true, line: false });
    s.loft([{ p: P(0.07, 0.09, -0.05), r: [0.036, 0.03] }, { p: P(0.095, 0.17, -0.07), r: [0.03, 0.016] }, { p: P(0.104, sd > 0 ? 0.25 : 0.2, -0.09), r: [sd > 0 ? 0.004 : 0.018, 0.005] }], SADDLE, { skin: 'head', seg: 5, caps: 'end', crease: 30 });
    s.horn([P(0.046, -0.045, 0.31), P(0.05, -0.115, 0.305)], 0.017, FANG, { skin: 'head', seg: 4, steps: 1, taper: 1, noOcc: true }); for (const z of [0.255, 0.21, 0.165]) s.horn([P(0.051, -0.045, z), P(0.05, -0.08, z)], 0.013, FANG, { skin: 'head', seg: 4, steps: 1, taper: 1, noOcc: true }); s.horn([J(0.034, 0.0, 0.265), J(0.038, 0.07, 0.272)], 0.014, FANG, { skin: 'jaw', seg: 4, steps: 1, taper: 1, noOcc: true });
    s.tube([P(0.055, -0.04, 0.33), P(0.063, -0.05, 0.2), P(0.07, -0.04, 0.1)], 0.012, GUM, { skin: 'head', seg: 4, steps: 3, noOcc: true }); });
  s.tube([P(-0.03, 0.055, 0.25), P(-0.064, 0.0, 0.22), P(-0.06, -0.045, 0.19)], 0.012, SCAR, { skin: 'head', seg: 4, steps: 4, noOcc: true, line: false });
  s.loft([[-0.06, -0.012, 0.062, 0.028], [0.06, -0.024, 0.056, 0.026], [0.2, -0.018, 0.046, 0.02], [0.3, -0.006, 0.026, 0.014]].map(([z, y, w, r]) => ({ p: J(0, y!, z!), r: [w!, r!] as [number, number] })), COAT, { skin: 'jaw', seg: 7, caps: true, crease: 50 }); s.loft([[0.0, 0.03], [0.12, 0.034], [0.24, 0.024], [0.27, 0.006]].map(([z, w]) => ({ p: J(0, 0.008, z!), r: [w!, 0.01] as [number, number] })), { c: '#a8615f', raw: true, noise: 0.1 }, { skin: 'jaw', seg: 5, caps: true, noOcc: true });

  // ---- Halsband: breites Eisen mit Stacheln, daran drei Glieder einer gerissenen Kette
  { const a = h, n = rig.at('neck2'), c: V3 = [0, lerp(n[1], a[1], 0.1), lerp(n[2], a[2], 0.05)]; s.at(c, [0.62, 0, 0], 1, () => { s.loft([[-0.05, 0.96], [-0.045, 1.14], [0.045, 1.12], [0.05, 0.94]].map(([y, k]) => ({ p: [0, y!, 0] as V3, r: [0.088 * k!, 0.104 * k!] as [number, number] })), IRON, { skin: 'neck2', seg: 12, flat: true, crease: 25, noOcc: true }); for (let i = 0; i < 9; i++) { const b = (i / 9) * 2 * PI, x = Math.sin(b), z = Math.cos(b); s.horn([[x * 0.098, 0, z * 0.115], [x * 0.19, 0.012, z * 0.21]], 0.028, STEEL, { skin: 'neck2', seg: 5, steps: 1, taper: 1, crease: 15, noOcc: true }); } }); }
  s.keep(() => {
    for (let i = 0; i < 4; i++) { const p = curve(CH, (i + 0.4) / 4), k = 'kette' + Math.min(2, Math.floor(((i + 0.4) / 4) * 3)); s.at(p, [0, i % 2 ? PI / 2 : 0, 0.1], 1, () => s.tube([0, 1, 2, 3, 4, 5, 6].map((q): V3 => { const b = (q / 6) * 2 * PI; return i === 3 && q > 4 ? [Math.sin(b) * 0.05, Math.cos(b) * 0.03 - 0.03, 0.02] : [Math.sin(b) * 0.032, Math.cos(b) * 0.06, 0]; }), 0.015, IRON, { skin: k, seg: 4, steps: 7, caps: i === 3, noOcc: true, crease: 25 })); }
  });
  s.cloth((u, v) => { const t = lerp(0.6, 0.68, u); return hide(v * 2 * PI, t, 1.09); }, HIDE, { skin: TRUNK, nu: 2, nv: 14, from: [0, 0.75, 0.1], thick: 0.016, crease: 50, hatch: 1.4, noOcc: true });
  // Rute: dünn, Spitze hell
  { const T = Q.tail!; s.tube([[0, 0.81, -0.38], ...T], (t) => 0.036 * (1 - 0.72 * t), COAT, { skin: ['hips', 'tail0', 'tail1', 'tail2', 'tail3'], seg: 6, steps: 9, hatch: 0.1 }); }
  return {
    key: 'war_hound', geometry: s.finish({ aoReach: 0.35 }), rig, style: 'claw', height: 1.35, bound: 1.6, size: 1.02, tip: [0, -0.03, 0.36], quad: { spec: Q, gallop: 1, heavy: 0, fold: 0.5 }, dissolve: '#a89078', wind: 0.5,
    stance: { hip: [0, -0.07, 0], hipR: [0.04, 0, 0], chest: [0.5, 0, 0], head: [-0.28, 0, 0], fR: [-0.02, 0, 0.08], fL: [0.02, 0, -0.06], dR: [-0.03, 0, -0.14], dL: [0.03, 0, 0.06] },
    clips: { attack1: { k: SNAP, o: { strike: true, heft: 0.4 } }, leap: { k: HEEL, o: { strike: true, sustain: true, fullBody: true, heft: 0.5 } }, roar: { k: BARK } }, moves: { hound_snap: { k: SNAP, o: { strike: true, heft: 0.4 }, more: [{ k: SNAP.map(flip), o: { strike: true, heft: 0.4 } }] }, hound_heel: { k: HEEL, o: { strike: true, sustain: true, fullBody: true, heft: 0.5 } } },
  };
}
const flip = (k: Key): Key => { const m = (v?: V3): V3 | undefined => v && [v[0], -v[1], -v[2]], r = { ...k }; for (const n of ['hipR', 'spine', 'chest', 'head'] as const) if (k[n]) r[n] = m(k[n])!; return r; };
/** Zuschnappen: Kopf tief zwischen den Schultern, ein Biss von unten, dann schüttelt er sein Opfer */
const SNAP: Key[] = [
  { u: 0.5, hip: [0, -0.18, -0.14], hipR: [0.1, 0.05, 0], spine: [0.12, 0.05, 0], chest: [0.9, 0.12, 0], head: [-0.6, 0.05, 0], jaw: 0.1, fR: [-0.05, 0, 0.2], fL: [0.05, 0, 0.06] }, { u: 0.86, hip: [0, -0.26, -0.26], hipR: [0.14, 0.08, 0], spine: [0.22, 0.06, 0], chest: [1.05, 0.2, 0.1], head: [-0.6, 0.12, 0.14], jaw: 0.7, fR: [-0.05, 0, 0.2], fL: [0.05, 0, 0.06] },
  { u: 0.98, chest: [0.6, 0.05, 0], head: [-0.5, 0, 0], jaw: 1.2, fR: [-0.05, 0.16, 0.4] }, { u: 1.06, hip: [0, -0.06, 0.26], hipR: [-0.02, 0, 0], spine: [-0.12, 0, 0], chest: [0.42, 0, 0], head: [-0.4, 0, 0], jaw: 0.12, fR: [-0.05, 0, 0.5], fL: [0.05, 0, 0.36], dR: [-0.03, 0, -0.4], dL: [0.03, 0, -0.28] },
  { u: 1.3, hip: [0.02, -0.12, 0.24], spine: [0.0, -0.12, 0], chest: [0.55, -0.4, -0.2], head: [-0.3, -0.3, -0.46], jaw: 0.04 }, { u: 1.5, spine: [0, 0.12, 0], chest: [0.55, 0.4, 0.2], head: [-0.3, 0.3, 0.46], jaw: 0.04 }, { u: 1.7, spine: [0, -0.06, 0], chest: [0.5, -0.24, -0.1], head: [-0.3, -0.18, -0.3], jaw: 0.05 }, { u: 2.1, hip: [0, -0.12, 0.08], chest: [0.4, 0.05, 0], head: [-0.24, 0, 0], jaw: 0.4, fR: [-0.03, 0, 0.3], fL: [0.03, 0, 0.2], dR: [-0.03, 0, -0.24], dL: [0.03, 0, -0.1] },
];
/** Fersenbiss: flach gestreckter Satz, der Kopf fegt quer über den Boden und packt von der Seite zu */
const HEEL: Key[] = [
  { u: 0.5, hip: [0, -0.3, -0.18], hipR: [-0.02, 0.1, 0], spine: [0.3, 0.1, 0], chest: [0.86, 0.2, 0], head: [-0.6, 0.1, 0], jaw: 0.1, fR: [-0.04, 0, 0.22], fL: [0.04, 0, 0.12], dR: [-0.04, 0, 0.1], dL: [0.04, 0, 0.18] }, { u: 0.86, hip: [0, -0.4, -0.3], hipR: [-0.04, 0.12, 0], spine: [0.36, 0.12, 0], chest: [0.9, 0.3, 0.1], head: [-0.6, 0.16, 0.2], jaw: 0.4 },
  { u: 1.06, hip: [0, -0.1, 0.1], hipR: [-0.14, 0, 0], spine: [-0.1, 0, 0], chest: [0.7, 0.1, 0.1], head: [-0.4, 0, 0.3], jaw: 1, fR: [-0.02, 0.34, 0.5], fL: [0.02, 0.4, 0.42], dR: [-0.03, 0, -0.5], dL: [0.03, 0, -0.44] }, { u: 1.4, hip: [0, -0.12, 0.3], hipR: [0.02, 0, 0.05], spine: [-0.2, 0, 0], chest: [0.8, 0.0, 0.2], head: [-0.4, 0, 0.6], jaw: 1.3, fR: [-0.02, 0.24, 0.72], fL: [0.02, 0.3, 0.64], dR: [-0.02, 0.24, -0.66], dL: [0.02, 0.2, -0.7] },
  { u: 1.72, hip: [0, -0.24, 0.34], hipR: [0.2, -0.06, 0], spine: [-0.02, -0.05, 0], chest: [0.94, -0.08, 0.1], head: [-0.6, -0.05, 0.5], jaw: 0.1, fR: [-0.06, 0, 0.5], fL: [0.06, 0, 0.44], dR: [-0.03, 0.3, -0.2], dL: [0.03, 0.26, -0.26] }, { u: 2.1, hip: [0, -0.34, 0.12], hipR: [0.1, -0.2, 0], spine: [0.2, -0.14, 0], chest: [0.9, -0.5, -0.2], head: [-0.5, -0.4, -0.2], jaw: 0.04, fR: [-0.06, 0, 0.42], fL: [0.06, 0, 0.36], dR: [-0.05, 0, 0.1], dL: [0.05, 0, 0.16] }, { u: 2.5, hip: [0, -0.16, 0.02], chest: [0.4, 0.3, 0], head: [-0.2, 0.2, 0], jaw: 0.3 },
];
/** Bellen: dreimal aus der Brust, jedes Mal rucken die Vorderläufe */
const BARK: Key[] = [
  { u: 0.6, hip: [0, -0.14, -0.08], chest: [0.4, 0, 0], head: [-0.3, 0, 0], jaw: 0 }, ...[1.0, 1.4, 1.8].flatMap((u): Key[] => [{ u, hip: [0, 0.0, 0.05], hipR: [-0.08, 0, 0], chest: [0.02, 0, 0], head: [-0.4, 0, 0], jaw: 1.1, fR: [-0.05, 0.05, 0.16], fL: [0.05, 0.04, 0.1] }, { u: u + 0.2, hip: [0, -0.12, -0.02], hipR: [0.04, 0, 0], chest: [0.26, 0, 0], head: [-0.2, 0, 0], jaw: 0.15, fR: [-0.05, 0, 0.14], fL: [0.05, 0, 0.08] }]), { u: 2.5, hip: [0, -0.08, 0] },
];
