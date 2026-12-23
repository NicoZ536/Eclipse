/** Dornenbestie der Wälder: Leib aus dunklen Wurzelsträngen, bleicher Eberschädel, Dornenkamm wie ein Segel, Moos auf dem Widerrist, Bernstein im Inneren. */
import { quadRig, type QuadSpec } from '../anim/quad';
import type { V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { bone, cloth, glow, leather } from '../parts/body';
import { bump, DARK, lerp, PI, rift } from './enemies_b_bits';

const Q: QuadSpec = {
  hipH: 0.76, shH: 0.98, len: 0.9, hipW: 0.17, shW: 0.23, front: [0.36, 0.34, 0.24], back: [0.33, 0.27, 0.18],
  neckAt: [0, 0.95, 0.44], neck: [0, -0.09, 0.27], headOff: [0, -0.05, 0.02],
  tail: [[0, 0.78, -0.52], [0.03, 0.72, -0.7], [0.05, 0.6, -0.86], [0.04, 0.47, -0.98]], tailOpt: { stiff: 0.2, gravity: 4 },
};
/** Rumpfquerschnitte: Lage, halbe Breite, Höhe über und unter der Achse. Mächtiger Widerrist, abfallende Lende. */
const HULL: [number, number, number, number][] = [[-0.15, 0.06, 0.02, 0.07], [-0.05, 0.14, 0.08, 0.18], [0.14, 0.175, 0.1, 0.22], [0.38, 0.16, 0.12, 0.21], [0.6, 0.22, 0.25, 0.3], [0.8, 0.265, 0.3, 0.35], [0.98, 0.23, 0.21, 0.3], [1.13, 0.14, 0.09, 0.17]];
const TRUNK: Skin = ['hips', 'spine', 'chest'], CREST: V3 = [0, 1.12, 0.12];

/** Punkt auf der Rumpfhaut: a = 0 oben, ±π/2 Flanke; t entlang der Achse (0 Becken, 1 Schulter). */
function hide(a: number, t: number, k = 1): V3 {
  let i = 0; while (i < HULL.length - 2 && t > HULL[i + 1]![0]) i++;
  const p = HULL[i]!, q = HULL[i + 1]!, f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), w = lerp(p[1], q[1], f), up = lerp(p[2], q[2], f), dn = lerp(p[3], q[3], f);
  return [Math.sin(a) * w * k, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5 + Math.cos(a) * ((up + dn) / 2) * k, Q.len * (t - 0.5)];
}

