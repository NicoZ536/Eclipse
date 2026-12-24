/** Requisiten der Wüste am Leuchtturm: Windstein, Zelt, Brunnen, blinder Spiegel, Koloss, Messinglampe, Zeichentisch. Der Turm selbst steht in ./desertTower. */
import { flutter, swing, taut, type Move } from '../core/move';
import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { ashlar, brass, brassLantern, cedar, CUT, dune, heap, LIFT, jar, linen, patina, rug, sandy, sunEye, teal, tileBlue } from './desertKit';
import './desertTower';
import { lift } from './frost';
import { def as add, PropDefs, type Kit, type PropDef } from './kit';
import type { PropKind } from '../../contracts/ids';
import { stroke } from './magicKit';
import './masonry';

const TAU = Math.PI * 2, pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

/** Die Kamera sieht vor allem Schattenseiten: etwas aufhellen, damit die Zeichnung lesbar bleibt */
const def = (kind: PropKind, n: number, build: PropDef['build'], tall = false) => add(kind, n, (k, v) => { build(k, v); lift(k, LIFT); }, tall);

// ---- Windstein: vom Sandwind geschliffener Block mit schmaler Taille und breitem Kopf. Um die Taille ein Leinenband, darüber das Sonnenauge: Hier ist Schatten.
/** Umriss [Radius, Höhe]; harte und weiche Bänke wechseln */
const WIND: [number, number][] = [[1.16, -0.2], [1.17, 0.22], [1.02, 0.42], [1.0, 0.72], [0.8, 0.98], [0.77, 1.28], [0.9, 1.5], [0.86, 1.68], [1.08, 1.98], [1.12, 2.38], [1.02, 2.5], [1.04, 2.86], [0.8, 3.2], [0.4, 3.38], [0.001, 3.42]];
/** state 0 heil, 1 angeschlagen, 2 gebrochen */
export function windStone(k: Kit, v: number, state: 0 | 1 | 2) {
  const s = v * 7 + 3, lean = [0.05, -0.07, 0.03, 0.08][v % 4]!, st = sandy(k.rock({ c: '#c3a47a', lo: '#5f4c4c', vary: 0.13, edge: 0.7 }), 0.75), n = 13, sx = 1 + (v % 2) * 0.04, sz = [0.92, 1, 0.86, 0.95][v % 4]!, top = state === 2 ? 0.72 : 9;
  const form = (x: number, y: number, z: number): V3 => { const a = Math.atan2(x, z), q = 0.9 + noise3(Math.sin(a) * 1.4 + s, y * 0.8, Math.cos(a) * 1.4, s) * 0.2, h = y > top ? top + (noise3(x * 3, s, z * 3, 5) - 0.5) * 0.7 + (x * 0.25) : y; return [x * q * sx + lean * Math.max(0, h) ** 1.5 * 0.5, h, z * q * sz]; };
  k.add(lathe(WIND, n).map(form), st);
  // Bänderung: dunkle, weiche Lagen zwischen den harten
  if (state < 2) for (const [y, r] of [[0.58, 1.03], [1.6, 0.9], [2.44, 1.09]] as const) k.add(lathe([[r + 0.012, y - 0.035], [r + 0.02, y], [r + 0.012, y + 0.035]], n, 0, false).map(form), { ...CUT, c: '#8a6b56', lo: '#8a6b56' });
  if (state < 2) {
    // Sonnenauge auf zwei Seiten, türkis ausgelegt
    for (const a of [0.785, 0.785 + Math.PI]) { const e = sunEye(new Part(), 0, 2.16, 0.46, 0, 0.06); k.add(e.map((x, y) => { const b = a + x * 0.92, w = form(Math.sin(b) * 1.135, y, Math.cos(b) * 1.135); return [w[0] + Math.sin(b) * 0.012, y, w[2] + Math.cos(b) * 0.012]; }), { ...tileBlue, c: '#4fb8ac', lo: '#4fb8ac', vary: 0.05, noAo: true }); }
    // Leinenband mit wehendem Ende
    const band = (y: number, h: number, q: Paint) => k.add(lathe([[0.83, y], [0.86, y + h * 0.5], [0.83, y + h]], n, 0, false).map(form), q); band(1.02, 0.13, linen(k)); band(1.17, 0.1, teal(k)); const at = form(Math.sin(1.35) * 0.86, 1.1, Math.cos(1.35) * 0.86);
    for (const [d, l, q] of [[0, 0.92, linen(k)], [0.13, 0.66, teal(k)]] as const) { const p = new Part(); for (let j = 0; j <= 4; j++) for (const w of [-0.07, 0.07]) p.vert(at[0] + d + w, at[1] - j * 0.25 * l, at[2] + 0.06 + 0.05 * Math.sin(j * 1.3)); for (let j = 0; j < 4; j++) p.quad(j * 2, j * 2 + 2, j * 2 + 3, j * 2 + 1); k.add(p.autoUV(), { ...q, move: flutter(at[1], l, 0.8, v * 0.3 + d, 0.1) }); }
  }
  if (state === 1) { // Risse und ausgebrochene Kanten: der nächste Schlag oder übernächste bricht ihn
    const c = new Part(), arm = (b: number, y: number, dir: number, len: number, w: number) => { let a = b, h = y; for (let i = 0; i < 5; i++) { const na = a + (dir * 0.1 + k.rnd(-0.12, 0.12)), nh = h - (len / 5) * k.rnd(0.7, 1.3); const L = c.v.length; stroke(c, a, h, na, nh, w * (1 - i * 0.15), 0); void L; a = na; h = nh; } };
    for (const b of [0.5, 1.15, 0.8, 3.7, 4.3]) arm(b, k.rnd(2.5, 3), k.rnd(-1, 1), k.rnd(1.2, 2), 0.075); const R = (y: number) => { for (let i = 1; i < WIND.length; i++) if (y <= WIND[i]![1]) { const [a, b] = WIND[i - 1]!, [e, d] = WIND[i]!; return a + ((e - a) * (y - b)) / (d - b); } return 0.4; };
    k.add(c.map((a, y) => { const r = R(y) + 0.03, w = form(Math.sin(a) * r, y, Math.cos(a) * r); return [w[0], y, w[2]]; }), { c: '#2c2230', lo: '#2c2230', vary: 0, edge: 0, noAo: true }); for (let i = 0; i < 6; i++) k.add(ico(k.rnd(0.12, 0.24), 0).rough(0.05, 4, i).move(...pol(0.3 + i * 0.75, 1.25 + (i % 2) * 0.15, 0.06)), st);
  }
  if (state === 2) { // Stumpf, der Kopf liegt in drei Stücken im Lee
    for (const [x, z, r, h, y] of [[1.15, 0.5, 0.62, 0.5, 0.16], [-0.85, 0.95, 0.46, 0.4, 0.1], [0.35, 1.35, 0.38, 0.3, 0.08], [-1.2, -0.3, 0.32, 0.26, 0.06]] as const) k.add(ico(1, 1).rough(0.16, 2.2, r * 40).scale(r, h, r * 0.85).rotY(x * 3).move(x, y, z), st); k.debris(9, 1.5, st, 0.1, 0.24); k.add(ico(1, 1).rough(0.12, 2.6, 6).map((x, y, z) => [x * 0.92, Math.max(-0.4, y) * 0.16 + 0.74 + x * 0.2, z * 0.8]), sandy(k.rock({ c: '#d6bb90', lo: '#a88c6c' }), 0.4)); // helle Bruchfläche k.add(lathe([[0.83, 0], [0.86, 0.06], [0.83, 0.12]], 10, 0, false).scale(0.55, 1, 0.55).rotX(1.3).move(0.7, 0.2, 1.05), linen(k));
  }
  heap(k, 0.3, 0.45, 1.42, state === 2 ? 0.42 : 0.52, 1.12, v + 4, { sides: 13, lee: 0.2 }); heap(k, -0.75, -0.2, 0.75, 0.3, 0.8, v + 9, { sides: 10 });
}
def('wind_stone', 4, (k, v) => windStone(k, v, 0), true);

