/** Sandschakal: hager wie ein Gerippe, sandfarben mit dunklem Sattel, die Ohren so lang wie der Schädel. Knochenmaske, um den Hals ein schwerer Messingring mit abgerissener Kette: Er gehörte einmal jemandem. Die Ohren spielen einzeln, legen sich vor dem Sprung an und klappen im Licht zusammen. */
import * as THREE from 'three';
import { quadRig, type QuadSpec } from '../anim/quad';
import { C, type Key } from '../anim/pose';
import type { V3 } from '../core/rig';
import { Sculpt, curve, type Ring, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { cloth, leather } from '../parts/body';
import { links } from './enemies_b_bits';
import { tuft } from './enemies_c_bits';
import { PI, VOID, W, bind, bump, has, lerp, raw, soft, tail as strip } from './desert_kit';

const Q: QuadSpec = { hipH: 0.8, shH: 0.86, len: 0.78, hipW: 0.105, shW: 0.115, front: [0.36, 0.33, 0.17], back: [0.33, 0.3, 0.17], neckAt: [0, 0.93, 0.36], neck: [0, 0.2, 0.2], headOff: [0, -0.03, 0.02], tail: [[0, 0.83, -0.4], [0, 0.7, -0.54], [0.02, 0.52, -0.62], [0.03, 0.36, -0.7]], tailOpt: { stiff: 0.07, gravity: 4 } };
/** Rumpf: t, halbe Breite, Höhe über und unter der Achse; der Bauch ist fast weg */
const HULL: [number, number, number, number][] = [[-0.12, 0.04, 0.02, 0.05], [-0.03, 0.095, 0.06, 0.12], [0.14, 0.1, 0.065, 0.1], [0.4, 0.075, 0.06, 0.08], [0.64, 0.12, 0.08, 0.2], [0.86, 0.13, 0.1, 0.25], [1.03, 0.1, 0.09, 0.19], [1.12, 0.05, 0.05, 0.09]];
const TR: Skin = ['hips', 'spine', 'chest'], FUR = leather('#bb9d6e', '#94754e', { ...raw, stipple: true }), PALE = leather('#dcc08c', '#c0a06c', { ...raw, stipple: true }), DARK = leather('#4a3730', '#352824', { ...raw, stipple: true }), MANE = cloth('#54403a', '#8d6c4a', raw), EAR = leather('#80604a', '#614739', { ...raw, stipple: true });
function hide(a: number, t: number, k = 1): V3 { let i = 0; while (i < HULL.length - 2 && t > HULL[i + 1]![0]) i++; const p = HULL[i]!, q = HULL[i + 1]!, f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), up = lerp(p[2], q[2], f), dn = lerp(p[3], q[3], f); return [Math.sin(a) * lerp(p[1], q[1], f) * k, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5 + Math.cos(a) * ((up + dn) / 2) * k, Q.len * (t - 0.5)]; }

