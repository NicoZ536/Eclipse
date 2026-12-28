/** Tuch am Gestell, Fensterladen im Mauerstück und Morgenbernstein. Bedienbares trägt immer Gold: Quaste, Sonne und das Licht, das durch die Ritzen drückt. */
import { swing } from '../../core/move';
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../../geo/Part';
import { blends, ExtraDefs } from '../../props';
import { noise3 } from '../../core/noise';
import type { Kit, PropDef } from '../../props/kit';
import { gem, shard } from '../../props/magicKit';
import { sideRoots } from './models2';
import { finish, gilt, ironSun, linen, weave, wrought } from '../../props/morning';
import { beam, creeper, rope, timber } from '../../props/stonework';

const add = (name: string, n: number, build: PropDef['build']) => { ExtraDefs[name] = { n, build }; };
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
/** Tageslicht, das irgendwo durchkommt */
const day = (k: Kit, o: Partial<Paint> = {}): Paint => k.glow('#ffd98c', 0.9, { vary: 0, ...o });
/** Höhe des Querbalkens, an dem das Tuch hängt; Aufhängung der Läden: x, y, z */
export const CLOTH_TOP = 2.5, HINGE = [0.66, 0.78, 0.24] as const;

add('i_cloth_frame', 1, (k) => {
  const W = timber(k, { c: '#8f7252', lo: '#4a3a34' }), D = k.wood({ c: '#7a5e46' });
  for (const s of [-1, 1]) { const x = s * 1.24; k.add(box(0.15, CLOTH_TOP + 0.26, 0.15, 0.025).rough(0.01, 3, s + 3).move(x, -0.06, 0), W); k.add(box(0.2, 0.14, 1.1, 0.025).move(x, -0.02, 0), D); for (const q of [-1, 1]) k.add(beam([x, 0.1, q * 0.48], [x, 0.72, q * 0.04], 0.09, 0.09, s + q), W); k.add(lathe([[0.05, 0], [0.1, 0.05], [0.1, 0.12], [0.001, 0.22]], 7).move(x, CLOTH_TOP + 0.19, 0), D); }
  k.add(box(2.9, 0.14, 0.14, 0.025).rough(0.01, 3, 7).move(0, CLOTH_TOP + 0.02, 0), W); for (let i = 0; i < 6; i++) { const x = -0.96 + i * 0.384; k.add(tube([[x, CLOTH_TOP + 0.17, 0.08], [x, CLOTH_TOP + 0.18, -0.08], [x, CLOTH_TOP - 0.02, -0.08], [x, CLOTH_TOP - 0.03, 0.08], [x, CLOTH_TOP + 0.17, 0.08]], [0.022], 4), { c: '#b59a68', lo: '#6a5638' }); }
  ironSun(k, 0, CLOTH_TOP + 0.42, 0.15); finish(k, 1.6);
});
/** Ursprung am Querbalken: So fällt es, indem man es nach unten zusammenschiebt */
add('i_cloth_sheet', 1, (k) => {
  const W = 2.14, H = CLOTH_TOP - 0.06, f = (u: number, v: number) => (Math.sin(u * 21 + 0.6) * 0.6 + Math.sin(u * 38 + 2) * 0.24) * (0.05 + 0.06 * v) + Math.sin(v * 5 + u * 3) * 0.02, sag = (u: number) => Math.abs(Math.sin(u * Math.PI * 5.6)) * 0.05, at = (u: number, v: number, o = 0): V3 => [(u - 0.5) * W * (1 - 0.05 * Math.sin(v * Math.PI)), -sag(u) * (1 - v) - v * H * (1 - 0.03 * Math.sin(u * 9)), f(u, v) + 0.03 + o];
  k.add(weave(18, 9, (u, v) => at(u, v)), linen()); k.add(weave(18, 1, (u, t) => at(u, 0.885 + t * 0.045, 0.014)), linen({ c: '#8f9cba', lo: '#6d7898', vary: 0 }));
  // eingewebte Sonne: Sie sagt, was dahinter liegt
  const s = new Part(), C = 0.42; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r0 = i % 2 ? 0.33 : 0.31, r1 = i % 2 ? 0.45 : 0.56, w = 0.13, P = (q: number, r: number) => { const u = 0.5 + (Math.sin(q) * r) / W, v = C - (Math.cos(q) * r) / H; return s.vert(...at(u, v, 0.02)); }; s.tri(P(a - w, r0), P(a + w, r0), P(a, r1)); const b = a + Math.PI / 16; s.quad(P(a - Math.PI / 16, 0.27), P(b, 0.27), P(b, 0.21), P(a - Math.PI / 16, 0.21)); }
  k.add(s.autoUV(), { c: '#c79a48', lo: '#a07a3a', vivid: true, vary: 0.05, edge: 0, noAo: true, surf: SURF.cloth });
  // Zugschnur mit goldener Quaste
  k.add(tube([[0.98, -0.02, 0.12], [1.0, -0.6, 0.18], [0.97, -1.2, 0.17]], [0.02], 4), { ...gilt(k), move: swing(0, 0.05, 0.2) }); k.add(lathe([[0.03, 0.05], [0.065, 0], [0.04, -0.05], [0.085, -0.28], [0.001, -0.27]], 7, 0.15).move(0.97, -1.2, 0.17), { ...gilt(k), move: swing(0, 0.05, 0.2) });
});
/** Licht in den Ritzen rings um das Tuch */
add('i_cloth_glow', 1, (k) => { const p = new Part(), strip = (x0: number, y0: number, x1: number, y1: number, w: number) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / l) * w, ny = ((x1 - x0) / l) * w, m = 7; for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m, e = (t: number) => 0.55 + 0.45 * Math.sin(t * 17 + x0 * 3 + y0), P = (t: number, s: number) => p.vert(x0 + (x1 - x0) * t + nx * s * e(t), y0 + (y1 - y0) * t + ny * s * e(t), 0); p.quad(P(a, -1), P(b, -1), P(b, 1), P(a, 1)); } }; for (const s of [-1, 1]) strip(s * 1.105, 0.05, s * 1.105, CLOTH_TOP - 0.02, 0.045); strip(-1.08, CLOTH_TOP - 0.025, 1.08, CLOTH_TOP - 0.025, 0.03); strip(-1.08, 0.05, 1.08, 0.05, 0.04); k.add(p.autoUV(), day(k)); });
/** heruntergerissen: ein weiter Haufen aus Falten */
add('i_cloth_heap', 1, (k) => {
  const n = 22, m = 7, h = (r: number, a: number) => Math.max(0, 1 - r) ** 0.75 * 0.82 * (0.55 + noise3(Math.sin(a) * 1.6 + 4, r * 2.4, Math.cos(a) * 1.6 + 4, 3) * 0.9) + Math.sin(a * 5 + r * 9) * 0.045 * (1 - Math.abs(r - 0.55) * 1.4) + 0.045; const p = new Part(); p.vert(0.05, h(0, 0), 0);
  for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) { const r = j / m, a = (i / n) * Math.PI * 2, q = r * (0.82 + noise3(Math.sin(a) * 2 + 3, 1, Math.cos(a) * 2 + 3, 5) * 0.4); p.vert(Math.sin(a) * q * 1.22, j === m ? 0.0 : h(r, a), Math.cos(a) * q * 0.66 + 0.1); } for (let i = 0; i < n; i++) p.tri(0, 1 + i, 1 + ((i + 1) % n)); for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + ((i + 1) % n); p.quad(a, a + n, b + n, b); }
  k.add(p.autoUV(), linen({ edge: 0.9, glow: 0.06, lo: '#8e88a6' })); k.add(tube([[-0.9, 0.05, 0.62], [-0.4, 0.08, 0.72], [0.1, 0.04, 0.8], [0.3, 0.06, 0.66]], [0.02], 4), gilt(k)); k.add(rope([-1.2, CLOTH_TOP, 0.02], [-1.12, CLOTH_TOP - 0.62, 0.05], 0.0, 0.018), { c: '#b59a68', lo: '#6a5638' });
});