// ---- Zelt aus Leinenbahnen, tief gegen den Wind gespannt. Öffnung +z
def('dune_tent', 3, (k, v) => {
  const W = [3.3, 2.9, 3.6][v]!, D = 2.7, nx = 12, nz = 8, H = 1.95, stripe = v === 1 ? [0, 2] : [1, 3], P = (i: number, j: number): V3 => {
    const u = (i / nx) * 2 - 1, q = j / nz, z = 1.25 - q * D, ridge = q < 0.3 ? 1.3 + (q / 0.3) * (H - 1.3) : H * (1 - ((q - 0.3) / 0.7) ** 1.25 * 0.98), poles = 1 - 0.1 * (1 - Math.cos(Math.max(-1, Math.min(1, u * 1.25)) * Math.PI * 2)) * 0.5, side = Math.max(0, Math.abs(u) - 0.52) / 0.48, y = ridge * poles * (1 - side ** 1.35 * (q < 0.12 ? 0.72 : 0.99)) + 0.02; return [(u * W) / 2 * (1 + 0.06 * side), Math.max(0.02, y - 0.05 * Math.sin(i * 1.05 + 0.6) * q), z + side * (q < 0.2 ? -0.18 : 0)]; };
  const cloth = [new Part(), new Part()]; for (let i = 0; i < nx; i++) { const p = cloth[stripe.includes(i % 4) && i % 4 === stripe[0] ? 1 : 0]!; for (let j = 0; j < nz; j++) p.quad(p.vert(...P(i, j)), p.vert(...P(i + 1, j)), p.vert(...P(i + 1, j + 1)), p.vert(...P(i, j + 1))); } const breathe: Move = { kind: 'canopy', a: (_x, y) => 0.05 * Math.min(1, Math.max(0, y / 1.4)), ph: v * 0.3 };
  k.add(cloth[0]!.autoUV(), sandy(linen(k, { move: breathe, noAo: false }), 0.12)); k.add(cloth[1]!.autoUV(), teal(k, { c: v === 2 ? '#b98a4c' : '#3f8f88', lo: v === 2 ? '#7a5836' : '#266066', move: breathe, noAo: false }));
  // Saum mit Zacken, Pfosten, Seile, Heringe
  const hem = new Part(); for (let i = 0; i < nx; i++) { const a = P(i, 0), b = P(i + 1, 0); hem.tri(hem.vert(a[0], a[1], a[2] + 0.01), hem.vert((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, a[2] + 0.02), hem.vert(b[0], b[1], b[2] + 0.01)); } k.add(hem.autoUV(), brassTrim(k, breathe));
  for (const s of [-1, 1]) { k.add(tube([[s * W * 0.2, 0, 1.12], [s * W * 0.2, 1.36, 1.16]], [0.045, 0.038], 5), cedar(k)); k.add(tube([[s * W * 0.2, 0, 0.44], [s * W * 0.2, H - 0.02, 0.44]], [0.05, 0.04], 5), cedar(k)); k.add(ico(0.07, 0).move(s * W * 0.2, H + 0.04, 0.44), brass(k)); for (const [x, z, y] of [[0.36, 2.15, 1.3], [0.78, 1.5, 0.6]] as const) { const a: V3 = [s * W * (x > 0.5 ? 0.45 : 0.2), y, 1.22], b: V3 = [s * W * x, 0.03, z]; k.add(tube([a, b], [0.014], 3), { c: '#cdbb94', lo: '#8a7656', move: taut(a, b, 0.012) }); k.add(box(0.05, 0.2, 0.05, 0).rotX(-0.4).move(b[0], -0.04, b[2]), cedar(k)); } }
  // Innen: Matte, Kissen, Lampe; davor Krüge
  rug(k, W * 0.52, 1.5, 0, 0.75, 0.04); for (const [x, z, c] of [[-0.5, 0.1, 0], [0.05, -0.05, 1], [0.55, 0.12, 0]] as const) k.add(box(0.44, 0.2, 0.34, 0.08).rotY(x * 0.6).move(x, 0.05, z), c ? teal(k) : k.cloth({ c: '#c69a5a', lo: '#7a5a38', vivid: false, noAo: true })); k.moving(swing(1.5, 0.08, v * 0.3), () => brassLantern(k, 0, 0.98, 1.0, 0.72)); jar(k, W * 0.42, 1.55, 0.95, v + 1); if (v !== 1) jar(k, W * 0.42 + 0.36, 1.35, 0.66, v + 2);
  heap(k, -W * 0.42, -0.7, 0.8, 0.52, 1.1, v + 2); heap(k, W * 0.46, -0.5, 0.62, 0.36, 0.9, v + 6, { sides: 10 }); heap(k, 0, -1.5, 1.3, 0.34, 0.5, v + 8);
});
const brassTrim = (k: Kit, move: Paint['move']): Paint => k.cloth({ c: '#c79b57', lo: '#8a683c', vivid: false, noAo: true, move });

// ---- Brunnen: in der Wüste ein gekachelter Ring mit Schwingbaum, anderswo der alte Ziehbrunnen
const WELL = PropDefs.well; add('well', WELL.n, (k, v) => (k.t.id === 'lightsands' ? (shaduf(k, v), lift(k, LIFT)) : WELL.build(k, v)), WELL.tall);
function shaduf(k: Kit, v: number) {
  const st = ashlar(k); for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) k.add(box(0.6, 0.34, 0.36, 0.04).rough(0.015, 3, i + r * 20).move(0, r * 0.33 - 0.05, 0.94).rotY(((i + r * 0.5) / 11) * TAU), st);
  k.add(lathe([[1.16, 0.6], [1.18, 0.7], [0.72, 0.72], [0.7, 0.6]], 22, 0, false), ashlar(k, { c: '#dcc8a2' })); for (let i = 0; i < 22; i++) k.add(box(0.2, 0.03, 0.2, 0).move(0, 0.705, 0.95).rotY(((i + 0.5) / 22) * TAU), i % 2 ? tileBlue : { ...tileBlue, c: '#e4d9bc', lo: '#b5a688', vivid: false });
  k.add(lathe([[0.72, 0.38], [0.001, 0.38]], 16, 0, false), { c: '#2c7f86', lo: '#2c7f86', vivid: true, glow: 0.5, noAo: true, vary: 0 }); const w = new Part(); for (let i = 0; i < 3; i++) stroke(w, -0.4 + i * 0.12, -0.25 + i * 0.24, 0.2 + i * 0.1, -0.2 + i * 0.24, 0.03, 0); k.add(w.rotX(-1.571).move(0, 0.392, 0), k.glow('#8ff0e0', 0.62));
  // Schwingbaum: gegabelter Pfosten, Balken mit Steingewicht, Ledereimer am Seil
  const C = cedar(k), px = -1.5, a: V3 = [px - 1.15, 1.1, -0.25], b: V3 = [0.12, 2.5, 0.08]; k.add(tube([[px, -0.1, 0], [px, 1.2, 0], [px - 0.02, 1.62, 0]], [0.12, 0.1, 0.08], 6, 0.1, 2), C); for (const s of [-1, 1]) k.add(tube([[px, 1.45, 0], [px, 1.85, s * 0.17]], [0.07, 0.045], 5), C); k.add(tube([a, [px, 1.72, -0.04], b], [0.09, 0.075, 0.045], 6, 0.1, 5), C);
  k.add(ico(0.27, 1).rough(0.05, 4, 3).scale(1, 0.9, 1).move(a[0] + 0.02, a[1] - 0.22, a[2]), k.rock({ c: '#b39a78' })); for (const q of [0.05, 0.2]) k.add(lathe([[0.12, -0.05], [0.13, 0], [0.12, 0.05]], 7).rotZ(-0.8).move(a[0] + q, a[1] + q * 0.5, a[2]), { c: '#d8c69c', lo: '#8f7b58' });
  k.moving(swing(2.5, 0.07, v * 0.4), () => { k.add(tube([[b[0], b[1], b[2]], [b[0], 1.26, b[2]]], [0.016], 3), { c: '#d8c69c', lo: '#8f7b58' }); k.add(lathe([[0.12, 0], [0.17, 0.08], [0.19, 0.3], [0.17, 0.3], [0.12, 0.1]], 8, 0, false).move(b[0], 0.86, b[2]), k.cloth({ c: '#9a6a44', lo: '#4e3226', vivid: false })); k.add(tube([[b[0] - 0.18, 1.14, b[2]], [b[0], 1.28, b[2]], [b[0] + 0.18, 1.14, b[2]]], [0.014], 3), brass(k)); });
  jar(k, 1.35, 0.75, 1.05, v + 2); jar(k, 1.68, 0.35, 0.7, v + 4); heap(k, -0.9, 0.85, 0.7, 0.24, 0.5, v + 3); heap(k, 0.7, -0.95, 0.85, 0.3, 0.55, v + 5);
}