export function thornBeast(detail: number): FigureModel {
  const rig = quadRig(Q); rig.bone('x_crest', 'chest', CREST);
  const s = new Sculpt(rig, detail), raw = { raw: true, noise: 0.35 };
  const bark = leather('#625a4e', '#46403a', raw), root = leather('#8f7f66', '#665a4a', raw), pale = bone('#f8edd2', '#d8c6a0', { raw: true, noise: 0.12 }), thorn = bone('#b06a34', '#ffe0a4', raw), moss = cloth('#93a64a', '#667c38', { ...raw, stipple: true }), amber = glow('#ffa726', 0.85);
  // Rumpf: Rinde in Längswülsten
  s.loft(HULL.map(([t, w, up, dn]): Ring => ({ p: [0, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5, Q.len * (t - 0.5)], r: [w, (up + dn) / 2], n: 2.1, v: t, f: (a) => 1 + 0.035 * Math.cos(a * 7 + t * 3) })), bark, { skin: TRUNK, seg: 14, crease: 60, caps: true, hatch: 0.12, shade: (a, t) => 0.95 + 0.25 * Math.cos(a * 7 + t * 3) });
  s.loft([{ p: [0, 0.86, 0.3], r: [0.17, 0.2] }, { p: [0, 0.89, 0.46], r: [0.21, 0.23] }, { p: [0, 0.87, 0.6], r: [0.17, 0.19] }, { p: [0, 0.86, 0.74], r: [0.12, 0.12] }], bark, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 10, crease: 60, hatch: 0.12, shade: (a) => 0.9 + 0.25 * Math.cos(a * 6) });
  roots(s, root, amber); legs(s, bark, root, thorn); crest(s, thorn, moss); const h = rig.at('head'); s.at([-h[0] * 0.24, -h[1] * 0.24, -h[2] * 0.24 + 0.03], [0, 0, 0], 1.24, () => skullHead(s, pale, bark, root, thorn, amber)); // übergroß: heller Lesepunkt
  const tail = Q.tail!; s.horn([[0, 0.8, -0.4], ...tail], 0.062, root, { skin: ['hips', 'tail0', 'tail1', 'tail2'], seg: 5, steps: 7, taper: 1.5 });
  for (const [k, l, sd] of [[0.45, 0.13, 1], [0.7, 0.1, -1]] as const) { const p = curve(tail, k); s.horn([p, [p[0] + sd * l * 0.6, p[1] + l * 0.7, p[2] - 0.03], [p[0] + sd * l * 0.7, p[1] + l * 1.2, p[2] - 0.1]], 0.025, thorn, { skin: ['tail0', 'tail1', 'tail2'], seg: 4, steps: 2 }); }
  const xc = rig.id('x_crest');
  return {
    key: 'thorn_beast', geometry: s.finish({ aoReach: 0.35 }), rig, style: 'claw', height: 1.3, bound: 1.7, size: 1.04, tip: [0, -0.06, 0.4], quad: { spec: Q, gallop: 1, heavy: 0.7 }, dissolve: '#7d9a4a',
    stance: { hip: [0, -0.07, 0], chest: [0.14, 0, 0], head: [0.1, 0, 0], fR: [-0.03, 0, 0.07], fL: [0.03, 0, -0.06], dR: [-0.03, 0, -0.1], dL: [0.03, 0, 0.06] },
    // Kamm stellt sich bei der Dornensalve auf und zittert leise im Stand
    extra: (c) => { const on = c.clip === 'shout' || c.clip === 'roar' ? Math.sin(Math.min(1, c.u / 1.1) * PI * 0.5) * (c.u > 2 ? 3 - c.u : 1) : 0; c.S.s[xc]! *= 1 + 0.3 * on + 0.012 * Math.sin(c.t * 1.9); },
  };
}
/** Wurzelstränge laufen von der Brust um die Rippen zum Becken; in den Lücken glimmt Harz. */
function roots(s: Sculpt, root: Paint, amber: Paint) {
  const from: V3 = [0, 0.8, 0], run = (l: [number, number][], r: number, sg: number) => s.tube(l.map(([a, t], i) => hide(a * sg, t, i && i < l.length - 1 ? 1.03 : 0.84)), (v) => r * (0.55 + 0.6 * Math.sin(Math.min(1, v * 0.9 + 0.1) * PI) + 0.1 * Math.sin(v * 17)), root, { skin: TRUNK, seg: 6, steps: 10, hatch: 0.1 });
  for (const sg of [1, -1]) {
    run([[1.0, 1.1], [1.25, 0.85], [1.0, 0.55], [1.1, 0.25], [1.6, -0.04]], 0.05, sg); run([[2.2, 1.08], [2.0, 0.8], [1.65, 0.5], [1.75, 0.2], [2.3, 0]], 0.046, sg);
    if (sg > 0) run([[0.5, 0.95], [0.75, 0.68], [0.6, 0.4], [0.85, 0.1], [0.6, -0.1]], 0.05, sg); else run([[0.7, 0.5], [0.45, 0.28], [0.7, 0.02]], 0.055, sg);
    const fn = (u: number, v: number): V3 => hide(sg * lerp(0.7, 2.1, u), lerp(1, 0, v), 1.0);
    for (const [p, w] of [[[[0.42, 0.42], [0.52, 0.5], [0.6, 0.48]], 0.024], [[[0.4, 0.56], [0.52, 0.63], [0.62, 0.6]], 0.026], [[[0.42, 0.7], [0.52, 0.76], [0.58, 0.74]], 0.02]] as [[number, number][], number][]) rift(s, fn, p, w, amber, { skin: TRUNK, from, lift: 0.014 });
  }
  // Rechte Schulter: Rinde aufgeplatzt, Harz quillt zwischen zwei Wülsten hervor und tropft; von oben sichtbares inneres Licht
  const wound = (u: number, v: number): V3 => hide(-lerp(0.75, 1.5, v), lerp(1.0, 0.56, u), 1.02), o = { skin: TRUNK, from, lift: 0.02 };
  rift(s, wound, [[0.02, 0.4], [0.2, 0.3], [0.4, 0.46], [0.62, 0.34], [0.95, 0.42]], 0.019, amber, o);
  for (const [k, q] of [[-0.17, 0.03], [0.2, 0.034]] as const) s.tube([[-0.02, 0.4], [0.2, 0.3 + k], [0.42, 0.46 + k], [0.64, 0.34 + k], [1, 0.42]].map(([u, v]) => wound(u!, v!)), (t) => q * (0.35 + 0.75 * Math.sin(t * PI)), root, { skin: TRUNK, seg: 5, steps: 7, hatch: 0.1 });
  for (const [u, v, l] of [[0.24, 0.62, 0.11], [0.5, 0.74, 0.07]] as const) { const p = wound(u, v), q = [p[0] * 1.03, p[1], p[2]] as V3; s.horn([[q[0], q[1] - l, q[2]], [q[0] * 1.01, q[1] - l * 0.45, q[2]], [q[0] * 0.97, q[1] + 0.03, q[2]]], 0.015, amber, { skin: TRUNK, seg: 5, steps: 3, noOcc: true, taper: 1.6 }); }
}
/** Bein aus verdrehtem Holz mit Wurzelzehen; hinten mächtiger Schenkel, vorstehendes Fersenbein und nach hinten gezogene Wurzelsporne. */
function legs(s: Sculpt, bark: Paint, root: Paint, thorn: Paint) {
  s.both(() => {
    for (const [n, L, k, b] of [['frontL', Q.front, 1.02, -1], ['backL', Q.back, 1, 1]] as const) {
      const a = s.rig.at(n + 'U'), y = (d: number) => a[1] - d, U = L[0], M = U + L[1], F = M + L[2], sk: Skin = [n + 'U', n + 'M', n + 'F'];
      const st: [number, number, number, number][] = [[-0.1, 0.09, 0.8, 0], [U * 0.18, 0.115, 1, 0.01 * b], [U * 0.62, 0.088, 1, 0], [U, 0.068, 1, 0.014 * b], [U + L[1] * 0.35, 0.068, 1, -0.01], [M - 0.04, 0.05, 1, 0], [M + 0.02, 0.06, 1, 0], [F - 0.05, 0.062, 1, 0.015], [F - 0.015, 0.085, 1, 0.04]];
      if (b > 0) { st[1]![1] = 0.142; st[2]![1] = 0.104; st[3] = [U, 0.07, 1, -0.02]; st[4] = [U + L[1] * 0.35, 0.062, 1, -0.035]; st[5] = [M - 0.05, 0.05, 1, -0.03]; st[6] = [M + 0.015, 0.074, 1, -0.025]; }
      s.loft(st.map(([d, r, x, z]): Ring => ({ p: [a[0] * x, y(d), a[2] + z], r: [r * k, r * k * 1.25], f: (q) => 1 + 0.09 * Math.cos(q * 3 + d * 9) })), bark, { skin: sk, seg: 8, crease: 60, flat: true, caps: true, hatch: 0.1, shade: (q, v) => 0.95 + 0.28 * Math.cos(q * 3 + v * 8) });
      for (let i = 0; i < 3; i++) { const x = a[0] + (i - 1) * 0.055, f = y(F); s.horn([[x * 0.98 + a[0] * 0.02, f + 0.09, a[2] + 0.01], [x + (i - 1) * 0.012, f + 0.055, a[2] + 0.1], [x + (i - 1) * 0.03, f + 0.004, a[2] + 0.22]], 0.052, thorn, { skin: n + 'F', seg: 5, steps: 3 }); }
      if (b > 0) {
        s.horn([[a[0], y(M + 0.05), a[2] + 0.01], [a[0], y(M - 0.03), a[2] - 0.1], [a[0], y(M - 0.17), a[2] - 0.15]], 0.066, root, { skin: [n + 'M', n + 'F'], seg: 6, steps: 4, flat: 0.8, tip: 0.35 }); // Fersenbein mit Sehnenansatz
        for (const [x, d, l] of [[-0.05, 0.07, 0.2], [0.055, 0.05, 0.26]] as const) s.horn([[a[0] + x * 0.4, y(F - d - 0.03), a[2] - 0.02], [a[0] + x, y(F - d + 0.01), a[2] - l * 0.55], [a[0] + x * 1.5, y(F - 0.005), a[2] - l]], 0.042, root, { skin: n + 'F', seg: 5, steps: 3 });
      } else s.horn([[a[0], y(F - 0.1), a[2] - 0.02], [a[0], y(F - 0.06), a[2] - 0.1], [a[0] + 0.01, y(F - 0.005), a[2] - 0.15]], 0.034, root, { skin: n + 'F', seg: 5, steps: 3 });
      const vine: V3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6, q = (b > 0 ? 2.4 : 0.4) + t * 5.2, r = lerp(0.112, 0.064, t) * k; vine.push([a[0] + Math.sin(q) * r, y(lerp(0.02, M, t)), a[2] + Math.cos(q) * r * 1.22]); }
      s.tube(vine, (t) => 0.03 * (1 - 0.45 * t), root, { skin: sk, seg: 5, steps: 8 });
      const l = b < 0 ? 0.24 : 0.15; s.horn([[a[0] + 0.03, y(U - 0.03), a[2] + b * 0.05], [a[0] + 0.07, y(U - 0.06), a[2] + b * (0.05 + l * 0.6)], [a[0] + 0.08, y(U - 0.17), a[2] + b * (0.05 + l)]], 0.036, thorn, { skin: n + 'M', seg: 5, steps: 3 });
    }
  });
}
/** Segel aus neun mächtigen Dornen, seitlich kürzere Reihe; Moosdecke auf dem Widerrist, links länger. */
function crest(s: Sculpt, thorn: Paint, moss: Paint) {
  const spike = (b: V3, l: number, sx: number, back: number, r: number, skin: Skin) => s.horn([[b[0] * 0.8, b[1] - 0.05, b[2] + 0.02], [b[0] + sx * l * 0.45, b[1] + l * 0.55, b[2] - back * l * 0.25], [b[0] + sx * l * 0.7, b[1] + l, b[2] - back * l * 0.95]], r, thorn, { skin, seg: 6, steps: 5, flat: 1.5, taper: 1.35 });
  const row: [number, number, number][] = [[1.08, 0.3, 0.5], [0.92, 0.6, 0.62], [0.74, 0.64, 0.8], [0.55, 0.5, 0.95], [0.36, 0.36, 1], [0.15, 0.26, 1.1]];
  row.forEach(([t, l, back], i) => spike(hide(0.12 * (i % 2 ? 1 : -1), t), l, i % 2 ? 0.16 : -0.12, back, 0.05 + l * 0.085, t > 0.5 ? 'x_crest' : TRUNK));
  for (const [a, t, l] of [[0.85, 0.96, 0.36], [0.9, 0.62, 0.42], [-0.85, 0.86, 0.4], [-0.95, 0.5, 0.36]] as const) spike(hide(a, t), l, Math.sign(a) * 0.75, 0.8, 0.045 + l * 0.075, t > 0.5 ? 'x_crest' : TRUNK);
  for (const [sg, len, t0, t1] of [[1, 1.75, 1.14, 0.3], [-1, 1.15, 1.1, 0.46]] as const) s.cloth((u, v) => { const t = lerp(t0, t1, u); return hide(sg * lerp(-0.1, len * (0.8 + 0.2 * Math.sin(u * 9)), v), t, 1.13 + 0.05 * Math.sin(u * 17 + v * 5) * v); }, moss, { skin: TRUNK, nu: 12, nv: 5, from: [0, 0.8, 0.1], wear: 0.45, thick: 0.02, hatch: 0.3, shade: (u, v) => 1 + 0.25 * Math.sin(u * 17 + v * 5) - 0.2 * v });
}
/** Eberschädel als Maske über dem Wurzelkopf; der linke Hauer ist abgebrochen. */
function skullHead(s: Sculpt, pale: Paint, bark: Paint, root: Paint, thorn: Paint, amber: Paint) {
  const h = s.rig.at('head'), j = s.rig.at('jaw'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], J = (x: number, y: number, z: number): V3 => [x, j[1] + y, j[2] + z], sk = 'head';
  // z, halbe Breite, nach oben, nach unten, Mittellinie
  const R: number[][] = [[-0.13, 0.07, 0.07, 0.05, 0.05], [-0.09, 0.145, 0.12, 0.08, 0.04], [0.0, 0.17, 0.125, 0.07, 0.035], [0.07, 0.125, 0.115, 0.05, 0.025], [0.14, 0.112, 0.1, 0.05, 0.005], [0.24, 0.085, 0.085, 0.05, -0.01], [0.33, 0.08, 0.075, 0.045, -0.025], [0.39, 0.066, 0.05, 0.035, -0.035], [0.405, 0.035, 0.02, 0.015, -0.04]];
  s.loft(R.map(([z, w, up, dn, y]): Ring => ({ p: P(0, y!, z!), r: [w!, dn!], back: up!, n: 2.3, f: (a) => 1 + 0.07 * bump(a, 1.5 * PI, 0.35) - 0.05 * bump(Math.abs(a - 1.5 * PI), 0.8, 0.25) })), pale, { skin: sk, seg: 12, caps: true, crease: 48, hatch: 0.35, shade: (a, v) => 1.05 - 0.3 * bump(v, 0.38, 0.08) * (a > PI ? 0.6 : 1) });
  rift(s, (u, v) => P(lerp(-0.1, 0.1, u), 0.17 - 0.1 * v - 0.25 * (u - 0.5) ** 2, lerp(-0.1, 0.4, v)), [[0.66, 0], [0.55, 0.16], [0.68, 0.3], [0.6, 0.44]], 0.007, DARK, { skin: sk, from: P(0, 0, 0.1), lift: 0.012 });
  s.both((sd) => {
    s.ball(P(0.108, 0.06, 0.075), [0.045, 0.045, 0.058], DARK, { skin: sk, seg: 7, rows: 4, noOcc: true }); s.ball(P(0.129, 0.068, 0.092), [0.03, 0.03, 0.038], amber, { skin: sk, seg: 6, rows: 3, noOcc: true });
    s.tube([P(0.05, 0.13, 0.13), P(0.12, 0.125, 0.09), P(0.175, 0.085, 0.0), P(0.15, 0.03, -0.09)], (t) => 0.022 + 0.012 * Math.sin(t * PI), pale, { skin: sk, seg: 5, steps: 5 }); // Brauenwulst und Jochbogen
    s.ball(P(0.034, 0.012, 0.375), [0.02, 0.026, 0.024], DARK, { skin: sk, seg: 5, rows: 3, noOcc: true });
    const tusk: V3[] = sd > 0 ? [J(0.05, -0.02, 0.23), J(0.13, -0.02, 0.28), J(0.17, 0.07, 0.28)] : [J(0.05, -0.02, 0.23), J(0.15, -0.03, 0.3), J(0.21, 0.09, 0.31), J(0.17, 0.24, 0.23)];
    s.horn(tusk, 0.034, pale, { skin: 'jaw', seg: 6, steps: 5, ...(sd > 0 ? { tip: 0.6 } : {}) });
    s.horn([P(0.12, 0.09, -0.06), P(0.24, 0.13, -0.12), P(0.32, 0.12 + (sd > 0 ? 0.05 : 0), -0.24)], 0.045, root, { skin: sk, seg: 5, steps: 3, flat: 0.5 }); // Rindenohr
    for (let i = 0; i < 3; i++) { const z = 0.32 - i * 0.07; s.horn([P(0.052 + i * 0.008, -0.055, z), P(0.054 + i * 0.01, -0.1, z), P(0.05 + i * 0.01, -0.13 + i * 0.012, z - 0.01)], 0.017, pale, { skin: sk, seg: 4, steps: 1, noOcc: true }); }
  });
  s.loft([{ p: J(0, -0.02, -0.08), r: [0.09, 0.05] }, { p: J(0, -0.05, 0.05), r: [0.1, 0.045] }, { p: J(0, -0.06, 0.18), r: [0.075, 0.036] }, { p: J(0, -0.045, 0.3), r: [0.05, 0.03] }, { p: J(0, -0.035, 0.32), r: [0.02, 0.012] }], bark, { skin: 'jaw', seg: 8, caps: true, crease: 50 });
  for (const [x, l, y] of [[-0.05, 0.2, 0], [0.04, 0.26, 0.02]] as const) s.horn([P(x, 0.13 + y, -0.02), P(x * 1.5, 0.13 + l * 0.7, -0.1), P(x * 1.9, 0.13 + l, -0.23)], 0.042, thorn, { skin: sk, seg: 5, steps: 3 });
}