/** Mauerstück mit Fensteröffnung, von beiden Seiten gleich lesbar; das Licht fällt nach +z */
add('i_shutter_wall', 1, (k) => {
  const [hx, y0] = HINGE, y1 = y0 + 1.36, P: Paint = { c: '#d6c6aa', lo: '#8f7f8a', surf: SURF.stone, vary: 0.1, edge: 0.3 }, S = k.stone({ topAmt: 0.3 }), T = timber(k, { c: '#7c604a', lo: '#3c2f32' }), W = 1.42;
  for (let i = 0; i < 4; i++) k.block(0.74, 0.4, 0.5, -1.08 + i * 0.72, -0.06, 0, S, { bevel: 0.05, rough: 0.02, ry: k.rnd(-0.03, 0.03) }); k.add(box(W * 2, y0 - 0.3, 0.36, 0.02).move(0, 0.3, 0), P); for (const s of [-1, 1]) k.add(box(W - hx, y1 - y0, 0.36, 0.02).move(s * (W + hx) / 2, y0, 0), P); k.add(box(W * 2, 0.34, 0.36, 0.02).move(0, y1, 0), P);
  for (const s of [-1, 1]) { k.add(box(0.17, 2.16, 0.44, 0.02).move(s * (W - 0.02), 0.32, 0), T); k.add(box(0.13, y1 - y0 + 0.1, 0.44, 0.015).move(s * (hx + 0.05), y0 - 0.05, 0), T); k.add(beam([s * (W - 0.08), 0.42, 0.2], [s * (hx + 0.06), y0 - 0.06, 0.2], 0.1, 0.07, s), T); } k.add(box(2 * hx + 0.42, 0.13, 0.52, 0.025).move(0, y0 - 0.12, 0), T); k.add(box(2 * hx + 0.42, 0.15, 0.46, 0.02).move(0, y1, 0), T);
  // kleines Schindeldach, darunter die goldene Sonne als Zeichen
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) k.add(box(0.37, 0.05, 0.3, 0).rotX(0.62).move(-1.36 + i * 0.388 + (r % 2 ? 0.08 : 0), 2.86 - r * 0.155 + k.rnd(-0.015, 0.015), 0.09 + r * 0.19).rotY(s > 0 ? 0 : Math.PI), k.wood({ c: '#9a8078', lo: '#5c4a54', vary: 0.3, edge: 0.6 })); k.add(tube([[-1.52, 2.94, 0], [0, 2.96, 0], [1.52, 2.94, 0]], [0.075], 5), T); k.add(box(2.9, 0.14, 0.4, 0).move(0, 2.44, 0), T);
  k.add(box(0.055, y1 - y0, 0.06, 0).move(0, y0, 0), T); k.add(box(hx * 2, 0.055, 0.06, 0).move(0, y0 + 0.66, 0), T); creeper(k, 0.55, 1.5, 34, (p) => p.move(1.16, 2.3, 0.22)); finish(k, 1.55);
});
/** Flügel, Angel bei x = 0; Variante 0 reicht nach +x, 1 nach -x */
add('i_shutter_leaf', 2, (k, v) => {
  const s = v ? -1 : 1, w = HINGE[0] - 0.015, h = 1.34, L = k.wood({ c: '#7c89a4', lo: '#454e68', edge: 0.6, vary: 0.12 }), D = k.wood({ c: '#96a2ba', lo: '#565f7a', edge: 0.6 }), M = wrought(k);
  for (let i = 0; i < 3; i++) k.add(box(w / 3 - 0.014, h, 0.055, 0.012).move(s * (w * (i + 0.5)) / 3, 0.01, 0), L); for (const y of [0.13, h - 0.26]) k.add(box(w - 0.05, 0.12, 0.045, 0.01).move(s * w / 2, y, 0.045), D); k.add(beam([s * 0.09, 0.26, 0.048], [s * (w - 0.09), h - 0.24, 0.048], 0.1, 0.035, 2), D);
  for (const y of [0.18, h - 0.21]) { k.add(box(w * 0.62, 0.05, 0.02, 0).move(s * w * 0.31, y, 0.078), M); k.add(lathe([[0.03, -0.09], [0.03, 0.09]], 6).move(0, y + 0.02, 0.03), M); }
  k.add(plate([[-0.075, 0], [0, -0.1], [0.075, 0], [0, 0.1]], 0.02, 0).move(s * w * 0.5, h * 0.62, 0.034), day(k)); k.add(tube([[s * (w - 0.1), 0.6, 0.06], [s * (w - 0.1), 0.63, 0.12], [s * (w - 0.1), 0.52, 0.13], [s * (w - 0.1), 0.49, 0.07]], [0.018], 5), gilt(k)); finish(k, 1.5);
});
/** Himmel im Fenster: vier helle Felder und die Strahlen an der Kante */
add('i_shutter_light', 1, (k) => { const [hx, y0] = HINGE, p = new Part(); for (const s of [-1, 1]) for (const r of [0, 1]) { const x0 = s > 0 ? 0.02 : -hx, x1 = s > 0 ? hx : -0.02, a = y0 + r * 0.68, b = a + 0.68; p.quad(p.vert(x0, a, 0), p.vert(x1, a, 0), p.vert(x1, b, 0), p.vert(x0, b, 0)); } k.add(p.autoUV(), day(k, { c: '#ffe9b8' })); });