// ---- Blinder Spiegel: mannshoher Hohlspiegel im Messingbügel, angelaufen. Fläche +z
export interface MirrorOpts { /** poliert statt blind */ bright?: boolean; crack?: boolean }
/** gewölbte Scheibe samt Rand, Mitte im Ursprung, Vorderseite +z */
export function mirrorDisc(k: Kit, r: number, o: MirrorOpts = {}) {
  const at = (p: Part) => p.rotX(Math.PI / 2), m = o.bright ? brass(k) : patina(k); k.add(at(lathe([[r * 0.94, 0.02], [r * 1.02, -0.03], [r * 1.1, 0.03], [r * 1.02, 0.1], [r * 0.95, 0.07]], 22, 0, false)), m);
  const glass: Paint = o.bright ? { c: '#fff1c9', lo: '#ffd98a', vivid: true, glow: 0.42, noAo: true, vary: 0.04, edge: 0.2, gloss: 0.9, surf: SURF.metal, smooth: true } : { c: '#a7b3a4', lo: '#8fa39a', vary: 0.1, noAo: true, glow: 0.2, edge: 0.2, surf: SURF.metal, gloss: 0.12, smooth: true }; k.add(at(lathe([[r * 0.96, 0.05], [r * 0.6, 0.005], [r * 0.25, -0.02], [0.001, -0.025]], 22, 0, false)), glass);
  k.add(at(lathe([[r * 0.3, -0.12], [r * 0.7, -0.08], [r * 0.97, -0.02]].reverse() as [number, number][], 14, 0, true)).scale(1, 1, 1), patina(k)); // Rücken
  const l = new Part(); if (o.bright) { for (let i = 0; i < 4; i++) stroke(l, -r * (0.55 - i * 0.12), -r * (0.1 - i * 0.16), -r * (0.1 - i * 0.14), r * (0.45 - i * 0.05), 0.022 + (i % 2) * 0.02, 0.045); k.add(l, { c: '#ffffff', glow: 0.56, noAo: true, vary: 0 }); }
  else { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * (0.25 + (i % 4) * 0.17); stroke(l, Math.sin(a) * q, Math.cos(a) * q, Math.sin(a + 0.5) * q, Math.cos(a + 0.5) * q, 0.035, 0.05); } k.add(l, { ...CUT, c: '#5f7a72', lo: '#5f7a72' }); }
  if (o.crack) { const c = new Part(); let x = -r * 0.1, y = r * 0.95; for (let i = 0; i < 6; i++) { const X = x + k.rnd(-0.1, 0.18), Y = y - r * 0.3; stroke(c, x, y, X, Y, 0.028, 0.06); if (i % 2) stroke(c, X, Y, X + k.rnd(0.15, 0.4), Y - k.rnd(-0.1, 0.25), 0.018, 0.06); x = X; y = Y; } k.add(c, { c: '#2a2433', lo: '#2a2433', vary: 0, edge: 0, noAo: true }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, big = i % 2 === 0; k.add(plate([[-0.07, 0], [0.07, 0], [0, big ? 0.24 : 0.14]], 0.05, 0.012).move(0, r * 1.06, 0.03).rotZ(-a), m); } // Strahlenkranz
}
/** Standfuß mit gebogenem Bügel; die Achse liegt in Höhe h */
export function mirrorStand(k: Kit, r: number, h: number, bright: boolean) {
  const m = bright ? brass(k) : patina(k), S = r * 1.22, y: V3[] = []; k.add(lathe([[0.62, -0.05], [0.62, 0.14], [0.5, 0.2], [0.44, 0.3]], 8), ashlar(k)); k.add(lathe([[0.3, 0.28], [0.2, 0.36], [0.1, 0.5], [0.12, h - S - 0.12], [0.18, h - S]], 9, 0, true), m); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 - Math.PI / 2 + (i / 10) * Math.PI; y.push([Math.cos(a) * S, h + Math.sin(a) * S, 0]); } k.add(tube(y, [0.05, 0.06, 0.07, 0.07, 0.075, 0.08, 0.075, 0.07, 0.07, 0.06, 0.05], 5), m); for (const s of [-1, 1]) k.add(ico(0.1, 0).move(s * S, h, 0), m); for (let i = 0; i < 4; i++) k.add(tube([pol(i * 1.571 + 0.785, 0.16, 0.42), pol(i * 1.571 + 0.785, 0.42, 0.36), pol(i * 1.571 + 0.785, 0.56, 0.2)], [0.05, 0.045, 0.03], 4), m);
}
/** Teile, die nach dem Bau als Ganzes gekippt, gedreht oder verschoben werden */
export function posed(k: Kit, fn: () => void, o: { rx?: number; ry?: number; x?: number; y?: number; z?: number }) {
  const g = k.g, b = g.pos.length; fn(); const cx = Math.cos(o.rx ?? 0), sx = Math.sin(o.rx ?? 0), cy = Math.cos(o.ry ?? 0), sy = Math.sin(o.ry ?? 0); for (const A of [g.pos, g.nor]) for (let i = b; i < A.length; i += 3) { const x = A[i]!, y = A[i + 1]! * cx - A[i + 2]! * sx, z = A[i + 1]! * sx + A[i + 2]! * cx, P = A === g.pos; A[i] = x * cy + z * sy + (P ? o.x ?? 0 : 0); A[i + 1] = y + (P ? o.y ?? 0 : 0); A[i + 2] = z * cy - x * sy + (P ? o.z ?? 0 : 0); }
}
def('blind_mirror', 3, (k, v) => {
  const r = 0.8, h = 1.42; if (v < 2) { mirrorStand(k, r, h, false); posed(k, () => mirrorDisc(k, r, { crack: v === 1 }), { rx: v ? 0.1 : -0.22, y: h }); if (v) k.drape(0.9, 1.05, -0.35, h + 0.86, 0.14, 0.1, linen(k), 0.3); }
  else { posed(k, () => mirrorDisc(k, r, { crack: true }), { rx: -0.95, ry: 0.3, y: 0.52, z: -0.05 }); k.add(tube([[-0.9, 0.1, 0.4], [-0.3, 0.32, 0.62], [0.6, 0.12, 0.7]], [0.06, 0.07, 0.05], 5), patina(k)); } // umgestürzt, halb verschüttet
  heap(k, 0.2, -0.35, 0.95, v === 2 ? 0.5 : 0.24, 0.6, v + 3); heap(k, -0.5, 0.35, 0.5, 0.18, 0.42, v + 7, { sides: 9 });
}, true);