/** Biss: Hals wie eine Feder zurück, langer Ausfall, dann reißt er zur Seite */
const snap = (g: 1 | -1): Key[] => [
  { u: 0.45, hip: [0, -0.14, -0.14], hipR: [0.02, 0.08 * g, 0], spine: [0.1, 0.1 * g, 0], chest: [-0.1, 0.24 * g, 0], head: [0.12, 0.1 * g, 0], jaw: 0.2, fR: [-0.03, 0, 0.08], fL: [0.03, 0, 0.02] },
  { u: 0.86, hip: [0.02 * g, -0.26, -0.28], hipR: [-0.04, 0.12 * g, 0.04 * g], spine: [0.2, 0.14 * g, 0], chest: [-0.34, 0.34 * g, 0.12 * g], head: [0.34, 0.14 * g, 0], jaw: 0.9, ...(g > 0 ? { fR: [-0.03, 0.12, 0.12] } : { fL: [0.03, 0.12, 0.12] }) },
  { u: 1.06, hip: [0, -0.1, 0.34], hipR: [0.03, -0.04 * g, 0], spine: [-0.1, -0.05 * g, 0], chest: [0.42, -0.04 * g, 0], head: [-0.22, -0.04 * g, 0], jaw: 0.1, fR: [-0.05, 0, 0.5], fL: [0.05, 0, 0.42], dR: [-0.03, 0, -0.4], dL: [0.03, 0, -0.3] },
  { u: 1.32, hip: [0.02 * g, -0.18, 0.3], hipR: [0.06, -0.16 * g, -0.06 * g], spine: [0.02, -0.16 * g, 0], chest: [0.44, -0.52 * g, -0.3 * g], head: [0.02, -0.4 * g, -0.5 * g], jaw: 0.04 }, { u: 1.56, chest: [0.4, 0.34 * g, 0.24 * g], head: [0.02, 0.26 * g, 0.44 * g], jaw: 0.04, hip: [0, -0.15, 0.22] },
  { u: 1.95, hip: [0, -0.1, 0.12], chest: [0.24, -0.1 * g, 0], head: [0, -0.06 * g, -0.1 * g], jaw: 0.3, fR: [-0.04, 0, 0.32], fL: [0.04, 0, 0.24], dR: [-0.03, 0, -0.24], dL: [0.03, 0, -0.1] },
];
/** Sprung: flach an den Boden gepresst, dann lang gestreckt durch die Luft */
const pounce: Key[] = [
  { u: 0.5, hip: [0, -0.34, -0.16], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.34, 0, 0], head: [-0.2, 0, 0], jaw: 0.05, fR: [-0.03, 0, 0.26], fL: [0.03, 0, 0.18], dR: [-0.05, 0, 0.04], dL: [0.05, 0, 0.14] },
  { u: 0.9, hip: [0.03, -0.44, -0.24], hipR: [0.02, 0, 0], spine: [0.22, 0, 0], chest: [0.36, 0, 0], head: [-0.24, 0, 0], jaw: 0.25, dR: [-0.05, 0, 0.1], dL: [0.05, 0, 0.2] },
  { u: 1.1, hip: [0, 0.06, 0.16], hipR: [-0.42, 0, 0], spine: [-0.14, 0, 0], chest: [0.3, 0, 0], head: [0.04, 0, 0], jaw: 0.8, fR: [0, 0.46, 0.44], fL: [0, 0.58, 0.34], dR: [-0.03, 0, -0.6], dL: [0.03, 0, -0.52] },
  { u: 1.36, hip: [0, 0.34, 0.24], hipR: [-0.06, 0, 0], spine: [-0.24, 0, 0], chest: [0.12, 0, 0], head: [-0.1, 0, 0], jaw: 1.2, fR: [-0.02, 0.6, 0.86], fL: [0.02, 0.68, 0.78], dR: [-0.02, 0.5, -0.86], dL: [0.02, 0.44, -0.9] },
  { u: 1.66, hip: [0, 0.06, 0.2], hipR: [0.34, 0, 0], spine: [0, 0, 0], chest: [0.24, 0, 0], head: [-0.26, 0, 0], jaw: 1, fR: [-0.03, 0.1, 0.5], fL: [0.03, 0.18, 0.44], dR: [-0.03, 0.56, -0.3], dL: [0.03, 0.5, -0.36] },
  { u: 1.82, hip: [0, -0.24, 0.18], hipR: [0.26, 0, 0], spine: [0.24, 0, 0], chest: [0.44, 0, 0], head: [-0.22, 0, 0], jaw: 0.06, fR: [-0.06, 0, 0.4], fL: [0.06, 0, 0.34], dR: [-0.03, 0.26, 0.12], dL: [0.03, 0.2, 0.06] },
  { u: 2.1, hip: [0, -0.3, 0.1], hipR: [0.12, 0, 0], spine: [0.2, 0, 0], chest: [0.4, 0.24, 0.16], head: [-0.05, 0.2, 0.3], jaw: 0.05, dR: [-0.05, 0, 0.12], dL: [0.05, 0, 0.18] }, { u: 2.45, hip: [0, -0.14, 0.03], chest: [0.2, -0.1, -0.06], head: [0, -0.1, -0.1], fR: [-0.04, 0, 0.2], fL: [0.04, 0, 0.14] },
];
/** Gelächter statt Geheul: der Kopf fliegt in kurzen Stößen hoch, dreimal, viermal */
const laugh: Key[] = [
  { u: 0.5, hip: [0, -0.16, -0.05], hipR: [0.05, 0, 0], chest: [0.4, 0.14, 0], head: [0.16, 0.1, 0.1], jaw: 0.1 }, { u: 0.95, hip: [0, -0.1, -0.08], hipR: [-0.14, 0, 0], chest: [-0.34, 0, 0], head: [-0.16, 0, 0], jaw: 0.7, fR: [-0.06, 0, 0.1], fL: [0.06, 0, 0.02] },
  ...[1.1, 1.36, 1.62, 1.88].flatMap((u, i): Key[] => [{ u, hip: [0, -0.06, -0.1], hipR: [-0.22, 0, 0], spine: [-0.05, 0, 0], chest: [-0.62, i % 2 ? -0.16 : 0.14, 0], head: [-0.4, 0, i % 2 ? -0.14 : 0.12], jaw: 1.1 }, { u: u + 0.12, hip: [0, -0.1, -0.08], hipR: [-0.16, 0, 0], chest: [-0.44, 0, 0], head: [-0.24, 0, 0], jaw: 0.35 }]), { u: 2.4, hip: [0, -0.08, -0.03], hipR: [0, 0, 0], chest: [0.12, 0, 0], head: [0.02, 0, 0], jaw: 0.1 },
];