/** Morgenbernstein: Harz, das am alten Stumpf in der Sonne ausgetreten und hart geworden ist */
const AMBER = gem('#fff0be', '#f2b344', '#a86a22', 0.95);
/** Bernstein, der aus der Rinde quillt, und lose Steine */
const amberLumps = (k: Kit) => {
  for (const [a, y] of [[0.5, 0.5], [1.4, 0.44], [5.4, 0.48]] as const) k.add(tube([pol(a, 0.38, y), pol(a, 0.47, y - 0.16), pol(a + 0.08, 0.56, y - 0.34)], [0.06, 0.075, 0.03], 6), { ...AMBER[1], smooth: true }); for (let i = 0; i < 4; i++) k.add(rock(0.13, 0.1, 0.12, i + 3, 1).move(...pol(i * 1.7, 0.85, 0)), k.rock());
};
add('r_dawnamber', 1, (k) => {
  const B = k.bark({ c: '#8a705c', lo: '#3e3034', topAmt: 0.3 }); k.add(lathe([[0.62, -0.06], [0.5, 0.14], [0.42, 0.4], [0.44, 0.56], [0.3, 0.5], [0.001, 0.44]], 11, 0.1).map((x, y, z) => [x, y > 0.35 ? y + noise3(x * 5, 1, z * 5, 3) * 0.24 : y, z]), B); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; k.add(tube([pol(a, 0.38, 0.28), pol(a + 0.1, 0.68, 0.08), pol(a + 0.25, 1.05, -0.08)], [0.14, 0.1, 0.03], 5, 0.2, i), B); }
  amberLumps(k);
});
add('r_dawnamber_x', 1, (k) => {
  for (const [h, r, x, z, t, d] of [[1.3, 0.24, 0, -0.03, 0.05, 0.6], [0.92, 0.19, 0.2, 0.05, 0.36, 1.4], [0.8, 0.17, -0.18, 0.08, 0.38, -1.1], [0.56, 0.14, 0.04, 0.22, 0.52, 0.2]] as const) shard(k, h, r, AMBER, { x, y: 0.36, z, tilt: t, dir: d, sides: 7, sh: 0.72, foot: 0.9 }); k.add(ico(0.045, 0).scale(1.6, 0.6, 1).move(0.02, 0.92, 0.17), { c: '#6a4626', lo: '#3a2618', vivid: true, noAo: true }); k.sparks(3, 0, 1.0, 0, { r: 0.45, h: 0.9, c: '#ffe2a0', slow: true });
});
/** Kutschpferd aus Licht (Höhepunkt „Drei, die sich erinnern“): kräftig, im Sprung, Mähne und Schweif wehen nach hinten. Blick nach +z */
add('i_horse', 1, (k) => {
  const coat: Paint = { c: '#f3e6c6', lo: '#b59a86', glow: 0.3, vary: 0.1 }, mane: Paint = { c: '#ffd58a', lo: '#c98f4a', glow: 0.55 }, dark: Paint = { c: '#6a5160', lo: '#3c2f40' };
  k.add(rock(0.36, 0.38, 0.78, 3, 1).move(0, 1.22, -0.05), coat); k.add(rock(0.33, 0.4, 0.4, 5, 1).move(0, 1.28, 0.42), coat); k.add(rock(0.35, 0.4, 0.42, 7, 1).move(0, 1.26, -0.55), coat);
  k.add(tube([[0, 1.42, 0.62], [0, 1.78, 0.92], [0, 2.06, 1.1]], [0.27, 0.2, 0.15], 8), coat); k.add(rock(0.13, 0.16, 0.32, 4, 1).move(0, 2.06, 1.32), coat); k.add(rock(0.1, 0.1, 0.13, 6, 1).move(0, 1.96, 1.58), dark);
  for (const g of [-1, 1]) {
    k.add(tube([[g * 0.07, 2.18, 1.14], [g * 0.1, 2.36, 1.12]], [0.05, 0.012], 5), coat); k.add(ico(0.03, 0).move(g * 0.125, 2.1, 1.34), dark);
    // Vorn greift ein Bein weit aus, hinten stößt es ab
    const f = g > 0 ? 1 : 0.55, b = g > 0 ? 0.6 : 1; k.add(tube([[g * 0.2, 1.12, 0.52], [g * 0.21, 0.78, 0.62 + 0.4 * f], [g * 0.2, 0.42, 0.72 + 0.5 * f]], [0.14, 0.085, 0.06], 6), coat); k.add(rock(0.08, 0.07, 0.1, 3, 1).move(g * 0.2, 0.36, 0.76 + 0.52 * f), dark);
    k.add(tube([[g * 0.2, 1.14, -0.62], [g * 0.22, 0.8, -0.62 - 0.36 * b], [g * 0.2, 0.44, -0.9 - 0.5 * b]], [0.17, 0.09, 0.06], 6), coat); k.add(rock(0.08, 0.07, 0.1, 5, 1).move(g * 0.2, 0.38, -0.95 - 0.52 * b), dark);
  }
  for (let i = 0; i < 6; i++) { const t = i / 5, y = 1.6 + t * 0.66, z = 0.58 + t * 0.52; k.add(tube([[0, y, z], [i % 2 ? 0.1 : -0.1, y + 0.1, z - 0.28], [i % 2 ? 0.14 : -0.14, y - 0.02, z - 0.56]], [0.07, 0.055, 0.012], 5), mane); }
  for (const g of [-0.09, 0, 0.09]) k.add(tube([[g, 1.42, -0.9], [g * 2, 1.5, -1.3], [g * 3, 1.22, -1.74]], [0.08, 0.09, 0.015], 5), mane);
});
/** Ein Schwung heruntergefallener Äpfel */
add('i_apples', 1, (k) => {
  const red: Paint = { c: '#c8453a', lo: '#7c2a30' }, gold: Paint = { c: '#e0b04a', lo: '#94702c' }, stalk: Paint = { c: '#5a4630', lo: '#3a2c20' };
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.16 + 0.055 * i : 0, y = i < 4 ? 0.3 - 0.03 * i : 0.13, [x, , z] = pol(a, r, 0); k.add(rock(0.15, 0.14, 0.15, i + 2, 1).move(x, y, z), i % 3 === 1 ? gold : red); k.add(tube([[x, y + 0.12, z], [x + 0.03, y + 0.2, z + 0.02]], [0.014, 0.01], 4), stalk); }
});
blends.r_dawnamber = { dye: () => ({ bark: '#8a705c', barkLo: '#3e3034' }), extra(k) { amberLumps(k); sideRoots(k); } };