// ---- Verschütteter Koloss: Haupt und Hand eines Lichtwärters aus Stein, der Rest liegt unter dem Sand
/** Gesicht +z: ovaler Kopf mit Stirnwulst, Nase, geschlossenen Lidern, vollen Lippen; darüber die Strahlenhaube */
function colossusHead(k: Kit, st: Paint, deep: Paint, s: number) {
  const face = (x: number, y: number, z: number): V3 => { const f = Math.max(0, z), jaw = y < -0.3 ? 1 - (-0.3 - y) * 0.42 : 1, eye = f * 0.13 * Math.exp(-(((y - 0.08) / 0.14) ** 2)) * Math.min(1, Math.abs(x) * 5) * Math.exp(-(((Math.abs(x) - 0.33) / 0.24) ** 2)), brow = f * 0.07 * Math.exp(-(((y - 0.3) / 0.1) ** 2)), cheek = f * 0.07 * Math.exp(-(((y + 0.2) / 0.2) ** 2) - (((Math.abs(x) - 0.42) / 0.22) ** 2)); return [x * 0.86 * jaw, y * 1.16, z * 0.94 - eye + brow + cheek]; }, at = (p: Part) => p.scale(s);
  k.add(at(ico(1, 3).map(face)), { ...st, smooth: true });
  k.add(at(plate([[-0.15, -0.3], [0.15, -0.3], [0.1, -0.12], [0.055, 0.36], [-0.055, 0.36], [-0.1, -0.12]], 0.3, 0.05).map((x, y, z) => [x, y, z * (0.62 - y * 0.75) + 0.88 - Math.max(0, y) * 0.1])), st); // Nase
  for (const q of [-1, 1]) { const lid: V3[] = [], br: V3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6 - 0.5; lid.push([q * 0.31 + t * 0.4, 0.03 - 0.07 * Math.cos(t * 3), 0.86 - Math.abs(q * 0.31 + t * 0.4) ** 2 * 0.62]); br.push([q * 0.32 + t * 0.5, 0.33 + 0.07 * Math.cos(t * 2.8), 0.97 - Math.abs(q * 0.32 + t * 0.5) ** 2 * 0.6]); } k.add(at(tube(lid, [0.012, 0.03, 0.036, 0.038, 0.036, 0.03, 0.012], 4)), deep); k.add(at(tube(br, [0.015, 0.045, 0.055, 0.055, 0.05, 0.035, 0.012], 5)), st); }
  for (const [y, w, r] of [[-0.5, 0.25, 0.05], [-0.6, 0.21, 0.062]] as const) { const l: V3[] = []; for (let i = 0; i <= 6; i++) { const t = (i / 6) * 2 - 1; l.push([t * w, y + (y > -0.55 ? 0.03 * (1 - t * t) : -0.02 * (1 - t * t)), 0.86 - t * t * 0.1]); } k.add(at(tube(l, [0.01, r * 0.8, r, r, r, r * 0.8, 0.01], 5)), st); } k.add(at(tube([[-0.24, -0.548, 0.87], [0, -0.545, 0.955], [0.24, -0.548, 0.87]], [0.012], 3)), deep);
  // Stirnreif mit türkisem Auge, darüber fünf breite Strahlen, seitlich das Kopftuch
  k.add(at(lathe([[0.9, 0.5], [0.96, 0.56], [0.94, 0.72], [0.86, 0.76]], 18, 0, false).scale(0.95, 1, 1.04)), { ...st, c: '#d9c39a' }); k.add(at(ico(0.1, 0).scale(1.3, 1, 0.5).move(0, 0.64, 1.0)), k.glow('#46d8c4', 0.7)); for (let i = 0; i < 7; i++) { if (i === 5) continue; const a = -1.35 + i * 0.45; k.add(at(plate([[-0.16, 0], [0.16, 0], [0.1, 0.62], [0, 0.82], [-0.1, 0.62]], 0.16, 0.04).move(0, 0.7, 0).rotZ(-a * 0.55).move(0, 0, 0.62 - Math.abs(a) * 0.32).rotY(a * 0.42)), st); }
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) k.add(at(tube([[q * (0.84 + i * 0.05), 0.5 - i * 0.05, 0.2 - i * 0.22], [q * (1.02 + i * 0.04), -0.1, 0.18 - i * 0.24], [q * (1.08 + i * 0.03), -0.95, 0.3 - i * 0.26]], [0.11, 0.14, 0.15], 5)), i % 2 ? st : { ...st, c: '#b89c74' });
}
def('buried_colossus', 2, (k, v) => {
  const st = ashlar(k, { c: '#cfb68c', lo: '#6c5850', topAmt: 0.85, vary: 0.08, edge: 0.6 }), deep: Paint = { c: '#57444a', lo: '#57444a', vary: 0, edge: 0, noAo: true };
  if (v === 0) { posed(k, () => colossusHead(k, { ...st, noAo: true, topAmt: 0.25, glow: 0.12 }, deep, 1.5), { rx: -0.98, ry: 0.35, x: -0.25, y: 0.85, z: -0.1 }); posed(k, () => hand(k, st, 0.62), { rx: -0.1, ry: -0.5, x: 1.75, y: 0.1, z: 0.75 }); }
  else { // nur die Hand ragt heraus, sie hält noch die erloschene Lichtschale
    posed(k, () => hand(k, st, 1.15), { rx: -0.12, ry: 0.4, x: 0, y: 0.35, z: -0.15 }); k.add(tube([[-0.1, -0.5, -0.4], [-0.05, 0.4, -0.25], [0, 1.05, -0.15]], [0.62, 0.52, 0.42], 11, 0.06, 3), st); k.add(lathe([[0.5, 0], [0.54, 0.08], [0.52, 0.2]], 12, 0, false).rotZ(0.05).move(-0.06, 0.55, -0.24), tileBlue); k.add(lathe([[0.1, 0], [0.42, 0.1], [0.68, 0.32], [0.64, 0.34], [0.36, 0.18], [0.001, 0.14]], 14, 0, false).rotX(0.16).move(0.05, 2.75, 0.32), patina(k)); }
  heap(k, 0.1, -1.0, 2.35, 1.0, 1.15, v + 2, { sides: 16 }); heap(k, -1.35, 0.35, 1.1, 0.62, 1.15, v + 5); heap(k, 0.75, 0.95, 1.35, 0.42, 0.8, v + 8, { sides: 13 });
}, true);
/** Hand mit leicht gekrümmten Fingern, Handfläche +z; s = halbe Breite */
function hand(k: Kit, st: Paint, s: number) {
  k.add(box(1.25 * s, 1.15 * s, 0.5 * s, 0.16 * s, 2).map((x, y, z) => [x * (0.78 + (y / (1.15 * s)) * 0.24), y, z - 0.12 * s * Math.cos((x / s) * 1.6)]).move(0, 0.35 * s, 0), st);
  for (let i = 0; i < 4; i++) { const x = (-0.46 + i * 0.31) * s, l = [0.86, 1.02, 0.96, 0.74][i]! * s, y = 1.42 * s; k.add(tube([[x, y - 0.1 * s, 0], [x * 1.05, y + l * 0.42, 0.03 * s], [x * 1.08, y + l * 0.78, 0.22 * s], [x * 1.08, y + l * 0.92, 0.46 * s]], [0.17 * s, 0.16 * s, 0.145 * s, 0.1 * s], 7), st); } k.add(tube([[0.56 * s, 0.7 * s, 0.05 * s], [0.92 * s, 1.0 * s, 0.24 * s], [0.98 * s, 1.35 * s, 0.46 * s]], [0.2 * s, 0.18 * s, 0.11 * s], 7), st);
}