export function sandJackal(detail: number): FigureModel {
  const rig = quadRig(Q), h = rig.at('head'), j = rig.at('jaw'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], J = (x: number, y: number, z: number): V3 => [x, j[1] + y, j[2] + z], EL = rig.bone('x_ohrL', 'head', P(0.055, 0.075, -0.05)), ER = rig.bone('x_ohrR', 'head', P(-0.055, 0.075, -0.05));
  const CH: V3[] = [[0.06, 0.9, 0.5], [0.075, 0.79, 0.53], [0.08, 0.68, 0.53]]; rig.chain('kette', 'neck', CH, { stiff: 0.02, gravity: 13, drag: 1.8, collide: false });
  const s = new Sculpt(rig, detail);
  s.loft(HULL.map(([t, w, up, dn]): Ring => ({ p: [0, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5, Q.len * (t - 0.5)], r: [w, (up + dn) / 2], v: t, n: 2.1 })), FUR, { skin: TR, seg: 12, crease: 60, caps: true, hatch: 1.4, shade: (a, t) => 1 + 0.42 * Math.cos(t * 52) * Math.max(0, Math.abs(Math.cos(a)) - 0.2) * bump(t, 0.68, 0.17) });
  s.loft([{ p: [0, 0.84, 0.24], r: [0.105, 0.14] }, { p: [0, 0.93, 0.36], r: [0.085, 0.115] }, { p: [0, 1.04, 0.47], r: [0.066, 0.08] }, { p: [0, 1.13, 0.56], r: [0.066, 0.07] }], FUR, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 9, crease: 60, hatch: 1.3 });
  // dunkler Sattel mit gezacktem Rand, darüber der kurze Kamm
  s.cloth((u, v) => { const t = lerp(1.04, -0.02, v), w = (0.86 + 0.22 * bump(t, 0.75, 0.2)) * (1 + 0.16 * Math.sin(v * 38)); return hide(lerp(-w, w, u), t, 1.045); }, DARK, { skin: TR, nu: 7, nv: 12, from: [0, 0.7, 0], thick: 0.006, crease: 60, line: false, hatch: 0.1 });
  for (let i = 0; i < 13; i++) { const t = i / 12, b: V3 = i < 7 ? curve([[0, 0.95, 0.22], [0, 1.0, 0.33], [0, 1.09, 0.43], [0, 1.18, 0.52]], 1 - i / 7) : hide(0, lerp(0.86, 0.1, (i - 7) / 5), 0.94), l = i < 8 ? 0.17 - 0.006 * i : 0.11; tuft(s, i % 2 ? MANE : DARK, [b, [b[0] + 0.015 * (i % 2 ? 1 : -1), b[1] + l * 0.42, b[2] - l * 0.5], [b[0] + 0.02 * (i % 2 ? 1 : -1), b[1] + l * 0.34, b[2] - l * 1.3]], 0.05 - 0.012 * t, i < 7 ? ['chest', 'neck', 'neck2', 'head'] : TR); }
  s.both((g) => {
    for (const [n, L, b] of [['frontL', Q.front, -1], ['backL', Q.back, 1]] as const) {
      const a = rig.at(n + 'U'), y = (d: number) => a[1] - d, U = L[0], M = U + L[1], F = M + L[2], sk: Skin = [n + 'U', n + 'M', n + 'F'];
      const st: [number, number, number][] = b < 0 ? [[-0.05, 0.05, 0], [U * 0.3, 0.056, 0], [U * 0.8, 0.036, 0.004], [U + 0.04, 0.034, 0], [M - 0.06, 0.024, 0], [M + 0.03, 0.028, 0], [F - 0.03, 0.028, 0]] : [[-0.04, 0.058, 0], [U * 0.3, 0.078, 0.012], [U * 0.75, 0.05, 0.004], [U + 0.05, 0.034, -0.012], [M - 0.03, 0.022, -0.014], [M + 0.03, 0.03, -0.006], [F - 0.03, 0.027, 0]];
      s.loft(st.map(([d, r, z], i): Ring => ({ p: [a[0] * (d < 0 ? 0.8 : 1), y(d), a[2] + z], r: [r * 0.9, r * 1.35], v: i / 6 })), { ...FUR, c2: DARK.c }, { skin: sk, seg: 7, crease: 60, flat: true, caps: 'start', hatch: 1.3 });
      s.loft([{ p: [a[0], y(F) + 0.035, a[2] - 0.035], r: [0.028, 0.024] }, { p: [a[0], y(F) + 0.036, a[2] + 0.02], r: [0.038, 0.034] }, { p: [a[0], y(F) + 0.024, a[2] + 0.085], r: [0.036, 0.022] }, { p: [a[0], y(F) + 0.014, a[2] + 0.11], r: [0.022, 0.012] }], DARK, { skin: n + 'F', seg: 7, caps: true, crease: 50 });
      if (n === 'frontL' && g > 0) for (const d of [M + 0.02, M + 0.052]) s.loft([[-0.012, 0.03], [0, 0.043], [0.012, 0.03]].map(([q, r]) => ({ p: [a[0], y(d) + q!, a[2]] as V3, r: [r! * 0.9, r!] as [number, number] })), W.brass, { skin: n + 'F', seg: 7, crease: 30, noOcc: true }); // zwei Spangen am linken Vorderlauf
      if (n === 'backL' && g < 0) { for (const [d, q] of [[U + 0.1, 0.04], [U + 0.16, 0.036], [U + 0.22, 0.034]] as const) bind(s, [a[0], y(d), a[2] - 0.012], [q * 0.95, q * 1.2], 0.028, [0.2, 0.14], d > U + 0.12 && d < U + 0.2 ? W.linenD : W.linen, n + 'M', 7); strip(s, [[a[0], y(U + 0.12), a[2] - 0.05], [a[0] + 0.02, y(U + 0.18), a[2] - 0.11], [a[0], y(U + 0.28), a[2] - 0.13]], 0.022, W.linen, n + 'M'); }
    }
  });
  // Rute: dünn und sehnig, erst am Ende eine dunkle Quaste
  const tk: Skin = ['hips', 'tail0', 'tail1', 'tail2'], TL = Q.tail!; s.tube([[0, 0.83, -0.36], ...TL], (t) => 0.028 - 0.012 * t, FUR, { skin: tk, seg: 6, steps: 7, hatch: 0.1 }); for (let i = 0; i < 6; i++) { const b = curve(TL, 0.66 + 0.05 * i), a = i * 2.2, l = 0.17; tuft(s, i % 2 ? MANE : DARK, [b, [b[0] + Math.sin(a) * 0.05, b[1] - l * 0.5, b[2] - 0.05 + Math.cos(a) * 0.04], [b[0] + Math.sin(a) * 0.03, b[1] - l * 1.15, b[2] - 0.07]], 0.036, 'tail2'); }
  // Halsring mit gebrochener Kette und dem Zeichen des Turms
  s.keep(() => {
    s.at([0, 1.0, 0.43], [0.72, 0, 0], 1.12, () => { s.loft([[-0.036, 0.098], [-0.03, 0.128], [0, 0.136], [0.03, 0.128], [0.036, 0.098]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r! * 0.94, r! * 1.04] as [number, number] })), W.brass, { skin: 'neck', seg: 12, flat: true, crease: 26 }); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; s.ball([Math.sin(a) * 0.128, 0, Math.cos(a) * 0.142], [0.014, 0.014, 0.014], W.brassL, { skin: 'neck', seg: 5, rows: 3, noOcc: true }); } });
    links(s, CH, 4, 0.045, W.brassD, (t: number): Skin => 'kette' + Math.min(1, Math.floor(t * 2)), { thick: 0.012, seg: 4 });
  });
  // Schädel und Maske: schmal, lang, mit einem Sprung über dem linken Auge
  const sk = 'head'; s.loft([{ p: P(0, 0.0, -0.1), r: [0.066, 0.068] }, { p: P(0, 0.02, -0.03), r: [0.088, 0.086] }, { p: P(0, 0.005, 0.06), r: [0.07, 0.06] }, { p: P(0, -0.01, 0.12), r: [0.036, 0.03] }], FUR, { skin: sk, seg: 9, caps: true, crease: 60 });
  s.loft([[-0.04, 0.072, 0.07, 0.022, 0.045], [0.02, 0.094, 0.075, 0.04, 0.036], [0.07, 0.076, 0.07, 0.042, 0.028], [0.12, 0.048, 0.05, 0.036, 0.014], [0.22, 0.036, 0.038, 0.03, 0], [0.31, 0.033, 0.035, 0.026, -0.01], [0.355, 0.024, 0.022, 0.018, -0.012], [0.37, 0.008, 0.008, 0.008, -0.014]].map(([z, w, u, d, y]): Ring => ({ p: P(0, y!, z!), r: [w!, d!], back: u!, n: 2.4, f: (a) => 1 + 0.08 * bump(a, 1.5 * PI, 0.35) - 0.07 * bump(Math.abs(a - 1.5 * PI), 0.75, 0.25) })), W.bone, { skin: sk, seg: 11, caps: true, crease: 42, hatch: 0.1 });
  s.ball(P(0, 0.008, 0.358), [0.02, 0.018, 0.02], VOID, { skin: sk, seg: 6, rows: 3, noOcc: true });
  s.tube([P(0.03, 0.112, 0.02), P(0.045, 0.1, 0.055), P(0.034, 0.082, 0.09), P(0.044, 0.062, 0.12)], 0.0055, VOID, { skin: sk, seg: 3, steps: 4, noOcc: true, line: false });
  s.both((g) => {
    s.at(P(0.058, 0.06, 0.08), [0, 0.55, -0.55], 1, () => { s.ball([0, 0, 0], [0.042, 0.025, 0.024], VOID, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.gem([0, 0, 0.014], 0.0085, 0.014, W.tq, { skin: sk, seg: 5, noOcc: true, waist: 0.3 }); });
    s.tube([P(0.044, -0.004, 0.13), P(0.086, 0.01, 0.06), P(0.096, 0.024, -0.02)], (t) => 0.01 + 0.007 * Math.sin(t * PI), W.bone, { skin: sk, seg: 4, steps: 3 });
    s.horn([P(0.03, -0.024, 0.31), P(0.032, -0.065, 0.316), P(0.027, -0.09, 0.3)], 0.012, W.boneD, { skin: sk, seg: 4, steps: 2, noOcc: true }); s.horn([J(0.024, 0.004, 0.27), J(0.027, 0.034, 0.275), J(0.024, 0.055, 0.27)], 0.009, W.boneD, { skin: 'jaw', seg: 4, steps: 1, noOcc: true });
    // Ohr: hohe Tüte, außen Fell, innen dunkel; das rechte ist geschlitzt
    const e = g > 0 ? 'x_ohrL' : 'x_ohrR', E = (x: number, y: number, z: number): V3 => P(0.055 + x, 0.075 + y, -0.05 + z), H = 0.42, ear = (k: number, dz: number, p: typeof FUR, line: boolean) => s.loft([[0, 0.05, 0.034], [0.18, 0.072, 0.034], [0.42, 0.08, 0.028], [0.68, 0.06, 0.022], [0.88, 0.032, 0.016], [g > 0 ? 1.04 : 0.93, g > 0 ? 0.007 : 0.02, 0.007]].map(([v, w, d]): Ring => ({ p: E(0.022 + v! * 0.1, v! * H - 0.02, -0.03 - 0.07 * v! + dz), r: [w! * k, d! * (k < 1 ? 0.7 : 1)], n: 2.3 })), p, { skin: e, seg: 7, caps: true, crease: 40, hatch: 0.1, ...(line ? {} : { line: false, noOcc: true }) });
    ear(1, 0, FUR, true); ear(0.62, 0.019, EAR, false);
  });
  s.loft([{ p: J(0, -0.006, -0.05), r: [0.052, 0.026] }, { p: J(0, -0.02, 0.05), r: [0.042, 0.022] }, { p: J(0, -0.014, 0.19), r: [0.026, 0.016] }, { p: J(0, -0.004, 0.3), r: [0.015, 0.012] }], DARK, { skin: 'jaw', seg: 6, caps: true, crease: 50 });

  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), k = soft(), PRESS: Record<string, number> = { attack1: 0.9, leap: 1, dash: 1, hit: 0.8, stagger: 0.7, death: 0.5 };
  return {
    key: 'sand_jackal', geometry: s.finish({ aoReach: 0.3 }), rig, style: 'claw', height: 1.3, bound: 1.6, size: 0.96, tip: [0, -0.03, 0.36], quad: { spec: Q, gallop: 1, heavy: 0, fold: 0.5 }, dissolve: '#e6c88a', wind: 0.7,
    stance: { hip: [0, -0.07, 0], hipR: [0.04, 0, 0], chest: [0.24, 0, 0], head: [0.02, 0, 0], fR: [-0.02, 0, 0.08], fL: [0.02, 0, -0.05], dR: [-0.03, 0, -0.12], dL: [0.03, 0, 0.05] },
    clips: { attack1: { k: snap(1), o: { strike: true, heft: 0.4 }, more: [{ k: snap(-1), o: { strike: true, heft: 0.4 } }] }, leap: { k: pounce, o: { fullBody: true } }, roar: { k: laugh }, shout: { k: laugh },
      // Auftritt: schüttelt sich aus dem Sand. Tod: überschlägt sich im Lauf, zuckt, das Lachen bleibt stecken
      spawn: { o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01, add: (p, _t, u) => { const w = bump(u, 0.55, 0.2); p[C.hipR + 2]! += 0.22 * Math.sin(u * 52) * w; p[C.head + 2]! += 0.5 * Math.sin(u * 52 - 1.2) * w; } }, k: [{ u: 0, hip: [0, -0.62, 0], hipR: [0.1, 0, 0], chest: [0.5, 0, 0], head: [0.5, 0, 0] }, { u: 0.3, hip: [0, -0.3, 0], hipR: [-0.2, 0, 0], chest: [0.1, 0, 0], head: [-0.2, 0, 0], jaw: 0.4 }, { u: 0.75, hip: [0, -0.05, 0], hipR: [0, 0, 0], chest: [0.2, 0, 0], head: [-0.1, 0.1, 0.1], jaw: 0.8 }] },
      death: { o: { phased: false, dur: 1.3, hold: true, fullBody: true, blend: 0.06, add: (p, t, u) => { const w = bump(u, 0.72, 0.16); p[C.fR + 2]! += 0.12 * Math.sin(t * 34) * w; p[C.dL + 2]! += 0.12 * Math.sin(t * 31) * w; } }, k: [{ u: 0.12, hip: [0, 0.06, -0.06], hipR: [0.3, 0, 0], chest: [0.6, 0, 0], head: [0.7, 0.1, 0], jaw: 1.2, root: [0, 0, 0, 0, 0] }, { u: 0.36, hip: [0, -0.24, 0.1], hipR: [0.5, 0.1, 0.1], chest: [0.7, 0.1, 0], head: [0.8, 0.2, 0], jaw: 0.6, root: [-0.3, 0.1, -0.5, 0.08, 0.3] }, { u: 0.56, hip: [0, -0.36, 0], hipR: [0.05, 0, 0], chest: [0.1, -0.4, 0], head: [-0.3, -0.3, -0.2], jaw: 1, fR: [-0.1, 0.2, 0.4], fL: [0.05, 0.25, 0.3], dR: [-0.1, 0.2, -0.35], dL: [0.05, 0.25, -0.2], root: [-0.6, 0, -1.42, 0.03, 0.32] }, { u: 1, hip: [0, -0.38, 0], hipR: [0, 0, 0], chest: [0.24, -0.3, 0], head: [-0.36, -0.2, -0.3], jaw: 0.5, fR: [-0.05, 0.22, 0.5], fL: [0.1, 0.2, 0.42], dR: [-0.05, 0.22, -0.4], dL: [0.1, 0.18, -0.3], root: [-0.66, 0, -1.38, 0.02, 0.32] }] } },
    life: (c: ExtraCtx) => { const d = k(c, 'dazzle', has(c, 'dazzled') && !c.clip ? 1 : 0, 10, 4); if (d > 0.01) { c.P[C.hip + 1]! -= 0.12 * d; c.P[C.chest]! += 0.3 * d; c.P[C.chest + 1]! += 0.4 * d; c.P[C.head]! += 0.2 * d; c.P[C.head + 1]! += 0.35 * d; } }, // duckt sich weg und dreht den Kopf ab
    extra: (c) => { const back = k(c, 'press', has(c, 'dazzled') ? 0.9 : PRESS[c.clip] ? PRESS[c.clip]! * (c.u < 2.2 ? 1 : 0.3) : 0.3 * c.speed, 16, 6), S = c.S; for (const [i, g] of [[EL, 1], [ER, -1]] as const) { const t = c.t * (g > 0 ? 1 : 1.13) + (g > 0 ? 0 : 1.7), turn = 0.35 * Math.sin(t * 0.9) * (1 - back), flick = 0.34 * Math.max(0, Math.sin(t * 1.7)) ** 24 * Math.sin(t * 40); S.q[i]!.multiply(q.setFromEuler(e.set(-1.0 * back + flick * 0.5 + 0.04 * Math.sin(c.t * 3), g * turn, g * (flick + 0.14 * back)))); } },
  };
}