// ---- Sandwehe: flach, man läuft hindurch. Der Wind weht überall gleich, darum liegt die Leeseite vorn (+z)
def('sand_drift', 3, (k, v) => { if (v === 0) { dune(k, 3.3, 0.56, 1.7, 5, { bow: 0.6, lines: 6 }); dune(k, 1.5, 0.3, 0.8, 9, { x: 1.2, z: 0.75, bow: 0.3, lines: 2 }); } else if (v === 1) dune(k, 2.9, 0.6, 1.5, 17, { bow: 0.75, lines: 6 }); else { dune(k, 3.6, 0.46, 1.4, 26, { bow: 0.35, lines: 7 }); for (let i = 0; i < 5; i++) { const a = i * 1.3; k.add(tube([[-0.6, 0.1, -0.1], [-0.6 + Math.sin(a) * 0.12, 0.34, -0.1 + Math.cos(a) * 0.1], [-0.55 + Math.sin(a) * 0.32, 0.46 + (i % 3) * 0.05, -0.1 + Math.cos(a) * 0.26]], [0.014, 0.011, 0.003], 3), { c: '#a8935f', lo: '#6a563c', vary: 0.15 }); } } });
// ---- Tote Palme: vom Wind gebeugt, statt Wedeln nur noch Stümpfe und zwei, drei geknickte Rippen
def('dead_palm', 3, (k, v) => {
  const h = [4.3, 3.4, 2.7][v]!, lean = [1.15, -0.95, 0.75][v]!, P: V3[] = [], R: number[] = [], bark = k.bark({ c: '#a58b66', lo: '#4c3b34', vary: 0.26, topAmt: 0.25 }), N = 12; for (let i = 0; i <= N; i++) { const t = i / N; P.push([lean * t ** 1.6, t * h - 0.2, 0.28 * Math.sin(t * 2.4 + v)]); R.push((0.23 - t * 0.09) * (i % 2 ? 0.86 : 1.1) + (i ? 0 : 0.12)); } k.add(tube(P, R, 8, 0.1, v + 2), bark);
  const [x, y, z] = P[N]!; for (let i = 0; i < 9; i++) { const a = i * 0.698 + v, l = 0.24 + (i % 3) * 0.1; k.add(tube([[x, y - 0.18, z], [x + Math.sin(a) * 0.2, y + 0.04, z + Math.cos(a) * 0.2], [x + Math.sin(a) * (0.24 + l * 0.4), y + l, z + Math.cos(a) * (0.24 + l * 0.4)]], [0.06, 0.055, 0.028], 4), bark); } // Blattstümpfe
  if (v < 2) for (let i = 0; i < (v ? 4 : 5); i++) { const a = i * 1.35 + v * 0.7, L = 1.2 + (i % 2) * 0.35, sx = Math.sin(a), cz = Math.cos(a), rib: V3[] = [[x, y, z], [x + sx * L * 0.42, y + 0.24, z + cz * L * 0.42], [x + sx * L * 0.72, y - 0.12, z + cz * L * 0.72], [x + sx * L * 0.8, y - 0.85, z + cz * L * 0.8]]; k.add(tube(rib, [0.035, 0.028, 0.02, 0.005], 4), { c: '#b39d6c', lo: '#6b573c' }); const f = new Part(); for (let j = 0; j < 7; j++) { const t = 0.35 + j * 0.09, q = rib[t > 0.66 ? 2 : 1]!, n = rib[t > 0.66 ? 3 : 2]!, u = t > 0.66 ? (t - 0.66) / 0.34 : (t - 0.33) / 0.33, c: V3 = [q[0] + (n[0] - q[0]) * u, q[1] + (n[1] - q[1]) * u, q[2] + (n[2] - q[2]) * u]; for (const s of [-1, 1]) f.tri(f.vert(c[0], c[1] + 0.04, c[2]), f.vert(c[0] + cz * s * 0.1, c[1] - 0.42, c[2] - sx * s * 0.1), f.vert(c[0] + sx * 0.03, c[1] - 0.05, c[2] + cz * 0.03)); } k.add(f.autoUV(), { c: '#bba671', lo: '#7a6442', noAo: true, vary: 0.2, move: flutter(y + 0.2, 1.4, a, i * 0.3, 0.06) }); }
  else { k.add(tube([[0.5, 0.12, 0.75], [1.2, 0.16, 0.95], [1.95, 0.1, 0.85]], [0.17, 0.16, 0.13], 7, 0.12, 4), bark); for (let i = 0; i < 5; i++) k.add(tube([[1.95, 0.12, 0.85], [2.2, 0.2 + i * 0.05, 0.6 + i * 0.13], [2.6, 0.04, 0.35 + i * 0.26]], [0.035, 0.028, 0.006], 4), { c: '#b39d6c', lo: '#6b573c' }); } // der Kopf ist abgebrochen und liegt im Sand
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; k.add(tube([[Math.sin(a) * 0.18, 0.18, Math.cos(a) * 0.18], [Math.sin(a) * 0.42, 0.06, Math.cos(a) * 0.42], [Math.sin(a) * 0.68, -0.08, Math.cos(a) * 0.68]], [0.07, 0.05, 0.02], 4), bark); } heap(k, 0.18, 0.12, 0.72, 0.2, 0.6, v + 3, { sides: 11 });
}, true);

// ---- Messinglampe
def('brass_lamp', 3, (k, v) => {
  const m = brass(k); if (v === 2) { // drei Bodenlampen, für die Toten oder zum Wegfinden
    brassLantern(k, 0, 0.12, 0, 1.15, 8); brassLantern(k, 0.42, 0.05, 0.24, 0.72); brassLantern(k, -0.34, 0.05, 0.3, 0.58); k.add(lathe([[0.32, -0.04], [0.32, 0.06], [0.24, 0.12]], 8), ashlar(k)); heap(k, 0.1, -0.12, 0.62, 0.12, 0.45, 3, { sides: 10 }); return; }
  k.add(lathe([[0.3, -0.05], [0.3, 0.08], [0.2, 0.16], [0.09, 0.24], [0.05, 0.4]], 8), ashlar(k)); k.add(tube([[0, 0.2, 0], [0, 1.2, 0], [0, 2.1, 0], [0.06, 2.36, 0], [0.24, 2.5, 0], [0.44, 2.42, 0], [0.5, 2.24, 0]], [0.075, 0.066, 0.06, 0.055, 0.05, 0.044, 0.03], 6), m); for (const y of [0.62, 1.55]) k.add(ico(0.085, 0).scale(1, 0.75, 1).move(0, y, 0), m); k.add(sunPlate(), m);
  k.moving(swing(2.24, 0.09, v * 0.4), () => { k.add(tube([[0.5, 2.24, 0], [0.5, 2.1, 0]], [0.014], 3), m); brassLantern(k, 0.5, 1.42, 0, 1.08); }); if (v === 1) k.add(plate([[-0.13, 0], [0.13, 0], [0.12, -0.62], [0, -0.78], [-0.12, -0.62]], 0.012, 0).move(-0.17, 1.95, 0.03), teal(k, { move: flutter(1.95, 0.78, 0, 0.3, 0.07) })); heap(k, 0.1, -0.1, 0.46, 0.13, 0.4, v + 3, { sides: 9 });
});
/** kleine Strahlensonne am Mast */ const sunPlate = () => { const p = new Part(); for (let i = 0; i < 8; i++) p.add(plate([[-0.035, 0.08], [0.035, 0.08], [0, 0.2]], 0.03, 0.006).rotZ((i / 8) * TAU)); p.add(lathe([[0.1, -0.02], [0.1, 0.02], [0.001, 0.035]], 9).rotX(1.571)); return p.move(0, 2.12, 0.05); };

// ---- Zeichentisch der Lichtwärter: schräge Platte mit Bauplan, Zirkel, Rollenkorb, Hocker
def('drafting_table', 2, (k, v) => {
  const C = cedar(k), top = 0.98, tilt = 0.42, on = (p: Part, y = 0) => p.move(0, 0.04 + y, 0).rotX(tilt).move(0, top, 0); for (const s of [-1, 1]) { for (const q of [-1, 1]) k.add(tube([[s * 0.62, 0, q * 0.42], [s * 0.52, top - 0.16 + (q < 0 ? 0.12 : -0.1), q * 0.12]], [0.05, 0.04], 5), C); k.add(tube([[s * 0.6, 0.28, -0.34], [s * 0.6, 0.28, 0.34]], [0.03], 4), C); } k.add(tube([[-0.58, 0.36, 0], [0.58, 0.36, 0]], [0.035], 5), C); k.add(on(box(1.7, 0.06, 1.08, 0.015)), C); k.add(on(box(1.7, 0.05, 0.05, 0).move(0, 0.05, 0.53)), brass(k));
  k.add(on(box(1.36, 0.012, 0.86, 0).rotY(0.03).move(-0.05, 0.062, 0)), { c: '#efe3c4', lo: '#cbb98e', vary: 0.03, edge: 0, noAo: true, glow: 0.12 }); const d = new Part(), ln = (a: number, b: number, c: number, e: number, w = 0.012) => stroke(d, a, b, c, e, w, 0); // der Plan: Turm im Schnitt, Linse und Strahlengang
  ln(-0.5, -0.32, -0.5, 0.1); ln(-0.26, -0.32, -0.32, 0.1); ln(-0.56, -0.32, -0.2, -0.32, 0.018); ln(-0.5, 0.1, -0.41, 0.26); ln(-0.32, 0.1, -0.41, 0.26); for (let i = 0; i < 4; i++) ln(-0.4, 0.14, 0.52, 0.34 - i * 0.16, 0.009); for (const r of [0.12, 0.2]) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 1) / 12) * TAU; ln(0.22 + Math.sin(a) * r, -0.16 + Math.cos(a) * r, 0.22 + Math.sin(b) * r, -0.16 + Math.cos(b) * r, 0.01); } for (let i = 0; i < 4; i++) ln(-0.08, -0.36 + i * 0.035, 0.02, -0.36 + i * 0.035, 0.008);
  k.add(on(d.rotX(-1.571).rotY(0.03).move(-0.05, 0.072, 0)), { c: '#2c5f72', lo: '#2c5f72', vary: 0, edge: 0, noAo: true }); // Zirkel, Winkel, Lineal
  k.add(on(tube([[0.36, 0.08, -0.12], [0.44, 0.3, -0.06], [0.5, 0.08, 0.04]], [0.012, 0.018, 0.012], 4)), brass(k)); k.add(on(ico(0.035, 0).move(0.44, 0.31, -0.06)), brass(k)); k.add(on(box(0.62, 0.014, 0.05, 0).rotY(0.5).move(-0.3, 0.08, 0.26)), brass(k)); k.add(tube([[0.72, top - 0.02, -0.52], [0.72, top + 0.62, -0.5], [0.55, top + 0.8, -0.38]], [0.022], 5), brass(k)); k.moving(swing(top + 0.8, 0.08, v), () => brassLantern(k, 0.55, top + 0.36, -0.38, 0.62));
  // Korb mit Rollen, Hocker, verwehte Blätter
  k.add(lathe([[0.2, 0], [0.26, 0.2], [0.24, 0.46], [0.22, 0.46], [0.22, 0.1]], 10, 0.06, false).move(-1.12, 0, 0.2), { c: '#c9ab74', lo: '#6b5138', surf: SURF.wood, vary: 0.2 }); for (let i = 0; i < 5; i++) { const a = i * 1.26; k.add(tube([[-1.12 + Math.sin(a) * 0.09, 0.12, 0.2 + Math.cos(a) * 0.09], [-1.12 + Math.sin(a) * 0.22, 0.86 + (i % 3) * 0.12, 0.2 + Math.cos(a) * 0.2]], [0.045], 6), i % 3 === 1 ? linen(k, { c: '#c9b88e' }) : linen(k)); }
  if (v === 0) { k.add(lathe([[0.26, 0.44], [0.27, 0.5], [0.001, 0.52]], 10).move(0.15, 0, 0.98), teal(k)); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; k.add(tube([[0.15 + Math.sin(a) * 0.27, 0, 0.98 + Math.cos(a) * 0.27], [0.15 + Math.sin(a) * 0.12, 0.45, 0.98 + Math.cos(a) * 0.12]], [0.03], 4), C); } } else { k.add(box(0.62, 0.42, 0.42, 0.03).rotY(0.3).move(1.18, 0, 0.35), C); for (const x of [-0.2, 0.2]) k.add(box(0.05, 0.44, 0.44, 0).move(x, 0, 0).rotY(0.3).move(1.18, 0, 0.35), brass(k)); }
  for (const [x, z, r] of [[0.75, 0.85, 0.5], [-0.55, 0.95, -0.7]] as const) k.add(box(0.34, 0.012, 0.24, 0).map((a, b, c) => [a, b + a * a * 0.5, c]).rotY(r).move(x, 0.02, z), { c: '#efe3c4', lo: '#cbb98e', vary: 0.03, edge: 0, noAo: true }); heap(k, 0.3, -0.62, 0.95, 0.16, 0.34, v + 3, { sides: 11 });
});
